#!/usr/bin/env python3
"""Transcreve as ligacoes antigas (Bitrix) direto da copia local, sem levar o audio para o Hello.

Sem --gastar so mostra quantas faltam e quanto custaria: nao abre rede. Com --gastar, exige --teto-usd, que vale
para a soma de todas as rodadas. Pode interromper e rodar de novo: audio ja transcrito nunca e enviado outra vez.
Detalhe no README.md ao lado.

Nenhuma mensagem mostra telefone, nome, texto ou arquivo: so o numero da ligacao na origem.
"""
import argparse, concurrent.futures as cf, contextlib, fcntl, gzip, hashlib, json, os, socket, sqlite3, sys
import threading, time, urllib.error, urllib.request, uuid
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # `python3 -I` ignora a pasta do script
from carga import ler_origem  # noqa: E402

URL = "https://api.elevenlabs.io/v1/speech-to-text"
MODELO = "scribe_v3"  # o mesmo da edge transcribe-recording
PRECO_HORA = 0.20     # US$, audio gravado, cobrado por segundo: elevenlabs.io/pricing/api em 27/12/2026
TETO_MAXIMO = 130.0   # US$, autorizado pelo dono em 27/12/2026 para todas as antigas, uma vez so
AMOSTRA_MAXIMA = 20   # ate o dono aprovar a qualidade
FALHAS_SEGUIDAS = 10
ESPERAS_429 = (5, 15, 45, 90)
ESQUEMA = """
create table if not exists audio (
  sha256       text primary key,
  -- enviando: parou no meio · incerta: pode ter sido cobrada sem devolver texto · recusada: nao foi cobrada
  situacao     text not null check (situacao in ('enviando','pronta','sem_fala','curta','recusada','incerta')),
  segundos     real not null default 0,
  custo_usd    real not null default 0,   -- soma de todas as tentativas
  tentativas   integer not null default 0,
  modelo       text,
  servico_id   text,
  motivo       text,
  pedido_em    text,
  concluido_em text);
create table if not exists ligacao (ref text primary key, sha256 text not null);
create view if not exists por_ligacao as
  select l.ref, coalesce(a.situacao, 'falta') situacao, a.segundos, a.custo_usd, a.tentativas, a.motivo,
         a.modelo, a.pedido_em, a.concluido_em, l.sha256 from ligacao l left join audio a using (sha256);
"""


class Parar(Exception):
    """Motivo para nao mandar mais nada nesta rodada."""


# ---------------------------------------------------------------- duracao real do mp3
_TAXA = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000]}
_KBPS = {True: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
         False: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]}


def segundos_mp3(b):
    """Soma os quadros. O servico cobra pela duracao real, que a origem arredonda para baixo ou nao informa."""
    i = 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) if b[:3] == b"ID3" else 0
    total = 0.0
    while i + 4 <= len(b):
        versao, camada, kbps, taxa = b[i + 1] >> 3 & 3, b[i + 1] >> 1 & 3, b[i + 2] >> 4, b[i + 2] >> 2 & 3
        if b[i] != 0xFF or b[i + 1] & 0xE0 != 0xE0 or versao == 1 or camada != 1 or kbps in (0, 15) or taxa == 3:
            i += 1
            continue
        v1, hz = versao == 3, _TAXA[versao][taxa]
        total += (1152 if v1 else 576) / hz
        i += (144 if v1 else 72) * _KBPS[v1][kbps] * 1000 // hz + (b[i + 2] >> 1 & 1)
    return total


