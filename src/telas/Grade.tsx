import type { CSSProperties, KeyboardEvent } from 'react';
import { MESES, porExtenso, type Dia } from '../lib/datas';
import { rotulo, type Marcas, type Tipo } from '../lib/notas';

interface Props {
  ano: number;
  dias: Dia[];
  tipo: Tipo;
  marcas: Marcas;
  /** Índice do dia escolhido. */
  escolhido: number;
  /** Último dia que já pode ser marcado. */
  limite: number;
  /** Sobe a cada toque em "Hoje", para o quadradinho pulsar. */
  pulso: number;
  onda: boolean;
  aoEscolher: (indice: number) => void;
}

const SETAS: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 30, ArrowUp: -30 };
const lugar = (v: Record<'--m' | '--d', number> | Record<'--m', number> | Record<'--d', number>) => v as CSSProperties;

export function Grade(p: Props) {
  const hoje = p.dias[p.escolhido]!;

  function andar(e: KeyboardEvent<HTMLDivElement>) {
    const passo = SETAS[e.key];
    if (!passo) return;
    e.preventDefault();
    const novo = Math.max(0, Math.min(p.limite, p.escolhido + passo));
    p.aoEscolher(novo);
    e.currentTarget.querySelector<HTMLElement>(`[data-dia="${novo}"]`)?.focus();
  }

  return (
    <div className={p.onda ? 'grid wave' : 'grid'} role="group" aria-label={`Dias de ${p.ano}`} onKeyDown={andar}>
      {MESES.map((m, i) => (
        <span key={m} className={i === hoje.mes ? 'ml now' : 'ml'} style={lugar({ '--m': i + 2 })}>
          {m.slice(0, 3)}
        </span>
      ))}
      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
        <span
          key={d}
          className={`dl${d === 1 || d % 5 === 0 ? ' mul' : ''}${d === hoje.dia ? ' now' : ''}`}
          style={lugar({ '--d': d + 1 })}
        >
          {d}
        </span>
      ))}
      {p.dias.map((d, i) => {
        const nota = p.marcas[d.chave];
        const futuro = i > p.limite;
        const sel = i === p.escolhido;
        const pulsa = sel && p.pulso ? (p.pulso % 2 ? ' pa' : ' pb') : '';
        const texto = `${porExtenso(d)}: ${futuro ? 'ainda não chegou' : nota ? rotulo(p.tipo, nota) : 'sem marcação'}`;
        return (
          <button
            key={d.chave}
            data-dia={i}
            className={`c r${(i * 7) % 3}${nota ? ` v${nota}` : ''}${sel ? ' sel' : ''}${pulsa}`}
            style={lugar({ '--m': d.mes + 2, '--d': d.dia + 1 })}
            disabled={futuro}
            tabIndex={sel ? 0 : -1}
            aria-label={texto}
            aria-pressed={sel}
            title={texto}
            onClick={() => p.aoEscolher(i)}
          />
        );
      })}
    </div>
  );
}
