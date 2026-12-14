import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { dimensionarBrigadaPr } from '../src/emergencia/brigada-pr';
import { baseBrigada, dimensionarBrigada } from '../src/emergencia/it17';
import * as web from '../../web/lib/calculos/brigada';

test('PR: 1 brigadista a cada 200 pessoas, arredondando para cima (NPT 017, 6.2)', () => {
  assert.equal(dimensionarBrigadaPr('D-1', [450]).total, 3); // 2,25 sobe para 3
  assert.equal(dimensionarBrigadaPr('D-1', [100, 100]).total, 1);
  assert.equal(dimensionarBrigadaPr('D-1', [100, 101]).total, 2);
  assert.equal(dimensionarBrigadaPr('D-1', [0]).total, 0);
});

test('PR: F-6 e F-7 com mínimo de 5 (6.1.2.1)', () => {
  assert.equal(dimensionarBrigadaPr('F-6', [120]).total, 5);
  assert.match(dimensionarBrigadaPr('F-7', [50]).observacao, /6\.1\.2\.1/);
  assert.equal(dimensionarBrigadaPr('F-6', [1500]).total, 8);
});

test('PR pela UF no cálculo geral; isenta continua isenta; web igual à API', () => {
  assert.equal(dimensionarBrigada('D-1', 'BAIXO', [450], 'PR')?.total, 3);
  assert.equal(dimensionarBrigada('A-1', 'BAIXO', [450], 'PR')?.nivel, 'ISENTO');
  assert.match(baseBrigada('PR').texto, /NPT 017/);
  assert.deepEqual(web.dimensionarBrigada('D-1', 'BAIXO', [450, 30], 'PR'), dimensionarBrigada('D-1', 'BAIXO', [450, 30], 'PR'));
  assert.equal(web.baseBrigada('PR').texto, baseBrigada('PR').texto);
});
