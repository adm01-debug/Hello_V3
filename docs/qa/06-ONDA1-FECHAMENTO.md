# Onda 1 — o que o sistema passou a proteger

> **Leia isto primeiro.** A onda 1 não acrescentou telas nem funções. Ela fechou portas
> que estavam abertas. Nada do que o usuário fazia mudou de lugar; o que mudou é que
> agora **não dá mais para fazer o que não devia** — nem por engano do sistema, nem por
> alguém de fora tentando usar o sistema contra ele.

Documento de fechamento das etapas **001 a 055** (onda 1 — segurança, autenticação,
telefonia). Uma seção por assunto, em linguagem de negócio. O detalhe técnico de cada
etapa, com a evidência de execução, está em `docs/qa/05-PROGRESSO.md`.

**Placar:** 54 das 55 etapas fechadas com prova em produção. 1 aberta por **decisão de
negócio** (037, ver §7).

---

## (a) Portas fechadas nas funções do sistema (etapas 002–012, 044–049)

Antes, várias funções internas respondiam a **qualquer pessoa** que descobrisse o
endereço delas. Elas foram feitas para uso interno, mas nada no servidor impedia um
estranho de chamar.

O que passou a valer: cada função confere **quem está chamando** antes de fazer qualquer
coisa, e o que gasta dinheiro (IA, transcrição, cálculo, exportação, envio de SMS) só
atende chamada legítima, com limite de uso e corpo da mensagem validado.

| Antes | Agora |
|---|---|
| Qualquer um consultava o histórico de chamadas | Só usuário autenticado; a função não usa mais a chave mestra do banco |
| Qualquer um disparava a pontuação automática de agentes | Só rotina agendada com token, ou supervisor |
| Qualquer visitante externo conversava com o chatbot sem controle | Exige identificação de visitante |
| Qualquer um disparava e-mail pelo sistema em nome da empresa (dois caminhos) | Relay fechado; a função só manda o e-mail que ela mesma monta |
| Um usuário conseguia notificar **outro** usuário | Só notifica a si mesmo ou quem o próprio sistema decide |
| Limite de uso "caía" quando dava erro no controle | Erro no controle agora **reprova** a chamada, não libera |
| 39 funções devolviam o texto técnico do erro interno ao cliente | O cliente recebe uma mensagem neutra; o detalhe vai só para o log |

---

## (b) Entrada de mensagens (etapas 013–017)

O sistema recebe WhatsApp e e-mail de fora. Antes, aceitava qualquer coisa que chegasse
naquele endereço.

- **Assinatura conferida** na entrada de WhatsApp e de e-mail (013 e 014): só entra
  mensagem realmente assinada pelo provedor.
- **Fim do laço infinito** (015): quando uma mensagem de e-mail dava erro, o provedor
  reenviava e o sistema errava de novo, para sempre. Agora a reentrega é reconhecida e
  respondida como "já recebi".
- **Telefone não vira mais injeção** (016): o filtro de busca era montado colando o
  texto recebido — um telefone malformado conseguia alterar a consulta.
- **Mensagem repetida não duplica** (017, verificada em produção): duas entregas
  simultâneas da mesma mensagem agora são recusadas **pelo próprio banco**, não por
  checagem no código. Efeito no negócio: fim da contagem de mensagens não lidas inflada.

---

## (c) Senhas de telefonia (etapas 018–024)

As senhas dos troncos SIP — que dão acesso a discar e gastar — ficavam guardadas de um
jeito reversível e iam para o navegador.

- **019 a 022:** as senhas foram para o cofre do banco, as existentes foram migradas e o
  método antigo foi removido. Só a rotina autorizada consegue ler.
- **020 (Crítica):** a tela de configuração de telefonia só devolve a senha para o
  **dono** do tronco; mais ninguém recebe.
- **023:** o aviso automático de queda de tronco deixou de usar a chave mestra e passou a
  usar um token próprio. Verificado em produção: com token responde **200**, sem token
  **401**.
- **024:** o acesso ao servidor de áudio (TURN) saiu do código entregue ao navegador e
  passou a ser emitido por função com validade de 1 hora, só para usuário logado.
  Verificado: a rota existe e responde **401** sem credencial.

---

## (d) Rede e navegador (etapas 025–028, 042, 043)

- Cabeçalhos de segurança no deploy (025) e política de conteúdo em duas fases — primeiro
  só registro, depois bloqueio (026), para não quebrar tela no meio do caminho.
- As chamadas entre o site e o servidor só são aceitas das **origens conhecidas** (027),
  incluindo as 16 funções que ainda respondiam com origem fixa (028).
- A branch principal do código ficou **protegida** contra alteração direta (042).
- O bloqueio geográfico voltou a bloquear — antes a tela gravava e o servidor não
  aplicava (043).

---

## (e) Login e senha (etapas 029–033)

- **031:** o pedido de "esqueci minha senha" não revela mais se o e-mail existe na base.
  É a defesa contra descobrir quem é cliente.
- **032 e 033:** login por biometria/passkey passou a respeitar o contador de segurança e
  a ter limite de tentativas.
- **029:** a tabela de limite de uso ganhou regra de edição e exclusão — antes, qualquer
  usuário podia apagar o próprio histórico de uso.

---

## (f) Discagem dentro da lei (etapas 034–036)

Não ligar para quem pediu para não ser incomodado e respeitar o horário legal passou a
ser conferido **em três pontos** do sistema, e a conferência **falha fechada**: se a
consulta der erro, a ligação **não acontece**. O discador automático também passou a
recusar o contato e registra o motivo na fila.

---

## (g) O que ficou aberto — e por quê

| Etapa | Assunto | Situação |
|---|---|---|
| **037** | Barreira de discagem **no servidor**, não só no navegador | **Aberta por decisão do dono.** A regra de DNC/horário hoje vive no navegador. Quem tiver a credencial SIP do tronco, ou uma aba antiga em cache, consegue discar por fora. Existem dois caminhos: (a) o servidor autorizar cada número antes da ligação, e (b) bloquear no provedor de telefonia. O (b) depende do contrato atual do provedor e é configuração comercial, não código. Recomendação registrada em `docs/agentes/telefonia-voip.md` §6: fazer **(a) + (b)**. Até a decisão, as etapas 034–036 são a mitigação e é isso que está em produção. |

Duas observações herdadas que ficaram registradas na etapa 017 e continuam válidas: as
tabelas `conversation_messages`, `hold_events` e `call_summaries` estavam **vazias** em
produção — ou seja, a entrada real de WhatsApp e VoIP ainda não chegou ao banco. Isso não
é falha das proteções desta onda; é volume de uso. É o mesmo assunto da etapa 068.

---

## (h) Como isto é conferido daqui para frente

- Um teste de banco que **toca o banco de verdade** (053) roda na CI e reprova se alguém
  afrouxar uma regra de acesso.
- O `verify_jwt` de todas as funções está versionado (054) — não existe mais função
  publicada sem que o repositório saiba que ela está aberta.
- Um banco vazio consegue ser recriado do zero com as **315 migrations** aplicando sem
  falha (053) — é o que garante que a proteção não depende de ajuste manual no servidor.
- A auditoria de dependências passou a **reprovar** de verdade (041), e duas
  bibliotecas problemáticas saíram do projeto (045, 046).
