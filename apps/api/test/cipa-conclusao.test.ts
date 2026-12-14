// CIPA depois das perguntas sobre SESMT e MEI (NR-05, 5.4.13, 5.4.13.1 e 5.4.13.2) e a faixa da memória de cálculo.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { conclusaoCipa, dimensionarCipa, faixaQuadroI } from '../src/cipa/dimensionamento';
import { situacaoCipa } from '../src/cipa/cipa.service';
import { renderCipaHtml } from '../src/cipa/cipa.template';

const respostas = (atendidaSesmt = false, mei = false) => ({ atendidaSesmt, mei });

test('CIPA: abaixo do Quadro I sem SESMT nem MEI, nomeia representante (5.4.13)', () => {
  assert.equal(conclusaoCipa(dimensionarCipa(3, 4), 4, respostas()), 'REPRESENTANTE');
});

test('CIPA: abaixo do Quadro I com SESMT, o SESMT cumpre o papel (5.4.13.1)', () => {
  assert.equal(conclusaoCipa(dimensionarCipa(3, 4), 4, respostas(true)), 'SESMT');
});

test('CIPA: MEI dispensado do representante (5.4.13.2)', () => {
  assert.equal(conclusaoCipa(dimensionarCipa(3, 1), 1, respostas(false, true)), 'MEI');
});

test('CIPA: no Quadro I, SESMT não dispensa a CIPA', () => {
  assert.equal(conclusaoCipa(dimensionarCipa(3, 50), 50, respostas(true)), 'CIPA');
});

test('CIPA: sem número de empregados não conclui', () => {
  assert.equal(conclusaoCipa(dimensionarCipa(3, 0), 0, respostas()), 'SEM_EMPREGADOS');
  assert.equal(conclusaoCipa(dimensionarCipa(null, 10), 10, respostas()), 'SEM_GRAU');
});

test('CIPA: faixa do Quadro I para a memória de cálculo', () => {
  assert.equal(faixaQuadroI(4), '0 a 19');
  assert.equal(faixaQuadroI(20), '20 a 29');
  assert.equal(faixaQuadroI(50), '30 a 50');
  assert.equal(faixaQuadroI(12000), 'acima de 10.000');
});

test('CIPA: o PDF diz SESMT e MEI e não pede representante de MEI', () => {
  const m = { titulo: 'Dimensionamento da CIPA', logoEmpresa: null, consultoria: { nome: 'Consultoria Teste', logo: null }, infos: [], aviso: '' };
  const mei = renderCipaHtml(m as never, situacaoCipa({ grauRisco: 3, numFuncionarios: 1, atendidaSesmt: false, mei: true, cipaInicioMandato: null, cipaRepresentante: null }), 'Empresa Fictícia');
  assert.match(mei, /5\.4\.13\.2/);
  assert.doesNotMatch(mei, /deve ter um representante nomeado/);
  const sesmt = renderCipaHtml(m as never, situacaoCipa({ grauRisco: 3, numFuncionarios: 4, atendidaSesmt: true, cipaInicioMandato: null, cipaRepresentante: null }), 'Empresa Fictícia');
  assert.match(sesmt, /5\.4\.13\.1/);
});
