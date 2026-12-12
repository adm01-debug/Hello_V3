-- Base de conhecimento inicial: categorias e artigos de operação.
-- Idempotente por `slug`: reexecutar não duplica, e não sobrescreve artigo
-- já editado pela tela /knowledge.
-- Os embeddings são gerados depois pela tela (botão "Reindexar busca"),
-- porque o trigger handle_kb_article_change() é apenas um placeholder.

insert into public.kb_categories (name, slug, description, icon, sort_order, is_published)
values
  ('Primeiros passos', 'primeiros-passos',
   'Acesso, papéis e visão geral do sistema de telefonia.', 'Rocket', 1, true),
  ('Softphone e chamadas', 'softphone-e-chamadas',
   'Fazer, receber, transferir e recuperar chamadas.', 'Phone', 2, true),
  ('Filas e roteamento', 'filas-e-roteamento',
   'Como a chamada chega ao agente certo e como acompanhar a fila.', 'GitBranch', 3, true),
  ('Qualidade e coaching', 'qualidade-e-coaching',
   'Scorecards, coaching e qualidade de voz.', 'Award', 4, true),
  ('CRM e compliance', 'crm-e-compliance',
   'Contatos, negócios, lista de não perturbe e auditoria.', 'ShieldCheck', 5, true)
on conflict (slug) do nothing;

