'use client';

import { useState } from 'react';
import { bibliotecaImagens } from '@/lib/api';
import { ehImagem, lerNomeArquivo, otimizarImagem, type Vinculo } from '@/lib/bibliotecaImagens';
import { MATERIAIS } from '@/lib/materiais';

type Item = { nome: string; arquivo: Blob; url: string; vinculo: Vinculo | null; estado: 'esperando' | 'enviando' | 'ok' | 'erro'; erro?: string };

// Importa de uma vez as imagens geradas no ChatGPT: um ZIP (ou várias imagens soltas).
// Cada imagem é ligada ao slide pelo nome (ex.: nr01-s03.png) e entra "em revisão": nada muda para os clientes até aprovar.
export function ImportarImagensZip({ importou }: { importou: () => void }) {
  const [itens, setItens] = useState<Item[]>([]);
  const [lendo, setLendo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function escolher(lista: FileList | null) {
    if (!lista?.length) return;
    setErro(''); setLendo(true);
    try {
      const novos: Item[] = [];
      for (const f of Array.from(lista)) {
        if (/\.zip$/i.test(f.name)) {
          const { default: JSZip } = await import('jszip');
          const zip = await JSZip.loadAsync(f);
          for (const entrada of Object.values(zip.files)) {
            if (entrada.dir || !ehImagem(entrada.name)) continue;
            const blob = await entrada.async('blob');
            novos.push({ nome: entrada.name, arquivo: blob, url: URL.createObjectURL(blob), vinculo: lerNomeArquivo(entrada.name), estado: 'esperando' });
          }
        } else if (ehImagem(f.name)) {
          novos.push({ nome: f.name, arquivo: f, url: URL.createObjectURL(f), vinculo: lerNomeArquivo(f.name), estado: 'esperando' });
        }
      }
      if (!novos.length) setErro('Não achei imagens (PNG, JPG ou WEBP) no que foi escolhido.');
      setItens(novos.sort((a, b) => a.nome.localeCompare(b.nome)));
    } catch {
      setErro('Não deu para abrir o ZIP. Confira se o arquivo não está corrompido.');
    } finally {
      setLendo(false);
    }
  }

  function ligar(i: number, vinculo: Vinculo | null) {
    setItens((xs) => xs.map((x, j) => (j === i ? { ...x, vinculo } : x)));
  }

  async function enviar() {
    setEnviando(true);
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i];
      if (!it.vinculo || it.estado === 'ok') continue;
      setItens((xs) => xs.map((x, j) => (j === i ? { ...x, estado: 'enviando' } : x)));
      try {
        const leve = await otimizarImagem(it.arquivo);
        await bibliotecaImagens.importar(it.vinculo.material, it.vinculo.slide, leve, it.nome);
        setItens((xs) => xs.map((x, j) => (j === i ? { ...x, estado: 'ok' } : x)));
      } catch (e) {
        setItens((xs) => xs.map((x, j) => (j === i ? { ...x, estado: 'erro', erro: (e as Error).message } : x)));
      }
    }
    setEnviando(false);
    importou();
  }

  const ligados = itens.filter((x) => x.vinculo && x.estado !== 'ok').length;
  const semVinculo = itens.filter((x) => !x.vinculo).length;
  const caixa = 'rounded-card border border-border bg-white px-2 py-1.5 text-sm min-h-[40px]';

  return (
    <div className="space-y-3 rounded-card border border-border bg-white p-4">
      <div>
        <p className="font-semibold text-primary">Importar imagens do ChatGPT</p>
        <p className="text-sm text-text/70">Escolha o ZIP (ou as imagens soltas). O nome de cada arquivo diz o treinamento e o slide, igual ao arquivo de pedidos: <code>nr01-s03.png</code>. As imagens entram em revisão e só aparecem para os clientes depois de aprovadas.</p>
      </div>
      <input type="file" accept=".zip,image/png,image/jpeg,image/webp" multiple disabled={lendo || enviando}
        onChange={(e) => { escolher(e.target.files); e.target.value = ''; }} className="block w-full text-sm" />
      {lendo && <p className="text-sm text-text/70">Lendo o arquivo...</p>}
      {erro && <p className="text-sm font-semibold text-danger">{erro}</p>}
      {itens.length > 0 && (
        <>
          <p className="text-sm text-text/70">{itens.length} imagens. {semVinculo ? `${semVinculo} sem slide: escolha abaixo ou deixe de fora.` : 'Todas ligadas a um slide.'}</p>
          <ul className="max-h-[360px] divide-y divide-border overflow-y-auto rounded-card border border-border text-sm">
            {itens.map((it, i) => {
              const m = it.vinculo ? MATERIAIS.find((x) => x.codigo === it.vinculo!.material) : undefined;
              return (
                <li key={`${it.nome}-${i}`} className="flex flex-wrap items-center gap-2 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt="" className="h-12 w-[72px] shrink-0 rounded object-cover" />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">{it.nome}</span>
                  <select aria-label="Treinamento" value={it.vinculo?.material ?? ''} disabled={it.estado === 'ok' || enviando} className={caixa}
                    onChange={(e) => ligar(i, e.target.value ? { material: e.target.value, slide: 1 } : null)}>
                    <option value="">Sem slide (fica de fora)</option>
                    {MATERIAIS.map((x) => <option key={x.codigo} value={x.codigo}>{x.norma} · {x.nome}</option>)}
                  </select>
                  {it.vinculo && m && (
                    <select aria-label="Slide" value={it.vinculo.slide} disabled={it.estado === 'ok' || enviando} className={caixa}
                      onChange={(e) => ligar(i, { material: it.vinculo!.material, slide: Number(e.target.value) })}>
                      {m.slides.map((s, n) => <option key={n} value={n + 1}>Slide {n + 1}: {s.titulo}</option>)}
                    </select>
                  )}
                  <span className={`text-xs font-semibold ${it.estado === 'ok' ? 'text-success' : it.estado === 'erro' ? 'text-danger' : 'text-text/60'}`}>
                    {it.estado === 'ok' ? 'Importada' : it.estado === 'enviando' ? 'Enviando...' : it.estado === 'erro' ? `Erro: ${it.erro}` : ''}
                  </span>
                  {it.estado !== 'ok' && !enviando && (
                    <button type="button" onClick={() => setItens((xs) => xs.filter((_, j) => j !== i))} className="text-xs font-semibold text-danger underline">Tirar</button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={enviar} disabled={!ligados || enviando} className="rounded-card bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
              {enviando ? 'Importando...' : `Importar ${ligados} para revisão`}
            </button>
            <button type="button" onClick={() => setItens([])} disabled={enviando} className="rounded-card border border-border px-4 py-2 text-sm font-semibold">Limpar lista</button>
          </div>
        </>
      )}
    </div>
  );
}
