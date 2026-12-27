#!/usr/bin/env python3
"""Carga unica das ligacoes antigas (Bitrix) no Hello, em partes independentes.

  --parte registro   todas as ligacoes; a que tem som guarda onde esta a copia local
  --parte audios     os sons, depois, quando houver espaco; completa o que a primeira deixou
  --parte textos     as transcricoes que `transcrever.py` guardou nesta maquina

Sem --gravar so le a origem e mostra o que faria (nao abre rede). Qualquer parte pode ser
interrompida e repetida: o que ja entrou nao entra de novo. Detalhe no README.md ao lado.

Nenhuma mensagem mostra telefone, nome ou arquivo: so o numero da ligacao na origem.
"""
import argparse, concurrent.futures as cf, gzip, hashlib, json, os, sqlite3, sys, time
import urllib.error, urllib.request
from pathlib import Path

BUCKET = "call-recordings"
# O que cada parte promete deixar igual a origem.
CONFERE = {
    "registro": ["ligacoes", "segundos_ligacao", "recebidas", "sem_atendente", "usuarios",
                 "audio_na_copia", "bytes_na_copia"],
    "audios": ["ligacoes", "com_audio", "bytes_audio", "segundos_audio", "arquivos_no_bucket"],
    "textos": ["com_texto", "segundos_texto", "falas", "letras"],
}
# 304 e 480/486/408/603: tocou e nao virou conversa. 603-S: quem ligou desistiu.
SITUACAO = {"200": "completed", "304": "missed", "480": "missed", "486": "missed", "408": "missed",
            "603": "missed", "603-S": "cancelled"}


# ---------------------------------------------------------------- origem
def ler_origem(fonte: Path):
    """Junta a linha do tempo (cliente, vinculo com o Singu) com o registro da telefonia."""
    banco = sqlite3.connect(f"file:{fonte}/estado/anexos.sqlite?mode=ro", uri=True)
    arquivos = {str(f): (c, b, s, st) for f, c, b, s, st in
                banco.execute("select file_id, caminho, bytes, sha256, status from anexos")}
    registro = {r[0]: r[1:] for r in banco.execute(
        "select id, call_id, call_type, call_start_date, call_duration, record_duration,"
        " record_file_id, call_failed_code, portal_user_id, phone_number from ligacoes")}
    linhas, vistos, erros = [], set(), []
    for caminho in sorted((fonte / "timeline").glob("*/*.jsonl")):
        with open(caminho, encoding="utf-8") as f:
            for texto in f:
                if '"ligacao"' not in texto:
                    continue
                d = json.loads(texto)
                if d.get("origem") != "ligacao":
                    continue
                ref = str(d["id_origem"])
                if ref in vistos or ref not in registro:
                    erros.append((ref, "repetida na linha do tempo" if ref in vistos else "fora do registro"))
                    continue
                vistos.add(ref)
                linhas.append(montar(ref, d, registro[ref], arquivos, erros))
    erros += [(ref, "fora da linha do tempo") for ref in registro.keys() - vistos]
    linhas.sort(key=lambda l: (l["ligacao"]["iniciada_em"], int(l["ref"])))
    # So quem aparece em alguma ligacao: o resto do cadastro antigo nao tem uso no Hello.
    citados = {l["ligacao"]["atendente_id"] for l in linhas}
    usuarios = [{"id": str(u["ID"]), "nome": (u.get("NAME") or "").strip() or f"Usuario {u['ID']}",
                 "sobrenome": (u.get("LAST_NAME") or "").strip() or None,
                 "email": (u.get("EMAIL") or "").strip() or None, "ativo": bool(u.get("ACTIVE"))}
                for u in map(json.loads, gzip.open(fonte / "bruto/usuarios.jsonl.gz", "rt", encoding="utf-8"))
                if str(u["ID"]) in citados]
    return linhas, usuarios, erros, len(registro)


