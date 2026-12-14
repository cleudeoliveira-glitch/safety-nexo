import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { chaveDoCabecalho, formatoValido, gerarChave, LIMITE_LINHAS, Limitador, linhasDoJson, prefixoVisivel, resumoChave } from '../src/api-aberta/chave';

test('chave nova tem o formato certo e só o resumo é comparável', () => {
  const a = gerarChave(); const b = gerarChave();
  assert.ok(formatoValido(a) && formatoValido(b));
  assert.notEqual(a, b);
  assert.equal(resumoChave(a), resumoChave(a));
  assert.notEqual(resumoChave(a), resumoChave(b));
  assert.equal(resumoChave(a).length, 64);
  assert.ok(!resumoChave(a).includes(a.slice(4)));
  assert.equal(prefixoVisivel(a), `${a.slice(0, 10)}…`);
});

test('cabeçalho: só aceita Bearer com chave no formato', () => {
  const c = gerarChave();
  assert.equal(chaveDoCabecalho(`Bearer ${c}`), c);
  assert.equal(chaveDoCabecalho(`bearer ${c}`), c);
  assert.equal(chaveDoCabecalho(c), null);
  assert.equal(chaveDoCabecalho('Bearer eyJhbGciOi.token.de.login'), null);
  assert.equal(chaveDoCabecalho(undefined), null);
});

test('JSON da folha vira as mesmas linhas da planilha', () => {
  const l = linhasDoJson([{ nome: 'Maria', cpf: '123', cbo: 784205, admissao: '2025-03-10', extra: 'x', ghe: '' }, null]);
  assert.equal(l.length, 2);
  assert.deepEqual(l[0], { linha: 1, valores: { nome: 'Maria', cpf: '123', cbo: '784205', admissao: '2025-03-10' } });
  assert.deepEqual(l[1], { linha: 2, valores: {} });
  assert.throws(() => linhasDoJson('x'), /lista/);
  assert.throws(() => linhasDoJson([]), /vazia/);
  assert.throws(() => linhasDoJson(Array(LIMITE_LINHAS + 1).fill({ nome: 'a' })), /no máximo/);
});

test('limite por minuto por chave', () => {
  const lim = new Limitador(2, 1000);
  assert.ok(lim.permite('a', 0) && lim.permite('a', 10));
  assert.equal(lim.permite('a', 20), false);
  assert.ok(lim.permite('b', 20));
  assert.ok(lim.permite('a', 1000));
});
