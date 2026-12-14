// Desenhos técnicos dos treinamentos: cada equipamento desenhado aqui mesmo, em SVG, com as peças numeradas
// e a legenda ao lado. Ficam nítidos na TV, pesam pouco e abrem sem internet.
// Regra: o desenho mostra a peça como ela é de verdade e com o nome usado na norma ou no mercado.
// Quando o desenho é uma comparação, "tom" diz se a cena é o jeito certo ou o errado.

import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';

import type { Figura } from '@/components/FigurasTraco';
import { FIGURAS_SOCORRO } from '@/components/FigurasSocorro';
import { Chao, Gente } from '@/components/FigurasTraco';

const L = '#1F2937'; // contorno
// Arredonda contas de seno e cosseno: servidor e navegador davam a última casa diferente e o Next acusava erro.
const r1 = (n: number) => Math.round(n * 10) / 10;
const VIDRO = '#BFE3F2';

// Luva base (mão direita, palma para frente), usada em vários desenhos.
const LUVA = 'M20 150 L20 82 L7 62 Q2 50 11 46 Q20 43 27 56 L31 64 L31 22 Q31 12 39 12 Q47 12 47 22 L47 58 L49 12 Q49 3 57 3 Q65 3 65 12 L65 58 L67 18 Q67 9 75 9 Q83 9 83 18 L83 62 L85 32 Q85 24 92 24 Q99 24 99 32 L99 104 Q99 132 84 142 L84 150 Z';

// Contorno de rosto de frente (para respirador e vedação).
function Rosto({ barba = false }: { barba?: boolean }) {
  return (
    <g>
      <path d="M120 70 Q200 20 280 70 Q300 120 290 170 Q275 245 200 262 Q125 245 110 170 Q100 120 120 70Z" fill="#E8C4A0" stroke={L} strokeWidth="2.5" />
      <path d="M150 112 q14 -8 28 0 M222 112 q14 -8 28 0" stroke={L} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="164" cy="124" r="5" fill={L} /><circle cx="236" cy="124" r="5" fill={L} />
      {barba && <path d="M112 175 Q120 250 200 268 Q280 250 288 175 Q270 205 250 200 Q200 230 150 200 Q130 205 112 175Z" fill="#5B4636" />}
    </g>
  );
}

function PFF({ x = 0, y = 0, vaza = false }: { x?: number; y?: number; vaza?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M140 150 Q200 125 260 150 L262 200 Q240 245 200 250 Q160 245 138 200Z" fill="#F8FAFC" stroke={L} strokeWidth="2.5" />
      <path d="M170 146 Q200 136 230 146" stroke="#94A3B8" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="200" cy="205" r="16" fill="#CBD5E1" stroke={L} strokeWidth="2" />
      <path d="M190 205h20M200 195v20" stroke="#64748B" strokeWidth="2" />
      <path d="M140 160 L112 140 M140 195 L112 205 M260 160 L288 140 M260 195 L288 205" stroke="#F59E0B" strokeWidth="4" />
      {vaza && (
        <g stroke="#DC2626" strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M132 210 q-14 6 -22 2 M128 225 q-14 8 -24 4" /><path d="M268 210 q14 6 22 2 M272 225 q14 8 24 4" />
          <path d="M186 132 q-4 -12 0 -20 M214 132 q4 -12 0 -20" />
        </g>
      )}
    </g>
  );
}

