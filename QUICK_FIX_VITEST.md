# ⚡ FIX VITEST - GUIA ULTRA-RÁPIDO

**Tempo Total: < 1 minuto**

---

## 🚀 SOLUÇÃO AUTOMÁTICA

### Execute o script pronto:

```bash
cd /caminho/do/seu/projeto
/mnt/user-data/outputs/fix-vitest.sh
```

✅ **PRONTO!** O script faz tudo automaticamente.

---

## 📝 OU MANUAL (3 COMANDOS)

### 1. Criar config

Copie o arquivo pronto:
```bash
cp /mnt/user-data/outputs/vitest.config.ts ./
```

### 2. Editar package.json

Abra `package.json` e substitua:

```json
"test": "vitest",
"test:unit": "vitest run src/**/*.test.ts",
"test:integration": "vitest run src/**/*.integration.ts"
```

### 3. Commit

```bash
git add -A
git commit -m "fix: vitest config"
git push
```

---

## ✅ VALIDAR

```bash
npm test
```

**FEITO!** 🎉