def montar(ref, d, reg, arquivos, erros):
    call_id, tipo, inicio, duracao, dur_audio, file_id, codigo, usuario, telefone = reg
    audio = None
    if file_id:
        caminho, tamanho, sha, situacao = arquivos.get(str(file_id), (None, None, None, "ausente"))
        if situacao == "ok" and caminho and tamanho:
            # O nome do arquivo na origem tem o telefone; no Hello ele leva so o numero da ligacao.
            audio = {"arquivo": caminho, "destino": f"bitrix/{inicio[:4]}/{inicio[5:7]}/{ref}.mp3",
                     "bytes": tamanho, "sha256": sha, "duracao_segundos": inteiro(dur_audio)}
        else:
            erros.append((ref, f"tem gravacao na origem mas o arquivo esta '{situacao}'"))
    copia = audio and {"copia_local": d.get("anexo_relativo"), "bytes": audio["bytes"], "sha256": audio["sha256"],
                       "duracao_segundos": audio["duracao_segundos"]}
    return {"ref": ref, "audio": audio, "ligacao": {
        "ref": ref, "call_id": call_id, "telefone": telefone, "cliente_nome": d.get("cliente_nome"),
        "atendente_id": usuario or None, "atendente_nome": d.get("atendente_nome"),
        "iniciada_em": inicio, "duracao_segundos": inteiro(duracao) or 0,
        "status": SITUACAO.get(codigo, "failed"), "direcao": "inbound" if tipo == "2" else "outbound",
        "singu_contato_id": d.get("singu_contact_id"), "singu_empresa_id": d.get("singu_company_id"),
        "detalhe": {k: v for k, v in {
            "codigo": codigo, "ramal": d.get("ramal"), "atividade_id": d.get("atividade_id"),
            "cliente_tipo": d.get("cliente_tipo"), "cliente_id": d.get("cliente_id"),
            "audio": copia}.items() if v is not None}}}


def inteiro(v):
    return int(v) if v not in (None, "") else None


def resumo(linhas, usuarios):
    lig = [l["ligacao"] for l in linhas]
    som = [l["audio"] for l in linhas if l["audio"]]
    return {"ligacoes": len(lig), "segundos_ligacao": sum(l["duracao_segundos"] for l in lig),
            "recebidas": sum(l["direcao"] == "inbound" for l in lig), "com_audio": len(som),
            "bytes_audio": sum(a["bytes"] for a in som),
            "segundos_audio": sum(a["duracao_segundos"] or 0 for a in som),
            "sem_atendente": sum(l["atendente_id"] is None for l in lig),
            "usuarios": len(usuarios), "arquivos_no_bucket": len(som),
            "audio_na_copia": len(som), "bytes_na_copia": sum(a["bytes"] for a in som)}


# ---------------------------------------------------------------- destino
class Hello:
    def __init__(self):
        self.url = os.environ["HELLO_URL"].rstrip("/")
        self._chave = os.environ["HELLO_CHAVE_SERVICO"]

    def _pedir(self, caminho, corpo, tipo, extras=None):
        cab = {"apikey": self._chave, "Authorization": f"Bearer {self._chave}", "Content-Type": tipo, **(extras or {})}
        for tentativa in range(5):
            try:
                req = urllib.request.Request(self.url + caminho, data=corpo, headers=cab, method="POST")
                with urllib.request.urlopen(req, timeout=300) as r:
                    return r.status, r.read()
            except urllib.error.HTTPError as e:
                if e.code != 429 and e.code < 500:
                    return e.code, e.read()
                falha = f"HTTP {e.code}"
            except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
                falha = type(e).__name__
            time.sleep(2 ** tentativa)
        raise RuntimeError(f"{caminho.split('/')[-1] if 'rpc' in caminho else 'envio'}: {falha} em 5 tentativas")

    def rpc(self, nome, **args):
        status, corpo = self._pedir(f"/rest/v1/rpc/{nome}", json.dumps(args).encode(), "application/json")
        if status >= 300:
            # `message` do PostgREST nao traz os valores enviados; `details` pode trazer, fica fora.
            raise RuntimeError(f"{nome}: HTTP {status} {json.loads(corpo or b'{}').get('message', '')[:200]}")
        return json.loads(corpo) if corpo else None

    def enviar(self, destino, dados):
        status, corpo = self._pedir(f"/storage/v1/object/{BUCKET}/{destino}", dados, "audio/mpeg", {"x-upsert": "false"})
        # Ja existe = rodada anterior parou entre o envio e o registro. O banco confere o tamanho.
        if status < 300 or b"Duplicate" in corpo or b"already exists" in corpo:
            return
        raise RuntimeError(f"envio: HTTP {status}")


