'use client';

import { useState } from 'react';
import { criarEmpresaExemplo, Empresa, excluirEmpresa } from '@/lib/api';
import { salvarFoco } from '@/lib/empresaFoco';

// Empresa de demonstração do teste grátis: uma padaria fictícia, já com GHEs, riscos, exames e plano de ação.
// Não conta no plano, não manda e-mail nem eSocial, e os PDFs saem com a faixa "EXEMPLO FICTÍCIO, SEM VALOR".
export function BotaoEmpresaExemplo({ className, texto = 'Ver uma empresa de exemplo pronta' }: { className?: string; texto?: string }) {
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState('');
  const abrir = async () => {
    if (abrindo) return;
    setAbrindo(true); setErro('');
    try {
      const e = await criarEmpresaExemplo();
      salvarFoco(e.id);
      window.location.href = `/empresas/${e.id}`;
    } catch (e) { setErro((e as Error).message); setAbrindo(false); }
  };
  return (
    <>
      <button type="button" onClick={abrir} disabled={abrindo} className={className}>{abrindo ? 'Montando o exemplo…' : texto}</button>
      {erro && <span className="mt-2 block text-sm text-danger" role="alert">{erro}</span>}
    </>
  );
}

// Faixa no topo do cadastro da empresa de exemplo, com o excluir de um toque.
export function AvisoEmpresaExemplo({ empresa }: { empresa: Empresa }) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');
  if (!empresa.exemplo) return null;
  const excluir = async () => {
    if (excluindo) return;
    setExcluindo(true); setErro('');
    try { await excluirEmpresa(empresa.id, 'exemplo'); window.location.href = '/'; }
    catch (e) { setErro((e as Error).message); setExcluindo(false); }
  };
  return (
    <div className="rounded-card border border-danger/40 bg-danger/5 p-4 text-sm">
      <p className="font-semibold text-danger">Empresa de exemplo, com dados fictícios</p>
      <p className="mt-1 text-text/75">Serve para você conhecer o sistema. Não conta no seu plano, não manda e-mail nem eSocial, e todo PDF sai com a faixa &quot;EXEMPLO FICTÍCIO, SEM VALOR&quot;. Pode mexer à vontade.</p>
      <button type="button" onClick={excluir} disabled={excluindo} className="mt-2 font-semibold text-danger underline disabled:opacity-50">{excluindo ? 'Excluindo…' : 'Excluir empresa de exemplo'}</button>
      {erro && <p className="mt-1 text-danger" role="alert">{erro}</p>}
    </div>
  );
}
