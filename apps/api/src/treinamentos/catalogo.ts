import { CONTEUDO_TREINAMENTO } from '../cipa/eleicao';

// Treinamentos mais comuns, para montar a turma com um clique. Tudo pode ser ajustado na turma.
export type ModeloTreinamento = { nome: string; norma: string | null; cargaHoraria: number | null; validadeMeses: number | null; conteudo: string[] };

export const CATALOGO: ModeloTreinamento[] = [
  {
    nome: 'Trabalho em altura',
    norma: 'NR-35',
    cargaHoraria: 8,
    validadeMeses: 24, // treinamento periódico bienal
    conteudo: [
      'Normas e regulamentos aplicáveis ao trabalho em altura',
      'Análise de risco e condições impeditivas',
      'Riscos potenciais inerentes ao trabalho em altura e medidas de prevenção e controle',
      'Sistemas, equipamentos e procedimentos de proteção coletiva',
      'Equipamentos de proteção individual: seleção, inspeção, conservação e limitação de uso',
      'Acidentes típicos em trabalhos em altura',
      'Condutas em situações de emergência, incluindo noções de técnicas de resgate e de primeiros socorros',
    ],
  },
  {
    nome: 'Segurança em instalações e serviços em eletricidade (básico)',
    norma: 'NR-10',
    cargaHoraria: 40,
    validadeMeses: 24, // reciclagem bienal
    conteudo: [
      'Introdução à segurança com eletricidade',
      'Riscos em instalações e serviços com eletricidade',
      'Técnicas de análise de risco',
      'Medidas de controle do risco elétrico',
      'Normas técnicas brasileiras e regulamentações do Ministério do Trabalho',
      'Equipamentos de proteção coletiva e individual',
      'Rotinas de trabalho e procedimentos',
      'Documentação de instalações elétricas',
      'Riscos adicionais',
      'Proteção e combate a incêndios',
      'Acidentes de origem elétrica',
      'Primeiros socorros',
      'Responsabilidades',
    ],
  },
  {
    nome: 'Espaço confinado: trabalhador autorizado e vigia',
    norma: 'NR-33',
    cargaHoraria: 16,
    validadeMeses: 12, // periódico anual
    conteudo: [
      'Definições',
      'Reconhecimento, avaliação e controle de riscos',
      'Funcionamento de equipamentos utilizados',
      'Procedimentos e utilização da Permissão de Entrada e Trabalho',
      'Noções de resgate e primeiros socorros',
    ],
  },
  {
    nome: 'Espaço confinado: supervisor de entrada',
    norma: 'NR-33',
    cargaHoraria: 40,
    validadeMeses: 12,
    conteudo: [
      'Definições',
      'Reconhecimento, avaliação e controle de riscos',
      'Funcionamento de equipamentos utilizados',
      'Procedimentos e utilização da Permissão de Entrada e Trabalho',
      'Noções de resgate e primeiros socorros',
      'Identificação dos espaços confinados',
      'Critérios de indicação e uso de equipamentos para controle de riscos',
      'Conhecimentos sobre práticas seguras em espaços confinados',
      'Legislação de segurança e saúde no trabalho',
      'Programa de proteção respiratória',
      'Área classificada',
      'Operações de salvamento',
    ],
  },
  {
    nome: 'Uso, guarda e conservação de EPI',
    norma: 'NR-06',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Riscos da atividade e EPIs indicados', 'Uso correto e limitações', 'Guarda, higienização e conservação', 'Quando e como pedir a troca'],
  },
  {
    nome: 'Segurança em máquinas e equipamentos',
    norma: 'NR-12',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: [
      'Descrição e identificação dos riscos associados a cada máquina e às proteções específicas',
      'Funcionamento das proteções: como e por que devem ser usadas',
      'Como e em que circunstâncias uma proteção pode ser removida e por quem',
      'O que fazer se uma proteção for danificada ou perder sua função',
      'Princípios de segurança na utilização da máquina',
      'Segurança para riscos mecânicos, elétricos e outros relevantes',
      'Método de trabalho seguro',
      'Permissão de trabalho e sistema de bloqueio durante manutenção',
    ],
  },
  {
    nome: 'Integração de segurança',
    norma: null,
    cargaHoraria: 4,
    validadeMeses: null,
    conteudo: ['Política de segurança da empresa', 'Riscos do local de trabalho (PGR)', 'EPIs e regras de uso', 'Procedimentos de emergência e rotas de fuga', 'Comunicação de acidentes e quase acidentes'],
  },
  // A partir daqui: um modelo por NR. Carga horária e reciclagem só aparecem quando a própria norma fixa;
  // nas demais ficam em branco para o profissional definir no programa de capacitação (NR-01, item 1.7).
  {
    nome: 'Espaço confinado: capacitação periódica',
    norma: 'NR-33',
    cargaHoraria: 8,
    validadeMeses: 12,
    conteudo: ['Revisão dos riscos e medidas de controle', 'Permissão de Entrada e Trabalho', 'Equipamentos de monitoramento e proteção', 'Resgate e primeiros socorros'],
  },
  {
    nome: 'Trabalho em altura: treinamento periódico',
    norma: 'NR-35',
    cargaHoraria: 8,
    validadeMeses: 24,
    conteudo: ['Revisão de normas e análise de risco', 'Sistemas de proteção contra quedas', 'Inspeção de EPIs', 'Acidentes típicos', 'Emergência e resgate'],
  },
  {
    nome: 'Segurança no Sistema Elétrico de Potência (SEP)',
    norma: 'NR-10',
    cargaHoraria: 40,
    validadeMeses: 24,
    conteudo: [
      'Organização do Sistema Elétrico de Potência',
      'Organização do trabalho: programação, planejamento e permissão para o serviço',
      'Aspectos comportamentais',
      'Condições impeditivas para serviços',
      'Riscos típicos no SEP e sua prevenção',
      'Técnicas de análise de risco no SEP',
      'Procedimentos de trabalho',
      'Técnicas de trabalho sob tensão',
      'Equipamentos e ferramentas de trabalho',
      'Sistemas de proteção coletiva e EPIs',
      'Posturas e vestuários de trabalho',
      'Segurança com veículos e transporte de pessoas, materiais e equipamentos',
      'Sinalização e isolamento de áreas de trabalho',
      'Liberação de instalação para serviço e para operação e uso',
      'Treinamento em técnicas de remoção, atendimento e transporte de acidentados',
      'Acidentes típicos',
      'Responsabilidades',
    ],
  },
  {
    nome: 'Capacitação inicial em segurança e saúde no trabalho',
    norma: 'NR-01',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: [
      'Riscos ocupacionais do ambiente e da função, conforme o inventário do PGR',
      'Medidas de prevenção adotadas pela empresa',
      'Procedimentos de trabalho seguro',
      'Uso de EPIs',
      'Procedimentos em emergências e comunicação de acidentes',
      'Direito de recusa diante de risco grave e iminente',
    ],
  },
  {
    nome: 'Membros da CIPA',
    norma: 'NR-05',
    cargaHoraria: null, // 8, 12, 16 ou 20 h conforme o grau de risco: a página da CIPA calcula
    validadeMeses: null,
    conteudo: CONTEUDO_TREINAMENTO,
  },
  {
    nome: 'Primeiros socorros',
    norma: 'NR-01', // item 1.5.6.2: o plano de emergência prevê meios e responsáveis pelos primeiros socorros
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Avaliação da cena e acionamento do socorro (192 e 193)', 'Reanimação cardiopulmonar e uso do DEA', 'Engasgo', 'Hemorragias e ferimentos', 'Queimaduras', 'Fraturas e imobilização', 'Desmaio e convulsão', 'Uso do material de primeiros socorros da empresa'],
  },
  {
    nome: 'Operador de empilhadeira e equipamentos de movimentação de cargas',
    norma: 'NR-11',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Tipos de equipamentos e seus componentes', 'Inspeção diária antes do uso', 'Capacidade de carga e estabilidade', 'Operação segura, circulação e sinalização', 'Empilhamento e armazenamento', 'Abastecimento ou recarga de baterias', 'Prática supervisionada'],
  },
  {
    nome: 'Operação de caldeiras',
    norma: 'NR-13',
    cargaHoraria: 40,
    validadeMeses: null,
    conteudo: [
      'Noções de grandezas físicas e unidades, transferência de calor e vapor',
      'Caldeiras: tipos, partes, acessórios e instrumentos',
      'Instrumentos e dispositivos de controle e segurança',
      'Operação de caldeiras: partida, parada, regulagem e falhas',
      'Tratamento de água e manutenção',
      'Prevenção contra explosões e outros riscos',
      'Legislação e normalização (NR-13)',
      'Prática profissional supervisionada: 80 horas para caldeiras de categoria A e 60 horas para categoria B (Anexo I, item 1.5)',
    ],
  },
  {
    nome: 'Operação de unidades de processo',
    norma: 'NR-13',
    cargaHoraria: 40,
    validadeMeses: null,
    conteudo: ['Noções de grandezas físicas e unidades', 'Equipamentos de processo e vasos de pressão', 'Eletricidade e instrumentação', 'Operação da unidade e procedimentos de emergência', 'Primeiros socorros', 'Legislação e normalização (NR-13)', 'Prática profissional supervisionada de 300 horas (Anexo I, item 2.6)'],
  },
  {
    nome: 'Fornos: operação segura',
    norma: 'NR-14',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Tipos de fornos e combustíveis', 'Riscos de queimadura, calor e explosão', 'Partida, operação e desligamento', 'Ventilação e gases da combustão', 'Procedimentos de emergência'],
  },
  {
    nome: 'Ergonomia',
    norma: 'NR-17',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Conceitos de ergonomia', 'Levantamento, transporte e descarga de cargas', 'Mobiliário e posto de trabalho', 'Organização do trabalho e pausas', 'Sinais de doenças osteomusculares e quando procurar ajuda'],
  },
  {
    nome: 'Treinamento inicial na construção civil',
    norma: 'NR-18',
    cargaHoraria: 4, // Anexo I, Quadro 1: básico inicial 4 h, presencial (18.14.3)
    validadeMeses: 24, // periódico de 4 h a cada 2 anos
    conteudo: ['Condições e meio ambiente de trabalho no canteiro', 'Riscos da atividade e medidas de prevenção', 'Uso de EPC e EPI', 'Áreas de vivência', 'Procedimentos em emergência', 'Conteúdo do PGR da obra'],
  },
  {
    nome: 'Explosivos: manuseio, transporte e armazenamento',
    norma: 'NR-19',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Classificação e características dos explosivos', 'Armazenamento e depósitos', 'Transporte e manuseio', 'Distâncias de segurança e sinalização', 'Procedimentos de emergência'],
  },
  {
    nome: 'Inflamáveis e combustíveis: iniciação',
    norma: 'NR-20',
    cargaHoraria: 3,
    validadeMeses: null,
    conteudo: ['Inflamáveis: características, propriedades, perigos e riscos', 'Controles coletivo e individual', 'Fontes de ignição e seu controle', 'Procedimentos básicos em situações de emergência'],
  },
  {
    nome: 'Inflamáveis e combustíveis: básico (classe III)',
    norma: 'NR-20',
    cargaHoraria: 8, // classe I: 4 h; classe II: 6 h (Anexo I, Tabela 1)
    validadeMeses: 36, // atualização trienal de 4 h (Tabela 2)
    conteudo: ['Inflamáveis: características, propriedades, perigos e riscos', 'Controles coletivo e individual', 'Fontes de ignição e seu controle', 'Proteção contra incêndio com inflamáveis', 'Procedimentos básicos em situações de emergência', 'Estudo da NR-20', 'Prática'],
  },
  {
    nome: 'Inflamáveis e combustíveis: intermediário (classe II)',
    norma: 'NR-20',
    cargaHoraria: 14, // classe I: 12 h, trienal; classe III: 16 h, bienal (Tabelas 1 e 2)
    validadeMeses: 24,
    conteudo: ['Inflamáveis: características, propriedades, perigos e riscos', 'Controles coletivo e individual', 'Fontes de ignição e seu controle', 'Proteção contra incêndio', 'Procedimentos em emergências', 'Análise preliminar de riscos', 'Permissão para trabalho', 'Estudo da NR-20', 'Prática'],
  },
  {
    nome: 'Inflamáveis e combustíveis: avançado I (classe II)',
    norma: 'NR-20',
    cargaHoraria: 20,
    validadeMeses: 24,
    conteudo: ['Conteúdo do curso intermediário', 'Metodologias de análise de riscos', 'Planejamento e controle de emergências', 'Investigação de incidentes', 'Estudo da NR-20', 'Prática'],
  },
  {
    nome: 'Inflamáveis e combustíveis: avançado II (classe III)',
    norma: 'NR-20',
    cargaHoraria: 32,
    validadeMeses: 12,
    conteudo: ['Conteúdo do curso avançado I', 'Riscos em instalações de classe III', 'Análise de riscos aprofundada', 'Gestão de emergências de grande porte', 'Estudo da NR-20', 'Prática'],
  },
  {
    nome: 'Trabalho a céu aberto',
    norma: 'NR-21',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Exposição ao sol, calor, frio, chuva e ventos', 'Proteção contra radiação solar', 'Hidratação e pausas', 'Abrigos e condições sanitárias', 'Animais peçonhentos'],
  },
  {
    nome: 'Mineração: treinamento introdutório',
    norma: 'NR-22',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Riscos da atividade de mineração', 'Normas internas e procedimentos', 'Uso de EPIs', 'Sinalização e circulação', 'Emergência e abandono'],
  },
  {
    nome: 'Prevenção e combate a incêndio',
    norma: 'NR-23',
    cargaHoraria: null, // a carga horária da brigada segue a instrução técnica do Corpo de Bombeiros do estado
    validadeMeses: null,
    conteudo: ['Teoria do fogo e classes de incêndio', 'Prevenção de incêndio', 'Extintores: tipos e uso', 'Hidrantes e alarmes', 'Rotas de fuga e abandono de área', 'Prática com extintor'],
  },
  {
    nome: 'Resíduos industriais',
    norma: 'NR-25',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Tipos de resíduos e seus riscos', 'Segregação, acondicionamento e identificação', 'Armazenamento e transporte interno', 'Destinação', 'Uso de EPIs'],
  },
  {
    nome: 'Sinalização de segurança e rotulagem de produtos químicos (GHS)',
    norma: 'NR-26',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Cores e placas de segurança', 'Rotulagem preventiva: pictogramas, palavras de advertência e frases de perigo', 'Ficha com dados de segurança (FDS)', 'Armazenamento e manuseio seguro'],
  },
  {
    nome: 'Trabalho portuário',
    norma: 'NR-29',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Riscos das operações portuárias', 'Movimentação de cargas e equipamentos de guindar', 'Trabalho a bordo e em terra', 'Cargas perigosas', 'Emergência e primeiros socorros'],
  },
  {
    nome: 'Trabalho aquaviário',
    norma: 'NR-30',
    // Inicial presencial de no mínimo 4 h (30.17.3.1) e periódico a cada 2 anos (30.17.3.2).
    cargaHoraria: 4,
    validadeMeses: 24,
    conteudo: ['Riscos a bordo', 'Equipamentos de salvatagem', 'Combate a incêndio a bordo', 'Abandono da embarcação', 'Primeiros socorros'],
  },
  {
    nome: 'Aplicação de agrotóxicos, aditivos, adjuvantes e produtos afins',
    norma: 'NR-31',
    cargaHoraria: 20, // item 31.7.5.1
    validadeMeses: null,
    conteudo: [
      'Conhecimento das formas de exposição direta e indireta',
      'Sinais e sintomas de intoxicação e medidas de primeiros socorros',
      'Rotulagem e sinalização de segurança',
      'Medidas higiênicas durante e após o trabalho',
      'Uso, limpeza e manutenção de vestimentas de trabalho e EPIs',
      'Uso correto dos equipamentos de aplicação',
    ],
  },
  {
    nome: 'Operação de motosserra e motopoda',
    norma: 'NR-31',
    cargaHoraria: 16, // item 31.12.46
    validadeMeses: null,
    conteudo: [
      'Riscos: ruído, vibração, queimaduras, partes cortantes, manuseio de combustíveis e lubrificantes e afiação da corrente',
      'Técnicas de corte: direção de queda, retirada de árvores suspensas, desgalhamento e traçamento',
      'Postura corporal para preservar a coluna e manter o equilíbrio',
      'Conteúdo do manual de instruções do equipamento',
    ],
  },
  {
    nome: 'Operação de roçadeira costal motorizada e derriçadeira',
    norma: 'NR-31',
    cargaHoraria: 4, // item 31.12.46.1
    validadeMeses: null,
    conteudo: ['Conteúdo do manual de instruções do equipamento', 'Riscos e EPIs', 'Abastecimento e manutenção', 'Postura e técnica de trabalho'],
  },
  {
    nome: 'CIPATR: membros da comissão rural',
    norma: 'NR-31',
    cargaHoraria: 20, // item 31.5.25, no máximo 8 h por dia
    validadeMeses: null,
    conteudo: [
      'Noções de organização, funcionamento, importância e atuação da CIPATR',
      'Estudo das condições de trabalho, análise dos riscos e medidas de controle',
      'Caracterização, investigação e análise de acidentes e doenças do trabalho',
      'Noções de primeiros socorros',
      'Noções de legislação trabalhista e previdenciária de segurança e saúde',
      'Noções de prevenção e combate a incêndios',
      'Princípios gerais de higiene no trabalho',
      'Proteção de máquinas e equipamentos',
      'Noções de ergonomia',
      'Prevenção e combate ao assédio sexual e a outras formas de violência no trabalho',
    ],
  },
  {
    nome: 'Segurança e saúde em serviços de saúde',
    norma: 'NR-32',
    cargaHoraria: null,
    validadeMeses: null,
    conteudo: ['Riscos biológicos e precauções padrão', 'Perfurocortantes: uso e descarte', 'Vacinação', 'Produtos químicos e quimioterápicos', 'Radiações ionizantes', 'Resíduos de serviços de saúde', 'Conduta após acidente com material biológico'],
  },
  {
    nome: 'Indústria naval: segurança nas atividades',
    norma: 'NR-34',
    // Admissional de no mínimo 6 h (34.3.4.1); periódico anual de no mínimo 4 h (34.3.4.2).
    cargaHoraria: 6,
    validadeMeses: 12,
    conteudo: ['Riscos da construção e reparação naval', 'Trabalho a quente', 'Trabalho em altura e espaço confinado a bordo', 'Movimentação de cargas', 'Emergência'],
  },
  {
    nome: 'Frigoríficos: abate e processamento de carnes',
    norma: 'NR-36',
    // Inicial de 4 h antes de começar (36.16.4) e periódico anual de 2 h (36.16.4.1).
    cargaHoraria: 4,
    validadeMeses: 12,
    conteudo: ['Riscos da atividade', 'Uso de facas e ferramentas cortantes', 'Ambientes frios e pausas de recuperação térmica', 'Ergonomia e rodízio de tarefas', 'Máquinas e equipamentos', 'Uso de EPIs'],
  },
  {
    nome: 'Plataformas de petróleo: segurança a bordo',
    norma: 'NR-37',
    // Básico de no mínimo 6 h antes do 1º embarque; reciclagem de 4 h a cada 5 anos (37.9).
    cargaHoraria: 6,
    validadeMeses: 60,
    conteudo: ['Riscos da plataforma', 'Plano de resposta a emergências', 'Salvatagem e abandono', 'Combate a incêndio', 'Permissão de trabalho'],
  },
  {
    nome: 'Limpeza urbana e manejo de resíduos sólidos',
    norma: 'NR-38',
    // Inicial de 8 h: 4 h de teoria e 4 h de prática (38.9.3 e 38.9.10); periódico definido pela organização (38.9.9).
    cargaHoraria: 8,
    validadeMeses: null,
    conteudo: ['Riscos da coleta e varrição', 'Trânsito e circulação junto ao veículo coletor', 'Ergonomia e manuseio de resíduos', 'Riscos biológicos e perfurocortantes', 'Uso de EPIs e uniformes', 'Hidratação e exposição ao sol'],
  },
  // Brigada de incêndio (IT 17/2025 do CBPMESP, Tabela B.2): atualização a cada 12 meses.
  ...(['Básico', 'Intermediário', 'Avançado'] as const).map((nivel, i) => ({
    nome: `Brigada de incêndio: nível ${nivel.toLowerCase()}`,
    norma: 'IT-17',
    cargaHoraria: [4, 8, 24][i],
    validadeMeses: 12,
    conteudo: [
      'Teoria do fogo, propagação e classes de incêndio',
      'Prevenção de incêndio e equipamentos de combate',
      'Prática de combate a princípio de incêndio com extintores',
      ...(i > 0 ? ['Hidrantes e mangotinhos'] : []),
      'Abandono de área e procedimentos do plano de emergência',
      'Primeiros socorros: avaliação da vítima, RCP, hemorragias e queimaduras',
    ],
  })),
];
