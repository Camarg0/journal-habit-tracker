/** Desenha a paisagem do topo em SVG: colinas, pinheiros, lhamas e a casa com fumaça. */

type Ponto = readonly [number, number];
type Curva = readonly [Ponto, Ponto, Ponto];
type Colina = { inicio: Ponto; curvas: readonly Curva[] };
type Camada = 'fundo' | 'meio' | 'frente';
type Pose = 'pasta' | 'deitada' | 'pe';

/** Cada item fica em uma camada, na posição x, e `desce` pixels abaixo da linha da colina. */
type Item = { camada: Camada; x: number; desce: number } & (
  | { que: 'pinheiro'; escala: number; n: number }
  | { que: 'lhama'; escala: number; pose: Pose; cor: 'a' | 'b' | 'c'; lado: 1 | -1; manta?: string; n: number }
  | { que: 'casa'; escala: number }
  | { que: 'capim' }
);

const f = (n: number) => n.toFixed(1);

function alturaEm({ inicio, curvas }: Colina, x: number): number {
  let p = inicio;
  let melhor = inicio;
  for (const [a, b, c] of curvas) {
    for (let i = 0; i <= 60; i++) {
      const t = i / 60;
      const u = 1 - t;
      const em = (k: 0 | 1) => u ** 3 * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * c[k];
      if (Math.abs(em(0) - x) < Math.abs(melhor[0] - x)) melhor = [em(0), em(1)];
    }
    p = c;
  }
  return melhor[1];
}

const contorno = ({ inicio, curvas }: Colina) =>
  `M${inicio.join(' ')}${curvas.map((c) => `C${c.flat().join(' ')}`).join('')}V230H${inicio[0]}Z`;

// Quatro andares, de baixo para cima. Cada um balança um pouco mais que o de baixo.
const ANDARES: readonly [number, number, number][] = [[-4, 23, 24], [-20, 19, 22], [-35, 14.5, 20], [-49, 10, 18]];

function andar(b: number, w: number, h: number) {
  const sombra = `M0 ${b - h}C${f(w * 0.18)} ${f(b - h * 0.55)} ${f(w * 0.55)} ${f(b - h * 0.25)} ${w} ${b}Q${f(w * 0.78)} ${b + 1.5} ${f(w * 0.62)} ${b - 1.5}Q${f(w * 0.45)} ${b + 4} ${f(w * 0.22)} ${b}Q0 ${b + 5} ${f(-w * 0.24)} ${b}Q${f(-w * 0.45)} ${b + 4} ${f(-w * 0.62)} ${b - 1.5}Q${f(-w * 0.78)} ${b + 1.5} ${-w} ${b}C${f(-w * 0.55)} ${f(b - h * 0.25)} ${f(-w * 0.18)} ${f(b - h * 0.55)} 0 ${b - h}Z`;
  const luz = `M0 ${b - h}C${f(-w * 0.18)} ${f(b - h * 0.55)} ${f(-w * 0.55)} ${f(b - h * 0.25)} ${-w} ${b}Q${f(-w * 0.78)} ${b + 1.5} ${f(-w * 0.62)} ${b - 1.5}Q${f(-w * 0.4)} ${f(b - h * 0.3)} 0 ${b - h}Z`;
  const galhos = `M${f(w * 0.12)} ${f(b - h * 0.45)}l${f(w * 0.2)} ${f(h * 0.2)}M${f(-w * 0.05)} ${f(b - h * 0.28)}l${f(w * 0.16)} ${f(h * 0.17)}`;
  return `<path d="${sombra}" fill="var(--t1)"/><path d="${luz}" fill="var(--t2)"/><path d="${galhos}" stroke="var(--t2)" stroke-width="1.1" stroke-linecap="round" fill="none"/>`;
}

