'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Rotulo, Selecao } from '@/components/ui';
import { AGENTES, agenteDoCatalogo, fontesDoAgente, type TipoRisco } from '@/lib/agentesRisco';

const TIPOS: [TipoRisco, string][] = [
  ['FISICO', 'Físico'],
  ['QUIMICO', 'Químico'],
  ['BIOLOGICO', 'Biológico'],
  ['ERGONOMICO', 'Ergonômico'],
  ['ACIDENTE', 'Acidente'],
];

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Opcao = { valor: string; detalhe?: string; busca?: string };

// Campo com lista suspensa: a setinha fica dentro do próprio campo, como no "Tipo".
// Toca na seta (ou no campo) e a lista abre por cima da tela, sem empurrar nada para baixo.
// Escrever no campo procura na lista; se o que precisa não estiver lá, o que foi escrito fica valendo.
// Com "varios", cada toque marca ou desmarca a opção, e o campo junta tudo com ponto e vírgula.
function CampoLista({ id, name, rotulo, valor, mudar, opcoes, varios, placeholder, vazio }: {
  id: string; name: string; rotulo: string; valor: string; mudar: (v: string) => void; opcoes: Opcao[];
  varios?: boolean; placeholder?: string; vazio: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [filtrar, setFiltrar] = useState(false); // só filtra depois que a pessoa escreve
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  const marcados = varios ? valor.split(/\s*;\s*/).filter(Boolean) : [valor];
  const visiveis = useMemo(() => {
    if (!filtrar || varios) return opcoes;
    const termos = semAcento(valor).split(/\s+/).filter(Boolean);
    return opcoes.filter((o) => termos.every((t) => semAcento(`${o.valor} ${o.busca ?? ''}`).includes(t)));
  }, [opcoes, valor, filtrar, varios]);

  const escolher = (o: string) => {
    if (varios) {
      mudar((marcados.includes(o) ? marcados.filter((x) => x !== o) : [...marcados, o]).join('; '));
      return;
    }
    mudar(o);
    setFiltrar(false);
    setAberto(false);
  };

  return (
    <div ref={caixa} className="relative">
      <Rotulo htmlFor={id} rotulo={rotulo} />
      <div className="relative">
        <input ref={campo} id={id} name={name} required value={valor} autoComplete="off" placeholder={placeholder}
          role="combobox" aria-expanded={aberto} aria-controls={`${id}-lista`}
          className="campo-sn w-full pr-11"
          onFocus={() => setAberto(true)} onClick={() => setAberto(true)}
          onChange={(e) => { mudar(e.target.value); setFiltrar(true); setAberto(true); }}
          onKeyDown={(e) => { if (e.key === 'Escape' || e.key === 'Tab') setAberto(false); }} />
        <button type="button" tabIndex={-1} aria-label={aberto ? 'Fechar a lista' : 'Abrir a lista'}
          onClick={() => { setFiltrar(false); setAberto((a) => !a); campo.current?.focus(); }}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-primary/80 hover:text-primary">
          <svg viewBox="0 0 20 20" fill="currentColor" className={`h-5 w-5 transition-transform ${aberto ? 'rotate-180' : ''}`} aria-hidden="true">
            <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.06l3.71-3.83a.75.75 0 1 1 1.08 1.04l-4.25 4.39a.75.75 0 0 1-1.08 0L5.21 8.27a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
          </svg>
        </button>
      </div>
      {aberto && (
        <ul id={`${id}-lista`} role="listbox" aria-multiselectable={varios || undefined}
          className="absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-y-auto rounded-card border border-border bg-white py-1 shadow-lg">
          {visiveis.length ? visiveis.map((o) => {
            const ativo = marcados.includes(o.valor);
            return (
              <li key={o.valor} role="option" aria-selected={ativo}>
                <button type="button" onClick={() => escolher(o.valor)}
                  className={`flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm hover:bg-primary/10 ${ativo ? 'bg-primary/5 font-semibold' : ''}`}>
                  <span className="w-4 shrink-0 text-primary">{ativo ? '✓' : ''}</span>
                  <span className="min-w-0">
                    {o.valor}
                    {o.detalhe && <span className="block text-xs font-normal text-text/55">{o.detalhe}</span>}
                  </span>
                </button>
              </li>
            );
          }) : <li className="px-3 py-2.5 text-sm text-text/70">{vazio}</li>}
          {varios && (
            <li className="border-t border-border px-3 pt-2">
              <button type="button" onClick={() => setAberto(false)} className="min-h-[40px] w-full rounded-card bg-primary text-sm font-semibold text-white">Pronto</button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

// Tipo, agente e fonte geradora do risco, cada um com a sua lista suspensa.
// Manda "tipo", "agente" e "fonte" no formulário, como antes.
export function EscolherAgenteFonte({ idBase }: { idBase: string }) {
  const [tipo, setTipo] = useState<TipoRisco>('FISICO');
  const [agente, setAgente] = useState('');
  const [fonte, setFonte] = useState('');
  const raiz = useRef<HTMLDivElement>(null);

  // Depois de "Adicionar risco" o formulário é limpo: limpa aqui também.
  useEffect(() => {
    const form = raiz.current?.closest('form');
    if (!form) return;
    const limpar = () => { setTipo('FISICO'); setAgente(''); setFonte(''); };
    form.addEventListener('reset', limpar);
    return () => form.removeEventListener('reset', limpar);
  }, []);

  const opcoesAgente = useMemo<Opcao[]>(() => AGENTES[tipo].map((a) => ({ valor: a.nome, detalhe: a.norma, busca: `${a.outrosNomes ?? ''} ${a.fontes.join(' ')}` })), [tipo]);
  const { fontes } = useMemo(() => fontesDoAgente(tipo, agente), [tipo, agente]);

  return (
    <div ref={raiz} className="grid gap-3 md:col-span-4 md:grid-cols-3">
      <Selecao id={`tipo-${idBase}`} name="tipo" rotulo="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoRisco)}>
        {TIPOS.map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
      </Selecao>
      <CampoLista id={`agente-${idBase}`} name="agente" rotulo="Agente ou perigo" valor={agente} opcoes={opcoesAgente}
        mudar={(v) => { if (agenteDoCatalogo(tipo, v) && v !== agente) setFonte(''); setAgente(v); }}
        placeholder="Toque na seta ou escreva" vazio="Não está na lista. O que você escreveu fica valendo." />
      <CampoLista id={`fonte-${idBase}`} name="fonte" rotulo="Fonte geradora"
        valor={fonte} mudar={setFonte} varios opcoes={fontes.map((f) => ({ valor: f }))}
        placeholder="Marque uma ou mais, ou escreva" vazio="Sem sugestões. Escreva a fonte no campo." />
    </div>
  );
}
