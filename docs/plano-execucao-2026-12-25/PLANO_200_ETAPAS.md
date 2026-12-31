# Plano de 200 etapas: Hello V3

## 1. Cabeçalho

| Campo | Valor |
|---|---|
| Sistema | Hello V3 (`adm01-debug/Hello_V3`, base `main`) |
| Auditoria | `docs/audits/auditoria-pendencias-2026-12-05.md` (274 itens: 89 etapas do plano antigo e 185 fora dele), com notas até 13/12. É o inventário "planejado e não executado" deste repositório |
| HEAD auditado | `ad3bf46` (05/12) |
| HEAD deste plano | `441e2bfe` (31/12) |
| Data do plano | 31/12/2026 (pasta com a data do pedido, 25/12) |
| Itens conferidos | 335: 185 fora do plano antigo (`FP-`), 87 etapas antigas (`ET-`) e 63 achados nos documentos ligados (`OBS-`) |
| Em aberto em 31/12 | **214**: 102 abertos, 81 parciais, 21 não verificados, 10 dependem de terceiro |
| Cobertos por etapa | **200**; outros 14 ficam só com decisão do dono. Em 7 dos cobertos, uma parte foi adiada (seção 8) |
| Excluídos | **121**, com motivo (seção 7): 114 já resolvidos e 7 que deixaram de valer |
| Etapas | **200**: 5 de preparação, 185 em 8 ondas e 10 de fechamento |
| Risco | R0: 40, R1: 69, R2: 48, R3: 43. Toda R3 pede aprovação humana |
| Decisões pendentes | 40, que seguram diretamente 50 etapas |

**O que foi lido.** A auditoria inteira (56 KB) e, por inteiro, os documentos ligados: `docs/audits/pendencias-2026-07.md`, `docs/audits/orfaos-src-2026-12-17.md`, as duas `docs/audits/prs-fechadas-sem-merge-*.md`, `docs/audits/2026-07-12-backend-audit.md`, `docs/estado/funcionalidades-planejadas.md`, `docs/estado/integracoes.md`, `docs/prod-readiness.md`, `docs/pendencias/`, `docs/qa/06-PAGINAS-PUBLICAS.md`, `docs/qa/08-FIO-ENTRADA-TELEFONIA.md`, `docs/analises/comparativo-3cx.md`, `docs/bitrix-mapeamento-champions-singu.md`, `docs/observabilidade/SLI_SLO.md`, `docs/BANCO-FORA-DO-AR.md`, `docs/runbooks/chaves-api-supabase.md` e os guias de `docs/agentes/`. `docs/qa/05-PROGRESSO.md` (610 KB) foi lido por trechos, pelo termo de cada item.

**Revalidação.** Cada item foi conferido no código em 25/12 e de novo em 31/12, porque 85 commits entraram nesse intervalo e fecharam parte deles. A conferência foi por leitura; nenhum teste foi rodado para este plano.

**O que não foi verificado.** O banco de produção ao vivo, as funções no ar, os valores de segredos e as telas no navegador. O estado do banco vem do retrato de 25/12, do inventário de 28/12 (`inventario/estado/banco.json`) e da medição de 30/12 (`docs/BANCO-FORA-DO-AR.md`). As etapas E001 a E005 cobrem isso. A auditoria conta 5 etapas antigas "não verificáveis", mas só nomeia três (001, 132 e 228): as outras duas não puderam ser rastreadas.

**Fora deste plano, por terem trabalho próprio:** o refinamento visual (`docs/auditoria-design/`), a auditoria técnica de 25/12 (`docs/audit/2026-12-25/`) e o resgate de PRs antigas (`docs/garimpo/`).

**Onde fica cada parte.** Este arquivo traz cabeçalho, decisões, regras, mapa de ondas, dependências e apêndices. As 200 etapas estão em `etapas/`, um arquivo por onda; a matriz item × etapa, em `matriz_rastreabilidade.md`; o rastreador, em `plano_200_etapas.csv`. Como o repositório já usa números E em outros planos, os executores usam o prefixo `P200` em branch e PR.

## 2. Resumo para o dono

1. **Onda 1 (E006 a E046):** a tela, o site e os alertas param de afirmar o que não aconteceu: envio que não sai, 100% sem chamada, depoimento inventado.
2. **Onda 2 (E047 a E068):** a chave mestra do banco é trocada sem parada, e o discador respeita bloqueio, horário e consentimento.
3. **Onda 3 (E069 a E087):** alertas e metas rodam sozinhos, e ligações e contatos chegam ao Singu e ao Champions.
4. **Onda 4 (E088 a E109):** some o que não faz nada, e sobram vagas no teto de 100 funções.
5. **Onda 5 (E110 a E143):** erro é pego antes do usuário, e correção aprovada chega à produção.
6. **Onda 6 (E144 a E157):** a primeira ligação real sai, entra, grava e aparece certa nos painéis.
7. **Ondas 7 e 8 (E158 a E175; E176 a E190):** resposta e pesquisa pelo Zapp, busca no Singu, troca de turno e código mais fácil de manter.
8. **Hoje ninguém liga pelo navegador:** desde 29/12 a senha da linha não sai do servidor, o que está certo, mas falta a ponte que registra o ramal. A onda 6 só anda com a D01.
9. **Depende de você:** 40 decisões. As que mais destravam: D01 (central telefônica), D02 (troca da chave), D04 (WhatsApp pelo Zapp), D03 (vagas de função), D05 (vender ou não para fora).

## 3. Decisões pendentes

Cada uma traz recomendação e o que acontece sem resposta. Valores marcados com ⚠ ainda precisam ser confirmados com o fornecedor.

**D01. Como o sistema vai se ligar à operadora para as ligações funcionarem?**

- Itens afetados: OBS-TEL-01, FP-053, FP-027, FP-051, FP-052, FP-007
- Opções: (A) Pedir à FaleFacilVoip que aceite a conexão pelo navegador. Sozinho deixou de bastar: desde 29/12 a senha da linha não sai do servidor, então ainda falta construir uma ponte nossa. Só resolve ligar e receber. (B) Ter uma central telefônica própria em servidor da empresa, ligada à FaleFacilVoip. Custo de servidor e manutenção (⚠ confirmar). Ela já é a ponte e resolve também filas, música, escuta e bloqueio. (C) Trocar para uma operadora que aceite o navegador com acesso temporário por ramal, sem senha fixa. Exige novo contrato e portabilidade do número.
- Recomendação: (B), porque a ponte passou a ser obrigatória em qualquer caminho e a central entrega a ponte, as filas, a música, a escuta e o bloqueio de uma vez.
- Etapas bloqueadas: E147 a E150, E164; e 5 adiadas (seção 8)
- Sem resposta: Fazer só as etapas que não dependem da central (ondas 1 a 5) e escrever a ADR; o softphone segue indisponível e nenhuma ligação real sai até a resposta.

**D02. Como trocar a chave mestra do banco, que nunca foi trocada?**

- Itens afetados: FP-079
- Opções: (A) Migrar para o modelo novo de chaves, em 6 PRs, e desligar a antiga no fim. Sem parada prevista; leva de 3 a 5 sessões de trabalho. (B) Desligar já as chaves antigas no painel, como diz o roteiro de 24/12. É rápido e tem volta, mas a documentação do Supabase indica que login e rotinas param até religar. (C) Gerar a chave antiga de novo, de uma vez. Rápido, mas derruba todas as sessões e exige trocar site e funções no mesmo minuto. (D) Não trocar. Sem custo, e o risco registrado na auditoria continua.
- Recomendação: (A), porque cada fase pode ser testada e desfeita, e o corte final fica curto.
- Etapas bloqueadas: E060 a E065
- Sem resposta: Corrigir o roteiro e fazer módulo único, lotes e front, que não mudam nada para o usuário, e parar antes do corte. Não desligar a chave antiga antes disso.