function Orelha({ plug }: { plug: 'dentro' | 'fora' }) {
  return (
    <g>
      <rect x="170" y="40" width="220" height="240" fill="#F3D9C0" />
      <path d="M190 148 C230 146 280 150 336 156 L336 192 C280 196 230 198 190 196Z" fill="#FBEBDD" stroke={L} strokeWidth="2.5" />
      <path d="M336 150 Q346 174 336 198" stroke="#64748B" strokeWidth="6" fill="none" />
      <text x="330" y="226" fontSize="12" fill="#64748B" textAnchor="middle">tímpano</text>
      <path d="M70 40 C140 10 215 50 208 122 C205 150 192 160 192 176 C192 216 162 252 122 264 C96 272 80 256 88 240 C96 224 120 222 126 202 C80 182 50 100 70 40Z" fill="#E8C4A0" stroke={L} strokeWidth="2.5" />
      <path d="M96 66 C150 46 186 90 172 132 C164 156 150 160 148 176" stroke="#B9875E" strokeWidth="4" fill="none" strokeLinecap="round" />
      {plug === 'dentro'
        ? <rect x="200" y="155" width="90" height="34" rx="15" fill="#F59E0B" stroke={L} strokeWidth="2" />
        : <rect x="150" y="155" width="90" height="34" rx="15" fill="#F59E0B" stroke={L} strokeWidth="2" />}
      {plug === 'fora' && <path d="M250 146 L262 134 M250 198 L262 210 M262 146 L276 136 M262 198 L276 208" stroke="#DC2626" strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}


// Trabalhador de pé, de frente, com cinturão. A origem é o ponto entre os pés; a argola dorsal fica em (0, -90).
// Desenhado com a mesma pessoa dos primeiros socorros (Gente), em tamanho natural reduzido para 117 de altura.
const K_BONECO = 0.63;
function Boneco({ x, y, s = 1, girar = 0, cor = '#0E4A5B', cinto = true, mangaLonga = false, bracoLa }: { x: number; y: number; s?: number; girar?: number; cor?: string; cinto?: boolean; mangaLonga?: boolean; bracoLa?: [P2, P2] }) {
  const roupa = TOM_ROUPA[cor] ?? '#2B4F75';
  return (
    <g transform={`translate(${x} ${y}) rotate(${girar}) scale(${s * K_BONECO})`}>
      <Gente roupa={roupa} capacete mangaLonga={mangaLonga} frente={0} pose={{ cabeca: [0, -168], pescoco: [0, -150], quadril: [0, -84], pernaLa: [[-10, -44], [-12, -6]], pernaCa: [[10, -44], [12, -6]], bracoLa: bracoLa ?? [[-31, -116], [-35, -96]], bracoCa: [[31, -116], [35, -96]] }} />
      {/* Cinturão paraquedista: alças, peitoral e perneiras */}
      {cinto && <path d="M-9 -146 L-8 -88 M9 -146 L8 -88 M-11 -122 H11 M-8 -88 L-16 -70 M8 -88 L16 -70 M-8 -88 H8" stroke="#F59E0B" strokeWidth={4} fill="none" strokeLinecap="round" />}
    </g>
  );
}

// Roupa clara por pessoa: o desenho fica em traço, com pouca cor.
const TOM_ROUPA: Record<string, string> = { '#0E4A5B': '#2B4F75', '#475569': '#6FB8A8', '#64748B': '#6FB8A8', '#1E3A8A': '#2B4F75', '#E2E8F0': '#F1F5F9' };

// Mosquetão: corpo, gatilho e trava. Centro em (x, y).
function Mosq({ x, y, girar = 0, s = 1, aberto = false }: { x: number; y: number; girar?: number; s?: number; aberto?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${girar}) scale(${s})`}>
      <path d="M12 -22 Q12 -32 2 -32 H-6 Q-16 -32 -16 -20 V20 Q-16 32 -4 32 H2 Q12 32 12 22" stroke="#64748B" strokeWidth="5" fill="none" strokeLinecap="round" />
      {aberto ? <path d="M12 -22 L-2 12" stroke="#111827" strokeWidth="4" strokeLinecap="round" /> : <path d="M12 -22 V22" stroke="#111827" strokeWidth="4" />}
      {!aberto && <rect x="7" y="6" width="10" height="14" rx="2" fill="#94A3B8" stroke="#111827" strokeWidth="1" />}
    </g>
  );
}

function Absorvedor({ x, y }: { x: number; y: number }) {
  return <g><rect x={x - 15} y={y} width="30" height="50" rx="6" fill="#1E3A8A" stroke={L} strokeWidth="2" /><path d={`M${x - 9} ${y + 12} h18 M${x - 9} ${y + 24} h18 M${x - 9} ${y + 36} h18`} stroke="#93C5FD" strokeWidth="2" /></g>;
}

function Seta({ d, cor }: { d: string; cor: string }) {
  return <path d={d} stroke={cor} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" markerEnd={`url(#ponta-${cor.slice(1)})`} />;
}
function Pontas() {
  return (
    <defs>
      {['DC2626', '10B981', '0E4A5B'].map((c) => (
        <marker key={c} id={`ponta-${c}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10z" fill={`#${c}`} /></marker>
      ))}
    </defs>
  );
}

function Escada({ pe, topo, degraus = 9 }: { pe: [number, number]; topo: [number, number]; degraus?: number }) {
  const [x1, y1] = pe; const [x2, y2] = topo; const lado = 14;
  const linhas = Array.from({ length: degraus }, (_, i) => { const k = (i + 1) / (degraus + 1); return [x1 + (x2 - x1) * k, y1 + (y2 - y1) * k]; });
  return (
    <g stroke="#B45309" strokeWidth="5" strokeLinecap="round">
      <path d={`M${x1 - lado} ${y1} L${x2 - lado} ${y2} M${x1 + lado} ${y1} L${x2 + lado} ${y2}`} />
      {linhas.map(([x, y], i) => <path key={i} d={`M${x - lado} ${y} H${x + lado}`} strokeWidth="3.5" />)}
    </g>
  );
}

function Empilhadeira({ x = 0, y = 0, carga = 'baixa' }: { x?: number; y?: number; carga?: 'baixa' | 'alta' | 'nenhuma' }) {
  const cy = carga === 'alta' ? -150 : -40;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="40" y="-90" width="120" height="60" rx="8" fill="#F59E0B" stroke={L} strokeWidth="2" />
      <rect x="140" y="-110" width="40" height="80" rx="6" fill="#D97706" stroke={L} strokeWidth="2" />
      <path d="M60 -90 V-170 H130 V-90" stroke="#334155" strokeWidth="6" fill="none" />
      <rect x="22" y="-200" width="14" height="190" fill="#475569" />
      <path d="M36 -60 L60 -80" stroke="#64748B" strokeWidth="6" />
      <path d="M29 -200 V-30" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />
      <path d={`M22 ${cy} H-50 M22 ${cy - 50} V${cy}`} stroke="#1F2937" strokeWidth="6" />
      {carga !== 'nenhuma' && <rect x="-55" y={cy - 50} width="70" height="46" fill="#C8A26B" stroke={L} strokeWidth="2" />}
      <circle cx="60" cy="-22" r="22" fill="#111827" /><circle cx="60" cy="-22" r="8" fill="#9CA3AF" />
      <circle cx="150" cy="-22" r="18" fill="#111827" /><circle cx="150" cy="-22" r="6" fill="#9CA3AF" />
      <rect x="110" y="-128" width="10" height="20" fill="#2563EB" />
      <rect x="70" y="-80" width="30" height="20" fill="#fff" stroke={L} />
    </g>
  );
}

function Sinal({ x, braco }: { x: number; braco: 'icar' | 'baixar' | 'parar' | 'emergencia' }) {
  // Braços em tamanho natural (antes da redução para 117 de altura). La = braço esquerdo do desenho.
  const bracos: Record<typeof braco, { la: [P2, P2]; ca: [P2, P2] }> = {
    icar: { la: [[-28, -112], [-31, -80]], ca: [[24, -178], [18, -214]] },
    baixar: { la: [[-28, -112], [-31, -80]], ca: [[38, -112], [44, -76]] },
    parar: { la: [[-28, -112], [-31, -80]], ca: [[46, -140], [76, -142]] },
    emergencia: { la: [[-42, -140], [-68, -142]], ca: [[42, -140], [68, -142]] },
  };
  const b = bracos[braco];
  return (
    <g transform={`translate(${x} 270)`}>
      <g transform={`scale(${K_BONECO})`}>
        <Gente capacete frente={0} pose={{ cabeca: [0, -168], pescoco: [0, -150], quadril: [0, -84], pernaLa: [[-10, -44], [-12, -6]], pernaCa: [[10, -44], [12, -6]], bracoLa: b.la, bracoCa: b.ca }} />
      </g>
      {braco === 'icar' && <path d="M-1 -150 a12 6 0 1 0 24 0 a12 6 0 1 0 -24 0" stroke="#DC2626" strokeWidth="2.5" fill="none" />}
      {braco === 'baixar' && <path d="M16 -36 a12 6 0 1 0 24 0 a12 6 0 1 0 -24 0" stroke="#DC2626" strokeWidth="2.5" fill="none" />}
      {braco === 'parar' && <path d="M30 -100 h30 M30 -76 h30" stroke="#DC2626" strokeWidth="2.5" />}
      {braco === 'emergencia' && <path d="M-60 -100 h-14 M60 -100 h14 M-60 -76 h-14 M60 -76 h14" stroke="#DC2626" strokeWidth="2.5" />}
    </g>
  );
}
type P2 = [number, number];

const FIGURAS = {
  ...FIGURAS_SOCORRO,
  hierarquia: {
    titulo: 'Ordem das medidas de prevenção (NR-01)',
    desenho: (
      <g fontFamily="inherit" fontWeight="700" fontSize="17" textAnchor="middle">
        <path d="M20 20 H380 L350 85 H50Z" fill="#0E4A5B" /><text x="200" y="59" fill="#fff">Eliminar o risco</text>
        <path d="M52 90 H348 L320 155 H80Z" fill="#167A8B" /><text x="200" y="129" fill="#fff">Proteção coletiva</text>
        <path d="M82 160 H318 L292 225 H108Z" fill="#3AA88F" /><text x="200" y="199" fill="#fff">Medidas de organização</text>
        <path d="M110 230 H290 L265 290 H135Z" fill="#F5B83D" /><text x="200" y="266" fill={L}>EPI</text>
      </g>
    ),
    pecas: [
      { nome: 'Primeiro: tirar o risco ou trocar por algo menos perigoso', ponto: [350, 50], marca: [388, 50] },
      { nome: 'Proteger todos de uma vez: enclausurar, ventilar, guarda-corpo', ponto: [320, 122], marca: [358, 122] },
      { nome: 'Organizar o trabalho: procedimento, pausa, rodízio, sinalização', ponto: [292, 192], marca: [330, 192] },
      { nome: 'Por último, ou enquanto o resto é implantado: o EPI', ponto: [265, 260], marca: [303, 260] },
    ],
  },
  ca: {
    titulo: 'Onde achar o CA no EPI',
    desenho: (
      <g>
        <rect x="40" y="40" width="230" height="220" rx="12" fill="#fff" stroke={L} strokeWidth="2.5" />
        <rect x="40" y="40" width="230" height="44" rx="12" fill="#0E4A5B" />
        <text x="155" y="69" textAnchor="middle" fill="#fff" fontWeight="700" fontSize="18">FABRICANTE</text>
        <text x="60" y="122" fontWeight="800" fontSize="26" fill={L}>CA 00000</text>
        <text x="60" y="160" fontSize="16" fill={L}>Tamanho: G</text>
        <text x="60" y="190" fontSize="16" fill={L}>Lote 123 · Fab. 03/2026</text>
        <text x="60" y="220" fontSize="14" fill="#64748B">Ler as instruções</text>
        <circle cx="300" cy="200" r="48" fill="none" stroke="#167A8B" strokeWidth="8" />
        <path d="M334 234 L375 275" stroke="#167A8B" strokeWidth="12" strokeLinecap="round" />
        <path d="M282 200 l12 12 22 -24" stroke="#10B981" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    pecas: [
      { nome: 'Marca do fabricante ou importador', ponto: [155, 62], marca: [155, 18] },
      { nome: 'Número do CA: confira se está válido no sistema CAEPI do Ministério do Trabalho', ponto: [56, 113], marca: [18, 113] },
      { nome: 'Tamanho: o EPI precisa servir em quem usa', ponto: [56, 155], marca: [18, 155] },
      { nome: 'Lote e data de fabricação: ajudam a controlar a validade e a troca', ponto: [56, 185], marca: [18, 190] },
    ],
  },
  capacete: {
    titulo: 'Capacete de segurança',
    vb: '0 0 400 310',
    desenho: (
      <g>
        <path d="M110 202 C150 236 270 236 310 202" stroke="#475569" strokeWidth="7" fill="none" />
        <path d="M150 196 L172 122 M270 196 L250 122" stroke="#64748B" strokeWidth="4" strokeDasharray="6 5" />
        <path d="M95 190 C95 112 152 66 222 66 C300 66 332 124 332 190 Z" fill="#F5B83D" stroke={L} strokeWidth="2.5" />
        <path d="M150 90 C190 66 262 66 300 98" stroke="#FFE7A8" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M92 186 H334 V199 H92Z" fill="#E9A520" stroke={L} strokeWidth="2" />
        <path d="M40 200 Q66 186 96 187 L96 199 Q66 204 40 200Z" fill="#E9A520" stroke={L} strokeWidth="2" />
        <circle cx="306" cy="222" r="13" fill="#334155" /><circle cx="306" cy="222" r="5" fill="#94A3B8" />
        <path d="M128 204 C140 262 175 284 210 286 C245 284 278 262 290 204" stroke="#6B7280" strokeWidth="5" fill="none" />
        <rect x="200" y="279" width="20" height="13" rx="3" fill="#374151" />
      </g>
    ),
    pecas: [
      { nome: 'Casco: absorve a batida e a queda de objetos', ponto: [215, 110], marca: [215, 34] },
      { nome: 'Aba: protege o rosto de cima e desvia a água', ponto: [55, 196], marca: [30, 160] },
      { nome: 'Suspensão (carneira): deixa um espaço entre o casco e a cabeça; nunca tire', ponto: [170, 225], marca: [90, 255] },
      { nome: 'Ajuste (catraca): firme, sem apertar', ponto: [306, 222], marca: [370, 240] },
      { nome: 'Jugular: segura o capacete em altura, vento e quando se abaixa', ponto: [262, 265], marca: [330, 292] },
    ],
  },
  oculos: {
    titulo: 'Óculos de proteção',
    desenho: (
      <g>
        <path d="M38 128 L6 142 M362 128 L394 142" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
        <path d="M60 118 L36 128 Q30 160 50 186 L84 194Z M340 118 L364 128 Q370 160 350 186 L316 194Z" fill="#8EC5D8" stroke={L} strokeWidth="2" />
        <path d="M60 118 Q200 92 340 118 Q352 170 300 196 Q250 212 216 182 Q200 168 184 182 Q150 212 100 196 Q48 170 60 118Z" fill={VIDRO} fillOpacity="0.8" stroke={L} strokeWidth="2.5" />
        <path d="M184 182 Q200 158 216 182" stroke="#334155" strokeWidth="6" fill="none" />
        <path d="M95 125 Q120 118 140 122" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <text x="376" y="132" fontSize="9" fontWeight="700" fill="#fff" transform="rotate(24 376 132)">CA</text>
      </g>
    ),
    pecas: [
      { nome: 'Lente: barra partículas e respingos (escolha incolor, escura ou de solda conforme a luz do trabalho)', ponto: [250, 140], marca: [250, 50] },
      { nome: 'Proteção lateral: fecha a entrada pelos lados', ponto: [48, 160], marca: [30, 240] },
      { nome: 'Ponte nasal: apoio no nariz, sem folga', ponto: [200, 174], marca: [200, 250] },
      { nome: 'Haste: ajusta atrás da orelha; o CA vem gravado nela ou na lente', ponto: [384, 138], marca: [370, 80] },
    ],
  },
  facial: {
    titulo: 'Protetor facial',
    desenho: (
      <g>
        <path d="M230 60 C180 60 150 95 148 135 L132 168 L148 172 L146 196 C146 212 160 220 178 220 L190 220 L192 268 L272 268 L272 210 C300 190 310 160 305 120 C300 80 270 60 230 60Z" fill="#E8C4A0" stroke={L} strokeWidth="2.5" />
        <path d="M150 128 H190" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
        <path d="M152 92 Q228 62 304 96 L306 112 Q228 80 152 108Z" fill="#334155" />
        <circle cx="300" cy="104" r="11" fill="#475569" /><circle cx="300" cy="104" r="4" fill="#CBD5E1" />
        <circle cx="200" cy="110" r="8" fill="#64748B" stroke={L} />
        <path d="M150 98 Q105 104 100 150 Q98 205 112 248 L200 250 L196 118Z" fill={VIDRO} fillOpacity="0.55" stroke="#3B82A0" strokeWidth="2.5" />
      </g>
    ),
    pecas: [
      { nome: 'Visor: protege o rosto todo de respingos, partículas e calor', ponto: [120, 190], marca: [40, 190] },
      { nome: 'Coroa: a faixa que prende na cabeça', ponto: [240, 82], marca: [240, 30] },
      { nome: 'Catraca: ajusta o tamanho', ponto: [300, 104], marca: [365, 90] },
      { nome: 'Articulação: deixa levantar o visor', ponto: [200, 110], marca: [200, 30] },
      { nome: 'Óculos por baixo quando o fabricante ou a análise de risco pedir (impacto)', ponto: [170, 128], marca: [70, 75] },
    ],
  },
  auditivos: {
    titulo: 'Protetores auditivos',
    desenho: (
      <g>
        <rect x="30" y="120" width="34" height="70" rx="14" fill="#F59E0B" stroke={L} strokeWidth="2" />
        <rect x="74" y="140" width="34" height="70" rx="14" fill="#F59E0B" stroke={L} strokeWidth="2" />
        <g fill="#3B82F6" stroke={L} strokeWidth="2">
          <ellipse cx="160" cy="110" rx="12" ry="8" /><ellipse cx="160" cy="125" rx="17" ry="9" /><ellipse cx="160" cy="142" rx="22" ry="10" />
          <rect x="155" y="150" width="10" height="30" />
          <ellipse cx="210" cy="140" rx="12" ry="8" /><ellipse cx="210" cy="155" rx="17" ry="9" /><ellipse cx="210" cy="172" rx="22" ry="10" />
          <rect x="205" y="180" width="10" height="30" />
        </g>
        <path d="M160 180 Q165 260 185 255 Q205 250 210 210" stroke="#F59E0B" strokeWidth="3" fill="none" />
        <path d="M262 190 Q262 50 330 50 Q398 50 398 190" stroke="#334155" strokeWidth="9" fill="none" />
        <rect x="246" y="170" width="38" height="70" rx="16" fill="#DC2626" stroke={L} strokeWidth="2" />
        <rect x="376" y="170" width="20" height="70" rx="8" fill="#DC2626" stroke={L} strokeWidth="2" />
        <rect x="282" y="176" width="10" height="58" rx="5" fill="#111827" />
      </g>
    ),
    pecas: [
      { nome: 'Plug de espuma: enrola fino e expande dentro do ouvido', ponto: [64, 160], marca: [50, 80] },
      { nome: 'Plug de silicone com flanges: lavável, de uso pessoal', ponto: [160, 125], marca: [160, 60] },
      { nome: 'Cordão: evita perder e deixa pendurado no intervalo', ponto: [185, 255], marca: [130, 285] },
      { nome: 'Arco (haste): prende as conchas sem folga', ponto: [330, 52], marca: [330, 18] },
      { nome: 'Concha: cobre a orelha inteira', ponto: [265, 205], marca: [225, 285] },
      { nome: 'Almofada: veda em volta da orelha; troque quando endurecer ou rachar', ponto: [287, 205], marca: [330, 285] },
    ],
  },
  'plug-certo': {
    titulo: 'Plug bem colocado', tom: 'certo',
    desenho: <Orelha plug="dentro" />,
    pecas: [
      { nome: 'Plug todo dentro do canal, sem sobra para fora', ponto: [245, 172], marca: [245, 100] },
      { nome: 'Canal vedado: o ruído não chega ao tímpano', ponto: [310, 172], marca: [320, 100] },
    ],
  },
  'plug-errado': {
    titulo: 'Plug mal colocado', tom: 'errado',
    desenho: <Orelha plug="fora" />,
    pecas: [
      { nome: 'Plug para fora do canal', ponto: [170, 172], marca: [150, 300 - 20] },
      { nome: 'Fresta: o ruído entra e a proteção cai muito', ponto: [262, 140], marca: [300, 100] },
    ],
  },
  respiradores: {
    titulo: 'Respiradores',
    desenho: (
      <g>
        <g transform="translate(-95 -40)">
          <path d="M140 150 Q200 125 260 150 L262 200 Q240 245 200 250 Q160 245 138 200Z" fill="#F8FAFC" stroke={L} strokeWidth="2.5" />
          <path d="M170 146 Q200 136 230 146" stroke="#94A3B8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="200" cy="205" r="16" fill="#CBD5E1" stroke={L} strokeWidth="2" />
          <path d="M138 165 Q110 150 112 120 M140 196 Q112 205 110 235" stroke="#F59E0B" strokeWidth="4" fill="none" />
        </g>
        <g>
          <path d="M240 120 Q300 95 360 120 L362 175 Q340 222 300 226 Q260 222 238 175Z" fill="#475569" stroke={L} strokeWidth="2.5" />
          <rect x="206" y="165" width="44" height="58" rx="10" fill="#DC2626" stroke={L} strokeWidth="2" transform="rotate(-18 228 194)" />
          <rect x="350" y="165" width="44" height="58" rx="10" fill="#DC2626" stroke={L} strokeWidth="2" transform="rotate(18 372 194)" />
          <circle cx="300" cy="200" r="12" fill="#1F2937" />
          <path d="M244 128 Q240 80 300 70 Q360 80 356 128" stroke="#111827" strokeWidth="5" fill="none" />
        </g>
      </g>
    ),
    pecas: [
      { nome: 'PFF2: peça filtrante descartável, para poeiras, névoas e fumos', ponto: [105, 160], marca: [20, 250] },
      { nome: 'Clip nasal: aperte no formato do nariz', ponto: [105, 102], marca: [105, 40] },
      { nome: 'Válvula de exalação: só facilita soltar o ar; não muda a proteção', ponto: [105, 165], marca: [160, 270] },
      { nome: 'Semifacial reutilizável: peça de borracha ou silicone', ponto: [300, 150], marca: [300, 40] },
      { nome: 'Filtros: químico, para partículas ou combinado; a cor e a letra dizem para quê', ponto: [228, 194], marca: [215, 280] },
      { nome: 'Tirantes: ajustam a vedação no rosto', ponto: [356, 120], marca: [385, 60] },
    ],
  },
  'vedacao-certo': {
    titulo: 'Rosto barbeado: veda', tom: 'certo',
    desenho: <g><Rosto /><PFF y={-20} /></g>,
    pecas: [
      { nome: 'Borda encostada na pele em toda a volta', ponto: [140, 180], marca: [70, 200] },
      { nome: 'Teste de vedação: cubra e respire; não pode entrar ar pelas bordas', ponto: [200, 185], marca: [330, 60] },
    ],
  },
  'vedacao-errado': {
    titulo: 'Barba: o ar passa pelos lados', tom: 'errado',
    desenho: <g><Rosto barba /><PFF y={-20} vaza /></g>,
    pecas: [
      { nome: 'Barba ou costeleta na borda: vaza', ponto: [140, 195], marca: [60, 230] },
      { nome: 'O ar contaminado entra sem passar pelo filtro', ponto: [290, 195], marca: [350, 240] },
    ],
  },
  luvas: {
    titulo: 'Luvas: cada uma para um risco',
    desenho: (
      <g stroke={L} strokeWidth="2">
        <path d={LUVA} transform="translate(8 60) scale(0.85)" fill="#C8A26B" />
        <path d={LUVA} transform="translate(104 60) scale(0.85)" fill="#3B82F6" />
        <rect x="121" y="184" width="51" height="40" fill="#2563EB" />
        <path d={LUVA} transform="translate(200 40) scale(0.85)" fill="#EA580C" />
        <rect x="217" y="164" width="51" height="70" fill="#C2410C" />
        <path d={LUVA} transform="translate(296 60) scale(0.85)" fill="#9CA3AF" />
        <g fill="none" stroke="#6B7280" strokeWidth="1"><path d="M315 120 h60 M315 140 h60 M315 160 h60 M315 180 h60" /></g>
      </g>
    ),
    pecas: [
      { nome: 'Raspa ou vaqueta: abrasão, farpas e calor moderado. Não serve para produto químico', ponto: [50, 150], marca: [50, 260] },
      { nome: 'Nitrílica: produtos químicos, conforme a tabela de resistência do fabricante', ponto: [146, 150], marca: [146, 260] },
      { nome: 'Isolante de borracha: eletricidade; a classe depende da tensão. Testar antes de usar', ponto: [242, 140], marca: [242, 260] },
      { nome: 'Anticorte: facas, chapas e vidro. Não protege contra serra ou disco girando', ponto: [338, 150], marca: [338, 260] },
    ],
  },
  calcado: {
    titulo: 'Calçado de segurança',
    desenho: (
      <g>
        <path d="M120 60 L200 60 L205 168 Q262 178 320 198 Q348 210 342 236 L110 236 Q98 200 110 168 Z" fill="#6B4423" stroke={L} strokeWidth="2.5" />
        <rect x="140" y="80" width="26" height="80" rx="6" fill="#3F2A16" />
        <path d="M118 60 H202 V74 H118Z" fill="#3F2A16" />
        <path d="M258 182 Q332 196 340 234" stroke="#FACC15" strokeWidth="5" strokeDasharray="8 6" fill="none" />
        <path d="M118 226 H330" stroke="#FACC15" strokeWidth="3" strokeDasharray="5 5" />
        <path d="M104 236 H348 V254 H104Z" fill="#111827" />
        <path d="M120 254 v-8 M150 254 v-8 M180 254 v-8 M210 254 v-8 M240 254 v-8 M270 254 v-8 M300 254 v-8 M330 254 v-8" stroke="#6B7280" strokeWidth="4" />
      </g>
    ),
    pecas: [
      { nome: 'Biqueira (aço ou composite): protege os dedos de impacto e esmagamento', ponto: [318, 205], marca: [370, 165] },
      { nome: 'Solado antiderrapante: confira se é próprio para óleo, água ou calor', ponto: [230, 248], marca: [230, 290] },
      { nome: 'Palmilha: pode ser antiperfuro, para pregos e pontas', ponto: [200, 226], marca: [60, 215] },
      { nome: 'Elástico ou cadarço: firme no pé, sem apertar', ponto: [153, 120], marca: [70, 110] },
      { nome: 'Cano: o CA vem gravado por dentro ou na lingueta', ponto: [160, 66], marca: [260, 50] },
    ],
  },
  perneira: {
    titulo: 'Perneira',
    desenho: (
      <g>
        <path d="M150 20 H250 L245 250 H160Z" fill="#64748B" stroke={L} strokeWidth="2" />
        <path d="M160 250 L245 250 Q320 255 330 285 H150Z" fill="#6B4423" stroke={L} strokeWidth="2" />
        <path d="M140 70 Q200 55 262 70 L258 240 Q200 255 146 240Z" fill="#D9B77E" stroke={L} strokeWidth="2.5" />
        <path d="M180 80 L178 235 M200 76 L200 240 M220 80 L222 235" stroke="#A47F44" strokeWidth="4" />
        <path d="M144 105 H260 M144 160 H260 M146 215 H258" stroke="#1F2937" strokeWidth="10" />
        <path d="M150 240 Q200 262 255 240 L262 262 Q205 285 145 262Z" fill="#C49A5C" stroke={L} strokeWidth="2" />
      </g>
    ),
    pecas: [
      { nome: 'Corpo de lona, raspa ou material sintético', ponto: [160, 130], marca: [70, 130] },
      { nome: 'Talas: reforço que protege a canela de batidas e picadas', ponto: [200, 190], marca: [330, 190] },
      { nome: 'Fechos de velcro: ajuste sem folga', ponto: [250, 105], marca: [330, 90] },
      { nome: 'Aba sobre o peito do pé', ponto: [200, 262], marca: [90, 285] },
    ],
  },
  vestimentas: {
    titulo: 'Vestimentas de proteção',
    desenho: (
      <g stroke={L} strokeWidth="2">
        <path d="M40 60 Q75 40 110 60 L120 90 L130 260 H20 L30 90Z" fill="#C8A26B" />
        <path d="M40 60 Q75 80 110 60" fill="none" />
        <circle cx="200" cy="48" r="22" fill="#F8FAFC" />
        <path d="M168 76 H232 L262 160 L246 166 L228 120 L232 270 H206 L200 190 L194 270 H168 L172 120 L154 166 L138 160Z" fill="#F8FAFC" />
        <path d="M200 76 V180" stroke="#94A3B8" strokeWidth="3" />
        <path d="M296 70 H364 L388 170 L372 176 L358 130 L360 270 H300 L302 130 L288 176 L272 170Z" fill="#1E3A8A" />
        <path d="M300 200 H360 M300 214 H360" stroke="#E5E7EB" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Avental de raspa: solda e corte, contra fagulhas e calor', ponto: [75, 160], marca: [75, 285] },
      { nome: 'Macacão de proteção química com capuz: escolha pelo produto e pelo tipo de exposição', ponto: [200, 140], marca: [200, 290] },
      { nome: 'Vestimenta para arco elétrico ou antichama: o nível (ATPV) precisa bater com a análise de risco', ponto: [330, 140], marca: [330, 290] },
    ],
  },
  cinturao: {
    titulo: 'Cinturão de segurança tipo paraquedista',
    desenho: (
      <g>
        <path d="M150 30 Q200 10 250 30 L270 150 L262 260 H138 L130 150Z" fill="#E5E7EB" stroke="#9CA3AF" strokeWidth="2" />
        <g stroke="#F59E0B" strokeWidth="11" fill="none" strokeLinecap="round">
          <path d="M165 28 L170 200" /><path d="M235 28 L230 200" />
          <path d="M168 120 H232" />
          <path d="M170 200 Q200 215 230 200" />
          <path d="M170 200 Q140 240 160 270 Q190 268 196 222" /><path d="M230 200 Q260 240 240 270 Q210 268 204 222" />
        </g>
        <rect x="190" y="110" width="20" height="20" rx="3" fill="#475569" />
        <rect x="160" y="168" width="18" height="12" fill="#475569" /><rect x="222" y="168" width="18" height="12" fill="#475569" />
        <path d="M190 88 a10 12 0 1 0 20 0 a10 12 0 1 0 -20 0" fill="none" stroke="#475569" strokeWidth="5" />
        <rect x="300" y="40" width="80" height="100" rx="10" fill="#F8FAFC" stroke="#9CA3AF" strokeWidth="2" />
        <path d="M318 50 L330 130 M362 50 L350 130" stroke="#F59E0B" strokeWidth="8" />
        <path d="M330 72 a10 12 0 1 0 20 0 a10 12 0 1 0 -20 0" fill="none" stroke="#475569" strokeWidth="5" />
        <text x="340" y="156" textAnchor="middle" fontSize="13" fill="#475569">costas</text>
        <rect x="236" y="140" width="22" height="30" rx="3" fill="#fff" stroke={L} />
      </g>
    ),
    pecas: [
      { nome: 'Fitas dos ombros', ponto: [168, 50], marca: [100, 40] },
      { nome: 'Argola peitoral (frontal): para trava-quedas em linha vertical, quando o fabricante permitir', ponto: [200, 88], marca: [100, 90] },
      { nome: 'Fivela do peito: fecha e ajusta', ponto: [200, 120], marca: [100, 140] },
      { nome: 'Fitas das pernas: ajuste firme, cabe a mão espalmada', ponto: [160, 250], marca: [90, 270] },
      { nome: 'Fita subpélvica: segura o corpo sentado na hora da queda', ponto: [200, 210], marca: [260, 290] },
      { nome: 'Argola dorsal: ponto principal para o talabarte de retenção de queda', ponto: [340, 72], marca: [392, 30] },
      { nome: 'Etiqueta: CA, data de fabricação e instruções. Sem etiqueta legível, não use', ponto: [247, 155], marca: [300, 200] },
    ],
  },

  'riscos-queda': {
    titulo: 'Onde a queda acontece',
    desenho: (
      <g>
        <Pontas />
        <path d="M0 280 H400" stroke={L} strokeWidth="3" />
        <rect x="20" y="120" width="170" height="160" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <rect x="20" y="112" width="170" height="10" fill="#94A3B8" />
        <path d="M60 112 h40" stroke="#475569" strokeWidth="10" />
        <path d="M70 116 h20" stroke="#111827" strokeWidth="6" />
        <Boneco x={170} y={112} s={0.7} />
        <path d="M220 170 L300 120 L380 170Z" fill="#B45309" stroke={L} strokeWidth="2" />
        <path d="M300 120 L300 170 M260 145 L300 170 M340 145 L300 170" stroke="#7C2D12" strokeWidth="1.5" />
        <rect x="230" y="170" width="140" height="110" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <path d="M316 140 l14 10 -6 6 z" fill="#fff" stroke="#DC2626" strokeWidth="2" />
        <Escada pe={[200, 278]} topo={[240, 175]} degraus={6} />
        <path d="M125 112 l10 -14" stroke="#64748B" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Beirada de laje ou telhado sem guarda-corpo', ponto: [188, 116], marca: [215, 70] },
      { nome: 'Abertura no piso sem tampa ou proteção', ponto: [80, 114], marca: [60, 70] },
      { nome: 'Telha ou forro frágil: não aguenta o peso da pessoa', ponto: [323, 148], marca: [360, 100] },
      { nome: 'Escada mal apoiada, curta ou sem amarração', ponto: [222, 220], marca: [270, 250] },
      { nome: 'Material solto na beirada: pode cair em quem passa', ponto: [130, 104], marca: [130, 60] },
    ],
  },
  'guarda-corpo': {
    titulo: 'Guarda-corpo com rodapé (NR-18, item 18.9.4.2)',
    desenho: (
      <g>
        <rect x="20" y="230" width="300" height="24" fill="#94A3B8" stroke={L} strokeWidth="2" />
        <path d="M320 230 V290" stroke={L} strokeWidth="2" strokeDasharray="5 5" />
        {[40, 140, 240].map((x) => <rect key={x} x={x} y="80" width="10" height="150" fill="#475569" />)}
        <rect x="30" y="80" width="230" height="9" fill="#F59E0B" stroke={L} />
        <rect x="30" y="150" width="230" height="8" fill="#F59E0B" stroke={L} />
        <rect x="30" y="212" width="230" height="18" fill="#FACC15" stroke={L} />
        <g stroke="#94A3B8" strokeWidth="1"><path d="M55 92 L130 210 M80 92 L135 175 M155 92 L230 210 M180 92 L235 175" /></g>
        <path d="M290 84 V230 M282 84 H298 M282 230 H298" stroke="#0E4A5B" strokeWidth="2" />
        <text x="300" y="160" fontSize="14" fontWeight="700" fill="#0E4A5B">1,20 m</text>
        <path d="M272 154 V230" stroke="#0E4A5B" strokeWidth="2" strokeDasharray="4 3" />
        <text x="226" y="196" fontSize="13" fontWeight="700" fill="#0E4A5B" textAnchor="end">0,70 m</text>
        <text x="350" y="226" fontSize="13" fontWeight="700" fill="#0E4A5B">0,15 m</text>
        <path d="M262 221 H345" stroke="#0E4A5B" strokeWidth="1.5" />
      </g>
    ),
    pecas: [
      { nome: 'Travessão superior a 1,20 m do piso', ponto: [150, 84], marca: [150, 40] },
      { nome: 'Travessão intermediário a 0,70 m', ponto: [110, 154], marca: [100, 120] },
      { nome: 'Rodapé de pelo menos 0,15 m: segura ferramenta e material', ponto: [100, 221], marca: [70, 280] },
      { nome: 'Tela ou fechamento entre os travessões, quando houver risco de queda de material', ponto: [95, 120], marca: [30, 40] },
      { nome: 'Montantes firmes, fixados na estrutura', ponto: [45, 190], marca: [15, 190] },
    ],
  },
  'spiq-tipos': {
    titulo: 'Tipos de proteção individual contra quedas (35.6.4)',
    desenho: (
      <g>
        <path d="M10 200 H120" stroke={L} strokeWidth="4" /><path d="M120 200 V290" stroke="#DC2626" strokeWidth="2" strokeDasharray="5 4" />
        <circle cx="20" cy="194" r="5" fill="#475569" />
        <Boneco x={80} y={200} s={0.65} />
        <path d="M20 194 Q50 170 80 142" stroke="#1E3A8A" strokeWidth="3" fill="none" />
        <path d="M140 270 H250" stroke={L} strokeWidth="4" /><path d="M150 40 H260" stroke="#475569" strokeWidth="8" />
        <Boneco x={215} y={270} s={0.65} />
        <path d="M200 44 L215 211" stroke="#1E3A8A" strokeWidth="3" />
        <rect x="204" y="110" width="16" height="30" rx="4" fill="#1E3A8A" />
        <rect x="320" y="30" width="18" height="260" fill="#A16207" stroke={L} />
        <Boneco x={300} y={260} s={0.65} girar={14} />
        <path d="M296 202 Q330 196 340 214" stroke="#1E3A8A" strokeWidth="4" fill="none" />
        <path d="M296 206 Q310 222 322 212" stroke="#1E3A8A" strokeWidth="4" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Restrição de movimentação: o talabarte é curto e não deixa chegar à beirada', ponto: [50, 172], marca: [40, 100] },
      { nome: 'Retenção de queda: se cair, o sistema segura e o absorvedor reduz o tranco', ponto: [212, 125], marca: [170, 100] },
      { nome: 'Posicionamento: a pessoa fica apoiada no talabarte com as mãos livres; precisa de retenção junto se houver risco de queda', ponto: [330, 205], marca: [375, 150] },
    ],
  },
  talabartes: {
    titulo: 'Talabarte simples e duplo (em Y)',
    desenho: (
      <g>
        <Mosq x={80} y={40} />
        <path d="M80 70 V120" stroke="#F59E0B" strokeWidth="7" />
        <Absorvedor x={80} y={120} />
        <path d="M80 170 V225" stroke="#F59E0B" strokeWidth="7" />
        <Mosq x={80} y={255} />
        <path d="M200 40 q-20 0 -20 22 v10 M200 40 q22 0 22 26 l-6 4" stroke="#64748B" strokeWidth="7" fill="none" />
        <path d="M340 40 q-20 0 -20 22 v10 M340 40 q22 0 22 26 l-6 4" stroke="#64748B" strokeWidth="7" fill="none" />
        <path d="M184 80 L262 190 M330 80 L278 190" stroke="#F59E0B" strokeWidth="7" />
        <Absorvedor x={270} y={185} />
        <path d="M270 235 V250" stroke="#F59E0B" strokeWidth="7" />
        <Mosq x={270} y={270} s={0.9} />
      </g>
    ),
    pecas: [
      { nome: 'Conector (mosquetão) com trava', ponto: [90, 40], marca: [140, 30] },
      { nome: 'Fita ou corda do talabarte: sem nó, sem emenda e sem ligar um talabarte no outro (35.6.11.1.1)', ponto: [80, 95], marca: [20, 95] },
      { nome: 'Absorvedor de energia: abre na queda e reduz o tranco no corpo', ponto: [95, 145], marca: [150, 150] },
      { nome: 'Talabarte duplo: muda de ponto sempre com um gancho preso', ponto: [222, 130], marca: [190, 175] },
      { nome: 'Gancho de abertura grande, para estruturas maiores', ponto: [340, 42], marca: [390, 90] },
      { nome: 'Ponta que vai na argola do cinturão indicada pelo fabricante', ponto: [270, 280], marca: [330, 285] },
    ],
  },
  'trava-quedas': {
    titulo: 'Trava-quedas retrátil e trava-quedas em linha vertical',
    desenho: (
      <g>
        <path d="M20 30 H180" stroke="#475569" strokeWidth="10" />
        <circle cx="100" cy="62" r="24" fill="#DC2626" stroke={L} strokeWidth="2" /><circle cx="100" cy="62" r="8" fill="#FCA5A5" />
        <path d="M100 38 V30" stroke={L} strokeWidth="4" />
        <path d="M100 86 L110 180" stroke="#64748B" strokeWidth="3" />
        <Boneco x={112} y={285} s={0.85} />
        <path d="M250 22 H350" stroke="#475569" strokeWidth="10" />
        <path d="M300 26 V270" stroke="#1E3A8A" strokeWidth="5" />
        <rect x="290" y="262" width="20" height="18" fill="#475569" />
        <rect x="291" y="140" width="18" height="34" rx="5" fill="#F59E0B" stroke={L} strokeWidth="2" />
        <path d="M309 157 Q322 168 318 186" stroke="#64748B" strokeWidth="3" fill="none" />
        <Boneco x={320} y={285} s={0.85} />
      </g>
    ),
    pecas: [
      { nome: 'Trava-quedas retrátil: o cabo acompanha o movimento e trava num tranco', ponto: [100, 62], marca: [180, 80] },
      { nome: 'Ancoragem sempre acima do trabalhador', ponto: [60, 30], marca: [30, 80] },
      { nome: 'Cabo ou fita que recolhe sozinho', ponto: [105, 130], marca: [40, 150] },
      { nome: 'Linha de vida vertical (corda ou cabo) com peso ou tensão embaixo', ponto: [300, 230], marca: [370, 230] },
      { nome: 'Trava-quedas deslizante: sobe junto e trava na queda; só na corda indicada pelo fabricante', ponto: [300, 157], marca: [250, 120] },
      { nome: 'Extensor curto até a argola do cinturão', ponto: [318, 180], marca: [372, 160] },
    ],
  },
  'linha-horizontal': {
    titulo: 'Linha de vida horizontal',
    desenho: (
      <g>
        <path d="M0 250 H400" stroke={L} strokeWidth="4" />
        <rect x="30" y="140" width="14" height="110" fill="#475569" /><rect x="356" y="140" width="14" height="110" fill="#475569" />
        <path d="M44 148 H356" stroke="#94A3B8" strokeWidth="4" />
        <rect x="64" y="141" width="34" height="14" rx="4" fill="#F59E0B" stroke={L} />
        <rect x="300" y="140" width="40" height="16" rx="4" fill="#1E3A8A" stroke={L} />
        <Boneco x={200} y={250} s={0.85} />
        <path d="M200 173 L206 150" stroke="#1E3A8A" strokeWidth="3" />
        <circle cx="206" cy="148" r="6" fill="none" stroke="#64748B" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Ancoragens das pontas: projetadas e instaladas por profissional', ponto: [37, 190], marca: [37, 100] },
      { nome: 'Cabo de aço ou fita da linha', ponto: [250, 148], marca: [250, 100] },
      { nome: 'Tensor: deixa a linha com a tensão do projeto', ponto: [81, 148], marca: [110, 100] },
      { nome: 'Absorvedor da linha, quando o projeto prevê', ponto: [320, 148], marca: [330, 100] },
      { nome: 'Talabarte do trabalhador correndo na linha', ponto: [204, 160], marca: [270, 200] },
    ],
  },
  ancoragem: {
    titulo: 'Pontos e dispositivos de ancoragem (Anexo II)',
    desenho: (
      <g>
        <path d="M10 60 H230" stroke="#475569" strokeWidth="26" />
        <path d="M100 47 q-18 13 0 26 q18 -13 0 -26" stroke="#F59E0B" strokeWidth="7" fill="none" />
        <path d="M100 73 V100" stroke="#F59E0B" strokeWidth="7" />
        <circle cx="100" cy="110" r="10" fill="none" stroke="#64748B" strokeWidth="5" />
        <rect x="280" y="20" width="110" height="270" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <rect x="270" y="120" width="12" height="22" fill="#64748B" />
        <circle cx="258" cy="131" r="13" fill="none" stroke="#64748B" strokeWidth="6" />
        <rect x="300" y="170" width="70" height="44" rx="4" fill="#fff" stroke={L} />
        <path d="M308 184 h54 M308 196 h40" stroke="#94A3B8" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Ancoragem estrutural: viga ou estrutura que aguenta a carga, avaliada por profissional', ponto: [180, 60], marca: [180, 120] },
      { nome: 'Fita de ancoragem: dispositivo portátil passado em volta da estrutura', ponto: [100, 85], marca: [40, 140] },
      { nome: 'Olhal fixo: dispositivo de ancoragem instalado na parede ou laje', ponto: [258, 131], marca: [220, 200] },
      { nome: 'Identificação e registro de inspeção: inicial e no máximo a cada 12 meses', ponto: [335, 192], marca: [335, 260] },
    ],
  },
  'mosquetao-certo': {
    titulo: 'Conector usado do jeito certo', tom: 'certo',
    desenho: (<g><Pontas /><Mosq x={200} y={150} s={3} /><Seta d="M200 30 V48" cor="#10B981" /><Seta d="M200 270 V252" cor="#10B981" /></g>),
    pecas: [
      { nome: 'Força no sentido do corpo (eixo maior)', ponto: [200, 52], marca: [130, 40] },
      { nome: 'Gatilho fechado e trava rosqueada ou automática', ponto: [236, 190], marca: [300, 200] },
    ],
  },
  'mosquetao-errado': {
    titulo: 'Conector usado do jeito errado', tom: 'errado',
    desenho: (<g><Pontas /><Mosq x={200} y={150} s={3} aberto /><Seta d="M90 150 H150" cor="#DC2626" /><Seta d="M320 150 H260" cor="#DC2626" /></g>),
    pecas: [
      { nome: 'Força atravessada no corpo: a resistência cai muito', ponto: [150, 150], marca: [110, 90] },
      { nome: 'Gatilho aberto ou sem trava', ponto: [222, 140], marca: [300, 70] },
    ],
  },
  zlq: {
    titulo: 'Zona livre de queda (ZLQ)',
    desenho: (
      <g>
        <Pontas />
        <path d="M20 40 H160" stroke="#475569" strokeWidth="10" />
        <path d="M0 140 H120" stroke={L} strokeWidth="4" />
        <circle cx="100" cy="45" r="5" fill="#111827" />
        <Boneco x={70} y={140} s={0.8} />
        <path d="M100 45 L120 120 L130 200" stroke="#1E3A8A" strokeWidth="2.5" strokeDasharray="5 4" fill="none" />
        <Boneco x={135} y={280} s={0.8} cor="#64748B" />
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        <g stroke="#0E4A5B" strokeWidth="2">
          <path d="M230 45 V110 M222 45 H238 M222 110 H238" />
          <path d="M230 110 V160 M222 160 H238" />
          <path d="M230 160 V250 M222 250 H238" />
          <path d="M230 250 V290 M222 290 H238" />
          <path d="M300 45 V290" strokeDasharray="4 3" />
        </g>
        <text x="308" y="175" fontSize="14" fontWeight="700" fill="#0E4A5B">ZLQ</text>
      </g>
    ),
    pecas: [
      { nome: 'Comprimento do talabarte', ponto: [230, 78], marca: [265, 78] },
      { nome: 'Abertura do absorvedor de energia (dado do fabricante)', ponto: [230, 135], marca: [265, 135] },
      { nome: 'Altura da pessoa, da argola até os pés', ponto: [230, 205], marca: [265, 205] },
      { nome: 'Margem de segurança até o chão ou obstáculo', ponto: [230, 270], marca: [265, 270] },
      { nome: 'Se o espaço abaixo for menor que a ZLQ, a pessoa bate no chão mesmo usando cinto', ponto: [130, 200], marca: [60, 230] },
    ],
  },
  'fator-queda': {
    titulo: 'Fator de queda: onde fica a ancoragem',
    desenho: (
      <g>
        <path d="M0 270 H400" stroke={L} strokeWidth="4" />
        {[70, 200, 330].map((x, i) => (
          <g key={x}>
            <rect x={x + 26} y="40" width="10" height="230" fill="#CBD5E1" />
            <Boneco x={x} y={270} s={0.95} />
            <circle cx={x + 31} cy={[60, 184, 262][i]} r="6" fill="#111827" />
            <path d={`M${x} 184 Q${x + 18} ${[110, 190, 236][i]} ${x + 31} ${[60, 184, 262][i]}`} stroke="#1E3A8A" strokeWidth="3" fill="none" />
            <text x={x} y="30" textAnchor="middle" fontSize="15" fontWeight="800" fill={['#10B981', '#D97706', '#DC2626'][i]}>{['Fator 0', 'Fator 1', 'Fator 2'][i]}</text>
          </g>
        ))}
      </g>
    ),
    pecas: [
      { nome: 'Ancoragem acima da cabeça: a queda é mínima. É o melhor', ponto: [101, 60], marca: [140, 80] },
      { nome: 'Ancoragem na altura da argola das costas: queda maior', ponto: [231, 184], marca: [270, 150] },
      { nome: 'Ancoragem no pé: a queda dobra e o tranco é o maior. Evite', ponto: [361, 262], marca: [380, 210] },
    ],
  },
  'escada-certo': {
    titulo: 'Escada de encosto bem usada', tom: 'certo',
    desenho: (
      <g>
        <rect x="240" y="80" width="150" height="210" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M150 290 H400" stroke={L} strokeWidth="4" />
        <path d="M240 80 H400" stroke="#475569" strokeWidth="6" />
        <Escada pe={[180, 288]} topo={[236, 30]} degraus={12} />
        <path d="M222 78 l18 6" stroke="#475569" strokeWidth="4" />
        <Boneco cinto={false} x={205} y={190} s={0.75} girar={-12} />
        <path d="M150 290 V230 M150 290 H180" stroke="#0E4A5B" strokeWidth="2" strokeDasharray="4 3" />
      </g>
    ),
    pecas: [
      { nome: 'Passa 1 m acima do ponto de desembarque', ponto: [232, 50], marca: [180, 40] },
      { nome: 'Amarrada ou travada no topo', ponto: [232, 80], marca: [170, 110] },
      { nome: 'Três pontos de contato ao subir e descer', ponto: [200, 135], marca: [120, 150] },
      { nome: 'Pés em piso firme, com sapatas; inclinação de mais ou menos 1 para 4', ponto: [180, 286], marca: [100, 260] },
    ],
  },
  'escada-errado': {
    titulo: 'Escada de encosto mal usada', tom: 'errado',
    desenho: (
      <g>
        <rect x="260" y="80" width="130" height="210" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M60 290 H400" stroke={L} strokeWidth="4" />
        <Escada pe={[90, 288]} topo={[250, 110]} degraus={10} />
        <rect x="80" y="276" width="24" height="12" fill="#A16207" />
        <Boneco cinto={false} x={210} y={160} s={0.75} girar={-20} />
        <rect x="215" y="62" width="40" height="28" fill="#94A3B8" stroke={L} />
      </g>
    ),
    pecas: [
      { nome: 'Curta: não passa do ponto de desembarque', ponto: [250, 110], marca: [300, 40] },
      { nome: 'Deitada demais: escorrega na base', ponto: [150, 225], marca: [120, 160] },
      { nome: 'Calçada com tábua ou tijolo', ponto: [92, 282], marca: [40, 240] },
      { nome: 'Subindo com as mãos ocupadas', ponto: [232, 76], marca: [180, 40] },
    ],
  },

  'andaime-fachadeiro': {
    titulo: 'Andaime fachadeiro',
    desenho: (
      <g>
        <rect x="300" y="10" width="100" height="280" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        {[60, 160].map((x) => <g key={x}><path d={`M${x} 270 V40 M${x + 80} 270 V40`} stroke="#475569" strokeWidth="6" /></g>)}
        {[270, 190, 110, 40].map((y) => <path key={y} d={`M56 ${y} H244`} stroke="#475569" strokeWidth="5" />)}
        {[190, 110, 40].map((y) => <rect key={y} x="56" y={y - 8} width="188" height="8" fill="#94A3B8" />)}
        <path d="M60 270 L140 190 M160 190 L240 110" stroke="#64748B" strokeWidth="3" />
        <path d="M56 12 H244 M56 26 H244" stroke="#F59E0B" strokeWidth="4" />
        <path d="M60 40 V8 M140 40 V8 M160 40 V8 M240 40 V8" stroke="#475569" strokeWidth="4" />
        <rect x="56" y="22" width="188" height="10" fill="#FACC15" />
        <path d="M240 150 H300 M240 70 H300" stroke="#DC2626" strokeWidth="4" />
        {[60, 140, 160, 240].map((x) => <g key={x}><rect x={x - 10} y="276" width="20" height="8" fill="#334155" /><path d={`M${x} 270 V276`} stroke="#334155" strokeWidth="4" /></g>)}
      </g>
    ),
    pecas: [
      { nome: 'Quadros (montantes) prumados e travados', ponto: [60, 150], marca: [25, 150] },
      { nome: 'Piso metálico completo, travado, sem vão', ponto: [150, 104], marca: [150, 140] },
      { nome: 'Guarda-corpo e rodapé em todo o perímetro, menos na face de trabalho (18.12.1)', ponto: [100, 18], marca: [30, 60] },
      { nome: 'Diagonais (contraventamento)', ponto: [200, 150], marca: [200, 230] },
      { nome: 'Amarração na fachada, conforme projeto', ponto: [270, 150], marca: [270, 210] },
      { nome: 'Base ajustável ou sapata em piso firme e nivelado', ponto: [140, 280], marca: [100, 245] },
    ],
  },
  'andaime-multidirecional': {
    titulo: 'Andaime multidirecional (Portaria MTE 836/2026)',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        {[80, 200, 320].map((x) => <path key={x} d={`M${x} 280 V20`} stroke="#475569" strokeWidth="7" />)}
        {[80, 200, 320].map((x) => [250, 170, 90].map((y) => <circle key={x + '-' + y} cx={x} cy={y} r="9" fill="#F59E0B" stroke={L} strokeWidth="1.5" />))}
        {[250, 170, 90].map((y) => <path key={y} d={`M80 ${y} H320`} stroke="#64748B" strokeWidth="5" />)}
        <rect x="76" y="82" width="248" height="8" fill="#94A3B8" />
        <path d="M80 250 L200 170 M200 250 L320 170" stroke="#64748B" strokeWidth="3" />
        <path d="M80 30 H320" stroke="#F59E0B" strokeWidth="5" /><path d="M80 58 H320" stroke="#F59E0B" strokeWidth="5" />
        <rect x="76" y="70" width="248" height="12" fill="#FACC15" />
        <path d="M350 30 V90 M342 30 H358 M342 90 H358" stroke="#0E4A5B" strokeWidth="2" />
        <text x="362" y="64" fontSize="12" fontWeight="700" fill="#0E4A5B">1,0 a</text>
        <text x="362" y="78" fontSize="12" fontWeight="700" fill="#0E4A5B">1,20 m</text>
      </g>
    ),
    pecas: [
      { nome: 'Montante (poste vertical)', ponto: [80, 130], marca: [40, 130] },
      { nome: 'Roseta: nó onde se encaixam as outras peças', ponto: [200, 170], marca: [240, 210] },
      { nome: 'Horizontal (travessa)', ponto: [140, 250], marca: [140, 280] },
      { nome: 'Diagonal: trava o conjunto', ponto: [260, 210], marca: [300, 240] },
      { nome: 'Guarda-corpo: travessão superior de 1,0 a 1,20 m, intermediário a meia altura', ponto: [150, 30], marca: [150, 12] },
      { nome: 'Rodapé de no mínimo 0,15 m', ponto: [260, 76], marca: [260, 125] },
    ],
  },
  balancim: {
    titulo: 'Andaime suspenso (balancim)',
    desenho: (
      <g>
        <rect x="0" y="0" width="70" height="300" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <path d="M60 18 H260" stroke="#475569" strokeWidth="10" />
        <rect x="236" y="8" width="30" height="22" fill="#64748B" />
        <path d="M110 22 V190 M230 22 V190" stroke="#94A3B8" strokeWidth="3" />
        <path d="M300 18 V280" stroke="#1E3A8A" strokeWidth="3" />
        <rect x="290" y="8" width="20" height="14" fill="#475569" />
        <rect x="90" y="190" width="160" height="12" fill="#94A3B8" stroke={L} />
        <path d="M90 150 H250 M90 170 H250 M90 150 V202 M250 150 V202" stroke="#F59E0B" strokeWidth="4" />
        <rect x="95" y="180" width="26" height="22" fill="#334155" /><rect x="219" y="180" width="26" height="22" fill="#334155" />
        <Boneco x={170} y={190} s={0.75} />
        <path d="M170 123 Q240 100 300 115" stroke="#64748B" strokeWidth="2.5" fill="none" />
        <rect x="294" y="105" width="12" height="20" rx="3" fill="#F59E0B" />
      </g>
    ),
    pecas: [
      { nome: 'Viga ou dispositivo de sustentação no topo, conforme projeto', ponto: [160, 18], marca: [160, 50] },
      { nome: 'Cabos de aço de sustentação', ponto: [110, 90], marca: [130, 70] },
      { nome: 'Guincho ou talha com trava', ponto: [108, 190], marca: [70, 240] },
      { nome: 'Plataforma com guarda-corpo e largura útil de no mínimo 0,65 m', ponto: [170, 202], marca: [170, 250] },
      { nome: 'Linha de vida vertical presa em estrutura independente do andaime', ponto: [300, 200], marca: [350, 200] },
      { nome: 'Trava-quedas ligado ao cinturão do trabalhador', ponto: [300, 115], marca: [355, 80] },
    ],
  },
  'protecao-periferia': {
    titulo: 'Proteção da periferia e contra queda de materiais',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        <rect x="120" y="40" width="200" height="250" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        {[100, 160, 220].map((y) => <rect key={y} x="120" y={y} width="200" height="8" fill="#94A3B8" />)}
        {[100, 160, 220].map((y) => <path key={y} d={`M320 ${y} V${y - 38} M320 ${y - 36} H340 M320 ${y - 18} H340`} stroke="#F59E0B" strokeWidth="4" />)}
        <path d="M340 40 V230" stroke="#16A34A" strokeWidth="2" strokeDasharray="3 3" />
        <rect x="336" y="40" width="10" height="190" fill="#16A34A" opacity="0.25" />
        <path d="M120 228 L60 205 L56 214 L120 238" fill="#64748B" stroke={L} strokeWidth="1.5" />
        <path d="M20 290 V250 M80 290 V250 M20 255 H80" stroke="#DC2626" strokeWidth="3" strokeDasharray="6 4" />
      </g>
    ),
    pecas: [
      { nome: 'Guarda-corpo e rodapé em toda a periferia, desde a primeira laje', ponto: [330, 80], marca: [375, 70] },
      { nome: 'Tela na fachada: segura material pequeno', ponto: [341, 180], marca: [380, 180] },
      { nome: 'Plataforma de proteção (bandeja): segura o que cair', ponto: [80, 210], marca: [50, 170] },
      { nome: 'Área de baixo isolada e sinalizada', ponto: [50, 255], marca: [50, 280 - 60] },
    ],
  },
  'escada-coletiva': {
    titulo: 'Escada de acesso coletiva (18.8)',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${60 + i * 34} ${290 - i * 26} h34 v-26`} stroke="#475569" strokeWidth="4" fill="none" />)}
        <rect x="332" y="82" width="68" height="8" fill="#94A3B8" />
        <path d="M70 230 L340 30" stroke="#F59E0B" strokeWidth="5" />
        {[70, 160, 250, 340].map((x, i) => <path key={x} d={`M${x} ${[230, 163, 97, 30][i]} V${[290, 238, 186, 82][i]}`} stroke="#F59E0B" strokeWidth="3" />)}
        <path d="M60 290 V264 M52 264 H68 M52 290 H68" stroke="#0E4A5B" strokeWidth="2" />
      </g>
    ),
    pecas: [
      { nome: 'Degraus iguais, com no máximo 0,20 m de altura', ponto: [60, 277], marca: [25, 240] },
      { nome: 'Largura de no mínimo 0,80 m', ponto: [180, 212], marca: [210, 260] },
      { nome: 'Corrimão e guarda-corpo dos lados abertos', ponto: [200, 135], marca: [150, 100] },
      { nome: 'Patamar a cada 2,90 m de altura, no máximo', ponto: [360, 86], marca: [370, 140] },
      { nome: 'Escada ou rampa sempre que o desnível passar de 0,40 m', ponto: [94, 278], marca: [120, 220 + 40] },
    ],
  },
  escavacao: {
    titulo: 'Escavação e vala',
    desenho: (
      <g>
        <path d="M0 80 H120 L120 280 H280 L280 80 H400" fill="none" stroke={L} strokeWidth="3" />
        <path d="M0 80 H120 V280 H0Z M280 80 H400 V280 H280Z" fill="#C2A178" />
        <rect x="120" y="80" width="10" height="200" fill="#92400E" /><rect x="270" y="80" width="10" height="200" fill="#92400E" />
        {[120, 180, 240].map((y) => <path key={y} d={`M130 ${y} H270`} stroke="#475569" strokeWidth="6" />)}
        <path d="M330 80 Q360 40 395 80Z" fill="#A16207" />
        <path d="M280 72 H330" stroke="#0E4A5B" strokeWidth="2" />
        <text x="290" y="66" fontSize="12" fontWeight="700" fill="#0E4A5B">1 m livre</text>
        <Escada pe={[160, 278]} topo={[175, 60]} degraus={9} />
        <Boneco cinto={false} x={230} y={280} s={0.7} />
      </g>
    ),
    pecas: [
      { nome: 'Acima de 1,25 m: só com liberação de profissional habilitado (18.7.2.3)', ponto: [125, 200], marca: [60, 200] },
      { nome: 'Escoramento ou talude conforme o projeto, inspecionado todo dia', ponto: [200, 120], marca: [220, 40] },
      { nome: 'Faixa de pelo menos 1 m na borda sem terra, material ou máquina (18.7.2.7)', ponto: [305, 76], marca: [330, 130] },
      { nome: 'Terra retirada longe da borda', ponto: [360, 65], marca: [380, 30] },
      { nome: 'Escada perto de quem trabalha, para sair rápido', ponto: [168, 170], marca: [60, 130] },
    ],
  },
  escoramento: {
    titulo: 'Formas e escoramento de laje',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        <rect x="30" y="50" width="340" height="20" fill="#CBD5E1" stroke={L} />
        <rect x="30" y="70" width="340" height="10" fill="#B45309" />
        {[60, 160, 260, 350].map((x) => <rect key={x} x={x - 5} y="80" width="10" height="14" fill="#7C2D12" />)}
        <path d="M30 98 H370" stroke="#7C2D12" strokeWidth="8" />
        {[60, 160, 260, 350].map((x) => <g key={x}><path d={`M${x} 102 V280`} stroke="#475569" strokeWidth="7" /><path d={`M${x - 12} 284 H${x + 12}`} stroke="#334155" strokeWidth="6" /><path d={`M${x - 8} 190 H${x + 8}`} stroke="#F59E0B" strokeWidth="6" /></g>)}
        <path d="M60 260 L160 140 M160 260 L260 140" stroke="#94A3B8" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Assoalho (forma) onde vai o concreto', ponto: [200, 75], marca: [200, 25] },
      { nome: 'Vigas e longarinas que distribuem o peso', ponto: [120, 98], marca: [110, 130] },
      { nome: 'Escoras (metálicas ou de madeira), no espaçamento do projeto', ponto: [260, 230], marca: [310, 240] },
      { nome: 'Regulagem e pino travados', ponto: [160, 190], marca: [210, 170] },
      { nome: 'Contraventamento: impede que as escoras tombem', ponto: [110, 200], marca: [30, 180] },
      { nome: 'Base firme e nivelada; nada de escora em cima de tijolo', ponto: [350, 284], marca: [385, 250] },
    ],
  },

  empilhadeira: {
    titulo: 'Empilhadeira: as partes',
    desenho: (<g><path d="M0 290 H400" stroke={L} strokeWidth="4" /><Empilhadeira x={150} y={290} carga="nenhuma" /></g>),
    pecas: [
      { nome: 'Garfos: sempre por inteiro debaixo da carga', ponto: [130, 250], marca: [90, 210] },
      { nome: 'Torre (mastro) com correntes de elevação', ponto: [179, 150], marca: [120, 120] },
      { nome: 'Protetor do operador (teto)', ponto: [245, 120], marca: [245, 70] },
      { nome: 'Contrapeso: equilibra a carga; nunca ponha peso extra', ponto: [315, 220], marca: [370, 190] },
      { nome: 'Plaqueta de capacidade (11.1.3.2)', ponto: [235, 220], marca: [235, 270 + 10] },
      { nome: 'Cinto de segurança do operador', ponto: [265, 172], marca: [330, 130] },
      { nome: 'Buzina e sinal luminoso (11.1.7)', ponto: [265, 165], marca: [300, 40] },
    ],
  },
  'carga-certo': {
    titulo: 'Carga baixa e garfos inteiros', tom: 'certo',
    desenho: (<g><path d="M0 290 H400" stroke={L} strokeWidth="4" /><Empilhadeira x={170} y={290} carga="baixa" /></g>),
    pecas: [
      { nome: 'Carga a uns 15 cm do chão ao circular, com a torre inclinada para trás', ponto: [150, 240], marca: [80, 160] },
      { nome: 'Peso dentro da plaqueta e com o centro de carga indicado', ponto: [240, 220], marca: [300, 280] },
    ],
  },
  'carga-errado': {
    titulo: 'Carga alta circulando', tom: 'errado',
    desenho: (<g><path d="M0 290 H400" stroke={L} strokeWidth="4" /><Empilhadeira x={170} y={290} carga="alta" /></g>),
    pecas: [
      { nome: 'Carga levantada em movimento: a empilhadeira tomba na curva ou na frenagem', ponto: [150, 120], marca: [70, 60] },
      { nome: 'Ninguém debaixo da carga nem dos garfos', ponto: [140, 230], marca: [60, 250] },
    ],
  },
  'ponte-rolante': {
    titulo: 'Ponte rolante',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        <rect x="20" y="40" width="16" height="250" fill="#94A3B8" /><rect x="364" y="40" width="16" height="250" fill="#94A3B8" />
        <rect x="14" y="56" width="372" height="10" fill="#64748B" />
        <rect x="30" y="66" width="340" height="24" fill="#F59E0B" stroke={L} strokeWidth="2" />
        <text x="120" y="83" fontSize="12" fontWeight="800" fill={L}>CAPACIDADE 5 t</text>
        <rect x="220" y="90" width="50" height="26" fill="#334155" />
        <path d="M245 116 V200" stroke="#94A3B8" strokeWidth="3" />
        <path d="M245 200 q-12 0 -12 14 q0 16 14 16 q12 0 12 -10" stroke="#475569" strokeWidth="6" fill="none" />
        <path d="M246 206 l12 10" stroke="#DC2626" strokeWidth="3" />
        <path d="M200 116 Q190 180 196 220" stroke="#111827" strokeWidth="2" />
        <rect x="186" y="220" width="20" height="36" rx="4" fill="#FACC15" stroke={L} />
        <circle cx="196" cy="230" r="4" fill="#DC2626" />
        <rect x="358" y="74" width="10" height="10" fill="#DC2626" />
      </g>
    ),
    pecas: [
      { nome: 'Caminho de rolamento: trilhos nas vigas laterais', ponto: [60, 61], marca: [60, 30] },
      { nome: 'Ponte (viga principal) com a capacidade escrita', ponto: [140, 78], marca: [120, 130] },
      { nome: 'Carro (trole) com a talha', ponto: [245, 103], marca: [310, 130] },
      { nome: 'Gancho com trava de segurança', ponto: [252, 212], marca: [310, 230] },
      { nome: 'Botoeira com botão de emergência', ponto: [196, 238], marca: [130, 250] },
      { nome: 'Fim de curso: limita o movimento', ponto: [363, 79], marca: [340, 30] },
    ],
  },
  talha: {
    titulo: 'Talha manual de corrente',
    desenho: (
      <g>
        <path d="M100 20 H300" stroke="#475569" strokeWidth="12" />
        <path d="M200 26 q-10 0 -10 12 q0 12 10 12" stroke="#475569" strokeWidth="6" fill="none" />
        <rect x="165" y="50" width="70" height="60" rx="10" fill="#DC2626" stroke={L} strokeWidth="2" />
        <circle cx="200" cy="80" r="16" fill="#991B1B" />
        <path d="M188 110 V220" stroke="#64748B" strokeWidth="5" strokeDasharray="6 3" />
        <path d="M230 105 Q260 190 236 260 M244 105 Q280 190 252 260" stroke="#94A3B8" strokeWidth="3" strokeDasharray="5 3" fill="none" />
        <path d="M188 220 q-12 0 -12 14 q0 16 14 16 q12 0 12 -10" stroke="#475569" strokeWidth="6" fill="none" />
        <path d="M189 226 l12 10" stroke="#FACC15" strokeWidth="3" />
        <rect x="150" y="250" width="80" height="40" fill="#C8A26B" stroke={L} />
      </g>
    ),
    pecas: [
      { nome: 'Gancho superior em ponto de suspensão aprovado', ponto: [195, 40], marca: [130, 50] },
      { nome: 'Corpo com a capacidade gravada', ponto: [220, 70], marca: [290, 70] },
      { nome: 'Corrente de carga', ponto: [188, 170], marca: [120, 160] },
      { nome: 'Corrente de manobra: puxe de lado, nunca debaixo da carga', ponto: [262, 190], marca: [330, 190] },
      { nome: 'Gancho inferior com trava', ponto: [195, 232], marca: [120, 240] },
    ],
  },
  guindastes: {
    titulo: 'Guindauto (munck) e guindaste móvel',
    desenho: (
      <g>
        <path d="M0 280 H400" stroke={L} strokeWidth="4" />
        <rect x="10" y="215" width="150" height="40" fill="#2563EB" stroke={L} /><rect x="130" y="185" width="40" height="45" fill="#1D4ED8" stroke={L} />
        <circle cx="40" cy="262" r="14" fill="#111827" /><circle cx="140" cy="262" r="14" fill="#111827" />
        <rect x="104" y="170" width="20" height="45" fill="#F59E0B" stroke={L} />
        <path d="M114 175 L40 90" stroke="#F59E0B" strokeWidth="12" strokeLinecap="round" />
        <path d="M40 90 V180" stroke="#94A3B8" strokeWidth="2" /><path d="M40 180 q-8 0 -8 9 q0 10 9 10 q8 0 8 -6" stroke="#475569" strokeWidth="4" fill="none" />
        <path d="M100 250 V276 M84 276 H116" stroke="#334155" strokeWidth="6" /><rect x="80" y="276" width="40" height="5" fill="#A16207" />
        <rect x="220" y="215" width="170" height="40" fill="#F59E0B" stroke={L} /><rect x="230" y="190" width="40" height="30" fill="#D97706" stroke={L} />
        <circle cx="250" cy="262" r="14" fill="#111827" /><circle cx="300" cy="262" r="14" fill="#111827" /><circle cx="360" cy="262" r="14" fill="#111827" />
        <path d="M330 210 L250 50" stroke="#FACC15" strokeWidth="14" strokeLinecap="round" /><path d="M300 150 L250 50" stroke="#EAB308" strokeWidth="9" />
        <path d="M250 50 V160" stroke="#94A3B8" strokeWidth="2" />
        <path d="M228 250 V276 M212 276 H244 M380 250 V276 M364 276 H396" stroke="#334155" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Lança do munck: respeite a tabela de carga para cada alcance', ponto: [80, 135], marca: [30, 60] },
      { nome: 'Patolas (estabilizadores) abertas e apoiadas em calços firmes', ponto: [100, 278], marca: [160, 290 - 50] },
      { nome: 'Comando: o operador vê a carga ou é guiado pelo sinaleiro', ponto: [114, 195], marca: [190, 150] },
      { nome: 'Guindaste móvel: lança telescópica e tabela de carga por raio', ponto: [290, 130], marca: [350, 80] },
      { nome: 'Patolas do guindaste: terreno avaliado antes de içar', ponto: [228, 276], marca: [200, 290 - 70] },
    ],
  },
  acessorios: {
    titulo: 'Acessórios de içamento',
    desenho: (
      <g>
        <path d="M30 30 V230" stroke="#7C3AED" strokeWidth="18" strokeLinecap="round" />
        <rect x="20" y="110" width="20" height="30" fill="#fff" stroke={L} />
        <path d="M110 40 q-14 0 -14 16 q0 16 14 16 M110 40 q14 0 14 16 q0 16 -14 16 M110 72 V230" stroke="#64748B" strokeWidth="6" fill="none" />
        <path d="M100 74 h20 v14 h-20z" fill="#94A3B8" />
        <path d="M180 60 q0 -30 30 -30 q30 0 30 30 V120 H180Z" fill="none" stroke="#475569" strokeWidth="10" />
        <path d="M170 120 H250" stroke="#334155" strokeWidth="10" strokeLinecap="round" />
        <path d="M300 40 V90 q-24 0 -24 26 q0 28 26 28 q24 0 24 -18" stroke="#475569" strokeWidth="10" fill="none" />
        <path d="M302 96 l22 18" stroke="#FACC15" strokeWidth="4" />
        <circle cx="210" cy="180" r="14" fill="none" stroke="#475569" strokeWidth="6" />
        <path d="M200 192 L160 270 M220 192 L260 270" stroke="#475569" strokeWidth="5" strokeDasharray="8 4" />
      </g>
    ),
    pecas: [
      { nome: 'Cinta de poliéster: cor e etiqueta dizem a carga máxima. Sem etiqueta, não use', ponto: [30, 125], marca: [70, 290 - 20] },
      { nome: 'Cabo de aço com olhal e sapatilha', ponto: [110, 56], marca: [110, 18] },
      { nome: 'Manilha: pino todo rosqueado; carga no corpo, não de lado', ponto: [210, 45], marca: [250, 18] },
      { nome: 'Gancho com trava de segurança', ponto: [312, 105], marca: [370, 80] },
      { nome: 'Eslinga de corrente com anel e duas pernas', ponto: [180, 230], marca: [130, 250] },
    ],
  },
  'cabo-defeitos': {
    titulo: 'Cabo de aço: quando tirar de uso',
    desenho: (
      <g stroke={L}>
        {[50, 120, 190, 260].map((y) => <rect key={y} x="30" y={y} width="340" height="22" rx="11" fill="#94A3B8" strokeWidth="1.5" />)}
        {[50, 120, 190, 260].map((y) => <path key={y} d={`M40 ${y + 4} l14 14 M70 ${y + 4} l14 14 M100 ${y + 4} l14 14 M130 ${y + 4} l14 14`} stroke="#64748B" strokeWidth="2" />)}
        <path d="M220 52 l10 -14 M232 52 l14 -10 M244 52 l6 -16" stroke="#DC2626" strokeWidth="2.5" />
        <path d="M200 120 Q240 132 280 120 L280 142 Q240 134 200 142Z" fill="#fff" stroke="none" />
        <ellipse cx="240" cy="201" rx="40" ry="24" fill="#94A3B8" strokeWidth="1.5" /><path d="M210 190 q30 -24 60 0 M210 212 q30 24 60 0" stroke="#DC2626" strokeWidth="2.5" fill="none" />
        <path d="M200 260 L240 250 L280 260 L280 282 L240 272 L200 282Z" fill="#94A3B8" stroke="#DC2626" strokeWidth="2" />
      </g>
    ),
    pecas: [
      { nome: 'Fios rompidos', ponto: [232, 46], marca: [300, 30] },
      { nome: 'Amassado ou achatado', ponto: [240, 131], marca: [320, 110] },
      { nome: 'Gaiola de passarinho: as pernas abrem', ponto: [270, 201], marca: [330, 180] },
      { nome: 'Dobra ou nó (cotovelo)', ponto: [240, 252], marca: [320, 245] },
    ],
  },
  'angulo-eslinga': {
    titulo: 'Quanto mais aberta a eslinga, mais peso em cada perna',
    desenho: (
      <g>
        {[{ x: 40, a: 2, f: '50%' }, { x: 120, a: 30, f: '58%' }, { x: 215, a: 45, f: '71%' }, { x: 330, a: 60, f: '100%' }].map(({ x, a, f }, i) => {
          const lg = 64; const dx = r1(Math.sin((a * Math.PI) / 180) * lg); const dy = r1(Math.cos((a * Math.PI) / 180) * lg);
          const w = Math.max(50, 2 * dx + 16);
          return (
            <g key={x}>
              <circle cx={x} cy={60} r="7" fill="none" stroke="#475569" strokeWidth="4" />
              <path d={`M${x} 67 L${x - dx} ${67 + dy} M${x} 67 L${x + dx} ${67 + dy}`} stroke="#475569" strokeWidth="4" />
              <rect x={x - w / 2} y={67 + dy} width={w} height="34" fill="#C8A26B" stroke={L} />
              <text x={x} y={200} textAnchor="middle" fontSize="15" fontWeight="800" fill={['#10B981', '#10B981', '#D97706', '#DC2626'][i]}>{['0°', '60°', '90°', '120°'][i]}</text>
              <text x={x} y={222} textAnchor="middle" fontSize="15" fontWeight="700" fill={L}>{f}</text>
              <text x={x} y={238} textAnchor="middle" fontSize="11" fill={L}>por perna</text>
            </g>
          );
        })}
      </g>
    ),
    pecas: [
      { nome: 'Ângulo entre as pernas pequeno: cada perna leva perto da metade do peso', ponto: [40, 52], marca: [40, 18] },
      { nome: 'Até 60°: o mais indicado na maioria dos içamentos', ponto: [120, 52], marca: [120, 18] },
      { nome: 'A 90° cada perna já leva 71% do peso', ponto: [215, 52], marca: [215, 18] },
      { nome: 'A 120° cada perna leva o peso inteiro: evite', ponto: [330, 52], marca: [330, 18] },
    ],
  },
  'sinais-mao': {
    titulo: 'Sinais de mão usuais (ISO 16715): combine antes com o operador',
    desenho: (
      <g>
        <Sinal x={55} braco="icar" /><Sinal x={155} braco="baixar" /><Sinal x={255} braco="parar" /><Sinal x={350} braco="emergencia" />
      </g>
    ),
    pecas: [
      { nome: 'Içar: braço para cima, indicador girando', ponto: [65, 140], marca: [40, 30] },
      { nome: 'Baixar: braço para baixo, indicador girando', ponto: [180, 230], marca: [190, 120] },
      { nome: 'Parar: braço estendido, palma para baixo, indo e voltando na horizontal', ponto: [300, 182], marca: [290, 110] },
      { nome: 'Parada de emergência: os dois braços estendidos, indo e voltando rápido', ponto: [395, 182], marca: [380, 110] },
    ],
  },
  armazenagem: {
    titulo: 'Armazenagem (11.3)',
    desenho: (
      <g>
        <path d="M0 290 H400" stroke={L} strokeWidth="4" />
        <rect x="0" y="20" width="14" height="270" fill="#CBD5E1" />
        {[60, 200].map((x) => <g key={x}><path d={`M${x} 290 V60 M${x + 110} 290 V60`} stroke="#2563EB" strokeWidth="6" />{[200, 120].map((y) => <path key={y} d={`M${x} ${y} H${x + 110}`} stroke="#F97316" strokeWidth="6" />)}<rect x={x + 10} y="155" width="40" height="42" fill="#C8A26B" stroke={L} /><rect x={x + 58} y="155" width="40" height="42" fill="#C8A26B" stroke={L} /><rect x={x + 10} y="240" width="90" height="48" fill="#C8A26B" stroke={L} /></g>)}
        <path d="M14 270 H60" stroke="#0E4A5B" strokeWidth="2" /><text x="16" y="262" fontSize="11" fontWeight="700" fill="#0E4A5B">0,50 m</text>
        <rect x="64" y="96" width="30" height="16" fill="#fff" stroke={L} />
        <rect x="350" y="200" width="14" height="30" rx="4" fill="#DC2626" /><rect x="340" y="170" width="34" height="20" fill="#DC2626" />
      </g>
    ),
    pecas: [
      { nome: 'Pelo menos 0,50 m das paredes (11.3.3)', ponto: [37, 270], marca: [37, 230] },
      { nome: 'Placa com a carga máxima por nível: não passe do peso', ponto: [79, 104], marca: [79, 40] },
      { nome: 'Corredor livre: nada que atrapalhe a passagem e a luz (11.3.4)', ponto: [185, 260], marca: [185, 40] },
      { nome: 'Extintores, portas e saídas sempre desobstruídos (11.3.2)', ponto: [357, 190], marca: [370, 130] },
    ],
  },
  'zonas-perigo': {
    titulo: 'Onde a máquina pega: zonas de perigo',
    desenho: (
      <g>
        <Pontas />
        {/* 1 engrenagens */}
        <circle cx="70" cy="75" r="38" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="140" cy="75" r="30" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        {Array.from({ length: 12 }).map((_, i) => { const a = (i * Math.PI) / 6; return <rect key={`a${i}`} x={70 + r1(Math.cos(a) * 40) - 5} y={75 + r1(Math.sin(a) * 40) - 5} width="10" height="10" fill="#94A3B8" stroke={L} transform={`rotate(${i * 30} ${70 + r1(Math.cos(a) * 40)} ${75 + r1(Math.sin(a) * 40)})`} />; })}
        {Array.from({ length: 10 }).map((_, i) => { const a = (i * Math.PI) / 5; return <rect key={`b${i}`} x={140 + r1(Math.cos(a) * 32) - 5} y={75 + r1(Math.sin(a) * 32) - 5} width="10" height="10" fill="#94A3B8" stroke={L} transform={`rotate(${i * 36} ${140 + r1(Math.cos(a) * 32)} ${75 + r1(Math.sin(a) * 32)})`} />; })}
        <circle cx="70" cy="75" r="6" fill={L} /><circle cx="140" cy="75" r="6" fill={L} />
        <Seta d="M40 30 Q70 15 98 32" cor="#0E4A5B" /><Seta d="M172 120 Q150 130 120 115" cor="#0E4A5B" />
        <path d="M104 52 L106 98" stroke="#DC2626" strokeWidth="4" strokeDasharray="4 3" />
        {/* 2 correia e polia */}
        <circle cx="250" cy="70" r="34" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="360" cy="70" r="18" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M250 36 L360 52 M250 104 L360 88" stroke={L} strokeWidth="6" />
        <Seta d="M290 30 L330 36" cor="#0E4A5B" />
        <path d="M228 98 q10 14 26 8" stroke="#DC2626" strokeWidth="4" fill="none" strokeDasharray="4 3" />
        {/* 3 rolos */}
        <circle cx="80" cy="200" r="30" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="80" cy="262" r="30" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M10 231 H150" stroke="#F59E0B" strokeWidth="4" />
        <Seta d="M118 182 Q125 198 116 214" cor="#0E4A5B" /><Seta d="M118 280 Q125 264 116 248" cor="#0E4A5B" />
        <path d="M40 231 L60 231" stroke="#DC2626" strokeWidth="6" />
        {/* 4 prensa */}
        <rect x="240" y="150" width="120" height="16" fill="#475569" />
        <rect x="270" y="166" width="60" height="44" fill="#64748B" stroke={L} />
        <Seta d="M300 135 V160" cor="#0E4A5B" />
        <rect x="250" y="250" width="100" height="18" fill="#475569" />
        <rect x="270" y="232" width="60" height="18" fill="#94A3B8" stroke={L} />
        <path d="M262 214 H338 M262 228 H338" stroke="#DC2626" strokeWidth="3" strokeDasharray="5 4" />
      </g>
    ),
    pecas: [
      { nome: 'Engrenagens: o ponto onde os dentes se encontram puxa dedo e luva', ponto: [105, 75], marca: [190, 20] },
      { nome: 'Correia e polia: puxa roupa, pano e mão para dentro', ponto: [240, 104], marca: [200, 130] },
      { nome: 'Rolos girando um contra o outro: puxam e esmagam', ponto: [50, 231], marca: [20, 175] },
      { nome: 'Prensa e partes que fecham: esmagamento e corte', ponto: [300, 220], marca: [385, 205] },
    ],
  },
  'protecao-fixa': {
    titulo: 'Proteção fixa (12.5.4, a)',
    desenho: (
      <g>
        <rect x="40" y="60" width="200" height="190" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <circle cx="140" cy="155" r="55" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="140" cy="155" r="10" fill={L} />
        <rect x="60" y="80" width="160" height="150" rx="6" fill="#FACC15" fillOpacity="0.35" stroke="#CA8A04" strokeWidth="4" />
        {Array.from({ length: 9 }).map((_, i) => <path key={`v${i}`} d={`M${76 + i * 16} 84 V226`} stroke="#CA8A04" strokeWidth="2" />)}
        {Array.from({ length: 8 }).map((_, i) => <path key={`h${i}`} d={`M64 ${98 + i * 16} H216`} stroke="#CA8A04" strokeWidth="2" />)}
        {[[68, 88], [212, 88], [68, 222], [212, 222]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="7" fill="#64748B" stroke={L} /><path d={`M${x - 4} ${y} H${x + 4}`} stroke="#F8FAFC" strokeWidth="2" /></g>)}
        <rect x="270" y="150" width="90" height="20" rx="4" fill="#94A3B8" stroke={L} transform="rotate(-35 315 160)" />
        <path d="M300 190 L340 130" stroke="#475569" strokeWidth="6" strokeLinecap="round" />
        <text x="315" y="225" textAnchor="middle" fontSize="13" fill={L}>só sai com ferramenta</text>
      </g>
    ),
    pecas: [
      { nome: 'Tela ou chapa presa em volta da parte perigosa', ponto: [140, 120], marca: [140, 30] },
      { nome: 'Parafusos: a proteção só sai com ferramenta', ponto: [212, 88], marca: [270, 70] },
      { nome: 'Abertura pequena: o dedo não alcança a parte que gira', ponto: [100, 190], marca: [20, 270] },
      { nome: 'Tirou para manutenção? Volta antes de ligar', ponto: [320, 150], marca: [370, 100] },
    ],
  },
  'protecao-movel': {
    titulo: 'Proteção móvel com intertravamento (12.5.4, b)',
    desenho: (
      <g>
        <rect x="30" y="50" width="250" height="210" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <circle cx="140" cy="155" r="50" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="140" cy="155" r="9" fill={L} />
        <path d="M60 70 L60 240 L170 220 L170 90 Z" fill={VIDRO} fillOpacity="0.8" stroke="#0E4A5B" strokeWidth="3" />
        <rect x="52" y="90" width="12" height="24" fill="#475569" /><rect x="52" y="200" width="12" height="24" fill="#475569" />
        <rect x="160" y="140" width="22" height="12" fill="#F59E0B" stroke={L} />
        <rect x="236" y="128" width="30" height="38" rx="3" fill="#FACC15" stroke={L} strokeWidth="2" />
        <path d="M244 140 h14 M244 150 h14" stroke={L} strokeWidth="2" />
        <path d="M266 147 Q300 147 310 100 L330 100" stroke="#475569" strokeWidth="3" fill="none" />
        <rect x="320" y="60" width="60" height="80" rx="4" fill="#F1F5F9" stroke={L} strokeWidth="2" />
        <text x="350" y="92" textAnchor="middle" fontSize="11" fill={L}>painel</text>
        <circle cx="350" cy="115" r="10" fill="#DC2626" />
        <text x="200" y="290" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0E4A5B">abriu a porta → a máquina para e não parte</text>
      </g>
    ),
    pecas: [
      { nome: 'Porta (proteção móvel): abre sem ferramenta', ponto: [110, 160], marca: [110, 25] },
      { nome: 'Dobradiças', ponto: [58, 102], marca: [15, 102] },
      { nome: 'Atuador preso na porta', ponto: [171, 146], marca: [200, 110] },
      { nome: 'Chave de intertravamento: sem o atuador, corta o comando', ponto: [251, 140], marca: [250, 90] },
      { nome: 'Ligação com o painel de segurança da máquina', ponto: [330, 100], marca: [380, 180] },
    ],
  },
  'dispositivos-seguranca': {
    titulo: 'Dispositivos que detectam a pessoa ou exigem as duas mãos',
    desenho: (
      <g>
        {/* cortina de luz */}
        <rect x="20" y="40" width="16" height="190" rx="3" fill="#FACC15" stroke={L} />
        <rect x="140" y="40" width="16" height="190" rx="3" fill="#FACC15" stroke={L} />
        {Array.from({ length: 10 }).map((_, i) => <path key={i} d={`M36 ${55 + i * 18} H140`} stroke="#DC2626" strokeWidth="1.5" strokeDasharray="4 4" />)}
        <text x="88" y="255" textAnchor="middle" fontSize="12" fill={L}>cortina de luz</text>
        {/* bimanual */}
        <rect x="185" y="150" width="120" height="50" rx="6" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <circle cx="212" cy="175" r="14" fill="#16A34A" stroke={L} /><circle cx="278" cy="175" r="14" fill="#16A34A" stroke={L} />
        <circle cx="245" cy="168" r="9" fill="#DC2626" stroke="#FACC15" strokeWidth="4" />
        <path d="M190 150 Q200 120 230 120 M300 150 Q290 120 260 120" stroke="#94A3B8" strokeWidth="3" fill="none" />
        <text x="245" y="225" textAnchor="middle" fontSize="12" fill={L}>comando bimanual</text>
        {/* tapete */}
        <path d="M300 240 L370 240 L360 270 L290 270 Z" fill="#334155" stroke={L} />
        <path d="M305 248 H364 M302 256 H362 M298 264 H360" stroke="#FACC15" strokeWidth="2" />
        <text x="330" y="290" textAnchor="middle" fontSize="12" fill={L}>tapete de segurança</text>
        <path d="M350 80 v60" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 3" />
        <rect x="330" y="50" width="40" height="30" rx="4" fill="#FACC15" stroke={L} />
        <text x="350" y="100" textAnchor="middle" fontSize="11" fill={L}>scanner</text>
      </g>
    ),
    pecas: [
      { nome: 'Cortina de luz: se a mão corta os feixes, a máquina para', ponto: [88, 110], marca: [88, 20] },
      { nome: 'Comando bimanual: as duas mãos ocupadas, longe da zona de perigo', ponto: [212, 175], marca: [210, 100] },
      { nome: 'Scanner a laser: vigia a área em volta', ponto: [350, 65], marca: [300, 40] },
      { nome: 'Tapete de segurança: pisou, a máquina para', ponto: [330, 255], marca: [385, 220] },
    ],
  },
  'parada-emergencia': {
    titulo: 'Parada de emergência (12.6)',
    desenho: (
      <g>
        <rect x="30" y="50" width="140" height="170" rx="10" fill="#FACC15" stroke={L} strokeWidth="2" />
        <circle cx="100" cy="125" r="48" fill="#DC2626" stroke="#7F1D1D" strokeWidth="4" />
        <ellipse cx="85" cy="108" rx="16" ry="9" fill="#F87171" />
        <text x="100" y="200" textAnchor="middle" fontSize="13" fontWeight="800" fill={L}>EMERGÊNCIA</text>
                {/* cabo de emergência na esteira */}
        <rect x="200" y="200" width="190" height="24" rx="12" fill="#475569" />
        <circle cx="212" cy="212" r="10" fill="#94A3B8" /><circle cx="378" cy="212" r="10" fill="#94A3B8" />
        <path d="M200 160 H390" stroke="#DC2626" strokeWidth="4" />
        <rect x="200" y="150" width="20" height="24" fill="#FACC15" stroke={L} />
        <path d="M290 160 v-30 M290 130 l-8 10 M290 130 l8 10" stroke="#0E4A5B" strokeWidth="3" fill="none" />
        <text x="300" y="120" textAnchor="middle" fontSize="12" fill={L}>puxe em qualquer ponto</text>
      </g>
    ),
    pecas: [
      { nome: 'Botão tipo cogumelo, vermelho sobre fundo amarelo, à vista e ao alcance (12.6.2)', ponto: [100, 125], marca: [100, 25] },
      { nome: 'Depois de apertado fica travado: a máquina só volta com novo comando', ponto: [140, 160], marca: [190, 60] },
      { nome: 'Cabo de emergência ao longo da esteira', ponto: [260, 160], marca: [250, 270] },
      { nome: 'Chave do cabo: para a esteira de qualquer ponto', ponto: [210, 162], marca: [190, 110] },
    ],
  },
  bloqueio: {
    titulo: 'Bloqueio e etiqueta na manutenção (12.11.3)',
    desenho: (
      <g>
        <rect x="30" y="40" width="150" height="220" rx="6" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <rect x="70" y="90" width="70" height="90" rx="4" fill="#94A3B8" stroke={L} />
        <rect x="95" y="140" width="20" height="34" fill={L} />
        <text x="105" y="84" textAnchor="middle" fontSize="11" fill={L}>DESLIGA</text>
        {/* garra múltipla */}
        <path d="M105 180 v18 q0 14 -14 14 h-6" stroke="#DC2626" strokeWidth="6" fill="none" />
        <rect x="70" y="205" width="70" height="24" rx="4" fill="#DC2626" />
        {[82, 105, 128].map((x) => <circle key={x} cx={x} cy="217" r="6" fill="#F8FAFC" />)}
        {/* cadeados */}
        <g><rect x="74" y="232" width="18" height="16" rx="2" fill="#F59E0B" stroke={L} /><path d="M77 232 v-8 q6 -8 12 0 v8" stroke="#475569" strokeWidth="3" fill="none" /></g>
        <g><rect x="118" y="232" width="18" height="16" rx="2" fill="#2563EB" stroke={L} /><path d="M121 232 v-8 q6 -8 12 0 v8" stroke="#475569" strokeWidth="3" fill="none" /></g>
        {/* etiqueta */}
        <path d="M136 240 L210 250" stroke="#475569" strokeWidth="2" />
        <rect x="210" y="160" width="160" height="120" rx="6" fill="#DC2626" stroke={L} strokeWidth="2" />
        <circle cx="226" cy="176" r="5" fill="#F8FAFC" />
        <text x="290" y="190" textAnchor="middle" fontSize="16" fontWeight="800" fill="#F8FAFC">NÃO OPERE</text>
        <text x="225" y="214" fontSize="11" fill="#F8FAFC">Nome: ____________</text>
        <text x="225" y="232" fontSize="11" fill="#F8FAFC">Data/hora: _________</text>
        <text x="225" y="250" fontSize="11" fill="#F8FAFC">Motivo: ___________</text>
        <text x="225" y="268" fontSize="11" fill="#F8FAFC">Setor: ____________</text>
        {/* energias */}
        <text x="290" y="60" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0E4A5B">energia zero:</text>
        <text x="290" y="80" textAnchor="middle" fontSize="12" fill={L}>elétrica · ar · óleo · mola</text>
        <text x="290" y="100" textAnchor="middle" fontSize="12" fill={L}>peso suspenso · calor</text>
      </g>
    ),
    pecas: [
      { nome: 'Chave geral desligada na posição "desliga"', ponto: [105, 150], marca: [105, 25] },
      { nome: 'Garra múltipla: cada pessoa da equipe põe o seu cadeado', ponto: [82, 217], marca: [15, 200] },
      { nome: 'Cadeado pessoal: a chave fica com quem está trabalhando', ponto: [83, 240], marca: [40, 285] },
      { nome: 'Etiqueta com nome, data, hora e motivo (12.11.3, b)', ponto: [365, 172], marca: [388, 140] },
      { nome: 'Descarregue toda energia acumulada e teste a partida antes de pôr a mão (12.11.3, a)', ponto: [236, 76], marca: [205, 40] },
    ],
  },
  'protecao-certo': {
    titulo: 'Proteção fechada e funcionando',
    tom: 'certo',
    desenho: (
      <g>
        <rect x="60" y="60" width="280" height="190" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <circle cx="180" cy="155" r="55" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M90 75 V235 H270 V75 Z" fill={VIDRO} fillOpacity="0.8" stroke="#0E4A5B" strokeWidth="3" />
        <rect x="262" y="140" width="22" height="12" fill="#F59E0B" stroke={L} />
        <rect x="284" y="128" width="30" height="38" rx="3" fill="#FACC15" stroke={L} strokeWidth="2" />
        <circle cx="320" cy="90" r="14" fill="#16A34A" stroke={L} />
        <path d="M313 90 l5 5 l9 -10" stroke="#F8FAFC" strokeWidth="3" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Porta fechada antes de ligar', ponto: [180, 100], marca: [180, 30] },
      { nome: 'Chave de segurança no lugar, sem nada calçando', ponto: [299, 147], marca: [370, 180] },
      { nome: 'Sinal verde: proteção conferida no início do turno', ponto: [320, 90], marca: [370, 60] },
    ],
  },
  'protecao-errado': {
    titulo: 'Proteção burlada',
    tom: 'errado',
    desenho: (
      <g>
        <rect x="60" y="60" width="280" height="190" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <circle cx="180" cy="155" r="55" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M90 75 L30 95 V255 L90 235 Z" fill={VIDRO} fillOpacity="0.8" stroke="#0E4A5B" strokeWidth="3" />
        <rect x="284" y="128" width="30" height="38" rx="3" fill="#FACC15" stroke={L} strokeWidth="2" />
        <rect x="270" y="136" width="56" height="22" fill="#A8A29E" fillOpacity="0.9" stroke="#57534E" transform="rotate(-8 298 147)" />
        <path d="M30 130 Q60 120 70 135" stroke="#475569" strokeWidth="3" fill="none" />
        <path d="M195 40 L215 90 M215 40 L195 90" stroke="#DC2626" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Porta aberta com a parte girando exposta', ponto: [150, 150], marca: [150, 30] },
      { nome: 'Sensor calçado com fita ou peça improvisada', ponto: [298, 147], marca: [370, 190] },
      { nome: 'Porta amarrada aberta com arame', ponto: [50, 128], marca: [20, 60] },
    ],
  },
  'espacos-confinados': {
    titulo: 'Exemplos de espaço confinado (33.2.2)',
    desenho: (
      <g>
        {/* tanque */}
        <rect x="20" y="60" width="110" height="90" rx="40" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <ellipse cx="75" cy="60" rx="16" ry="6" fill="#475569" />
        <text x="75" y="172" textAnchor="middle" fontSize="12" fill={L}>tanque</text>
        {/* silo */}
        <path d="M170 40 H240 V120 L205 150 L170 120 Z" fill="#E2E8F0" stroke={L} strokeWidth="2" />
        <path d="M170 95 Q205 80 240 95 V120 L205 150 L170 120 Z" fill="#D6B26E" />
        <text x="205" y="172" textAnchor="middle" fontSize="12" fill={L}>silo</text>
        {/* reator / caldeira */}
        <rect x="285" y="40" width="90" height="110" rx="12" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <circle cx="330" cy="105" r="16" fill="#475569" stroke={L} />
        <text x="330" y="172" textAnchor="middle" fontSize="12" fill={L}>caldeira, reator</text>
        {/* chão */}
        <path d="M0 210 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="0" y="212" width="400" height="88" fill="#E7E5E4" />
        {/* poço/galeria */}
        <rect x="45" y="212" width="40" height="70" fill="#57534E" />
        <ellipse cx="65" cy="210" rx="26" ry="6" fill="#475569" />
        <text x="110" y="240" fontSize="12" fill={L}>poço de visita</text>
        <rect x="220" y="230" width="150" height="40" rx="20" fill="#57534E" />
        <rect x="235" y="212" width="24" height="20" fill="#57534E" />
        <text x="295" y="290" textAnchor="middle" fontSize="12" fill={L}>galeria, rede de esgoto</text>
      </g>
    ),
    pecas: [
      { nome: 'Não foi feito para gente ficar lá dentro', ponto: [75, 105], marca: [75, 25] },
      { nome: 'Entrada e saída limitadas: boca de visita pequena', ponto: [75, 60], marca: [140, 25] },
      { nome: 'Pode ter atmosfera perigosa: falta de oxigênio, gás tóxico ou inflamável', ponto: [205, 110], marca: [260, 25] },
      { nome: 'Abaixo do chão também conta', ponto: [65, 250], marca: [20, 285] },
    ],
  },
  atmosfera: {
    titulo: 'Os gases não ficam iguais em todo o espaço',
    desenho: (
      <g>
        <rect x="60" y="40" width="200" height="240" rx="10" fill="#F8FAFC" stroke={L} strokeWidth="3" />
        <rect x="63" y="43" width="194" height="60" fill="#FDE68A" fillOpacity="0.6" />
        <rect x="63" y="103" width="194" height="100" fill="#E0F2FE" fillOpacity="0.6" />
        <rect x="63" y="203" width="194" height="74" fill="#FCA5A5" fillOpacity="0.6" />
        <text x="72" y="78" fontSize="13" fill={L}>metano: mais leve</text>
        <text x="72" y="158" fontSize="13" fill={L}>CO: se mistura</text>
        <text x="72" y="245" fontSize="13" fill={L}>H₂S: mais pesado</text>
        <rect x="140" y="20" width="40" height="20" fill="#475569" />
        {/* sonda */}
        <path d="M340 60 Q300 60 280 30 Q260 10 235 30 L235 250" stroke="#0E4A5B" strokeWidth="3" fill="none" />
        {[70, 155, 240].map((y) => <circle key={y} cx="235" cy={y} r="6" fill="#F59E0B" stroke={L} />)}
        <rect x="320" y="60" width="50" height="80" rx="8" fill="#FACC15" stroke={L} strokeWidth="2" />
        <rect x="328" y="70" width="34" height="28" fill="#0F172A" />
        <text x="345" y="88" textAnchor="middle" fontSize="9" fill="#4ADE80">20,9%</text>
      </g>
    ),
    pecas: [
      { nome: 'Gás leve (metano) se junta em cima', ponto: [66, 90], marca: [25, 60] },
      { nome: 'Gás pesado (H₂S) e falta de oxigênio no fundo', ponto: [66, 260], marca: [25, 250] },
      { nome: 'Meça em cima, no meio e embaixo, de fora para dentro', ponto: [235, 155], marca: [300, 200] },
      { nome: 'Detector com leitura na hora e alarme (33.5.15.4)', ponto: [345, 120], marca: [385, 180] },
    ],
  },
  detector: {
    titulo: 'Detector multigás',
    desenho: (
      <g>
        <rect x="120" y="30" width="160" height="250" rx="24" fill="#FACC15" stroke={L} strokeWidth="3" />
        <rect x="140" y="60" width="120" height="110" rx="6" fill="#0F172A" />
        <text x="150" y="85" fontSize="14" fill="#4ADE80">O₂   20,9 %</text>
        <text x="150" y="108" fontSize="14" fill="#4ADE80">LEL   0 %</text>
        <text x="150" y="131" fontSize="14" fill="#4ADE80">H₂S   0 ppm</text>
        <text x="150" y="154" fontSize="14" fill="#4ADE80">CO    0 ppm</text>
        <circle cx="160" cy="44" r="7" fill="#DC2626" /><circle cx="240" cy="44" r="7" fill="#DC2626" />
        <circle cx="200" cy="215" r="18" fill="#334155" stroke={L} />
        <rect x="160" y="245" width="80" height="18" rx="4" fill="#1F2937" />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={168 + i * 18} y="250" width="10" height="8" fill="#94A3B8" />)}
      </g>
    ),
    pecas: [
      { nome: 'Oxigênio: ideal 20,9%; aceitável de 19,5% a 23% com a causa conhecida (33.5.15.2)', ponto: [142, 80], marca: [60, 70] },
      { nome: 'LEL: gás inflamável, em % do limite de explosividade', ponto: [258, 103], marca: [340, 100] },
      { nome: 'Gases tóxicos: H₂S e CO em ppm', ponto: [142, 145], marca: [60, 150] },
      { nome: 'Alarme sonoro, visual e vibratório', ponto: [240, 44], marca: [340, 40] },
      { nome: 'Teste de resposta antes do uso e calibração em dia (33.5.15.6)', ponto: [200, 215], marca: [340, 220] },
      { nome: 'Sensores: não tampe nem molhe', ponto: [200, 254], marca: [60, 260] },
    ],
  },
  ventilacao: {
    titulo: 'Ventilação do espaço confinado (33.5.16)',
    desenho: (
      <g>
        <Pontas />
        <rect x="160" y="80" width="220" height="200" rx="14" fill="#E2E8F0" stroke={L} strokeWidth="3" />
        <rect x="180" y="60" width="50" height="22" fill="#475569" />
        <rect x="310" y="60" width="50" height="22" fill="#475569" />
        {/* ventilador */}
        <circle cx="70" cy="70" r="34" fill="#94A3B8" stroke={L} strokeWidth="2" />
        <path d="M70 70 L70 40 M70 70 L96 84 M70 70 L44 84" stroke={L} strokeWidth="5" />
        <path d="M104 70 Q205 30 205 90 L205 250" stroke="#2563EB" strokeWidth="14" fill="none" strokeLinecap="round" />
        <Seta d="M205 230 V262" cor="#0E4A5B" />
        <Seta d="M240 250 Q300 180 335 100" cor="#10B981" />
        <Seta d="M335 70 V30" cor="#10B981" />
        <text x="60" y="140" textAnchor="middle" fontSize="11" fill={L}>ar limpo,</text>
        <text x="60" y="154" textAnchor="middle" fontSize="11" fill={L}>longe de motor</text>
        <path d="M30 230 L90 290 M90 230 L30 290" stroke="#DC2626" strokeWidth="5" />
        <rect x="45" y="240" width="30" height="40" rx="8" fill="#16A34A" stroke={L} />
        <text x="60" y="222" textAnchor="middle" fontSize="11" fontWeight="700" fill="#DC2626">O₂ puro: proibido</text>
      </g>
    ),
    pecas: [
      { nome: 'Ventilador captando ar limpo, longe do escapamento de motor', ponto: [70, 70], marca: [20, 25] },
      { nome: 'Duto levando ar até o fundo, onde o trabalhador fica', ponto: [205, 200], marca: [130, 220] },
      { nome: 'Ar contaminado sai pela outra abertura', ponto: [335, 50], marca: [385, 30] },
      { nome: 'Nunca ventile com oxigênio puro (33.5.16.3): risco de incêndio', ponto: [60, 260], marca: [120, 290] },
    ],
  },
  'tripe-resgate': {
    titulo: 'Entrada vertical com tripé e vigia',
    desenho: (
      <g>
        <path d="M0 150 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="0" y="152" width="400" height="148" fill="#E7E5E4" />
        <rect x="160" y="152" width="80" height="148" fill="#57534E" />
        <path d="M200 20 L130 150 M200 20 L270 150 M200 20 L210 150" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
        <circle cx="200" cy="22" r="8" fill="#F59E0B" stroke={L} />
        <rect x="236" y="80" width="30" height="24" rx="4" fill="#DC2626" stroke={L} />
        <circle cx="251" cy="92" r="6" fill="#FCA5A5" />
        <path d="M251 92 L200 22 L200 190" stroke="#1F2937" strokeWidth="2" fill="none" />
        <Boneco x={200} y={290} s={0.9} />
        <Boneco x={330} y={148} s={0.9} cor="#475569" />
        <rect x="350" y="60" width="8" height="18" rx="2" fill={L} />
        <path d="M354 60 v-8" stroke={L} strokeWidth="2" />
        <rect x="40" y="90" width="70" height="50" fill="#FEF3C7" stroke="#CA8A04" strokeWidth="2" />
        <text x="75" y="110" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">ESPAÇO</text>
        <text x="75" y="124" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">CONFINADO</text>
      </g>
    ),
    pecas: [
      { nome: 'Tripé sobre a boca de visita, com ponto de ancoragem no alto', ponto: [200, 22], marca: [130, 25] },
      { nome: 'Guincho de resgate: tira a pessoa sem ninguém entrar', ponto: [251, 92], marca: [300, 40] },
      { nome: 'Cabo preso na argola do cinturão do trabalhador', ponto: [200, 185], marca: [120, 200] },
      { nome: 'Trabalhador autorizado com detector e rádio', ponto: [200, 230], marca: [280, 240] },
      { nome: 'Vigia fora, junto à entrada, o tempo todo (33.3.4)', ponto: [330, 80], marca: [385, 130] },
      { nome: 'Sinalização na entrada (33.3.1)', ponto: [75, 115], marca: [25, 60] },
    ],
  },
  'resgate-certo': {
    titulo: 'Vigia aciona o resgate de fora',
    tom: 'certo',
    desenho: (
      <g>
        <path d="M0 140 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="0" y="142" width="400" height="158" fill="#E7E5E4" />
        <rect x="160" y="142" width="80" height="158" fill="#57534E" />
        <path d="M200 20 L130 140 M200 20 L270 140" stroke="#475569" strokeWidth="7" strokeLinecap="round" />
        <rect x="236" y="70" width="30" height="24" rx="4" fill="#DC2626" stroke={L} />
        <path d="M251 82 L200 22 L200 210" stroke="#1F2937" strokeWidth="2" fill="none" />
        <Boneco x={200} y={290} s={0.8} girar={0} />
        <Boneco x={320} y={138} s={0.9} cor="#475569" />
        <rect x="338" y="45" width="8" height="18" rx="2" fill={L} />
        <path d="M355 40 q8 -8 0 -16 M362 46 q14 -14 0 -28" stroke="#10B981" strokeWidth="3" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Vigia fica fora e chama a equipe de resgate pelo rádio', ponto: [342, 55], marca: [385, 100] },
      { nome: 'Retirada pelo guincho, sem ninguém entrar', ponto: [251, 82], marca: [300, 25] },
      { nome: 'Trabalhador preso ao cabo desde a entrada', ponto: [200, 215], marca: [110, 230] },
    ],
  },
  'resgate-errado': {
    titulo: 'Colega desce sem equipamento para socorrer',
    tom: 'errado',
    desenho: (
      <g>
        <path d="M0 140 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="0" y="142" width="400" height="158" fill="#E7E5E4" />
        <rect x="160" y="142" width="80" height="158" fill="#57534E" />
        <Boneco x={200} y={300} s={0.8} girar={80} />
        <Boneco x={205} y={230} s={0.8} cor="#475569" />
        <path d="M180 160 q-10 -10 0 -20 M220 170 q10 -10 0 -20" stroke="#DC2626" strokeWidth="3" fill="none" />
        <path d="M290 40 L330 90 M330 40 L290 90" stroke="#DC2626" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Trabalhador desmaiado pela atmosfera perigosa', ponto: [190, 290], marca: [100, 280] },
      { nome: 'Colega entra sem respirador e sem cabo: vira a segunda vítima', ponto: [205, 180], marca: [110, 180] },
      { nome: 'Sem vigia, ninguém aciona o resgate', ponto: [310, 120], marca: [370, 170] },
    ],
  },
  'choque-caminho': {
    titulo: 'Caminho da corrente no choque',
    desenho: (
      <g>
        <Pontas />
        <Boneco cinto={false} x={200} y={270} s={2} cor="#475569" bracoLa={[[-40, -118], [-31, -146]]} />
        <path d="M120 60 H160 L162 88" stroke="#F59E0B" strokeWidth="5" fill="none" />
        <path d="M110 52 l14 10 l-14 10" stroke="#F59E0B" strokeWidth="4" fill="none" />
        <path d="M162 92 Q196 104 206 128 Q212 200 222 262" stroke="#DC2626" strokeWidth="5" strokeDasharray="10 6" fill="none" />
        <path d="M196 122 q10 -12 20 0 q-4 14 -10 18 q-6 -4 -10 -18z" fill="#DC2626" />
        <path d="M210 274 H300" stroke="#78716C" strokeWidth="6" />
        <path d="M290 274 v12 M280 286 h20 M284 292 h12 M288 298 h4" stroke="#78716C" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Mão encosta na parte energizada', ponto: [160, 80], marca: [80, 110] },
      { nome: 'A corrente atravessa o peito e pode parar o coração', ponto: [206, 130], marca: [300, 120] },
      { nome: 'Sai pelos pés para o chão (terra)', ponto: [222, 262], marca: [320, 230] },
      { nome: 'Os músculos travam: a mão pode não conseguir soltar', ponto: [150, 120], marca: [60, 180] },
    ],
  },
  desenergizacao: {
    titulo: 'Desenergização na ordem do item 10.5.1',
    vb: '0 0 400 320',
    desenho: (
      <g>
        {[
          ['a', 'Seccionar', '#0E4A5B'], ['b', 'Bloquear', '#0E4A5B'], ['c', 'Testar ausência', '#0E4A5B'],
          ['d', 'Aterrar', '#0E4A5B'], ['e', 'Proteger vizinhos', '#0E4A5B'], ['f', 'Sinalizar', '#0E4A5B'],
        ].map(([l, t], i) => {
          const x = 10 + (i % 3) * 130; const y = 10 + Math.floor(i / 3) * 155;
          return (
            <g key={l}>
              <rect x={x} y={y} width="120" height="145" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
              <text x={x + 60} y={y + 138} textAnchor="middle" fontSize="13" fontWeight="700" fill={L}>{t}</text>
            </g>
          );
        })}
        {/* a seccionar: chave aberta */}
        <path d="M30 100 H55 M95 100 H120" stroke={L} strokeWidth="4" /><path d="M55 100 L92 72" stroke="#DC2626" strokeWidth="5" strokeLinecap="round" /><circle cx="55" cy="100" r="4" fill={L} /><circle cx="95" cy="100" r="4" fill={L} />
        {/* b bloquear */}
        <rect x="160" y="50" width="50" height="60" rx="4" fill="#94A3B8" stroke={L} /><rect x="190" y="90" width="22" height="20" rx="3" fill="#DC2626" stroke={L} /><path d="M194 90 v-8 q7 -9 14 0 v8" stroke="#475569" strokeWidth="3" fill="none" />
        {/* c testar */}
        <rect x="290" y="40" width="40" height="70" rx="8" fill="#FACC15" stroke={L} strokeWidth="2" /><path d="M310 110 V125" stroke={L} strokeWidth="4" /><circle cx="310" cy="58" r="7" fill="#16A34A" /><text x="310" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill={L}>0 V</text>
        {/* d aterrar */}
        <path d="M40 200 H120 M60 200 V240 M80 200 V240 M100 200 V240" stroke={L} strokeWidth="3" /><path d="M70 240 H110 M80 248 H100 M86 256 H94" stroke="#16A34A" strokeWidth="4" /><path d="M60 240 Q60 250 80 250" stroke="#16A34A" strokeWidth="3" fill="none" />
        {/* e proteger */}
        <path d="M160 190 V260" stroke="#DC2626" strokeWidth="5" /><rect x="180" y="185" width="40" height="80" rx="4" fill="#FDE68A" fillOpacity="0.7" stroke="#CA8A04" strokeWidth="3" /><path d="M235 190 V260" stroke="#16A34A" strokeWidth="5" />
        {/* f sinalizar */}
        <rect x="290" y="180" width="70" height="80" rx="6" fill="#DC2626" stroke={L} /><text x="325" y="215" textAnchor="middle" fontSize="11" fontWeight="800" fill="#F8FAFC">NÃO</text><text x="325" y="230" textAnchor="middle" fontSize="11" fontWeight="800" fill="#F8FAFC">LIGAR</text>
      </g>
    ),
    pecas: [
      { nome: 'Seccionamento: abrir o circuito', ponto: [75, 85], marca: [20, 30] },
      { nome: 'Impedir a reenergização: cadeado e etiqueta', ponto: [200, 100], marca: [150, 30] },
      { nome: 'Constatar a ausência de tensão com detector testado', ponto: [310, 75], marca: [380, 30] },
      { nome: 'Aterramento temporário com equipotencialização', ponto: [90, 245], marca: [20, 185] },
      { nome: 'Proteger as partes energizadas que ficam perto', ponto: [200, 225], marca: [150, 185] },
      { nome: 'Sinalizar o impedimento de reenergização', ponto: [325, 220], marca: [380, 185] },
    ],
  },
  'zonas-nr10': {
    titulo: 'Zonas em volta da parte energizada (Anexo II)',
    desenho: (
      <g>
        <rect x="0" y="0" width="400" height="300" fill="#ECFDF5" />
        <circle cx="200" cy="150" r="130" fill="#FEF3C7" stroke="#CA8A04" strokeWidth="3" strokeDasharray="8 5" />
        <circle cx="200" cy="150" r="55" fill="#FECACA" stroke="#DC2626" strokeWidth="3" />
        <circle cx="200" cy="150" r="12" fill="#DC2626" stroke={L} strokeWidth="2" />
        <path d="M200 150 L330 150" stroke="#92400E" strokeWidth="2" />
        <text x="290" y="143" textAnchor="middle" fontSize="12" fontWeight="700" fill="#92400E">Rc</text>
        <path d="M200 150 L239 189" stroke="#991B1B" strokeWidth="2" />
        <text x="232" y="172" fontSize="12" fontWeight="700" fill="#991B1B">Rr</text>
        <text x="200" y="125" textAnchor="middle" fontSize="12" fontWeight="700" fill="#991B1B">zona de risco</text>
        <text x="200" y="45" textAnchor="middle" fontSize="12" fontWeight="700" fill="#92400E">zona controlada</text>
        <text x="40" y="285" fontSize="12" fontWeight="700" fill="#065F46">zona livre</text>
        <text x="300" y="275" textAnchor="middle" fontSize="11" fill={L}>abaixo de 1 kV:</text>
        <text x="300" y="290" textAnchor="middle" fontSize="11" fill={L}>Rr 0,20 m · Rc 0,70 m</text>
      </g>
    ),
    pecas: [
      { nome: 'Ponto energizado', ponto: [200, 150], marca: [120, 215] },
      { nome: 'Zona de risco: só autorizado, com técnica, ferramenta e EPI próprios', ponto: [175, 170], marca: [60, 150] },
      { nome: 'Zona controlada: só profissional autorizado', ponto: [130, 80], marca: [40, 40] },
      { nome: 'Zona livre: quem não é da elétrica recebe instrução formal (10.8.9)', ponto: [40, 270], marca: [20, 220] },
    ],
  },
  'epi-eletricista': {
    titulo: 'Proteção para trabalho com eletricidade',
    desenho: (
      <g>
        <Boneco cinto={false} mangaLonga x={200} y={285} s={2.4} cor="#1E3A8A" />
        <path d="M168 34 A32 32 0 0 1 232 34 Z" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <rect x="178" y="36" width="44" height="22" rx="4" fill={VIDRO} fillOpacity="0.8" stroke={L} />
        <path d="M140 140 l-14 34 l20 6 z" fill="#FACC15" stroke={L} />
        <path d="M262 136 l14 36 l-20 6 z" fill="#FACC15" stroke={L} />
        <rect x="160" y="270" width="30" height="16" rx="5" fill="#111827" /><rect x="212" y="270" width="30" height="16" rx="5" fill="#111827" />
        <circle cx="300" cy="120" r="22" fill="none" stroke="#DC2626" strokeWidth="4" />
        <path d="M285 135 L315 105" stroke="#DC2626" strokeWidth="4" />
        <circle cx="300" cy="120" r="9" fill="none" stroke="#CA8A04" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Capacete classe B (isolante), com jugular', ponto: [200, 20], marca: [110, 20] },
      { nome: 'Protetor facial para arco, conforme a análise de risco', ponto: [200, 48], marca: [290, 40] },
      { nome: 'Vestimenta que não propaga chama, para o nível de energia do local (10.2.9.2)', ponto: [200, 120], marca: [110, 100] },
      { nome: 'Luva isolante da classe da tensão, com luva de cobertura', ponto: [140, 160], marca: [80, 200] },
      { nome: 'Calçado de segurança para eletricista, sem metal', ponto: [175, 280], marca: [100, 280] },
      { nome: 'Sem adornos: anel, relógio, corrente (10.2.9.3)', ponto: [300, 120], marca: [370, 180] },
    ],
  },
  'socorro-choque-certo': {
    titulo: 'Desliga a energia antes de tocar',
    tom: 'certo',
    desenho: (
      <g>
        <rect x="20" y="40" width="80" height="110" rx="6" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M45 95 L80 70" stroke="#DC2626" strokeWidth="6" strokeLinecap="round" />
        <Boneco cinto={false} x={70} y={260} s={1} />
        <path d="M80 160 L72 175" stroke="#0E4A5B" strokeWidth="6" />
        <Boneco cinto={false} x={280} y={290} s={1} girar={80} cor="#475569" />
        <path d="M180 150 Q240 140 300 200" stroke="#F59E0B" strokeWidth="4" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Desligue o disjuntor ou a chave geral primeiro', ponto: [62, 85], marca: [140, 40] },
      { nome: 'Só depois toque na vítima e chame o SAMU 192', ponto: [280, 280], marca: [350, 240] },
      { nome: 'Sem pulso ou respiração: comece a reanimação (10.12.2)', ponto: [250, 270], marca: [200, 240] },
    ],
  },
  'socorro-choque-errado': {
    titulo: 'Puxa a vítima com a mão',
    tom: 'errado',
    desenho: (
      <g>
        <path d="M60 60 Q160 90 230 160" stroke="#F59E0B" strokeWidth="4" fill="none" />
        <Boneco cinto={false} x={230} y={280} s={1} cor="#475569" />
        <Boneco cinto={false} x={300} y={280} s={1} />
        <path d="M282 200 L250 190" stroke="#0E4A5B" strokeWidth="7" strokeLinecap="round" />
        <path d="M260 175 l8 -14 l6 10 l8 -14" stroke="#DC2626" strokeWidth="3" fill="none" />
        <path d="M150 220 L190 260 M190 220 L150 260" stroke="#DC2626" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'A vítima ainda está energizada', ponto: [230, 200], marca: [140, 140] },
      { nome: 'Quem puxa com a mão leva o choque junto', ponto: [266, 192], marca: [360, 120] },
    ],
  },
  'triangulo-fogo': {
    titulo: 'Triângulo do fogo',
    desenho: (
      <g>
        <path d="M200 30 L340 270 H60 Z" fill="#FFF7ED" stroke="#EA580C" strokeWidth="6" strokeLinejoin="round" />
        <path d="M200 120 q-30 40 -10 80 q-30 -10 -30 -40 q-20 40 10 75 q40 15 60 -15 q20 -35 -10 -70 q0 25 -15 30 q15 -35 -5 -60z" fill="#F97316" stroke="#C2410C" strokeWidth="2" />
        <text x="110" y="150" textAnchor="middle" fontSize="15" fontWeight="800" fill="#9A3412">combustível</text>
        <text x="295" y="150" textAnchor="middle" fontSize="15" fontWeight="800" fill="#9A3412">oxigênio</text>
        <text x="200" y="295" textAnchor="middle" fontSize="15" fontWeight="800" fill="#9A3412">calor (ignição)</text>
      </g>
    ),
    pecas: [
      { nome: 'Combustível: o vapor do líquido, o gás', ponto: [100, 215], marca: [30, 230] },
      { nome: 'Oxigênio do ar: ventilar não tira o oxigênio, mas dilui o vapor', ponto: [300, 215], marca: [375, 230] },
      { nome: 'Calor: chama, faísca, estática, superfície quente', ponto: [200, 270], marca: [80, 290] },
      { nome: 'Tirou um lado, o fogo não começa ou apaga', ponto: [215, 140], marca: [320, 50] },
    ],
  },
  'vapor-pesado': {
    titulo: 'O vapor viaja pelo chão até a fonte de ignição',
    desenho: (
      <g>
        <path d="M0 260 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="40" y="150" width="70" height="110" rx="6" fill="#2563EB" stroke={L} strokeWidth="2" />
        <path d="M50 175 H100 M50 235 H100" stroke="#1E3A8A" strokeWidth="3" />
        <rect x="65" y="140" width="20" height="10" fill="#475569" />
        <path d="M110 245 Q170 230 220 250 Q270 262 320 248" stroke="#A3A3A3" strokeWidth="18" strokeOpacity="0.55" fill="none" strokeLinecap="round" />
        <path d="M110 255 Q170 245 220 258 Q270 268 320 258" stroke="#A3A3A3" strokeWidth="10" strokeOpacity="0.4" fill="none" strokeLinecap="round" />
        <rect x="300" y="180" width="70" height="80" rx="4" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <path d="M320 205 l10 -14 l4 10 l10 -14" stroke="#F59E0B" strokeWidth="3" fill="none" />
        <text x="335" y="245" textAnchor="middle" fontSize="11" fill={L}>motor</text>
        <path d="M330 120 q-10 20 0 35 q10 -15 0 -35" fill="#F97316" />
      </g>
    ),
    pecas: [
      { nome: 'Tambor ou tanque com inflamável', ponto: [75, 200], marca: [40, 80] },
      { nome: 'O vapor é mais pesado que o ar: escorre pelo piso e por valas', ponto: [220, 250], marca: [200, 150] },
      { nome: 'Motor, tomada ou chama longe: o vapor chega lá', ponto: [335, 200], marca: [380, 120] },
    ],
  },
  'aterramento-transferencia': {
    titulo: 'Transferência entre recipientes com aterramento',
    desenho: (
      <g>
        <path d="M0 270 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="40" y="110" width="110" height="160" rx="8" fill="#16A34A" stroke={L} strokeWidth="2" />
        <rect x="250" y="170" width="90" height="100" rx="8" fill="#DC2626" stroke={L} strokeWidth="2" />
        <path d="M150 140 Q220 120 280 170" stroke="#111827" strokeWidth="6" fill="none" />
        <path d="M95 110 v-20 h40" stroke="#475569" strokeWidth="4" fill="none" />
        <path d="M150 230 Q200 250 250 230" stroke="#CA8A04" strokeWidth="4" fill="none" />
        <circle cx="150" cy="230" r="6" fill="#CA8A04" /><circle cx="250" cy="230" r="6" fill="#CA8A04" />
        <path d="M60 270 V290 M50 290 h20 M54 296 h12" stroke="#16A34A" strokeWidth="3" />
        <path d="M60 250 V270" stroke="#16A34A" strokeWidth="4" />
        <circle cx="60" cy="250" r="6" fill="#16A34A" />
      </g>
    ),
    pecas: [
      { nome: 'Recipiente de origem', ponto: [95, 190], marca: [20, 70] },
      { nome: 'Recipiente de destino, próprio para inflamável', ponto: [295, 220], marca: [370, 140] },
      { nome: 'Cabo de ligação equipotencial entre os dois', ponto: [200, 242], marca: [200, 290] },
      { nome: 'Aterramento: descarrega a eletricidade estática', ponto: [60, 250], marca: [20, 220] },
      { nome: 'Transferência com bomba ou mangueira própria, devagar', ponto: [215, 132], marca: [230, 60] },
    ],
  },
  'tanque-bacia': {
    titulo: 'Tanque de combustível com bacia de contenção',
    desenho: (
      <g>
        <path d="M20 250 V280 H380 V250" stroke="#64748B" strokeWidth="8" fill="#E2E8F0" />
        <rect x="80" y="130" width="240" height="110" rx="50" fill="#F8FAFC" stroke={L} strokeWidth="3" />
        <path d="M120 240 v12 M280 240 v12" stroke={L} strokeWidth="6" />
        <path d="M200 130 V100 H230" stroke="#475569" strokeWidth="4" fill="none" />
        <rect x="330" y="60" width="60" height="44" rx="4" fill="#F8FAFC" stroke="#DC2626" strokeWidth="3" />
        <circle cx="360" cy="82" r="15" fill="none" stroke="#DC2626" strokeWidth="3" /><path d="M349 93 L371 71" stroke="#DC2626" strokeWidth="3" />
        <rect x="20" y="60" width="26" height="50" rx="8" fill="#DC2626" stroke={L} />
        <path d="M33 60 v-10 h14" stroke={L} strokeWidth="3" fill="none" />
        <rect x="140" y="165" width="120" height="40" rx="4" fill="#FDE68A" stroke="#CA8A04" />
        <text x="200" y="183" textAnchor="middle" fontSize="11" fontWeight="700" fill={L}>ÓLEO DIESEL</text>
        <text x="200" y="198" textAnchor="middle" fontSize="10" fill={L}>COMBUSTÍVEL</text>
      </g>
    ),
    pecas: [
      { nome: 'Bacia de contenção: segura o produto se o tanque vazar', ponto: [40, 265], marca: [20, 200] },
      { nome: 'Identificação do produto no tanque (NR-26)', ponto: [200, 165], marca: [200, 30] },
      { nome: 'Respiro do tanque', ponto: [225, 100], marca: [270, 50] },
      { nome: 'Placa: proibido fumar e fazer chama', ponto: [360, 82], marca: [380, 150] },
      { nome: 'Extintor perto e livre', ponto: [33, 85], marca: [80, 40] },
    ],
  },
  'recipiente-certo': {
    titulo: 'Recipiente próprio, fechado e identificado',
    tom: 'certo',
    desenho: (
      <g>
        <path d="M120 90 H260 L280 120 V270 H100 V120 Z" fill="#DC2626" stroke={L} strokeWidth="3" />
        <rect x="220" y="60" width="30" height="30" rx="4" fill="#111827" />
        <rect x="130" y="150" width="120" height="70" rx="4" fill="#F8FAFC" stroke={L} />
        <text x="190" y="175" textAnchor="middle" fontSize="13" fontWeight="800" fill={L}>GASOLINA</text>
        <path d="M175 185 l15 25 h-30z" fill="#F97316" stroke={L} />
        <path d="M140 100 H200" stroke="#F8FAFC" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Galão certificado para combustível', ponto: [190, 250], marca: [60, 250] },
      { nome: 'Tampa fechada', ponto: [235, 75], marca: [330, 60] },
      { nome: 'Rótulo com o nome e o pictograma de perigo', ponto: [190, 185], marca: [330, 180] },
    ],
  },
  'recipiente-errado': {
    titulo: 'Garrafa PET sem identificação',
    tom: 'errado',
    desenho: (
      <g>
        <path d="M170 40 h40 v30 q40 20 40 60 v140 q0 10 -10 10 h-100 q-10 0 -10 -10 v-140 q0 -40 40 -60z" fill="#FEF9C3" fillOpacity="0.8" stroke="#64748B" strokeWidth="3" />
        <path d="M140 160 h100" stroke="#CA8A04" strokeWidth="3" />
        <path d="M150 170 q40 -10 80 0 v100 h-80z" fill="#FDE047" fillOpacity="0.7" />
        <path d="M300 60 L340 110 M340 60 L300 110" stroke="#DC2626" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Plástico comum: derrete, vaza e acumula estática', ponto: [190, 220], marca: [60, 220] },
      { nome: 'Sem rótulo: alguém pode beber ou usar errado', ponto: [190, 120], marca: [60, 100] },
    ],
  },
  'piramide-acidentes': {
    titulo: 'Para cada acidente grave, muitos avisos antes',
    desenho: (
      <g>
        <path d="M200 20 L250 90 H150 Z" fill="#DC2626" stroke={L} strokeWidth="2" />
        <path d="M150 90 H250 L290 150 H110 Z" fill="#F97316" stroke={L} strokeWidth="2" />
        <path d="M110 150 H290 L330 210 H70 Z" fill="#FACC15" stroke={L} strokeWidth="2" />
        <path d="M70 210 H330 L370 275 H30 Z" fill="#86EFAC" stroke={L} strokeWidth="2" />
        <text x="200" y="75" textAnchor="middle" fontSize="12" fontWeight="800" fill="#F8FAFC">grave</text>
        <text x="200" y="127" textAnchor="middle" fontSize="12" fontWeight="700" fill={L}>com afastamento</text>
        <text x="200" y="187" textAnchor="middle" fontSize="12" fontWeight="700" fill={L}>leves e danos materiais</text>
        <text x="200" y="250" textAnchor="middle" fontSize="12" fontWeight="700" fill={L}>quase acidentes e condições inseguras</text>
      </g>
    ),
    pecas: [
      { nome: 'Acidente grave ou fatal: o que todo mundo vê', ponto: [225, 60], marca: [300, 30] },
      { nome: 'Acidentes com afastamento', ponto: [270, 120], marca: [340, 100] },
      { nome: 'Acidentes leves e danos a máquinas e materiais', ponto: [310, 180], marca: [370, 160] },
      { nome: 'Base: quase acidentes. É aqui que a CIPA age antes do pior', ponto: [60, 260], marca: [20, 200] },
    ],
  },
  'mapa-risco': {
    cores: true,
    titulo: 'Mapa de riscos: cor diz o tipo, tamanho diz a força',
    desenho: (
      <g>
        <rect x="20" y="20" width="360" height="230" fill="#F8FAFC" stroke={L} strokeWidth="3" />
        <path d="M180 20 V140 M20 140 H260 M260 140 V250" stroke={L} strokeWidth="3" />
        <text x="100" y="40" textAnchor="middle" fontSize="11" fill="#64748B">produção</text>
        <text x="280" y="40" textAnchor="middle" fontSize="11" fill="#64748B">almoxarifado</text>
        <text x="140" y="160" textAnchor="middle" fontSize="11" fill="#64748B">escritório</text>
        <text x="320" y="160" textAnchor="middle" fontSize="11" fill="#64748B">pintura</text>
        <circle cx="80" cy="90" r="32" fill="#16A34A" fillOpacity="0.85" />
        <circle cx="140" cy="100" r="20" fill="#2563EB" fillOpacity="0.85" />
        <circle cx="280" cy="90" r="20" fill="#FACC15" fillOpacity="0.9" />
        <circle cx="320" cy="205" r="32" fill="#DC2626" fillOpacity="0.85" />
        <circle cx="120" cy="205" r="12" fill="#FACC15" fillOpacity="0.9" />
        <circle cx="210" cy="205" r="12" fill="#92400E" fillOpacity="0.85" />
        {[['#16A34A', 'físico'], ['#DC2626', 'químico'], ['#92400E', 'biológico'], ['#FACC15', 'ergonômico'], ['#2563EB', 'acidente']].map(([c, t], i) => (
          <g key={t}><circle cx={[28, 100, 172, 258, 345][i]} cy="275" r="7" fill={c} /><text x={[28, 100, 172, 258, 345][i] + 11} y="280" fontSize="11" fill={L}>{t}</text></g>
        ))}
      </g>
    ),
    pecas: [
      { nome: 'Círculo grande: risco forte (ex.: ruído das máquinas)', ponto: [80, 90], marca: [20, 70] },
      { nome: 'Círculo médio: risco médio', ponto: [280, 90], marca: [380, 70] },
      { nome: 'Círculo pequeno: risco leve', ponto: [120, 205], marca: [40, 220] },
      { nome: 'Químico forte na pintura: solventes e tintas', ponto: [320, 205], marca: [385, 250] },
    ],
  },
  'levantar-certo': {
    titulo: 'Joelhos dobrados, carga junto ao corpo',
    tom: 'certo',
    desenho: (
      <g>
        <Chao y={278} />
        <Gente olhar="direita" pose={{ cabeca: [214, 92], pescoco: [206, 112], quadril: [188, 196], pernaLa: [[244, 208], [232, 272]], peLa: [250, 274], pernaCa: [[236, 216], [222, 272]], peCa: [240, 274], bracoCa: [[226, 160], [246, 186]] }}
          depoisDoTronco={<rect x="214" y="170" width="54" height="46" rx="3" fill="#E7C998" stroke={L} strokeWidth="2.5" />} />
        <path d="M205 116 L190 190" stroke="#10B981" strokeWidth="3" strokeDasharray="6 4" />
      </g>
    ),
    pecas: [
      { nome: 'Costas retas', ponto: [198, 153], marca: [100, 120] },
      { nome: 'Joelhos dobrados: a força vem das pernas', ponto: [230, 245], marca: [330, 240] },
      { nome: 'Carga perto do corpo', ponto: [256, 190], marca: [330, 160] },
      { nome: 'Pés afastados, firmes no chão', ponto: [222, 272], marca: [140, 262] },
    ],
  },
  'levantar-errado': {
    titulo: 'Costas curvadas e pernas esticadas',
    tom: 'errado',
    desenho: (
      <g>
        <Chao y={278} />
        <rect x="266" y="238" width="54" height="40" rx="3" fill="#E7C998" stroke={L} strokeWidth="2.5" />
        <Gente olhar="baixo" pose={{ cabeca: [272, 162], pescoco: [252, 148], quadril: [180, 150], pernaLa: [[184, 214], [184, 272]], peLa: [200, 274], pernaCa: [[176, 214], [174, 272]], peCa: [190, 274], bracoCa: [[262, 196], [282, 236]] }} />
        <path d="M188 118 Q216 100 246 116" stroke="#DC2626" strokeWidth="4" fill="none" strokeLinecap="round" />
      </g>
    ),
    pecas: [
      { nome: 'Coluna curvada: o esforço vai todo para a lombar', ponto: [216, 106], marca: [120, 80] },
      { nome: 'Pernas esticadas', ponto: [176, 232], marca: [90, 240] },
      { nome: 'Carga longe do corpo', ponto: [297, 255], marca: [370, 200] },
    ],
  },
  'posto-sentado': {
    titulo: 'Posto de trabalho sentado',
    desenho: (
      <g>
        <Chao y={285} />
        <rect x="230" y="160" width="160" height="10" fill="#A16207" /><path d="M370 170 V285" stroke="#A16207" strokeWidth="8" />
        <rect x="300" y="70" width="70" height="60" rx="4" fill="#334155" stroke={L} /><path d="M335 130 V160" stroke={L} strokeWidth="6" />
        <path d="M130 100 Q145 140 145 185" stroke="#475569" strokeWidth="10" fill="none" strokeLinecap="round" />
        <rect x="140" y="196" width="110" height="12" rx="4" fill="#475569" />
        <path d="M190 208 V260 M160 270 H220" stroke="#475569" strokeWidth="6" />
        <Gente olhar="direita" pose={{ cabeca: [170, 72], pescoco: [170, 94], quadril: [176, 182], pernaCa: [[242, 184], [244, 268]], peCa: [264, 270], bracoCa: [[178, 150], [234, 150]] }} />
        <path d="M184 70 L300 92" stroke="#10B981" strokeWidth="2" strokeDasharray="5 4" />
      </g>
    ),
    pecas: [
      { nome: 'Topo da tela na altura dos olhos, a um braço de distância', ponto: [300, 92], marca: [300, 30] },
      { nome: 'Cotovelos perto de 90°, antebraço apoiado', ponto: [176, 150], marca: [80, 150] },
      { nome: 'Encosto apoiando a lombar', ponto: [140, 150], marca: [60, 90] },
      { nome: 'Joelhos perto de 90°, pés apoiados no chão ou em apoio', ponto: [244, 250], marca: [320, 250] },
      { nome: 'Cadeira com altura regulável', ponto: [190, 225], marca: [100, 240] },
    ],
  },
  'classes-fogo': {
    cores: true,
    titulo: 'Classes de incêndio',
    desenho: (
      <g>
        {[['A', '#16A34A', 'sólidos: madeira, papel, tecido'], ['B', '#DC2626', 'líquidos e gases inflamáveis'], ['C', '#2563EB', 'equipamento elétrico energizado'], ['D', '#CA8A04', 'metais: magnésio, alumínio em pó'], ['K', '#111827', 'óleo e gordura de cozinha']].map(([l, c, t], i) => (
          <g key={l}>
            <path d={`M30 ${20 + i * 56} h40 l16 22 l-16 22 h-40 z`} fill={c} />
            <text x="52" y={50 + i * 56} textAnchor="middle" fontSize="24" fontWeight="900" fill="#F8FAFC">{l}</text>
            <text x="100" y={47 + i * 56} fontSize="15" fill={L}>{t}</text>
          </g>
        ))}
      </g>
    ),
    pecas: [
      { nome: 'Classe A: deixa brasa e cinza', ponto: [372, 42], marca: [388, 42] },
      { nome: 'Classe B: queima na superfície', ponto: [372, 98], marca: [388, 98] },
      { nome: 'Classe C: com energia ligada. Desligou, vira A ou B', ponto: [372, 154], marca: [388, 154] },
      { nome: 'Classe K: cozinha industrial, extintor próprio', ponto: [372, 266], marca: [388, 266] },
    ],
  },
  'extintor-partes': {
    titulo: 'Extintor portátil por dentro e por fora',
    desenho: (
      <g>
        <rect x="150" y="80" width="90" height="200" rx="40" fill="#DC2626" stroke={L} strokeWidth="3" />
        <rect x="175" y="60" width="40" height="24" fill="#475569" />
        <path d="M170 60 L230 44 M175 60 h45" stroke="#111827" strokeWidth="6" strokeLinecap="round" />
        <circle cx="228" cy="72" r="12" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <path d="M228 72 l6 -6" stroke="#16A34A" strokeWidth="3" />
        <path d="M188 66 h-30" stroke="#94A3B8" strokeWidth="3" /><circle cx="155" cy="66" r="5" fill="none" stroke="#94A3B8" strokeWidth="3" />
        <path d="M180 84 Q120 120 125 200 L118 220" stroke="#111827" strokeWidth="7" fill="none" strokeLinecap="round" />
        <rect x="165" y="150" width="60" height="70" rx="4" fill="#F8FAFC" stroke={L} />
        <text x="195" y="175" textAnchor="middle" fontSize="11" fontWeight="800" fill={L}>PQS ABC</text>
        <text x="195" y="192" textAnchor="middle" fontSize="9" fill={L}>4 kg</text>
        <text x="195" y="207" textAnchor="middle" fontSize="9" fill={L}>recarga 03/27</text>
      </g>
    ),
    pecas: [
      { nome: 'Gatilho e alça', ponto: [200, 52], marca: [260, 25] },
      { nome: 'Pino e lacre: tire o pino para usar', ponto: [155, 66], marca: [90, 40] },
      { nome: 'Manômetro: ponteiro na faixa verde', ponto: [228, 72], marca: [320, 80] },
      { nome: 'Mangueira e difusor', ponto: [120, 210], marca: [60, 240] },
      { nome: 'Rótulo: agente, classes de fogo e validade da recarga', ponto: [226, 200], marca: [320, 200] },
    ],
  },
  'extintor-uso': {
    titulo: 'Usando o extintor',
    vb: '0 0 400 260',
    desenho: (
      <g>
        {['Tire o pino', 'Aponte na base', 'Aperte o gatilho', 'Varra de lado'].map((t, i) => (
          <g key={t}>
            <rect x={8 + i * 98} y="20" width="88" height="200" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            <text x={52 + i * 98} y="245" textAnchor="middle" fontSize="11" fontWeight="700" fill={L}>{t}</text>
          </g>
        ))}
        <rect x="30" y="90" width="40" height="100" rx="16" fill="#DC2626" /><path d="M42 80 h20" stroke="#111827" strokeWidth="5" /><path d="M50 70 l-25 -15" stroke="#64748B" strokeWidth="4" /><circle cx="22" cy="53" r="5" fill="none" stroke="#64748B" strokeWidth="3" />
        <path d="M150 200 q-10 -30 10 -50 q5 20 15 10 q10 30 -5 40z" fill="#F97316" /><path d="M110 120 L148 192" stroke="#111827" strokeWidth="6" />
        <path d="M110 200 H190" stroke="#78716C" strokeWidth="3" />
        <path d="M228 120 h40 M228 120 q-6 10 0 20 h40" stroke="#111827" strokeWidth="5" fill="none" /><path d="M248 150 v30" stroke="#0E4A5B" strokeWidth="6" />
        <path d="M325 180 Q350 160 375 180" stroke="#0E4A5B" strokeWidth="5" fill="none" />
        <path d="M322 178 l-2 -10 M378 178 l2 -10" stroke="#0E4A5B" strokeWidth="5" />
        <path d="M350 120 L350 165" stroke="#111827" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Rompa o lacre e tire o pino', ponto: [22, 53], marca: [52, 10] },
      { nome: 'Aponte o jato para a base do fogo, não para a chama', ponto: [150, 190], marca: [150, 10] },
      { nome: 'Aperte o gatilho com firmeza', ponto: [248, 128], marca: [248, 10] },
      { nome: 'Varra de um lado para o outro, avançando devagar', ponto: [350, 172], marca: [346, 10] },
    ],
  },
  'saida-emergencia': {
    titulo: 'Saída de emergência livre e sinalizada (NR-23, 3.3 a 3.5)',
    desenho: (
      <g>
        <rect x="120" y="60" width="160" height="220" fill="#E2E8F0" stroke={L} strokeWidth="3" />
        <rect x="140" y="80" width="120" height="200" fill="#94A3B8" stroke={L} />
        <rect x="150" y="160" width="100" height="12" rx="4" fill="#F8FAFC" stroke={L} />
        <rect x="130" y="20" width="140" height="34" rx="4" fill="#16A34A" />
        <text x="200" y="43" textAnchor="middle" fontSize="15" fontWeight="800" fill="#F8FAFC">SAÍDA →</text>
        <rect x="300" y="210" width="26" height="60" rx="8" fill="#DC2626" stroke={L} />
        <path d="M60 280 H340" stroke="#78716C" strokeWidth="4" />
        <path d="M40 260 h50 l-8 -8 M90 260 l-8 8" stroke="#16A34A" strokeWidth="4" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Placa indicando a saída e o sentido', ponto: [200, 37], marca: [330, 30] },
      { nome: 'Porta que abre fácil por dentro, nunca trancada no expediente', ponto: [200, 166], marca: [60, 120] },
      { nome: 'Caminho sem caixa, palete ou material', ponto: [65, 260], marca: [30, 200] },
      { nome: 'Extintor sinalizado e desobstruído', ponto: [313, 240], marca: [380, 180] },
    ],
  },
  'rotulo-ghs': {
    titulo: 'Rótulo de produto químico (NR-26, 26.4.2.2)',
    desenho: (
      <g>
        <rect x="20" y="20" width="360" height="260" rx="6" fill="#F8FAFC" stroke={L} strokeWidth="3" />
        <text x="40" y="50" fontSize="16" fontWeight="800" fill={L}>THINNER 2750</text>
        <text x="40" y="68" fontSize="10" fill="#475569">Contém: tolueno, xileno, acetato de etila</text>
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(${70 + i * 80} 120) rotate(45)`}>
            <rect x="-26" y="-26" width="52" height="52" fill="#F8FAFC" stroke="#DC2626" strokeWidth="5" />
          </g>
        ))}
        <path d="M70 135 q-10 -12 0 -26 q4 12 10 6 q6 14 -10 20z" fill={L} />
        <path d="M150 105 v15 M150 112 q-12 4 -10 18 h20 q2 -14 -10 -18" stroke={L} strokeWidth="3" fill="none" />
        <text x="250" y="110" fontSize="18" fontWeight="900" fill="#DC2626">PERIGO</text>
        <text x="40" y="190" fontSize="11" fill={L}>H225 Líquido e vapores altamente inflamáveis.</text>
        <text x="40" y="206" fontSize="11" fill={L}>H336 Pode provocar sonolência ou vertigem.</text>
        <text x="40" y="232" fontSize="11" fill={L}>P210 Mantenha afastado do calor e de faíscas.</text>
        <text x="40" y="248" fontSize="11" fill={L}>P261 Evite inalar os vapores.</text>
        <text x="40" y="270" fontSize="10" fill="#475569">Fornecedor e telefone de emergência</text>
      </g>
    ),
    pecas: [
      { nome: 'Identificação e composição do produto', ponto: [178, 44], marca: [320, 44] },
      { nome: 'Pictogramas de perigo', ponto: [110, 120], marca: [110, 160] },
      { nome: 'Palavra de advertência: PERIGO ou ATENÇÃO', ponto: [336, 104], marca: [370, 145] },
      { nome: 'Frases de perigo (H)', ponto: [302, 198], marca: [370, 198] },
      { nome: 'Frases de precaução (P)', ponto: [302, 240], marca: [370, 240] },
    ],
  },
  'protecao-sol': {
    titulo: 'Proteção no trabalho a céu aberto',
    desenho: (
      <g>
        <circle cx="340" cy="50" r="26" fill="#FACC15" />
        {Array.from({ length: 8 }).map((_, i) => { const a = (i * Math.PI) / 4; return <path key={i} d={`M${340 + r1(Math.cos(a) * 34)} ${50 + r1(Math.sin(a) * 34)} L${340 + r1(Math.cos(a) * 46)} ${50 + r1(Math.sin(a) * 46)}`} stroke="#FACC15" strokeWidth="4" />; })}
        <Boneco cinto={false} mangaLonga x={180} y={285} s={2.2} cor="#0E4A5B" />
        <path d="M140 46 Q180 10 220 46 Z" fill="#F5B83D" stroke={L} strokeWidth="2" />
        <path d="M150 46 L140 80 L160 80 Z M210 46 L220 80 L200 80 Z" fill="#F8FAFC" stroke={L} />
        <rect x="270" y="170" width="30" height="60" rx="8" fill="#38BDF8" stroke={L} strokeWidth="2" />
        <rect x="278" y="160" width="14" height="12" fill="#0EA5E9" />
        <rect x="70" y="160" width="22" height="40" rx="6" fill="#F97316" stroke={L} />
        <text x="81" y="185" textAnchor="middle" fontSize="9" fontWeight="700" fill="#F8FAFC">FPS</text>
      </g>
    ),
    pecas: [
      { nome: 'Chapéu ou capacete com aba e proteção da nuca', ponto: [180, 30], marca: [100, 25] },
      { nome: 'Manga comprida e roupa leve, de cor clara', ponto: [150, 130], marca: [60, 110] },
      { nome: 'Protetor solar, reaplicado durante o dia', ponto: [81, 180], marca: [30, 230] },
      { nome: 'Água fresca à vontade, beba antes de ter sede', ponto: [285, 200], marca: [360, 160] },
      { nome: 'Serviço pesado nas horas mais frescas, com pausas na sombra', ponto: [340, 50], marca: [380, 110] },
    ],
  },
  'coleta-cores': {
    cores: true,
    titulo: 'Cores da coleta seletiva (Resolução CONAMA 275/2001)',
    desenho: (
      <g>
        {[['#2563EB', 'papel'], ['#DC2626', 'plástico'], ['#16A34A', 'vidro'], ['#FACC15', 'metal'], ['#92400E', 'orgânico'], ['#F97316', 'perigoso'], ['#111827', 'madeira'], ['#9CA3AF', 'não recicl.']].map(([c, t], i) => {
          const x = 12 + (i % 4) * 97; const y = 20 + Math.floor(i / 4) * 140;
          return (
            <g key={t}>
              <path d={`M${x + 8} ${y + 20} h64 l-6 90 h-52 z`} fill={c} stroke={L} strokeWidth="2" />
              <rect x={x + 2} y={y + 8} width="76" height="14" rx="3" fill={c} stroke={L} strokeWidth="2" />
              <text x={x + 40} y={y + 128} textAnchor="middle" fontSize="12" fontWeight="700" fill={L}>{t}</text>
            </g>
          );
        })}
      </g>
    ),
    pecas: [
      { nome: 'Laranja: resíduo perigoso (óleo, solvente, estopa suja, lâmpada)', ponto: [149, 200], marca: [100, 150] },
      { nome: 'Cinza: o que não dá para reciclar', ponto: [343, 200], marca: [388, 160] },
      { nome: 'Na dúvida, pergunte antes de jogar: misturar estraga a reciclagem', ponto: [200, 80], marca: [200, 12] },
    ],
  },
  'epi-agrotoxico': {
    titulo: 'Vestimenta e EPI na aplicação de agrotóxico',
    desenho: (
      <g>
        <Boneco cinto={false} mangaLonga x={200} y={285} s={2.3} cor="#E2E8F0" />
        <path d="M160 40 Q200 5 240 40 Z" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <path d="M160 40 L150 85 L170 80 Z M240 40 L250 85 L230 80 Z" fill="#F8FAFC" stroke={L} />
        <rect x="180" y="38" width="40" height="22" rx="4" fill={VIDRO} fillOpacity="0.8" stroke={L} />
        <path d="M185 64 Q200 78 215 64 Z" fill="#64748B" />
        <path d="M175 110 H225 L232 220 H168 Z" fill="#E0F2FE" fillOpacity="0.9" stroke="#0369A1" strokeWidth="2" />
        <path d="M150 150 l-10 30 l18 4 z M250 150 l10 30 l-18 4 z" fill="#16A34A" stroke={L} />
        <rect x="160" y="266" width="32" height="20" rx="4" fill="#F8FAFC" stroke={L} /><rect x="208" y="266" width="32" height="20" rx="4" fill="#F8FAFC" stroke={L} />
      </g>
    ),
    pecas: [
      { nome: 'Boné árabe: protege cabeça e nuca', ponto: [200, 22], marca: [110, 25] },
      { nome: 'Viseira facial', ponto: [200, 48], marca: [300, 30] },
      { nome: 'Respirador indicado na bula', ponto: [200, 70], marca: [300, 80] },
      { nome: 'Jaleco e calça hidrorrepelentes, com avental na preparação', ponto: [200, 160], marca: [310, 150] },
      { nome: 'Luvas de nitrila', ponto: [150, 170], marca: [70, 180] },
      { nome: 'Bota impermeável, com a calça por fora', ponto: [176, 276], marca: [90, 270] },
    ],
  },
  'descarte-perfuro': {
    titulo: 'Descarte de perfurocortante (NR-32)',
    desenho: (
      <g>
        <rect x="120" y="70" width="160" height="200" fill="#FACC15" stroke={L} strokeWidth="3" />
        <path d="M150 70 L170 40 H230 L250 70" fill="#FDE68A" stroke={L} strokeWidth="2" />
        <path d="M120 110 H280" stroke="#DC2626" strokeWidth="3" strokeDasharray="8 4" />
        <path d="M130 270 V150 H270 V270" fill="#FEF3C7" />
        <path d="M140 200 l40 -30 M180 230 l50 -20 M200 180 l40 10" stroke="#64748B" strokeWidth="4" />
        <text x="200" y="250" textAnchor="middle" fontSize="12" fontWeight="800" fill={L}>PERFUROCORTANTE</text>
        <path d="M100 270 H300 M110 270 V290 M290 270 V290" stroke="#475569" strokeWidth="5" />
        <path d="M330 50 L355 75 M300 80 l40 -40" stroke="#64748B" strokeWidth="5" />
        <path d="M318 64 l14 14" stroke="#16A34A" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Caixa rígida própria, identificada', ponto: [150, 205], marca: [60, 205] },
      { nome: 'Linha de enchimento: no máximo até 5 cm abaixo da boca (32.5.3.2)', ponto: [200, 110], marca: [350, 120] },
      { nome: 'Suporte exclusivo, com a boca à vista (32.5.3.2.1)', ponto: [200, 272], marca: [340, 290] },
      { nome: 'Agulha vai direto na caixa: proibido reencapar ou desconectar com a mão (32.2.4.15)', ponto: [330, 60], marca: [380, 30] },
    ],
  },
  'faca-segura': {
    titulo: 'Faca, chaira e proteção no frigorífico',
    desenho: (
      <g>
        <path d="M40 200 H200 L240 185 L200 215 H40 Z" fill="#CBD5E1" stroke={L} strokeWidth="2" />
        <rect x="10" y="195" width="40" height="22" rx="6" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <path d="M60 120 H230" stroke="#64748B" strokeWidth="10" strokeLinecap="round" />
        <rect x="20" y="110" width="40" height="22" rx="6" fill="#DC2626" stroke={L} />
        <path d="M290 110 C270 140 270 200 300 240 L360 240 C380 200 380 140 360 110 Z" fill="#94A3B8" stroke={L} strokeWidth="2" />
        {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M282 ${130 + i * 18} H372`} stroke="#E2E8F0" strokeWidth="2" />)}
        {Array.from({ length: 5 }).map((_, i) => <path key={i} d={`M${295 + i * 16} 112 V238`} stroke="#E2E8F0" strokeWidth="2" />)}
      </g>
    ),
    pecas: [
      { nome: 'Faca afiada pelo setor de afiação: faca cega exige mais força (36.8.10.2)', ponto: [150, 207], marca: [150, 270] },
      { nome: 'Cabo antiderrapante e limpo', ponto: [30, 206], marca: [30, 260] },
      { nome: 'Chaira: só quem foi treinado (36.8.10.5)', ponto: [150, 120], marca: [150, 60] },
      { nome: 'Luva de malha de aço na mão que segura a peça, quando a análise indicar. Nunca em máquina', ponto: [330, 175], marca: [330, 60] },
    ],
  },
  caldeira: {
    titulo: 'Caldeira e seus dispositivos de segurança (13.4.1.2)',
    desenho: (
      <g>
        <rect x="60" y="110" width="240" height="140" rx="60" fill="#CBD5E1" stroke={L} strokeWidth="3" />
        <path d="M70 250 h20 v30 M270 250 h20 v30 M50 280 H320" stroke="#475569" strokeWidth="6" />
        <rect x="20" y="170" width="40" height="50" fill="#F97316" stroke={L} />
        <path d="M30 195 q5 -12 10 0 q5 -12 10 0" stroke="#FACC15" strokeWidth="3" fill="none" />
        <path d="M120 110 V70 H150" stroke="#475569" strokeWidth="6" fill="none" />
        <rect x="150" y="58" width="30" height="24" rx="4" fill="#DC2626" stroke={L} />
        <path d="M165 58 V40" stroke="#DC2626" strokeWidth="5" />
        <path d="M220 110 V85" stroke="#475569" strokeWidth="5" />
        <circle cx="220" cy="68" r="18" fill="#F8FAFC" stroke={L} strokeWidth="3" />
        <path d="M220 68 l10 -8" stroke="#DC2626" strokeWidth="3" />
        <rect x="305" y="130" width="16" height="80" rx="4" fill={VIDRO} stroke={L} strokeWidth="2" />
        <rect x="307" y="165" width="12" height="43" fill="#38BDF8" />
        <path d="M300 140 h5 M300 200 h5" stroke={L} strokeWidth="3" />
        <rect x="335" y="150" width="50" height="40" rx="4" fill="#FACC15" stroke={L} />
        <text x="360" y="174" textAnchor="middle" fontSize="10" fontWeight="700" fill={L}>nível</text>
        <rect x="110" y="190" width="110" height="40" rx="4" fill="#F8FAFC" stroke={L} />
        <text x="165" y="207" textAnchor="middle" fontSize="10" fontWeight="700" fill={L}>PMTA 10 kgf/cm²</text>
        <text x="165" y="222" textAnchor="middle" fontSize="9" fill={L}>categoria B</text>
        <path d="M60 140 H30 V110" stroke="#2563EB" strokeWidth="5" fill="none" />
      </g>
    ),
    pecas: [
      { nome: 'Válvula de segurança ajustada até a PMTA (alínea a)', ponto: [165, 50], marca: [100, 25] },
      { nome: 'Manômetro: indica a pressão do vapor (alínea b)', ponto: [220, 68], marca: [290, 30] },
      { nome: 'Visor de nível da água', ponto: [313, 185], marca: [340, 110] },
      { nome: 'Controle automático de nível com intertravamento (alínea e)', ponto: [360, 190], marca: [380, 240] },
      { nome: 'Placa de identificação com a PMTA e a categoria (13.4.1.3)', ponto: [165, 230], marca: [180, 290] },
      { nome: 'Alimentação de água', ponto: [30, 115], marca: [25, 60] },
      { nome: 'Fornalha (queimador)', ponto: [40, 195], marca: [25, 260] },
    ],
  },
  forno: {
    titulo: 'Forno industrial (NR-14)',
    desenho: (
      <g>
        <rect x="80" y="90" width="220" height="170" fill="#7C2D12" stroke={L} strokeWidth="3" />
        <rect x="100" y="110" width="180" height="130" fill="#FDBA74" stroke="#9A3412" strokeWidth="4" />
        <path d="M150 240 q10 -40 20 -10 q10 -50 20 -5 q10 -40 20 0" fill="#F97316" />
        <rect x="170" y="20" width="40" height="70" fill="#64748B" stroke={L} />
        <path d="M180 18 q-10 -12 0 -18 M200 18 q10 -12 0 -18" stroke="#94A3B8" strokeWidth="3" fill="none" />
        <rect x="20" y="200" width="60" height="26" rx="4" fill="#94A3B8" stroke={L} />
        <circle cx="45" cy="190" r="10" fill="#16A34A" stroke={L} />
        <path d="M300 260 H360 V170 H300" stroke="#475569" strokeWidth="5" fill="none" />
        <path d="M310 260 V170 M330 260 V170 M350 260 V170" stroke="#475569" strokeWidth="2" />
        <path d="M0 260 H400" stroke="#78716C" strokeWidth="4" />
      </g>
    ),
    pecas: [
      { nome: 'Revestimento refratário: segura o calor dentro (14.3.1)', ponto: [100, 175], marca: [30, 120] },
      { nome: 'Chaminé dimensionada para os gases saírem (14.3.4)', ponto: [190, 50], marca: [270, 30] },
      { nome: 'Queimador com proteção contra falha de chama e retrocesso (14.3.3)', ponto: [45, 210], marca: [30, 285] },
      { nome: 'Escada e plataforma seguras para acesso (14.3.2.1)', ponto: [330, 220], marca: [385, 140] },
    ],
  },
  paiol: {
    titulo: 'Depósito de explosivos (paiol) — NR-19, item 5',
    desenho: (
      <g>
        <path d="M0 270 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="60" y="80" width="280" height="190" fill="#D6D3D1" stroke={L} strokeWidth="3" />
        <rect x="75" y="95" width="250" height="175" fill="#F5F5F4" stroke={L} strokeWidth="2" />
        <path d="M50 80 L200 30 L350 80" fill="#A8A29E" stroke={L} strokeWidth="3" />
        {[0, 1, 2].map((i) => <rect key={i} x={95 + i * 55} y="190" width="45" height="80" fill="#C8A26B" stroke={L} />)}
        <path d="M265 190 V270 M320 190 V270" stroke="#94A3B8" strokeDasharray="5 4" strokeWidth="2" />
        <path d="M120 95 V185" stroke="#DC2626" strokeWidth="2" />
        <text x="128" y="145" fontSize="11" fontWeight="700" fill="#991B1B">≥ 0,70 m</text>
        <rect x="290" y="105" width="26" height="18" rx="3" fill="#0E4A5B" />
        <circle cx="303" cy="114" r="4" fill="#4ADE80" />
      </g>
    ),
    pecas: [
      { nome: 'Paredes duplas com vão de pelo menos 0,50 m (5.1.1), material que não queima (5.2)', ponto: [68, 180], marca: [20, 140] },
      { nome: 'Pilha até 60% da área e 0,70 m livres até o teto (5.6)', ponto: [120, 140], marca: [180, 70] },
      { nome: 'Área livre para circular e inspecionar', ponto: [290, 230], marca: [370, 230] },
      { nome: 'Monitoramento eletrônico permanente (5.3)', ponto: [303, 114], marca: [370, 60] },
    ],
  },
  'acesso-navio': {
    titulo: 'Acesso seguro à embarcação',
    desenho: (
      <g>
        <rect x="0" y="230" width="400" height="70" fill="#0EA5E9" fillOpacity="0.5" />
        <rect x="0" y="200" width="150" height="30" fill="#A8A29E" stroke={L} />
        <path d="M230 60 H400 V230 H250 Z" fill="#475569" stroke={L} strokeWidth="2" />
        <path d="M120 200 L250 100" stroke="#F59E0B" strokeWidth="8" />
        <path d="M118 185 L248 85" stroke="#F59E0B" strokeWidth="3" />
        <path d="M130 205 Q190 230 250 112" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" fill="none" />
        <path d="M140 210 L240 120 M150 214 L246 130 M165 218 L250 140" stroke="#94A3B8" strokeWidth="1.5" />
        <Boneco cinto={false} x={175} y={170} s={0.8} />
        <path d="M168 120 h14 v20 h-14z" fill="#F97316" />
        <circle cx="60" cy="185" r="14" fill="none" stroke="#F97316" strokeWidth="6" />
      </g>
    ),
    pecas: [
      { nome: 'Escada de portaló firme, com corrimão dos dois lados', ponto: [200, 135], marca: [180, 40] },
      { nome: 'Rede de proteção embaixo da escada (NR-29, 29.9.7.3.4)', ponto: [190, 214], marca: [200, 285] },
      { nome: 'Colete salva-vidas quando há risco de cair na água', ponto: [175, 130], marca: [90, 100] },
      { nome: 'Boia com retinida à mão no cais', ponto: [60, 185], marca: [25, 150] },
    ],
  },
  'trabalho-quente': {
    titulo: 'Trabalho a quente com permissão e observador',
    desenho: (
      <g>
        <path d="M0 270 H400" stroke="#78716C" strokeWidth="4" />
        <Boneco cinto={false} mangaLonga x={150} y={268} s={1.1} />
        <rect x="136" y="122" width="28" height="22" rx="4" fill="#111827" />
        <path d="M168 200 L215 225" stroke="#334155" strokeWidth="6" />
        <path d="M218 228 l10 -10 M220 230 l14 -2 M218 232 l8 12" stroke="#FACC15" strokeWidth="3" />
        <rect x="225" y="230" width="60" height="40" fill="#94A3B8" stroke={L} />
        <path d="M60 150 H110 V270 H60Z" fill="#B45309" fillOpacity="0.25" stroke="#B45309" strokeWidth="3" />
        <Boneco cinto={false} mangaLonga x={330} y={268} s={1.1} cor="#475569" />
        <rect x="355" y="210" width="20" height="45" rx="6" fill="#DC2626" stroke={L} />
        <rect x="250" y="40" width="80" height="60" rx="4" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <text x="290" y="62" textAnchor="middle" fontSize="11" fontWeight="800" fill={L}>PT</text>
        <path d="M262 75 h56 M262 88 h40" stroke="#94A3B8" strokeWidth="3" />
      </g>
    ),
    pecas: [
      { nome: 'Área limpa, seca e sem combustível nem inflamável por perto', ponto: [255, 255], marca: [250, 290] },
      { nome: 'Manta ou biombo protegendo de fagulhas', ponto: [85, 200], marca: [30, 130] },
      { nome: 'Soldador com máscara de solda, luvas e avental de raspa', ponto: [150, 130], marca: [100, 60] },
      { nome: 'Observador com extintor, do começo até depois do fim', ponto: [365, 230], marca: [385, 160] },
      { nome: 'Permissão de trabalho preenchida e no local', ponto: [290, 70], marca: [370, 40] },
    ],
  },
  'coleta-caminhao': {
    titulo: 'Coleta de lixo com segurança (NR-38)',
    desenho: (
      <g>
        <path d="M0 270 H400" stroke="#78716C" strokeWidth="4" />
        <rect x="140" y="110" width="200" height="130" rx="10" fill="#16A34A" stroke={L} strokeWidth="3" />
        <path d="M340 150 H385 V240 H340" fill="#15803D" stroke={L} strokeWidth="3" />
        <rect x="350" y="160" width="25" height="30" fill={VIDRO} />
        <rect x="100" y="120" width="40" height="120" fill="#166534" stroke={L} strokeWidth="3" />
        <rect x="80" y="235" width="60" height="10" fill="#475569" />
        {[180, 300, 360].map((x) => <circle key={x} cx={x} cy="250" r="20" fill="#111827" />)}
        <Boneco cinto={false} x={55} y={268} s={0.9} />
        <rect x="20" y="225" width="22" height="30" rx="4" fill="#475569" />
        <circle cx="300" cy="80" r="22" fill="#F8FAFC" stroke="#DC2626" strokeWidth="5" />
        <text x="300" y="86" textAnchor="middle" fontSize="13" fontWeight="900" fill={L}>10</text>
      </g>
    ),
    pecas: [
      { nome: 'Plataforma: sobe e desce só com o caminhão parado (38.6.2.2.1)', ponto: [110, 240], marca: [110, 290] },
      { nome: 'Ninguém na plataforma enquanto o compactador funciona (38.6.2.1.2)', ponto: [120, 180], marca: [40, 120] },
      { nome: 'Velocidade de até 10 km/h no setor de coleta (38.6.2.2.2)', ponto: [300, 80], marca: [380, 40] },
      { nome: 'Saco colocado no caminhão só com o veículo parado (38.6.3)', ponto: [40, 235], marca: [20, 180] },
    ],
  },
  'pt-ciclo': {
    titulo: 'O caminho da permissão de trabalho',
    desenho: (
      <g>
        <Pontas />
        {[
          { x: 20, y: 40, t: 'Planejar', c: '#E0F2FE' },
          { x: 150, y: 40, t: 'Emitir', c: '#FEF9C3' },
          { x: 280, y: 40, t: 'Liberar', c: '#DCFCE7' },
          { x: 280, y: 190, t: 'Executar', c: '#DCFCE7' },
          { x: 150, y: 190, t: 'Encerrar', c: '#F1F5F9' },
          { x: 20, y: 190, t: 'Arquivar', c: '#F1F5F9' },
        ].map((b) => (
          <g key={b.t}>
            <rect x={b.x} y={b.y} width="100" height="70" rx="10" fill={b.c} stroke={L} strokeWidth="2" />
            <text x={b.x + 50} y={b.y + 41} textAnchor="middle" fontSize="15" fontWeight="800" fill={L}>{b.t}</text>
          </g>
        ))}
        <Seta d="M122 75 H146" cor="#0E4A5B" />
        <Seta d="M252 75 H276" cor="#0E4A5B" />
        <Seta d="M330 112 V186" cor="#0E4A5B" />
        <Seta d="M278 225 H254" cor="#0E4A5B" />
        <Seta d="M148 225 H124" cor="#0E4A5B" />
        <path d="M200 112 Q200 150 270 150" stroke="#DC2626" strokeWidth="3" strokeDasharray="6 5" fill="none" />
        <text x="200" y="172" textAnchor="middle" fontSize="11" fontWeight="700" fill="#991B1B">mudou algo? para e refaz</text>
      </g>
    ),
    pecas: [
      { nome: 'Planejar: analisar a tarefa e os riscos (APR)', ponto: [70, 40], marca: [70, 15] },
      { nome: 'Emitir: quem tem autoridade preenche e assina', ponto: [200, 40], marca: [200, 15] },
      { nome: 'Liberar: conferir no local bloqueios, medições e equipamentos', ponto: [330, 40], marca: [330, 15] },
      { nome: 'Executar: só o que está escrito, pela equipe que assinou', ponto: [380, 225], marca: [390, 285] },
      { nome: 'Encerrar: área limpa, bloqueios retirados, todos fora', ponto: [200, 260], marca: [200, 290] },
      { nome: 'Arquivar a PT encerrada', ponto: [70, 260], marca: [70, 290] },
    ],
  },
  'apr-tabela': {
    titulo: 'Como se monta uma APR',
    desenho: (
      <g>
        <rect x="10" y="30" width="380" height="240" rx="8" fill="#F8FAFC" stroke={L} strokeWidth="2" />
        <rect x="10" y="30" width="380" height="40" rx="8" fill="#0E4A5B" />
        {['Etapa', 'Perigo', 'Risco', 'Controle'].map((t, i) => (
          <text key={t} x={57 + i * 95} y="56" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF">{t}</text>
        ))}
        {[105, 200, 295].map((x) => <path key={x} d={`M${x} 70 V270`} stroke="#CBD5E1" strokeWidth="2" />)}
        {[130, 190].map((y) => <path key={y} d={`M10 ${y} H390`} stroke="#CBD5E1" strokeWidth="2" />)}
        {[
          ['1. Subir', 'Escada', 'Queda', 'Escada'],
          ['2. Soltar', 'Peça', 'Prensar', 'Bloqueio'],
          ['3. Cortar', 'Faísca', 'Incêndio', 'Extintor'],
        ].map((linha, j) => linha.map((t, i) => (
          <text key={`${j}${i}`} x={57 + i * 95} y={105 + j * 60} textAnchor="middle" fontSize="12" fontWeight="600" fill={L}>{t}</text>
        )))}
      </g>
    ),
    pecas: [
      { nome: 'Etapa: o serviço dividido em passos, na ordem em que acontecem', ponto: [57, 30], marca: [57, 10] },
      { nome: 'Perigo: o que pode machucar naquele passo', ponto: [152, 30], marca: [152, 10] },
      { nome: 'Risco: o que pode acontecer com a pessoa', ponto: [247, 30], marca: [247, 10] },
      { nome: 'Controle: o que vai ser feito para não acontecer, e quem faz', ponto: [342, 30], marca: [342, 10] },
    ],
  },
} satisfies Record<string, Figura>;

export type NomeFigura = keyof typeof FIGURAS;
export const temFigura = (n: string): n is NomeFigura => n in FIGURAS;

// Estilo de traço colorido para todos os desenhos (Rodrigo, 2026-12-14): fundo branco, contorno escuro e cor chapada.
// As cores cheias ficam chapadas e um pouco mais claras, sempre com contorno escuro. O vermelho de alerta fica.
// Figuras em que a cor é a própria informação (classes de fogo, coleta seletiva, mapa de riscos) não passam por aqui.
const MANTER = new Set(['#dc2626', '#ef4444', '#b91c1c', '#fff', '#ffffff', 'none', 'transparent', 'white']);
function hexParaRgb(h: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(h);
  if (!m) return null;
  const v = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)) as [number, number, number];
}
function clarear(cor: string): string {
  const rgb = hexParaRgb(cor);
  if (!rgb) return cor;
  const [r, g, b] = rgb.map((c) => Math.round(c + (255 - c) * 0.35));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
function claro(cor: string) {
  const rgb = hexParaRgb(cor);
  return !!rgb && (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) > 225;
}
const FORMAS = new Set(['rect', 'circle', 'ellipse', 'path', 'polygon']);
const JA_EM_TRACO = new Set<unknown>([Gente, Chao, Boneco, Sinal]);
function emTraco(no: ReactNode): ReactNode {
  return Children.map(no, (filho) => {
    if (!isValidElement(filho)) return filho;
    const el = filho as ReactElement<Record<string, unknown>>;
    if (JA_EM_TRACO.has(el.type)) return el; // pessoas e chão já vêm no estilo novo, com as cores certas
    if (typeof el.type === 'function') return emTraco((el.type as (p: unknown) => ReactNode)(el.props));
    const props = el.props;
    const novos: Record<string, unknown> = {};
    const fill = typeof props.fill === 'string' ? props.fill.toLowerCase() : undefined;
    if (el.type === 'text') {
      if (fill && (fill === '#fff' || fill === '#ffffff' || fill === 'white')) novos.fill = L;
    } else if (fill && !MANTER.has(fill) && !claro(fill) && hexParaRgb(fill)) {
      novos.fill = clarear(fill);
      if (FORMAS.has(el.type as string) && !props.stroke) { novos.stroke = L; novos.strokeWidth = 1.8; }
    }
    if (props.children !== undefined && el.type !== 'text') novos.children = emTraco(props.children as ReactNode);
    return Object.keys(novos).length ? cloneElement(el, novos) : el;
  });
}

export function FiguraTecnica({ nome, compacta = false }: { nome: NomeFigura; compacta?: boolean }) {
  const f: Figura = FIGURAS[nome];
  const desenho = f.cores ? f.desenho : emTraco(f.desenho);
  const borda = f.tom === 'certo' ? 'border-success' : f.tom === 'errado' ? 'border-danger' : 'border-border';
  return (
    <figure className={`flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-white ${borda}`}>
      <figcaption className={`flex items-center gap-2 px-3 py-2 text-sm font-bold sm:text-base ${f.tom === 'certo' ? 'bg-success/10 text-success' : f.tom === 'errado' ? 'bg-danger/10 text-danger' : 'bg-background text-primary'}`}>
        {f.tom && <span aria-hidden className="text-lg">{f.tom === 'certo' ? '✓' : '✕'}</span>}
        {f.tom === 'certo' ? 'Certo: ' : f.tom === 'errado' ? 'Errado: ' : ''}{f.titulo}
      </figcaption>
      <svg viewBox={f.vb ?? '0 0 400 300'} className="max-h-[50vh] w-full flex-1" role="img" aria-label={f.titulo}>
        {desenho}
        {f.pecas.map((p, i) => (
          <g key={i}>
            <line x1={p.marca[0]} y1={p.marca[1]} x2={p.ponto[0]} y2={p.ponto[1]} stroke="#0E4A5B" strokeWidth="2" />
            <circle cx={p.ponto[0]} cy={p.ponto[1]} r="3.5" fill="#0E4A5B" />
            <circle cx={p.marca[0]} cy={p.marca[1]} r="12" fill="#0E4A5B" stroke="#fff" strokeWidth="2" />
            <text x={p.marca[0]} y={p.marca[1] + 4.5} textAnchor="middle" fontSize="13" fontWeight="800" fill="#fff">{i + 1}</text>
          </g>
        ))}
      </svg>
      <ol className={`grid gap-1 border-t border-border px-3 py-2 ${compacta ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'}`}>
        {f.pecas.map((p, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">{i + 1}</span>
            <span className="min-w-0 break-words">{p.nome}</span>
          </li>
        ))}
      </ol>
      {f.fonte && <p className="border-t border-border px-3 py-1.5 text-[11px] leading-snug text-text/55">Fonte: {f.fonte}</p>}
    </figure>
  );
}
