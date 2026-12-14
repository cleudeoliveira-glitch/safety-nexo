// Brigada de incêndio no Paraná: NPT 017 do CBMPR, versão 06 (dezembro de 2020, em vigor desde 04/08/2021).
// Conta (item 6.2): 1 brigadista orgânico para cada 200 pessoas da população calculada pela NPT 011 (Tabela 1),
// arredondando para cima. F-6 e F-7: mínimo de 5 orgânicos (6.1.2.1).
// Por estabelecimento ou evento temporário a população sobe 30% (6.1.1, b): fica como observação, porque depende do caso.

const PESSOAS_POR_BRIGADISTA = 200;

export function dimensionarBrigadaPr(divisao: string, populacaoPorPavimento: number[]) {
  const pessoas = populacaoPorPavimento.reduce((a, b) => a + Math.max(0, b), 0);
  let total = pessoas > 0 ? Math.ceil(pessoas / PESSOAS_POR_BRIGADISTA) : 0;
  const minimoCinco = (divisao === 'F-6' || divisao === 'F-7') && pessoas > 0 && total < 5;
  if (minimoCinco) total = 5;
  return {
    porPavimento: [] as number[], // no PR a conta é pela população toda, não por pavimento
    total,
    nivelTexto: 'Básico (NPT 017, Anexo B: combate a incêndio 8 h teóricas + 8 h práticas e primeiros socorros 8 h + 8 h)',
    observacao: `NPT 017 do PR: 1 brigadista para cada 200 pessoas (${pessoas} pessoas informadas), arredondando para cima.${minimoCinco ? ' Em F-6 e F-7 o mínimo é de 5 brigadistas (6.1.2.1).' : ''} A população deve ser a da NPT 011 (Tabela 1); por estabelecimento ou evento temporário, some 30% (6.1.1, b). Cada brigadista profissional substitui 5 orgânicos (6.2.1).`,
  };
}
