import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { dimensionarBrigadaMg, TABELA_MG } from '../src/emergencia/brigada-mg';
import { baseBrigada, dimensionarBrigada } from '../src/emergencia/it17';
import * as web from '../../web/lib/calculos/brigada';
import * as webMg from '../../web/lib/calculos/brigada-mg';

test('exemplos do Anexo B da IT 12 de MG', () => {
  assert.equal(dimensionarBrigadaMg('D-2', [60])?.total, 9); // exemplo 1: agência bancária
  assert.equal(dimensionarBrigadaMg('C-1', [9])?.total, 4); // exemplo 2: loja, 3,6 sobe para 4
  assert.equal(dimensionarBrigadaMg('D-1', [19, 19, 19])?.total, 12); // exemplo 3: escritórios, 4 por pavimento
  assert.equal(dimensionarBrigadaMg('I-2', [116])?.total, 13); // exemplo 3: indústria, 12,42 sobe para 13
});

test('mínimo de 2 da nota A.2, isentos e divisões que dependem do público', () => {
  assert.equal(dimensionarBrigadaMg('E-1', [1])?.total, 2);
  assert.match(dimensionarBrigadaMg('E-1', [1])?.observacao ?? '', /A\.2/);
  assert.equal(dimensionarBrigadaMg('C-1', [1])?.total, 1);
  assert.equal(dimensionarBrigadaMg('J-1', [50])?.isento, true);
  assert.equal(dimensionarBrigadaMg('F-6', [50])?.total, null);
  assert.equal(dimensionarBrigadaMg('G-1', [7, 3])?.total, 10); // toda a população fixa
});

test('cada divisão aparece uma vez na tabela de MG', () => {
  const todas = TABELA_MG.flatMap((l) => l.divisoes);
  assert.equal(new Set(todas).size, todas.length);
});

test('com UF MG o cálculo usa a IT 12; sem UF ou SP continua a IT 17', () => {
  const sp = dimensionarBrigada('D-2', 'BAIXO', [60]);
  const mg = dimensionarBrigada('D-2', 'BAIXO', [60], 'MG');
  assert.equal(mg?.total, 9);
  assert.notEqual(sp?.total, mg?.total);
  assert.deepEqual(dimensionarBrigada('D-2', 'BAIXO', [60], 'SP'), sp);
  assert.match(baseBrigada('MG').texto, /IT 12/);
});

test('cópia da web igual à da API', () => {
  for (const [d, pops] of [['D-2', [60]], ['I-2', [116, 3]], ['E-1', [1]], ['F-6', [40]], ['J-1', [9]]] as [string, number[]][]) {
    assert.deepEqual(webMg.dimensionarBrigadaMg(d, pops), dimensionarBrigadaMg(d, pops));
    assert.deepEqual(web.dimensionarBrigada(d, 'BAIXO', pops, 'MG'), dimensionarBrigada(d, 'BAIXO', pops, 'MG'));
  }
  assert.equal(web.baseBrigada('MG').texto, baseBrigada('MG').texto);
});
