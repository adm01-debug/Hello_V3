# Qual trilha serve produção

Medido em 2026-11-23 e reconfirmado em 2026-11-29 com `curl -sI https://hello-v3.vercel.app/`
(HTTP/2 200).

## Resposta curta

**Produção é a Vercel**, projeto `hello-v3`, team `promo-brindes-2027`. É a URL que está em
`package.json` → `homepage` e a que responde no domínio público.

- Vercel publica **cada PR** deste repositório (preview) e a `main` (produção).
  O status `Vercel` aparece em todo PR, e é ele que impede o merge quando o build quebra.
- A trilha antiga do Lovable **não é consultada por este repositório** e não foi
  desligada: desligar é decisão e custo do dono, não do agente.

## O que isso libera

Configuração que só existe na plataforma passa a ter efeito pela Vercel:

| etapa | o que configura | arquivo |
| --- | --- | --- |
| 025 | HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | `vercel.json` |
| 026 | Content-Security-Policy (primeiro em `Report-Only`) | `vercel.json` |
| 028 | CORS das edges — **não** depende de trilha, é edge function no Supabase | `_shared/cors.ts` |

## Como reconferir

```bash
curl -sI https://hello-v3.vercel.app/ | grep -iE "strict-transport|x-frame|x-content-type|referrer-policy|content-security"
```

Cabeçalho que não aparecer significa: ou a etapa não foi mergeada, ou o deploy
de produção não rodou depois dela.

## Pendência do dono (não é código)

Para o agente operar o painel da Vercel (variáveis de ambiente, domínio, rollback)
é preciso conectar a conta do team `promo-brindes-2027` nas sessões de agente. Enquanto isso não
acontece, toda mudança de deploy entra por arquivo versionado (`vercel.json`), que é
o caminho que já está em uso.
