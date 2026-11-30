// Lista de agentes e perigos por tipo de risco, com as fontes geradoras mais comuns de cada um.
// Serve para o profissional escolher com um toque na etapa 3 do GHE (exposições). Nada aqui é obrigatório:
// se o agente ou a fonte não estiver na lista, ele escreve no campo do jeito dele.
//
// Normas usadas para montar a lista (conferidas em 30/11/2026):
// - NR-09 (Portaria SEPRT 6.735/2020): avaliação e controle das exposições a agentes físicos, químicos e biológicos.
//   Os agentes físicos são os de sempre na NR-09: ruído, vibrações, pressões anormais, temperaturas extremas
//   (calor e frio), radiações ionizantes e não ionizantes, infrassom e ultrassom. Anexo 1: vibração. Anexo 3: calor.
// - NR-15 e seus anexos (limites e forma de avaliar): 1 ruído contínuo, 2 ruído de impacto, 3 calor, 5 radiação
//   ionizante, 6 pressões anormais, 7 radiação não ionizante, 8 vibração, 9 frio, 10 umidade, 11 e 12 químicos,
//   13 e 13-A químicos por atividade e benzeno, 14 biológicos.
// - NR-17 (Portaria MTP 423/2021) para os ergonômicos, NR-32 para serviços de saúde, NR-01 (Portaria MTE 1.419/2024)
//   para perigos de acidente e fatores psicossociais, e as NRs de cada atividade (NR-10, NR-11, NR-12, NR-20, NR-23,
//   NR-33, NR-35) para os acidentes.

export type TipoRisco = 'FISICO' | 'QUIMICO' | 'BIOLOGICO' | 'ERGONOMICO' | 'ACIDENTE';

export type AgenteCatalogo = {
  nome: string;      // como vai para o campo "Agente ou perigo" (e para o PGR)
  norma: string;     // de onde vem, em poucas palavras
  fontes: string[];  // fontes geradoras comuns
  outrosNomes?: string; // palavras que a pessoa pode digitar na busca
};

