import { documentoHtml, escape, Moldura } from '../documentos/layout';

export type AssinaturaToque = { imagem: string; assinadoEm: Date; testemunha: string | null };
export type Pessoa = { nome: string; cargo: string; rosto?: string | null; toque?: AssinaturaToque | null; faltou?: boolean };
const hora = (d: Date) => d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
// Célula de assinatura: X ou assinatura feita na tela, rosto, falta ou espaço para assinar à mão.
export const NOTA_TOQUE = '<p class="meta">Cada trabalhador assinou na tela, com o próprio dedo. A foto, a data, a hora, o local e um código de conferência de cada assinatura ficam guardados no Safety Nexo. Se a consultoria tiver certificado digital, este PDF já sai assinado com ICP-Brasil.</p>';
export function celulaAssinatura(p: Pessoa) {
  if (p.toque) return `<img src="${p.toque.imagem}" alt="Assinatura" style="height:34px;max-width:180px"/><br><small>${hora(p.toque.assinadoEm)}${p.toque.testemunha ? ` · a rogo, testemunha: ${escape(p.toque.testemunha)}` : ''}</small>`;
  if (p.rosto) return `<small>Reconhecimento facial · ${escape(p.rosto)}</small>`;
  if (p.faltou) return '<strong style="color:#b91c1c">Faltou</strong>';
  return '';
}
const data = (d: Date) => d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
const dataHora = (d: Date) => d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
const CSS_CAMPO = `.ficha th { width: 30%; } .destaque-conclusao { background: #EEF6F7; border-radius: 8px; padding: 10px 14px; margin-bottom: 8px; }
  .destaque-conclusao p { margin: 0; } .liberacao { font-weight: 600; margin-top: 8px; }`;
const assinatura = (nome: string, papel: string) => `<div class="assinatura">${escape(nome)}<span>${escape(papel)}</span></div>`;

// Lista de pessoas com coluna para assinatura: serve de ciência (APR/PT) e de presença (DDS).
function listaAssinaturas(pessoas: Pessoa[], vazio: string) {
  if (!pessoas.length) return `<p>${vazio}</p>`;
  return `<table>
    <thead><tr><th style="width:30px">Nº</th><th>Nome</th><th>Função</th><th style="width:35%">Assinatura</th></tr></thead>
    <tbody>${pessoas.map((p, i) => `<tr><td>${i + 1}</td><td>${escape(p.nome)}</td><td>${escape(p.cargo)}</td><td style="height:22px">${celulaAssinatura(p)}</td></tr>`).join('')}</tbody>
  </table>${pessoas.some((p) => p.toque) ? NOTA_TOQUE : ''}`;
}

export type EtapaApr = { etapa: string; riscos: string; medidas: string; epis?: string };

export type RiscoAmbiente = { tipo: string; agente: string; fonteGeradora: string; medidasControle: string | null; medidasEpc: string | null; medidasEpi: string | null };
const TIPO_RISCO: Record<string, string> = { FISICO: 'Físico', QUIMICO: 'Químico', BIOLOGICO: 'Biológico', ERGONOMICO: 'Ergonômico', ACIDENTE: 'Acidente' };

// Riscos que o PGR já levantou para o setor: a equipe considera junto com os riscos da atividade.
function riscosDoAmbiente(amb: { setor: string; riscos: RiscoAmbiente[] } | null | undefined) {
  if (!amb) return '';
  const medidas = (r: RiscoAmbiente) => [r.medidasEpc, r.medidasControle].filter(Boolean).join('; ');
  return `
    <section>
      <h2>Riscos do ambiente (${escape(amb.setor)}, conforme o PGR)</h2>
      ${amb.riscos.length ? `<table>
        <thead><tr><th>Tipo</th><th>Agente ou perigo</th><th>Fonte</th><th>Medidas</th><th>EPIs</th></tr></thead>
        <tbody>${amb.riscos.map((r) => `<tr><td>${TIPO_RISCO[r.tipo] ?? escape(r.tipo)}</td><td>${escape(r.agente)}</td><td>${escape(r.fonteGeradora)}</td><td>${escape(medidas(r) || '—')}</td><td>${escape(r.medidasEpi ?? '—')}</td></tr>`).join('')}</tbody>
      </table>` : '<p>Nenhum risco cadastrado para este setor no PGR.</p>'}
    </section>`;
}