function pinheiro(x: number, y: number, escala: number, n: number) {
  const copa = ANDARES.reduceRight((dentro, a) => `<g class="sway">${andar(...a)}${dentro}</g>`, '');
  return `<g transform="translate(${x} ${f(y)}) scale(${escala})"><path d="M-3 -8h6l1.5 10h-9z" fill="#5F3B28"/><g class="sway w${n % 3}" style="animation-delay:-${f(n * 1.3)}s">${copa}</g></g>`;
}

const CORPO = 'M3 -22C2 -30 8 -33 13 -31C17 -34 24 -34 28 -31C34 -32 38 -27 36 -21C36 -14 31 -12 27 -13C23 -10 17 -10 13 -12C7 -10 2 -15 3 -22Z';
const BARRIGA = 'M4 -18C8 -13 12 -16 16 -14C22 -13 28 -17 36 -20C36 -14 31 -12 27 -13C23 -10 17 -10 13 -12C8 -10 4 -13 4 -18Z';

function lhama(x: number, y: number, item: Extract<Item, { que: 'lhama' }>) {
  const { escala, pose, lado, manta, n } = item;
  const la = `var(--l${item.cor})`;
  const sombra = `var(--s${item.cor})`;
  const perna = (px: number, cor: string) =>
    `<path d="M${px} -15h4.6l-.6 14.2h-3.4z" fill="${cor}"/><path d="M${px + 0.5} -1.6h3.6v1.8h-3.6z" fill="#3B2A20"/>`;
  const rabo = `<path d="M5 -28C0 -30 -3 -26 -1 -20C1 -18 4 -20 6 -23Z" fill="${sombra}"/>`;
  const cabeca = `<path d="M-3.4 -5.5C-5.5 -10 -4.6 -13 -2.8 -14.5C-1.2 -12 -.8 -9 -.8 -6Z" fill="${sombra}"/><path d="M.4 -6C-.8 -10.5 .4 -13.5 2.4 -14.6C3.6 -12 3.4 -9 2.8 -5.6Z" fill="${la}"/><path d="M-5 -2C-5 -7 -1 -8.5 3 -7C6 -6.2 10 -5 10.4 -2.4C10.6 .4 7 1.4 3 1.2C-2 1.6 -5 1 -5 -2Z" fill="${la}"/><path d="M7 -4.8C10 -4.6 11.4 -2.6 10 -.6C8.6 .8 6.6 .6 6.2 -1.4Z" fill="${sombra}"/><circle cx="3" cy="-3.6" r="1" fill="#2B1C14"/>`;
  const pano = manta
    ? `<path d="M12 -32.4C17 -34.6 22 -34.4 26 -32.2L26.6 -19C21.5 -17 16.5 -17 12.4 -18.6Z" fill="${manta}"/><path d="M12.2 -28.5L26.2 -28.3M12.3 -23L26.4 -22.7" stroke="#FFE7BD" stroke-width="1.5"/>`
    : '';
  const pescoco =
    pose === 'pasta'
      ? `<g class="graze" style="animation-delay:-${f(n * 1.7)}s"><path d="M28 -30C37 -31 43 -20 45 -7L38.5 -4.5C36 -13 32 -17 27 -18Z" fill="${la}"/><g transform="translate(43 -5) rotate(48)">${cabeca}</g></g><path d="M50 1.5l-1.5 -5M53 1.5l1 -6M56 1.5l2 -4" stroke="var(--t2)" stroke-width="1.3" stroke-linecap="round"/>`
      : `<g class="look" style="animation-delay:-${f(n * 2.1)}s"><path d="M26 -27C31 -31 31 -40 31.5 -49L40 -48C40 -38 40 -26 34 -17Z" fill="${la}"/><path d="M36.5 -40C36.5 -32 35 -25 31 -20L34 -17C40 -26 40 -38 40 -47Z" fill="${sombra}"/><g transform="translate(36.5 -50)">${cabeca}</g></g>`;
  const tronco = `<path d="${CORPO}" fill="${la}"/><path d="${BARRIGA}" fill="${sombra}"/>${pano}`;
  const inteira =
    pose === 'deitada'
      ? `<g transform="translate(0 10)">${rabo}${pescoco}${tronco}</g><path d="M6 -3C10 -5 17 -4 19 -1.5C16 .8 9 .8 6 -.4ZM25 -3.5C31 -5.5 40 -4 41.5 -1.5C38 .8 29 .8 25 -.4Z" fill="${la}"/>`
      : `${perna(9, sombra)}${perna(27, sombra)}${rabo}${pescoco}${perna(5.5, la)}${perna(30.5, la)}${tronco}`;
  return `<g transform="translate(${x} ${f(y)}) scale(${escala * lado} ${escala}) translate(-20 0)">${inteira}</g>`;
}

