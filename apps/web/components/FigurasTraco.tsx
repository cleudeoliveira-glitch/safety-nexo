// Desenho de traço (contorno escuro, fundo branco, poucas cores) para as pessoas dos treinamentos.
// Rodrigo (2026-12-14) achou os bonecos de palito confusos: aqui cada parte do corpo tem contorno,
// como num manual de procedimento. A pose é dada pelas juntas, em coordenadas do próprio desenho.

import type { ReactNode } from 'react';

export const TRACO = '#1F2937';
export const PELE = '#EBC3A3'; // pele: tom chapado
export const ROUPA = '#2B4F75'; // roupa do socorrista/trabalhador: azul-marinho
export const ROUPA_2 = '#6FB8A8'; // roupa da vítima: verde-água sóbrio
export const DESTAQUE = '#DC2626'; // setas e marcas de movimento
export const PONTO = '#F97316'; // a parte que importa (mãos, ponto de pressão): cor forte, uma só

type P = [number, number];

// Figura de treinamento: desenho, peças numeradas (legenda) e, quando é procedimento, a fonte técnica.
export type Peca = { nome: string; ponto: P; marca: P };
export type Figura = { titulo: string; vb?: string; desenho: ReactNode; pecas: Peca[]; tom?: 'certo' | 'errado'; fonte?: string; cores?: boolean };

// Um membro: contorno escuro por baixo e o recheio claro por cima. Fica com cara de desenho de manual.
export function Membro({ pts, w, cor }: { pts: P[]; w: number; cor: string }) {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={TRACO} strokeWidth={w + 3} />
      <path d={d} stroke={cor} strokeWidth={w} />
    </g>
  );
}

export type Pose = {
  cabeca: P;
  pescoco: P;
  quadril: P;
  // braço e perna do lado de lá (desenhados antes do tronco) e do lado de cá (depois)
  bracoLa?: [P, P]; // cotovelo, mão
  bracoCa?: [P, P];
  pernaLa?: [P, P]; // joelho, pé
  pernaCa?: [P, P];
  peLa?: P; // ponta do pé (opcional)
  peCa?: P;
};

export const CALCA = '#4B5563'; // calça: tom escuro, para separar tronco e pernas
const CABELO = '#4A3B32';
const SAPATO = '#3A2E2A';

const r1 = (v: number) => Math.round(v * 10) / 10;
const pt = (p: P) => `${r1(p[0])} ${r1(p[1])}`;
const soma = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const entre = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const unit = (a: P, b: P): P => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

