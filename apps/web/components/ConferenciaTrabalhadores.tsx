'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buscarConferenciaTrabalhadores, type ConferenciaTrabalhadores as Conferencia } from '@/lib/api';

const ORIGEM: Record<Conferencia['origem'], string> = {
  CADASTRO: 'pelo cadastro de colaboradores',
  DIGITADO: 'pelas quantidades digitadas nas funções dos GHEs',
  MISTO: 'cadastro de colaboradores + quantidades digitadas nos GHEs sem cadastro',
  DECLARADO: 'pelo número informado acima (ainda não há colaboradores nem quantidades nos GHEs)',
};

// Mostra de onde vem o número de trabalhadores dos documentos e onde ele não bate com o declarado.
// Não obriga nada: quem só recebe o documento pode continuar digitando as quantidades no GHE.
// "atualizar" muda quando os dados da empresa são salvos, para o quadro refazer a conta.
export function ConferenciaTrabalhadores({ empresaId, atualizar }: { empresaId: string; atualizar: unknown }) {
  const [c, setC] = useState<Conferencia | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let vivo = true;
    buscarConferenciaTrabalhadores(empresaId).then((r) => { if (vivo) { setC(r); setErro(false); } }).catch(() => vivo && setErro(true));
    return () => { vivo = false; };
  }, [empresaId, atualizar]);

  if (erro) return <p className="mt-6 text-xs text-text/60">Não deu para carregar a conferência de trabalhadores agora. Tente de novo mais tarde.</p>;
  if (!c) return null;

  const linhas: [string, string | number][] = [
    ['Informado no cadastro da empresa (campo Funcionários)', c.declarados || 'não informado'],
    ['Colaboradores cadastrados e ativos', c.cadastrados],
    ...(c.cadastradosSemGhe ? [['…dos quais sem GHE', c.cadastradosSemGhe] as [string, number]] : []),
    ['Digitados nas funções dos GHEs sem cadastro', c.ghesDigitados ? `${c.digitados} (em ${c.ghesDigitados} GHE${c.ghesDigitados > 1 ? 's' : ''})` : 0],
  ];

  return (
    <details className="mt-6 rounded-card border border-border p-4" open={c.divergente || c.cadastradosSemGhe > 0 || c.funcoesSemQuantidade > 0}>
      <summary className="cursor-pointer text-sm font-semibold">
        Conferência de trabalhadores: os documentos saem com <strong>{c.total}</strong>
        {c.divergente && <span className="ml-2 rounded bg-warning px-2 py-0.5 text-xs font-semibold text-white">diferente do informado ({c.declarados})</span>}
      </summary>
      <table className="mt-3 w-full text-sm">
        <tbody>
          {linhas.map(([rotulo, valor]) => (
            <tr key={rotulo} className="border-b border-border/60"><td className="py-1 pr-3 text-text/80">{rotulo}</td><td className="py-1 text-right font-semibold">{valor}</td></tr>
          ))}
          <tr><td className="py-1 pr-3 font-semibold">Número usado no PGR, PCMSO, LTCAT, laudos e programas</td><td className="py-1 text-right font-bold">{c.total}</td></tr>
        </tbody>
      </table>
      <p className="mt-2 text-xs text-text/60">Origem: {ORIGEM[c.origem]}. A CIPA (NR-05) e o SESMT (NR-04) continuam usando o número informado no campo Funcionários, porque contam os empregados do estabelecimento.</p>

      {c.ghes.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs">
          {c.ghes.map((g) => (
            <li key={g.id}>
              <strong>{g.nome}</strong>: {g.trabalhadores} trabalhador(es), {g.origem === 'CADASTRO' ? 'pelo cadastro' : 'digitado nas funções'}
              {g.semFuncao && <span className="text-warning"> · sem funções</span>}
            </li>
          ))}
        </ul>
      )}

      {(c.divergente || c.cadastradosSemGhe > 0 || c.funcoesSemQuantidade > 0) && (
        <div className="mt-3 rounded border border-warning p-3 text-xs">
          <p className="font-semibold">O que acertar</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {c.divergente && <li>O número informado ({c.declarados}) não bate com o dos documentos ({c.total}). Se o informado estiver certo, faltam pessoas no cadastro ou nas quantidades dos GHEs. Se estiver desatualizado, troque o campo Funcionários acima e salve.</li>}
            {c.cadastradosSemGhe > 0 && <li>{c.cadastradosSemGhe} colaborador(es) sem GHE: contam no total, mas não aparecem em nenhum grupo nem no inventário de riscos.</li>}
            {c.funcoesSemQuantidade > 0 && <li>{c.funcoesSemQuantidade} função(ões) de GHE sem a quantidade de trabalhadores.</li>}
          </ul>
          <div className="mt-2 flex flex-wrap gap-3 font-semibold">
            {c.divergente && <a href="#numFuncionarios" className="text-primary hover:underline" onClick={() => setTimeout(() => document.getElementById('numFuncionarios')?.focus(), 50)}>Corrigir o número informado</a>}
            <a href="#ghes" className="text-primary hover:underline">Quantidades nos GHEs</a>
            <Link href={`/empresas/${empresaId}/colaboradores`} className="text-primary hover:underline">Colaboradores</Link>
          </div>
        </div>
      )}
    </details>
  );
}
