import { describe, expect, it } from 'vitest';
import { lerConfiguracao } from './configuracao';
import { diasDoAno, hojeDe, periodoDe } from './datas';
import { FRASES, fraseDoDia } from './frases';

/** Um horário de Brasília (UTC-3). */
const brasilia = (texto: string) => new Date(`${texto}:00-03:00`);

describe('hoje', () => {
  it('até as 4h, ainda é o dia que acabou de terminar', () => {
    expect(hojeDe(brasilia('2027-07-15T03:59'))).toEqual({ ano: 2027, indice: 194, real: true });
    expect(diasDoAno(2027)[194]?.chave).toBe('07-14');
    expect(hojeDe(brasilia('2027-07-15T04:00')).indice).toBe(195);
  });
  it('antes de 2027, abre em 1º de janeiro de 2027', () => {
    expect(hojeDe(brasilia('2026-12-31T20:00'))).toEqual({ ano: 2027, indice: 0, real: false });
    expect(hojeDe(brasilia('2027-01-01T01:00'))).toEqual({ ano: 2027, indice: 0, real: false });
    expect(hojeDe(brasilia('2027-01-01T04:00'))).toEqual({ ano: 2027, indice: 0, real: true });
  });
  it('vira o ano às 4h de 1º de janeiro', () => {
    expect(hojeDe(brasilia('2028-01-01T02:00'))).toEqual({ ano: 2027, indice: 364, real: true });
    expect(hojeDe(brasilia('2028-01-01T04:00'))).toEqual({ ano: 2028, indice: 0, real: true });
  });
});

it('o ano tem 365 dias, ou 366 nos bissextos', () => {
  expect(diasDoAno(2027)).toHaveLength(365);
  expect(diasDoAno(2028)).toHaveLength(366);
  expect(diasDoAno(2028)[59]?.chave).toBe('02-29');
});

it('a saudação segue o horário de Brasília', () => {
  const horas = { '04:59': 'noite', '05:00': 'manha', '11:59': 'manha', '12:00': 'tarde', '17:59': 'tarde', '18:00': 'noite' };
  for (const [hora, periodo] of Object.entries(horas)) expect(periodoDe(brasilia(`2027-03-10T${hora}`))).toBe(periodo);
});

it('nenhuma frase volta antes de todas aparecerem', () => {
  const vistas = FRASES.map((_, i) => fraseDoDia(2027, i).texto);
  expect(new Set(vistas).size).toBe(FRASES.length);
});

describe('configuração do Firebase', () => {
  const colado = `const firebaseConfig = {
    apiKey: "chave", authDomain: "x.firebaseapp.com", projectId: "x",
    storageBucket: "x.firebasestorage.app", messagingSenderId: "1", appId: "1:1:web:a", measurementId: "G-1"
  };`;
  it('aceita o bloco copiado do console e JSON', () => {
    const esperado = { apiKey: 'chave', authDomain: 'x.firebaseapp.com', projectId: 'x', storageBucket: 'x.firebasestorage.app', messagingSenderId: '1', appId: '1:1:web:a' };
    expect(lerConfiguracao(colado)).toEqual(esperado);
    expect(lerConfiguracao(JSON.stringify(esperado))).toEqual(esperado);
  });
  it('devolve null se faltar algo', () => {
    expect(lerConfiguracao(undefined)).toBeNull();
    expect(lerConfiguracao('apiKey: "chave"')).toBeNull();
  });
});
