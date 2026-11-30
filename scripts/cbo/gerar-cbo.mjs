// Gera apps/web/public/cbo/cbo-2002.json a partir da "Estrutura CBO (CSV)" oficial do Ministério do Trabalho
// (cbo.mte.gov.br > Serviços > Downloads; o site pede "Não sou um robô", então alguém baixa à mão).
//
// Uso: node scripts/cbo/gerar-cbo.mjs "<pasta com os CSV descompactados>"
//
// O texto de "O que essa função faz" sai das grandes áreas de atividade do perfil ocupacional da família
// (CBO2002 - PerfilOcupacional.csv), sem a área "Demonstrar competências pessoais", que não é tarefa.
// Os CSV vêm em ISO-8859-1 (latin1) separados por ponto e vírgula.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = process.argv[2];
if (!pasta) { console.error('Informe a pasta com os CSV da CBO.'); process.exit(1); }
const ler = (nome) => readFileSync(join(pasta, `CBO2002 - ${nome}.csv`), 'latin1').split(/\r?\n/).slice(1).filter(Boolean).map((l) => l.split(';').map((c) => c.trim()));

const ocupacoes = Object.fromEntries(ler('Ocupacao').map(([c, t]) => [c, t]));
const titulosFamilia = Object.fromEntries(ler('Familia').map(([c, t]) => [c, t]));
const sinonimos = {};
for (const [c, t] of ler('Sinonimo')) (sinonimos[c] ??= []).push(t);

// Áreas de atividade por família, na ordem das letras (A, B, C...).
const perfil = ler('PerfilOcupacional');
const areas = {};
const palavrasAtividades = new Set();
for (const [, , , fam, , letra, area, , atividade] of perfil) {
  if (letra === 'Z') continue;
  ((areas[fam] ??= {})[letra] ??= area);
  for (const p of (atividade ?? '').split(/[^\p{L}\d]+/u)) if (p) palavrasAtividades.add(p);
}

// As áreas vêm em CAIXA ALTA. Passa para minúsculas, mas mantém as siglas (MIG, TIG, CNC...):
// é sigla a palavra que aparece em maiúsculas no meio das atividades, que são escritas normalmente.
// Palavras curtas que aparecem em maiúsculas por descuido nas atividades ("DO", "DA") não são siglas.
const NAO_SIGLA = new Set(['A', 'O', 'E', 'DA', 'DE', 'DO', 'DAS', 'DOS', 'EM', 'NA', 'NO', 'NAS', 'NOS', 'AO', 'AOS', 'AS', 'OS', 'OU', 'COM', 'POR', 'PARA', 'PELA', 'PELO', 'SE', 'UM', 'UMA']);
// Siglas que só aparecem nas áreas (em caixa alta), por isso a regra abaixo não as acharia.
const SIGLAS = new Set(['MIG', 'MAG', 'TIG', 'CNC', 'SST', 'NR', 'EPI', 'EPC', 'GLP', 'CLP', 'CAD', 'CAM', 'SUS', 'UTI', 'CIPA', 'LIBRAS', 'TV', 'TI']);
const sigla = (p) => SIGLAS.has(p) || (p.length > 1 && !NAO_SIGLA.has(p) && p === p.toUpperCase() && /\p{L}/u.test(p) && palavrasAtividades.has(p));
const minusculo = (texto) => texto.split(/(\s+|[,;()/-])/).map((p) => (sigla(p) ? p : p.toLowerCase())).join('').replace(/\s+/g, ' ').trim();

const familias = {};
for (const [fam, titulo] of Object.entries(titulosFamilia)) {
  const lista = Object.keys(areas[fam] ?? {}).sort().map((l) => minusculo(areas[fam][l]));
  // Família sem perfil no arquivo oficial: fica só o título, e a pessoa escreve a descrição.
  familias[fam] = { titulo, descricao: lista.length ? `Pela CBO, as principais atividades são: ${lista.join('; ')}.` : '' };
}

const saida = {
  fonte: 'CBO 2002, Ministério do Trabalho e Emprego (Estrutura CBO em CSV, baixada em cbo.mte.gov.br em 30/11/2026)',
  ocupacoes, familias, sinonimos,
};
const destino = join(dirname(fileURLToPath(import.meta.url)), '../../apps/web/public/cbo/cbo-2002.json');
mkdirSync(dirname(destino), { recursive: true });
writeFileSync(destino, JSON.stringify(saida));
console.log([...new Set(Object.values(familias).flatMap((f) => f.descricao.match(/\b[A-ZÀ-Ú]{2,}\b/gu) ?? []))].join(' '));
console.log(`${Object.keys(ocupacoes).length} ocupações, ${Object.values(familias).filter((f) => f.descricao).length} famílias com atividades, ${Object.keys(sinonimos).length} com sinônimos.`);