insert into public.kb_articles (category_id, title, slug, content, excerpt, tags, status, published_at)
select c.id, v.title, v.slug, v.content, v.excerpt, v.tags, 'published', now()
from (values
  -- Primeiros passos
  ('primeiros-passos',
   'Como entrar no sistema com segurança',
   'como-entrar-no-sistema-com-seguranca',
   E'Objetivo\nAcessar o sistema com a sua conta nominal e manter a sessão protegida.\n\nPasso a passo\n1. Abra a tela de login e informe seu e-mail corporativo e senha.\n2. Se a sua conta tiver segundo fator ativado, informe o código do aplicativo autenticador.\n3. Confirme o navegador na tela de dispositivos confiáveis, se ela aparecer.\n4. Ao entrar, você cai na tela de discagem; a barra lateral mostra apenas as telas liberadas para o seu papel.\n\nObservações\n- Nunca compartilhe senha ou código de segundo fator: toda ação fica registrada no log de auditoria com o seu usuário.\n- Para trocar senha, use a opção de recuperação; o administrador aprova o pedido antes da troca.\n- Sessões abertas podem ser encerradas remotamente em /sessions.',
   'Login nominal, segundo fator e sessões confiáveis.',
   array['login','acesso','seguranca','senha']::text[]),
  ('primeiros-passos',
   'Quais são os papéis e o que cada um pode fazer',
   'quais-sao-os-papeis-e-permissoes',
   E'Objetivo\nEntender o que muda entre visualizador, agente, supervisor e administrador.\n\nPasso a passo\n1. Visualizador: acompanha painéis e relatórios, sem operar telefonia.\n2. Agente: faz e recebe chamadas, cadastra contatos, consulta a base de conhecimento e recebe coaching.\n3. Supervisor: tudo do agente mais filas, painéis de supervisão, scorecards, campanhas e relatórios.\n4. Administrador: tudo do supervisor mais configuração de troncos, ramais, papéis, auditoria e segurança.\n\nObservações\n- O menu lateral é montado a partir do papel: se uma tela não aparece, é intencional.\n- O papel fica no seu perfil e é alterado somente por administrador em /roles.\n- Nenhum usuário altera o próprio papel.',
   'Diferença prática entre visualizador, agente, supervisor e administrador.',
   array['papeis','permissoes','perfil','acesso']::text[]),
  ('primeiros-passos',
   'Como usar o quadro de ramais (BLF)',
   'como-usar-o-quadro-de-ramais-blf',
   E'Objetivo\nVer em tempo real quem está livre, ocupado ou tocando, e discar com um clique.\n\nPasso a passo\n1. Abra /blf.\n2. O cartão de cada ramal mostra o estado atual do colega.\n3. Clique no cartão para discar para aquele ramal.\n4. Use a atualização automática para manter o painel vivo durante o turno.\n\nObservações\n- O quadro é leitura: ele não altera a configuração do ramal.\n- Ramal sem presença conhecida aparece como indisponível até o próximo ciclo de atualização.',
   'Painel de presença dos ramais com discagem em um clique.',
   array['blf','ramais','presenca','discagem']::text[]),

  -- Softphone e chamadas
  ('softphone-e-chamadas',
   'Fazer e receber uma chamada no softphone',
   'fazer-e-receber-uma-chamada-no-softphone',
   E'Objetivo\nOperar a chamada pela tela de discagem, sem telefone físico.\n\nPasso a passo\n1. Abra a tela inicial de discagem e confirme que o softphone está conectado ao tronco.\n2. Digite o número ou escolha um contato recente e clique em discar.\n3. Durante a chamada, a barra mostra o tempo, o codec e a latência da conexão.\n4. Ao final, o resultado é gravado na sessão de chamada e aparece em /history.\n\nObservações\n- Para receber, mantenha a aba aberta: o toque chega pelo navegador.\n- Se o áudio falhar, verifique microfone e saída em /network-diagnostics antes de abrir chamado técnico.\n- Chamada perdida aparece no histórico com o motivo registrado.',
   'Operação completa de uma chamada no softphone, do toque ao histórico.',
   array['softphone','chamada','discagem','audio']::text[]),
  ('softphone-e-chamadas',
   'O que significa cada indicador da chamada em andamento',
   'indicadores-da-chamada-em-andamento',
   E'Objetivo\nLer corretamente latência, jitter, perda de pacotes e codec durante a chamada.\n\nPasso a passo\n1. Latência: tempo de ida e volta do áudio. Acima de 300 ms a conversa fica travada.\n2. Jitter: variação do tempo de chegada. Acima de 30 ms aparece falha de voz.\n3. Perda de pacotes: acima de 1 por cento o áudio começa a picotar.\n4. Codec: indica o formato negociado com o tronco. Mudança de codec no meio da chamada é normal em failover.\n\nObservações\n- Os indicadores são medidos no navegador do agente e enviados para a sessão de chamada.\n- Qualidade ruim recorrente no mesmo ramal indica rede local, não o tronco.',
   'Leitura de latência, jitter, perda e codec sem depender de suporte técnico.',
   array['qualidade','latencia','jitter','codec','softphone']::text[]),
  ('softphone-e-chamadas',
   'Transferir, colocar em espera e recuperar uma chamada',
   'transferir-espera-e-recuperar-chamada',
   E'Objetivo\nPassar a chamada para o destino certo sem perder o cliente.\n\nPasso a passo\n1. Espera: coloque a chamada em espera pelo botão da barra; o tempo de espera é contado e aparece em /hold-metrics.\n2. Transferência cega: escolha o ramal ou fila de destino e confirme; a chamada sai da sua barra.\n3. Transferência assistida: fale com o destino antes de repassar e só então complete.\n4. Recuperação: se o destino não atender, recupere a chamada pela barra de chamadas ativas.\n\nObservações\n- Estacionamento de chamada fica em /call-park, com o número do slot.\n- Espera acima do limite configurado gera alerta para o supervisor em /hold-alerts.',
   'Transferência cega e assistida, espera, estacionamento e recuperação.',
   array['transferencia','espera','estacionamento','chamada']::text[]),
  ('softphone-e-chamadas',
   'Onde encontrar o histórico e as gravações da chamada',
   'onde-encontrar-historico-e-gravacoes',
   E'Objetivo\nRecuperar o que aconteceu em uma chamada, com áudio dos dois lados.\n\nPasso a passo\n1. Abra /history para ver a lista de chamadas com data, duração, resultado e o agente responsável.\n2. Use os filtros por período, direção e resultado para achar o registro.\n3. Abra o detalhe para ver a transcrição, as métricas e as etiquetas aplicadas.\n4. O áudio fica em /recordings e pode ser baixado por supervisor e administrador.\n\nObservações\n- A gravação guarda o lado do cliente e o lado do agente, ambos referenciados à mesma sessão de chamada.\n- Acesso a gravação de outro agente é registrado no log de auditoria.\n- Chamada sem gravação mostra o motivo no detalhe.',
   'Como achar chamada, transcrição e áudio gravado com segurança.',
   array['historico','gravacao','transcricao','auditoria']::text[]),

  -- Filas e roteamento
  ('filas-e-roteamento',
   'Como a chamada chega até o agente',
   'como-a-chamada-chega-ate-o-agente',
   E'Objetivo\nEntender o caminho do cliente até o ramal, para explicar demora e fila.\n\nPasso a passo\n1. A chamada chega pelo tronco e é recebida no fluxo de atendimento configurado.\n2. O fluxo aplica as regras de roteamento: horário, fila de destino e prioridade.\n3. A fila distribui para os agentes logados conforme a estratégia definida.\n4. Se ninguém atende no tempo limite, o fluxo segue para o próximo passo: outra fila, caixa postal ou encerramento.\n\nObservações\n- Filas e estratégias ficam em /call-queues.\n- Regras por horário e por número ficam em /routing-rules.\n- O desenho do fluxo fica em /call-flow-designer.',
   'Fluxo do cliente até o ramal: tronco, roteamento, fila e fallback.',
   array['fila','roteamento','fluxo','atendimento']::text[]),
  ('filas-e-roteamento',
   'Acompanhar a fila em tempo real',
   'acompanhar-a-fila-em-tempo-real',
   E'Objetivo\nSaber quantos clientes esperam, há quanto tempo e quantos agentes atendem.\n\nPasso a passo\n1. Abra /queue-dashboard.\n2. Confira chamadas em espera, tempo máximo de espera e agentes disponíveis por fila.\n3. Compare com o SLA definido em /sla-policies.\n4. Quando o tempo de espera passar do limite, o painel destaca a fila e registra violação em /sla-violations.\n\nObservações\n- O painel é atualizado automaticamente; não é preciso recarregar.\n- Número de agentes logados diferente do esperado normalmente indica login não feito no ramal.',
   'Painel de filas, SLA e violações em tempo real.',
   array['fila','tempo-de-espera','sla','painel']::text[]),
  ('filas-e-roteamento',
   'Configurar regras de roteamento e grupos de toque',
   'configurar-regras-de-roteamento-e-grupos-de-toque',
   E'Objetivo\nEncaminhar cada tipo de ligação para o destino correto.\n\nPasso a passo\n1. Em /routing-rules, crie a regra informando o número de origem ou destino, o horário e o destino final.\n2. Em /ring-groups, defina os ramais que tocam juntos e a ordem de toque.\n3. Teste com uma chamada real antes de liberar para a operação.\n4. Registre a mudança na descrição da regra para o próximo plantão entender.\n\nObservações\n- Regra mais específica vence a regra genérica.\n- Alteração de roteamento afeta todas as chamadas seguintes; faça em horário de baixo volume.',
   'Regras por número e horário, grupos de toque e teste antes de liberar.',
   array['roteamento','regras','grupo-de-toque','configuracao']::text[]),

  -- Qualidade e coaching
  ('qualidade-e-coaching',
   'Avaliar uma chamada com o scorecard',
   'avaliar-uma-chamada-com-o-scorecard',
   E'Objetivo\nMedir a qualidade do atendimento de forma comparável entre agentes.\n\nPasso a passo\n1. Abra /scorecards e escolha o formulário do seu processo.\n2. Selecione a chamada que será avaliada no histórico.\n3. Responda cada item; o sistema calcula a nota ponderada.\n4. Envie a avaliação para o agente receber o resultado com o comentário.\n\nObservações\n- A nota não substitui o feedback: o comentário é o que muda o comportamento.\n- Avaliação sem comentário nos itens críticos é sinalizada ao supervisor.',
   'Scorecard, nota ponderada e feedback ao agente.',
   array['scorecard','avaliacao','qualidade','nota']::text[]),
  ('qualidade-e-coaching',
   'Registrar um coaching para o agente',
   'registrar-um-coaching',
   E'Objetivo\nTransformar a avaliação em plano de melhoria acompanhável.\n\nPasso a passo\n1. Abra /coaching e crie um novo registro escolhendo o agente e a chamada avaliada.\n2. Descreva o ponto observado e a orientação prática.\n3. Defina prazo e, se houver, o treinamento vinculado em /learning.\n4. Acompanhe a conclusão; o agente vê o coaching na própria lista.\n\nObservações\n- Coaching concluído alimenta os indicadores de desenvolvimento do agente.\n- Reincidência no mesmo ponto aparece no painel de gamificação e ranking.',
   'Coaching com prazo, treinamento vinculado e acompanhamento.',
   array['coaching','feedback','treinamento','desenvolvimento']::text[]),
  ('qualidade-e-coaching',
   'Ler os indicadores de qualidade de voz',
   'ler-os-indicadores-de-qualidade-de-voz',
   E'Objetivo\nSeparar problema de rede de problema de tronco antes de acionar suporte.\n\nPasso a passo\n1. Abra /admin/voice-quality e filtre pelo período e pelo ramal.\n2. Verifique MOS, latência, jitter e perda de pacotes.\n3. Compare com /network-diagnostics para ver a rede do agente.\n4. Se o problema aparece em todos os ramais, avalie o tronco em /admin/voip-trunks.\n\nObservações\n- MOS abaixo de 3,5 indica conversa ruim.\n- Problema restrito a um ramal é rede local ou equipamento, não tronco.',
   'MOS, latência, jitter e perda: rede local versus tronco.',
   array['qualidade-de-voz','mos','rede','tronco']::text[]),

  -- CRM e compliance
  ('crm-e-compliance',
   'Cadastrar contato e abrir negócio',
   'cadastrar-contato-e-abrir-negocio',
   E'Objetivo\nRegistrar o cliente e a oportunidade para não perder o histórico comercial.\n\nPasso a passo\n1. Em /contacts, busque pelo telefone ou e-mail antes de cadastrar.\n2. Se não existir, crie o contato com nome, telefone e empresa.\n3. Em /deals, abra o negócio vinculado ao contato, com valor e etapa.\n4. Anote o resultado da ligação no negócio para o próximo contato ter contexto.\n\nObservações\n- Contato duplicado fragmenta o histórico; sempre busque antes.\n- O telefone do contato é usado na consulta de tela durante a chamada.',
   'Contato sem duplicidade e negócio com histórico da ligação.',
   array['contato','negocio','crm','cadastro']::text[]),
  ('crm-e-compliance',
   'Consulta de contato e lista de não perturbe',
   'consulta-de-contato-e-lista-de-nao-perturbe',
   E'Objetivo\nRespeitar quem pediu para não ser contatado e ainda assim atender quem liga.\n\nPasso a passo\n1. A lista de não perturbe fica na aba correspondente de /compliance.\n2. Antes de campanha de discagem ativa, confira se os números estão fora da lista.\n3. Quando o cliente pedir para não receber mais ligações, inclua o número imediatamente.\n4. A importação em massa tem registro próprio de auditoria.\n\nObservações\n- A lista bloqueia discagem ativa; chamada recebida do cliente continua sendo atendida.\n- Remoção da lista exige justificativa e fica registrada.',
   'Lista de não perturbe: bloqueio de discagem ativa e registro da inclusão.',
   array['dnc','nao-perturbe','compliance','discagem']::text[]),
  ('crm-e-compliance',
   'Consultar o log de auditoria',
   'consultar-o-log-de-auditoria',
   E'Objetivo\nDescobrir quem fez o quê e quando, inclusive acesso a gravação e dado pessoal.\n\nPasso a passo\n1. Abra /audit-logs como administrador.\n2. Filtre por usuário, ação e período.\n3. Abra o registro para ver o valor anterior e o valor novo.\n4. Exporte apenas o necessário para a apuração em curso.\n\nObservações\n- O log é somente leitura: ninguém apaga nem edita registro de auditoria.\n- Acesso a gravação, exportação de dado e alteração de papel sempre aparecem no log.',
   'Rastrear ação por usuário e período, com valor anterior e novo.',
   array['auditoria','log','seguranca','lgpd']::text[])
) as v(cat_slug, title, slug, content, excerpt, tags)
join public.kb_categories c on c.slug = v.cat_slug
on conflict (slug) do nothing;