**D03. O plano do Supabase aceita 100 funções e estamos no limite. Liberamos espaço ou pagamos mais?**

- Itens afetados: OBS-LED-01, FP-001
- Opções: (A) Remover da produção as 4 funções já desativadas ou sem uso. Sem custo; libera 4 vagas, e mais 2 quando a fila do CRM e o alerta antigo saírem. (B) Subir de plano. Custo mensal maior (⚠ confirmar valor no painel) e espaço de sobra.
- Recomendação: (A), porque as 100 vagas estão ocupadas e 4 delas não fazem nada; qualquer função nova, como a que vai abrir o telefone pelo servidor, precisa de vaga.
- Etapas bloqueadas: E105
- Sem resposta: Seguir com (A) só para funções sem nenhuma chamada no código, na agenda e nas telas.

**D04. Como o Hello deve falar com o cliente por WhatsApp (resposta, cadência e pesquisa)?**

- Itens afetados: FP-006, FP-008, FP-097
- Opções: (A) Pelo Zapp Web: o Hello abre a conversa lá com o texto pronto e a pessoa clica em enviar. Sem custo novo; exige um clique humano. (B) Pelo Zapp Web, automático: o Zapp passa a receber pedido de envio do Hello. Sem contrato novo, mas exige obra nos dois sistemas e cuidado com bloqueio do número. (C) Contratar um provedor de WhatsApp só para o Hello. Custo mensal e segundo número para o cliente.
- Recomendação: (A), porque o Zapp Web já é o canal oficial, o link já está previsto entre os sistemas e não há custo nem risco de disparo automático.
- Etapas bloqueadas: E165 a E174
- Sem resposta: Fazer só as etapas da onda 1, que deixam a tela honesta, e manter as etapas de envio paradas.

**D05. As páginas públicas vendem o "CallCenter Pro" com preço por agente. Você quer mesmo vender este sistema para fora?**

- Itens afetados: ET-280, OBS-PUB-03, OBS-PUB-06
- Opções: (A) Não vende para fora: página inicial, preços, comparativo e integrações saem do ar e levam ao login; a página de status fica. Custo zero, 1 sessão, volta quando quiser. Risco nenhum para a operação. (B) Vende ou pode vender: as páginas ficam e passam a dizer só o que existe hoje. Custo zero, 5 etapas pequenas. Risco: exige alguém para responder pedido de demonstração.
- Recomendação: (B) como ponto de partida, porque corrige o risco sem jogar trabalho fora; se o sistema é só da Promo Brindes, escolha (A) e as etapas de texto viram uma só.
- Etapas bloqueadas: E043, E044
- Sem resposta: Corrigir os textos como em (B); nenhuma página sai do ar sem a sua palavra.

**D06. O consentimento do cliente deve ser exigido em quais ligações?**

- Itens afetados: ET-121
- Opções: (A) Só em campanhas do discador e ofertas. O atendimento normal segue livre. (B) Em toda ligação feita pela empresa. Mais restritivo; trava retorno a cliente sem registro. (C) Não exigir. Mais simples, com risco perante a LGPD.
- Recomendação: (A), porque o texto da própria regra fala em marketing. Quem já pediu para não receber ligação é recusado em qualquer caso. Confirmar com o jurídico.
- Etapas bloqueadas: E057, E058
- Sem resposta: Preparar com (A) e deixar a PR aberta, sem aplicar.

**D07. Em quais sites o chat do Hello pode aparecer?**

- Itens afetados: FP-050
- Opções: (A) Só nos sites da empresa, numa lista fechada que você informa. Seguro; site novo pede uma PR pequena. (B) Em qualquer site. Mais simples, mas qualquer página poderia embutir o chat. (C) Não usar o widget: esconder o cartão em Configurações.
- Recomendação: (A), porque atende o uso real e impede que terceiros embutam o chat.
- Etapas bloqueadas: E037, E086
- Sem resposta: Esconder o cartão do widget até a lista chegar, para a tela não prometer o que o navegador bloqueia.

**D08. Podemos desligar a Lovable deste sistema? A produção já está na Vercel.**

- Itens afetados: OBS-DEP-02
- Opções: (A) Desligar depois de passar o login do Google para o Supabase: custo zero e economiza a assinatura, se ela existir só para isto (⚠ confirmar). 2 etapas. Risco: quem entra com Google (1 usuário hoje) precisa entrar de novo. (B) Manter ligada: sem trabalho agora. Risco: o robô da Lovable pode gravar direto na versão publicada, e o login do Google depende dela.
- Recomendação: (A), porque ninguém publica por lá desde pelo menos 12/12 (173 commits, nenhum da Lovable) e isso fecha a única porta sem revisão.
- Etapas bloqueadas: E140, E141
- Sem resposta: Fazer só a troca do login do Google e deixar a Lovable conectada.

**D09. A fila que mandava dados ao Bitrix ainda existe, mas não faz nada. Encerramos ou damos outro uso?**

- Itens afetados: ET-083, ET-227
- Opções: (A) Encerrar a fila e a tela dela; contatos e ligações seguem pelo canal novo entre os sistemas. 3 etapas pequenas. (B) Fazer a fila gravar no Hello os contatos que vierem de fora. Só vale se algum sistema for enviar; hoje nenhum envia.
- Recomendação: (A), porque o Bitrix saiu, nenhuma tela alimenta a fila e o canal novo já cobre o caso.
- Etapas bloqueadas: E103, E104, E106
- Sem resposta: Preparar a migration e deixar em PR aberta, sem aplicar.

**D10. A verificação de voz é um experimento. Ela pode continuar valendo como sinal de fraude?**

- Itens afetados: FP-171
- Opções: (A) Deixar como experimental, com aceite da pessoa e sem gerar sinal de fraude. Custo baixo. (B) Contratar um serviço profissional de voz. Custo por verificação e contrato de dados. (C) Retirar a função.
- Recomendação: (A), porque voz é dado pessoal sensível, a precisão nunca foi medida e ninguém cadastrou voz ainda.
- Etapas bloqueadas: E041
- Sem resposta: Marcar como experimental e desligar o sinal de fraude.

**D11. O sistema deve verificar a voz do cliente durante a chamada?**

- Itens afetados: ET-155
- Opções: (A) Não: tirar da barra e manter só a voz do próprio usuário. (B) Sim: definir base legal, consentimento e captar o áudio do cliente, em projeto próprio.
- Recomendação: (A): hoje o recurso ouve o agente e biometria é dado sensível sem base legal registrada.
- Etapas bloqueadas: E041
- Sem resposta: Sai da barra; nada é apagado do banco.

**D12. Podemos bloquear as contas de teste que ainda entram no sistema real?**

- Itens afetados: OBS-LED-03
- Opções: (A) Bloquear o acesso e manter o registro, deixando só a conta usada pela prova automática de login. Sem custo, reversível. (B) Apagar as contas. Definitivo e contra a regra de não apagar informação.
- Recomendação: (A), porque fecha o acesso e preserva o histórico.
- Etapas bloqueadas: E067
- Sem resposta: Entregar a lista em privado e não bloquear ninguém.

**D13. Vamos apagar de verdade dados de cartão e CPF do áudio das gravações?**

- Itens afetados: FP-113
- Opções: (A) Agora não: deixar claro na tela que só o texto é marcado. Custo baixo. (B) Sim: serviço de processamento de áudio para cortar os trechos. Custo de servidor e várias semanas; hoje há 0 gravações.
- Recomendação: (A), porque a telefonia ainda não grava; reabrir quando a primeira gravação real existir.
- Etapas bloqueadas: E038
- Sem resposta: Fazer só o texto honesto na tela.

