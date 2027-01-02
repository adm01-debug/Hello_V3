#!/usr/bin/env bash
# build local com banco ficticio + medicao; encerra so os processos que abriu
set -e
cd "$(dirname "$0")/.."
export VITE_SUPABASE_URL=http://127.0.0.1:54447 VITE_SUPABASE_PUBLISHABLE_KEY=chave-ficticia
V="$(node -p "require.resolve('vite/package.json').replace('package.json','bin/vite.js')")"
node "$V" build --outDir .e527-prova/dist --emptyOutDir > .e527-prova/build.log 2>&1
node .e527-prova/servidor.mjs 54447 > .e527-prova/fake.log 2>&1 & F=$!
node "$V" preview --outDir .e527-prova/dist --port 4147 --strictPort --host 127.0.0.1 > .e527-prova/preview.log 2>&1 & P=$!
trap 'kill $F $P 2>/dev/null' EXIT
sleep 4
NODE_PATH="$(dirname "$(dirname "$(node -p "require.resolve('playwright-core/package.json')")")")" timeout 400 node .e527-prova/medir.cjs "$@" 2>&1 | tee .e527-prova/resultado.log
