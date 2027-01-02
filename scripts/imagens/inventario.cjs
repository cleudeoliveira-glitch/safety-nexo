// Lista todos os slides de todos os treinamentos e diz qual visual cada um tem hoje.
// Serve para planejar quais imagens pedir. Uso (na raiz do projeto):
//   node scripts/imagens/inventario.cjs > docs/biblioteca-imagens-inventario.csv
require('sucrase/register/ts');
const path = require('path');
const { MATERIAIS } = require(path.join(__dirname, '../../apps/web/lib/materiais.ts'));
const catalogo = require(path.join(__dirname, '../../apps/web/lib/biblioteca-imagens.json'));

const aspas = (t) => `"${String(t ?? '').replace(/"/g, '""')}"`;
console.log(['treinamento', 'norma', 'slide', 'titulo', 'visual_hoje', 'imagem_biblioteca', 'situacao'].join(';'));
for (const m of MATERIAIS) {
  m.slides.forEach((s, i) => {
    const visual = s.figuras?.length ? `desenho: ${s.figuras.join(' + ')}` : s.icone ? `ícone: ${s.icone}` : i === 0 ? 'capa (figura do trabalhador)' : 'só texto';
    const img = catalogo.imagens.find((x) => x.slides.some((v) => v.material === m.codigo && v.slide === i + 1));
    console.log([m.codigo, m.norma, i + 1, aspas(s.titulo), aspas(visual), img ? img.id : '', img ? img.situacao : ''].join(';'));
  });
}