**D14. Quer um agente de IA atendendo por voz dentro do softphone?**

- Itens afetados: FP-048
- Opções: (A) Remover a opção, que nunca funcionou. Sem custo. (B) Integrar o serviço de voz com IA. Tem custo por minuto (⚠ confirmar) e exige instalar biblioteca.
- Recomendação: (A), porque nenhum fluxo do atendimento usa isso hoje.
- Etapas bloqueadas: E036
- Sem resposta: Só esconder a opção e não apagar o código.

**D15. O Fax Virtual fica ou sai do sistema?**

- Itens afetados: FP-021
- Opções: (A) Sai do menu e do código; a tabela vazia fica. Sem custo e libera uma vaga de função. (B) Contratar provedor de fax e construir envio de arquivo. Custo mensal a confirmar.
- Recomendação: (A), porque nunca houve um fax registrado em produção e não há provedor.
- Etapas bloqueadas: E107
- Sem resposta: Manter a tela com o envio bloqueado (etapa da onda 1) e não remover.

**D16. A empresa quer trazer gravações de reunião do Teams, Zoom ou Google Meet para o Hello?**

- Itens afetados: FP-084, FP-085
- Opções: (A) Não agora: remover a tela, que hoje sempre importa zero. Sem custo. (B) Só Teams: registrar o aplicativo e dar a permissão de administrador na Microsoft; depois 2 a 3 etapas. (C) Zoom e Meet também: um registro de aplicativo em cada plataforma e obra maior.
- Recomendação: (A), porque depende de permissão externa que não avançou e o Hello é de telefonia.
- Etapas bloqueadas: E108
- Sem resposta: Deixar a tela como está; ela já informa que nada é importado.

**D17. A meta do agente vale por qual período?**

- Itens afetados: FP-090
- Opções: (A) Mês corrente. (B) Semana corrente. (C) Cada meta escolhe o seu (exige coluna nova no banco).
- Recomendação: (A) Mês corrente: não muda o banco e combina com meta comercial.
- Etapas bloqueadas: E039
- Sem resposta: Segue com o mês corrente, escrito na tela.

**D18. Para onde vai quem clica em "Agendar demo"?**

- Itens afetados: OBS-PUB-05
- Opções: (A) WhatsApp ou e-mail comercial que já existe: custo zero, 1 sessão. Risco: contato fora do sistema, sem histórico. (B) Formulário que grava o interessado em Contatos e avisa um supervisor: custo zero, 2 a 3 sessões. Risco: guardar dado de visitante pede aviso de privacidade. (C) Tirar o botão até haver quem atenda: custo zero, imediato.
- Recomendação: (A), porque resolve já e não guarda dado de ninguém. Precisamos do número ou e-mail.
- Etapas bloqueadas: E045
- Sem resposta: Aplicar (C): esconder o botão para não prometer retorno que ninguém dá.

**D19. Qual é o endereço oficial do sistema? O site diz callcenterpro.app, mas ele abre em hello-v3.vercel.app.**

- Itens afetados: OBS-DEP-01
- Opções: (A) Assumir hello-v3.vercel.app: custo zero, 1 sessão. Risco: endereço sem a marca. (B) Usar um subdomínio de um domínio que a empresa já tem: custo zero, 1 sessão mais o ajuste de DNS. Risco baixo; o endereço antigo continua abrindo. (C) Registrar ou confirmar a posse de callcenterpro.app: anuidade (⚠ confirmar valor), alguns dias. Risco: o nome pode ser de outra empresa.
- Recomendação: (B), porque é da empresa, não custa nada e serve a clientes e equipe. Até lá, usar (A).
- Etapas bloqueadas: E142
- Sem resposta: Aplicar (A) e tirar callcenterpro.app do site, já que não há prova de que é seu.

**D20. Quem deve ser avisado quando o sistema cair ou houver vazamento de dado?**

- Itens afetados: FP-099, FP-136
- Opções: (A) Um responsável técnico e um encarregado de dados, com e-mails da empresa: custo zero, só precisamos dos nomes e endereços. Risco baixo. (B) Um único endereço, por exemplo seguranca@ no domínio da empresa, lido por duas pessoas: custo zero, precisa criar a caixa. Risco: se ninguém ler, o aviso se perde.
- Recomendação: (B), porque não expõe nome em repositório público e sobrevive à troca de pessoas; o nome do encarregado de dados fica no documento interno.
- Etapas bloqueadas: E189
- Sem resposta: Apagar os contatos falsos e escrever "sem plantão definido", para ninguém confiar em endereço que não existe.

**D21. Quais destas regras do atendimento valem na empresa? O código não consegue responder sozinho.**

- Itens afetados: FP-100
- Opções: (A) Responder uma lista curta de uma vez, por áudio ou texto: desconto máximo, prazo de retorno ao cliente, quando um atendimento é dado por perdido e o que muda em campanha. Custo zero, cerca de 15 minutos seus. Já decidido e fora da lista: quem ouve gravação, guardar tudo e não exportar arquivo. (B) Responder aos poucos, quando cada etapa precisar: sem esforço agora. Risco: cada dúvida para o trabalho, e agentes diferentes podem supor coisas diferentes.
- Recomendação: (A), porque 15 minutos evitam retrabalho em telefonia, metas e permissões.
- Etapas bloqueadas: E195
- Sem resposta: Registrar só as regras que já têm fonte no código e deixar as demais como pergunta aberta.

**D22. Pagar o plano que faz o Supabase recusar senha já vazada?**

- Itens afetados: FP-083
- Opções: (A) Usar a checagem gratuita que já existe na tela, também na redefinição. Sem custo; não cobre cadastro feito fora da tela. (B) Subir de plano para o bloqueio no servidor. Custo mensal (⚠ confirmar valor).
- Recomendação: (A), porque cobre os dois caminhos usados pelas pessoas; o plano só se justifica se for contratado por outro motivo.
- Etapas bloqueadas: E066
- Sem resposta: Seguir com (A).

**D23. Para onde vai o "Enviar Feedback" de Configurações?**

- Itens afetados: FP-061
- Opções: (A) Aviso interno para os administradores do Hello. (B) E-mail para um endereço definido pelo dono. (C) Remover o cartão.
- Recomendação: (A): usa o centro de avisos que já existe, sem serviço novo.
- Etapas bloqueadas: E042
- Sem resposta: Remove o cartão, para não prometer o que não faz.

**D24. Na campanha o banco já recusa número bloqueado ou fora do horário. Quer a mesma trava, no servidor, para a ligação que o atendente digita?**

- Itens afetados: ET-037
- Opções: (A) Aplicar a regra na central própria. Barra de fato; depende de escolher a central. (B) Pedir a regra no painel da operadora. Hoje não há acesso a esse painel. (C) Aceitar por escrito que a ligação manual é conferida só na tela. Sem custo; o risco fica registrado.
- Recomendação: (A), se a central própria for aprovada. Se não for, (C) até haver central.
- Etapas bloqueadas: nenhuma; e 1 adiada (seção 8)
- Sem resposta: Vale (C) para a ligação manual: registrar o risco na ADR. A regra da campanha é aplicada do mesmo jeito.

**D25. Quantas ligações ao mesmo tempo o plano da FaleFacilVoip permite?**

- Itens afetados: OBS-FIO-01
- Opções: (A) Informar o número do contrato; o cadastro é corrigido na tela de linhas. (B) Manter 1 até confirmar. Limita consulta, conferência e discador.
- Recomendação: (A), porque o número define a capacidade mostrada no painel e o ritmo do discador.
- Etapas bloqueadas: nenhuma
- Sem resposta: Manter 1, o valor mais seguro.

