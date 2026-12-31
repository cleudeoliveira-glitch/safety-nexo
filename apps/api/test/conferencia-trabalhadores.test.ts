// Um número só de trabalhadores em todos os documentos, e o aviso quando ele não bate com o declarado.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { aplicarTrabalhadoresDigitados, contarTrabalhadores } from '../src/documentos/trabalhadores';
import { avisoDivergencia } from '../src/documentos/antes-de-gerar';
import { dimensionarCipa } from '../src/cipa/dimensionamento';

type Ghe = { funcoes: unknown; _count: { colaboradores: number }; digitado?: boolean };
const empresa = (numFuncionarios: number, ghes: Ghe[]) => {
  const e = { numFuncionarios, ghes };
  aplicarTrabalhadoresDigitados(e);
  return e;
};
const ativos = (comGhe: number, semGhe = 0) => [...Array(comGhe).fill({ gheId: 'g1' }), ...Array(semGhe).fill({ gheId: null })];

test('4 declarados, ninguém cadastrado e nenhum GHE: documentos usam os 4 declarados, sem aviso', () => {
  const c = contarTrabalhadores(empresa(4, []), []);
  assert.equal(c.total, 4);
  assert.equal(c.origem, 'DECLARADO');
  assert.equal(c.divergente, false);
  assert.equal(avisoDivergencia(c), null);
});

test('50 declarados e 10 cadastrados: documentos com 10, aviso de divergência, CIPA continua com 50', () => {
  const e = empresa(50, [{ funcoes: [{ nome: 'Operador' }], _count: { colaboradores: 10 } }]);
  const c = contarTrabalhadores(e, ativos(10));
  assert.equal(c.total, 10);
  assert.equal(c.origem, 'CADASTRO');
  assert.equal(c.divergente, true);
  const aviso = avisoDivergencia(c);
  assert.equal(aviso?.tipo, 'ATENCAO');
  assert.match(aviso!.texto, /declarou 50/);
  assert.match(aviso!.texto, /sair com 10/);
  // CIPA usa o declarado do estabelecimento (NR-05), não o total dos documentos.
  assert.equal(dimensionarCipa(3, e.numFuncionarios).situacao, 'CIPA');
});

test('50 declarados e 50 cadastrados: sem aviso', () => {
  const c = contarTrabalhadores(empresa(50, [{ funcoes: [], _count: { colaboradores: 50 } }]), ativos(50));
  assert.equal(c.total, 50);
  assert.equal(c.divergente, false);
});

test('Misto: GHE com cadastro, GHE digitado e gente sem GHE somam no mesmo total', () => {
  const e = empresa(60, [
    { funcoes: [{ nome: 'Soldador', quantidade: 9 }], _count: { colaboradores: 30 } },
    { funcoes: [{ nome: 'Pintor', quantidade: 20 }, { nome: 'Ajudante' }], _count: { colaboradores: 0 } },
  ]);
  const c = contarTrabalhadores(e, ativos(30, 5));
  assert.equal(c.cadastrados, 35);
  assert.equal(c.cadastradosSemGhe, 5);
  assert.equal(c.digitados, 20);
  assert.equal(c.funcoesSemQuantidade, 1);
  assert.equal(c.total, 55);
  assert.equal(c.origem, 'MISTO');
  assert.equal(c.divergente, true);
});

test('Só digitado, igual ao declarado: sem aviso', () => {
  const c = contarTrabalhadores(empresa(12, [{ funcoes: [{ nome: 'Pedreiro', quantidade: 12 }], _count: { colaboradores: 0 } }]), []);
  assert.equal(c.total, 12);
  assert.equal(c.origem, 'DIGITADO');
  assert.equal(avisoDivergencia(c), null);
});

import { linkParaCorrigir } from '../src/documentos/antes-de-gerar';

test('Botão Corrigir da prévia leva para a tela certa', () => {
  assert.equal(linkParaCorrigir('e1', 'Cadastro da empresa, aba Grupos (GHE) e riscos: informe as funções do grupo.'), '/empresas/e1#ghes');
  assert.equal(linkParaCorrigir('e1', 'Cadastro da empresa, aba Dados e responsáveis.', 'Falta o responsável técnico.'), '/empresas/e1#dados');
  assert.equal(linkParaCorrigir('e1', 'Cadastro da empresa, aba Dados e responsáveis.', 'Falta o médico responsável pelo PCMSO.'), '/empresas/e1#medico');
  assert.equal(linkParaCorrigir('e1', 'Prevenção, Plano de ação: use "Criar ações".'), '/empresas/e1/prevencao');
  assert.equal(linkParaCorrigir('e1', 'Colaboradores: ligue cada pessoa ao seu grupo.'), '/empresas/e1/colaboradores');
  assert.equal(linkParaCorrigir('e1', 'Confira com o médico do PCMSO.'), undefined);
});

test('"Manter efetivo declarado": documentos saem com o informado, sem aviso, até o número mudar', () => {
  const m = { declarados: 48, contados: 6, em: '2026-12-31T10:00:00.000Z', por: 'Ana' };
  const e = { ...empresa(48, []), efetivoMantido: m };
  const c = contarTrabalhadores(e, ativos(6));
  assert.equal(c.total, 48);
  assert.equal(c.origem, 'MANTIDO');
  assert.equal(c.divergente, false);
  assert.equal(c.contados, 6);
  assert.equal(avisoDivergencia(c), null);
  // cadastrou mais gente, ainda abaixo: a decisão continua valendo (não repete o aviso)
  assert.equal(contarTrabalhadores(e, ativos(10)).origem, 'MANTIDO');
  // número informado mudou: volta a conferir e avisa de novo
  const trocou = contarTrabalhadores({ ...empresa(50, []), efetivoMantido: m }, ativos(6));
  assert.equal(trocou.mantido, null);
  assert.equal(trocou.divergente, true);
  // cadastro chegou ao informado: usa o cadastro
  const chegou = contarTrabalhadores(e, ativos(48));
  assert.equal(chegou.origem, 'CADASTRO');
  assert.equal(chegou.mantido, null);
});