# ---------------------------------------------------------------- registro
class Registro:
    """O que ja foi pago, por conteudo do audio. Duas ligacoes com o mesmo audio pagam uma vez so."""

    def __init__(self, pasta: Path, preco_hora, teto=None):
        self.pasta, self.preco, self.teto, self._trava = pasta, preco_hora / 3600, teto, threading.Lock()
        self.db = sqlite3.connect(pasta / "registro.sqlite", check_same_thread=False, isolation_level=None)
        self.db.executescript("pragma journal_mode=wal; pragma synchronous=full;" + ESQUEMA)

    def ligar(self, linhas):
        self.db.execute("begin")
        self.db.executemany("insert into ligacao values (?,?) on conflict (ref) do update set sha256 = excluded.sha256",
                            [(l["ref"], l["audio"]["sha256"]) for l in linhas])
        self.db.execute("commit")

    def recuperar(self):
        """Rodada anterior caiu com envio em curso: pode ter sido cobrado, entao o valor continua contado."""
        return self.db.execute("update audio set situacao='incerta', motivo='a rodada parou durante o envio'"
                               " where situacao='enviando'").rowcount

    def situacoes(self):
        return {s: (t, x) for s, x, t in self.db.execute("select sha256, situacao, tentativas from audio")}

    def enviados(self):
        """Quantos audios ja chegaram ao servico, com ou sem texto de volta."""
        return self.db.execute("select count(*) from audio where custo_usd > 0").fetchone()[0]

    def gasto(self):
        return self.db.execute("select coalesce(sum(custo_usd), 0) from audio").fetchone()[0]

    def reservar(self, sha, segundos):
        """Conta o custo antes de enviar. Falso = nao cabe no teto."""
        custo = segundos * self.preco
        with self._trava:
            if self.gasto() + custo > self.teto + 1e-9:
                return False
            self.db.execute(
                "insert into audio (sha256, situacao, segundos, custo_usd, tentativas, modelo, pedido_em)"
                " values (?, 'enviando', ?, ?, 1, ?, datetime('now')) on conflict (sha256) do update set situacao='enviando',"
                " segundos=excluded.segundos, custo_usd=custo_usd+excluded.custo_usd, tentativas=tentativas+1,"
                " modelo=excluded.modelo, pedido_em=excluded.pedido_em, motivo=null, concluido_em=null",
                (sha, segundos, custo, MODELO))
            return True

    def fechar(self, sha, situacao, motivo=None, reservado=0.0, cobrado=0.0, servico_id=None):
        """Troca o valor reservado pelo cobrado. `reservado` e `cobrado` em segundos."""
        with self._trava:
            self.db.execute(
                "insert into audio (sha256, situacao, motivo, concluido_em) values (:sha, :situacao, :motivo, datetime('now'))"
                " on conflict (sha256) do update set situacao=:situacao, motivo=:motivo, concluido_em=datetime('now'),"
                " servico_id=:servico, custo_usd=max(0, custo_usd + :ajuste),"
                " segundos=case when :cobrado > 0 then :cobrado else segundos end",
                {"sha": sha, "situacao": situacao, "motivo": motivo, "servico": servico_id, "cobrado": cobrado,
                 "ajuste": (cobrado - reservado) * self.preco})

    def guardar(self, sha, resposta: bytes):
        """A resposta inteira, como veio: com ela da para remontar o texto sem pagar de novo."""
        destino = self.pasta / "respostas" / sha[:2] / f"{sha}.json.gz"
        destino.parent.mkdir(parents=True, exist_ok=True)
        temporario = destino.with_suffix(".parte")
        with open(temporario, "wb") as f:
            f.write(gzip.compress(resposta))
            f.flush()
            os.fsync(f.fileno())
        temporario.replace(destino)


