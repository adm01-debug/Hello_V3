# 💼 EXEMPLOS PRÁTICOS POR SISTEMA
## Implementações Reais para os 16 Sistemas Empresariais

---

## 🏦 1. FINANCE HUB

### Aprovação de Lançamento Financeiro

```typescript
// src/services/finance/lancamentos.ts
import { SystemNotifications } from '@/lib/notifications';

export async function solicitarAprovacaoLancamento(
  lancamentoId: string,
  aprovadorId: string,
  dados: {
    valor: number;
    tipo: string;
    fornecedor: string;
  }
) {
  // ... lógica de negócio ...

  // Notificar aprovador (todos os canais + SMS por ser urgente)
  await SystemNotifications.financeApproval(
    aprovadorId,
    lancamentoId,
    dados.valor
  );

  // Log
  console.log(`Aprovação solicitada para ${aprovadorId}: R$ ${dados.valor}`);
}
```

### Notificar Pagamento Realizado

```typescript
export async function notificarPagamentoRealizado(
  solicitanteId: string,
  lancamentoId: string,
  valor: number
) {
  await NotificationHelpers.success(
    solicitanteId,
    '✅ Pagamento Realizado',
    `Pagamento de R$ ${valor.toLocaleString('pt-BR')} foi processado com sucesso`,
    'finance'
  );
}
```

### Alerta de Orçamento Excedido

```typescript
export async function alertarOrcamentoExcedido(
  gestorId: string,
  departamento: string,
  percentual: number
) {
  await NotificationHelpers.alert(
    gestorId,
    `Orçamento ${departamento} em ${percentual}%`,
    `O departamento ${departamento} atingiu ${percentual}% do orçamento mensal`,
    'finance',
    `/finance/orcamentos/${departamento}`
  );
}
```

---

## 📦 2. WMS (ESTOKI)

### Estoque Crítico

```typescript
// src/services/wms/estoque.ts
import { SystemNotifications } from '@/lib/notifications';

export async function verificarEstoqueCritico() {
  const produtosCriticos = await buscarProdutosEstoqueBaixo();

  for (const produto of produtosCriticos) {
    // Notificar gestor de compras
    await SystemNotifications.wmsLowStock(
      produto.gestor_compras_id,
      produto.id,
      produto.nome,
      produto.quantidade_atual
    );
  }
}

// Executar a cada hora via cron
// SELECT cron.schedule('check-estoque', '0 * * * *', 'SELECT verificar_estoque_critico()');
```

### Notificar Entrada de Mercadoria

```typescript
export async function notificarEntradaMercadoria(
  solicitanteId: string,
  pedidoId: string,
  produtos: Array<{ nome: string; quantidade: number }>
) {
  const listaProdutos = produtos
    .map(p => `${p.nome} (${p.quantidade}un)`)
    .join(', ');

  await NotificationHelpers.success(
    solicitanteId,
    '📦 Mercadoria Recebida',
    `Produtos recebidos: ${listaProdutos}`,
    'wms'
  );
}
```

### Alerta de Divergência no Inventário

```typescript
export async function alertarDivergenciaInventario(
  supervisorId: string,
  produtoId: string,
  produtoNome: string,
  esperado: number,
  encontrado: number
) {
  const diferenca = Math.abs(esperado - encontrado);
  const tipo = encontrado > esperado ? 'sobra' : 'falta';

  await NotificationHelpers.urgent(
    supervisorId,
    `⚠️ Divergência: ${produtoNome}`,
    `${tipo.toUpperCase()} de ${diferenca} unidades no inventário`,
    'wms',
    `/wms/inventario/${produtoId}`
  );
}
```

---

## 🛒 3. SISTEMA DE COMPRAS

### Pedido Aprovado

