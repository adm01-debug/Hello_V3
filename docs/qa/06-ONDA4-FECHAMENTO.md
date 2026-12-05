# Onda 4 — o inventário dos fios ligados

> **Leia isto primeiro.** A onda 4 não criou função nova. Ela pegou o que já existia
> **pronto por dentro e desligado na tela** — botão sem ação, tela que lia um dado que
> ninguém gravava, menu que não abria — e ligou. O efeito no negócio é direto: coisas
> que você já pagou para construir passaram a funcionar.

Documento de fechamento das etapas **151 a 180** (onda 4 — fios soltos). Uma linha por
assunto, em linguagem de negócio. O detalhe técnico de cada etapa está em
`docs/qa/05-PROGRESSO.md`.

**Placar:** 29 das 30 etapas fechadas. 1 aberta por **decisão técnica do dono**
(162, §5).

---

## (a) O que passou a aparecer na tela (etapas 151–153, 156, 157, 179)

Dados que o sistema já gravava — e ninguém via.

| O que já estava no banco | Onde agora aparece |
|---|---|
| Violações de SLA (prazo estourado) | Tela própria de violações de SLA; o "aplicar" do SLA virou ação real |
| Quem abriu cada artigo da base de conhecimento | Histórico do artigo, dentro da página de conhecimento |
| Inscrições em cadência (quem está em qual sequência) | Página de cadências |
| Acertos dos trackers (palavras-chave monitoradas) | Página de trackers, com filtro por período |

---

## (b) Botões que não faziam nada (etapas 163–168, 175, 178)

Dezoito controles que existiam na tela e não executavam — ou executavam a metade errada.

- **"Priorizar"** no discador automático agora prioriza de verdade (163).
- As duas ações de triagem da análise de IA agora agem (164).
- Botões de navegação do dashboard levam ao destino certo (165).
- O menu "mais opções" do cartão de contato abre e funciona (166).
- "Ver Alertas" do painel de limite de requisições abre os alertas (167).
- "Configurar" e os testes de áudio passaram a executar (168).
- **Lista DNC completa** (175): incluir, editar e excluir. Antes dava para incluir e só.
- O "Aplicar" da recomendação de capacidade agora registra o que foi aplicado (178).

---

## (c) O sistema que dizia ter feito e não fez

Esta é a parte de confiança. Havia três pontos em que o sistema **respondia "aplicado"
sem aplicar nada** (177) e um em que a remediação de anomalia não atualizava a lista que
o usuário estava vendo (176). Corrigidos: agora ou aplica, ou diz que não aplicou.

Relacionado: a meta de SLO da tela e o cálculo do servidor usavam números diferentes
(170) — foi alinhado, então o número que o agente vê é o que conta.

---

## (d) Segurança de tela e explicação ao usuário (etapas 169, 171–174, 158–160)

- **Coaching automático explicado na tela** (169): o agente entende por que recebeu
  aquela nota, em vez de achar que é aleatório.
- **Duas estruturas de recuperação de senha e verificação de e-mail** convivendo (171):
  ficou uma só, documentada.
- **"Features de segurança" contadas a partir de uma lista escrita à mão** (172): a tela
  mostrava número que não vinha de checagem nenhuma. Agora vem de verificação.
- **Gráfico de espera do dashboard** ganhou estado de carregando/erro e defesa contra
  dado inválido (173).
- **Painel de conflitos de concorrência** mostrava vazio mesmo havendo conflito (174).
- **Hooks dormentes** (158–160): cada um foi conferido dois a dois e recebeu decisão —
  ligado ou removido, com registro. Não sobrou código morto sem dono.

---

## (e) O que ficou aberto

| Etapa | Assunto | Situação |
|---|---|---|
| **162** | `check-dnc` e `check-calling-hours` como *edge functions* | **Aberta por decisão técnica.** As duas funções fazem a checagem de "não perturbe" e de horário legal. Elas existem como função no banco (usada pela tela, com falha fechada desde a etapa 035) e também como *edge function* publicada. Manter as duas é duplicidade; apagar a edge sem confirmar que nada externo a chama pode quebrar integração. É o mesmo assunto da etapa **037** (barreira no servidor): se a decisão for "o servidor autoriza cada discagem", esta edge deixa de ser duplicata e passa a ser o caminho oficial. Por isso a decisão das duas deve ser tomada junta. |
| **161** (fechada) | `translate-summary` e `sync-crm-queue` | Resolvida na mesma onda — registrada aqui para não gerar dúvida. |

---

## (f) Como conferir sem ler código

- Toda tela de operação tem três estados visíveis: carregando, vazio ("nada aqui ainda")
  e erro com o motivo e botão de tentar de novo.
- Nenhum botão da interface fica sem ação: ou executa, ou está desabilitado com
  explicação.
- Nenhuma resposta de sucesso é dada antes de o dado estar gravado.
