// Checklist de auditoria 5S do Safety Nexo (modelo próprio, não é norma). Nota de 0 a 4 por item.
export const ESCALA_5S = [
  { valor: 0, rotulo: 'Não atende' }, { valor: 1, rotulo: 'Atende pouco' }, { valor: 2, rotulo: 'Atende em parte' },
  { valor: 3, rotulo: 'Atende quase tudo' }, { valor: 4, rotulo: 'Atende totalmente' },
];

export const SENSOS = [
  { id: 'seiri', nome: 'Seiri · Utilização', itens: [
    'No posto só há o material necessário para o trabalho',
    'Não há máquinas, ferramentas ou móveis quebrados ou sem uso',
    'Papéis e arquivos sem uso foram descartados ou arquivados',
    'Existe um lugar definido para o que vai ser descartado',
  ] },
  { id: 'seiton', nome: 'Seiton · Ordenação', itens: [
    'Cada coisa tem lugar definido e identificado',
    'Ferramentas e materiais estão no lugar certo',
    'Corredores, saídas de emergência e extintores estão livres e sinalizados',
    'Produtos químicos estão identificados e guardados do jeito certo',
  ] },
  { id: 'seiso', nome: 'Seiso · Limpeza', itens: [
    'Piso, paredes e bancadas estão limpos',
    'Máquinas e equipamentos estão limpos',
    'Há lixeiras suficientes e separação do lixo',
    'As causas de sujeira (vazamentos, pó, restos) foram tratadas',
  ] },
  { id: 'seiketsu', nome: 'Seiketsu · Padronização e saúde', itens: [
    'Há sinalização visual (etiquetas, cores, quadros) e ela é seguida',
    'Iluminação, ventilação e conforto estão adequados',
    'Banheiros, vestiários e refeitório estão limpos e em ordem',
    'O resultado da última auditoria está exposto no setor',
  ] },
  { id: 'shitsuke', nome: 'Shitsuke · Disciplina', itens: [
    'As pessoas usam os EPIs exigidos no setor',
    'Os padrões são seguidos sem precisar cobrar',
    'As pendências da auditoria anterior foram resolvidas',
    'A equipe participa das atividades de 5S',
  ] },
];

// O que vale cada nota em cada item: 0, 2 e 4 (1 e 3 ficam entre elas). Mesma ordem dos itens acima.
export const CRITERIOS_5S: Record<string, [string, string, string][]> = {
  seiri: [
    ['Muito material sem uso no posto, atrapalhando o trabalho', 'Há algum material sem uso, mas não atrapalha', 'Só o que é usado no dia a dia'],
    ['Há equipamento quebrado ou parado ocupando espaço', 'Equipamento parado separado, mas sem destino definido', 'Nada quebrado ou sem uso no setor'],
    ['Papéis antigos acumulados em mesas e gavetas', 'Parte arquivada, parte ainda acumulada', 'Tudo descartado ou arquivado com data'],
    ['Não existe lugar para o descarte', 'Existe, mas sem identificação ou cheio', 'Área de descarte identificada e esvaziada com frequência'],
  ],
  seiton: [
    ['As coisas não têm lugar fixo', 'Têm lugar, mas sem identificação', 'Lugar definido, identificado e respeitado'],
    ['É preciso procurar a ferramenta', 'A maioria está no lugar', 'Tudo no lugar, e o que falta se vê na hora'],
    ['Corredor, saída ou extintor obstruído', 'Livres, mas sem sinalização', 'Livres, sinalizados e conferidos'],
    ['Produto sem rótulo ou fora do lugar', 'Rotulados, mas guardados de qualquer jeito', 'Rotulados, com FDS por perto e guardados conforme a FDS'],
  ],
  seiso: [
    ['Sujeira acumulada à vista', 'Limpo em parte, com pontos sujos', 'Tudo limpo, com rotina de limpeza'],
    ['Máquina com óleo, pó ou resto acumulado', 'Limpeza feita, mas sem rotina', 'Limpa e com rotina de limpeza seguida'],
    ['Falta lixeira ou o lixo está misturado', 'Há lixeiras, mas a separação falha', 'Lixeiras suficientes e lixo separado'],
    ['Vazamento ou fonte de sujeira sem tratar', 'Fonte conhecida, com correção em andamento', 'Causas tratadas, sem sujeira voltando'],
  ],
  seiketsu: [
    ['Não há sinalização visual', 'Há sinalização, mas apagada ou ignorada', 'Sinalização clara e seguida'],
    ['Iluminação, ventilação ou conforto com problema evidente', 'Adequados em parte do setor', 'Adequados em todo o setor'],
    ['Áreas de vivência sujas ou com defeito', 'Limpas, com algum defeito pendente', 'Limpas e em bom estado'],
    ['Resultado anterior não foi divulgado', 'Divulgado, mas fora de lugar visível', 'Exposto no setor e conhecido pela equipe'],
  ],
  shitsuke: [
    ['Várias pessoas sem o EPI exigido', 'Uso irregular ou só com cobrança', 'Todos usando o EPI exigido'],
    ['Padrões ignorados', 'Seguidos só quando alguém cobra', 'Seguidos sem precisar cobrar'],
    ['Pendências anteriores continuam iguais', 'Parte resolvida', 'Todas resolvidas ou com prazo em dia'],
    ['A equipe não participa', 'Participação de poucos', 'A equipe toda participa'],
  ],
};

export const CHAVES_5S = SENSOS.flatMap((s) => s.itens.map((_, i) => `${s.id}-${i + 1}`));

export function notas5s(notas: Record<string, number>) {
  const porSenso = SENSOS.map((s) => {
    const soma = s.itens.reduce((t, _, i) => t + (notas[`${s.id}-${i + 1}`] ?? 0), 0);
    return { id: s.id, nome: s.nome, percentual: Math.round((soma / (s.itens.length * 4)) * 100) };
  });
  const total = Math.round(CHAVES_5S.reduce((t, k) => t + (notas[k] ?? 0), 0) / (CHAVES_5S.length * 4) * 100);
  return { porSenso, total };
}
