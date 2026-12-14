// Empresa de demonstração para o teste grátis: uma padaria fictícia, com dois GHEs, riscos com
// medidas, exames e plano de ação, para a pessoa ver o sistema funcionando antes de cadastrar a sua.
// Tudo é inventado. O nome e o CNPJ deixam isso claro e os PDFs saem com a faixa de exemplo.

export const RAZAO_EXEMPLO = 'Padaria Pão Dourado (EXEMPLO FICTÍCIO)';
export const CNPJ_EXEMPLO = 'EXEMPLO';
export const CNAE_EXEMPLO = '10.91-1-02'; // fabricação de produtos de padaria e confeitaria com produção própria

type RiscoExemplo = {
  tipo: string; agente: string; fonteGeradora: string; severidade: string; probabilidade: string;
  possiveisLesoes?: string; medidasControle?: string; medidasEpc?: string; medidasEpi?: string;
  tipoAvaliacao?: string; intensidade?: string; limiteTolerancia?: string; tecnicaMedicao?: string;
};
type GheExemplo = {
  nome: string; codigo: string; setor: string; descricao: string;
  funcoes: { nome: string; cbo: string | null; atividades: string; quantidade: number }[];
  riscos: RiscoExemplo[];
  exames: { nome: string; tipo: string; periodicidadeMeses: number; demissional?: boolean; retornoTrabalho?: boolean; mudancaRisco?: boolean }[];
};

export const GHES_EXEMPLO: GheExemplo[] = [
  {
    nome: 'Produção', codigo: 'GHE-01', setor: 'Produção', descricao: 'Área de massas, cilindro, forno e fermentação.',
    funcoes: [
      { nome: 'Padeiro', cbo: '8483-05', atividades: 'Prepara massas, opera masseira e cilindro, modela e assa pães.', quantidade: 4 },
      { nome: 'Auxiliar de padaria', cbo: null, atividades: 'Separa ingredientes, abastece a masseira, limpa equipamentos e utensílios.', quantidade: 3 },
    ],
    riscos: [
      { tipo: 'FISICO', agente: 'Calor', fonteGeradora: 'Forno e estufa de fermentação', severidade: '3', probabilidade: '3', possiveisLesoes: 'Desidratação, cansaço pelo calor',
        medidasControle: 'Pausas para hidratação e água fresca no setor', medidasEpc: 'Exaustão sobre o forno', medidasEpi: 'Luva térmica para retirar assadeiras', tipoAvaliacao: 'QUALITATIVA' },
      { tipo: 'FISICO', agente: 'Ruído', fonteGeradora: 'Masseira e cilindro', severidade: '3', probabilidade: '3', possiveisLesoes: 'Perda auditiva',
        medidasControle: 'Manutenção da masseira e do cilindro', medidasEpi: 'Protetor auricular tipo plug', tipoAvaliacao: 'QUANTITATIVA', intensidade: '82 dB(A)', limiteTolerancia: '85 dB(A)', tecnicaMedicao: 'NHO-01 Fundacentro' },
      { tipo: 'QUIMICO', agente: 'Poeira de farinha de trigo', fonteGeradora: 'Despejo e peneiramento da farinha', severidade: '3', probabilidade: '3', possiveisLesoes: 'Rinite e asma ocupacional',
        medidasControle: 'Despejar a farinha devagar, sem sacudir o saco', medidasEpi: 'Respirador PFF2', tipoAvaliacao: 'QUALITATIVA' },
      { tipo: 'ERGONOMICO', agente: 'Levantamento e transporte de sacos de 25 kg', fonteGeradora: 'Recebimento e abastecimento da masseira', severidade: '3', probabilidade: '4', possiveisLesoes: 'Dor lombar e lesões de coluna',
        medidasControle: 'Levantar em dupla até chegar o carrinho', tipoAvaliacao: 'QUALITATIVA' },
      { tipo: 'ACIDENTE', agente: 'Partes móveis de máquina (cilindro e masseira)', fonteGeradora: 'Cilindro laminador e masseira', severidade: '4', probabilidade: '2', possiveisLesoes: 'Esmagamento e amputação de dedos e mãos',
        medidasControle: 'Treinamento NR-12 e limpeza só com a máquina desligada', medidasEpc: 'Botão de parada de emergência', tipoAvaliacao: 'QUALITATIVA' },
    ],
    exames: [
      { nome: 'Exame clínico', tipo: 'CLINICO', periodicidadeMeses: 12, demissional: true, retornoTrabalho: true, mudancaRisco: true },
      { nome: 'Audiometria tonal', tipo: 'COMPLEMENTAR', periodicidadeMeses: 12, demissional: true },
    ],
  },
  {
    nome: 'Atendimento', codigo: 'GHE-02', setor: 'Loja', descricao: 'Balcão, fatiador de frios e caixa.',
    funcoes: [
      { nome: 'Atendente de balcão', cbo: null, atividades: 'Atende clientes, fatia frios, embala e repõe produtos.', quantidade: 3 },
      { nome: 'Operador de caixa', cbo: '4211-25', atividades: 'Recebe pagamentos e confere o caixa.', quantidade: 2 },
    ],
    riscos: [
      { tipo: 'ERGONOMICO', agente: 'Trabalho em pé por longos períodos', fonteGeradora: 'Balcão e caixa', severidade: '2', probabilidade: '4', possiveisLesoes: 'Dor nas pernas e varizes',
        medidasControle: 'Rodízio entre balcão e caixa e assento para pausas (NR-17)', tipoAvaliacao: 'QUALITATIVA' },
      { tipo: 'ACIDENTE', agente: 'Corte com faca e fatiador de frios', fonteGeradora: 'Fatiador e facas do balcão', severidade: '3', probabilidade: '3', possiveisLesoes: 'Cortes nas mãos',
        medidasEpc: 'Proteção da lâmina do fatiador', medidasEpi: 'Luva anticorte', tipoAvaliacao: 'QUALITATIVA' },
    ],
    exames: [{ nome: 'Exame clínico', tipo: 'CLINICO', periodicidadeMeses: 12, demissional: true, retornoTrabalho: true, mudancaRisco: true }],
  },
];

export const ACOES_EXEMPLO: { agente: string; descricao: string; prioridade: string; hierarquia: string | null; prazoDias: number; responsavel: string }[] = [
  { agente: 'Partes móveis de máquina (cilindro e masseira)', descricao: 'Instalar proteção fixa com intertravamento no cilindro laminador (NR-12)', prioridade: 'ALTA', hierarquia: 'EPC', prazoDias: 30, responsavel: 'Gerente da loja (fictício)' },
  { agente: 'Levantamento e transporte de sacos de 25 kg', descricao: 'Comprar carrinho para levar os sacos de farinha até a masseira', prioridade: 'MEDIA', hierarquia: 'EPC', prazoDias: 60, responsavel: 'Gerente da loja (fictício)' },
];
