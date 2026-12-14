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
const CABELO = '#3F3A36';

// Membro afinando (coxa mais grossa que a canela, braço mais grosso que o antebraço).
function MembroAfinado({ a, b, c, w1, w2, cor }: { a: P; b: P; c: P; w1: number; w2: number; cor: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={TRACO} strokeWidth={w1 + 3} />
      <path d={`M${b[0]} ${b[1]} L${c[0]} ${c[1]}`} stroke={TRACO} strokeWidth={w2 + 3} />
      <path d={`M${b[0]} ${b[1]} L${c[0]} ${c[1]}`} stroke={cor} strokeWidth={w2} />
      <path d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke={cor} strokeWidth={w1} />
    </g>
  );
}

// Pessoa em ilustração chapada (Rodrigo, 2026-12-14: "flat vector, proporções reais, rosto simples").
// Camisa na cor da pessoa, calça escura, sapato preto, cabelo e rosto simples, contorno fino.
// A pose é dada pelas juntas; "capacete" põe o casco amarelo; "olhar" vira o rosto.
export function Gente({ pose, roupa = ROUPA, capacete = false, olhar, escala = 1, depoisDoTronco, calca = CALCA }: {
  pose: Pose; roupa?: string; capacete?: boolean; olhar?: 'direita' | 'esquerda' | 'cima' | 'baixo'; escala?: number; depoisDoTronco?: ReactNode; calca?: string;
}) {
  const k = escala;
  const r = 14 * k;
  const { cabeca, pescoco, quadril } = pose;
  const dx = quadril[0] - pescoco[0], dy = quadril[1] - pescoco[1];
  const len = Math.hypot(dx, dy) || 1;
  const d: P = [dx / len, dy / len];
  const n: P = [-d[1], d[0]];
  const em = (o: P, ao: number, lado: number): P => [Math.round((o[0] + d[0] * ao + n[0] * lado) * 10) / 10, Math.round((o[1] + d[1] * ao + n[1] * lado) * 10) / 10];
  const ombro = em(pescoco, 8 * k, 0);
  const tronco = [em(pescoco, 4 * k, 19 * k), em(pescoco, 4 * k, -19 * k), em(quadril, 0, -15 * k), em(quadril, 0, 15 * k)];
  const perna = (p: [P, P] | undefined, ponta: P | undefined) => p && (
    <>
      <MembroAfinado a={quadril} b={p[0]} c={p[1]} w1={18 * k} w2={14 * k} cor={calca} />
      {ponta && <Membro pts={[p[1], ponta]} w={8 * k} cor="#111827" />}
    </>
  );
  const braco = (b: [P, P] | undefined) => b && (
    <>
      <MembroAfinado a={ombro} b={b[0]} c={b[1]} w1={13 * k} w2={11 * k} cor={roupa} />
      <circle cx={b[1][0]} cy={b[1][1]} r={6.5 * k} fill={PELE} stroke={TRACO} strokeWidth={2} />
    </>
  );
  const lado = olhar === 'direita' ? 1 : olhar === 'esquerda' ? -1 : 0;
  const ang = Math.round((Math.atan2(dy, dx) * 180) / Math.PI - 90);
  return (
    <g>
      {perna(pose.pernaLa, pose.peLa)}
      {braco(pose.bracoLa)}
      <Membro pts={[pescoco, cabeca]} w={10 * k} cor={PELE} />
      <path d={`M${tronco.map((p) => p.join(' ')).join(' L')} Z`} fill={roupa} stroke={TRACO} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${em(quadril, -6 * k, 15 * k).join(' ')} L${em(quadril, -6 * k, -15 * k).join(' ')}`} stroke={TRACO} strokeWidth={1.5} opacity="0.5" />
      {perna(pose.pernaCa, pose.peCa)}
      {depoisDoTronco}
      {braco(pose.bracoCa)}
      {/* Cabeça: rosto de pele, cabelo por cima, olho, nariz e boca simples */}
      <g transform={`rotate(${lado ? ang : 0} ${cabeca[0]} ${cabeca[1]})`}>
        <ellipse cx={cabeca[0]} cy={cabeca[1]} rx={r} ry={r * 1.08} fill={PELE} stroke={TRACO} strokeWidth={2} />
        {!capacete && (
          <path d={`M${cabeca[0] - r} ${cabeca[1] + 1} A${r} ${r * 1.08} 0 0 1 ${cabeca[0] + r} ${cabeca[1] + 1} Q${cabeca[0] + r * 0.3 * lado} ${cabeca[1] - r * 0.55} ${cabeca[0] - r} ${cabeca[1] + 1}Z`}
            fill={CABELO} stroke={TRACO} strokeWidth={2} strokeLinejoin="round" />
        )}
        {/* Rosto de manual técnico: sem olhos nem boca, só o perfil do nariz quando está de lado */}
        {lado !== 0 && (
          <path d={`M${cabeca[0] + lado * (r - 0.5)} ${cabeca[1] - 1} l${lado * 3.5 * k} ${5 * k} l${-lado * 3.5 * k} ${1.5 * k}`} fill={PELE} stroke={TRACO} strokeWidth={1.6} strokeLinejoin="round" />
        )}
        {capacete && (
          <path d={`M${cabeca[0] - r - 3} ${cabeca[1] - 1} A${r + 3} ${r + 3} 0 0 1 ${cabeca[0] + r + 3} ${cabeca[1] - 1} Z`} fill="#FACC15" stroke={TRACO} strokeWidth={2.5} />
        )}
      </g>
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