export const AGENTES: Record<TipoRisco, AgenteCatalogo[]> = {
  FISICO: [
    { nome: 'Ruído contínuo ou intermitente', norma: 'NR-09 e NR-15, Anexo 1', outrosNomes: 'barulho som dosimetria',
      fontes: ['Compressor de ar', 'Esmerilhadeira ou lixadeira', 'Serra circular ou policorte', 'Máquinas de produção (prensa, torno, injetora)', 'Gerador de energia', 'Motores e bombas', 'Martelete ou rompedor', 'Lavadora de alta pressão', 'Exaustores e ventiladores', 'Caminhões e máquinas pesadas', 'Batedeira ou liquidificador industrial', 'Motor odontológico de alta rotação', 'Música ambiente alta (bares e eventos)'] },
    { nome: 'Ruído de impacto', norma: 'NR-09 e NR-15, Anexo 2', outrosNomes: 'batida pancada',
      fontes: ['Prensa excêntrica', 'Martelo ou marreta batendo em metal', 'Bate-estaca', 'Pistola de fixação a pólvora', 'Rebitadeira', 'Disparo de arma de fogo (estande de tiro)'] },
    { nome: 'Vibração de mãos e braços (VMB)', norma: 'NR-09, Anexo 1, e NR-15, Anexo 8', outrosNomes: 'vibracao localizada mao braco',
      fontes: ['Esmerilhadeira', 'Furadeira ou parafusadeira de impacto', 'Martelete ou rompedor', 'Motosserra', 'Roçadeira', 'Lixadeira orbital', 'Chave de impacto pneumática', 'Compactador manual (tipo sapo)'] },
    { nome: 'Vibração de corpo inteiro (VCI)', norma: 'NR-09, Anexo 1, e NR-15, Anexo 8', outrosNomes: 'vibracao corpo inteiro assento',
      fontes: ['Trator', 'Empilhadeira', 'Retroescavadeira ou pá carregadeira', 'Caminhão', 'Ônibus ou van', 'Rolo compactador', 'Máquinas agrícolas', 'Piso ou plataforma que vibra'] },
    { nome: 'Calor', norma: 'NR-09, Anexo 3, e NR-15, Anexo 3', outrosNomes: 'temperatura alta quente ibutg',
      fontes: ['Forno', 'Fogão industrial e chapa', 'Caldeira', 'Metal derretido (fundição)', 'Sol (trabalho a céu aberto)', 'Estufa de secagem ou de pintura', 'Calandra ou ferro de passar (lavanderia)', 'Autoclave ou estufa de esterilização', 'Máquina injetora de plástico'] },
    { nome: 'Frio', norma: 'NR-15, Anexo 9 (e NR-36 em frigoríficos)', outrosNomes: 'temperatura baixa camara fria congelado',
      fontes: ['Câmara fria', 'Túnel de congelamento', 'Sala de corte climatizada (frigorífico)', 'Entra e sai de câmara frigorífica', 'Manuseio de produtos congelados'] },
    { nome: 'Umidade', norma: 'NR-15, Anexo 10', outrosNomes: 'agua molhado encharcado',
      fontes: ['Lavagem de pisos e equipamentos', 'Lavanderia', 'Lava-jato', 'Local alagado ou encharcado', 'Lavagem de louça em cozinha industrial', 'Trabalho em vala com água'] },
    { nome: 'Radiação ionizante', norma: 'NR-15, Anexo 5, CNEN NN 3.01 e NR-32', outrosNomes: 'raio x radioativo',
      fontes: ['Aparelho de raio X (inclusive odontológico)', 'Tomógrafo', 'Gamagrafia industrial', 'Medicina nuclear (radiofármacos)', 'Medidor nuclear de nível ou densidade'] },
    { nome: 'Radiação não ionizante', norma: 'NR-15, Anexo 7', outrosNomes: 'ultravioleta uv infravermelho laser solda sol',
      fontes: ['Solda elétrica (arco)', 'Sol (raios ultravioleta)', 'Fotopolimerizador (luz azul, odontologia)', 'Laser', 'Forno e metal em brasa (infravermelho)', 'Lâmpada UV germicida', 'Micro-ondas industrial', 'Antenas de rádio e telefonia'] },
    { nome: 'Pressão hiperbárica (acima da normal)', norma: 'NR-09 e NR-15, Anexo 6', outrosNomes: 'pressao anormal mergulho ar comprimido',
      fontes: ['Mergulho', 'Tubulão de ar comprimido', 'Câmara hiperbárica'] },
    { nome: 'Pressão hipobárica (abaixo da normal)', norma: 'NR-09 (pressões anormais)', outrosNomes: 'pressao anormal altitude',
      fontes: ['Voo (tripulação de aeronave)', 'Trabalho em grande altitude', 'Câmara hipobárica'] },
    { nome: 'Infrassom', norma: 'NR-09', outrosNomes: 'baixa frequencia',
      fontes: ['Motor a diesel de grande porte', 'Turbinas', 'Compressores e ventiladores de grande porte', 'Britador'] },
    { nome: 'Ultrassom', norma: 'NR-09', outrosNomes: 'alta frequencia',
      fontes: ['Lavadora ultrassônica', 'Solda por ultrassom', 'Aparelho de ultrassom para limpeza odontológica'] },
  ],
  QUIMICO: [
    { nome: 'Poeira mineral (sílica)', norma: 'NR-09 e NR-15, Anexo 12', outrosNomes: 'po pedra areia quartzo',
      fontes: ['Corte de pedra, granito ou concreto', 'Jateamento de areia', 'Lixamento de massa e reboco', 'Britagem', 'Cerâmica e porcelanato'] },
    { nome: 'Poeira de cimento', norma: 'NR-09 e NR-15, Anexo 11', outrosNomes: 'po argamassa',
      fontes: ['Preparo de argamassa e concreto', 'Abertura e descarga de sacos de cimento'] },
    { nome: 'Poeira de madeira', norma: 'NR-09 (referência ACGIH)', outrosNomes: 'serragem po marcenaria',
      fontes: ['Serra e plaina (marcenaria)', 'Lixamento de madeira'] },
    { nome: 'Poeira vegetal (farinha, grãos)', norma: 'NR-09 (referência ACGIH)', outrosNomes: 'farinha trigo graos po',
      fontes: ['Manuseio de farinha (padaria)', 'Silos e armazéns de grãos', 'Ração animal'] },
    { nome: 'Fumos metálicos', norma: 'NR-09 e NR-15, Anexo 11', outrosNomes: 'fumaca solda',
      fontes: ['Solda elétrica ou MIG', 'Corte com maçarico ou plasma', 'Fundição'] },
    { nome: 'Névoas e neblinas', norma: 'NR-09 e NR-15, Anexo 11', outrosNomes: 'spray pistola oleo',
      fontes: ['Pintura com pistola', 'Óleo de corte em torno e usinagem', 'Pulverização de produtos'] },
    { nome: 'Gases (GLP, monóxido de carbono, amônia, cloro)', norma: 'NR-09 e NR-15, Anexo 11', outrosNomes: 'gas glp co amonia cloro',
      fontes: ['Cilindro ou rede de GLP', 'Escapamento de empilhadeira ou motor', 'Sistema de refrigeração com amônia', 'Tratamento de água com cloro'] },
    { nome: 'Vapores orgânicos (solventes, tintas, thinner)', norma: 'NR-09 e NR-15, Anexo 11', outrosNomes: 'solvente tinta thinner vapor cola',
      fontes: ['Pintura', 'Limpeza de peças com solvente', 'Colas e adesivos', 'Abastecimento de combustível'] },
    { nome: 'Benzeno', norma: 'NR-15, Anexo 13-A', outrosNomes: 'gasolina posto',
      fontes: ['Posto de combustível (gasolina)', 'Refinaria e petroquímica'] },
    { nome: 'Óleos minerais e graxas', norma: 'NR-15, Anexo 13', outrosNomes: 'hidrocarboneto oleo graxa',
      fontes: ['Manutenção mecânica', 'Troca de óleo', 'Lubrificação de máquinas'] },
    { nome: 'Produtos de limpeza (cloro, soda, ácidos)', norma: 'NR-09 (conferir a FISPQ)', outrosNomes: 'limpeza agua sanitaria soda acido',
      fontes: ['Limpeza de banheiros e pisos', 'Limpeza pesada com soda ou ácido', 'Diluição de produtos concentrados'] },
    { nome: 'Agrotóxicos', norma: 'NR-31 e NR-15, Anexo 13', outrosNomes: 'defensivo veneno inseticida',
      fontes: ['Pulverização na lavoura', 'Preparo da calda', 'Dedetização'] },
    { nome: 'Mercúrio', norma: 'NR-15, Anexos 11 e 13', outrosNomes: 'amalgama',
      fontes: ['Amálgama odontológico', 'Lâmpadas fluorescentes quebradas'] },
  ],
  BIOLOGICO: [
    { nome: 'Vírus, bactérias e fungos em sangue e fluidos', norma: 'NR-32 e NR-15, Anexo 14', outrosNomes: 'sangue saliva paciente hepatite hiv',
      fontes: ['Atendimento a pacientes', 'Agulhas e instrumentos perfurocortantes', 'Procedimentos odontológicos', 'Coleta de exames', 'Limpeza de material contaminado'] },
    { nome: 'Microrganismos transmitidos pelo ar', norma: 'NR-32', outrosNomes: 'tuberculose gripe covid aerossol',
      fontes: ['Atendimento a pacientes com doença respiratória', 'Procedimentos que geram aerossol'] },
    { nome: 'Microrganismos de esgoto e fossas', norma: 'NR-15, Anexo 14', outrosNomes: 'esgoto fossa',
      fontes: ['Limpeza de fossas e caixas de gordura', 'Rede de esgoto', 'Estação de tratamento'] },
    { nome: 'Microrganismos do lixo', norma: 'NR-15, Anexo 14', outrosNomes: 'lixo residuo coleta',
      fontes: ['Coleta de lixo urbano', 'Recolhimento do lixo de banheiros', 'Resíduos de serviços de saúde'] },
    { nome: 'Microrganismos de animais e carcaças', norma: 'NR-15, Anexo 14, e NR-36', outrosNomes: 'animal carcaca zoonose abate veterinario',
      fontes: ['Abate e desossa', 'Atendimento veterinário', 'Criação de animais', 'Manuseio de couro e vísceras'] },
    { nome: 'Fungos e bactérias em local úmido ou sujo', norma: 'NR-09 e NR-15, Anexo 14', outrosNomes: 'mofo bolor',
      fontes: ['Arquivo e documentos antigos', 'Ar-condicionado sem limpeza', 'Banheiros e vestiários'] },
  ],
  ERGONOMICO: [
    { nome: 'Levantamento e transporte manual de cargas', norma: 'NR-17, item 17.5', outrosNomes: 'peso carregar caixa',
      fontes: ['Carga e descarga de caminhão', 'Abastecimento de estoque', 'Transporte de sacos e caixas'] },
    { nome: 'Postura em pé por muito tempo', norma: 'NR-17', outrosNomes: 'em pe',
      fontes: ['Balcão de atendimento', 'Linha de produção', 'Caixa de loja'] },
    { nome: 'Postura sentada por muito tempo', norma: 'NR-17', outrosNomes: 'sentado',
      fontes: ['Trabalho no computador', 'Direção de veículos', 'Atendimento por telefone'] },
    { nome: 'Posturas forçadas (curvado, agachado, braços acima do ombro)', norma: 'NR-17', outrosNomes: 'curvado agachado torcao',
      fontes: ['Atendimento odontológico', 'Montagem em local baixo ou alto', 'Limpeza de pisos', 'Colheita manual'] },
    { nome: 'Movimentos repetitivos', norma: 'NR-17, item 17.4', outrosNomes: 'repetitivo ler dort',
      fontes: ['Digitação', 'Linha de montagem', 'Corte e desossa', 'Embalagem manual'] },
    { nome: 'Mobiliário ou posto de trabalho inadequado', norma: 'NR-17, item 17.6', outrosNomes: 'cadeira mesa monitor',
      fontes: ['Cadeira sem ajuste', 'Mesa ou bancada em altura errada', 'Monitor fora da altura dos olhos'] },
    { nome: 'Ritmo intenso ou pressão por metas', norma: 'NR-17 e NR-01 (fatores psicossociais)', outrosNomes: 'meta pressa cobranca',
      fontes: ['Metas de produção', 'Atendimento com fila', 'Prazos curtos'] },
    { nome: 'Trabalho noturno ou em turnos', norma: 'NR-17', outrosNomes: 'noite turno escala',
      fontes: ['Escala de revezamento', 'Plantão noturno'] },
    { nome: 'Fatores psicossociais (assédio, conflitos, pouca autonomia)', norma: 'NR-01 (Portaria MTE 1.419/2024) e NR-17', outrosNomes: 'psicossocial estresse assedio',
      fontes: ['Organização do trabalho', 'Relação com chefia e colegas', 'Atendimento ao público difícil'] },
  ],
  ACIDENTE: [
    { nome: 'Máquinas e equipamentos sem proteção', norma: 'NR-12', outrosNomes: 'maquina prensamento esmagamento',
      fontes: ['Prensa', 'Serra circular', 'Cilindro de massa (padaria)', 'Moedor ou cortador de frios', 'Torno e furadeira de bancada'] },
    { nome: 'Choque elétrico', norma: 'NR-10', outrosNomes: 'eletricidade energia',
      fontes: ['Quadro elétrico', 'Instalações e fios expostos', 'Ferramentas elétricas', 'Rede elétrica aérea'] },
    { nome: 'Queda de altura', norma: 'NR-35', outrosNomes: 'altura escada andaime telhado',
      fontes: ['Escada', 'Andaime', 'Telhado', 'Plataforma elevatória', 'Borda de laje'] },
    { nome: 'Queda no mesmo nível (escorregão, tropeço)', norma: 'NR-01 e NR-08', outrosNomes: 'escorregar tropecar piso',
      fontes: ['Piso molhado ou com óleo', 'Desnível e buraco no piso', 'Fios e objetos no caminho'] },
    { nome: 'Corte com ferramentas ou materiais', norma: 'NR-12 e NR-01', outrosNomes: 'faca corte',
      fontes: ['Faca e estilete', 'Chapas e vidros', 'Serra manual'] },
    { nome: 'Material perfurocortante', norma: 'NR-32', outrosNomes: 'agulha bisturi',
      fontes: ['Agulhas', 'Bisturi', 'Brocas e limas odontológicas'] },
    { nome: 'Incêndio ou explosão', norma: 'NR-20 e NR-23', outrosNomes: 'fogo explosao inflamavel',
      fontes: ['Cilindro de GLP', 'Líquidos inflamáveis', 'Instalação elétrica sobrecarregada', 'Fornos e fogões'] },
    { nome: 'Atropelamento ou batida com veículos', norma: 'NR-11', outrosNomes: 'empilhadeira veiculo transito',
      fontes: ['Empilhadeira', 'Caminhão em manobra', 'Trânsito em via pública'] },
    { nome: 'Queda de materiais', norma: 'NR-11 e NR-18', outrosNomes: 'objeto caindo prateleira',
      fontes: ['Prateleiras e porta-paletes', 'Içamento de cargas', 'Obra em andar de cima'] },
    { nome: 'Espaço confinado', norma: 'NR-33', outrosNomes: 'tanque silo poco',
      fontes: ['Tanque', 'Silo', 'Poço ou galeria', 'Caixa d’água'] },
    { nome: 'Projeção de partículas', norma: 'NR-12 e NR-06', outrosNomes: 'fagulha estilhaco olho',
      fontes: ['Esmerilhadeira', 'Corte de metal', 'Quebra de concreto'] },
    { nome: 'Queimadura (superfície quente, vapor ou chama)', norma: 'NR-01', outrosNomes: 'queimar quente',
      fontes: ['Fogão e chapa', 'Fritadeira', 'Autoclave', 'Tubulação de vapor'] },
    { nome: 'Animais peçonhentos', norma: 'NR-31 e NR-01', outrosNomes: 'cobra escorpiao aranha',
      fontes: ['Mato e terreno baldio', 'Entulho e material guardado', 'Lavoura'] },
  ],
};

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Busca por pedaço de palavra, sem ligar para acento: "vibra" acha as duas vibrações, "sol" acha calor e radiação.
export function buscarAgentes(tipo: TipoRisco, busca: string): AgenteCatalogo[] {
  const lista = AGENTES[tipo] ?? [];
  const termos = semAcento(busca).split(/\s+/).filter(Boolean);
  if (!termos.length) return lista;
  return lista.filter((a) => {
    const texto = semAcento(`${a.nome} ${a.outrosNomes ?? ''} ${a.fontes.join(' ')}`);
    return termos.every((t) => texto.includes(t));
  });
}

// Fontes do agente escrito no campo. Se a pessoa escreveu um agente que não está na lista,
// mostra as fontes de todos os agentes do tipo, sem repetir.
export function fontesDoAgente(tipo: TipoRisco, agente: string): { fontes: string[]; doAgente: boolean } {
  const lista = AGENTES[tipo] ?? [];
  const achado = lista.find((a) => semAcento(a.nome) === semAcento(agente.trim()));
  if (achado) return { fontes: achado.fontes, doAgente: true };
  return { fontes: [...new Set(lista.flatMap((a) => a.fontes))].sort((x, y) => x.localeCompare(y, 'pt-BR')), doAgente: false };
}

export function agenteDoCatalogo(tipo: TipoRisco, agente: string): AgenteCatalogo | undefined {
  return (AGENTES[tipo] ?? []).find((a) => semAcento(a.nome) === semAcento(agente.trim()));
}
