// Empresa sem cadastro de colaboradores: o número por função vem do que foi digitado no GHE.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { aplicarTrabalhadoresDigitados, ehDigitado, quantidadeDigitada } from '../src/documentos/trabalhadores';
import { lerFuncoes } from '../src/empresas/ghe-ambiente';

test('Soma as quantidades digitadas e ignora valor inválido', () => {
  const ghe = { funcoes: [{ nome: 'Soldador', quantidade: 4 }, { nome: 'Ajudante', quantidade: 2 }, { nome: 'Encarregado', quantidade: -1 }, { nome: 'Pintor' }] };
  assert.equal(quantidadeDigitada(ghe), 6);
  assert.deepEqual(lerFuncoes(ghe.funcoes).map((f) => f.quantidade), [4, 2, null, null]);
});

test('GHE sem ninguém cadastrado usa o digitado; com cadastro fica como está', () => {
  const empresa = { ghes: [
    { funcoes: [{ nome: 'Soldador', quantidade: 3 }], _count: { colaboradores: 0 } },
    { funcoes: [{ nome: 'Pintor', quantidade: 9 }], _count: { colaboradores: 5 } },
  ] as { funcoes: unknown; _count: { colaboradores: number }; digitado?: boolean }[] };
  aplicarTrabalhadoresDigitados(empresa);
  assert.equal(empresa.ghes[0]._count.colaboradores, 3);
  assert.equal(ehDigitado(empresa.ghes[0]), true);
  assert.equal(empresa.ghes[1]._count.colaboradores, 5);
  assert.equal(ehDigitado(empresa.ghes[1]), false);
  // Rodar de novo não muda nada (o contexto e a conferência podem chamar duas vezes).
  aplicarTrabalhadoresDigitados(empresa);
  assert.equal(empresa.ghes[0]._count.colaboradores, 3);
});