function casa(x: number, y: number, escala: number) {
  const fumaca = Array.from(
    { length: 6 },
    (_, i) =>
      `<g class="puff" style="animation-delay:-${(i * 1.25).toFixed(2)}s"><circle r="5"/><circle cx="5.5" cy="1.2" r="3.8"/><circle cx="-5" cy="1.5" r="3.4"/><circle cx="1.5" cy="-3.5" r="4.2"/></g>`,
  ).join('');
  return `<g transform="translate(${x} ${f(y)}) scale(${escala})"><g transform="translate(25 -84)" fill="var(--smoke)">${fumaca}</g><g transform="translate(-1232 -140)"><path d="M1250 60h14v26h-14z" fill="#5A3826"/><path d="M1248 57h18v5h-18z" fill="#6E4630"/><path d="M1190 94h84v46h-84z" fill="#7A4E35"/><path d="M1190 106h56M1190 118h56M1190 130h56" stroke="#6B4330" stroke-width="1.5"/><path d="M1246 94h28v46h-28z" fill="#5F3B28"/><path d="M1178 97l54-38 54 38z" fill="#432B1D"/><path d="M1178 97l54-38 5 3.5-50 34.5z" fill="#5C3D2A"/><path d="M1202 106h20v18h-20z" fill="var(--janela)"/><path d="M1212 106v18M1202 115h20" stroke="#432B1D" stroke-width="2"/><path d="M1236 110h16v30h-16z" fill="#432B1D"/><circle cx="1248" cy="126" r="1.3" fill="#FFE7BD"/></g></g>`;
}

const capim = (x: number, y: number) =>
  `<path d="M${x} ${y.toFixed(0)}l-2 -6M${x + 3} ${y.toFixed(0)}l0 -8M${x + 6} ${y.toFixed(0)}l2 -6" stroke="var(--t2)" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round" fill="none"/>`;

function desenhar(item: Item, y: number) {
  switch (item.que) {
    case 'pinheiro': return pinheiro(item.x, y, item.escala, item.n);
    case 'lhama': return lhama(item.x, y, item);
    case 'casa': return casa(item.x, y, item.escala);
    case 'capim': return capim(item.x, y);
  }
}

function paisagem(colinas: Record<Camada, Colina>, itens: Item[]) {
  const camada = (qual: Camada, cor: string) => {
    const dentro = itens
      .filter((i) => i.camada === qual)
      .map((i) => ({ i, y: alturaEm(colinas[qual], i.x) + i.desce }))
      .sort((a, b) => a.y - b.y) // quem está mais abaixo fica na frente
      .map(({ i, y }) => desenhar(i, y))
      .join('');
    return `<path d="${contorno(colinas[qual])}" fill="var(${cor})"/>${dentro}`;
  };
  return camada('fundo', '--h1') + camada('meio', '--h2') + camada('frente', '--ground');
}

const colina = (inicio: Ponto, ...curvas: Curva[]): Colina => ({ inicio, curvas });
const pin = (camada: Camada, x: number, desce: number, escala: number, n: number): Item =>
  ({ que: 'pinheiro', camada, x, desce, escala, n });
const lha = (camada: Camada, x: number, desce: number, escala: number, pose: Pose, cor: 'a' | 'b' | 'c', lado: 1 | -1, n: number, manta?: string): Item =>
  ({ que: 'lhama', camada, x, desce, escala, pose, cor, lado, n, manta });
