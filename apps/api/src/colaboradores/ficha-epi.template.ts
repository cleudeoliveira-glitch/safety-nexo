import { documentoHtml, escape, Moldura } from '../documentos/layout';

export type EntregaPdf = {
  epi: string; ca: string; validadeCa: Date | null; fabricante?: string | null; lote?: string | null; quantidade: number; motivo: string; dataEntrega: Date;
  devolvidoEm?: Date | null; motivoDevolucao?: string | null; confirmacao?: string | null;
};

const DEVOLUCAO: Record<string, string> = { TROCA: 'troca', DANIFICADO: 'danificado', EXTRAVIO: 'extravio (perdido)', DESCARTE: 'descartado', SAIDA_EMPRESA: 'saída da empresa', OUTRO: 'outro motivo' };

const MOTIVOS: Record<string, string> = {
  ENTREGA_INICIAL: 'Entrega inicial',
  DESGASTE: 'Troca por desgaste',
  PERDA: 'Troca por perda',
  DANO: 'Troca por dano',
};

const data = (d: Date | null) => (d ? d.toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—');

export function renderFichaEpiHtml(
  moldura: Moldura,
  colaborador: { nome: string; cpf: string | null; cargo: string },
  entregas: EntregaPdf[],
): string {
  const corpo = `
    <h2>Trabalhador</h2>
    <div class="info">
      <div><strong>Nome:</strong> ${escape(colaborador.nome)}</div>
      <div><strong>CPF:</strong> ${escape(colaborador.cpf)}</div>
      <div><strong>Função:</strong> ${escape(colaborador.cargo)}</div>
    </div>

    <h2>Entregas de EPI</h2>
    <table>
      <thead><tr><th>Data</th><th>EPI</th><th>CA</th><th>Validade do CA</th><th>Qtd.</th><th>Motivo</th><th>Devolução</th><th>Assinatura</th></tr></thead>
      <tbody>
        ${entregas
          .map(
            (e) => `<tr>
              <td>${data(e.dataEntrega)}</td>
              <td>${escape(e.epi)}${e.fabricante || e.lote ? `<br><small>${[e.fabricante && escape(e.fabricante), e.lote && `lote ${escape(e.lote)}`].filter(Boolean).join(' · ')}</small>` : ''}</td>
              <td>${escape(e.ca)}</td>
              <td>${data(e.validadeCa)}</td>
              <td>${e.quantidade}</td>
              <td>${escape(MOTIVOS[e.motivo] ?? e.motivo)}</td>
              <td>${e.devolvidoEm ? `${data(e.devolvidoEm)}<br><small>${escape(DEVOLUCAO[e.motivoDevolucao ?? ''] ?? e.motivoDevolucao)}</small>` : ''}</td>
              <td class="assinar">${e.confirmacao ? `<small>Reconhecimento facial<br>código ${escape(e.confirmacao)}</small>` : ''}</td>
            </tr>`,
          )
          .join('')}
      </tbody>
    </table>

    <p class="declaracao">Recebi de graça os EPIs acima e fui orientado(a) sobre como usar, guardar e cuidar de cada um.
    Vou usar cada um só para o que ele serve e aviso quando algum estragar ou deixar de proteger (NR-06).</p>`;

  return documentoHtml(
    moldura,
    corpo,
    `.assinar { width: 120px; } .declaracao { margin-top: 18px; font-size: 11px; line-height: 1.5; }`,
  );
}
