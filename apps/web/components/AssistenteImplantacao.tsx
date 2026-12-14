'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { buscarImplantacao, Implantacao, marcarNaoAplica, PassoImplantacao, SituacaoPasso } from '@/lib/api';

const ROTULO: Record<SituacaoPasso, { texto: string; classe: string }> = {
  CONCLUIDO: { texto: 'Concluído', classe: 'bg-success/10 text-success' },
  ANDAMENTO: { texto: 'Em andamento', classe: 'bg-warning/15 text-[#9a5b00]' },
  PENDENTE: { texto: 'Pendente', classe: 'bg-border/60 text-text/70' },
  NAO_SE_APLICA: { texto: 'Não se aplica', classe: 'bg-primary/5 text-text/55' },
};

// Assistente de implantação: mostra em que passo a empresa está, do cadastro ao PGR.
// Vem fechado e nunca trava nada: é só um guia. Cada passo leva para o lugar onde se resolve.
// "atualizar" muda quando o cadastro é salvo, para o guia acompanhar sem recarregar a página.
export function AssistenteImplantacao({ empresaId, atualizar }: { empresaId: string; atualizar?: unknown }) {
  const [dados, setDados] = useState<Implantacao | null>(null);
  const [erro, setErro] = useState('');
  const [mexendo, setMexendo] = useState('');

  const carregar = useCallback(() => {
    buscarImplantacao(empresaId).then((d) => { setDados(d); setErro(''); }).catch((e) => setErro((e as Error).message));
  }, [empresaId]);
  useEffect(() => { carregar(); }, [carregar, atualizar]);

  const alternar = async (p: PassoImplantacao) => {
    if (mexendo) return;
    setMexendo(p.id);
    try { setDados(await marcarNaoAplica(empresaId, p.id, p.situacao !== 'NAO_SE_APLICA')); setErro(''); }
    catch (e) { setErro((e as Error).message); }
    finally { setMexendo(''); }
  };

  if (!dados) return erro ? <p className="text-sm text-danger">{erro}</p> : null;
  const tudo = dados.resolvidos === dados.total;
  const proximo = dados.passos.find((p) => p.situacao === 'ANDAMENTO' || p.situacao === 'PENDENTE');

  return (
    <details className="rounded-card border border-border bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4">
        <span className="font-semibold text-primary">Assistente de implantação</span>
        <span className="text-sm text-text/65">{dados.resolvidos} de {dados.total} passos{tudo ? ': tudo pronto' : proximo ? ` · próximo: ${proximo.titulo}` : ''}</span>
        <span className="ml-auto h-2 w-28 overflow-hidden rounded-full bg-border/60" aria-hidden>
          <span className="block h-full bg-primary" style={{ width: `${(dados.resolvidos / dados.total) * 100}%` }} />
        </span>
        <span className="text-sm font-medium text-primary underline">Ver passos</span>
      </summary>
      <div className="border-t border-border p-4">
        <p className="mb-3 text-sm text-text/65">É só um guia: nada aqui impede de gerar documento. Toque no passo para ir onde ele se resolve. Se um passo não faz parte do seu trabalho nesta empresa, marque &quot;Não se aplica&quot;.</p>
        {erro && <p className="mb-2 text-sm text-danger" role="alert">{erro}</p>}
        <ol className="space-y-2">
          {dados.passos.map((p) => {
            const r = ROTULO[p.situacao];
            const destino = p.rota.startsWith('#') ? p.rota : `/empresas/${empresaId}${p.rota}`;
            return (
              <li key={p.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-border p-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{p.numero}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Âncora simples para "#aba": dispara o hashchange que abre a aba certa na página da empresa. */}
                    {p.rota.startsWith('#')
                      ? <a href={destino} className="font-semibold text-primary hover:underline">{p.titulo}</a>
                      : <Link href={destino} className="font-semibold text-primary hover:underline">{p.titulo}</Link>}
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${r.classe}`}>{r.texto}</span>
                  </div>
                  <p className="text-sm text-text/70">{p.explicacao}</p>
                  {p.falta && <p className="text-sm text-text/85">{p.falta}</p>}
                  {p.automatico && <p className="text-xs text-text/55">Você digitou a quantidade por função nos GHEs, então o cadastro de cada pessoa é opcional.</p>}
                  <p className="text-xs text-text/50">Base: {p.norma}</p>
                </div>
                {p.podeNaoAplicar && !p.automatico && p.situacao !== 'CONCLUIDO' && (
                  <button type="button" onClick={() => alternar(p)} disabled={mexendo === p.id} className="text-xs text-text/60 underline disabled:opacity-50">
                    {p.situacao === 'NAO_SE_APLICA' ? 'Voltar a contar' : 'Não se aplica'}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </details>
  );
}
