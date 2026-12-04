# Onda 7 — fechamento

**Etapa 281** · Escopo: as etapas 259 a 280 (acessibilidade, responsividade, vocabulário e estados da interface).

Onda 7 foi a única das ondas desta rodada que **produziu** achados em vez de só resolver os que já estavam
listados: medir a interface em celular, medir alvo de toque e percorrer o teclado revelou defeitos que
nenhuma leitura de código tinha apontado. Eles entram em `03-ACHADOS.md` com ID novo, para não se perderem.

---

## 1. Achados novos gerados pela onda

| ID | Achado | Etapa que gerou | Situação |
| --- | --- | --- | --- |
| A-134 | Toda página pública consulta `call_quality_metrics` e abre um canal de realtime, duas vezes | 270 (medição navegador) | aberto — tratado na onda 8 quando o front público for reescrito |
| A-135 | A tela de login chama um terceiro de geolocalização direto do navegador | 270 | resolvido pela etapa 228 (consulta unificada no servidor) — registro histórico |
| A-136 | Os dois botões de "mostrar senha" do cadastro não têm nome acessível | 270 | resolvido pela varredura 259–264 |
| A-137 | **Resultado positivo**: nenhuma das 10 rotas públicas quebra em largura de celular | 270 | referência de linha de base |
| A-138 | Nenhum agente nesta configuração consegue verificar deploy, cabeçalhos ou logs de runtime | 270/280 (tentativa na Vercel) | aberto — é restrição de acesso do dono, não defeito de código |
| A-139 | "Enviar pesquisa" manda um id fixo ("nps") em vez da pesquisa cadastrada | recuperação de trabalho de outro agente em `/call-library` | aberto — registrado para a onda seguinte |
| A-140 | O segredo HMAC do webhook de entrada só existia no banco: nenhuma tela cadastrava | varredura de tabelas sem tela | aberto — mesma lista da onda 8 |
| A-141 | O log de auditoria da redação de dados sensíveis não tinha nenhum leitor | varredura de tabelas sem tela | aberto |
| A-142 | O histórico de versões dos artigos da base de conhecimento não tinha nenhuma tela | varredura de tabelas sem tela | aberto |
| A-143 | O retrato diário do pipeline aberto nunca era gravado (função escrevia em colunas inexistentes e escondia a falha) | varredura de tabelas sem tela | aberto |
| A-144 | A lista de não pertinência aceitava remoção sem autor, data nem motivo | revisão de ações destrutivas (278) | aberto |

## 2. O que ficou diferente para quem usa

| Onde | Antes | Agora |
| --- | --- | --- |
| Telas internas em celular (390 px) | Conteúdo estourava a largura, headers empurravam a página | Medido no CI: `screenshots.spec.ts` percorre telas em 390/768/1280 e grava `capturas/270/` (270, 271) |
| Botões pequenos no celular | 34 controles abaixo do piso de 44 px no discador e na central de chamadas | Piso **24×24 (WCAG 2.5.8 AA)** virou asserção dura no CI; meta 44×44 (2.5.5 AAA) fica no relatório (272) |
| Teclado no fluxo de chamada | O foco não entrava no diálogo do assistente, ficava perdido no fechamento e o Espaço disparava duas vezes | Percurso de teclado passo a passo no CI (`teclado.spec.ts`: `TELA-273`, `FOCO-273`, `ESC-273`) (273) |
| Troca de rota | Tela em branco enquanto o chunk carregava | Barra de progresso nas rotas e erro explícito quando o chunk some depois de um deploy (274) |
| Nomes de botões-ícone | Botões só com ícone, sem nome para leitor de tela | Varrimento completo + regra de lint que recusa botão-ícone sem nome (259–264) |
| Mesmo estado, três nomes | `busy` era "Ocupado", "Em chamada" e um terceiro texto no softphone | Vocabulário único em `src/lib/blf.ts` (276) |
| Números, datas e durações | `toLocale*String()` sem locale — data saía `11/29/2026` | Locale `pt-BR` explícito, com guard de CI (277) |
| Exclusões | 5 telas apagavam dado sem confirmação | Diálogo de confirmação nomeando o alvo (278) |
| Rota sem permissão | "Você não tem permissão" e nada mais | Mostra a tela pedida, o perfil necessário e o seu perfil (279) |

## 3. O que continua aberto

- **A-134**: as páginas públicas consultam qualidade de chamada e abrem realtime sem precisar. Não é regressão de
  segurança (RLS segura os dados), é custo e latência; entra junto com a próxima reescrita das páginas públicas.
- **A-138**: verificar deploy e cabeçalhos de produção exige credencial da Vercel que esta sessão não tem — é
  item de acesso do dono.
- **A-139 a A-144**: são telas/leituras que faltam para dados que já existem no banco; ficaram registradas aqui
  para não se perderem e podem ser executadas em qualquer onda.

## 4. Como reverter

Cada etapa da onda é um commit isolado na `main` (todas com o número da etapa na mensagem). `git revert <sha>`
de qualquer uma delas desfaz só aquela mudança; os guards de CI (`check-locale-format`, regra de botão-ícone)
revertidos junto com a etapa correspondente.