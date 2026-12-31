import { useEffect, useState } from 'react';

/**
 * Segundos desde um instante de inicio, atualizados a cada segundo.
 *
 * Achado 50: a duracao da chamada vivia dentro do estado global do provedor de
 * chamadas, que reescrevia a lista de chamadas a cada tique e fazia todo o app
 * (barra de chamada, discador, softphone, SIP, preditivo) redesenhar 1x por
 * segundo so para trocar o mostrador. Aqui o relogio mora no componente que
 * mostra o numero.
 *
 * Devolve 0 quando nao ha inicio (nenhuma chamada em curso).
 */
export function useDuracaoDaChamada(inicioEm: Date | string | number | null | undefined): number {
  const inicioMs = inicioEm ? new Date(inicioEm).getTime() : null;
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    if (inicioMs === null) return;
    setAgora(Date.now());
    const timer = window.setInterval(() => setAgora(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [inicioMs]);

  if (inicioMs === null) return 0;
  return Math.max(0, Math.floor((agora - inicioMs) / 1000));
}
