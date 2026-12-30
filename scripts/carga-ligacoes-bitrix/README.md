# Carga das ligações antigas (Bitrix)

Traz para o Hello, uma única vez, as ligações do sistema anterior. São três partes, em dias diferentes se for o caso:

| Parte | O que traz | Quando |
|---|---|---|
| `registro` | todas as ligações, com e sem som; a que tem guarda o caminho da cópia local, o tamanho e o sha256 | cabe no plano atual |
| `audios` | os sons, completando as mesmas linhas, sem duplicar | só com espaço liberado pelo dono |
| `textos` | as transcrições feitas nesta máquina | depois do `registro`; não depende dos sons |

Entre uma e outra, a lista (`gravacoes_lista`) mostra a ligação sem áudio e, em `audio_arquivado`, que o som existe na
cópia local (`~/projetos/_arquivos/bitrix/anexos/`).

O banco que recebe está em `supabase/migrations/20261227011000_carga_ligacoes_antigas.sql`.

Quantidades, tamanho e situação da carga: tarefa 151 da fila `Promo_Ecossistema`. A simulação mostra os números do dia.

## Antes de rodar com `--gravar`

É o último passo da ordem de entrada em `docs/agentes/telefonia-voip.md`.

1. Migrations `20261227010000` e `20261227011000` aplicadas e função `ouvir-gravacao` publicada.
2. Edge `cleanup-recordings` publicada na versão que responde 410 (a deste repositório).
3. Espaço de arquivos no plano do Supabase maior que o total mostrado na simulação. Mudar de plano é decisão do
   dono. Vale só para `--parte audios`, que não roda sem `--espaco-autorizado-gb`; o registro não depende disso.

## Uso

```bash
# 1. Simular: só lê a origem, não abre rede. Sai com erro se faltar arquivo ou linha.
python3 -I scripts/carga-ligacoes-bitrix/carga.py --fonte ~/projetos/_arquivos/bitrix

# 2. Parte (a): o registro de todas
HELLO_URL=... HELLO_CHAVE_SERVICO=... \
python3 -I scripts/carga-ligacoes-bitrix/carga.py --fonte ~/projetos/_arquivos/bitrix --gravar --parte registro

# 3. Parte (b), depois, com o espaço liberado
... --gravar --parte audios --espaco-autorizado-gb <GB liberados>
```

`HELLO_CHAVE_SERVICO` é a chave de serviço: só na variável de ambiente, nunca em arquivo do repositório.

## Transcrever as antigas sem levar o áudio

`transcrever.py` lê o som da cópia local, envia ao serviço de transcrição (o mesmo modelo da edge
`transcribe-recording`) e guarda o texto em `<fonte>/transcricoes/`. Não fala com o Hello nem com o Supabase.
**Gastar é decisão do dono.**

```bash
# 1. A conta: quantas faltam e quanto custa. Não abre rede.
python3 -I scripts/carga-ligacoes-bitrix/transcrever.py --fonte ~/projetos/_arquivos/bitrix

# 2. Amostra paga: envia 20, espalhadas pelo período, e para
ELEVENLABS_API_KEY=... python3 -I scripts/carga-ligacoes-bitrix/transcrever.py \
  --fonte ~/projetos/_arquivos/bitrix --gastar --teto-usd 1

# 3. Depois de o dono aprovar a qualidade: todas, da mais recente para a mais antiga
... --gastar --teto-usd 130 --qualidade-aprovada
```

- **O teto vale para a soma de todas as rodadas**, e o custo é contado antes do envio. O programa não aceita mais de
  US$ 130, o valor autorizado pelo dono.
- **Sem `--qualidade-aprovada` ele para em 20 áudios**, somando todas as rodadas.
- **Nada é pago duas vezes:** o controle é pelo conteúdo do áudio. Pode interromper e rodar de novo.
- **Falha sem cobrança certa** (queda ou erro do serviço depois do envio) fica `incerta`: conta no gasto e só repete com
  `--repetir-incertas`.
- **Para sozinho** se a chave for recusada, o crédito acabar ou houver 10 falhas seguidas.
- **Registro por ligação:** visão `por_ligacao` em `transcricoes/registro.sqlite` (situação, segundos, custo, tentativas,
  motivo). A resposta inteira do serviço fica em `transcricoes/respostas/`, legível só pelo dono da máquina.

**Levar o texto ao Hello:** `carga.py --parte textos --gravar`, depois da parte `registro` e da migration `20261227080000`.
Repetir não duplica, e a conferência compara ligações, segundos, falas e letras. O texto tem o acesso da gravação e uma
porta só, `transcricao_antiga()`, que registra quem leu. Uma linha por ligação: cerca de 27 MB para as 626 horas.

Ensaio com serviço falso: `python3 -m unittest discover -s scripts/carga-ligacoes-bitrix`.

## O que ele garante

- **Nada repete.** A ligação é única pelo número da origem, o áudio pelo caminho. Pode interromper e rodar de novo;
  o arquivo `--estado` só evita reenviar áudio, e perdê-lo não duplica nada.
- **Repetir o registro atualiza o que melhorou** na origem (vínculo com o Singu, som baixado depois) e nunca troca
  um valor por vazio. É assim que entra a última rodada antes de o Bitrix ser desligado.
- **A parte `audios` não começa** se faltar ligação no Hello.
- **Áudio só ganha linha depois de estar no bucket com o tamanho da origem**, e o conteúdo é conferido por sha256
  antes do envio.
- **Conferência no fim de cada parte:** quantidade, segundos e bytes, origem contra Hello. Diferença = código de saída 1.
- **Nenhum dado pessoal na tela** nem no nome do arquivo no Hello: só o número da ligação.

## De onde vem cada campo

| Hello | Origem |
|---|---|
| `origem_sistema` / `origem_ref` | `bitrix` / número da ligação |
| `caller_phone`, `caller_name` | telefone e cliente |
| `cliente_singu_contato_id`, `cliente_singu_empresa_id` | vínculo com o Singu, quando existe |
| `atendente_ref`, `agent_name` | usuário que atendeu. Ligado à pessoa do DP por e-mail **e** primeiro nome; sem par, só administrador ouve |
| `started_at`, `created_at` | início da ligação |
| `status` | 200 `completed`; 304, 480, 486, 408 e 603 `missed`; 603-S `cancelled`; demais `failed` |
| `origem_detalhe` | código original, ramal, atividade e cliente como estavam na origem; em `audio`, a cópia local |

## Voltar atrás

As regras e funções voltam com `supabase/voltas/20261227_gravacoes.sql`, que não apaga dado. Desfazer uma carga errada
é uma migration própria, com o motivo escrito, que desliga os gatilhos `gravacao_nao_apaga` e
`ligacao_antiga_nao_apaga` só durante a correção.
