import { useEffect, useState } from 'react';

/** A hora atual, conferida a cada meio minuto e sempre que o site volta para a frente. */
export function useAgora(): Date {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const conferir = () => setAgora(new Date());
    const relogio = setInterval(conferir, 30_000);
    document.addEventListener('visibilitychange', conferir);
    return () => {
      clearInterval(relogio);
      document.removeEventListener('visibilitychange', conferir);
    };
  }, []);
  return agora;
}

/** A chuva continua como você deixou, neste aparelho. */
export function useChuva(): [boolean, () => void] {
  const [chuva, setChuva] = useState(() => localStorage.getItem('chuva') === 'sim');
  useEffect(() => localStorage.setItem('chuva', chuva ? 'sim' : 'nao'), [chuva]);
  return [chuva, () => setChuva((c) => !c)];
}
