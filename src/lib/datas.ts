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

/** Um dia como "2027-01-05", que é como as anotações são gravadas. */
export type DataISO = string;

const paraISO = (ms: number): DataISO => new Date(ms).toISOString().slice(0, 10);

export const isoDeHoje = (h: Hoje): DataISO => paraISO(Date.UTC(h.ano, 0, 1 + h.indice));
export const somarDias = (dia: DataISO, n: number): DataISO => paraISO(Date.parse(dia) + n * DIA_MS);

/** Em que dia do diário caiu um momento, com a mesma virada às 4h. */
export const isoDoMomento = (ms: number): DataISO => {
  const { ano, mes, dia, hora } = emBrasilia(new Date(ms));
  return paraISO(Date.UTC(ano, mes, dia) - (hora < VIRADA_DO_DIA ? DIA_MS : 0));
};

/** Separa o dia da semana e a data por extenso. O ano só aparece se for outro. */
export function partesDaData(iso: DataISO, anoAtual: number) {
  const d = new Date(Date.parse(iso));
  const ano = d.getUTCFullYear();
  const dia = d.getUTCDate();
  return {
    semana: SEMANA[d.getUTCDay()]!,
    dia,
    data: `${dia === 1 ? '1º' : dia} de ${MESES[d.getUTCMonth()]}${ano === anoAtual ? '' : ` de ${ano}`}`,
  };
}
