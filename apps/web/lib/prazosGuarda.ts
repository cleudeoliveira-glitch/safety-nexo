// Prazos de guarda por tipo de dado, com a norma de cada um.
// O sistema não apaga nada disso sozinho: o prazo é o mínimo que a empresa precisa manter.
export type PrazoGuarda = { dado: string; prazo: string; norma: string };

export const PRAZOS_GUARDA: PrazoGuarda[] = [
  { dado: 'Prontuário médico (ASO, exames)', prazo: 'Pelo menos 20 anos depois do desligamento', norma: 'NR-07, item 7.6.1.1' },
  { dado: 'Prontuário de quem foi exposto a agente cancerígeno', prazo: 'Pelo menos 40 anos depois do desligamento', norma: 'NR-07, Anexo V, item 4.1' },
  { dado: 'Prontuário de quem foi exposto a radiação ionizante', prazo: 'Até a pessoa completar 75 anos, e pelo menos 30 anos depois do desligamento', norma: 'NR-07, Anexo V, item 5.4' },
  { dado: 'Histórico das versões do inventário de riscos (PGR)', prazo: 'Pelo menos 20 anos', norma: 'NR-01, item 1.5.7.3.3.1' },
  { dado: 'Documentos da CIPA (eleição, atas, posse)', prazo: 'Pelo menos 5 anos, no estabelecimento', norma: 'NR-05, item 5.9.2' },
  { dado: 'Certificados de treinamento', prazo: 'Cópia arquivada; a NR não fixa prazo', norma: 'NR-01, item 1.7.3' },
  { dado: 'Registro de acesso de curso a distância', prazo: 'Pelo menos 2 anos depois do fim da validade do curso', norma: 'NR-01, Anexo II, item 4.7.1' },
  { dado: 'Documentos digitais assinados', prazo: 'Guardados de um jeito que a autenticidade possa ser conferida a qualquer momento', norma: 'NR-01, item 1.6.4' },
  { dado: 'Código do rosto (biometria)', prazo: 'Apagado quando o desligamento é registrado; os comprovantes de entrega ficam', norma: 'LGPD, arts. 15 e 16' },
];
