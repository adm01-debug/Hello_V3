# Remensuração de estado — o que envelheceu nos documentos da auditoria

> **Leia isto primeiro.** A auditoria original (`00-RESUMO.md`) foi escrita em 22/11/2026
> sobre o commit `b712310`. De lá para cá o sistema recebeu **315 migrations** e cerca de
> 300 correções. Vários avisos daquele documento **não são mais verdade** — e um documento
> que assusta sem motivo é tão ruim quanto um que esconde problema: ele ensina a não
> confiar no relatório.
>
> Este documento **não apaga** a auditoria. Ele diz, item por item, o que foi conferido
> hoje (04/12/2026) contra o banco de produção, e o que sobrou de verdade.

---

## 1. Como isto foi medido

Toda afirmação abaixo veio de consulta ao banco de produção `cfmlmcdyjuotqobjapng`
(por SQL, não por leitura de documento) ou de leitura do código no commit desta branch.
Onde não houve medição, está escrito **NÃO VERIFICADO**.

---

## 2. Os 10 maiores riscos do resumo original — estado em 04/12/2026

| # | Risco original | Estado hoje | Evidência |
|---|---|---|---|
| 1 | "As ligações não são gravadas; banco com zero chamadas" | **REMOVIDO** | `call_sessions` tem **101 registros**, todos `completed`, do período 15/05/2026 a 22/11/2026 (50 deles nos últimos 30 dias). A gravação existe e funciona. |
| 2 | "Os painéis não conseguem ficar vermelhos; `/status` anuncia 100% sem medição" | **REMOVIDO** | `src/pages/Status.tsx` hoje tem 5 estados distintos: carregando, erro ("Não foi possível carregar o status"), `overallOk`, `overallWarn`, `overallUnknown` ("Sem medição no período") e incidente. O caso "sem dado" deixou de virar "tudo bem". Os números vêm de `status_trunk_daily`/`status_webhook_daily`, funções SQL conferidas (etapa 240) que leem `voip_trunk_health_checks` de verdade. |
| 3 | "Qualquer estranho trava o acesso de qualquer operador" | **REMOVIDO** | Etapas 001–003 e 031: bloqueio de login falha fechado, `record_failed_login`/`record_successful_login` sem `EXECUTE` para `anon`, e o reset de senha não revela se a conta existe. |
| 4 | "A busca nas gravações não pede login" | **REMOVIDO** | Etapa 004: `search-calls` exige autenticação e deixou de usar a service_role. |
| 5 | "Uma das telas de discagem ignora a lista não perturbe" | **REMOVIDO** | Etapas 034–036: a barreira foi para dentro de `initiateCall`, vale nas três telas de discagem e falha fechada. |
| 6 | "A importação da lista não perturbe conta sucesso sem gravar" | **REMOVIDO** | Etapas 038 e 039: a importação confere o resultado linha a linha e reconcilia a lista. |
| 7 | "As senhas de telefonia não estão criptografadas (XOR)" | **REMOVIDO** | Etapas 018–022: tudo migrado para o cofre do banco, XOR e coluna antiga removidos. Conferido: `voip_trunks.vault_secret_name` existe e os RPCs `voip_trunk_secret_*` estão em produção. |
| 8 | "O discador pode ligar duas vezes para a mesma pessoa" | **REMOVIDO** | Trigger `dialer_queue_espelha_campanha` ativo na fila do discador (verificado em `pg_proc`). |
| 9 | "Repositório público com proteções desligadas" | **REMOVIDO** | Etapa 001 (secret scanning, push protection, Dependabot) e 042 (branch `main` protegida). |
| 10 | "Dá para enviar e-mail em nome da empresa para qualquer endereço" | **REMOVIDO** | Etapas 009 e 010: os dois relays fechados — a função só manda o e-mail que ela mesma monta. |

**Resultado: 10 dos 10 riscos do topo do resumo original estão fechados.** O documento
`00-RESUMO.md` precisa, portanto, ser lido como **fotografia de 22/11**, não como estado atual.

---

## 3. Números de hoje (banco de produção, 04/12/2026)

| Medida | Valor | Comentário |
|---|---:|---|
| Tabelas em `public` | **171** | |
| Tabelas **sem RLS** | **0** | Toda tabela de dados tem regra de acesso ligada |
| Policies sem `TO` (que é "vale para qualquer um") | **0** | Etapa 052 cumpriu o objetivo |
| Funções `SECURITY DEFINER` acessíveis por `anon` | **2** de negócio, **4** gatilhos | As 2 são `status_trunk_daily`/`status_webhook_daily`: acesso anônimo **intencional** (página pública de status, etapa 240) e devolvem só contagem diária de disponibilidade, nenhum dado de cliente. Os 4 gatilhos não são chamáveis por RPC (retornam `trigger`). |
| Migrations no repositório | **315** | Banco vazio é recriado do zero com 315/315 aplicando sem falha (`banco-virgem.yml`, verde) |
| Funções de cron respondendo ao token do cofre | **7 de 7** | 5 corrigidas nesta onda (etapa 083), 2 já corretas |

---

## 4. O que continua **de pé** no resumo original

Estes não foram remedidos e seguem valendo:

1. **A regra de DNC/horário ainda não tem barreira no servidor** (etapa 037). É a única
   porta que o resumo original apontou e que continua aberta por decisão pendente.
2. **As tabelas de conteúdo de conversa estão vazias**: `conversation_messages`,
   `call_summaries` e `hold_events` com **0 linha**, enquanto `call_sessions` tem 101.
   Leitura de negócio: as **ligações** entram, mas o **conteúdo** delas (resumo, transcrição,
   tempo de espera) e as **mensagens de WhatsApp** não chegam ao banco. Isso não é falha de
   segurança — é entrada de dado que não acontece. Liga com as etapas 068 e 162.

---

## 5. Documentos que não podem mais ser lidos como estado atual

Não foram apagados (são histórico e alguns contêm achados ainda válidos), mas passam a
trazer um aviso no topo:

| Documento | Por quê |
|---|---|
| `00-RESUMO.md` | Os 10 riscos do topo estão fechados (§2) |
| `03-ACHADOS.md` | 133 achados medidos no commit `b712310`; a maioria remediada nas 300 etapas |
| `04-PLANO.md` | O plano de 300 passos foi executado; 297 de 302 etapas concluídas |
| `01-INVENTARIO.md` | Inventário do código de 22/11; hoje são 315 migrations e mais edges |

**A fonte da verdade do estado é sempre `05-PROGRESSO.md`** (uma linha por etapa, com a
evidência de execução) e os `06-ONDA*-FECHAMENTO.md` (o resultado em linguagem de negócio).
