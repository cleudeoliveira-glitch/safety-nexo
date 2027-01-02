// Lista todos os slides de todos os treinamentos e diz qual visual cada um tem hoje.
// Serve para planejar quais imagens pedir. Uso (na raiz do projeto):
//   node scripts/imagens/inventario.cjs > docs/biblioteca-imagens-inventario.csv
require('sucrase/register/ts');
const path = require('path');
const { MATERIAIS } = require(path.join(__dirname, '../../apps/web/lib/materiais.ts'));

const aspas = (t) => `"${String(t ?? '').replace(/"/g, '""')}"`;
console.log(['treinamento', 'norma', 'slide', 'nome_da_imagem', 'titulo', 'visual_hoje'].join(';'));
for (const m of MATERIAIS) {
  m.slides.forEach((s, i) => {
    const visual = s.figuras?.length ? `desenho: ${s.figuras.join(' + ')}` : s.icone ? `ícone: ${s.icone}` : i === 0 ? 'capa (figura do trabalhador)' : 'só texto';
    console.log([m.codigo, m.norma, i + 1, `${m.codigo}-s${String(i + 1).padStart(2, '0')}`, aspas(s.titulo), aspas(visual)].join(';'));
  });
}
