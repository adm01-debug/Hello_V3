# Porta `indicadores-360` — Hello V3

Contrato do Promo 360, decisão Q70 (23/12/2026). Modelo:
`Promo_360_V1/docs/contratos/indicadores-360/_modelo.md`.

Porta: `GET /rest/v1/rpc/indicadores_360_hello`. Somente leitura. Cabeçalhos: `apikey` e
`Authorization: Bearer` com a chave **publicável** do projeto, e a chave de leitura em
`X-Indicadores-Chave`. A chave nunca vai no endereço. Uma por consumidor em
`public.indicadores_360_chaves` (guarda só o hash sha256). Chave ausente, inválida ou desativada →
**401**.

Data de estreia: `2027-01-05`. Antes dela a porta devolve `itens: []`.

## Indicadores servidos

| Código | Indicador | De onde sai | Unidade |
| --- | --- | --- | --- |
| `P09.F2.I01` | Ligações feitas | `call_sessions.direction = 'outbound'` no dia | `ligacoes` |
| `P09.F2.I02` | Ligações recebidas | `call_sessions.direction = 'inbound'` no dia | `ligacoes` |
| `P09.F1.I05` | Ligações perdidas | `call_sessions.status = 'missed'` no dia | `ligacoes` |
| `P10.F10.I03` | Ligação sem registro | chamada concluída sem atendente nem colaborador, no mês | `ligacoes` |
| `P13.F6.I03` | Custo de IA | `ia_uso_diario.chamadas` somadas no mês | `chamadas_ia` |

Sem dado no recorte → o item **não vai** na resposta. Nunca zero no lugar de "sem dado".

## O que ainda não entrega (e por quê)

Medido em produção em 29/12/2026:

| Indicador | Estado | Falta |
| --- | --- | --- |
| `P09.F2.I01`/`I02`, `P09.F1.I05` | **Pronto**: 43.268 chamadas em `call_sessions` (2019-09 a 25/12/2026); no dia 25/12 há saída, entrada e perdida reais | nada |
| `P13.F6.I03` custo de IA | **Parcial**: `ia_uso_diario` existe mas está **vazia** (0 linhas). A porta informa volume de chamadas de IA, **não** reais: não há coluna de valor gravado. Inventar reais a partir de chamadas seria número falso | coluna de custo em `ia_uso_diario` e o preenchimento pela função que chama a IA |
| `P13.F6.I01` custo mensal do sistema | não servido | depende de fatura do fornecedor, fora do sistema |
| `P10.F10.I03` ligação sem registro | **Pronto**, porém **toda chamada atual tem atendente**: o item só aparece quando houver chamada órfã | nada |
| `voip_trunk_usage_metrics` | **Não serve ainda**: 3 linhas, todas de 15/05/2026 | a medição por tronco precisa voltar a gravar |

## Sem dado pessoal

Nenhum nome, telefone ou texto de conversa viaja. A chave do colaborador só entraria se o recorte
fosse por pessoa, e hoje nenhum item é.
