// Etapa 6: série dos documentos, protocolo dos relatos e limpeza dos dados escondidos nas fotos.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { serieDaRota } from '../src/documentos/pdf.service';
import { limparProtocolo, novoProtocolo, semMetadados } from '../src/prevencao/relato-protocolo';

test('série do documento: mesma tela e empresa; ignora o aviso de pendentes e mantém o mês', () => {
  assert.deepEqual(serieDaRota('/empresas/abc/documentos/pgr'), { serie: '/empresas/abc/documentos/pgr', empresaId: 'abc' });
  assert.equal(serieDaRota('/empresas/abc/diario-campo/x/pdf?pendentes=3').serie, '/empresas/abc/diario-campo/x/pdf');
  assert.equal(serieDaRota('/empresas/abc/relatorio-mensal?mes=2026-11').serie, '/empresas/abc/relatorio-mensal?mes=2026-11');
  assert.deepEqual(serieDaRota('/turmas/1/certificados'), { serie: null, empresaId: null });
  assert.deepEqual(serieDaRota(undefined), { serie: null, empresaId: null });
});

test('protocolo do relato: formato, sem letras que confundem e digitação tolerante', () => {
  const p = novoProtocolo();
  assert.match(p, /^RL-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/);
  assert.notEqual(novoProtocolo(), novoProtocolo());
  assert.equal(limparProtocolo(' rl-abcd-efgh-jkmn '), 'RL-ABCD-EFGH-JKMN');
});

test('foto JPEG perde o EXIF (GPS, celular) e mantém a imagem', () => {
  const soi = Buffer.from([0xff, 0xd8]);
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x4a, 0x46]);
  const exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x08]), Buffer.from('Exif\0\0', 'latin1')]);
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9]);
  const limpa = semMetadados(Buffer.concat([soi, app0, exif, sos]), 'image/jpeg');
  assert.deepEqual(limpa, Buffer.concat([soi, app0, sos]));
  assert.ok(!limpa.includes(Buffer.from('Exif', 'latin1')));
  // Arquivo que não é JPEG de verdade volta como veio.
  const lixo = Buffer.from('nao e imagem');
  assert.equal(semMetadados(lixo, 'image/jpeg'), lixo);
});
