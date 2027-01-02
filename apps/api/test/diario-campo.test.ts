import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { doResponsavel, indicadores, limparComplementos, noLocal, ordenarPorHorario, partesValidas, periodo } from '../src/diario-campo/diario-campo';

test('diário: período de um dia e de vários dias', () => {
  const um = periodo('2026-12-31');
  assert.equal(um.inicio.toISOString(), '2026-12-31T00:00:00.000Z');
  assert.equal(um.fim.toISOString(), '2027-01-01T00:00:00.000Z');
  assert.equal(um.umDia, true);
  const varios = periodo('2026-12-01', '2026-12-05');
  assert.equal(varios.umDia, false);
  assert.equal(varios.fim.toISOString(), '2026-12-06T00:00:00.000Z');
  assert.throws(() => periodo('2026-12-05', '2026-12-01'), /antes da inicial/);
  assert.throws(() => periodo('2026-01-01', '2026-03-01'), /até 31 dias/);
});

test('diário: filtro de local e de responsável ignora acento e maiúscula', () => {
  assert.equal(noLocal('', 'Produção'), true);
  assert.equal(noLocal('producao', 'Setor de Produção'), true);
  assert.equal(noLocal('Produção', 'Atendimento'), false);
  assert.equal(noLocal('Produção', null), true); // registro sem local entra
  assert.equal(noLocal('Produção', null, false), false);
  assert.equal(doResponsavel('Ana Ribeiro', 'ana ribeiro'), true);
  assert.equal(doResponsavel('Ana Ribeiro', 'Carlos Mendes'), false);
  assert.equal(doResponsavel('Ana Ribeiro', ''), false);
});

test('diário: complementos só guardam campos conhecidos e partes inválidas saem', () => {
  assert.deepEqual(limparComplementos({ efetivo: ' 12 ', qualquer: 'x', ocorrencias: '' }), { efetivo: '12' });
  assert.deepEqual(partesValidas(['DDS', 'RELATO', 'EPI']), ['DDS', 'EPI']);
  assert.equal(partesValidas(undefined).length, 9);
});

test('diário: linha do tempo põe primeiro o que tem hora', () => {
  const r = ordenarPorHorario([{ quando: null, t: 'sem hora' }, { quando: new Date('2026-12-31T15:00:00Z'), t: 'tarde' }, { quando: new Date('2026-12-31T11:00:00Z'), t: 'manhã' }]);
  assert.deepEqual(r.map((x) => x.t), ['manhã', 'tarde', 'sem hora']);
  const nums = indicadores({ dds: 2, pessoasDds: 10, aprs: 1, pts: 0, inspecoes: 1, desvios: 3, epis: 4, pessoasEpi: 2, treinamentos: 0, pessoasTreinadas: 0, acoesAbertas: 1, acoesFeitas: 0, pendencias: 2 });
  assert.equal(nums[0][2], '10 participações');
  assert.equal(nums.length, 10);
});
