# Carga das ligações antigas (Bitrix)

Traz para o Hello, uma única vez, o registro de **todas** as ligações do sistema anterior e o áudio das que têm.
O banco que recebe está em `supabase/migrations/20261226174000_carga_ligacoes_antigas.sql`.

| | Origem em 26/12/2026 |
|---|---|
| Ligações | 43.268 (06/09/2019 a 25/12/2026) |
| Com áudio | 17.987, a primeira de 15/08/2025; antes disso o Bitrix não guardou o som |
| Tamanho dos áudios | 18,14 GB (18.136.370.538 bytes), maior arquivo 28,8 MB |

## Antes de rodar com `--gravar`

1. Migrations `20261226173000` e `20261226174000` aplicadas e função `ouvir-gravacao` publicada.
2. Edge `cleanup-recordings` publicada na versão que **não apaga**: a versão antiga remove gravação com mais de
   180 dias, e quase todas estas já nascem com mais que isso.
3. Espaço: o projeto está no plano gratuito do Supabase (1 GB de arquivos). Os áudios **não cabem**; o registro
   das ligações cabe. Mudar de plano é decisão do dono. Sem `--espaco-autorizado-gb` a etapa de áudio não roda.

## Uso

```bash
# 1. Simular: só lê a origem, não abre rede. Sai com erro se faltar arquivo ou linha.
python3 -I scripts/carga-ligacoes-bitrix/carga.py --fonte ~/projetos/_arquivos/bitrix

# 2. Só o registro das ligações (cabe no plano atual)
HELLO_URL=... HELLO_CHAVE_SERVICO=... \
python3 -I scripts/carga-ligacoes-bitrix/carga.py --fonte ~/projetos/_arquivos/bitrix --gravar \
  --etapas usuarios,ligacoes

# 3. Tudo, com o espaço liberado
... --gravar --espaco-autorizado-gb 19
```

`HELLO_CHAVE_SERVICO` é a chave de serviço: só na variável de ambiente, nunca em arquivo do repositório.

## O que ele garante

- **Nada repete.** A ligação é única pelo número da origem, o áudio pelo caminho. Pode interromper e rodar de novo;
  o arquivo `--estado` só evita retrabalho, e perdê-lo não duplica nada.
- **Áudio só ganha linha depois de estar no bucket com o tamanho da origem**, e o conteúdo é conferido por sha256
  antes do envio.
- **Conferência no fim:** quantidade, segundos, bytes e atendentes, origem contra Hello. Diferença = código de saída 1.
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
| `origem_detalhe` | código original, ramal, atividade e cliente como estavam na origem |

## Voltar atrás

Nada aqui se apaga pela aplicação, de propósito. Desfazer uma carga errada é uma migration própria, com o motivo
escrito, que desliga os gatilhos `gravacao_nao_apaga` e `ligacao_antiga_nao_apaga` só durante a correção.