**D26. Quer contratar um servidor para evitar ligação muda em redes fechadas?**

- Itens afetados: OBS-TEL-02
- Opções: (A) Esperar a primeira ligação real e decidir com base nos casos de áudio mudo. Sem custo agora. (B) Contratar ou hospedar já. Custo mensal a cotar. (C) Hospedar junto da central própria, se ela for aprovada.
- Recomendação: (A) agora e (C) se a central própria for aprovada.
- Etapas bloqueadas: nenhuma
- Sem resposta: Seguir sem o servidor, só com o aviso na tela.

**D27. A empresa vai contratar número 0800?**

- Itens afetados: FP-144
- Opções: (A) Não agora: tirar a tela do menu até haver contrato. (B) Sim: escolher a operadora e informar os números. Custo mensal a cotar.
- Recomendação: (A), porque a tabela está vazia e a tela só mostra um aviso.
- Etapas bloqueadas: nenhuma
- Sem resposta: Manter a tela como está; ela já diz que aguarda a operadora.

**D28. Quer ligação de voz por WhatsApp dentro do sistema agora?**

- Itens afetados: FP-009
- Opções: (A) Não agora: esconder o canal. Sem custo. (B) Integrar o Wavoip. Exige contrato, chave de acesso e a documentação do fornecedor; prazo a confirmar.
- Recomendação: (A), porque a ligação comum ainda não funciona e o fornecedor não está contratado.
- Etapas bloqueadas: E036
- Sem resposta: Esconder o canal, que volta quando houver contrato.

**D29. Os passos de e-mail da cadência devem sair sozinhos ou abrir o e-mail da pessoa com o texto pronto?**

- Itens afetados: FP-097, FP-008
- Opções: (A) Abrir o e-mail da própria pessoa com assunto e texto prontos. Sem custo; entra na etapa do botão da cadência. (B) Envio automático pelo Resend: criar conta, validar o domínio e cadastrar a chave. Custo do plano a confirmar; exige função e etapas novas.
- Recomendação: (A), porque hoje não há conta de envio configurada e o volume de cadências em produção é zero.
- Etapas bloqueadas: E168
- Sem resposta: Seguir com (A), que é reversível.

**D30. Vale contratar SMS para atendimento?**

- Itens afetados: FP-093
- Opções: (A) Não agora: tirar SMS das telas. Sem custo. (B) Contratar provedor de SMS com ida e volta. Custo por mensagem a confirmar e obra de 3 a 5 etapas.
- Recomendação: (A), porque o próprio comparativo com o 3CX põe SMS em último lugar no Brasil diante do WhatsApp.
- Etapas bloqueadas: E018
- Sem resposta: Seguir com (A).

**D31. Sala de vídeo: nome aleatório grátis ou serviço pago com controle de entrada?**

- Itens afetados: OBS-LED2-04
- Opções: (A) Nome aleatório na sala pública, sem custo. (B) Serviço pago com token de entrada por participante.
- Recomendação: (A) agora; (B) só se houver reunião com cliente que exija controle de entrada.
- Etapas bloqueadas: E059
- Sem resposta: Segue com nome aleatório.

**D32. Qual parte do sistema deve ter teste automático: metade com subida gradual ou 80% como meta fixa?**

- Itens afetados: FP-133
- Opções: (A) Subida gradual: trava no valor medido e nunca deixa cair. Sem custo extra; hoje são 54%. (B) Meta de 80%: semanas de trabalho em telas de pouco uso, sem função nova no período.
- Recomendação: (A), porque concentra os testes em ligação, cobrança e acesso, onde erro custa caro.
- Etapas bloqueadas: E188
- Sem resposta: Seguir com (A).

**D33. Refinar a previsão de agentes já, com o histórico importado, ou esperar as ligações do próprio Hello?**

- Itens afetados: FP-070
- Opções: (A) Esperar 2 semanas de ligações do Hello e então fazer, sem custo extra. (B) Fazer já com a curva das ligações antigas (até 25/12/2026): exige uma função nova no banco que entregue só contagem por hora, sem nome nem telefone. (C) Tirar o cartão até lá.
- Recomendação: (A), porque as antigas ficam fora dos relatórios por regra e abrir exceção pede mudança no banco. (B) só se a escala precisar ser montada antes.
- Etapas bloqueadas: nenhuma; e 1 adiada (seção 8)
- Sem resposta: Fica para depois de 2 semanas de ligações do Hello; o cartão diz "histórico insuficiente".

**D34. O que fazer com a "Efetividade %" das recomendações VoIP, se as ações não mudam nada?**

- Itens afetados: OBS-LED2-03
- Opções: (A) Renomear para "MOS melhorou após registro". (B) Esconder até existir ação que altere a configuração. (C) Manter como está.
- Recomendação: (A): preserva o dado e deixa de afirmar causa.
- Etapas bloqueadas: E040
- Sem resposta: Renomeia.

**D35. Atualizar agora as 3 bibliotecas de base que mudaram de versão (React 19, calendário 10 e Tailwind 4)?**

- Itens afetados: OBS-PRF-01, OBS-PRF-02, OBS-PRF-03
- Opções: (A) Não agora: as versões atuais funcionam e o CI barra falha de segurança grave. Custo zero. (B) Só React 19 e calendário, depois das jornadas E2E: alguns dias, risco médio em telas com janela e formulário. (C) As 3: a do Tailwind reescreve a configuração visual e quebra o plugin do Lovable.
- Recomendação: (A), com (B) reavaliada quando as jornadas E2E estiverem rodando, porque sem elas uma quebra só aparece para o usuário.
- Etapas bloqueadas: nenhuma
- Sem resposta: Manter as 3 nas versões atuais. As demais atualizações grandes seguem entrando quando o CI passa, como em 30/12 (framer-motion 15 e lucide 1.96).

**D36. Vale investir agora em uma checagem que mede se os testes pegam erros de verdade (teste de mutação)?**

- Itens afetados: FP-127
- Opções: (A) Não agora: primeiro trocar os testes que não testam nada. Custo zero. (B) Rodar uma vez por mês só nas regras de discagem e bloqueio: cerca de 1 dia para montar, e mais tempo de máquina no GitHub. (C) Rodar em toda PR: deixa cada PR bem mais lenta.
- Recomendação: (A), porque ainda há testes que conferem uma cópia do código; medir a qualidade antes de limpar só confirma o que já sabemos.
- Etapas bloqueadas: nenhuma
- Sem resposta: Seguir com (A) e reabrir quando o piso de cobertura subir.

**D37. Podemos adiar os ajustes de desempenho do banco até haver volume que os justifique?**

- Itens afetados: FP-130, FP-131, OBS-P07-01, OBS-P07-03
- Opções: (A) Adiar com gatilho: auditoria acima de 100 mil linhas, qualquer tabela de log acima de 1 milhão ou aviso de conflito repetido por uma semana. Sem custo. (B) Fazer agora: 4 mudanças no banco, com risco e sem ganho perceptível no tamanho de hoje.
- Recomendação: (A), porque em 28/12 o banco tinha 175 MB e a auditoria 6,2 mil linhas. Como nada mais se apaga, os gatilhos passam a ser o sinal para mover histórico para arquivo.
- Etapas bloqueadas: nenhuma
- Sem resposta: Não fazer e reavaliar na próxima medição trimestral.

**D38. O Hello precisa de um chat entre os próprios agentes?**

- Itens afetados: FP-128
- Opções: (A) Não agora: a equipe continua usando o canal que já usa. Sem custo. (B) Construir: tabela, acesso, tela e aviso, cerca de 4 etapas.
- Recomendação: (A), porque nenhuma auditoria registra pedido de uso e a prioridade é a telefonia real.
- Etapas bloqueadas: nenhuma
- Sem resposta: Seguir com (A); o item fica registrado sem etapa.