```typescript
// src/services/compras/pedidos.ts
import { SystemNotifications } from '@/lib/notifications';

export async function aprovarPedido(
  pedidoId: string,
  solicitanteId: string,
  aprovadorId: string
) {
  // ... lógica de aprovação ...

  // Notificar solicitante
  await SystemNotifications.purchaseApproved(solicitanteId, pedidoId);

  // Notificar comprador para prosseguir
  await NotificationHelpers.reminder(
    compradorId,
    'Pedido Aprovado - Prosseguir',
    `Pedido #${pedidoId} aprovado. Prossiga com a compra.`,
    `/compras/pedidos/${pedidoId}`,
    'compras'
  );
}
```

### Cotação Recebida

```typescript
export async function notificarCotacaoRecebida(
  compradorId: string,
  cotacaoId: string,
  fornecedor: string,
  valor: number
) {
  await sendNotification({
    userId: compradorId,
    title: '📋 Nova Cotação Recebida',
    message: `${fornecedor} enviou cotação de R$ ${valor.toLocaleString('pt-BR')}`,
    type: 'info',
    category: 'system',
    sourceSystem: 'compras',
    channels: ['in_app', 'email'],
    priority: 1,
    actionUrl: `/compras/cotacoes/${cotacaoId}`,
    actionLabel: 'Analisar Cotação',
  });
}
```

---

## 👥 4. DP SYSTEM (RH)

### Novo Colaborador

```typescript
// src/services/dp/colaboradores.ts
import { SystemNotifications, NotificationHelpers } from '@/lib/notifications';

export async function notificarNovoColaborador(
  gestorId: string,
  tiId: string,
  colaboradorNome: string,
  dataInicio: Date
) {
  // Notificar gestor
  await SystemNotifications.dpNewEmployee(gestorId, colaboradorNome);

  // Notificar TI para preparar setup
  await NotificationHelpers.reminder(
    tiId,
    '💻 Preparar Setup',
    `Novo colaborador ${colaboradorNome} inicia em ${dataInicio.toLocaleDateString('pt-BR')}`,
    `/dp/colaboradores/setup`,
    'dp'
  );
}
```

### Aniversário de Colaborador

```typescript
export async function notificarAniversarioColaborador() {
  const aniversariantes = await buscarAniversariantesHoje();

  for (const colaborador of aniversariantes) {
    // Notificar RH
    await sendNotification({
      userId: rhGestor.id,
      title: `🎂 Aniversário: ${colaborador.nome}`,
      message: `${colaborador.nome} faz aniversário hoje!`,
      type: 'info',
      category: 'social',
      sourceSystem: 'dp',
      channels: ['in_app'],
      priority: 0,
    });
  }
}
```

### Férias Aprovadas

```typescript
export async function aprovarFerias(
  colaboradorId: string,
  periodo: { inicio: Date; fim: Date }
) {
  await NotificationHelpers.success(
    colaboradorId,
    '✅ Férias Aprovadas',
    `Suas férias de ${periodo.inicio.toLocaleDateString('pt-BR')} a ${periodo.fim.toLocaleDateString('pt-BR')} foram aprovadas`,
    'dp'
  );
}
```

---

## 💼 5. SALESPRO CRM

### Follow-up Agendado

```typescript
// src/services/sales/leads.ts
import { SystemNotifications, NotificationUtils } from '@/lib/notifications';

export async function agendarFollowUp(
  vendedorId: string,
  leadId: string,
  leadNome: string,
  diasAFrente: number
) {
  // Agendar para daqui a X dias às 9h
  const scheduledDate = NotificationUtils.scheduleFor(diasAFrente, 9, 0);

  await NotificationHelpers.scheduled(
    vendedorId,
    `📞 Follow-up: ${leadNome}`,
    `Fazer follow-up com ${leadNome}`,
    scheduledDate,
    'salespro'
  );
}
```

### Lead Qualificado

```typescript
export async function notificarLeadQualificado(
  vendedorId: string,
  leadId: string,
  leadNome: string,
  score: number
) {
  await sendNotification({
    userId: vendedorId,
    title: '⭐ Lead Qualificado',
    message: `${leadNome} atingiu score ${score}/100. Pronto para abordagem!`,
    type: 'success',
    category: 'alert',
    sourceSystem: 'salespro',
    channels: ['in_app', 'push', 'whatsapp'],
    priority: 2,
    actionUrl: `/sales/leads/${leadId}`,
    actionLabel: 'Ver Lead',
  });
}
```

### Meta Atingida

```typescript
export async function notificarMetaAtingida(
  vendedorId: string,
  mes: string,
  percentual: number
) {
  await NotificationHelpers.success(
    vendedorId,
    `🎯 Meta Atingida em ${mes}!`,
    `Parabéns! Você atingiu ${percentual}% da meta do mês`,
    'salespro'
  );
}
```

---

## 💬 6. ZAPP (WhatsApp CRM)

### Nova Mensagem do Cliente

```typescript
// src/services/zapp/mensagens.ts
import { NotificationHelpers } from '@/lib/notifications';

