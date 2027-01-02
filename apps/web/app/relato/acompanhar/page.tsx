'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Botao } from '@/components/ui';
import { AcompanhamentoRelato, relatoPublico, TIPOS_RELATO } from '@/lib/api';

const dia = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const ETAPAS = ['NOVO', 'EM_ANALISE', 'EM_TRATAMENTO', 'ENCERRADO'] as const;
const NOME_ETAPA: Record<(typeof ETAPAS)[number], string> = { NOVO: 'Recebido', EM_ANALISE: 'Em análise', EM_TRATAMENTO: 'Em tratamento', ENCERRADO: 'Concluído' };

// Acompanhamento do relato pelo protocolo: sem login e sem identificar quem relatou.
// Mostra só a situação, as datas e as mensagens que a segurança do trabalho escreveu para quem relatou.
export default function AcompanharRelatoPage() {
  const [protocolo, setProtocolo] = useState('');
  const [r, setR] = useState<AcompanhamentoRelato | null>(null);
  const [erro, setErro] = useState('');
  const [buscando, setBuscando] = useState(false);

  async function buscar(p = protocolo) {
    if (p.trim().length < 6) return setErro('Digite o protocolo como está no comprovante.');
    setBuscando(true); setErro('');
    try { setR(await relatoPublico.acompanhar(p)); } catch (e) { setR(null); setErro((e as Error).message); } finally { setBuscando(false); }
  }
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('p');
    if (p) { setProtocolo(p); buscar(p); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const etapa = r ? (r.situacao === 'AGUARDANDO' ? 2 : r.situacao === 'ARQUIVADO' ? 3 : ETAPAS.indexOf(r.situacao as (typeof ETAPAS)[number])) : -1;

  return (
    <main className="mx-auto max-w-lg p-4 sm:p-6">
      <Image src="/logo.png" alt="Safety Nexo" width={120} height={48} className="mb-5 h-10 w-auto" />
      <section className="rounded-card border border-border bg-white p-5 shadow-sm">
        <h1 className="text-xl font-semibold text-primary">Acompanhar relato</h1>
        <p className="mt-1 text-sm text-text/70">Digite o protocolo que apareceu quando você enviou o relato. Ninguém fica sabendo quem está consultando.</p>
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); buscar(); }}>
          <label htmlFor="ac-prot" className="sr-only">Protocolo</label>
          <input id="ac-prot" value={protocolo} onChange={(e) => setProtocolo(e.target.value)} placeholder="RL-XXXX-XXXX-XXXX" autoCapitalize="characters" autoComplete="off"
            className="min-h-[44px] w-full rounded-card border border-border bg-background px-3 font-mono uppercase" />
          <Botao type="submit" disabled={buscando}>{buscando ? '…' : 'Ver'}</Botao>
        </form>
        {erro && <p className="mt-3 text-sm text-danger">{erro}</p>}

        {r && (
          <div className="mt-5 space-y-4">
            <div className="rounded-card bg-background px-4 py-3 text-sm">
              <p><strong>{TIPOS_RELATO[r.tipo]}</strong> · {r.empresa}</p>
              <p className="text-text/60">Recebido em {dataHora(r.recebidoEm)} · última atualização em {dataHora(r.atualizadoEm)}</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Situação: <span className="text-primary">{r.nomeSituacao}</span></p>
              <ol className="mt-3 grid grid-cols-4 gap-1 text-center text-[11px]">
                {ETAPAS.map((e, i) => (
                  <li key={e}>
                    <span className={`mx-auto block h-2 rounded-full ${i <= etapa ? 'bg-primary' : 'bg-border'}`} />
                    <span className={`mt-1 block ${i <= etapa ? 'font-semibold text-primary' : 'text-text/50'}`}>{NOME_ETAPA[e]}</span>
                  </li>
                ))}
              </ol>
              {r.situacao === 'AGUARDANDO' && <p className="mt-3 rounded-card bg-warning/10 px-3 py-2 text-sm">A segurança do trabalho precisa de mais informações. Veja a mensagem abaixo. Se puder, faça um novo relato com o que faltou e cite este protocolo.</p>}
              {r.situacao === 'ARQUIVADO' && <p className="mt-3 text-sm text-text/70">O relato foi arquivado. Veja abaixo se há uma explicação.</p>}
              {r.prazo && r.situacao !== 'ENCERRADO' && r.situacao !== 'ARQUIVADO' && <p className="mt-3 text-sm text-text/70">Previsão de retorno: {dia(r.prazo)}.</p>}
            </div>
            <div>
              <p className="text-sm font-semibold">Respostas da segurança do trabalho</p>
              {r.mensagens.length ? (
                <ul className="mt-2 space-y-2">
                  {r.mensagens.map((m, i) => (
                    <li key={i} className="rounded-card border border-border px-3 py-2 text-sm">
                      <p className="whitespace-pre-wrap">{m.texto}</p>
                      <p className="mt-1 text-xs text-text/50">{dataHora(m.em)}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-1 text-sm text-text/60">Ainda não há resposta. Volte a consultar depois.</p>}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
