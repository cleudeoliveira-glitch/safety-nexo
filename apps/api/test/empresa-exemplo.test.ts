import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { comFaixaExemplo, emEmpresaExemplo, rodarComoExemplo, TEXTO_FAIXA_EXEMPLO } from '../src/common/exemplo';
import { ACOES_EXEMPLO, GHES_EXEMPLO, RAZAO_EXEMPLO } from '../src/empresas/exemplo-dados';
import { lerFuncoes } from '../src/empresas/ghe-ambiente';

test('faixa de exemplo entra no corpo e no estilo do PDF', () => {
  const html = comFaixaExemplo('<html><head><title>x</title></head><body class="a"><p>PGR</p></body></html>');
  assert.match(html, /<body class="a"><div class="sn-faixa-exemplo"/);
  assert.match(html, /<style>\.sn-faixa-exemplo\{position:fixed/);
  assert.equal(html.split(TEXTO_FAIXA_EXEMPLO).length - 1, 2);
  assert.ok(comFaixaExemplo('<p>sem body</p>').includes(TEXTO_FAIXA_EXEMPLO));
});

test('a marca de exemplo vale só dentro da requisição da empresa de exemplo', async () => {
  assert.equal(emEmpresaExemplo(), false);
  await rodarComoExemplo(true, async () => {
    await new Promise((r) => setTimeout(r, 1));
    assert.equal(emEmpresaExemplo(), true);
  });
  rodarComoExemplo(false, () => assert.equal(emEmpresaExemplo(), false));
  assert.equal(emEmpresaExemplo(), false);
});

test('dados da padaria de exemplo são coerentes e claramente fictícios', () => {
  assert.match(RAZAO_EXEMPLO, /EXEMPLO FICTÍCIO/);
  const tipos = new Set(['FISICO', 'QUIMICO', 'BIOLOGICO', 'ERGONOMICO', 'ACIDENTE']);
  let pessoas = 0;
  for (const g of GHES_EXEMPLO) {
    const funcoes = lerFuncoes(g.funcoes);
    assert.equal(funcoes.length, g.funcoes.length);
    assert.ok(funcoes.every((f) => f.quantidade != null)); // assistente: colaboradores "Não se aplica"
    pessoas += funcoes.reduce((s, f) => s + (f.quantidade ?? 0), 0);
    assert.ok(g.riscos.length > 0 && g.exames.length > 0);
    for (const r of g.riscos) {
      assert.ok(tipos.has(r.tipo), r.tipo);
      assert.ok(['1', '2', '3', '4', '5'].includes(r.severidade) && ['1', '2', '3', '4', '5'].includes(r.probabilidade));
      assert.ok(r.medidasControle || r.medidasEpc || r.medidasEpi, `${r.agente} sem medida`);
    }
  }
  assert.equal(pessoas, 12); // bate com numFuncionarios da empresa de exemplo
  const agentes = new Set(GHES_EXEMPLO.flatMap((g) => g.riscos.map((r) => r.agente)));
  for (const a of ACOES_EXEMPLO) assert.ok(agentes.has(a.agente), a.agente);
});