export type ContextoAprPdf = { nome: string; norma: string; lembrar: string; pt: string | null };

function situacoesEspeciais(contextos: ContextoAprPdf[] | undefined) {
  if (!contextos?.length) return '';
  return `
    <section>
      <h2>Situações especiais desta atividade</h2>
      <table>
        <thead><tr><th>Situação</th><th>Norma</th><th>Perigos para não esquecer</th><th>Permissão de trabalho</th></tr></thead>
        <tbody>${contextos.map((c) => `<tr><td><strong>${escape(c.nome)}</strong></td><td>${escape(c.norma)}</td><td>${escape(c.lembrar)}</td><td>${c.pt ? `Pede PT de ${escape(c.pt.toLowerCase())}` : '—'}</td></tr>`).join('')}</tbody>
      </table>
    </section>`;
}

export function aprHtml(moldura: Moldura, apr: { atividade: string; local: string; data: Date; responsavel: string; etapas: EtapaApr[]; ambiente?: { setor: string; riscos: RiscoAmbiente[] } | null; contextos?: ContextoAprPdf[] }, equipe: Pessoa[]) {
  const quebra = (t: string) => escape(t).replace(/\n/g, '<br>');
  return documentoHtml(
    moldura,
    `
    <section class="caixa-texto">
      <h2>Introdução</h2>
      <p>A Análise Preliminar de Risco (APR) é feita antes de começar uma atividade fora da rotina ou de risco mais alto. A equipe divide o
      trabalho em etapas, olha o que pode dar errado em cada uma e combina as medidas de controle antes de pôr a mão na massa.</p>
      <h2>Objetivo</h2>
      <p>Garantir que <strong>${escape(apr.atividade)}</strong> seja feita com os riscos conhecidos e controlados, como pede o gerenciamento de
      riscos da NR-01 e, conforme o caso, a NR-35 (altura), a NR-33 (espaço confinado), a NR-10 (eletricidade) e a NR-12 (máquinas).</p>
    </section>
    <section>
      <h2>Descrição do serviço</h2>
      <table class="ficha"><tbody>
        <tr><th>Serviço</th><td><strong>${escape(apr.atividade)}</strong></td></tr>
        <tr><th>Local</th><td>${escape(apr.local)}</td></tr>
        <tr><th>Data</th><td>${data(apr.data)}</td></tr>
        <tr><th>Responsável pela APR</th><td>${escape(apr.responsavel)}</td></tr>
        <tr><th>Etapas analisadas</th><td>${apr.etapas.length}</td></tr>
      </tbody></table>
    </section>
    ${situacoesEspeciais(apr.contextos)}
    ${riscosDoAmbiente(apr.ambiente)}
    <section>
      <h2>Etapas, riscos e medidas de controle</h2>
      <table>
        <thead><tr><th style="width:30px">Nº</th><th>Etapa</th><th>Riscos</th><th>Medidas de controle</th><th>EPIs</th></tr></thead>
        <tbody>${apr.etapas
          .map((e, i) => `<tr><td>${i + 1}</td><td>${quebra(e.etapa)}</td><td>${quebra(e.riscos)}</td><td>${quebra(e.medidas)}</td><td>${quebra(e.epis ?? '')}</td></tr>`)
          .join('')}</tbody>
      </table>
    </section>
    <section>
      <h2>Ciência da equipe</h2>
      <p class="meta">Declaramos que participamos desta análise e conhecemos os riscos e as medidas de controle da atividade.</p>
      ${listaAssinaturas(equipe, 'Nenhum integrante da equipe registrado.')}
    </section>
    <section>
      <h2>Conclusão e liberação</h2>
      <div class="destaque-conclusao"><p>Foram analisadas ${apr.etapas.length} etapa(s), com as medidas de controle combinadas acima. A atividade
      só começa depois que o responsável conferir no local que todas as medidas estão implantadas e a equipe tiver assinado a ciência.
      Esta análise não libera o serviço sozinha: a liberação é decisão de quem assina abaixo. Se as condições mudarem durante o serviço,
      o trabalho para e esta APR é refeita.</p></div>
      <p class="liberacao">Atividade liberada em ____/____/________ às ____:____ &nbsp;&nbsp; ( &nbsp; ) Sim &nbsp; ( &nbsp; ) Não</p>
    </section>
    <div class="assinaturas">${assinatura(apr.responsavel, 'Responsável pela APR')}${assinatura('', 'Responsável pela área')}</div>`,
    CSS_CAMPO,
  );
}

