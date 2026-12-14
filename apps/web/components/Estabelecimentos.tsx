'use client';

import { useCallback, useEffect, useState } from 'react';
import { Aviso, Botao, Campo, Cartao, Selecao } from '@/components/ui';
import { DadosEstabelecimento, Estabelecimento, estabelecimentos } from '@/lib/api';
import { formatarCnpj } from '@/lib/buscaCepCnpj';

// Locais da empresa (matriz, lojas, obras). Opcional: sem nenhum, a empresa é um local só, como sempre foi.
// Cada local tem os próprios empregados, e a CIPA é dimensionada por estabelecimento (NR-05, item 5.4.1).
// O GHE se liga ao local pelo campo "Unidade". Filial com CNPJ próprio também pode entrar como outra empresa.
export function Estabelecimentos({ empresaId, grauEmpresa, aoMudar }: { empresaId: string; grauEmpresa: number | null; aoMudar?: (lista: Estabelecimento[]) => void }) {
  const [lista, setLista] = useState<Estabelecimento[] | null>(null);
  const [editando, setEditando] = useState<string | null>(null); // id, "novo" ou null
  const [aviso, setAviso] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null);

  const carregar = useCallback(async () => {
    try { const l = await estabelecimentos.listar(empresaId); setLista(l); aoMudar?.(l); }
    catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }, [empresaId, aoMudar]);
  useEffect(() => { carregar(); }, [carregar]);

  async function salvar(form: HTMLFormElement, id: string | null) {
    const d = new FormData(form);
    const t = (k: string) => String(d.get(k) ?? '').trim();
    const dados: DadosEstabelecimento = {
      nome: t('nome'), cnpj: t('cnpj') || undefined, endereco: t('endereco') || undefined,
      numFuncionarios: Number(t('numFuncionarios') || 0), grauRisco: t('grauRisco') ? Number(t('grauRisco')) : null,
    };
    try {
      if (id) await estabelecimentos.atualizar(empresaId, id, dados); else await estabelecimentos.criar(empresaId, dados);
      setAviso({ tipo: 'ok', texto: `Estabelecimento ${dados.nome} salvo.` });
      setEditando(null);
      await carregar();
    } catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  async function excluir(x: Estabelecimento) {
    if (!confirm(`Excluir o estabelecimento ${x.nome}? Os GHEs e trabalhadores não são apagados.`)) return;
    try { await estabelecimentos.excluir(empresaId, x.id); setAviso({ tipo: 'ok', texto: `${x.nome} excluído.` }); await carregar(); }
    catch (e) { setAviso({ tipo: 'erro', texto: (e as Error).message }); }
  }

  const formulario = (x: Estabelecimento | null) => (
    <form className="grid gap-3 rounded-card border border-border p-3 md:grid-cols-3" onSubmit={(ev) => { ev.preventDefault(); salvar(ev.currentTarget, x?.id ?? null); }}>
      <Campo id={`est-nome-${x?.id ?? 'novo'}`} name="nome" rotulo="Nome do local" required minLength={2} defaultValue={x?.nome ?? ''} placeholder="Ex.: Matriz, Loja Centro, Obra Rua A" />
      <Campo id={`est-func-${x?.id ?? 'novo'}`} name="numFuncionarios" type="number" min={0} rotulo="Empregados neste local" required defaultValue={x?.numFuncionarios ?? ''} />
      <Selecao id={`est-grau-${x?.id ?? 'novo'}`} name="grauRisco" rotulo="Grau de risco" defaultValue={x?.grauRisco ?? ''}>
        <option value="">O mesmo da empresa{grauEmpresa ? ` (${grauEmpresa})` : ''}</option>
        {[1, 2, 3, 4].map((g) => <option key={g} value={g}>{g}</option>)}
      </Selecao>
      <Campo id={`est-cnpj-${x?.id ?? 'novo'}`} name="cnpj" rotulo="CNPJ (opcional)" defaultValue={x?.cnpj ? formatarCnpj(x.cnpj) : ''} placeholder="00.000.000/0000-00" />
      <Campo id={`est-end-${x?.id ?? 'novo'}`} name="endereco" rotulo="Endereço (opcional)" className="md:col-span-2" defaultValue={x?.endereco ?? ''} />
      <div className="flex gap-2 md:col-span-3 md:justify-end">
        <Botao type="button" variante="secundario" onClick={() => setEditando(null)}>Cancelar</Botao>
        <Botao type="submit">Salvar local</Botao>
      </div>
    </form>
  );

  return (
    <Cartao titulo="Estabelecimentos (locais da empresa)" id="estabelecimentos"
      acao={editando !== 'novo' ? <button type="button" onClick={() => setEditando('novo')} className="text-sm font-semibold text-primary hover:underline">+ Adicionar local</button> : undefined}>
      <p className="mb-3 text-sm text-text/65">Opcional. Use quando a mesma empresa tem mais de um endereço (matriz, lojas, obras). Cada local tem os seus empregados e a CIPA é calculada por local (NR-05, item 5.4.1). No GHE, escolha o local no campo &quot;Unidade&quot;.</p>
      {aviso && <div className="mb-3"><Aviso tipo={aviso.tipo}>{aviso.texto}</Aviso></div>}
      {editando === 'novo' && <div className="mb-3">{formulario(null)}</div>}
      {lista && lista.length === 0 && editando !== 'novo' && <p className="text-sm text-text/60">Nenhum local cadastrado: a empresa conta como um local só.</p>}
      <ul className="space-y-2">
        {(lista ?? []).map((x) => editando === x.id ? <li key={x.id}>{formulario(x)}</li> : (
          <li key={x.id} className="flex flex-wrap items-center gap-3 rounded-card border border-border p-3 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-primary">{x.nome}</p>
              <p className="text-text/65">{x.numFuncionarios} empregado(s) · grau de risco {x.grauRisco ?? grauEmpresa ?? 'não informado'}{x.cnpj ? ` · CNPJ ${formatarCnpj(x.cnpj)}` : ''}{x.endereco ? ` · ${x.endereco}` : ''}</p>
            </div>
            <button type="button" onClick={() => setEditando(x.id)} className="font-semibold text-primary hover:underline">Editar</button>
            <button type="button" onClick={() => excluir(x)} className="font-semibold text-danger hover:underline">Excluir</button>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}