**D39. Algum time usa Zendesk ou Intercom e quer ver os chamados no Hello?**

- Itens afetados: FP-129
- Opções: (A) Não: retirar essa previsão do plano. Sem custo. (B) Sim: dizer qual ferramenta e contratar o acesso de integração.
- Recomendação: (A), porque não há conta dessas ferramentas citada no projeto e o atendimento por texto é do Zapp Web.
- Etapas bloqueadas: nenhuma
- Sem resposta: Seguir com (A); nenhuma etapa é aberta.

**D40. Quer pagar pela revisão automática de código da Vercel, hoje desligada?**

- Itens afetados: FP-181
- Opções: (A) Deixar desligada: custo zero. A revisão segue pelos testes automáticos do GitHub e pelos agentes. (B) Ligar a cobrança por uso no time da Vercel: valor por revisão (⚠ confirmar no painel). Risco: gasto variável, e o time já teve o site bloqueado por cobrança em dezembro.
- Recomendação: (A), não fazer agora: os testes do GitHub já barram erro e a cobrança variável traz mais risco que ganho.
- Etapas bloqueadas: nenhuma
- Sem resposta: Manter desligada e remover a menção como pendência nos documentos.

## 4. Regras globais de execução

1. Uma etapa por vez por agente. Antes de começar, marque no CSV `em andamento`, com o seu nome, a data e a hora. Não pegue etapa já marcada por outro.
2. Liste as PRs abertas. Se houver PR aberta nos mesmos arquivos, pare e reporte; não trabalhe em cima dela.
3. Branch nova a partir da `main` atualizada: `claude/<tipo>-P200-E<NNN>-<slug>-<AAMMDD-HHMM>` (tipo: fix, feat, chore, infra ou docs). Nunca commit na `main` nem em branch de outro agente.
4. Diff mínimo: só o que a etapa pede. Outro problema vai para "Achados fora de escopo" (seção 9), sem correção.
5. Commits curtos em português, com prefixo do tipo. A PR traz a etapa (`P200 E<NNN>`), os IDs, o que mudou e o que foi verificado de verdade.
6. Risco R3 (DDL, deleção, RLS, segredo, CI, infra, custo, arquitetura): abrir a PR e não mergear sem aprovação humana registrada.
7. Nunca afirme ter testado o que não rodou. Item não verificado recebe `não verificado: motivo`.
8. Ao concluir: marque os itens, anexe as evidências, atualize a matriz e o status no CSV (`✅ concluída`, `⛔ bloqueada: motivo` ou `↩️ revertida`).
9. As restrições do dono valem acima deste plano: nunca commitar na `main`; sempre PR; merge na `main` é produção (a Vercel publica o site e `deploy-edge.yml` publica as funções); DDL em produção, CI, segredos, deleção, arquitetura e custo só com a aprovação dele; segredo nunca em código, commit ou resposta; escrita no GitHub pelo conector `GITHUB - MCP - FOREVER`.
10. Primeiro item de toda etapa: reconfirmar a lacuna na `main` do dia. O código muda depressa: linhas citadas são de `441e2bfe`. Se já foi resolvida, feche como `resolvido por terceiros`, com a prova.
11. Travou: registre o bloqueio na etapa e pare. Não pule para outra, não amplie o escopo, não contorne regra.
12. Uma onda só começa quando as dependências das anteriores fecharam. Etapa bloqueada por decisão vai para o fim da fila da onda.
13. Migration: arquivo em `supabase/migrations/`, volta em `supabase/voltas/` e teste em `supabase/tests/`. O merge não aplica nada: a aplicação é o workflow `Aplicar migration (manual)` (`migrations.yml`), a partir da `main`, primeiro em dry-run. Depois, confira o objeto em produção.
14. Função nova só entra com vaga: o plano aceita 100 e as 100 estão ocupadas (28/12). Diga na PR qual função saiu.
15. Regras do dono já em vigor no código: o dado não sai do sistema (nenhuma tela exporta ou baixa arquivo) e registro de login, auditoria e histórico não se apaga. Nenhuma etapa pode desfazer isso.
16. O repositório é público: não descreva falha de segurança em PR ou commit além do ID; o detalhe vai ao dono em particular.

## 5. Mapa de ondas

| Onda | Objetivo | Etapas | Depende de | Paralelismo | Arquivos |
|---|---|---|---|---|---|
| Preparação | Confirmar o ponto de partida | E001 a E005 | nada | E002 a E005 em paralelo | [00-preparacao.md](etapas/00-preparacao.md) |
| 1 | Verdade na tela e para o cliente: a tela, o site e os alertas deixam de afirmar o que não aconteceu | E006 a E046 | preparação | 31 podem começar juntas se não dividirem arquivo; 9 em sequência; E046 fecha | [01-onda-1-a.md](etapas/01-onda-1-a.md), [01-onda-1-b.md](etapas/01-onda-1-b.md), [01-onda-1-c.md](etapas/01-onda-1-c.md), [01-onda-1-d.md](etapas/01-onda-1-d.md), [01-onda-1-e.md](etapas/01-onda-1-e.md) |
| 2 | Acesso, chaves e proteção de dados: só entra quem deve, a chave mestra é trocada sem parada e o discador respeita bloqueio e horário | E047 a E068 | preparação, onda 1 | 14 podem começar juntas se não dividirem arquivo; 7 em sequência; E068 fecha | [02-onda-2-a.md](etapas/02-onda-2-a.md), [02-onda-2-b.md](etapas/02-onda-2-b.md), [02-onda-2-c.md](etapas/02-onda-2-c.md) |
| 3 | Avisos, rotinas e integrações que não rodam: alertas, metas e o envio ao Singu e ao Champions passam a acontecer sozinhos | E069 a E087 | preparação, onda 1 | 12 podem começar juntas se não dividirem arquivo; 6 em sequência; E087 fecha | [03-onda-3-a.md](etapas/03-onda-3-a.md), [03-onda-3-b.md](etapas/03-onda-3-b.md) |
| 4 | Ligar ou remover o que ficou solto: some o que não faz nada, sobram vagas de função e o que está pronto passa a ser usado | E088 a E109 | preparação, onda 1, onda 2 | 14 podem começar juntas se não dividirem arquivo; 7 em sequência; E109 fecha | [04-onda-4-a.md](etapas/04-onda-4-a.md), [04-onda-4-b.md](etapas/04-onda-4-b.md), [04-onda-4-c.md](etapas/04-onda-4-c.md) |
| 5 | Base: banco, esteira, publicação e testes: erro é pego antes de chegar ao usuário e correção mergeada chega à produção | E110 a E143 | preparação, onda 1, onda 4 | 29 podem começar juntas se não dividirem arquivo; 4 em sequência; E143 fecha | [05-onda-5-a.md](etapas/05-onda-5-a.md), [05-onda-5-b.md](etapas/05-onda-5-b.md), [05-onda-5-c.md](etapas/05-onda-5-c.md), [05-onda-5-d.md](etapas/05-onda-5-d.md) |
| 6 | Telefonia real de ponta a ponta: uma ligação sai, entra, grava, transfere e aparece certa nos painéis | E144 a E157 | preparação, onda 1, onda 2, onda 3, onda 5 | 4 podem começar juntas se não dividirem arquivo; 9 em sequência; E157 fecha | [06-onda-6-a.md](etapas/06-onda-6-a.md), [06-onda-6-b.md](etapas/06-onda-6-b.md) |
| 7 | WhatsApp, pesquisa, Singu e escala: o atendente responde pelo Zapp, a pesquisa vai e volta, e a escala muda de verdade | E158 a E175 | preparação, onda 1, onda 3, onda 4 | 7 podem começar juntas se não dividirem arquivo; 10 em sequência; E175 fecha | [07-onda-7-a.md](etapas/07-onda-7-a.md), [07-onda-7-b.md](etapas/07-onda-7-b.md) |
| 8 | Desempenho e organização do código: telas mais leves de manter e roteiro de incidente que funciona | E176 a E190 | preparação, onda 5, onda 6 | 14 podem começar juntas se não dividirem arquivo; 0 em sequência; E190 fecha | [08-onda-8-a.md](etapas/08-onda-8-a.md), [08-onda-8-b.md](etapas/08-onda-8-b.md) |
| Fechamento | Documentos verdadeiros, inventário e relatório | E191 a E200 | todas as ondas | em sequência | [09-fechamento.md](etapas/09-fechamento.md) |

