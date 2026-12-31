import { memo } from 'react';
import type { Periodo } from '../lib/datas';
import { PAISAGEM_CELULAR, PAISAGEM_LARGA } from './desenho';

const CEUS = {
  manha: 'linear-gradient(#F3CF98, #FFEBC8 75%)',
  tarde: 'linear-gradient(#B9CDBB, #F8E8C6 80%)',
  noite: 'linear-gradient(#22345A, #56687E 85%)',
  escuro: 'linear-gradient(#0A142B, #2A3C63 90%)',
};

const NUVENS = [
  { largura: 300, left: '48%', top: 8 },
  { largura: 230, left: '66%', top: 52 },
  { largura: 190, left: '34%', top: 40 },
];

/** Três folhas de chuva: [largura, altura, espessura, opacidade, gotas [x, y, comprimento]]. */
const CHUVA: [number, number, number, number, [number, number, number][]][] = [
  [310, 280, 1, 0.42, [[22, 180, 15], [41, 19, 19], [80, 97, 17], [110, 233, 18], [166, 187, 12], [193, 110, 17], [232, 169, 16], [242, 250, 18], [284, 158, 16]]],
  [430, 340, 1.4, 0.6, [[33, 73, 19], [61, 308, 15], [157, 252, 11], [203, 169, 13], [240, 50, 19], [322, 56, 11], [347, 50, 17], [380, 315, 18]]],
  [250, 220, 0.9, 0.28, [[15, 72, 15], [49, 71, 19], [86, 50, 14], [157, 97, 12], [181, 150, 17], [223, 24, 15]]],
];

/** Pingos no chão: [esquerda em %, altura em px, atraso em s]. */
const PINGOS = [[6, 58, 0.3], [17, 84, 1.9], [29, 66, 1.1], [41, 90, 2.6], [52, 62, 0.7], [63, 82, 2.2], [74, 60, 1.5], [83, 72, 2.9], [93, 64, 0.1]] as const;

const Paisagem = memo(() => (
  <>
    <svg className="land wide" viewBox="0 0 1440 230" preserveAspectRatio="xMaxYMax slice" dangerouslySetInnerHTML={{ __html: PAISAGEM_LARGA }} />
    <svg className="land phone" viewBox="0 0 390 230" preserveAspectRatio="xMaxYMax slice" dangerouslySetInnerHTML={{ __html: PAISAGEM_CELULAR }} />
    <div className="chuva">
      <div className="cai">
        {CHUVA.map(([w, h, traco, opacidade, gotas], i) => (
          <svg key={i} className={`folha f${i + 1}`} width="100%" height="100%">
            <defs>
              <pattern id={`gota${i}`} width={w} height={h} patternUnits="userSpaceOnUse">
                <path
                  d={gotas.map(([x, y, c]) => `M${x} ${y}v${c}`).join('')}
                  stroke="var(--gota)"
                  strokeWidth={traco}
                  strokeOpacity={opacidade}
                  strokeLinecap="round"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#gota${i})`} />
          </svg>
        ))}
      </div>
      {PINGOS.map(([left, bottom, atraso]) => (
        <span key={left} className="pingo" style={{ left: `${left}%`, bottom, animationDelay: `-${atraso}s` }} />
      ))}
    </div>
  </>
));

const Estrelas = () => (
  <svg width="100%" height="220" className="estrelas">
    <g className="tw">
      <circle cx="47%" cy="12" r="2" />
      <circle cx="66%" cy="120" r="1.6" />
      <circle cx="91%" cy="150" r="2" />
    </g>
    <g className="tw tw2">
      <circle cx="35%" cy="24" r="1.5" />
      <circle cx="57%" cy="86" r="1.8" />
      <circle cx="84%" cy="80" r="1.5" />
      <circle cx="96%" cy="96" r="1.6" />
    </g>
  </svg>
);

/** O fundo do cabeçalho. É só decoração, então fica fora do leitor de tela. */
export function Cena({ periodo, escuro }: { periodo: Periodo; escuro: boolean }) {
  const noite = escuro || periodo === 'noite';
  const ceu = escuro ? 'escuro' : periodo;
  return (
    <div className="fundo" aria-hidden="true">
      {(Object.keys(CEUS) as (keyof typeof CEUS)[]).map((c) => (
        <div key={c} className={c === ceu ? 'sky on' : 'sky'} style={{ background: CEUS[c] }} />
      ))}
      {noite && <Estrelas />}
      <div className={`orb ${noite ? 'lua' : periodo}`} />
      <div className="veu" />
      <div className="nuvens">
        {NUVENS.map(({ largura, ...lugar }) => (
          <svg key={largura} className="nuvem" viewBox="0 0 240 70" width={largura} style={lugar}>
            <path d="M20 62C2 62 0 42 18 39C16 22 40 14 54 25C64 4 104 2 116 21C132 8 160 14 164 31C182 22 206 30 206 42C232 40 238 62 218 62Z" fill="var(--nuvem)" />
            <path d="M20 62C8 62 5 54 9 47C40 58 76 47 104 52C140 58 178 46 228 52C228 58 224 62 218 62Z" fill="var(--nuvem2)" />
          </svg>
        ))}
      </div>
      <Paisagem />
    </div>
  );
}