class Feito:
    """Audios que ja entraram, por destino. Perder este arquivo so custa tempo: o banco recusa repetido."""

    def __init__(self, caminho: Path, destino: str):
        caminho.parent.mkdir(parents=True, exist_ok=True)
        self.db, self.destino = sqlite3.connect(caminho), destino
        self.db.execute("create table if not exists audio (destino text, ref text, primary key (destino, ref))")

    def refs(self):
        return {r for (r,) in self.db.execute("select ref from audio where destino=?", (self.destino,))}

    def marcar(self, refs):
        self.db.executemany("insert or ignore into audio values (?,?)", [(self.destino, r) for r in refs])
        self.db.commit()


def lotes(itens, n):
    return (itens[i:i + n] for i in range(0, len(itens), n))


def carregar_ligacoes(hello, linhas):
    """Sempre envia todas: sao poucos lotes, e assim o que melhorou na origem tambem chega."""
    soma = {"inseridas": 0, "atualizadas": 0, "ja_existiam": 0}
    for lote in lotes(linhas, 500):
        r = hello.rpc("carga_bitrix_ligacoes", p_lote=[l["ligacao"] for l in lote])
        soma = {k: v + r[k] for k, v in soma.items()}
    print(f"ligacoes: {soma['inseridas']} novas, {soma['atualizadas']} atualizadas, {soma['ja_existiam']} ja estavam iguais", flush=True)


def carregar_audios(hello, feito, linhas, paralelo):
    todas = [l for l in linhas if l["audio"]]
    prontas = feito.refs()
    falta = [l for l in todas if l["ref"] not in prontas]
    total = sum(l["audio"]["bytes"] for l in falta)
    print(f"audios: {len(todas)} na origem, {len(falta)} a enviar ({total / 1e9:.2f} GB)", flush=True)

    def enviar(l):
        a = l["audio"]
        try:
            dados = Path(a["arquivo"]).read_bytes()
            if len(dados) != a["bytes"] or hashlib.sha256(dados).hexdigest() != a["sha256"]:
                return l, "arquivo diferente do conferido na origem"
            hello.enviar(a["destino"], dados)
            return l, None
        except (OSError, RuntimeError) as e:
            return l, e.strerror if isinstance(e, OSError) else str(e)

    erros, inicio, enviados = [], time.time(), 0
    with cf.ThreadPoolExecutor(paralelo) as equipe:
        for n, lote in enumerate(lotes(falta, 100), 1):
            certos = []
            for l, erro in equipe.map(enviar, lote):
                (erros.append((l["ref"], erro)) if erro else certos.append(l))
            if certos:
                r = hello.rpc("carga_bitrix_gravacoes", p_lote=[
                    {"ref": l["ref"], "caminho": l["audio"]["destino"], "bytes": l["audio"]["bytes"],
                     "sha256": l["audio"]["sha256"], "duracao_segundos": l["audio"]["duracao_segundos"]} for l in certos])
                recusadas = set(r["sem_ligacao"]) | set(r["sem_arquivo"])
                erros += [(ref, "recusada: sem ligacao no Hello ou tamanho diferente no bucket") for ref in recusadas]
                feito.marcar([l["ref"] for l in certos if l["ref"] not in recusadas])
            enviados += sum(l["audio"]["bytes"] for l in certos)
            if n % 10 == 0:
                print(f"  {min(n * 100, len(falta))}/{len(falta)} · {enviados / 1e9:.2f} GB · {enviados / 1e6 / (time.time() - inicio):.1f} MB/s", flush=True)
            if len(erros) > 50:
                print("audios: mais de 50 falhas, parando para nao insistir", flush=True)
                break
    print(f"audios: {len(falta) - len(erros)} certos, {len(erros)} com problema", flush=True)
    return erros