A coluna `paralelizavel_com` do CSV lista até 5 etapas da mesma onda que não dividem arquivo nem dependência. Fora dessa lista, confira os arquivos antes de rodar em paralelo.

### Dependências por onda

Só aparecem as etapas com dependência direta. Nó tracejado é etapa de onda anterior. As demais podem começar assim que a onda abre.

**Onda 1**

```mermaid
flowchart LR
  E008 --> E033
  E009 --> E010
  E024 --> E025 & E026
  E026 --> E039
  E027 --> E028 & E029
  E029 --> E033
  E033 --> E034
  E035 --> E043
  E010 & E025 & E028 & E034 & E039 & E043 --> E046
```

**Onda 2**

```mermaid
flowchart LR
  E021 --> E064
  E048 --> E057
  E053 --> E054
  E057 --> E058
  E060 --> E061
  E061 --> E062
  E062 --> E063
  E063 --> E065
  E064 --> E065
  E054 & E058 & E065 --> E068
  classDef fora stroke-dasharray: 4 4
  class E021 fora
```

**Onda 3**

```mermaid
flowchart LR
  E006 --> E074 & E080
  E034 --> E081
  E037 --> E086
  E072 --> E073
  E075 --> E076
  E076 --> E079
  E077 --> E078
  E078 --> E079
  E081 --> E083
  E082 --> E083
  E083 --> E084
  E073 & E074 & E079 & E080 & E084 & E086 --> E087
  classDef fora stroke-dasharray: 4 4
  class E006,E034,E037 fora
```

**Onda 4**

```mermaid
flowchart LR
  E009 --> E089
  E018 --> E107
  E019 --> E103 & E104
  E032 --> E100
  E036 --> E105
  E048 --> E091
  E091 --> E092
  E093 --> E105
  E096 --> E097
  E097 --> E098
  E099 --> E105
  E101 --> E102
  E103 --> E104 & E105
  E104 --> E106
  E089 & E092 & E098 & E100 & E102 & E105 & E106 & E107 --> E109
  classDef fora stroke-dasharray: 4 4
  class E009,E018,E019,E032,E036,E048 fora
```

**Onda 5**

```mermaid
flowchart LR
  E009 --> E111
  E011 --> E110
  E040 --> E138
  E043 --> E142
  E093 --> E115
  E094 --> E128
  E098 --> E138
  E110 --> E111
  E131 --> E132
  E133 --> E134
  E140 --> E141
  E111 & E115 & E128 & E132 & E134 & E138 & E141 & E142 --> E143
  classDef fora stroke-dasharray: 4 4
  class E009,E011,E040,E043,E093,E094,E098 fora
```

**Onda 6**

```mermaid
flowchart LR
  E005 --> E155
  E009 --> E152 & E153
  E010 --> E152
  E011 --> E154
  E013 --> E154
  E058 --> E155
  E070 --> E150
  E111 --> E145
  E147 --> E148
  E148 --> E149
  E149 --> E150 & E151
  E150 --> E152 & E153
  E152 --> E154 & E155 & E156
  E145 & E151 & E153 & E154 & E155 & E156 --> E157
  classDef fora stroke-dasharray: 4 4
  class E005,E009,E010,E011,E013,E058,E070,E111 fora
```

**Onda 7**

```mermaid
flowchart LR
  E018 --> E166 & E170
  E019 --> E160
  E077 --> E159
  E105 --> E159 & E167 & E172
  E159 --> E160
  E161 --> E162
  E165 --> E166 & E167 & E168 & E174
  E167 --> E169
  E170 --> E171
  E171 --> E172
  E172 --> E173
  E173 --> E174
  E160 & E162 & E166 & E168 & E169 & E174 --> E175
  classDef fora stroke-dasharray: 4 4
  class E018,E019,E077,E105 fora
```

**Onda 8**

```mermaid
flowchart LR
  E127 --> E183 & E188
  E128 --> E188
  E131 --> E182
  E132 --> E184
  E149 --> E184
  E182 & E183 & E184 & E188 --> E190
  classDef fora stroke-dasharray: 4 4
  class E127,E128,E131,E132,E149 fora
```

**Fechamento**

```mermaid
flowchart LR
  E103 --> E193
  E115 --> E191
  E116 --> E191
  E190 --> E191 & E193 & E194 & E195 & E196
  E191 --> E192 & E196
  E194 --> E196
  E196 --> E197 & E198
  E197 --> E199
  E198 --> E199
  E199 --> E200
  classDef fora stroke-dasharray: 4 4
  class E103,E115,E116,E190 fora
```

## 6. Etapas e matriz

As 200 etapas, no formato completo:

- Preparação (E001 a E005): [00-preparacao.md](etapas/00-preparacao.md)
- Onda 1: Verdade na tela e para o cliente (E006 a E046): [01-onda-1-a.md](etapas/01-onda-1-a.md), [01-onda-1-b.md](etapas/01-onda-1-b.md), [01-onda-1-c.md](etapas/01-onda-1-c.md), [01-onda-1-d.md](etapas/01-onda-1-d.md), [01-onda-1-e.md](etapas/01-onda-1-e.md)
- Onda 2: Acesso, chaves e proteção de dados (E047 a E068): [02-onda-2-a.md](etapas/02-onda-2-a.md), [02-onda-2-b.md](etapas/02-onda-2-b.md), [02-onda-2-c.md](etapas/02-onda-2-c.md)
- Onda 3: Avisos, rotinas e integrações que não rodam (E069 a E087): [03-onda-3-a.md](etapas/03-onda-3-a.md), [03-onda-3-b.md](etapas/03-onda-3-b.md)
- Onda 4: Ligar ou remover o que ficou solto (E088 a E109): [04-onda-4-a.md](etapas/04-onda-4-a.md), [04-onda-4-b.md](etapas/04-onda-4-b.md), [04-onda-4-c.md](etapas/04-onda-4-c.md)
- Onda 5: Base: banco, esteira, publicação e testes (E110 a E143): [05-onda-5-a.md](etapas/05-onda-5-a.md), [05-onda-5-b.md](etapas/05-onda-5-b.md), [05-onda-5-c.md](etapas/05-onda-5-c.md), [05-onda-5-d.md](etapas/05-onda-5-d.md)
- Onda 6: Telefonia real de ponta a ponta (E144 a E157): [06-onda-6-a.md](etapas/06-onda-6-a.md), [06-onda-6-b.md](etapas/06-onda-6-b.md)
- Onda 7: WhatsApp, pesquisa, Singu e escala (E158 a E175): [07-onda-7-a.md](etapas/07-onda-7-a.md), [07-onda-7-b.md](etapas/07-onda-7-b.md)
- Onda 8: Desempenho e organização do código (E176 a E190): [08-onda-8-a.md](etapas/08-onda-8-a.md), [08-onda-8-b.md](etapas/08-onda-8-b.md)
- Fechamento (E191 a E200): [09-fechamento.md](etapas/09-fechamento.md)