export type MedicaoGas = { hora: string; oxigenio: number; lie: number; h2s: number | null; co: number | null; outro: string | null; responsavel: string };

// Faixas usadas na liberação: oxigênio entre 19,5% e 23%, inflamáveis abaixo de 10% do LIE,
// H2S até 8 ppm e CO até 39 ppm (limites da NR-15 para 48 h semanais).
const foraDaFaixa = (m: MedicaoGas) => ({
  oxigenio: m.oxigenio < 19.5 || m.oxigenio > 23,
  lie: m.lie >= 10,
  h2s: m.h2s !== null && m.h2s > 8,
  co: m.co !== null && m.co > 39,
});
const num = (v: number | null, alerta: boolean) => (v === null ? '—' : `<span${alerta ? ' class="alerta"' : ''}>${v.toLocaleString('pt-BR')}</span>`);

function medicoesHtml(medicoes: MedicaoGas[]) {
  const linhas = medicoes.length
    ? medicoes.map((m) => {
        const f = foraDaFaixa(m);
        return `<tr><td>${dataHora(new Date(m.hora))}</td><td class="c">${num(m.oxigenio, f.oxigenio)}</td><td class="c">${num(m.lie, f.lie)}</td><td class="c">${num(m.h2s, f.h2s)}</td><td class="c">${num(m.co, f.co)}</td><td>${escape(m.outro ?? '')}</td><td>${escape(m.responsavel)}</td></tr>`;
      }).join('')
    : Array.from({ length: 4 }, () => '<tr><td style="height:22px"></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>').join('');
  const algumaFora = medicoes.some((m) => Object.values(foraDaFaixa(m)).some(Boolean));
  return `<section>
      <h2>Medição da atmosfera</h2>
      <p class="meta">Medir antes de entrar e repetir durante o trabalho. Só entre se o oxigênio estiver entre 19,5% e 23%, os inflamáveis abaixo de 10% do LIE e os gases tóxicos dentro do limite (H2S até 8 ppm, CO até 39 ppm).</p>
      <table>
        <thead><tr><th>Hora</th><th class="c">O2 (%)</th><th class="c">LIE (%)</th><th class="c">H2S (ppm)</th><th class="c">CO (ppm)</th><th>Outro gás</th><th>Quem mediu</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table>
      ${algumaFora ? '<p class="alerta">Há medição fora da faixa segura. Ninguém entra até ventilar e medir de novo.</p>' : ''}
    </section>`;
}

export type DetalhesPt = {
  equipamento?: string; pesoCargaKg?: number; capacidadeKg?: number; operador?: string; sinaleiro?: string;
  profundidadeM?: number; tipoSolo?: string; contencao?: string;
};
const kg = (n?: number) => (n === undefined ? '________' : `${n.toLocaleString('pt-BR')} kg`);

