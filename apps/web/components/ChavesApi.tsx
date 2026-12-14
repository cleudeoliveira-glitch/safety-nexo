'use client';

import { useEffect, useState } from 'react';
import { Aviso, Botao, Campo } from '@/components/ui';
import { API_URL, ChaveApi, chavesApi } from '@/lib/api';

// Cartão da API aberta na tela Integrações: cria, lista e exclui as chaves que a folha, o ERP ou o RH usam.
export function ChavesApi() {
  const [lista, setLista] = useState<ChaveApi[] | null>(null);
  const [semAcesso, setSemAcesso] = useState('');
  const [erro, setErro] = useState('');
  const [nome, setNome] = useState('');
  const [nova, setNova] = useState<{ nome: string; chave: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  const carregar = () => chavesApi.listar().then(setLista).catch((e: Error) => setSemAcesso(e.message));
  useEffect(() => { carregar(); }, []);

  const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : 'nunca');
  const exemplo = `curl -X POST "${API_URL}/api/v1/empresas/ID_DA_EMPRESA/colaboradores?simular=1" \\
  -H "Authorization: Bearer SUA_CHAVE" -H "Content-Type: application/json" \\
  -d '{"colaboradores":[{"nome":"Maria da Silva","cpf":"000.000.000-00","cargo":"Auxiliar de produção","cbo":"784205","matricula":"123","admissao":"2025-03-10","ghe":"Produção"}]}'`;

  return (
    <section id="api" className="rounded-2xl border border-border bg-white p-5 shadow-sm md:col-span-2">
      <h2 className="font-semibold">API para folha, ERP e RH</h2>
      <p className="mt-1 text-sm text-text/70">
        O sistema da folha manda os funcionários direto para o Safety Nexo e consulta a situação do ASO, sem planilha.
        Quem liga é o técnico do sistema de vocês: entregue a ele a chave e este resumo.
      </p>
      {semAcesso ? <p className="mt-3 text-sm text-text/60">{semAcesso}</p> : (
        <>
          {erro && <div className="mt-3"><Aviso tipo="erro">{erro}</Aviso></div>}
          {nova && (
            <div className="mt-3 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm">
              <p className="font-semibold">Chave “{nova.nome}” criada. Copie agora: ela não aparece de novo.</p>
              <code className="mt-2 block break-all rounded bg-white p-2 text-xs">{nova.chave}</code>
              <div className="mt-2 flex gap-2">
                <Botao type="button" variante="secundario" onClick={() => navigator.clipboard?.writeText(nova.chave).then(() => setCopiado(true))}>{copiado ? 'Copiada' : 'Copiar chave'}</Botao>
                <Botao type="button" variante="secundario" onClick={() => { setNova(null); setCopiado(false); }}>Já guardei</Botao>
              </div>
            </div>
          )}
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={async (e) => {
            e.preventDefault(); setErro('');
            try { const c = await chavesApi.criar(nome); setNova({ nome: c.nome, chave: c.chave }); setCopiado(false); setNome(''); await carregar(); }
            catch (x) { setErro((x as Error).message); }
          }}>
            <div className="min-w-[220px] flex-1"><Campo id="nome-chave" rotulo="Nome da chave" placeholder="Ex.: Folha TOTVS" value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} maxLength={60} /></div>
            <Botao>Criar chave</Botao>
          </form>
          {lista && lista.length > 0 && (
            <ul className="mt-3 divide-y divide-border rounded-card border border-border text-sm">
              {lista.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                  <span><strong>{c.nome}</strong> <span className="text-text/60">{c.prefixo} · criada em {data(c.createdAt)} · último uso: {data(c.ultimoUso)}</span></span>
                  <button type="button" className="text-sm font-semibold text-danger hover:underline" onClick={async () => {
                    if (!window.confirm(`Excluir a chave "${c.nome}"? O sistema que usa essa chave para de conectar na hora. Os funcionários já enviados continuam cadastrados.`)) return;
                    try { await chavesApi.excluir(c.id); await carregar(); } catch (x) { setErro((x as Error).message); }
                  }}>Excluir</button>
                </li>
              ))}
            </ul>
          )}
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-primary">Como o técnico usa</summary>
            <div className="mt-2 space-y-2 text-text/80">
              <p>Endereço: <code>{API_URL}/api/v1</code>. Em todo pedido vai o cabeçalho <code>Authorization: Bearer</code> com a chave.</p>
              <ul className="list-disc space-y-1 pl-5">
                <li><code>GET /empresas</code>: lista as empresas e o id de cada uma.</li>
                <li><code>GET /empresas/ID/colaboradores</code>: funcionários ativos (<code>?desligados=1</code> traz todos).</li>
                <li><code>POST /empresas/ID/colaboradores</code>: manda até 2.000 funcionários. Campos: nome, cpf, cargo, cbo, matricula, admissao, ghe. Quem já existe (mesmo CPF ou matrícula) é atualizado; ninguém é apagado. Com <code>?simular=1</code> só mostra o que aconteceria.</li>
                <li><code>GET /empresas/ID/asos</code>: último ASO de cada funcionário e se está em dia.</li>
              </ul>
              <p>Exemplo:</p>
              <pre className="overflow-x-auto rounded bg-text/5 p-2 text-xs">{exemplo}</pre>
              <p className="text-xs text-text/60">Até 120 pedidos por minuto por chave. A empresa de exemplo não recebe dados pela API.</p>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
