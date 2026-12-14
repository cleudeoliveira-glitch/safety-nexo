// Primeiros socorros em desenho de traço. São os desenhos que as empresas não trocam por foto,
// então precisam explicar sozinhos. Técnica conferida nas diretrizes vigentes (fonte em cada figura).

import { Chao, Detalhe, DESTAQUE, escurecer, PONTO, Gente, Membro, PELE, ROUPA, ROUPA_2, SetaTraco, TRACO, type Figura } from '@/components/FigurasTraco';

const AHA_RCP = 'AHA 2025, Diretrizes de RCP e ACE (Suporte Básico de Vida do adulto).';
const AHA_PS = 'AHA e Cruz Vermelha Americana, Diretrizes de Primeiros Socorros 2024.';

export const FIGURAS_SOCORRO = {
  rcp: {
    cores: true, // já desenhada em traço
    titulo: 'Compressões no peito (adulto)',
    fonte: `${AHA_RCP} Mãos na metade de baixo do esterno; afundar pelo menos 5 cm, sem passar de 6 cm; 100 a 120 por minuto; deixar o peito voltar todo.`,
    desenho: (
      <g>
        <Chao y={262} />
        {/* Socorrista ajoelhado do outro lado da vítima: pernas atrás dela; braços esticados por cima */}
        <Gente frente={1} partes="semBracoCa" pose={{ cabeca: [298, 110], pescoco: [284, 128], quadril: [236, 186], pernaLa: [[250, 240], [200, 248]], peLa: [190, 236], pernaCa: [[244, 242], [194, 250]], peCa: [184, 238], bracoLa: [[284, 172], [286, 210]] }} />
        <Gente roupa={ROUPA_2} frente={-1} pose={{ cabeca: [336, 234], pescoco: [314, 238], quadril: [190, 240], pernaLa: [[130, 242], [72, 246]], peLa: [68, 230], pernaCa: [[130, 244], [70, 248]], peCa: [64, 232], bracoCa: [[262, 250], [222, 252]] }} />
        <Gente frente={1} partes="bracoCa" pose={{ cabeca: [298, 110], pescoco: [284, 128], quadril: [236, 186], bracoCa: [[282, 172], [284, 210]] }} />
        <ellipse cx="285" cy="219" rx="12" ry="4.5" fill={PONTO} stroke={escurecer(PONTO, 0.3)} strokeWidth="1.5" />
        <ellipse cx="285" cy="214" rx="11" ry="4.5" fill={PONTO} stroke={escurecer(PONTO, 0.3)} strokeWidth="1.5" />
        {/* Linha de prumo: ombro em cima das mãos */}
        <path d="M285 132 V206" stroke={TRACO} strokeWidth="1.2" strokeDasharray="4 4" />
        {/* Afunda e volta */}
        <SetaTraco d="M316 168 V206" />
        <SetaTraco d="M332 206 V170" cor="#0E7490" />
        <text x="350" y="186" fontSize="12" fontWeight="700" fill={TRACO}>5 a 6 cm</text>
        <text x="350" y="200" fontSize="11" fill={TRACO}>e volta</text>
        {/* Detalhe: onde as mãos ficam */}
        <Detalhe x={12} y={14} w={128} h={128} titulo="Onde pôr as mãos">
          <path d="M40 50 Q76 36 112 50 L118 132 H34Z" fill={ROUPA_2} stroke={TRACO} strokeWidth="2" />
          <path d="M76 46 V112" stroke={TRACO} strokeWidth="2" />
          <path d="M58 60 Q48 80 52 104 M94 60 Q104 80 100 104" stroke={TRACO} strokeWidth="1.2" fill="none" opacity="0.6" />
          <ellipse cx="76" cy="98" rx="15" ry="11" fill={PONTO} stroke={TRACO} strokeWidth="2.5" />
          <ellipse cx="76" cy="95" rx="13" ry="9" fill={PONTO} stroke={TRACO} strokeWidth="2.5" />
          <path d="M66 92 h20 M66 97 h20" stroke={TRACO} strokeWidth="1" opacity="0.6" />
        </Detalhe>
      </g>
    ),
    pecas: [
      { nome: 'Uma mão sobre a outra, no centro do peito (metade de baixo do osso do meio do peito)', ponto: [76, 98], marca: [76, 160] },
      { nome: 'Braços esticados, ombros bem em cima das mãos', ponto: [282, 165], marca: [214, 120] },
      { nome: 'Afunde de 5 a 6 cm, de 100 a 120 vezes por minuto (umas 2 por segundo)', ponto: [316, 180], marca: [316, 140] },
      { nome: 'Solte o peso: o peito volta todo antes da próxima', ponto: [332, 186], marca: [372, 150] },
      { nome: 'Vítima de costas, no chão ou em superfície firme', ponto: [150, 244], marca: [130, 286] },
    ],
  },
  heimlich: {
    cores: true, // já desenhada em traço
    titulo: 'Engasgo grave em adulto: 5 tapas e 5 compressões',
    fonte: `${AHA_RCP} Engasgo grave no adulto: ciclos de 5 golpes nas costas e 5 compressões abdominais até o objeto sair ou a pessoa desmaiar. Gestante ou pessoa que não dá para abraçar: compressões no peito.`,
    desenho: (
      <g>
        <Chao y={280} />
        <path d="M200 40 V270" stroke={TRACO} strokeWidth="1.2" strokeDasharray="5 5" opacity="0.5" />
        <text x="100" y="26" textAnchor="middle" fontSize="13" fontWeight="800" fill={TRACO}>1. Cinco tapas nas costas</text>
        <text x="300" y="26" textAnchor="middle" fontSize="13" fontWeight="800" fill={TRACO}>2. Cinco compressões</text>

        {/* Quadro 1: socorrista atrás e ao lado, mão de trás erguida; vítima inclinada para frente, mãos no pescoço */}
        <Gente frente={1} partes="semBracoCa" pose={{ cabeca: [58, 90], pescoco: [62, 110], quadril: [58, 180], pernaLa: [[72, 228], [80, 274]], peLa: [94, 274], pernaCa: [[48, 228], [38, 274]], peCa: [52, 274], bracoLa: [[88, 110], [110, 92]] }} />
        <Gente roupa={ROUPA_2} frente={1} pose={{ cabeca: [168, 126], pescoco: [148, 128], quadril: [110, 182], pernaLa: [[124, 228], [116, 274]], peLa: [130, 274], pernaCa: [[108, 228], [98, 274]], peCa: [112, 274], bracoLa: [[150, 164], [162, 142]], bracoCa: [[146, 166], [158, 144]] }} />
        <Gente frente={1} partes="bracoCa" pose={{ cabeca: [58, 90], pescoco: [62, 110], quadril: [58, 180], bracoCa: [[90, 150], [128, 140]] }} />
        {/* Marcas do tapa entre as escápulas */}
        <path d="M120 112 l-6 -7 M130 108 l0 -10 M140 112 l6 -7 M146 122 l9 -3" stroke={PONTO} strokeWidth="2.6" strokeLinecap="round" />
        <text x="150" y="104" fontSize="18" fontWeight="800" fill={PONTO}>5x</text>

        {/* Quadro 2: socorrista atrás, abraça pela cintura; punho um pouco acima do umbigo */}
        <Gente frente={-1} partes="semBracoCa" pose={{ cabeca: [306, 90], pescoco: [302, 110], quadril: [300, 180], pernaLa: [[314, 228], [322, 274]], peLa: [308, 274], pernaCa: [[292, 228], [300, 274]], peCa: [286, 274], bracoLa: [[276, 172], [254, 166]] }} />
        <Gente roupa={ROUPA_2} frente={-1} pose={{ cabeca: [252, 102], pescoco: [260, 118], quadril: [266, 184], pernaLa: [[260, 230], [256, 274]], peLa: [242, 274], pernaCa: [[270, 230], [272, 274]], peCa: [258, 274], bracoLa: [[250, 158], [252, 132]], bracoCa: [[242, 156], [248, 134]] }} />
        <Gente frente={-1} partes="bracoCa" punho="ca" pose={{ cabeca: [306, 90], pescoco: [302, 110], quadril: [300, 180], bracoCa: [[282, 176], [252, 164]] }} />
        {/* Puxa para dentro e para cima */}
        <SetaTraco d="M232 178 Q222 160 232 142" cor={PONTO} />
        <SetaTraco d="M222 192 Q210 168 220 150" cor={PONTO} larg={2.4} />
      </g>
    ),
    pecas: [
      { nome: 'Engasgo grave: não fala, não tosse, leva a mão ao pescoço. Peça para ligarem 192', ponto: [166, 128], marca: [186, 64] },
      { nome: 'Incline a pessoa para frente e dê 5 tapas firmes entre as escápulas, com a base da mão', ponto: [112, 94], marca: [24, 60] },
      { nome: 'Por trás, punho fechado um pouco acima do umbigo; puxe para dentro e para cima, 5 vezes', ponto: [250, 166], marca: [372, 150] },
      { nome: 'Repita 5 tapas e 5 compressões até sair. Desmaiou: deite, ligue 192 e comece as compressões no peito', ponto: [200, 200], marca: [200, 240] },
    ],
  },
  sangramento: {
    cores: true, // já desenhada em traço
    titulo: 'Sangramento: pressão firme no lugar',
    fonte: `${AHA_PS} Pressão direta com a mão para controlar o sangramento; torniquete só em sangramento grave de braço ou perna, por quem foi treinado.`,
    desenho: (
      <g>
        {/* Antebraço da vítima, de lado, com o corte coberto */}
        <Membro pts={[[30, 220], [250, 190]]} w={46} cor={PELE} />
        <path d="M250 190 q30 -4 50 4 q20 6 20 16 q-2 10 -24 10 q-26 2 -46 -2" fill={PELE} stroke={TRACO} strokeWidth="2.5" />
        <path d="M300 196 q12 2 16 8 M298 206 q14 2 18 8" stroke={TRACO} strokeWidth="1.5" fill="none" />
        {/* Gaze */}
        <rect x="118" y="178" width="64" height="40" rx="3" fill="#fff" stroke={TRACO} strokeWidth="2" transform="rotate(-8 150 198)" />
        <path d="M128 188 h44 M128 198 h44 M128 208 h44" stroke={TRACO} strokeWidth="1" opacity="0.4" transform="rotate(-8 150 198)" />
        <path d="M120 214 q-6 8 -2 14 q6 2 6 -6" fill={DESTAQUE} stroke={DESTAQUE} strokeWidth="1" />
        {/* Mão do socorrista, de luva, deitada sobre a gaze e apertando */}
        <g transform="translate(0 26)">
        <Membro pts={[[300, 40], [214, 150]]} w={36} cor="#93C5FD" />
        <path d="M224 140 L130 146 Q104 148 104 162 Q104 176 130 176 L226 178 Z" fill="#93C5FD" stroke={TRACO} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M196 142 q-10 -22 -34 -20 q-12 2 -8 12 q4 8 20 10" fill="#93C5FD" stroke={TRACO} strokeWidth="2.5" />
        <path d="M128 156 h54 M126 166 h56" stroke={TRACO} strokeWidth="1.5" opacity="0.6" />
        </g>
        <SetaTraco d="M150 84 V136" />
        <text x="162" y="100" fontSize="12" fontWeight="700" fill={TRACO}>aperte</text>
        <text x="162" y="114" fontSize="12" fontWeight="700" fill={TRACO}>sem soltar</text>
        <path d="M30 262 H370" stroke={TRACO} strokeWidth="1" opacity="0.3" />
      </g>
    ),
    pecas: [
      { nome: 'Calce luvas antes de tocar no sangue', ponto: [262, 116], marca: [350, 120] },
      { nome: 'Pano limpo ou gaze em cima do corte', ponto: [176, 206], marca: [240, 250] },
      { nome: 'Aperte firme com a mão e não solte para olhar', ponto: [150, 108], marca: [80, 80] },
      { nome: 'Encharcou: ponha outro pano por cima, sem tirar o primeiro', ponto: [126, 214], marca: [70, 256] },
    ],
  },
  queimadura: {
    cores: true, // já desenhada em traço
    titulo: 'Queimadura: água corrente fria',
    fonte: `${AHA_PS} Esfriar logo com água corrente limpa, de 5 a 20 minutos; tirar anéis, relógio e o que apertar; depois cobrir solto com pano limpo.`,
    desenho: (
      <g>
        {/* Torneira */}
        <path d="M150 30 H230 V54 H206 V72 H174 V54 H150Z" fill="#fff" stroke={TRACO} strokeWidth="2.5" />
        <rect x="182" y="72" width="16" height="12" fill="#fff" stroke={TRACO} strokeWidth="2.5" />
        <path d="M178 22 h24" stroke={TRACO} strokeWidth="5" strokeLinecap="round" />
        {/* Água */}
        <path d="M184 86 C182 120 176 150 172 176 M190 86 C190 120 188 150 186 176 M196 86 C198 120 200 150 202 176" stroke="#0EA5E9" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        {/* Braço e mão embaixo da água */}
        <Membro pts={[[20, 230], [150, 196]]} w={44} cor={PELE} />
        <path d="M150 196 q34 -12 64 -6 q22 4 30 12 q2 8 -8 8 h-34 q-20 8 -48 10" fill={PELE} stroke={TRACO} strokeWidth="2.5" />
        <path d="M214 196 h26 M214 204 h22" stroke={TRACO} strokeWidth="1.5" />
        <path d="M160 200 q10 -8 20 -2 q8 8 -2 14 q-12 4 -18 -4z" fill="#FECACA" stroke={DESTAQUE} strokeWidth="1.5" />
        {/* Anel e relógio fora */}
        <circle cx="320" cy="120" r="12" fill="none" stroke={TRACO} strokeWidth="3" />
        <rect x="300" y="160" width="40" height="22" rx="5" fill="#fff" stroke={TRACO} strokeWidth="2.5" />
        <path d="M306 160 v-10 h28 v10 M306 182 v10 h28 v-10" stroke={TRACO} strokeWidth="2" fill="none" />
        <SetaTraco d="M250 160 Q280 140 296 128" cor={TRACO} larg={2} />
        <text x="320" y="214" textAnchor="middle" fontSize="11" fontWeight="700" fill={TRACO}>tire antes</text>
        <text x="320" y="228" textAnchor="middle" fontSize="11" fontWeight="700" fill={TRACO}>de inchar</text>
        {/* O que não fazer */}
        <g transform="translate(40 40)">
          <rect x="0" y="0" width="92" height="62" rx="8" fill="#fff" stroke={DESTAQUE} strokeWidth="2" />
          <text x="46" y="20" textAnchor="middle" fontSize="10.5" fontWeight="800" fill={DESTAQUE}>NÃO PASSE</text>
          <text x="46" y="36" textAnchor="middle" fontSize="10" fill={TRACO}>pasta, manteiga,</text>
          <text x="46" y="50" textAnchor="middle" fontSize="10" fill={TRACO}>pó de café, gelo</text>
        </g>
        <path d="M20 262 H380" stroke={TRACO} strokeWidth="1" opacity="0.3" />
      </g>
    ),
    pecas: [
      { nome: 'Água corrente limpa e fria, de 5 a 20 minutos', ponto: [188, 130], marca: [120, 130] },
      { nome: 'Deixe a água cair na parte queimada', ponto: [172, 202], marca: [150, 262] },
      { nome: 'Tire anel, relógio e o que apertar antes de inchar', ponto: [320, 132], marca: [370, 90] },
      { nome: 'Nada de receita caseira. Bolha: não estoure. Depois cubra solto com pano limpo', ponto: [86, 102], marca: [30, 130] },
    ],
  },
  convulsao: {
    cores: true, // já desenhada em traço
    titulo: 'Convulsão: proteja e deixe de lado (vista de cima)',
    fonte: `${AHA_PS} Não segurar a pessoa, não pôr nada na boca, deitar de lado e afastar objetos. Chamar o 192 se passar de 5 minutos, se for a primeira vez ou se houver ferimento.`,
    desenho: (
      <g>
        {/* Vista de cima: pessoa deitada de lado sobre um colchonete, a perna de cima dobrada para a frente */}
        <rect x="40" y="118" width="330" height="140" rx="10" fill="#F8FAFC" stroke={TRACO} strokeWidth="1.5" strokeDasharray="6 5" />
        <Gente roupa={ROUPA_2} olhar="baixo" pose={{ cabeca: [84, 168], pescoco: [106, 170], quadril: [232, 170], bracoLa: [[122, 214], [136, 244]], pernaLa: [[292, 168], [352, 170]], peLa: [362, 160], pernaCa: [[262, 220], [322, 226]], peCa: [332, 216], bracoCa: [[150, 210], [92, 188]] }} />
        <path d="M70 186 l10 10 M80 186 l-10 10" stroke={DESTAQUE} strokeWidth="3" strokeLinecap="round" />
        {/* Objetos afastados */}
        <rect x="300" y="40" width="40" height="40" rx="4" fill="#fff" stroke={TRACO} strokeWidth="2" />
        <path d="M300 52 h40 M318 40 v40" stroke={TRACO} strokeWidth="1" opacity="0.5" />
        <SetaTraco d="M250 120 Q270 80 294 66" cor={TRACO} larg={2} />
        {/* Relógio: 5 minutos */}
        <circle cx="70" cy="62" r="26" fill="#fff" stroke={TRACO} strokeWidth="2.5" />
        <path d="M70 62 V44 M70 62 L84 70" stroke={TRACO} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M70 36 A26 26 0 0 1 95 56" stroke={DESTAQUE} strokeWidth="4" fill="none" />
        <text x="110" y="66" fontSize="11" fontWeight="700" fill={TRACO}>mais de 5 min: 192</text>
      </g>
    ),
    pecas: [
      { nome: 'Deite de lado, perna de cima dobrada para a frente, e proteja a cabeça', ponto: [180, 170], marca: [190, 285] },
      { nome: 'Nunca ponha nada na boca nem puxe a língua', ponto: [75, 191], marca: [30, 240] },
      { nome: 'Afaste móveis e objetos; não segure a pessoa', ponto: [320, 60], marca: [370, 100] },
      { nome: 'Ligue 192 se passar de 5 minutos, se for a primeira vez ou se ela se machucou', ponto: [70, 62], marca: [150, 30] },
    ],
  },
} satisfies Record<string, Figura>;
