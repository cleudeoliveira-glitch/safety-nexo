// Biblioteca de imagens do Safety Nexo (treinamentos, DDS, SIPAT, campanhas, cartilhas e integração).
// As imagens ficam em public/biblioteca/<norma>/ e o catálogo em lib/biblioteca-imagens.json.
// Regra: o cliente só vê imagem "aprovada". Antes disso ela passa pela revisão técnica da Cleude.
// Como gerar, revisar e aprovar: docs/biblioteca-imagens.md.

import catalogo from './biblioteca-imagens.json';
import type { FotoMaterial } from './api';

export type UsoImagem = 'treinamento' | 'dds' | 'sipat' | 'campanha' | 'cartilha' | 'integracao';
// aguardando-geracao: só o pedido escrito · em-revisao: gerada, esperando a revisão técnica
// aprovada: liberada para os clientes · recusada: fica guardada só para histórico, não aparece
export type SituacaoImagem = 'aguardando-geracao' | 'em-revisao' | 'aprovada' | 'recusada';

export type ImagemBiblioteca = {
  id: string;
  arquivo: string;
  titulo: string;
  legenda: string;
  textoAlternativo: string;
  norma: string;
  temas: string[];
  usos: UsoImagem[];
  // slide: número como aparece na tela (o primeiro é 1).
  slides: { material: string; slide: number }[];
  situacao: SituacaoImagem;
  pedido: string;
  origem: { ferramenta: string; data: string } | null;
  validacao: { por: string; data: string; observacao?: string } | null;
};

export const IMAGENS = (catalogo.imagens as ImagemBiblioteca[]);

// Imagem da biblioteca para um slide (n começa em 0, como na tela de slides).
// Por padrão só a aprovada; a prévia de aprovação pede também a que está em revisão.
export function imagemDoSlide(material: string, n: number, situacoes: SituacaoImagem[] = ['aprovada']): ImagemBiblioteca | undefined {
  return IMAGENS.find((i) => situacoes.includes(i.situacao) && i.slides.some((s) => s.material === material && s.slide === n + 1));
}

// Mesmo formato da foto da consultoria, para o slide mostrar sem mudar o desenho da tela.
export function comoFoto(i: ImagemBiblioteca, n: number): FotoMaterial {
  return { id: `biblioteca:${i.id}`, slide: n, legenda: i.legenda, imagem: i.arquivo };
}

// Para DDS, SIPAT, campanhas etc.: busca por uso, norma e tema. Só devolve imagens aprovadas.
export function imagensPara(filtro: { uso?: UsoImagem; norma?: string; tema?: string } = {}): ImagemBiblioteca[] {
  const tema = filtro.tema?.toLowerCase();
  return IMAGENS.filter((i) => i.situacao === 'aprovada'
    && (!filtro.uso || i.usos.includes(filtro.uso))
    && (!filtro.norma || i.norma === filtro.norma)
    && (!tema || i.temas.some((t) => t.toLowerCase().includes(tema))));
}

// Slides com imagem esperando geração ou revisão (para a prévia do ADM).
export const imagensPendentes = () => IMAGENS.filter((i) => i.situacao === 'aguardando-geracao' || i.situacao === 'em-revisao');
