# Onda 5 — o que o sistema passou a reportar

> **Leia isto primeiro.** A onda 5 trocou o sistema de "silencioso" para "falante".
> Se nas primeiras semanas você vir **mais** mensagens de erro na tela do que via antes,
> **isso é a correção funcionando, não uma piora.** Antes, esses erros aconteciam do mesmo
> jeito — só que ninguém ficava sabendo. O que mudou é que agora eles aparecem, podem ser
> contados e podem ser consertados.

Documento de fechamento das etapas 181 a 234 (achados A-052 a A-064 e A-104).
Uma linha por item, em linguagem de negócio.

---

## (a) O que passou a ser reportado, por tela

Antes, uma gravação que falhava devolvia sucesso para a tela. O operador achava que
tinha salvado. O dado simplesmente não existia. Isso acabou nas etapas 181–201.

| Tela / operação | O que antes passava em silêncio | O que aparece agora |
|---|---|---|
| Ciclo de chamada (atender, transferir, encerrar) | Falha ao gravar o desfecho da chamada | Aviso de erro com botão de tentar de novo; a chamada não fica "pela metade" |
| Desfecho e tempo de espera da chamada | Erro engolido; relatório saía com número menor | Erro explícito na tela e registro para diagnóstico |
| Trilha de auditoria (quem mudou o quê) | Ação acontecia, mas o registro sumia | A tela avisa que a auditoria não foi gravada |
| Sessão e login | Falha ao gravar histórico de acesso | Aviso no acesso; o usuário sabe que o registro pode estar incompleto |
| Conversas e mensagens | Mensagem "enviada" que não foi gravada | Erro visível; a mensagem não desaparece da tela |
| Gamificação e ranking | Ponto de agente que não contava | Aviso no painel de ranking |
| Armazenamento (arquivos, gravações) | Upload "concluído" sem arquivo | Erro explícito com o motivo |
| **Contatos** (etapa 190) | Salvar contato com telefone duplicado não avisava | Mensagem diz o que aconteceu e não fecha o formulário |
| **Alertas de contato** (etapa 189) | Alerta criado sem aparecer para ninguém | Erro na criação do alerta |
| **Contas / empresas** (etapa 191) | Edição de conta recusada em silêncio | Erro com a regra que barrou |
| **Ramais** (etapa 192) | Ramal não vinculado sem aviso | A tela de administração mostra a falha |
| **Relatório de tronco** (etapa 193) | Erro de consulta virava "0 chamadas" | Mensagem de erro em vez de zero enganoso |
| **Painel de fila** (etapa 197) | Consulta falhava e o painel mostrava zero | "Não foi possível carregar" com botão de tentar de novo |
| **Painéis de segurança** (etapa 198) | Idem | Idem |
| **IPs permitidos** (etapa 199) | Idem | Idem |
| **Ranking, scorecards e planos de sucesso** (etapa 200) | Idem | Idem |
| **Histórico de chamadas** (etapa 206) | "Carregar mais" com troca de filtro misturava páginas | A lista reinicia corretamente e não duplica |
| **Favoritos do discador** (etapa 207) | Reordenação gravada antes de persistir | O histórico só é gravado depois que a ordem foi salva |

**O padrão adotado (etapas 202 e 203):** toda tela de operação tem três estados visíveis —
carregando, vazio ("nada aqui ainda") e erro (com o motivo e um botão de tentar de novo).
Nenhuma tela fica em branco sem explicação.

---

## (b) Os guards novos do CI — o que cada um impede de voltar

Estes verificadores rodam automaticamente em toda alteração de código. Se alguém
reintroduzir um dos problemas consertados, o código **não passa**.

| Guard | O que impede de voltar |
|---|---|
| `guard-supabase-error.mjs --check` (etapa 196) | **Gravação cega**: salvar no banco sem tratar o erro. É o guard que protege todo o item (a) acima |
| `codemod-safe-number.mjs --check` (etapas 021/022) | Conversão de texto para número que devolve `NaN` em silêncio para dentro do banco |
| `guard-edge-numeric.mjs --check` | Mesma conversão insegura dentro das funções de servidor (edge) |
| `audit-edge-functions.ts` | Função de servidor sem a proteção de prazo/erro padrão |
| `check-env-example.mjs` | Variável de ambiente usada no código e esquecida no `.env.example` (deploy quebra em produção) |
| `check-dark-theme.mjs` | Cor de texto escura sem par no tema escuro (texto ilegível) |
| `check-claude-md-integrity.mjs` | Instruções dos agentes de IA apagadas por engano |
| `check-bundle-budget.mjs` (etapa 179) | Tamanho do pacote por rota acima do teto — a tela demora a abrir |
| `bun audit --audit-level=high` (etapa 282) | Dependência com vulnerabilidade alta ou crítica conhecida |
| Guard de `fetch` sem prazo (etapa 212) | Chamada de rede que pode pendurar para sempre |
| Testes E2E do Playwright | Fluxo principal quebrado (login, softphone, painel) |

---

## (c) Onde o sistema agora avisa sozinho

Antes, um problema de madrugada só era descoberto quando o cliente ligava.

| Vigia | O que ele percebe | Como avisa |
|---|---|---|
| **Erro do navegador** (etapa 230) | Erro de JavaScript na tela do usuário | `src/lib/error-tracking.ts` registra cada relato com o caminho da página e o identificador de correlação |
| **Correlação de ponta a ponta** (etapa 229) | Erro que aconteceu no navegador e o mesmo erro no servidor | O mesmo identificador liga os dois; dá para seguir o caso inteiro |
| **Cron falhando** (etapa 231) | Tarefa agendada que não rodou | Registro e alerta na área administrativa |
| **Fila que pode encher** (etapa 232) | Fila de chamadas ou de webhooks crescendo | `queue_health_watchdog` mede e avisa antes de travar |
| **Softphone** (etapa 233) | Perda de conexão com o tronco SIP | Estado visível na própria tela de chamada, sem o operador precisar adivinhar |
| **Resiliência de servidor** (etapa 234) | Serviço externo fora do ar | O sistema degrada de forma definida (usa o último valor bom) em vez de quebrar |
| **Catálogo de migrations** (semanal) | Banco de produção sem uma alteração que já está no código | Issue automática "Migrations pendentes no banco de producao" |
| **Inventário semanal** | Mudança no estado do ambiente | Relatório semanal |

---

## O que esperar nas próximas semanas

1. **Aumento de mensagens de erro na primeira semana** — é esperado e desejável. É a
   dívida antiga aparecendo para ser paga.
2. **Se o volume não cair depois de alguns dias**, isso é informação sobre o estado real
   do sistema: existe um problema de verdade em alguma tela. O caminho é consertar a causa,
   nunca esconder a mensagem de novo.
3. **Nenhuma funcionalidade foi removida.** Todo aviso novo é adicional.

## Verificação

- Etapas cobertas: 181–234, conforme marcadas em `docs/qa/05-PROGRESSO.md`.
- Guards listados conferidos em `.github/workflows/ci.yml` (linhas 32–52, 179 e 203).
- Testes de comportamento: `src/lib/__tests__/error-boundaries.test.tsx`,
  `src/components/calls/__tests__/UnifiedSoftphone.falhas.test.tsx`,
  `src/components/error-boundary/__tests__/ErrorBoundary.chunk.test.tsx`.