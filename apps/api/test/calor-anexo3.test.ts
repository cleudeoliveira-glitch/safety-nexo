// Calor pela NR-15, Anexo 3: médias de 60 minutos e limite do Quadro 1.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { avaliarCalor, limiteIbutg, QUADRO1 } from '../../web/lib/calculos/calor';

test('Quadro 1 segue a curva 56,7 − 11,5·log10(M) em todas as linhas', () => {
  for (const [m, lim] of QUADRO1) assert.ok(Math.abs(56.7 - 11.5 * Math.log10(m) - lim) <= 0.06, `M=${m}`);
});

test('Limite: linha exata, valor intermediário usa a linha de cima, fora do quadro dá null', () => {
  assert.equal(limiteIbutg(100), 33.7);
  assert.equal(limiteIbutg(300), 28.2);
  assert.equal(limiteIbutg(301), 28.1);
  assert.equal(limiteIbutg(90), 33.7);
  assert.equal(limiteIbutg(700), null);
});

test('Média ponderada de 60 minutos: 40 min a 28 °C em pé moderado + 20 min a 25 °C sentado', () => {
  const r = avaliarCalor([{ minutos: 40, ibutg: 28, m: 279 }, { minutos: 20, ibutg: 25, m: 100 }])!;
  assert.equal(r.minutos, 60);
  assert.equal(Math.round(r.ibutgMedio * 10) / 10, 27);
  assert.equal(Math.round(r.mMedio), 219);
  assert.equal(r.limite, 29.7);
  assert.equal(r.acima, false);
  assert.equal(avaliarCalor([{ minutos: 60, ibutg: 30, m: 468 }])!.acima, true);
});

test('Brigada: texto da base igual no motor e na tela, por estado', async () => {
  const api = await import('../src/emergencia/it17');
  const web = await import('../../web/lib/calculos/brigada');
  for (const uf of [undefined, 'SP', 'MG', 'GO']) assert.deepEqual(api.baseBrigada(uf), web.baseBrigada(uf));
  assert.equal(api.baseBrigada('SP').sp, true);
  assert.match(api.baseBrigada('GO').texto, /referência.*Corpo de Bombeiros de GO/);
  assert.match(api.baseBrigada('MG').texto, /IT 12 do Corpo de Bombeiros de Minas Gerais/);
});