def ler_textos(pasta: Path, linhas):
    """As ligacoes com transcricao pronta, na forma que o Hello guarda: [[quem fala, texto, inicio, fim], ...]."""
    registro = sqlite3.connect(f"file:{pasta}/registro.sqlite?mode=ro", uri=True)
    prontas = {ref: resto for ref, *resto in registro.execute(
        "select ref, sha256, segundos, modelo, concluido_em from por_ligacao where situacao = 'pronta'")}
    textos, erros = [], []
    for l in linhas:
        if l["ref"] not in prontas:
            continue
        sha, segundos, modelo, quando = prontas[l["ref"]]
        try:
            trechos = montar_trechos(json.loads(gzip.open(pasta / "respostas" / sha[:2] / f"{sha}.json.gz").read()))
        except (OSError, ValueError) as e:
            erros.append((l["ref"], f"resposta guardada nao abre: {type(e).__name__}"))
            continue
        if trechos:
            textos.append({"ref": l["ref"], "trechos": trechos, "segundos": round(segundos, 3), "modelo": modelo,
                           "audio_sha256": sha, "transcrita_em": quando.replace(" ", "T") + "Z"})
        else:
            erros.append((l["ref"], "resposta guardada sem texto"))
    return textos, erros


def montar_trechos(resposta):
    """Junta as palavras por pessoa, na ordem da conversa. A mesma regra de `transcribe-recording/trechos.ts`."""
    trechos = []
    for p in resposta.get("words") or []:
        quem = p.get("speaker_id") or (trechos[-1][0] if trechos else "Speaker")
        inicio, fim = p.get("start"), p.get("end")
        if trechos and trechos[-1][0] == quem:
            trechos[-1][1] += p["text"]
            trechos[-1][3] = fim if fim is not None else trechos[-1][3]
        else:
            trechos.append([quem, p["text"], inicio or 0, fim if fim is not None else inicio or 0])
    limpos = [[q, t.strip(), i, f] for q, t, i, f in trechos if t.strip()]
    inteiro = (resposta.get("text") or "").strip()
    return limpos or ([["Speaker", inteiro, 0, 0]] if inteiro else [])


def carregar_textos(hello, textos):
    novos, erros = 0, []
    for lote in lotes(textos, 100):
        r = hello.rpc("carga_bitrix_textos", p_lote=lote)
        novos += r["inseridas"]
        erros += [(ref, "sem ligacao no Hello") for ref in r["sem_ligacao"]]
        erros += [(ref, "texto recusado pelo banco: dado invalido") for ref in r["recusadas"]]
    print(f"textos: {novos} novos, {len(textos) - novos - len(erros)} ja estavam", flush=True)
    return erros


def resumo_textos(textos):
    return {"com_texto": len(textos), "segundos_texto": round(sum(t["segundos"] for t in textos)),
            "falas": sum(len(t["trechos"]) for t in textos), "letras": sum(len(f[1]) for t in textos for f in t["trechos"])}


