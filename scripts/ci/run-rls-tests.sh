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

# Sondas de concorrencia (etapa 224) abrem conexoes proprias por dblink usando o
# DSN da sessao; sem a exportacao abaixo o dblink nao ve a variavel e tenta
# 127.0.0.1:5432. `read` separa o DSN sem depender de ferramentas externas.
if [[ -n "${DATABASE_URL:-}" ]]; then
  resto="${DATABASE_URL#*://}"
  credenciais="${resto%%@*}"
  hostporta="${resto#*@}"
  export PGUSER="${credenciais%%:*}"
  export PGPASSWORD="${credenciais#*:}"
  export PGHOST="${hostporta%%[:/]*}"
  sobra="${hostporta#*:}"
  if [[ "$hostporta" == *:* ]]; then
    export PGPORT="${sobra%%/*}"
    export PGDATABASE="${sobra#*/}"
  else
    export PGDATABASE="${hostporta#*/}"
  fi
fi

# Sonda de concorrencia (etapa 224): o dblink recusa conexao quando o pg_hba
# autentica por socket sem senha (imagem supabase/postgres usa peer + supabase_map
# no `local`). O superusuario da imagem passa pelo socket e e quem enxerga a fila;
# credencial vem do ambiente, nunca do arquivo.
RLS_SUPERUSUARIO="${RLS_SUPERUSUARIO:-supabase_admin}"
RLS_SUPERDSN="${RLS_SUPERDSN:-$PGPASSWORD}"

: > "$RELATORIO"
registrar() { echo "$*" | tee -a "$RELATORIO"; }

registrar "== run-rls-tests (etapa 053) =="

# A suite usa dblink (etapa 224) e pgcrypto; no banco de producao ambas ja vem.
# No descartavel, o bootstrap do apply-migrations nao as instala porque nenhuma
# migration depende delas -- entao instalamos aqui, com o mesmo papel de
# "extensao que o Supabase fornece".
if ! psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -q -c "
      set search_path = extensions, public;
      create extension if not exists dblink with schema extensions;
      create extension if not exists pgcrypto with schema extensions;" 2>>"$RELATORIO"; then
  echo "::error::Nao foi possivel instalar dblink/pgcrypto no banco de teste" >&2
  exit 3
fi

# Dos 55 testes, uma parte precisa de linhas em auth.users/contatos que a
# producao sempre tem e um banco recem-criado nao. O seed cria o minimo
# (usuarios A/B, contato, Vault) antes da suite; falha dele e falha de
# ambiente, nao de teste.
#
# O seed e aplicado em DUAS passadas: migrations de hardening revogam privilegios
# que o seed concede (grant global de tabela/funcao), entao a primeira passada
# pode terminar sem gravar as fixtures (INSERT barrado por RLS/privilegio) mesmo
# com rc=0. A segunda passada roda depois que as revogacoes existem e grava o que
# faltou. Ambos `set -euo pipefail`, aqui tratamos cada rc.
SEED="${SEED:-scripts/ci/seed-rls-fixtures.sh}"
# `-f`, nunca `-x`: no Windows/WSL o bit de execucao se perde e o seed nunca rodava
# (a suite reprovava por falta de auth.users, nao por policy). Invocado via `bash`.
if [[ -f "$SEED" ]]; then
  for passada in 1 2; do
    if ! bash "$SEED" >>"$RELATORIO" 2>&1; then
      echo "::error::seed de fixtures de RLS falhou na passada $passada (ver $RELATORIO)" >&2
      exit 3
    fi
  done
  registrar "fixtures de RLS aplicadas ($SEED, 2 passadas)"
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
  # `extensions` fora do search_path reproduziria producao, mas aqui as
  # extensoes do Postgres puro (dblink, pgcrypto) vivem nele.
  # -c etapa224.*: a sonda 224 monta o DSN das conexoes paralelas a partir de
  # GUCs (host/porta/usuario/senha do harness). Sem elas o fallback nao roda e o
  # teste falha com "password is required" em qualquer pg_hba que nao peca senha.
  # A sonda precisa da porta EXTERNA do servidor: dentro do container o Postgres
  # escuta 5432 e o host publica em outra porta, entao o loopback por
  # 127.0.0.1:$PGPORT so conecta quando a sessao ja fala com esse mesmo endereco.
  # Quando o banco esta em container, o loopback dele e a porta interna.
  _porta_sonda=$PGPORT
  if [[ "$PGHOST" == "127.0.0.1" ]] && ! (exec 3<>"/dev/tcp/$PGHOST/$PGPORT") 2>/dev/null; then
    _porta_sonda=$(psql -w "$DATABASE_URL" -At -c "select current_setting('port')" 2>/dev/null || echo "$PGPORT")
  fi
  if PGOPTIONS="-c search_path=extensions,public -c etapa224.nouser=$PGUSER -c etapa224.senha=$PGPASSWORD -c etapa224.nohost=127.0.0.1 -c etapa224.noporta=$_porta_sonda -c etapa224.superuser=$RLS_SUPERUSUARIO -c etapa224.superdsn=$RLS_SUPERDSN" psql -w "$DATABASE_URL" -v ON_ERROR_STOP=1 -v conninfo="$DATABASE_URL" -f "$t" >/dev/null 2>"/tmp/rls-teste.$$"; then
    ok=$((ok+1))
    registrar "PASSOU $(basename "$t")"
  else
    saida=$(cat "/tmp/rls-teste.$$")
    motivo=$(echo "$saida" | grep -iE 'error|erro|FALHA' | head -1 | sed -E 's/.*(ERROR|ERRO): *//')
    falhas+=("$(basename "$t")|${motivo:-falha sem mensagem}")
    registrar "FALHOU $(basename "$t"): ${motivo:-falha sem mensagem}"
    echo "::error file=${t}::$(basename "$t"): ${motivo:-falha sem mensagem}"
    echo "--- saida de $(basename "$t") ---" >>"$RELATORIO"
    # A saida completa so servia para investigar; acumular as linhas de todos os
    # testes deixa o log ilegivel. Arquivo por teste, sobrescrito a cada rodada.
    printf '%s\n' "$saida" > "/tmp/rls-saida-$(basename "$t" .sql).log"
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
