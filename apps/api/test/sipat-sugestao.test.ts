import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { sugerirSipat } from '../src/cultura/sipat-sugestao';

const riscos = [
  { ghe: 'Produção', tipo: 'FISICO', agente: 'Ruído contínuo', severidade: 'ALTA', probabilidade: 'ALTA' },
  { ghe: 'Produção', tipo: 'ACIDENTE', agente: 'Partes móveis de máquina', severidade: 'ALTA', probabilidade: 'MEDIA' },
  { ghe: 'Expedição', tipo: 'ERGONOMICO', agente: 'Levantamento de peso', severidade: 'MEDIA', probabilidade: 'MEDIA' },
];

test('SIPAT: um tema por dia, dentro do período, sem repetir o que já está na programação', () => {
  const ini = new Date('2026-05-04T12:00:00Z'), fim = new Date('2026-05-08T12:00:00Z');
  const s = sugerirSipat(riscos, { espacosConfinados: 0, titulosExistentes: [] }, ini, fim);
  assert.ok(s.length >= 3 && s.length <= 5);
  assert.equal(s[0].data, '2026-05-04');
  assert.ok(s.every((x) => x.data >= '2026-05-04' && x.data <= '2026-05-08' && x.titulo.startsWith('Palestra: ')));
  assert.equal(new Set(s.map((x) => x.data)).size, s.length);
  const de_novo = sugerirSipat(riscos, { espacosConfinados: 0, titulosExistentes: [s[0].titulo] }, ini, fim);
  assert.ok(!de_novo.some((x) => x.titulo === s[0].titulo));
  assert.deepEqual(sugerirSipat([], { espacosConfinados: 0, titulosExistentes: [] }, ini, fim), []);
});
