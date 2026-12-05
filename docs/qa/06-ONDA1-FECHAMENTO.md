# ONDA 1 — o que continua aberto

**Estado em 2026-12-05**, lido de `05-PROGRESSO.md` (fonte da verdade, mantida etapa a etapa). São 51 etapas; 50 concluídas e 1 parcial. Este documento é o resumo de negócio — o detalhe e a evidência de cada uma estão no progresso.

## (a) Concluídas — 50 de 51

Cada uma das etapas 001 a 054 (exceto a 053) está marcada com `[x]` em `05-PROGRESSO.md` e traz, na mesma linha, a evidência que a fechou: commit, PR, saída de comando ou medição em produção. Nada aqui foi marcado por suposição.

## (b) Parcial — 1

| Etapa | O que já existe | O que falta |
| --- | --- | --- |
| **053 — teste de RLS que realmente toca o banco** | a suíte real `supabase/tests/*_rls_test.sql` (43 arquivos, `SET LOCAL role` + `request.jwt.claims`, transação revertida) roda em todo PR que toque migration e no agendamento diário; e a PR #565 entrega **52/52** num Postgres descartável | decidir se o Postgres descartável vira job de CI desde o zero (hoje é o caminho de verificação manual documentado na PR #565) — a suíte já cobre o risco real, o que falta é automatizar o ambiente |

## (c) Decisões do dono

Estas foram entregues tecnicamente e esperam **só** a palavra do dono:

| Tema | O que está pronto | O que o dono precisa dizer |
| --- | --- | --- |
| Trilha de auditoria (`audit_logs`) | retenção preparada para as outras tabelas (PR #603); `audit_logs` **deliberadamente fora** | quantos meses a trilha fica guardada (risco legal) |
| Tabelas sem consumidor (`password_reset_tokens`, `email_verification_tokens`, `queue_skill_requirements`) | medidas em 0 linhas e sem referência no código (PR #601); `account_journey_history` foi **retirada** da lista por ter consumidor | autorizar a remoção |
| Índices sem uso | medição feita e procedimento de descarte seguro no banco (PR da etapa 294) | autorizar o descarte depois da janela de 14 dias |
| Limite de conexões | medido: folga > 90% com 60 conexões | nada a fazer agora; reavaliar quando passar de 70% |