// Dados do içamento e da escavação que saem no PDF (em branco quando não foram preenchidos, para escrever à mão).
function detalhesHtml(tipo: string | undefined, d: DetalhesPt) {
  const linha = (rotulo: string, valor?: string) => `<p><strong>${rotulo}:</strong> ${escape(valor ?? '') || '________________'}</p>`;
  if (tipo === 'ICAMENTO') {
    const uso = d.pesoCargaKg && d.capacidadeKg ? Math.round((d.pesoCargaKg / d.capacidadeKg) * 100) : null;
    return `<section>
      <h2>Dados do içamento</h2>
      ${linha('Equipamento', d.equipamento)}
      <p><strong>Peso da carga (com acessórios):</strong> ${kg(d.pesoCargaKg)} · <strong>Capacidade no raio de trabalho:</strong> ${kg(d.capacidadeKg)}${uso !== null ? ` · <strong>Uso:</strong> ${uso}%` : ''}</p>
      ${uso !== null && uso > 75 ? '<p class="alerta">A carga passa de 75% da capacidade: o recomendado é fazer o plano de rigging antes de içar.</p>' : ''}
      ${linha('Operador', d.operador)}${linha('Sinaleiro (rigger)', d.sinaleiro)}
    </section>`;
  }
  if (tipo === 'ESCAVACAO') {
    return `<section>
      <h2>Dados da escavação</h2>
      <p><strong>Profundidade:</strong> ${d.profundidadeM !== undefined ? `${d.profundidadeM.toLocaleString('pt-BR')} m` : '________'} · <strong>Tipo de solo:</strong> ${escape(d.tipoSolo ?? '') || '________________'}</p>
      ${linha('Contenção (talude, escoramento)', d.contencao)}
      ${d.profundidadeM !== undefined && d.profundidadeM > 1.25 && !d.contencao ? '<p class="alerta">Escavação com mais de 1,25 m: a estabilidade do talude precisa estar garantida (escoramento ou talude) antes de alguém entrar.</p>' : ''}
    </section>`;
  }
  return '';
}

