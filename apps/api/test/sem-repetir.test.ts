// Envio sem internet repetido não pode duplicar inspeção, APR, DDS nem entrega de EPI.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { semRepetir } from '../src/common/sem-repetir';
import { CriarDdsDto } from '../src/operacao/dto';

test('Sem código de envio: sempre cria', async () => {
  let criados = 0;
  await semRepetir(undefined, async () => ({ id: 'velho' }), async () => ({ id: `novo${++criados}` }));
  await semRepetir(undefined, async () => ({ id: 'velho' }), async () => ({ id: `novo${++criados}` }));
  assert.equal(criados, 2);
});

test('Mesmo código de envio duas vezes: devolve o que já foi gravado', async () => {
  const banco = new Map<string, { id: string }>();
  let criados = 0;
  const enviar = (idEnvio: string) => semRepetir(idEnvio, async () => banco.get(idEnvio) ?? null, async () => {
    const r = { id: `reg${++criados}` }; banco.set(idEnvio, r); return r;
  });
  const a = await enviar('aparelho-123456');
  const b = await enviar('aparelho-123456');
  assert.equal(a.id, b.id);
  assert.equal(criados, 1);
});

test('Dois envios iguais ao mesmo tempo: o índice único barra o segundo e ele recebe o primeiro', async () => {
  const gravado = { id: 'primeiro' };
  let consultas = 0;
  const r = await semRepetir('aparelho-123456', async () => (consultas++ === 0 ? null : gravado), async () => { throw Object.assign(new Error('unique'), { code: 'P2002' }); });
  assert.equal(r, gravado);
});

test('Outro erro do banco continua aparecendo', async () => {
  await assert.rejects(semRepetir('aparelho-123456', async () => null, async () => { throw Object.assign(new Error('falhou'), { code: 'P2003' }); }), /falhou/);
});

test('Código de envio aceita o id antigo e o novo, e recusa texto estranho', () => {
  const base = { tema: 'Uso de EPI', conteudo: 'Conversa sobre EPI', data: '2026-12-14', duracaoMin: 10, ministrante: 'Ana', participantes: [] };
  const erros = (idEnvio: string) => validateSync(plainToInstance(CriarDdsDto, { ...base, idEnvio })).filter((e) => e.property === 'idEnvio').length;
  assert.equal(erros('1734123456789-ab12c'), 0);
  assert.equal(erros('9b2f3c1e-1a2b-4c3d-8e9f-0a1b2c3d4e5f'), 0);
  assert.equal(erros('x; drop'), 1);
});
