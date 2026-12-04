#!/usr/bin/env bash
# Etapa 053 - roda supabase/tests/*_rls_test.sql contra um Postgres DESCARTAVEL
# construido do zero a partir de supabase/migrations/, em vez de contra producao.
#
# Por que existe: a suite ja rodava de verdade (transacao revertida, SET LOCAL
# role, request.jwt.claims), mas sempre contra o banco de producao. Isso tem tres
# consequencias ruins: (1) a prova depende do secret do banco vivo; (2) o teste
# enxerga o esquema de hoje, nunca o que o repositorio constroi -- uma policy que
# so existe em producao passa, e uma migration nova que quebra o esquema nao
# aparece; (3) nada ali pode escrever de proposito fora da transacao.
#
# Aqui o banco nasce vazio, recebe scripts/ci/apply-migrations.sh (etapa 134,
# 289/289) e so entao os testes rodam. O banco de producao continua sendo testado
# pelo job de migrations.yml: este runner e a segunda metade, nao substituto.
#
# Uso:
#   DATABASE_URL=postgres://usuario:senha@127.0.0.1:5432/hello scripts/ci/run-rls-tests.sh
#   PERMITIR_FALHAS=0 ...   # para no primeiro teste que falha
#
# Saida: por arquivo, PASSOU/FALHOU e o motivo da primeira falha; resumo
# "N/M ok" e codigo 1 quando algum falha.
set -uo pipefail

DIR_TESTES="${DIR_TESTES:-supabase/tests}"
RELATORIO="${RELATORIO:-/tmp/run-rls-tests-$(date +%Y%m%d-%H%M%S).log}"
PERMITIR_FALHAS="${PERMITIR_FALHAS:-1}"  # 0 = para no primeiro teste que falha

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERRO: defina DATABASE_URL (ex.: postgres://postgres:postgres@127.0.0.1:5432/hello)" >&2
  exit 2
fi

export PGCLIENTENCODING=UTF8 LC_MESSAGES=C LANG=C

: > "$RELATORIO"
registrar() { echo "$*" | tee -a "$RELATORIO"; }

registrar "== run-rls-tests (etapa 053) =="

# A suite usa dblink (etapa 224) e pgcrypto; no banco de producao ambas ja vem.
# No descartavel, o bootstrap do apply-migrations nao as instala porque nenhuma
# migration depende delas -- entao instalamos aqui, com o mesmo papel de
# "extensao que o Supabase fornece".
if ! psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "
      create extension if not exists dblink;
      create extension if not exists pgcrypto;" 2>>"$RELATORIO"; then
  echo "::error::Nao foi possivel instalar dblink/pgcrypto no banco de teste" >&2
  exit 3
fi

shopt -s nullglob
testes=("$DIR_TESTES"/*_rls_test.sql)
if [ ${#testes[@]} -eq 0 ]; then
  echo "::error::Nenhum ${DIR_TESTES}/*_rls_test.sql encontrado" >&2
  exit 1
fi

ok=0
falhas=()
for t in "${testes[@]}"; do
  # -v conninfo: sondas de concorrencia (etapa 224) abrem conexoes proprias por
  # dblink; o DSN vem da sessao, nunca do arquivo versionado.
  # As sondas imprimem tabelas, NOTICEs e resultados no stdout; so o exit code
  # (com -v ON_ERROR_STOP=1) diz se o teste passou. Tratar saida nao vazia como
  # falha reprovava as sondas informativas (probe_083, probe_132).
  if psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -v conninfo="$DATABASE_URL" -f "$t" >/dev/null 2>"/tmp/rls-teste.$$"; then
    ok=$((ok+1))
    registrar "PASSOU $(basename "$t")"
  else
    saida=$(cat "/tmp/rls-teste.$$")
    motivo=$(echo "$saida" | grep -iE 'error|erro|FALHA' | head -1 | sed -E 's/.*(ERROR|ERRO): *//')
    falhas+=("$(basename "$t")|${motivo:-falha sem mensagem}")
    registrar "FALHOU $(basename "$t"): ${motivo:-falha sem mensagem}"
    echo "::error file=${t}::$(basename "$t"): ${motivo:-falha sem mensagem}"
    echo "--- saida de $(basename "$t") ---" >>"$RELATORIO"
    echo "$saida" >>"$RELATORIO"
    rm -f "/tmp/rls-teste.$$"
    if [[ "$PERMITIR_FALHAS" != "1" ]]; then break; fi
  fi
  rm -f "/tmp/rls-teste.$$"
done

registrar ""
registrar "== RESUMO =="
registrar "testes: ${#testes[@]} | passaram: $ok | falharam: ${#falhas[@]}"
if [[ ${#falhas[@]} -gt 0 ]]; then
  registrar "-- falhas (arquivo|motivo):"
  printf '%s\n' "${falhas[@]}" | tee -a "$RELATORIO"
  exit 1
fi
registrar "todos os testes de RLS passaram em banco descartavel"
