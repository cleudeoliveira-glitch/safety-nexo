// Gera o arquivo único com os pedidos de imagem de todos os treinamentos, por slide.
// Uso (na raiz do projeto): node scripts/imagens/pedidos.cjs > docs/pedidos-imagens-treinamentos.md
// O nome de cada imagem (ex.: nr01-s03.png) é o que o sistema usa para ligar a imagem ao slide na importação do ZIP.
require('sucrase/register/ts');
const path = require('path');
const { MATERIAIS } = require(path.join(__dirname, '../../apps/web/lib/materiais.ts'));

const ESTILO = 'Fotografia realista, horizontal 3:2, nítida, de manual técnico de segurança do trabalho no Brasil. Adultos brasileiros com EPI correto para a tarefa. Sem texto, letras, logotipos ou marca d\'água na imagem. Nada de desenho infantil, cartoon ou boneco.';
// Pedidos escritos à mão (valem no lugar do automático).
const FEITOS_A_MAO = {
  'nr01-s03': "Fotografia realista, horizontal 3:2, de uma área de produção de padaria brasileira de porte médio, iluminação natural de manhã. Um padeiro adulto (uniforme branco de manga comprida, touca, avental, sapato de segurança fechado) abre a porta de um forno de lastro quente usando luva térmica longa; ao fundo, outra pessoa despeja farinha numa masseira e uma névoa leve de farinha fica visível contra a luz; à esquerda, sacos de farinha de 25 kg empilhados sobre um palete; à direita, um cilindro laminador de massa com proteção fixa. Piso limpo e antiderrapante, extintor sinalizado na parede. Estilo de foto de manual técnico de segurança do trabalho, nítida, profissional, cores neutras com toques de azul-petróleo (#0E4A5B) e verde-menta (#34D399) em detalhes do ambiente. Sem texto, sem logotipos, sem marcas d'água, rostos naturais e não identificáveis de pessoas reais, nada infantil, sem estilo cartoon.",
};
const nomeArquivo = (codigo, n) => `${codigo}-s${String(n).padStart(2, '0')}`;
const limpa = (t) => String(t).replace(/\s+/g, ' ').trim();

function cena(m, s, i) {
  if (i === 0) return `Foto de abertura do treinamento: trabalhadores do público "${limpa(m.publico)}" no ambiente de trabalho típico, com postura atenta e EPI correto, transmitindo segurança e profissionalismo.`;
  const partes = [];
  if (s.exemplo) partes.push(`Mostrar esta situação real: ${limpa(s.exemplo)}`);
  else partes.push(`Mostrar na prática: ${s.pontos.map(limpa).join('; ')}.`);
  if (s.errado?.length) partes.push(`Fazer em duas metades lado a lado: à esquerda o jeito certo (${s.pontos.slice(0, 3).map(limpa).join('; ')}); à direita o jeito errado (${s.errado.slice(0, 3).map(limpa).join('; ')}), marcado só com uma borda vermelha discreta.`);
  else if (s.passos) partes.push(`Mostrar como sequência de 3 ou 4 quadros na mesma imagem, um para cada passo, na ordem: ${s.pontos.slice(0, 4).map(limpa).join(' > ')}.`);
  if (s.alerta) partes.push(`Deixar evidente o ponto de atenção: ${limpa(s.alerta)}`);
  if (s.figuras?.length) partes.push('O slide já tem um desenho técnico com peças numeradas: a foto complementa o desenho, mostrando a situação real.');
  return partes.join(' ');
}

const linhas = [];
linhas.push('# Pedidos de imagens dos treinamentos do Safety Nexo', '');
linhas.push('Como usar no ChatGPT:', '');
linhas.push('1. Cole um pedido por vez (ou um treinamento por vez) e peça uma imagem por pedido.');
linhas.push('2. Salve cada imagem com o **nome do arquivo** indicado (ex.: `nr01-s03.png`). É pelo nome que o sistema liga a imagem ao slide.');
linhas.push('3. Junte as imagens num ZIP e importe em Slides para aplicar > Prévia de imagens novas (só o ADM vê).');
linhas.push('4. Nada aparece para os clientes antes da aprovação na prévia.', '');
linhas.push(`Estilo para todas: ${ESTILO}`, '');
linhas.push('Slides de "Resumo" ficaram de fora: são só revisão do que já foi mostrado.', '');
let total = 0;
for (const m of MATERIAIS) {
  linhas.push(`## ${m.norma} · ${m.nome} (${m.codigo})`, '');
  m.slides.forEach((s, i) => {
    if (i > 0 && i === m.slides.length - 1 && /^resumo/i.test(s.titulo)) return;
    const pedido = FEITOS_A_MAO[nomeArquivo(m.codigo, i + 1)] ?? `${cena(m, s, i)} ${ESTILO}`;
    linhas.push(`### ${nomeArquivo(m.codigo, i + 1)}.png · slide ${i + 1}: ${limpa(s.titulo)}`, '', pedido, '');
    total++;
  });
}
linhas.splice(2, 0, `Total: ${total} pedidos em ${MATERIAIS.length} treinamentos.`, '');
console.log(linhas.join('\n'));
