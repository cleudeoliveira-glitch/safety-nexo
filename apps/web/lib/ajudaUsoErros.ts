import type { Ajuda } from '@/components/CampoAjuda';

// "Onde é usado" e "Erro comum" dos campos principais.
// Fica separado da base (lib/ajudaCampos.ts) para não mexer nos textos que já existem:
// a chave é o nome do campo (campo: '...') na base, e o texto entra no mesmo "?" e na Base de Conhecimento.
export const USO_E_ERROS: Record<string, Pick<Ajuda, 'ondeUsa' | 'erroComum'>> = {
  // Empresa
  'Razão social': {
    ondeUsa: 'Capa e cabeçalho de todos os documentos, certificados e fichas de EPI.',
    erroComum: 'Colocar o nome fantasia no lugar da razão social. O documento fica diferente do CNPJ.',
  },
  'CNPJ': {
    ondeUsa: 'Cabeçalho dos documentos, eSocial e busca automática dos dados da empresa.',
    erroComum: 'Usar o CNPJ da matriz para uma filial. Cada estabelecimento tem o seu.',
  },
  'CNAE': {
    ondeUsa: 'Define o grau de risco, que entra no dimensionamento da CIPA (NR-05) e do SESMT (NR-04).',
    erroComum: 'Escolher um CNAE secundário. Vale o principal, que está no cartão do CNPJ.',
  },
  'Grau de risco': {
    ondeUsa: 'Dimensionamento da CIPA e do SESMT, e capa do PGR.',
    erroComum: 'Baixar o grau "porque a empresa é pequena". O grau vem da atividade, não do tamanho.',
  },
  'Número de funcionários': {
    ondeUsa: 'Dimensionamento da CIPA e do SESMT. Os documentos usam a soma do cadastro ou das quantidades por função, e a aba Dados mostra se os dois números batem.',
    erroComum: 'Deixar o número de quando a empresa foi cadastrada. Atualize quando houver contratação ou demissão.',
  },
  'Responsável técnico': {
    ondeUsa: 'Rodapé e assinatura de todos os documentos, e assinatura dos certificados.',
    erroComum: 'Colocar quem preencheu o sistema em vez de quem assina tecnicamente.',
  },
  'ART ou TRT': {
    ondeUsa: 'Capa do PGR, do LTCAT e dos laudos.',
    erroComum: 'Repetir a ART de um serviço antigo. Cada serviço tem a sua.',
  },
  'Registro profissional': {
    ondeUsa: 'Junto da assinatura em todos os documentos.',
    erroComum: 'Esquecer a sigla do estado (CREA-SP, CRM-GO).',
  },

  // Funcionários
  'CPF': {
    ondeUsa: 'ASO, ficha de EPI, certificados e eSocial.',
    erroComum: 'Digitar com um número trocado. O eSocial recusa o evento quando o CPF não confere.',
  },
  'Cargo': {
    ondeUsa: 'ASO, ficha de EPI, Ordem de Serviço e GHE da pessoa.',
    erroComum: 'Usar um nome diferente do que está no GHE ("Aux. produção" e "Auxiliar de produção"). Isso separa a mesma função em duas.',
  },
  'Admissão': {
    ondeUsa: 'ASO admissional, prazos de exames periódicos e desempate da eleição da CIPA.',
    erroComum: 'Colocar a data do primeiro exame em vez da data de contratação.',
  },
  'CBO': {
    ondeUsa: 'Função do GHE, PPP e eSocial.',
    erroComum: 'Pegar um CBO parecido só pelo nome. Confira se a descrição bate com o que a pessoa faz.',
  },
  'GHE do funcionário': {
    ondeUsa: 'Puxa os riscos, exames e EPIs da pessoa para o ASO, a OS e a ficha de EPI.',
    erroComum: 'Deixar sem GHE. A pessoa fica sem riscos no ASO e sem EPI exigido na OS.',
  },

  // PGR: GHE e riscos
  'GHE (Grupo Homogêneo de Exposição)': {
    ondeUsa: 'PGR, PCMSO, LTCAT, OS, APR e ASO: todos puxam os riscos do GHE.',
    erroComum: 'Juntar no mesmo GHE pessoas com exposições diferentes (escritório e produção).',
  },
  'Função do GHE': {
    ondeUsa: 'Quadro de funções do PGR, LTCAT por função e Ordem de Serviço.',
    erroComum: 'Esquecer a quantidade de trabalhadores na função quando a empresa não tem cadastro de colaboradores.',
  },
  'Agente ou perigo': {
    ondeUsa: 'Inventário de riscos do PGR, exames do PCMSO, LTCAT e OS.',
    erroComum: 'Escrever o efeito ("perda auditiva") no lugar do agente ("ruído contínuo").',
  },
  'Fonte geradora': {
    ondeUsa: 'Inventário de riscos do PGR e LTCAT.',
    erroComum: 'Repetir o nome do agente. A fonte é a máquina, o produto ou a tarefa que gera o risco.',
  },
  'Severidade': {
    ondeUsa: 'Nível de risco na matriz do PGR e prioridade do plano de ação.',
    erroComum: 'Dar a mesma severidade a tudo. Ela mostra o pior dano possível de cada risco.',
  },
  'Medidas de controle': {
    ondeUsa: 'Inventário do PGR, Ordem de Serviço e APR.',
    erroComum: 'Colocar só o EPI. A ordem é eliminar, proteger o coletivo, organizar o trabalho e por último o EPI (NR-01, 1.5.5.1.2).',
  },
  'Periodicidade (meses)': {
    ondeUsa: 'PCMSO e aviso de exame vencendo.',
    erroComum: 'Usar a mesma periodicidade para todos os exames. Cada exame segue o quadro da NR-07 para o seu risco.',
  },

  // Laudos
  'Resultado da medição': {
    ondeUsa: 'LTCAT, laudo de insalubridade e PPP.',
    erroComum: 'Informar o valor sem a unidade ou com a unidade errada (dB em vez de dB(A)).',
  },
  'Limite de tolerância': {
    ondeUsa: 'Conclusão do LTCAT e da insalubridade.',
    erroComum: 'Comparar uma medição de 8 horas com o limite de outra jornada sem ajustar.',
  },
  'CA do EPI': {
    ondeUsa: 'LTCAT, PPP e eSocial (S-2240).',
    erroComum: 'Informar um CA vencido. Confira a validade no site do Ministério do Trabalho.',
  },

  // Saúde
  'Tipo de exame (ASO)': {
    ondeUsa: 'ASO, controle de vencimentos e eSocial (S-2220).',
    erroComum: 'Marcar "periódico" num retorno ao trabalho ou numa mudança de risco.',
  },
  'Médico responsável pelo PCMSO': {
    ondeUsa: 'PCMSO, ASO e eSocial.',
    erroComum: 'Colocar o médico que fez o exame. O responsável pelo PCMSO pode ser outra pessoa.',
  },

  // EPI
  'Número do CA': {
    ondeUsa: 'Ficha de EPI, Ordem de Serviço e LTCAT.',
    erroComum: 'Cadastrar o EPI sem CA. Sem ele, a entrega não comprova proteção (NR-06).',
  },
  'Validade do CA': {
    ondeUsa: 'Aviso de CA vencendo no almoxarifado.',
    erroComum: 'Confundir a validade do CA com a validade do produto.',
  },
  'Quantidade em estoque': {
    ondeUsa: 'Baixa automática na entrega e aviso de estoque baixo.',
    erroComum: 'Ajustar o número na mão quando houve perda. Use "Descarte ou perda" para o histórico ficar certo.',
  },

  // Treinamentos
  'Carga horária': {
    ondeUsa: 'Certificado e conferência antes de gerar.',
    erroComum: 'Colocar uma carga menor que a mínima da NR do treinamento.',
  },
  'Qualificação do instrutor': {
    ondeUsa: 'Certificado (NR-01, 1.7.1.1).',
    erroComum: 'Deixar só o nome do instrutor. A qualificação também tem que constar.',
  },

  // APR e PT
  'Atividade da APR': {
    ondeUsa: 'APR e Permissão de Trabalho ligada a ela.',
    erroComum: 'Descrever de forma genérica ("manutenção"). Diga o serviço, o lugar e o equipamento.',
  },
  'Validade da PT': {
    ondeUsa: 'Permissão de Trabalho.',
    erroComum: 'Deixar a validade em aberto. Quando o serviço passa do horário marcado, emita outra PT.',
  },

  // Plano de ação
  'Responsável pela ação': {
    ondeUsa: 'Plano de ação do PGR e avisos de prazo.',
    erroComum: 'Colocar o nome de um setor. Precisa ser uma pessoa, para alguém cobrar.',
  },
  'Prazo': {
    ondeUsa: 'Plano de ação do PGR, painel e avisos de atraso.',
    erroComum: 'Dar o mesmo prazo para tudo. Risco alto pede prazo curto.',
  },

  // CAT
  'Data e hora do acidente': {
    ondeUsa: 'CAT, investigação e eSocial (S-2210).',
    erroComum: 'Colocar a data em que a CAT foi preenchida. O prazo de envio conta a partir do acidente.',
  },
  'CID': {
    ondeUsa: 'CAT, afastamento e eSocial.',
    erroComum: 'Copiar o CID de outro atestado. Use o que o médico escreveu neste caso.',
  },
};

// Junta os textos na ajuda do campo, sem apagar o que já existe lá.
export function juntarUsoEErros<T extends { campo: string; ajuda: Ajuda }>(itens: T[]): T[] {
  for (const item of itens) {
    const extra = USO_E_ERROS[item.campo];
    if (extra) item.ajuda = { ...item.ajuda, ...extra };
  }
  return itens;
}
