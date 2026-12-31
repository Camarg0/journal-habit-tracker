import { OBRAS } from './obras';

export interface Frase {
  texto: string;
  fonte: string;
}

export const FRASES: readonly Frase[] = Object.entries(OBRAS).flatMap(([obra, frases]) =>
  frases.map(([lugar, texto]) => ({ texto, fonte: `${obra}, ${lugar}` })),
);

/** Embaralha sempre do mesmo jeito para o mesmo ano. */
function ordemDoAno(ano: number, quantas: number): number[] {
  const ordem = Array.from({ length: quantas }, (_, i) => i);
  let s = ano;
  for (let i = quantas - 1; i > 0; i--) {
    s = (s * 48271) % 2147483647;
    const j = s % (i + 1);
    [ordem[i], ordem[j]] = [ordem[j]!, ordem[i]!];
  }
  return ordem;
}

/** Uma frase por dia. Há mais de 366, então nenhuma se repete no mesmo ano. */
export function fraseDoDia(ano: number, indice: number): Frase {
  const ordem = ordemDoAno(ano, FRASES.length);
  return FRASES[ordem[indice % ordem.length]!]!;
}