const cap = (camada: Camada, x: number, desce: number): Item => ({ que: 'capim', camada, x, desce });

const VERMELHA = '#A93F35';
const OCRE = '#C98A3C';
const AZUL = '#4F7CA3';

export const PAISAGEM_LARGA = paisagem(
  {
    fundo: colina([0, 112], [[180, 60], [330, 70], [520, 104]], [[710, 138], [860, 40], [1060, 74]], [[1260, 108], [1320, 84], [1440, 60]]),
    meio: colina([0, 150], [[200, 106], [420, 112], [640, 138]], [[860, 164], [1020, 96], [1200, 104]], [[1320, 110], [1380, 126], [1440, 116]]),
    frente: colina([0, 186], [[240, 150], [460, 166], [700, 176]], [[940, 186], [1120, 140], [1440, 154]]),
  },
  [
    pin('fundo', 610, 6, 0.55, 0), pin('fundo', 640, 8, 0.7, 1), pin('fundo', 985, 5, 0.6, 2),
    lha('fundo', 760, 10, 0.5, 'pe', 'c', 1, 1), lha('fundo', 905, 9, 0.5, 'pasta', 'b', -1, 2),
    pin('meio', 46, 8, 0.95, 3), pin('meio', 84, 12, 0.7, 4), pin('meio', 1118, 8, 0.8, 0), pin('meio', 1152, 14, 1.05, 1),
    { que: 'casa', camada: 'meio', x: 1236, desce: 24, escala: 1 },
    pin('meio', 1316, 20, 1.2, 2), pin('meio', 1362, 22, 0.85, 4),
    lha('meio', 262, 15, 0.72, 'pasta', 'a', 1, 0), lha('meio', 345, 14, 0.72, 'deitada', 'b', -1, 3),
    lha('meio', 520, 16, 0.74, 'pe', 'a', -1, 4, VERMELHA), lha('meio', 880, 14, 0.72, 'deitada', 'a', 1, 5),
    lha('meio', 168, 28, 0.86, 'pe', 'c', 1, 2, OCRE), lha('frente', 455, 14, 0.92, 'pasta', 'a', -1, 5, AZUL),
    cap('frente', 300, 14), cap('frente', 620, 12), cap('meio', 700, 18), cap('meio', 1010, 16), cap('frente', 60, 20),
  ],
);

export const PAISAGEM_CELULAR = paisagem(
  {
    fundo: colina([0, 72], [[60, 40], [120, 52], [190, 74]], [[260, 96], [320, 66], [390, 60]]),
    meio: colina([0, 112], [[70, 86], [130, 92], [200, 106]], [[270, 120], [330, 104], [390, 98]]),
    frente: colina([0, 160], [[80, 138], [150, 146], [210, 154]], [[270, 162], [330, 146], [390, 142]]),
  },
  [
    pin('fundo', 18, 8, 0.55, 0), lha('fundo', 232, 8, 0.36, 'pe', 'c', 1, 1), lha('fundo', 290, 9, 0.36, 'pasta', 'b', -1, 2),
    pin('fundo', 340, 8, 0.6, 1), pin('fundo', 366, 10, 0.75, 2), pin('meio', 24, 14, 0.8, 3),
    { que: 'casa', camada: 'meio', x: 98, desce: 20, escala: 0.72 },
    pin('meio', 158, 18, 0.75, 4), lha('meio', 212, 24, 0.5, 'deitada', 'a', 1, 3),
    lha('meio', 268, 20, 0.52, 'pe', 'a', -1, 4, VERMELHA), lha('meio', 345, 26, 0.52, 'pasta', 'c', -1, 0),
    lha('frente', 56, 20, 0.64, 'pasta', 'a', 1, 5, AZUL), lha('frente', 170, 20, 0.62, 'deitada', 'b', 1, 1),
    lha('frente', 310, 20, 0.66, 'pe', 'a', -1, 2, OCRE), cap('frente', 240, 20), cap('frente', 110, 24),
  ],
);