# ---------------------------------------------------------------- servico
def pedir(chave, dados):
    """Devolve (status, corpo, espera). Lanca OSError quando a conexao falha."""
    divisa = uuid.uuid4().hex
    campos = {"model_id": MODELO, "language_code": "por", "diarize": "true", "tag_audio_events": "true"}
    corpo = b"".join(f'--{divisa}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in campos.items())
    # O nome do arquivo na origem tem o telefone: vai um nome neutro.
    corpo += (f'--{divisa}\r\nContent-Disposition: form-data; name="file"; filename="ligacao.mp3"\r\n'
              "Content-Type: audio/mpeg\r\n\r\n").encode() + dados + f"\r\n--{divisa}--\r\n".encode()
    pedido = urllib.request.Request(URL, data=corpo, method="POST", headers={
        "xi-api-key": chave, "Content-Type": f"multipart/form-data; boundary={divisa}"})
    try:
        with urllib.request.urlopen(pedido, timeout=900) as r:
            return r.status, r.read(), None
    except urllib.error.HTTPError as e:
        return e.code, e.read(), e.headers.get("Retry-After")


def nem_saiu(erro):
    """Falhou antes de conectar: nada foi enviado, nada foi cobrado."""
    causa = getattr(erro, "reason", erro)
    return isinstance(causa, (ConnectionRefusedError, socket.gaierror))


def transcrever(registro, chave, audio, parar):
    """Um audio, do disco ao registro. Devolve a situacao final."""
    sha = audio["sha256"]
    if parar.is_set():
        return None
    try:
        dados = Path(audio["arquivo"]).read_bytes()
    except OSError as e:
        registro.fechar(sha, "recusada", f"arquivo: {e.strerror}")
        return "recusada"
    if hashlib.sha256(dados).hexdigest() != sha:
        registro.fechar(sha, "recusada", "arquivo diferente do conferido na origem")
        return "recusada"
    segundos = segundos_mp3(dados)
    if segundos < 1:
        registro.fechar(sha, "curta", "menos de 1 segundo")
        return "curta"
    if parar.is_set():
        return None
    if not registro.reservar(sha, segundos):
        raise Parar(f"teto de US$ {registro.teto:.2f} atingido")
    for espera in (*ESPERAS_429, None):
        try:
            status, corpo, pedida = pedir(chave, dados)
        except OSError as e:
            if nem_saiu(e):
                registro.fechar(sha, "recusada", "sem conexao com o servico", reservado=segundos)
                return "recusada"
            registro.fechar(sha, "incerta", f"conexao caiu depois do envio: {type(e).__name__}")
            return "incerta"
        if status != 429 or espera is None or parar.is_set():
            break
        time.sleep(min(float(pedida), 120) if (pedida or "").isdigit() else espera)
    if status == 200:
        try:
            resposta = json.loads(corpo)
            texto = (resposta.get("text") or "").strip()
            cobrado = float(resposta.get("audio_duration_secs") or segundos)
        except (ValueError, AttributeError, TypeError):
            registro.fechar(sha, "incerta", "resposta 200 que nao da para ler")
            return "incerta"
        registro.guardar(sha, corpo)
        situacao = "pronta" if texto else "sem_fala"
        registro.fechar(sha, situacao, None, segundos, cobrado, resposta.get("transcription_id"))
        return situacao
    if status >= 500:
        registro.fechar(sha, "incerta", f"HTTP {status}")
        return "incerta"
    registro.fechar(sha, "recusada", f"HTTP {status}", reservado=segundos)
    # Chave recusada ou credito no fim: insistir so repete a recusa nas demais.
    if status in (401, 402, 403) or b"quota_exceeded" in corpo:
        raise Parar(f"o servico recusou a chave ou o credito acabou (HTTP {status})")
    return "recusada"


# ---------------------------------------------------------------- rodada
def segundos_previstos(a):
    # A origem corta a fracao do segundo; sem duracao, supoe o som mais leve que ela usa (32 kbps).
    return a["duracao_segundos"] + 1 if a["duracao_segundos"] else a["bytes"] * 8 / 32000


def escolher(linhas, feitos, amostra, repetir_incertas):
    """Audios que faltam, sem repetir conteudo: do mais recente para o mais antigo."""
    falta, vistos = [], set()
    for l in sorted(linhas, key=lambda l: l["ligacao"]["iniciada_em"], reverse=True):
        a = l["audio"]
        tentativas, situacao = feitos.get(a["sha256"], (0, None))
        if a["sha256"] in vistos or situacao in ("pronta", "sem_fala", "curta") or (situacao == "incerta" and not repetir_incertas) \
                or (situacao == "recusada" and tentativas >= 3):
            continue
        vistos.add(a["sha256"])
        falta.append(a)
    return espalhar(falta, amostra)


def espalhar(falta, n):
    """N audios ao longo do periodo; todos, se n for vazio ou maior que a lista."""
    return falta[::len(falta) // n][:n] if n and n < len(falta) else falta


def rodar(registro, chave, falta, paralelo):
    parar, contagem, seguidas, motivo, inicio = threading.Event(), Counter(), 0, None, time.time()
    with cf.ThreadPoolExecutor(paralelo) as equipe:
        futuros = [equipe.submit(transcrever, registro, chave, a, parar) for a in falta]
        try:
            for n, futuro in enumerate(cf.as_completed(futuros), 1):
                try:
                    situacao = futuro.result()
                except Parar as e:
                    motivo = motivo or str(e)
                    parar.set()
                    continue
                contagem[situacao or "nao enviada"] += 1
                seguidas = seguidas + 1 if situacao in ("recusada", "incerta") else 0 if situacao else seguidas
                if seguidas >= FALHAS_SEGUIDAS and not motivo:
                    motivo = f"{FALHAS_SEGUIDAS} falhas seguidas"
                    parar.set()
                if n % 100 == 0:
                    print(f"  {n}/{len(falta)} · US$ {registro.gasto():.2f} · {(time.time() - inicio) / 60:.0f} min", flush=True)
        except KeyboardInterrupt:
            motivo = "interrompida"
            parar.set()
            print("interrompida: esperando os envios em curso terminarem", flush=True)
    return contagem, motivo


@contextlib.contextmanager
def uma_rodada_por_vez(pasta):
    with open(pasta / "trava", "w") as f:
        try:
            fcntl.flock(f, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            sys.exit("PARADO: ja existe uma rodada em curso nesta pasta.")
        yield


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--fonte", type=Path, required=True, help="pasta com timeline/, bruto/ e estado/anexos.sqlite")
    p.add_argument("--gastar", action="store_true", help="envia de verdade e gasta (padrao: so mostra a conta)")
    p.add_argument("--teto-usd", type=float, help="maximo para a soma de todas as rodadas; obrigatorio com --gastar")
    p.add_argument("--preco-hora", type=float, default=PRECO_HORA, help=f"US$ por hora de audio (padrao {PRECO_HORA:.2f})")
    p.add_argument("--amostra", type=int, help="so N audios, espalhados pelo periodo")
    p.add_argument("--qualidade-aprovada", action="store_true",
                   help=f"o dono viu a amostra e aprovou; sem isto, para em {AMOSTRA_MAXIMA} audios somando todas as rodadas")
    p.add_argument("--repetir-incertas", action="store_true", help="reenvia as que podem ter sido cobradas sem texto")
    p.add_argument("--paralelo", type=int, default=4)
    p.add_argument("--saida", type=Path, help="padrao: <fonte>/transcricoes")
    a = p.parse_args(argv)
    if a.preco_hora <= 0 or a.paralelo < 1:
        p.error("--preco-hora e --paralelo precisam ser maiores que zero")
    if a.gastar and (a.teto_usd is None or a.teto_usd <= 0):
        p.error("com --gastar, diga o maximo em --teto-usd")
    if a.gastar and a.teto_usd > TETO_MAXIMO:
        p.error(f"o dono autorizou no maximo US$ {TETO_MAXIMO:.2f}")
    chave = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if a.gastar and not chave:
        p.error("falta a variavel de ambiente ELEVENLABS_API_KEY")

    os.umask(0o077)  # o texto das ligacoes e dado pessoal: so o dono da maquina le
    linhas, _, erros, _ = ler_origem(a.fonte)
    linhas = [l for l in linhas if l["audio"]]
    pasta = a.saida or a.fonte / "transcricoes"
    pasta.mkdir(parents=True, exist_ok=True)
    with uma_rodada_por_vez(pasta):
        registro = Registro(pasta, a.preco_hora, a.teto_usd)
        registro.ligar(linhas)
        if caidas := registro.recuperar():
            print(f"{caidas} envio(s) da rodada anterior ficaram sem resposta: contados no gasto, como 'incerta'")
        falta = escolher(linhas, registro.situacoes(), a.amostra, a.repetir_incertas)
        if a.gastar and not a.qualidade_aprovada:
            livres = max(0, AMOSTRA_MAXIMA - registro.enviados())
            if livres == 0:
                print(f"PARADO: a amostra de {AMOSTRA_MAXIMA} ja foi enviada. Mostre ao dono; aprovada, use --qualidade-aprovada.")
                return 2
            # Conversa de 1 a 10 minutos: toque sem fala nao mostra a qualidade.
            conversas = [x for x in falta if 60 <= (x["duracao_segundos"] or 0) <= 600]
            falta = espalhar(conversas or falta, min(livres, a.amostra or livres))
        previsto = sum(map(segundos_previstos, falta))
        print(f"ligacoes com som   {len(linhas)}")
        print(f"audios distintos   {len({l['audio']['sha256'] for l in linhas})}")
        print(f"a transcrever      {len(falta)} · no maximo {previsto / 3600:.1f} h · US$ {previsto / 3600 * a.preco_hora:.2f}")
        print(f"gasto ate agora    US$ {registro.gasto():.2f}" + (f" de US$ {a.teto_usd:.2f}" if a.teto_usd else ""))
        if erros:
            print(f"problemas na origem {len(erros)}")
        contagem, motivo = (Counter(), None)
        if a.gastar and falta:
            contagem, motivo = rodar(registro, chave, falta, a.paralelo)
            print(f"nesta rodada       {dict(contagem)}")
            print(f"gasto total        US$ {registro.gasto():.2f}")
        print("por ligacao        " + str(dict(registro.db.execute("select situacao, count(*) from por_ligacao group by 1"))))
        if not a.gastar:
            print("so a conta: nada foi enviado. Para transcrever, acrescente --gastar --teto-usd <valor>")
            return 0
        if motivo:
            print(f"PARADO: {motivo}. O que ja veio esta guardado; rode de novo para continuar.")
            return 2
        return 1 if contagem["recusada"] or contagem["incerta"] else 0


if __name__ == "__main__":
    sys.exit(main())
