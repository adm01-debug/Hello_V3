import { startOfWeek } from 'date-fns';

/**
 * Inicio da semana da gamificacao: segunda-feira, 00h. E a mesma semana que o banco usa
 * em `agent_weekly_stats.week_start` (`date_trunc('week', ...)`).
 */
export function inicioDaSemana(agora: Date = new Date()): Date {
  return startOfWeek(agora, { weekStartsOn: 1 });
}
