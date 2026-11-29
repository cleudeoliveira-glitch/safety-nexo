// Só no PGR: dá para tirar o médico do PCMSO e o quadro de trabalhadores por função do documento.
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { renderPgrHtml, type ExtrasPgr } from '../src/documentos/pgr.template';

const extras = (mais: Partial<ExtrasPgr> = {}): ExtrasPgr => ({
  processos: null, acoes: [], pontoEncontro: null,
  responsavel: { nome: 'Cleude', registro: 'CREA 123' }, representanteLegal: null, emitidoEm: new Date('2026-11-29'),
  controle: { sigla: 'PGR', titulo: 'PGR', versao: 1, emitidoEm: new Date('2026-11-29'), proximaRevisao: new Date('2028-11-29'), responsavel: 'Cleude', historico: [], mudancas: null, baseDados: new Date('2026-11-29'), local: null } as unknown as ExtrasPgr['controle'],
  empresa: { razaoSocial: 'Padaria Teste', cnpj: null, cnae: null, endereco: null, numFuncionarios: 3 },
  funcoes: [{ funcao: 'Padeiro', ghe: 'Produção', quantidade: 3 }], digitados: true, terceiros: [],
  medicoPcmso: 'Dra. Ana Souza · CRM 1234', local: null, ...mais,
});
const moldura = { titulo: 'PGR', logoEmpresa: null, consultoria: { nome: 'Consultoria', logo: null }, infos: [], aviso: '' };
const gerar = (e: ExtrasPgr) => renderPgrHtml(moldura, [], e);

test('Sem marcar nada e sem médico, o PGR avisa que falta o médico', () => {
  assert.match(gerar(extras({ medicoPcmso: null })), /Médico do PCMSO<\/strong><\/td><td><span class="falta">não informado/);
});

test('Sem marcar nada, o PGR mostra o médico e o quadro de trabalhadores', () => {
  const html = gerar(extras());
  assert.match(html, /Dra\. Ana Souza/);
  assert.match(html, /Trabalhadores por função/);
  assert.match(html, /Padeiro/);
});

test('Marcado, o PGR sai sem o médico e sem o quadro', () => {
  const html = gerar(extras({ ocultarMedico: true, ocultarTrabalhadores: true, medicoPcmso: null }));
  assert.doesNotMatch(html, /Dra\. Ana Souza/);
  // A linha da Identificação some; o papel do médico em "Responsabilidades" continua (o PGR se liga ao PCMSO).
  assert.doesNotMatch(html, /Médico do PCMSO<\/strong><\/td><td><span class="falta">não informado/);
  assert.match(html, /Médico do PCMSO<\/strong><\/td><td>Usar os riscos deste PGR/);
  assert.doesNotMatch(html, /<h3>Trabalhadores por função<\/h3>/);
});
