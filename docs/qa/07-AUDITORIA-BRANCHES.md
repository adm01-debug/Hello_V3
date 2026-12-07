# 07 — Auditoria das branches órfãs (2026-12-07)

> Pergunta que este documento responde: **sobrou trabalho de algum agente de IA fora da `main`?**
> Método: para cada branch remota não mergeada, comparar **conteúdo** (blob hash e `diff` por arquivo) contra
> a `main`, não o histórico. Histórico engana — squash, resgate por outro caminho e migration renomeada
> fazem o `git cherry` acusar "pendente" para código que já está na `main`.

## Resultado

**Nenhum trabalho se perdeu.** Das 78 branches remotas vivas fora da `main`:

| Situação | Branches | Prova |
|---|---:|---|
| Arquivos todos na `main`, conteúdo **idêntico byte a byte** | 6 | `git rev-parse origin/main:<f>` = `origin/<branch>:<f>` |
| Conteúdo presente na `main` em versão **mais nova** | 68 | `git log -1 origin/main -- <f>` posterior ao commit da branch |
| Trabalho **vivo em PR aberta** | 4 | #654, #655, #656, #659 |
| Migration com **timestamp diferente**, mesma função | 9 | comparadas por slug em `supabase/migrations` |

Símbolos exportados exclusivos das branches foram procurados um a um em `src/` e `supabase/functions/` da
`main`. Os únicos ausentes são **renomeações** (`computeScorecard` → `computeScore`; `SlaComplianceRecente`
e `SlaComplianceAgregado` → `SlaComplianceRow` e `SlaComplianceByChannel`) ou pertencem a PRs abertas.

## Garantia de não perda

Mesmo as branches já absorvidas foram **arquivadas fora do disco**: cada uma tem tag remota
`arquivo/20261207/orfa-<nome>`, então nenhuma pode desaparecer por remoção de branch, e há `git format-patch`
de todas em `/tmp/resgate` durante a auditoria. A tag é o registro permanente.

## O que a auditoria pegou de fato

Três defeitos reais só apareceram porque o conteúdo foi comparado, e não o histórico:

1. **`useSLA` somava no navegador** — a correção (RPC `get_sla_compliance` agregando no banco) existia só em
   branch; a `main` ainda trazia até 2.000 conversas para somar no cliente. Já resolvido na época pela #632.
2. **`notifications.source_type` sem `voip_quality_alerts`** — o bridge falhava e **nenhum alerta de qualidade
   VoIP virava notificação**. Já resolvido pela `20261205171000`.
3. **`hold_events_orfaos`** — a `main` tinha a migration `20261205010000`, mas produção tinha rodado a
   `20261205090000`; o ledger (`20261205091000`) foi criado para o banco parar de tentar reaplicar. Já resolvido.

## Regra que fica

Antes de apagar qualquer branch: `git rev-parse origin/main:<f>` contra `origin/<branch>:<f>` para **cada**
arquivo. Sem isso, "está na main" é suposição. Branch removida sem tag = trabalho perdido.

## Stashes

Quatro stashes pendentes em `.git` (invisiveis no GitHub, so existem no disco). Cada um foi comparado com a
`main` de hoje:

| Stash | Conteudo | Veredito |
|---|---|---|
| `stash@{0}` — vitest 5.1.2 | troca `jest-dom` por `jest-dom/vitest` em `src/test/setup.ts` | **obsoleto**: a `main` ja importa `@testing-library/jest-dom/vitest` e ja esta em vitest 5.1.2 / jest-dom 8.0.0 |
| `stash@{1}` — espelho colaboradores | contador `notificacoes_criadas` do `queue_health_watchdog` | **nao aplicar**: conta 1 por fila, mas a sonda `etapa_232` exige o numero de linhas inseridas; a `main` conta cada insert e passa |
| `stash@{2}` — senha SIP vault | base de 04/12 anterior ao Vault | **nao aplicar**: reverteria `sip-secret` e `ldap-sync` para XOR com `SUPABASE_SERVICE_ROLE_KEY`, exatamente a regressao que as etapas 018/019/022 removeram |
| `stash@{3}` — etapa 125 | `useScorecards` reimplementa a transicao inline | **obsoleto**: a `main` (#648) usa a regra canonica `canTransitionScorecard` de `@/lib/scorecardTransitions` |

Nenhum dos quatro carrega trabalho unico. Ficam onde estao (nao apagar sem tag) e nao devem ser aplicados.
