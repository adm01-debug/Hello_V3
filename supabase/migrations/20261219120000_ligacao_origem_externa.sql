-- Origem externa da ligacao (Fase A4 do plano telefone -> Hello V3).
--
-- Desde a etapa do deep link (/calls?tel=...&origem=...&ref=...) o Hello recebe
-- de qual sistema veio o numero, mas a informacao morria na tela: o softphone so
-- exibia "Numero recebido do <sistema>" e call_sessions era gravado sem nenhum
-- vinculo. Resultado: nao da para responder "quantas ligacoes sairam do Singu"
-- nem voltar da ligacao para o registro que a originou.
--
-- Duas colunas na propria call_sessions (e nao uma tabela nova) porque a origem
-- e um atributo da ligacao, nasce junto com ela e nunca muda depois.
alter table public.call_sessions
  add column if not exists origem_sistema text,
  add column if not exists origem_ref text;

comment on column public.call_sessions.origem_sistema is
  'Sistema que pediu a ligacao via deep link (singu|champions|supply|finance|dp|loggi|lalamove|estoki|zapp|gifts). Nulo quando o operador discou direto no Hello.';
comment on column public.call_sessions.origem_ref is
  'Identificador do registro no sistema de origem (id do contato, da OS, do pedido). Nulo quando nao veio ref no deep link.';

-- Indice parcial: a consulta util e sempre "ligacoes que vieram de fora", que e
-- a minoria das linhas. Sem o WHERE o indice carregaria todas as ligacoes
-- discadas no proprio Hello, que tem origem_sistema nulo.
create index if not exists idx_call_sessions_origem
  on public.call_sessions (origem_sistema, origem_ref)
  where origem_sistema is not null;
