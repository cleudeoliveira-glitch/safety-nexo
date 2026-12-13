// Desenhos técnicos dos treinamentos: cada equipamento desenhado aqui mesmo, em SVG, com as peças numeradas
// e a legenda ao lado. Ficam nítidos na TV, pesam pouco e abrem sem internet.
// Regra: o desenho mostra a peça como ela é de verdade e com o nome usado na norma ou no mercado.
// Quando o desenho é uma comparação, "tom" diz se a cena é o jeito certo ou o errado.

import type { ReactNode } from 'react';

type Peca = { nome: string; ponto: [number, number]; marca: [number, number] };
type Figura = { titulo: string; vb?: string; desenho: ReactNode; pecas: Peca[]; tom?: 'certo' | 'errado' };

const L = '#1F2937'; // contorno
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

const FIGURAS = {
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
} satisfies Record<string, Figura>;

export type NomeFigura = keyof typeof FIGURAS;
export const temFigura = (n: string): n is NomeFigura => n in FIGURAS;

export function FiguraTecnica({ nome, compacta = false }: { nome: NomeFigura; compacta?: boolean }) {
  const f: Figura = FIGURAS[nome];
  const borda = f.tom === 'certo' ? 'border-success' : f.tom === 'errado' ? 'border-danger' : 'border-border';
  return (
    <figure className={`flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-white ${borda}`}>
      <figcaption className={`flex items-center gap-2 px-3 py-2 text-sm font-bold sm:text-base ${f.tom === 'certo' ? 'bg-success/10 text-success' : f.tom === 'errado' ? 'bg-danger/10 text-danger' : 'bg-background text-primary'}`}>
        {f.tom && <span aria-hidden className="text-lg">{f.tom === 'certo' ? '✓' : '✕'}</span>}
        {f.tom === 'certo' ? 'Certo: ' : f.tom === 'errado' ? 'Errado: ' : ''}{f.titulo}
      </figcaption>
      <svg viewBox={f.vb ?? '0 0 400 300'} className="max-h-[50vh] w-full flex-1" role="img" aria-label={f.titulo}>
        {f.desenho}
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
    </figure>
  );
}
