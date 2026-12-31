export interface Frase {
  texto: string;
  fonte: string;
}

/** Traduções próprias. Cada uma foi conferida com a passagem indicada. */
export const FRASES: readonly Frase[] = [
  { texto: 'Sofremos mais na imaginação do que na realidade.', fonte: 'Sêneca, Cartas a Lucílio, 13' },
  { texto: 'A alma se tinge da cor dos seus pensamentos.', fonte: 'Marco Aurélio, Meditações, V, 16' },
  { texto: 'Não são as coisas que perturbam as pessoas, mas o que elas pensam sobre as coisas.', fonte: 'Epicteto, Manual, 5' },
  { texto: 'Tudo nos é alheio, Lucílio. Só o tempo é nosso.', fonte: 'Sêneca, Cartas a Lucílio, 1' },
  { texto: 'Não deixe o futuro perturbar você. Se for preciso, você chegará a ele com a mesma razão que hoje usa no presente.', fonte: 'Marco Aurélio, Meditações, VII, 8' },
];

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

/** Uma frase por dia. Nenhuma volta antes de todas terem aparecido. */
export function fraseDoDia(ano: number, indice: number): Frase {
  const ordem = ordemDoAno(ano, FRASES.length);
  return FRASES[ordem[indice % ordem.length]!]!;
}
