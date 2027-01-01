import { useCallback, useEffect, useRef, useState } from 'react';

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

/**
 * Um texto que se salva sozinho: depois de uma pausa na digitação, ao sair do campo
 * e quando o site vai para o fundo ou é fechado.
 */
export function useTextoSalvo(inicial: string, salvar: (texto: string) => void) {
  const [texto, setTexto] = useState(inicial);
  const pendente = useRef<string | null>(null);
  const relogio = useRef(0);
  const ultimoSalvar = useRef(salvar);
  ultimoSalvar.current = salvar;

  const esquecer = useCallback(() => {
    clearTimeout(relogio.current);
    pendente.current = null;
  }, []);
  const salvarJa = useCallback(() => {
    const t = pendente.current;
    esquecer();
    if (t !== null) ultimoSalvar.current(t);
  }, [esquecer]);
  const digitar = useCallback(
    (novo: string) => {
      setTexto(novo);
      pendente.current = novo;
      clearTimeout(relogio.current);
      relogio.current = window.setTimeout(salvarJa, 250);
    },
    [salvarJa],
  );

  useEffect(() => {
    const aoEsconder = () => document.hidden && salvarJa();
    document.addEventListener('visibilitychange', aoEsconder);
    window.addEventListener('pagehide', salvarJa);
    return () => {
      document.removeEventListener('visibilitychange', aoEsconder);
      window.removeEventListener('pagehide', salvarJa);
      salvarJa();
    };
  }, [salvarJa]);

  // Recebe o que foi escrito em outro aparelho, sem atropelar o que está sendo digitado aqui.
  useEffect(() => {
    if (pendente.current === null) setTexto(inicial);
  }, [inicial]);

  return { texto, digitar, salvarJa, esquecer, setTexto };
}