def conferir(hello, esperado, parte):
    obtido, iguais = hello.rpc("carga_bitrix_conferir_textos" if parte == "textos" else "carga_bitrix_conferir"), True
    print(f"{'':20}{'origem':>16}{'Hello':>16}")
    for campo in CONFERE[parte]:
        valor = esperado[campo]
        ok = obtido[campo] == valor
        iguais &= ok
        print(f"{campo:20}{valor:>16}{obtido[campo]:>16}  {'igual' if ok else 'DIFERENTE'}")
    if "usuarios_vinculados" in obtido:
        print(f"usuarios ligados a uma pessoa do DP: {obtido['usuarios_vinculados']}")
    return iguais


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--fonte", type=Path, required=True, help="pasta com timeline/, bruto/ e estado/anexos.sqlite")
    p.add_argument("--parte", choices=list(CONFERE), help="obrigatorio com --gravar")
    p.add_argument("--gravar", action="store_true", help="envia de verdade (padrao: so simula)")
    p.add_argument("--amostra", type=int, help="so N ligacoes, espalhadas pelo periodo")
    p.add_argument("--espaco-autorizado-gb", type=float, default=0,
                   help="espaco liberado para os audios; sem ele a parte audios nao roda")
    p.add_argument("--transcricoes", type=Path, help="pasta do transcrever.py (padrao: <fonte>/transcricoes)")
    p.add_argument("--paralelo", type=int, default=4)
    p.add_argument("--estado", type=Path, default=Path.home() / "projetos/_arquivos/hello-carga/feito.sqlite")
    a = p.parse_args()
    if a.gravar and not a.parte:
        p.error("com --gravar, diga a parte: registro, audios ou textos")

    linhas, usuarios, erros, no_registro = ler_origem(a.fonte)
    if a.amostra:
        passo = max(1, len(linhas) // a.amostra)
        linhas = linhas[::passo][:a.amostra]
    esperado = resumo(linhas, usuarios)
    print(f"origem: {no_registro} ligacoes no registro, {len(linhas)} nesta rodada")
    for campo, valor in esperado.items():
        print(f"  {campo:18} {valor}")
    print(f"  audio total        {esperado['bytes_audio'] / 1e9:.2f} GB")
    situacoes = {}
    for l in linhas:
        situacoes[l["ligacao"]["status"]] = situacoes.get(l["ligacao"]["status"], 0) + 1
    print(f"  situacao           {situacoes}")
    print(f"  problemas          {len(erros)}")
    for ref, motivo in erros[:20]:
        print(f"    ligacao {ref}: {motivo}")
    textos, falhas_texto = [], []
    if a.parte == "textos":
        pasta = a.transcricoes or a.fonte / "transcricoes"
        if not (pasta / "registro.sqlite").is_file():
            print("PARADO: nenhuma transcricao guardada. Rode antes transcrever.py.")
            return 2
        textos, falhas_texto = ler_textos(pasta, linhas)
        esperado = resumo_textos(textos)
        print("  textos prontos     " + str(esperado))

    if not a.gravar and a.parte == "textos":
        print("simulacao: nada foi enviado. Para enviar, acrescente --gravar")
        return 1 if falhas_texto else 0
    if not a.gravar:
        faltando = sum(not Path(l["audio"]["arquivo"]).is_file() for l in linhas if l["audio"])
        print(f"  arquivos ausentes  {faltando}")
        print("simulacao: nada foi enviado. Para enviar, acrescente --gravar")
        return 1 if faltando or erros else 0

    gb = esperado["bytes_audio"] / 1e9 if a.parte == "audios" else 0
    if gb > a.espaco_autorizado_gb:
        print(f"PARADO: os audios somam {gb:.2f} GB e o espaco autorizado e {a.espaco_autorizado_gb:.2f} GB."
              " Confirme o plano do Supabase e informe --espaco-autorizado-gb.")
        return 2

    hello = Hello()
    falhas = []
    if a.parte == "registro":
        print(f"usuarios: {hello.rpc('carga_bitrix_usuarios', p_lote=usuarios)} enviados")
        carregar_ligacoes(hello, linhas)
    elif a.parte == "textos":
        falhas = falhas_texto + carregar_textos(hello, textos)
        for ref, motivo in falhas[:50]:
            print(f"  ligacao {ref}: {motivo}")
    else:
        # Audio sem ligacao seria recusado um a um depois de enviado: confere antes de gastar espaco.
        no_hello = hello.rpc("carga_bitrix_conferir")["ligacoes"]
        if no_hello < len(linhas):
            print(f"PARADO: {no_hello} de {len(linhas)} ligacoes no Hello. Rode antes --parte registro.")
            return 2
        falhas = carregar_audios(hello, Feito(a.estado, hello.url), linhas, a.paralelo)
        for ref, motivo in falhas[:50]:
            print(f"  ligacao {ref}: {motivo}")
    certo = conferir(hello, esperado, a.parte)
    print("resultado:", "igual a origem" if certo and not falhas else "INCOMPLETO, rode de novo")
    return 0 if certo and not falhas else 1


if __name__ == "__main__":
    sys.exit(main())
