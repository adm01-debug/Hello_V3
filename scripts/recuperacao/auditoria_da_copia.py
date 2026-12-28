#!/usr/bin/env python3
"""Devolve ao Hello as linhas de auditoria que so existem na copia de 01/12/2026.

As linhas tem dado de pessoa: ficam na copia, fora do repositorio, e passam direto dela para o banco. A funcao
`auditoria_recuperar` (20261227100000) confere a impressao digital e recusa qualquer outro conteudo. Linha que ja esta
no banco nao muda. Pode repetir.

  python3 -I auditoria_da_copia.py --copia <public.audit_logs__*.sql.gz>            # so confere
  HELLO_URL=... HELLO_CHAVE_SERVICO=... python3 -I auditoria_da_copia.py --copia ... --gravar
"""
import argparse, gzip, hashlib, json, os, re, sys, urllib.error, urllib.request
from pathlib import Path

COLUNAS = ["id", "user_id", "user_email", "user_role", "action", "resource_type", "resource_id", "details",
           "ip_address", "user_agent", "created_at"]
LINHAS = 340
SHA256 = "2e13e1300df4e35a1c5d3f8254e7d8ff8e49bf968d23cc738df7df75a733b5ee"
ESCAPES = {"b": "\b", "f": "\f", "n": "\n", "r": "\r", "t": "\t", "v": "\v"}


def valor(campo):
    """Campo do COPY em texto: \\N e nulo, e a barra protege o caractere seguinte."""
    return None if campo == "\\N" else re.sub(r"\\(.)", lambda m: ESCAPES.get(m[1], m[1]), campo, flags=re.S)


def ler(arquivo: Path):
    colunas, linhas = None, []
    with gzip.open(arquivo, "rt", encoding="utf-8", newline="\n") as f:
        for linha in f:
            linha = linha.rstrip("\n")
            if colunas is None:
                m = re.match(r'COPY\s+"?public"?\."?audit_logs"?\s*\((.*)\)\s+FROM', linha)
                if m:
                    colunas = [c.strip().strip('"') for c in m[1].split(",")]
            elif linha == "\\.":
                break
            else:
                campos = dict(zip(colunas, map(valor, linha.split("\t")), strict=True))
                linhas.append({c: campos[c] for c in COLUNAS})
    if colunas is None:
        raise SystemExit("a copia nao tem a tabela audit_logs")
    return sorted(linhas, key=lambda l: l["id"])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--copia", type=Path, required=True)
    p.add_argument("--gravar", action="store_true", help="envia de verdade (padrao: so confere)")
    a = p.parse_args()

    linhas = ler(a.copia)
    texto = json.dumps(linhas, ensure_ascii=False, separators=(",", ":"))
    digital = hashlib.sha256(texto.encode()).hexdigest()
    print(f"linhas: {len(linhas)} | sha256: {digital}")
    if (len(linhas), digital) != (LINHAS, SHA256):
        sys.exit("NAO CONFERE com a copia de 01/12/2026: nada enviado")
    print("confere com a copia de 01/12/2026")
    if not a.gravar:
        return

    chave = os.environ["HELLO_CHAVE_SERVICO"]
    pedido = urllib.request.Request(
        os.environ["HELLO_URL"].rstrip("/") + "/rest/v1/rpc/auditoria_recuperar",
        data=json.dumps({"p_linhas": texto}).encode(), method="POST",
        headers={"apikey": chave, "Authorization": f"Bearer {chave}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(pedido, timeout=60) as r:
            print("resultado:", r.read().decode())
    except urllib.error.HTTPError as e:
        # So a mensagem: `details` do banco pode trazer a linha.
        try:
            motivo = json.loads(e.read()).get("message", "")
        except ValueError:
            motivo = ""
        sys.exit(f"o banco recusou ({e.code}): {motivo}")


if __name__ == "__main__":
    main()
