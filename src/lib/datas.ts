/** O primeiro diário. Antes dele começar, o site já abre no dia 1º de janeiro deste ano. */
export const ANO_INICIAL = 2027;

export const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
] as const;
export const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const;

/** Até esta hora, o site ainda considera o dia que acabou de terminar. */
const VIRADA_DO_DIA = 4;

export type Periodo = 'manha' | 'tarde' | 'noite';

export interface Dia {
  /** Como o dia é gravado no banco: "07-14". */
  chave: string;
  mes: number;
  dia: number;
  semana: number;
}

export interface Hoje {
  ano: number;
  /** Posição do dia no ano, a partir de 0. */
  indice: number;
  /** Falso enquanto o primeiro diário ainda não começou. */
  real: boolean;
}

const formato = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});

function emBrasilia(agora: Date) {
  const p = Object.fromEntries(formato.formatToParts(agora).map((x) => [x.type, Number(x.value)]));
  return { ano: p.year!, mes: p.month! - 1, dia: p.day!, hora: p.hour! };
}

export function periodoDe(agora: Date): Periodo {
  const { hora } = emBrasilia(agora);
  if (hora >= 5 && hora < 12) return 'manha';
  return hora >= 12 && hora < 18 ? 'tarde' : 'noite';
}

const DIA_MS = 86_400_000;

export function hojeDe(agora: Date): Hoje {
  const b = emBrasilia(agora);
  const dia = new Date(Date.UTC(b.ano, b.mes, b.dia) - (b.hora < VIRADA_DO_DIA ? DIA_MS : 0));
  const ano = dia.getUTCFullYear();
  if (ano < ANO_INICIAL) return { ano: ANO_INICIAL, indice: 0, real: false };
  return { ano, indice: Math.round((dia.getTime() - Date.UTC(ano, 0, 1)) / DIA_MS), real: true };
}

const doisDigitos = (n: number) => String(n).padStart(2, '0');

export function diasDoAno(ano: number): Dia[] {
  const dias: Dia[] = [];
  for (let t = Date.UTC(ano, 0, 1); t < Date.UTC(ano + 1, 0, 1); t += DIA_MS) {
    const d = new Date(t);
    dias.push({
      chave: `${doisDigitos(d.getUTCMonth() + 1)}-${doisDigitos(d.getUTCDate())}`,
      mes: d.getUTCMonth(),
      dia: d.getUTCDate(),
      semana: d.getUTCDay(),
    });
  }
  return dias;
}

export const porExtenso = (d: Dia) => `${d.dia === 1 ? '1º' : d.dia} de ${MESES[d.mes]}`;