// Escurece uma cor (sombra chapada de um tom só, como nas ilustrações de manual).
export function escurecer(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// Peça do corpo com as pontas arredondadas e afinando de "wa" para "wb" (coxa, canela, braço).
function capsula(a: P, b: P, wa: number, wb: number) {
  const u = unit(a, b);
  const n: P = [-u[1], u[0]];
  const ha = wa / 2, hb = wb / 2;
  const p1 = soma(a, n, ha), p2 = soma(b, n, hb), p3 = soma(b, n, -hb), p4 = soma(a, n, -ha);
  return `M${pt(p1)} L${pt(p2)} A${r1(hb)} ${r1(hb)} 0 0 0 ${pt(p3)} L${pt(p4)} A${r1(ha)} ${r1(ha)} 0 0 0 ${pt(p1)} Z`;
}

// Curva suave passando pelos pontos (contorno de tronco, roupa, cabelo).
function suave(pts: P[], fechado = true) {
  const m = pts.length;
  const at = (i: number) => pts[fechado ? (i + m) % m : Math.max(0, Math.min(m - 1, i))];
  let d = `M${pt(pts[0])}`;
  const ate = fechado ? m : m - 1;
  for (let i = 0; i < ate; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const c1: P = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: P = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${pt(c1)} ${pt(c2)} ${pt(p2)}`;
  }
  return fechado ? `${d} Z` : d;
}

// Várias peças da mesma cor com um contorno só por fora (coxa + canela, braço + antebraço + mão).
function Silhueta({ ds, cor, linha = 0.3 }: { ds: string[]; cor: string; linha?: number }) {
  return (
    <g>
      {ds.map((d, i) => <path key={`c${i}`} d={d} fill={cor} stroke={escurecer(cor, linha)} strokeWidth={2.6} strokeLinejoin="round" />)}
      {ds.map((d, i) => <path key={`f${i}`} d={d} fill={cor} />)}
    </g>
  );
}

function Forma({ d, cor, linha = 0.3 }: { d: string; cor: string; linha?: number }) {
  return <path d={d} fill={cor} stroke={escurecer(cor, linha)} strokeWidth={1.3} strokeLinejoin="round" />;
}

// Cabeça de perfil desenhada olhando para a direita, com o alto da cabeça para cima (raio 13).
const CABECA_PERFIL = 'M-6 13 C-13 9 -15 -4 -10 -11 C-4 -17 8 -16 12 -8 L12.6 -2.5 L16.4 2.6 L13 4.6 L13.4 7.6 C12.6 11.4 9.6 14.2 5.6 14 C2 13.6 -2 12.2 -6 13 Z';
const CABELO_PERFIL = 'M-7 7 C-15 2 -14 -11 -7 -14.5 C0 -18.5 10 -16 12.6 -8.4 C9.6 -10.2 5 -9.6 1.6 -8 C0 -5.6 -1.6 -3.2 -3.6 -1.4 C-4.6 1.6 -5 4.6 -7 7 Z';
const CABECA_FRENTE = 'M0 -15 C9 -15 12.5 -8 12 0 C11.6 8 6.6 14.4 0 14.4 C-6.6 14.4 -11.6 8 -12 0 C-12.5 -8 -9 -15 0 -15 Z';
const CABELO_FRENTE = 'M-12.4 1 C-14 -10 -8 -17 0 -17 C8 -17 14 -10 12.4 1 C11 -4 9 -7.6 4 -8.6 C-1 -9.6 -6 -8.6 -9 -6 C-11 -4 -11.8 -2 -12.4 1 Z';

// Pessoa em ilustração chapada, com cara de gente (Rodrigo, 2026-12-14: "não pode parecer robozinho").
// Corpo com volume (ombro, peito, quadril), camisa de manga curta, braço de pele, mãos e sapatos com forma,
// sombra de um tom só e contorno fino na cor da própria peça. Rosto sem olhos e boca (manual técnico).
// A pose é dada pelas juntas; "frente" diz para que lado a pessoa está virada (1 direita, -1 esquerda).
export function Gente({ pose, roupa = ROUPA, capacete = false, olhar, frente, escala = 1, depoisDoTronco, calca = CALCA, partes = 'tudo', punho, mangaLonga = false }: {
  pose: Pose; roupa?: string; capacete?: boolean; olhar?: 'direita' | 'esquerda' | 'cima' | 'baixo'; frente?: 1 | -1 | 0;
  escala?: number; depoisDoTronco?: ReactNode; calca?: string; partes?: 'tudo' | 'semBracoCa' | 'bracoCa'; punho?: 'la' | 'ca' | 'ambos'; mangaLonga?: boolean;
}) {
  const k = escala;
  const f = frente ?? (olhar === 'direita' ? 1 : olhar === 'esquerda' ? -1 : 0);
  const { cabeca, pescoco, quadril } = pose;
  const L = Math.hypot(quadril[0] - pescoco[0], quadril[1] - pescoco[1]) || 1;
  const d = unit(pescoco, quadril);
  const n: P = [-d[1], d[0]];
  const fr: P = f ? [f * d[1], -f * d[0]] : n; // para onde fica a frente do corpo
  const em = (a: number, s: number): P => [pescoco[0] + d[0] * a + fr[0] * s, pescoco[1] + d[1] * a + fr[1] * s];
  const ks = (pts: [number, number][]) => pts.map(([a, s]) => em(a, s * k));

  const pele2 = escurecer(PELE, 0.1);
  const roupaLa = escurecer(roupa, 0.14);
  const calcaLa = escurecer(calca, 0.14);
  const ombroLado = em(9 * k, f ? -2 * k : 0);

  const tronco = f
    ? ks([[2, 4], [8, 12.5], [0.32 * L, 17], [0.62 * L, 14], [L - 2, 14.5], [L + 6, 12], [L + 7, -9], [L + 2, -14.5], [0.62 * L, -12], [0.3 * L, -16.5], [8, -12.5], [1, -5]])
    : ks([[2, 7], [6, 19], [15, 21], [0.42 * L, 17.5], [0.72 * L, 15], [L + 6, 16], [L + 6, -16], [0.72 * L, -15], [0.42 * L, -17.5], [15, -21], [6, -19], [2, -7]]);
  const sombra = f
    ? ks([[8, -12.5], [0.3 * L, -16.5], [0.62 * L, -12], [0.8 * L, -12.6], [0.8 * L, -6], [0.55 * L, -6.5], [0.3 * L, -9], [10, -6]])
    : ks([[15, -21], [0.42 * L, -17.5], [0.72 * L, -15], [0.8 * L, -15.2], [0.8 * L, -9], [0.45 * L, -11], [16, -14]]);
  const cintura = f
    ? ks([[0.8 * L, 14], [L, 14.5], [L + 6, 12], [L + 7, -9], [L + 2, -14.5], [0.8 * L, -12.6]])
    : ks([[0.8 * L, 15.2], [L + 7, 16.4], [L + 7, -16.4], [0.8 * L, -15.2]]);

  const perna = (p: [P, P] | undefined, ponta: P | undefined, la: boolean) => {
    if (!p) return null;
    const [joelho, pe] = p;
    const cor = la ? calcaLa : calca;
    const quadril = f ? pose.quadril : em(L, la ? 8 * k : -8 * k);
    const dirPe: P = ponta ? unit(pe, ponta) : f ? [f, 0] : [0, 0];
    const bico = ponta ?? soma(pe, dirPe, 12 * k);
    const calcanhar = soma(pe, dirPe, -4 * k);
    return (
      <g>
        {f || ponta ? <Forma d={capsula(soma(calcanhar, [0, 1.5 * k]), soma(bico, [0, 1.5 * k]), 10 * k, 8 * k)} cor={la ? escurecer(SAPATO, 0.1) : SAPATO} /> : <ellipse cx={pe[0]} cy={pe[1] + 3 * k} rx={7 * k} ry={4.5 * k} fill={SAPATO} />}
        <Silhueta ds={[capsula(joelho, pe, 13.5 * k, 10.5 * k), capsula(quadril, joelho, 17 * k, 14 * k)]} cor={cor} />
        <path d={`M${pt(soma(joelho, unit(joelho, pe), 3 * k))} q${r1(2 * k)} ${r1(3 * k)} ${r1(-1 * k)} ${r1(7 * k)}`} stroke={escurecer(cor, 0.3)} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      </g>
    );
  };

  const braco = (b: [P, P] | undefined, la: boolean, fechado: boolean) => {
    if (!b) return null;
    const [cot, mao] = b;
    // De frente, cada braço sai do seu ombro; de lado, os dois saem do mesmo ponto.
    const ombro = f ? ombroLado : em(12 * k, la ? 16 * k : -16 * k);
    const dm = unit(cot, mao);
    const nm: P = [-dm[1], dm[0]];
    const pulso = soma(mao, dm, -4 * k);
    const pele = la ? pele2 : PELE;
    const manga = la ? roupaLa : roupa;
    const fimManga = entre(ombro, cot, 0.55);
    return (
      <g>
        <Silhueta cor={pele} ds={[
          capsula(entre(ombro, cot, 0.3), cot, 10.5 * k, 9 * k),
          capsula(cot, pulso, 9 * k, 7.4 * k),
          ...(fechado
            ? [capsula(soma(pulso, dm, 1 * k), soma(mao, dm, 2.5 * k), 11 * k, 10.5 * k)]
            : [capsula(pulso, soma(mao, dm, 7 * k), 9 * k, 7 * k), capsula(soma(pulso, nm, 3.6 * k), soma(soma(pulso, dm, 5 * k), nm, 5.6 * k), 3.6 * k, 3 * k)]),
        ]} />
        {mangaLonga ? (
          <Silhueta cor={manga} ds={[capsula(ombro, cot, 15 * k, 12.5 * k), capsula(cot, soma(pulso, dm, -1 * k), 12.5 * k, 10 * k)]} />
        ) : (
          <Forma d={capsula(ombro, fimManga, 16 * k, 13.5 * k)} cor={manga} />
        )}
        <path d={`M${pt(soma(entre(ombro, cot, 0.3), nm, 4 * k))} q${r1(-dm[0] * 3 * k)} ${r1(-dm[1] * 3 * k)} ${r1(-nm[0] * 5 * k)} ${r1(-nm[1] * 5 * k)}`} stroke={escurecer(manga, 0.3)} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      </g>
    );
  };

  if (partes === 'bracoCa') return braco(pose.bracoCa, false, punho === 'ca' || punho === 'ambos');

  // Cabeça: desenhada de perfil (ou de frente) e girada conforme o pescoço.
  const up = unit(pescoco, cabeca);
  const ang = Math.round((Math.atan2(up[0], -up[1]) * 180) / Math.PI);
  const s = k;
  const cabecaDesenho = (
    <g transform={`translate(${r1(cabeca[0])} ${r1(cabeca[1])}) rotate(${ang}) scale(${f === -1 ? -s : s} ${s})`}>
      {f ? (
        <>
          <Forma d={CABECA_PERFIL} cor={PELE} />
          <ellipse cx="-2.6" cy="1.6" rx="3" ry="4" fill={pele2} stroke={escurecer(PELE, 0.3)} strokeWidth={1.1} />
          {!capacete && <Forma d={CABELO_PERFIL} cor={CABELO} />}
        </>
      ) : (
        <>
          <ellipse cx="-12.2" cy="1" rx="2.6" ry="3.8" fill={pele2} />
          <ellipse cx="12.2" cy="1" rx="2.6" ry="3.8" fill={pele2} />
          <Forma d={CABECA_FRENTE} cor={PELE} />
          {!capacete && <Forma d={CABELO_FRENTE} cor={CABELO} />}
        </>
      )}
      {capacete && (
        <g>
          <path d="M-14 -3 C-14.5 -22 14.5 -22 14 -3 Z" fill="#FACC15" stroke={escurecer('#FACC15', 0.35)} strokeWidth={1.3} />
          <path d={f ? 'M-15 -3 H19' : 'M-17 -3 H17'} stroke={escurecer('#FACC15', 0.2)} strokeWidth={3} strokeLinecap="round" />
          <path d="M0 -19 V-6" stroke={escurecer('#FACC15', 0.2)} strokeWidth={2} />
        </g>
      )}
    </g>
  );

  return (
    <g>
      {perna(pose.pernaLa, pose.peLa, true)}
      {braco(pose.bracoLa, true, punho === 'la' || punho === 'ambos')}
      <Forma d={capsula(em(6 * k, f ? -1 * k : 0), entre(pescoco, cabeca, 0.55), 11 * k, 10 * k)} cor={pele2} />
      <Forma d={suave(tronco)} cor={roupa} />
      <path d={suave(sombra)} fill={roupaLa} />
      <path d={`M${pt(em(0.66 * L, f ? -4 * k : -6 * k))} q${r1(fr[0] * 6 * k)} ${r1(fr[1] * 6 * k)} ${r1(fr[0] * 10 * k + d[0] * 3 * k)} ${r1(fr[1] * 10 * k + d[1] * 3 * k)}`} stroke={escurecer(roupa, 0.3)} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      {f ? (
        <path d={`M${pt(em(1 * k, -5 * k))} Q${pt(em(4 * k, 4 * k))} ${pt(em(9 * k, 11 * k))}`} stroke={escurecer(roupa, 0.35)} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      ) : (
        <path d={`M${pt(em(2 * k, -7 * k))} Q${pt(em(10 * k, 0))} ${pt(em(2 * k, 7 * k))}`} fill={pele2} stroke={escurecer(roupa, 0.35)} strokeWidth={2} />
      )}
      <Forma d={suave(cintura)} cor={calca} />
      <path d={`M${pt(f ? em(0.8 * L, 14 * k) : em(0.8 * L, 15.2 * k))} L${pt(f ? em(0.8 * L, -12.6 * k) : em(0.8 * L, -15.2 * k))}`} stroke={escurecer(calca, 0.35)} strokeWidth={2} />
      {perna(pose.pernaCa, pose.peCa, false)}
      {/* Cobre o alto da coxa da frente: a perna sai de dentro da calça, sem emenda */}
      <path d={suave(cintura)} fill={calca} />
      <path d={`M${pt(f ? em(0.8 * L, 14 * k) : em(0.8 * L, 15.2 * k))} L${pt(f ? em(0.8 * L, -12.6 * k) : em(0.8 * L, -15.2 * k))}`} stroke={escurecer(calca, 0.35)} strokeWidth={2} />
      {depoisDoTronco}
      {partes === 'tudo' && braco(pose.bracoCa, false, punho === 'ca' || punho === 'ambos')}
      {cabecaDesenho}
    </g>
  );
}

// Seta fina de movimento (ponta cheia), sempre na cor de destaque.
export function SetaTraco({ d, cor = DESTAQUE, larg = 3 }: { d: string; cor?: string; larg?: number }) {
  const id = `st-${cor.slice(1)}`;
  return (
    <g>
      <defs>
        <marker id={id} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10z" fill={cor} />
        </marker>
      </defs>
      <path d={d} stroke={cor} strokeWidth={larg} fill="none" strokeLinecap="round" strokeLinejoin="round" markerEnd={`url(#${id})`} />
    </g>
  );
}

// Chão: uma linha simples com hachura curta, como em desenho técnico.
export function Chao({ y, de = 10, ate = 390 }: { y: number; de?: number; ate?: number }) {
  const riscos = [];
  for (let x = de + 6; x < ate; x += 16) riscos.push(`M${x} ${y + 2} l-8 8`);
  return (
    <g stroke={TRACO}>
      <path d={`M${de} ${y} H${ate}`} strokeWidth="2.5" />
      <path d={riscos.join(' ')} strokeWidth="1.2" opacity="0.5" />
    </g>
  );
}

// Quadrinho de detalhe (lupa) com título curto, para mostrar um ponto de perto.
export function Detalhe({ x, y, w, h, titulo, children }: { x: number; y: number; w: number; h: number; titulo: string; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill="#fff" stroke={TRACO} strokeWidth="2" />
      <text x={x + w / 2} y={y + 14} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={TRACO}>{titulo}</text>
      {children}
    </g>
  );
}