export function permissaoHtml(
  moldura: Moldura,
  pt: {
    tipo?: string; tipoNome: string; norma: string; atividade: string; local: string; inicio: Date; fim: Date; emitente: string; aprNumero: number | null;
    encerradaEm: Date | null; supervisorEntrada?: string | null; vigia?: string | null; detalhes?: DetalhesPt; espaco?: string | null; planoResgate?: string | null;
    ambiente?: { setor: string; riscos: RiscoAmbiente[] } | null;
  },
  checklist: { item: string; ok: boolean }[],
  executantes: Pessoa[],
  medicoes: MedicaoGas[] = [],
) {
  const confinado = pt.tipo === 'ESPACO_CONFINADO';
  return documentoHtml(
    moldura,
    `
    <section class="caixa-texto">
      <h2>Introdução</h2>
      <p>A Permissão de Trabalho (PT) é a autorização por escrito para fazer um serviço de alto risco, com local, prazo e equipe definidos
      (${escape(pt.norma)}). Ela fica no local enquanto o trabalho durar.</p>
      <h2>Objetivo</h2>
      <p>Confirmar, antes de começar, que todas as condições de segurança estão atendidas e registrar quem está autorizado a executar o
      serviço. Se algo mudar, o trabalho para e a permissão é revista. No fim do serviço ou do turno, ela é encerrada.</p>
    </section>
    <section>
      <h2>Descrição do serviço</h2>
      <p><strong>${escape(pt.tipoNome)}</strong> <span class="meta">${escape(pt.norma)}</span></p>
      <p><strong>Atividade:</strong> ${escape(pt.atividade)} · <strong>Local:</strong> ${escape(pt.local)}</p>
      <p><strong>Válida de</strong> ${dataHora(pt.inicio)} <strong>até</strong> ${dataHora(pt.fim)}
      ${pt.aprNumero ? ` · <strong>APR vinculada:</strong> nº ${pt.aprNumero}` : ''}</p>
      ${pt.espaco ? `<p><strong>Espaço confinado:</strong> ${escape(pt.espaco)}</p>` : ''}
      ${pt.planoResgate ? `<p><strong>Plano de resgate:</strong> ${escape(pt.planoResgate)}</p>` : ''}
      ${confinado ? `<p><strong>Supervisor de entrada:</strong> ${escape(pt.supervisorEntrada ?? '') || '________________'} · <strong>Vigia:</strong> ${escape(pt.vigia ?? '') || '________________'}</p>` : ''}
    </section>
    ${detalhesHtml(pt.tipo, pt.detalhes ?? {})}
    ${riscosDoAmbiente(pt.ambiente)}
    <section>
      <h2>Verificações antes de liberar</h2>
      <table>
        <thead><tr><th>Item</th><th class="c" style="width:60px">Sim</th><th class="c" style="width:60px">Não</th></tr></thead>
        <tbody>${checklist.map((c) => `<tr><td>${escape(c.item)}</td><td class="c">${c.ok ? '●' : ''}</td><td class="c">${c.ok ? '' : '●'}</td></tr>`).join('')}</tbody>
      </table>
      ${checklist.some((c) => !c.ok) ? '<p class="alerta">Há itens marcados como "não". Só libere o trabalho depois de resolvê-los.</p>' : ''}
    </section>
    ${confinado ? medicoesHtml(medicoes) : ''}
    <section>
      <h2>${confinado ? 'Trabalhadores autorizados a entrar' : 'Executantes'}</h2>
      ${listaAssinaturas(executantes, 'Nenhum executante registrado.')}
    </section>
    <section>
      <h2>Conclusão e liberação</h2>
      <div class="destaque-conclusao"><p>${
        checklist.some((c) => !c.ok)
          ? 'Ainda há verificações marcadas como "não". O serviço só pode ser liberado depois que elas forem resolvidas e conferidas de novo.'
          : `Todas as verificações foram marcadas como atendidas. O serviço só fica liberado com a assinatura do emitente${confinado ? ' e do supervisor de entrada' : ' e do responsável pela área'}, depois da conferência no local, e vale só no local e no horário indicados acima, para ${confinado ? 'os trabalhadores autorizados' : 'os executantes'} listados.`
      } Qualquer mudança nas condições interrompe a liberação.</p></div>
    </section>
    <div class="assinaturas">
      ${assinatura(pt.emitente, 'Emitente da permissão')}
      ${confinado ? `${assinatura(pt.supervisorEntrada ?? '', 'Supervisor de entrada')}${assinatura(pt.vigia ?? '', 'Vigia')}` : pt.tipo === 'ICAMENTO' ? `${assinatura(pt.detalhes?.operador ?? '', 'Operador do equipamento')}${assinatura(pt.detalhes?.sinaleiro ?? '', 'Sinaleiro')}` : assinatura('', 'Responsável pela área')}
    </div>
    <section class="encerramento">
      <h2>Encerramento</h2>
      <p>${pt.encerradaEm ? `Permissão encerrada em ${dataHora(pt.encerradaEm)}.` : 'Encerrada em ___/___/______ às ____:____. Área liberada, limpa e sem pendências.'}</p>
      <div class="assinaturas">${assinatura('', 'Responsável pelo encerramento')}</div>
    </section>`,
    `${CSS_CAMPO} .alerta { color: #EF4444; font-weight: 600; } .encerramento { margin-top: 24px; }`,
  );
}

export function ddsHtml(moldura: Moldura, dds: { tema: string; conteudo: string; data: Date; duracaoMin: number; ministrante: string; local: string | null }, participantes: Pessoa[]) {
  return documentoHtml(
    moldura,
    `
    <section>
      <h2>${escape(dds.tema)}</h2>
      <p class="meta">${data(dds.data)} · ${dds.duracaoMin} minutos${dds.local ? ` · ${escape(dds.local)}` : ''} · ministrado por ${escape(dds.ministrante)}</p>
      <p class="conteudo">${escape(dds.conteudo).replace(/\n/g, '<br>')}</p>
    </section>
    <section>
      <h2>Lista de presença</h2>
      ${listaAssinaturas(participantes, 'Nenhum participante registrado.')}
    </section>
    <div class="assinaturas">${assinatura(dds.ministrante, 'Ministrante')}</div>`,
    '.conteudo { font-size: 13px; line-height: 1.6; }',
  );
}
