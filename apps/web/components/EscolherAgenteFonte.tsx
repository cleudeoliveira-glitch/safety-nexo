'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Campo, Selecao } from '@/components/ui';
import { agenteDoCatalogo, buscarAgentes, fontesDoAgente, type TipoRisco } from '@/lib/agentesRisco';

const TIPOS: [TipoRisco, string][] = [
  ['FISICO', 'Físico'],
  ['QUIMICO', 'Químico'],
  ['BIOLOGICO', 'Biológico'],
  ['ERGONOMICO', 'Ergonômico'],
  ['ACIDENTE', 'Acidente'],
];

const NOME_TIPO: Record<TipoRisco, string> = { FISICO: 'físicos', QUIMICO: 'químicos', BIOLOGICO: 'biológicos', ERGONOMICO: 'ergonômicos', ACIDENTE: 'de acidente' };

// Tipo, agente e fonte geradora do risco, com listas para escolher com um toque.
// Os campos continuam livres: se o que a pessoa precisa não está na lista, ela escreve.
// Manda "tipo", "agente" e "fonte" no formulário, como antes.
export function EscolherAgenteFonte({ idBase }: { idBase: string }) {
  const [tipo, setTipo] = useState<TipoRisco>('FISICO');
  const [agente, setAgente] = useState('');
  const [fonte, setFonte] = useState('');
  const [aberto, setAberto] = useState<'agente' | 'fonte' | null>(null);
  const [busca, setBusca] = useState('');
  const raiz = useRef<HTMLDivElement>(null);

  // Depois de "Adicionar risco" o formulário é limpo: limpa aqui também.
  useEffect(() => {
    const form = raiz.current?.closest('form');
    if (!form) return;
    const limpar = () => { setTipo('FISICO'); setAgente(''); setFonte(''); setAberto(null); setBusca(''); };
    form.addEventListener('reset', limpar);
    return () => form.removeEventListener('reset', limpar);
  }, []);

  const agentes = useMemo(() => buscarAgentes(tipo, aberto === 'agente' ? busca : ''), [tipo, busca, aberto]);
  const { fontes, doAgente } = useMemo(() => fontesDoAgente(tipo, agente), [tipo, agente]);
  const fontesVisiveis = useMemo(() => {
    const t = busca.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    return t ? fontes.filter((f) => f.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(t)) : fontes;
  }, [fontes, busca]);
  const escolhido = agenteDoCatalogo(tipo, agente);
  const fontesMarcadas = fonte.split(/\s*;\s*/).filter(Boolean);

  const abrir = (qual: 'agente' | 'fonte') => { setBusca(''); setAberto((a) => (a === qual ? null : qual)); };
  const marcarFonte = (f: string) => {
    const lista = fontesMarcadas.includes(f) ? fontesMarcadas.filter((x) => x !== f) : [...fontesMarcadas, f];
    setFonte(lista.join('; '));
  };
  const botaoLista = 'mt-1.5 inline-flex min-h-[40px] items-center rounded-full border border-primary/50 bg-white px-3 text-sm font-semibold text-primary hover:bg-primary/10';
  const chip = (ativo: boolean) => `min-h-[40px] rounded-full border px-3 py-1.5 text-left text-sm ${ativo ? 'border-primary bg-primary text-white' : 'border-border bg-white hover:border-primary'}`;

  return (
    <div ref={raiz} className="grid gap-3 md:col-span-4 md:grid-cols-3">
      <Selecao id={`tipo-${idBase}`} name="tipo" rotulo="Tipo" value={tipo}
        onChange={(e) => { setTipo(e.target.value as TipoRisco); setAberto(null); setBusca(''); }}>
        {TIPOS.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
      </Selecao>
      <div>
        <Campo id={`agente-${idBase}`} name="agente" rotulo="Agente ou perigo" required value={agente} onChange={(e) => setAgente(e.target.value)}
          placeholder={tipo === 'FISICO' ? 'Ex.: Ruído' : 'Escolha na lista ou escreva'} />
        <button type="button" className={botaoLista} aria-expanded={aberto === 'agente'} onClick={() => abrir('agente')}>
          {aberto === 'agente' ? 'Fechar a lista' : `Escolher na lista de agentes ${NOME_TIPO[tipo]}`}
        </button>
      </div>
      <div>
        <Campo id={`fonte-${idBase}`} name="fonte" rotulo="Fonte geradora" required value={fonte} onChange={(e) => setFonte(e.target.value)} placeholder="Ex.: Compressor de ar" />
        <button type="button" className={botaoLista} aria-expanded={aberto === 'fonte'} onClick={() => abrir('fonte')}>
          {aberto === 'fonte' ? 'Fechar a lista' : 'Escolher fontes geradoras'}
        </button>
      </div>

      {aberto && (
        <div className="rounded-card border border-primary/30 bg-primary/5 p-3 md:col-span-3">
          <input type="search" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)}
            aria-label={aberto === 'agente' ? 'Procurar agente' : 'Procurar fonte geradora'}
            placeholder={aberto === 'agente' ? 'Procurar (ex.: vibração, sol, solda)' : 'Procurar fonte (ex.: compressor)'}
            className="mb-2 w-full rounded-card border border-border bg-white px-3 py-2 text-sm" />

          {aberto === 'agente' && (<>
            {agentes.length ? (
              <div className="flex flex-wrap gap-1.5">
                {agentes.map((a) => (
                  <button key={a.nome} type="button" className={chip(escolhido?.nome === a.nome)} title={a.norma}
                    onClick={() => { setAgente(a.nome); setFonte(''); setBusca(''); setAberto('fonte'); }}>
                    {a.nome} <span className={`text-xs ${escolhido?.nome === a.nome ? 'text-white/80' : 'text-text/50'}`}>· {a.norma}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text/70">Não achei esse na lista. Pode escrever no campo &quot;Agente ou perigo&quot; do seu jeito, que ele vai assim para o PGR.</p>
            )}
            <p className="mt-2 text-xs text-text/60">Escolheu, a lista de fontes geradoras daquele agente abre sozinha. Não está aqui? Escreva no campo.</p>
          </>)}

          {aberto === 'fonte' && (<>
            <p className="mb-2 text-xs text-text/70">
              {doAgente ? `Fontes comuns de ${agente}. Pode marcar mais de uma.` : agente.trim()
                ? 'Esse agente não está na lista, então mostro as fontes de todos os agentes deste tipo. Pode marcar mais de uma.'
                : 'Escolha o agente primeiro para ver só as fontes dele. Pode marcar mais de uma.'}
            </p>
            {fontesVisiveis.length ? (
              <div className="flex flex-wrap gap-1.5">
                {fontesVisiveis.map((f) => (
                  <button key={f} type="button" aria-pressed={fontesMarcadas.includes(f)} className={chip(fontesMarcadas.includes(f))} onClick={() => marcarFonte(f)}>
                    {fontesMarcadas.includes(f) ? '✓ ' : ''}{f}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text/70">Nenhuma fonte com esse nome. Escreva no campo &quot;Fonte geradora&quot;.</p>
            )}
            <p className="mt-2 text-xs text-text/60">Tocar de novo tira a fonte. Também dá para apagar ou completar direto no campo.</p>
          </>)}
        </div>
      )}
    </div>
  );
}
