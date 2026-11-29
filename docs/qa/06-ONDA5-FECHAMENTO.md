# Onda 5 — fechamento

**Etapa 235** · Escopo: as etapas 181 a 234 (as que estão concluídas até 29/11/2026).

A onda 5 tirou o sistema do silêncio. Antes, uma falha de rede, um cron parado ou uma edge fora do ar
aconteciam sem que ninguém soubesse. Agora aparecem. **Um aumento no número de mensagens de erro na
primeira semana é esperado, e é a correção funcionando** — não é piora. Se aparecerem muitos erros,
isso é informação sobre o estado real do sistema, não motivo para escondê-los.

---

## 1. O que passou a ser reportado ao usuário

| Onde | Antes | Agora |
| --- | --- | --- |
| Histórico de chamadas | "Carregar mais" e troca de filtro podiam se cruzar e mostrar a lista errada | A lista sempre corresponde ao filtro atual (etapa 206) |
| Agendamento de retorno ao cliente | A falha era engolida e o retorno simplesmente não existia | O erro aparece na tela e o registro não fica "meio feito" (205) |
| Chamadas de IA (resumo, sentimento, transcrição) | A tela ficava carregando até o navegador desistir | Resposta em até 20 s; passou disso, mensagem clara de indisponível com um código de rastreio (209, 210) |
| Envio de e-mail e integrações | Pendurava sem prazo | Prazo e mensagem de indisponível (210) |
| Uma edge chamando outra | Pendurava a requisição inteira | Metade do orçamento (10 s) e resposta 503 explícita (211) |
| Erro devolvido por qualquer função de back-end | Mensagem sumia e sobrava "Failed to fetch" | Mensagem real do servidor, com tipo de erro (validação, sessão, limite, fora do ar) e campos inválidos destacados (213) |
| Bitrix (CRM) | Uma falha momentânea derrubava a operação | Tenta de novo com espera antes de desistir (215) |
| Ações de escrita (salvar, criar, aprovar) | Dois cliques rápidos gravavam duas vezes | O segundo clique é bloqueado enquanto o primeiro roda (218) |
| Listas depois de salvar | Podia continuar mostrando o dado velho | A lista se atualiza sozinha após a gravação (219) |
| Atualizações otimistas | Em caso de erro, a tela ficava com o valor que nunca foi salvo | Volta ao valor anterior e avisa (220) |
| Filtros em telas com cache | Trocar o filtro podia reaproveitar o resultado do filtro anterior | Cada filtro tem seu próprio cache (221) |
| Sessão expirada | A tela ia para o login e **o que estava digitado se perdia** | Um diálogo pede a senha por cima da tela; o formulário continua preenchido (222) |
| Duas abas abertas | Sair em uma deixava a outra "logada" | As abas se sincronizam ao sair e ao entrar (223) |
| Geolocalização do contato | Chamada crua e sem limite, podia ser abusada | Servidor e navegador protegidos e unificados (228) |
| Telefone (softphone) | Falha de conexão ficava invisível, parecia só "não funcionar" | Estado de falha visível, com o motivo (233) |

## 2. Guards novos no CI — o que cada um impede

Todos rodam no workflow `ci.yml`, no job **Lint • Type-check • Test • Build**, a cada PR.

| Guard | Impede |
| --- | --- |
| Integridade das instruções para agentes | `AGENTS.md` e `docs/agentes/` divergirem do código e um agente ser instruído a fazer o errado |
| `parseInt`/`parseFloat` proibidos fora de `safe-number.ts` | Número virar `NaN` em silêncio no meio de um cálculo financeiro |
| Edge Functions com coerção numérica insegura | O mesmo defeito no back-end |
| Gravações cegas no cliente Supabase | `update` sem filtro, que reescreveria a tabela inteira |
| Auditoria estática das Edge Functions | Edge nascer sem verificação de autenticação — e também `fetch` sem prazo (etapa 212): a chamada externa sem `signal` é acusada, e não entra na baseline de dívida |
| Bundle budget por rota | A tela inicial engordar sem ninguém perceber |
| Vulnerabilidades não aumentaram | Entrar dependência com CVE nova |
| Edge Function Type-check (Deno) | Erro de tipo passar no front e quebrar a função |

## 3. Onde o sistema agora avisa sozinho

| Situação | Como o aviso chega |
| --- | --- |
| Cron não rodou | Notificação para os administradores, um aviso por falha, sem repetir a cada hora (231) |
| Fila de trabalho enchendo (sincronização do CRM) ou item preso há mais de 1 h | Notificação automática, no máximo um aviso a cada 6 h por fila (232) |
| Muitas notificações não lidas (>500) | Mesmo aviso da fila — sinal de que alguém deixou de olhar (232) |
| Erro no navegador do usuário | Passa a ser registrado, em vez de sumir no console (230) |
| Webhook recebido e ainda não processado | Fica guardado em `webhook_inbox`, com prazo de retenção e sem perder evento repetido (226) |
| Duas pessoas editando o mesmo registro | A segunda gravação é recusada com um conflito explícito, em vez de sobrescrever a primeira (225) |

## 4. O que ainda não está ligado

- O `code` de erro das 77 edges (etapa 213) só existe no código: o deploy das funções está bloqueado
  porque o `SUPABASE_ACCESS_TOKEN` do repositório está inválido (401 no workflow "Deploy edge functions").
  Até a renovação, o front já se beneficia do leitor novo, mas o back-end em produção ainda devolve o
  formato antigo.
- Etapas 224, 225, 226 e 232 estão implementadas e verificadas, mas a PR está aberta aguardando merge
  porque mexem em banco de produção (regra 8).
- Etapa 227 (fila de retentativa de webhooks) ainda não foi feita: depende de decisão de arquitetura.
- Etapa 229 e 207 seguem abertas.

## 5. Como reverter

Nenhuma etapa desta onda altera contrato de dados de forma irreversível. Rollback de front é o revert
da PR; as mudanças de banco (224–232) são aditivas — tabela, função e job novos, nada removido.