A matriz que liga cada item em aberto às etapas está em [matriz_rastreabilidade.md](matriz_rastreabilidade.md).

## 7. Apêndice: excluídos

Itens da auditoria que saíram do plano, com o motivo de uma linha. Conferidos no código de 31/12.

- **ET-001** Ligar varredura de segredos e Dependabot: resolvido, ligado em 28/11.
- **ET-006** auto-scorecard aceita gatilho interno: autorização tratada na edge.
- **ET-013** Assinatura do webhook de WhatsApp: resolvido em 27/12 pela PR #969, sem segredo ou sem assinatura responde 401 e o interruptor saiu do código.
- **ET-014** Assinatura do e-mail de entrada: obsoleto, a função saiu do produto; variáveis tratadas em E192.
- **ET-018** Senha de tronco no cofre: resolvido, só o Vault guarda a senha.
- **ET-019** Senha do tronco fora da tabela: segredo no Vault, coluna removida.
- **ET-020** Senha da linha SIP entregue ao navegador do dono: resolvido em 29/12 pela PR #987, a senha não vai mais ao navegador; a conexão passa a ser pelo servidor (sip-websocket, ainda por fazer).
- **ET-022** Remover a coluna antiga de senha: resolvido, coluna removida.
- **ET-023** Aviso de troca de linha com token próprio: resolvido, comparação em tempo constante.
- **ET-026** Política de conteúdo (CSP) do site: resolvido em 29/12 pela PR #987, o navegador não abre mais a porta 8089 do provedor; o envio do webhook sai em E055 (FP-121).
- **ET-038** Importação de DNC confere o resultado: resolvido, importação conta sucesso, duplicata e falha.
- **ET-040** Chave anon e endereço fixo dentro de migrations: resolvido, resíduo só em arquivo histórico já substituído.
- **ET-053** Teste de RLS em banco real no CI: resolvido, job Banco descartável.
- **ET-055** Fechamento da onda 1: resolvido, documento entregue; a 037 segue como item próprio.
- **ET-068** Eventos de espera órfãos: resolvido, constraint impede novos.
- **ET-103** Meta de nível de serviço configurável: coluna existe e o painel a usa.
- **ET-104** Fórmula única de abandono: função no retrato usa a fórmula única, com teste.
- **ET-112** enforce-sla: implementado e agendado.
- **ET-119** Rotina de saúde dos troncos: agendada e rodando a cada 5 minutos.
- **ET-125** Transições de status do scorecard: front e banco prontos.
- **ET-132** Exclusão de conta (LGPD): resolvido, exclusão não é bloqueada por nenhuma tabela.
- **ET-134** Migrations reaplicáveis no CI: resolvido, workflow chama apply-migrations.sh.
- **ET-135** Conferir migration pelo objeto: resolvido, verificador e vigia agendados.
- **ET-140** CHECK nas demais colunas de tipo: resolvido, aplicado.
- **ET-143** Policies de cliente só para usuário logado: resolvido, nenhuma policy aberta.
- **ET-144** Policies operacionais só para usuário logado: resolvido, nenhuma policy aberta.
- **ET-145** Restante das policies e buckets: resolvido, buckets privados e 0 policies abertas.
- **ET-147** CHECK no status de call_sessions: resolvido, constraint aplicada.
- **ET-149** Tabelas sem uso: resolvido, 2 removidas e queue_skill_requirements recriada por ter uso.
- **ET-151** Cron de SLA: resolvido, cron e função usam o mesmo segredo.
- **ET-156** Cadências: edição e exclusão: implementado.
- **ET-161** Resumo de reunião: ações: implementado.
- **ET-162** Checagens de bloqueio e horário em uso: as duas funções são consumidas; o resto é a ET-037.
- **ET-176** Anomalias VoIP na tela: implementado.
- **ET-177** Remediação de anomalia: implementado.
- **ET-179** SLA vencido ao vivo: implementado.
- **ET-180** Fechamento da onda 4: resolvido, documento entregue; a 162 segue como item próprio.
- **ET-193** Relato de uso do tronco: escopo da etapa entregue; a contagem errada segue na FP-091.
- **ET-225** Teste de trava de edição contra o banco: resolvido, roda no job Banco descartável.
- **ET-232** Vigia das filas: resolvido, três filas vigiadas.
- **ET-238** Remover limit(10000) do front: nenhuma ocorrência no código de hoje.
- **ET-239** Insights de contato via função do banco: implementado.
- **ET-241** Índice em call_sessions.created_at: resolvido, medido e descartado de propósito.
- **ET-242** Índices de uso real: resolvido, aplicado.
- **ET-243** Índices de busca por texto: resolvido, aplicado.
- **ET-248** Melhor horário agregado no banco: implementado.
- **ET-251** Pacote de entrada acima de 280 kB: resolvido, 103,8 kB em 12/12 com trava de 200 kB.
- **ET-255** Retenção de logs: resolvido em 27/12 pelas PRs #950, #966, #967 e #970, nenhuma limpeza por prazo roda e registro não se apaga.
- **ET-256** Custo das regras de acesso (RLS): resolvido, medido e policies otimizadas.
- **ET-257** Limite de conexões do banco: resolvido, folga medida.
- **ET-264** Regras jsx-a11y só como aviso: resolvido, eslint.config.js:41-45.
- **ET-268** Estado vazio padronizado: fluxo central concluído nas notas.
- **ET-277** Formatação sem idioma declarado: resolvido, guard limpo em 25/12.
- **ET-278** Exclusão de campanha sem confirmação: resolvido, AlertDialog em PredictiveDialerPanel.tsx:237.
- **ET-294** Remover índices sem uso: resolvido, redundantes removidos e registro diário ativo.
- **ET-299** appType fora do lugar no vite.config: resolvido, vite.config.ts:49.
- **FP-002** Botão Criar Testes grava dado fictício em produção: resolvido, botão só existe em ambiente de desenvolvimento (#893).
- **FP-004** PermissionGate anunciado sem uso real: resolvido, 2 usos reais e README não cita mais o componente.
- **FP-005** Funções SECURITY DEFINER abertas a anon e privilégio padrão: resolvido, 0 funções DEFINER abertas a anon e padrão corrigido.
- **FP-014** Link de redefinição de senha apontava para lovable.app: resolvido, link sai do domínio de produção.
- **FP-015** Jobs de manutenção ausentes em produção: resolvido, jobs semanais e trimestral agendados.
- **FP-016** Aderência de escala calculada com histórico real: cálculo usa histórico e devolve nulo sem dado.
- **FP-017** Recomendação marcada como aplicada sem executar: grava "aplicada" só depois de executar; link vira "sugerida".
- **FP-022** Conector nativo BigQuery/Snowflake inexistente: regra do dono E163 (nenhum dado sai do sistema); cópia diária pausada na #979 e tela e botões retirados nas #983 e #989.
- **FP-024** Dados demo aplicados direto em produção: resolvido, dados de demonstração não existem mais no banco.
- **FP-025** Indicadores de chamadas do dia reais: números vêm do banco.
- **FP-030** Indicador de qualidade órfão: componente antigo removido na etapa 296 e substituído por outro em uso.
- **FP-035** Tabela da onda 7 dizia aberto para A-139 a A-144: resolvido, tabela corrigida em 12/12.
- **FP-036** useMeetingSummary escutava tabela fora do realtime: resolvido, canal removido e refetchInterval em useMeetingSummary.ts:78.
- **FP-040** mem/index.md aponta memórias inexistentes: resolvido, os dois arquivos existem e nenhum link do índice está quebrado.
- **FP-043** Funções de teste expostas sem controle de papel: resolvido, as três exigem papel e têm chamador na tela.
- **FP-044** Rotas protegidas sem papel declarado: resolvido, nenhuma rota protegida sem papel.
- **FP-045** Service role sem checagem de identidade: resolvido, revisão de 12/12 marcou falso positivo nas 16 funções.
- **FP-054** Papel viewer sem significado próprio: obsoleto por decisão: papel não é atribuível e ninguém o usa.
- **FP-058** Progresso do onboarding persistido: persistência e menu existem.
- **FP-059** Renovações só leitura e sem menu: resolvido, criar e editar em Renewals.tsx:97 e menu em AppSidebar.tsx:35.
- **FP-062** Planos de sucesso sem criar plano e sem menu: resolvido, 'Novo plano' em SuccessPlans.tsx:79 e menu em AppSidebar.tsx:36.
- **FP-063** Nome do atendente na chamada: resolvido em 29/12 pela PR #978, o banco grava o nome do cadastro do atendente e ignora o que a tela envia.
- **FP-066** Relatório de segurança com 22 tabelas fixo no texto: resolvido, contagem vem do banco.
- **FP-067** Funções DEFINER sem search_path: resolvido, todas com search_path fixo.
- **FP-074** Trackers: excluir, ver ocorrências e menu: tela completa no código de hoje.
- **FP-076** analyze-talk-ratio com autenticação e CORS: corrigido na edge.
- **FP-078** schema_migrations e migration_rollbacks sem RLS: resolvido, RLS ligada e acesso só do servidor.
- **FP-081** Cabeçalhos de segurança completos: resolvido, cabeçalhos no deploy e guard no CI.
- **FP-082** Migration apaga linha de pg_constraint: resolvido, só comentário explicativo.
- **FP-087** Guard contra remoção do último admin: resolvido, gatilho em produção.
- **FP-092** Ordem de prioridade dos troncos: ordem igual à da rotina de saúde desde a PR #785.
- **FP-104** Matriz de habilidades editável: edição e listagem de agentes sem nota existem.
- **FP-106** Menu do site no celular sem ação: resolvido, menu abre e tem teste.
- **FP-108** Validação de IP abria o login quando falhava: resolvido, falha desfaz a sessão.
- **FP-110** Lista de IP gravava autor fixo admin: resolvido, grava o usuário real.
- **FP-111** check-alerts, check-hold-alerts e process-digest sem papel: resolvido, requireRole nas três.
- **FP-114** Reset de senha sem paginação na busca do usuário: resolvido, varre páginas de 1.000.
- **FP-115** teams-fetch-recordings gravava registro fantasma: resolvido, a edge não insere em call_recordings (index.ts:142-148).
- **FP-116** validate-geo com autenticação opcional: resolvido, público por desenho com limite por IP.
- **FP-119** Logger prometia mascarar dado pessoal: resolvido, mascara chaves e texto.
- **FP-120** Webhook de alertas saía sem assinatura: resolvido, envio cancelado quando não consegue assinar.
- **FP-139** SearchInput.tsx duplicada: resolvido, a cópia não existe mais em src/.
- **FP-141** 14 componentes ui/* e 4 dependências órfãs: resolvido, removidos na #892 e nenhum componente ui órfão hoje.
- **FP-145** Layout do painel salvo por usuário: lê e grava no banco.
- **FP-148** Análise de IA sem guardar resultado: sem estado por desenho; a triagem persiste. O erro 401 fica no ET-164.
- **FP-151** Capacidade sem dados tratada como normal: erro ou vazio devolve "dados insuficientes".
- **FP-152** Formato da narrativa executiva: formato e texto puro são usados pela função.
- **FP-155** Diagnóstico de rede: defeito corrigido na main.
- **FP-156** Import quebrado no relatório de SLA: import corrigido na main.
- **FP-158** Resumo de reunião: fluxo ligado.
- **FP-159** Teste de exportação não confere BOM nem escape: obsoleto desde 30/12 pela PR #989 (E163), o sistema não gera mais arquivo; não há BOM nem escape a conferir.
- **FP-160** pg_cron declarado em schemas divergentes: obsoleto, o IF NOT EXISTS torna a segunda declaração inerte.
- **FP-165** Retrato diário do pipeline nunca gravado: resolvido, roda todo dia às 03:05 UTC.
- **FP-166** Migrations aplicadas em produção: resolvido em 27/12 pela PR #954: 20261123030000 fica fora de supabase/migrations de propósito; 20261222180000 está em produção.
- **FP-167** Regra de user_profiles depois da correção de recursão: resolvido, provado em 12/12.
- **FP-168** Expurgar dados fabricados já gravados: resolvido, expurgo aplicado em 12/12.
- **FP-169** Matriz de permissões vazia: resolvido, matriz semeada.
- **FP-170** Papéis e acesso anônimo a user_roles: resolvido, RLS fechada a anônimo.
- **FP-172** Jobs do sistema aplicados em produção: resolvido, jobs ativos e executando.
- **FP-173** verify_jwt publicado igual ao do repositório: resolvido em 28/12 pela PR #973, inventário lê a produção: 100 de 100 iguais e 0 função sem código.
- **FP-174** Credenciais E2E no CI: resolvido em 27/12 pela PR #962, o CI roda logado num Supabase fictício e não usa mais segredo (ci.yml, passo E2E sem secrets).
- **FP-180** 11 falhas antigas (useDeals, useRenewals, useChurnRisk): resolvido, provado em 13/12 e coberto pelo CI.
- **FP-185** Função que reescreve policies em tempo de execução: obsoleto, eram blocos de migration já aplicados.
- **OBS-BTX-03** Contrato de ligação sem a origem 'hello' (§4.2): resolvido em 26/12 pela PR #942, kit 0.23.0 com 'hello' em contratos.gerado.ts:1262.
- **OBS-P07-02** Contrato de entrada das funções (item C4): resolvido em 27/12 pela PR #934, corpo vazio ou inválido responde 400 nas 10 funções.

## 8. Apêndice: adiados para uma próxima leva

O levantamento gerou mais de 200 etapas. Estas ficaram fora porque dependem de algo que ainda não existe; os itens continuam rastreados.

- **Preparar o vínculo entre a chamada e a fila que a recebeu** (FP-053, FP-027): só faz sentido com central própria. Destrava com a D01.
- **Aplicar o vínculo de fila e receber os eventos da central** (FP-053): só faz sentido com central própria. Destrava com a D01.
- **Enviar à central as filas, os grupos e a música cadastrados na tela** (FP-053, FP-027, FP-051): só faz sentido com central própria. Destrava com a D01.
- **Levar a lista de bloqueio e o horário para a central telefônica** (ET-037): só faz sentido com central própria. Destrava com a D24.
- **Permitir duas chamadas SIP ao mesmo tempo no softphone** (FP-026, ET-073): esforço grande; antes, uma ligação simples precisa funcionar (onda 6). Destrava com a D01.
- **Juntar o áudio das duas chamadas e gravar a conferência inteira** (FP-026): depende de duas linhas ao mesmo tempo. Destrava com a D01.
- **Sugerir artigos da base de conhecimento durante a chamada** (FP-013): depende de a base de conhecimento estar indexada e de haver chamada real transcrita.
- **Dimensionar agentes com Erlang C, duração real e hora local** (FP-070): a recomendação é esperar 2 semanas de chamadas reais. Destrava com a D33.

## 9. Achados fora de escopo

Para os executores: data, etapa, o que foi visto e onde. Não corrigir aqui.

| Data | Etapa | Achado | Onde |
|---|---|---|---|