export async function notificarNovaMensagem(
  atendenteId: string,
  clienteNome: string,
  mensagem: string,
  conversaId: string
) {
  // Truncar mensagem se muito longa
  const mensagemPreview = mensagem.length > 100
    ? mensagem.substring(0, 100) + '...'
    : mensagem;

  await sendNotification({
    userId: atendenteId,
    title: `💬 ${clienteNome}`,
    message: mensagemPreview,
    type: 'info',
    category: 'social',
    sourceSystem: 'zapp',
    channels: ['in_app', 'push'],
    priority: 1,
    actionUrl: `/zapp/conversas/${conversaId}`,
    actionLabel: 'Responder',
    metadata: {
      cliente_nome: clienteNome,
      conversa_id: conversaId,
    },
  });
}
```

### Cliente Aguardando Há Muito Tempo

```typescript
export async function alertarTempoEsperaAlto(
  supervisorId: string,
  clienteNome: string,
  tempoMinutos: number,
  conversaId: string
) {
  await NotificationHelpers.alert(
    supervisorId,
    `⏱️ Cliente Aguardando: ${tempoMinutos}min`,
    `${clienteNome} está aguardando resposta há ${tempoMinutos} minutos`,
    'zapp',
    `/zapp/conversas/${conversaId}`
  );
}
```

---

## 🚚 7. LALAMOVE GUARDIAN

### Motorista a Caminho

```typescript
// src/services/lalamove/entregas.ts
import { NotificationHelpers } from '@/lib/notifications';

