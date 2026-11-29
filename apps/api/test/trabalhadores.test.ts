// Empresa sem cadastro de colaboradores: o número por função vem do que foi digitado no GHE.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { aplicarTrabalhadoresDigitados, quantidadeDigitada } from '../src/documentos/trabalhadores';
import { lerFuncoes } from '../src/empresas/ghe-ambiente';

test('Soma as quantidades digitadas e ignora valor inválido', () => {
  const ghe = { funcoes: [{ nome: 'Soldador', quantidade: 4 }, { nome: 'Ajudante', quantidade: 2 }, { nome: 'Encarregado', quantidade: -1 }, { nome: 'Pintor' }] };
  assert.equal(quantidadeDigitada(ghe), 6);
  assert.deepEqual(lerFuncoes(ghe.funcoes).map((f) => f.quantidade), [4, 2, null, null]);
});

test('Digitado troca o número do GHE; pelo cadastro fica como está', () => {
  const digitada = { trabalhadoresDigitados: true, ghes: [{ funcoes: [{ nome: 'Soldador', quantidade: 3 }], _count: { colaboradores: 0 } }] };
  aplicarTrabalhadoresDigitados(digitada);
  assert.equal(digitada.ghes[0]._count.colaboradores, 3);
  const cadastro = { trabalhadoresDigitados: false, ghes: [{ funcoes: [{ nome: 'Soldador', quantidade: 3 }], _count: { colaboradores: 5 } }] };
  aplicarTrabalhadoresDigitados(cadastro);
  assert.equal(cadastro.ghes[0]._count.colaboradores, 5);
});
