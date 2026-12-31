export type Tipo = 'como-foi' | 'feito';
/** 1 bom (ou "fiz"), 2 normal, 3 ruim, 4 péssimo, 5 incrível. */
export type Nota = 1 | 2 | 3 | 4 | 5;
export type Marcas = Readonly<Record<string, Nota>>;

export interface Tema {
  id: string;
  nome: string;
  tipo: Tipo;
  ordem: number;
  arquivado: boolean;
  /** Ano em que o tema foi criado. */
  desde: number;
}

const NOMES: Record<Nota, { um: string; varios: string }> = {
  1: { um: 'bom', varios: 'bons' },
  2: { um: 'normal', varios: 'normais' },
  3: { um: 'ruim', varios: 'ruins' },
  4: { um: 'péssimo', varios: 'péssimos' },
  5: { um: 'incrível', varios: 'incríveis' },
};

/** Da melhor para a pior. */
const ORDEM: readonly Nota[] = [5, 1, 2, 3, 4];

export const notasDo = (tipo: Tipo): readonly Nota[] => (tipo === 'feito' ? [1] : ORDEM);

export function rotulo(tipo: Tipo, nota: Nota): string {
  if (tipo === 'feito') return 'Fiz';
  const { um } = NOMES[nota];
  return um[0]!.toUpperCase() + um.slice(1);
}

export function rotuloDaConta(tipo: Tipo, nota: Nota, n: number): string {
  if (tipo === 'feito') return n === 1 ? 'dia feito' : 'dias feitos';
  return n === 1 ? NOMES[nota].um : NOMES[nota].varios;
}