export async function notificarMotoristaACaminho(
  clienteId: string,
  motoristaA: string,
  previsaoChegada: Date,
  rastreioUrl: string
) {
  await sendNotification({
    userId: clienteId,
    title: '🚚 Motorista a Caminho',
    message: `${motoristaNome} está a caminho. Previsão: ${previsaoChegada.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
    type: 'info',
    category: 'alert',
    sourceSystem: 'lalamove',
    channels: ['in_app', 'push', 'sms', 'whatsapp'],
    priority: 2,
    actionUrl: rastreioUrl,
    actionLabel: 'Rastrear Entrega',
  });
}
```

### Entrega Concluída

```typescript
export async function notificarEntregaConcluida(
  clienteId: string,
  pedidoId: string,
  fotoUrl?: string
) {
  await NotificationHelpers.success(
    clienteId,
    '✅ Entrega Concluída',
    `Seu pedido #${pedidoId} foi entregue com sucesso`,
    'lalamove'
  );

  // Se tiver foto, enviar separado
  if (fotoUrl) {
    await sendNotification({
      userId: clienteId,
      title: '📸 Comprovante de Entrega',
      message: 'Foto da entrega disponível',
      type: 'info',
      category: 'system',
      sourceSystem: 'lalamove',
      channels: ['in_app', 'whatsapp'],
      priority: 0,
      actionUrl: fotoUrl,
      actionLabel: 'Ver Foto',
    });
  }
}
```

---

## 📋 8. MATCH ATS (Recrutamento)

### Novo Candidato

```typescript
// src/services/match/candidatos.ts
import { NotificationHelpers } from '@/lib/notifications';

export async function notificarNovoCandidato(
  recrutadorId: string,
  candidatoNome: string,
  vagaId: string,
  vagaTitulo: string
) {
  await sendNotification({
    userId: recrutadorId,
    title: '👤 Novo Candidato',
    message: `${candidatoNome} se candidatou para ${vagaTitulo}`,
    type: 'info',
    category: 'system',
    sourceSystem: 'match',
    channels: ['in_app', 'email'],
    priority: 1,
    actionUrl: `/match/vagas/${vagaId}/candidatos`,
    actionLabel: 'Avaliar Candidato',
  });
}
```

### Entrevista Agendada

```typescript
export async function notificarEntrevistaAgendada(
  candidatoId: string,
  recrutadorId: string,
  dataHora: Date,
  vagaTitulo: string
) {
  // Notificar candidato
  await sendNotification({
    userId: candidatoId,
    title: '📅 Entrevista Agendada',
    message: `Entrevista para ${vagaTitulo} em ${dataHora.toLocaleString('pt-BR')}`,
    type: 'info',
    category: 'reminder',
    sourceSystem: 'match',
    channels: ['in_app', 'email', 'sms'],
    priority: 2,
    actionUrl: `/match/entrevistas`,
    actionLabel: 'Ver Detalhes',
  });

  // Notificar recrutador
  await NotificationHelpers.reminder(
    recrutadorId,
    `Entrevista: ${candidatoNome}`,
    `Entrevista com ${candidatoNome} em ${dataHora.toLocaleString('pt-BR')}`,
    `/match/entrevistas`,
    'match'
  );
}
```

---

## 🎯 9. HELLO CONTACT CENTER

### Nova Ligação Recebida

```typescript
// src/services/hello/chamadas.ts
import { NotificationHelpers } from '@/lib/notifications';

export async function notificarNovaLigacao(
  atendenteId: string,
  clienteNome: string,
  clienteTelefone: string,
  protocolo: string
) {
  await sendNotification({
    userId: atendenteId,
    title: `📞 ${clienteNome}`,
    message: `Ligação de ${clienteTelefone} - Protocolo: ${protocolo}`,
    type: 'urgent',
    category: 'alert',
    sourceSystem: 'hello',
    channels: ['in_app', 'push'],
    priority: 3,
    actionUrl: `/hello/chamadas/${protocolo}`,
    actionLabel: 'Atender',
  });
}
```

### Ticket Escalado

```typescript
export async function notificarTicketEscalado(
  supervisorId: string,
  ticketId: string,
  motivo: string,
  atendenteNome: string
) {
  await NotificationHelpers.alert(
    supervisorId,
    `⬆️ Ticket Escalado`,
    `Ticket #${ticketId} escalado por ${atendenteNome}. Motivo: ${motivo}`,
    'hello',
    `/hello/tickets/${ticketId}`
  );
}
```

---

## 📊 NOTIFICAÇÕES EM LOTE

### Enviar para Múltiplos Usuários

```typescript
// Notificar todos os gestores de um departamento
export async function notificarDepartamento(
  departamentoId: string,
  titulo: string,
  mensagem: string
) {
  const gestores = await buscarGestoresDepartamento(departamentoId);
  
  await NotificationHelpers.bulk(
    gestores.map(g => g.id),
    titulo,
    mensagem,
    'system',
    {
      type: 'info',
      category: 'system',
      channels: ['in_app', 'email'],
      priority: 1,
    }
  );
}
```

---

## 🔄 INTEGRAÇÃO COM WEBHOOKS

### Enviar para Slack

```typescript
// Configurar webhook para Slack
import { useWebhooks } from '@/hooks/useWebhooks';

const { createWebhook } = useWebhooks();

await createWebhook({
  name: 'Slack - Vendas',
  url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL',
  events: ['notification.created'],
  source_systems: ['salespro'],
  is_active: true,
});
```

### Enviar para Zapier

```typescript
// Automatizar com Zapier
await createWebhook({
  name: 'Zapier - Finance',
  url: 'https://hooks.zapier.com/hooks/catch/xxx/yyy/',
  events: ['notification.created'],
  source_systems: ['finance'],
  categories: ['approval'],
  is_active: true,
});
```

---

## 📅 AGENDAMENTOS

### Lembrete Diário de Tarefas

```typescript
// Agendar para 8h todos os dias
export async function agendarLembreteDiarioTarefas(userId: string) {
  const amanha8h = NotificationUtils.scheduleFor(1, 8, 0);

  await NotificationHelpers.scheduled(
    userId,
    '📋 Tarefas do Dia',
    'Você tem 5 tarefas pendentes para hoje',
    amanha8h,
    'system'
  );
}
```

---

## 💡 DICAS AVANÇADAS

### Notificação Condicional

```typescript
// Enviar apenas se usuário não leu notificação anterior
export async function enviarNotificacaoCondicional(
  userId: string,
  titulo: string,
  mensagem: string
) {
  // Verificar última notificação
  const { data: lastNotif } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .eq('source_system', 'system')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  // Enviar apenas se última foi lida OU faz mais de 24h
  if (
    !lastNotif ||
    lastNotif.is_read ||
    new Date(lastNotif.created_at) < new Date(Date.now() - 24 * 60 * 60 * 1000)
  ) {
    await NotificationHelpers.success(userId, titulo, mensagem);
  }
}
```

---

**🎉 Pronto!** Exemplos práticos para todos os 16 sistemas.

Adapte estes exemplos às necessidades específicas do seu negócio!
