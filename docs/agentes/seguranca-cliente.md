# Destino de `src/lib/security/` (etapa 295)

Os 17 módulos de `src/lib/security/` (741 linhas + 9 arquivos de teste) **não tinham
nenhum importador de produção**. Era só o barrel `index.ts` reexportando os outros 16, e
os testes importando do barrel. O `git grep "from '@/lib/security'"` fora de `__tests__`
retornava **0 arquivos**, e nenhuma função exportada (`sanitizeInput`, `buildCSPHeader`,
`getSecurityHeaders`, `RateLimiter`, `decodeJWTPayload`, `scanForSecrets`,
`rotateApiKey`, `validateSecurityHeaders`…) aparecia em `src/` fora do próprio diretório.

O módulo nasceu como se houvesse um servidor Node com `helmet`. Numa SPA estática os
cabeçalhos só podem vir da plataforma.

## Decisão, um por um

| módulo | destino | por quê |
|---|---|---|
| `helmet-config.ts` | removido | `vercel.json` (etapas 025/026) é quem serve os cabeçalhos |
| `content-security-policy.ts` | removido | a CSP vive no `vercel.json`, em Report-Only |
| `hsts-headers.ts` | removido | HSTS é cabeçalho de resposta — só a plataforma emite |
| `https-enforcer.ts` | removido | `window.location` não protege nada; o redirect é da plataforma |
| `cors-config.ts` | removido | CORS das edges é `_shared/cors.ts`, que tem `buildCorsHeaders` próprio |
| `security-headers-validator.ts` | removido | validava cabeçalhos que a SPA nunca emitiu |
| `rate-limiter.ts` | removido | freio no cliente não freia atacante; o real é `_shared/rate-limit.ts` na edge |
| `jwt-handler.ts` | removido | o `supabase-js` renova e decodifica o token; `decodeJWTPayload` era decorativo |
| `csrf-token.ts` | removido | SPA com token no `Authorization` não usa cookie de sessão; não há CSRF a cobrir |
| `api-key-rotation.ts` | removido | rotação de chave é operação de servidor, não do browser |
| `secrets-scanner.ts` | removido | escaneava segredos no bundle em tempo de execução; o CI já faz isso |
| `penetration-test-reporter.ts` | removido | gerava relatório que nenhuma tela renderiza |
| `encryption.ts` | removido | `generateEncryptionKey`/`encryptData`/`decryptData` sem chamador; `arrayBufferToBase64` era variante base64 **padrão**, e o WebAuthn usa a variante base64url de `src/lib/webauthn/webauthn-utils.ts:9,21` |
| `input-sanitizer.ts` | removido | a validação de entrada é Zod (`src/lib/validation/`, 13 schemas usados com `zodResolver`) |
| `xss-prevention.ts` | removido | só há **1** `dangerouslySetInnerHTML` (`components/ui/chart.tsx`) e ele recebe CSS gerado, não entrada de usuário |
| `sql-sanitizer.ts` | removido | o cliente fala PostgREST, que parametriza; `sanitizeSQL` no browser dá falsa segurança |
| `index.ts` | removido | era só o barrel dos 16 acima |

## O que substitui cada preocupação

- **Cabeçalhos HTTP** — `vercel.json` (etapas 025 e 026)
- **Validação de entrada** — `src/lib/validation/*.ts` com Zod, e o Zod das edges
- **Rate limit** — `supabase/functions/_shared/rate-limit.ts`
- **CORS** — `supabase/functions/_shared/cors.ts`
- **Segredos no bundle** — `scripts/ci/check-env-example.mjs` e o guard de edge

## Para reverter

`git revert` do commit desta etapa traz os 17 arquivos e os 9 testes de volta. Nenhum
deles dependia de outro código do repositório, então a reversão é limpa.