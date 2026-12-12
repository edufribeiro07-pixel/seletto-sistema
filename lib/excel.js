'use client';
// Planilhas Excel (.xlsx) com o visual da Seletto: título, cabeçalho azul, moeda, datas e totais
import { resumoContrato, reajusteDe, caixa, modalidadeNome, hojeISO, dataTxt, resultadoMeses, mesNome } from './financeiro.js';

const AZUL = 'FF1B22A7', CIANO = 'FF4FE3F0', CLARO = 'FFF6F8FE', LINHA = 'FFDFE4F5';
const MOEDA = '"R$" #,##0.00', DATA = 'dd/mm/yyyy', PCT = '0.0##%';
const dt = iso => iso ? new Date(iso + 'T12:00:00') : null;

function aba(wb, nome, titulo, cols, linhas, totais) {
  const ws = wb.addWorksheet(nome, { views: [{ state: 'frozen', ySplit: 3, showGridLines: false }], properties: { defaultRowHeight: 18 } });
  ws.columns = cols.map(c => ({ key: c.k, width: c.w }));
  ws.mergeCells(1, 1, 1, cols.length);
  const t = ws.getCell(1, 1); t.value = `SELETTO SEGUROS · ${titulo}`; t.font = { name: 'Calibri', size: 15, bold: true, color: { argb: 'FFFFFFFF' } }; t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; t.alignment = { vertical: 'middle', indent: 1 }; ws.getRow(1).height = 30;
  ws.mergeCells(2, 1, 2, cols.length);
  const s = ws.getCell(2, 1); s.value = `Emitido em ${dataTxt(hojeISO())}`; s.font = { size: 10, italic: true, color: { argb: 'FF55607F' } }; s.alignment = { indent: 1 };
  const h = ws.getRow(3); cols.forEach((c, i) => { const x = h.getCell(i + 1); x.value = c.t; x.font = { bold: true, color: { argb: AZUL } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEF1FF' } }; x.border = { bottom: { style: 'medium', color: { argb: AZUL } } }; x.alignment = { vertical: 'middle', horizontal: c.f === 'txt' || !c.f ? 'left' : 'center', wrapText: true }; }); h.height = 24;
  linhas.forEach((l, n) => {
    const r = ws.addRow(cols.map(c => l[c.k] ?? null));
    cols.forEach((c, i) => { const x = r.getCell(i + 1); if (c.f === 'brl') x.numFmt = MOEDA; if (c.f === 'data') { x.numFmt = DATA; x.alignment = { horizontal: 'center' }; } if (c.f === 'pct') { x.numFmt = PCT; x.alignment = { horizontal: 'center' }; } if (c.f === 'num') x.alignment = { horizontal: 'center' };
      if (n % 2) x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } }; x.border = { bottom: { style: 'thin', color: { argb: LINHA } } }; });
  });
  if (totais && linhas.length) {
    const r = ws.addRow([]), a = 4, b = 3 + linhas.length;
    cols.forEach((c, i) => { const x = r.getCell(i + 1), L = ws.getColumn(i + 1).letter;
      if (i === 0) x.value = 'TOTAL'; else if (totais.includes(c.k)) { x.value = { formula: `SUM(${L}${a}:${L}${b})` }; x.numFmt = c.f === 'brl' ? MOEDA : '0'; }
      x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AZUL } }; if (c.f === 'num') x.alignment = { horizontal: 'center' }; });
    r.height = 22;
  }
  ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: cols.length } };
  return ws;
}

const parcelas = contratos => contratos.flatMap(c => resumoContrato(c).parcelas.map(p => ({ c, p })));
function abaComissoes(wb, contratos) {
  aba(wb, 'Comissões', 'COMISSÕES', [
    { k: 'emp', t: 'Cliente', w: 36 }, { k: 'op', t: 'Operadora', w: 16 }, { k: 'par', t: 'Parcela', w: 18 }, { k: 'pct', t: '% da base', w: 11, f: 'pct' },
    { k: 'base', t: 'Base', w: 14, f: 'brl' }, { k: 'bruto', t: 'Bruto', w: 14, f: 'brl' }, { k: 'imp', t: 'Imposto', w: 10, f: 'pct' }, { k: 'impR', t: 'Imposto R$', w: 13, f: 'brl' },
    { k: 'liq', t: 'Líquido previsto', w: 15, f: 'brl' }, { k: 'prev', t: 'Previsão', w: 12, f: 'data' }, { k: 'recEm', t: 'Recebido em', w: 13, f: 'data' }, { k: 'rec', t: 'Líquido recebido', w: 15, f: 'brl' }, { k: 'falta', t: 'Falta receber', w: 14, f: 'brl' }, { k: 'st', t: 'Status', w: 12 },
  ], parcelas(contratos).map(({ c, p }) => ({ emp: c.empresa, op: c.operadora, par: p.rotulo, pct: p.pct, base: Number(c.base ?? c.fatura) || 0, bruto: p.brutoCalc, imp: p.impPct, impR: p.impR, liq: p.liquido, prev: dt(p.previsao), recEm: dt(p.recebidoEm), rec: p.paga ? p.recebidoVal : null, falta: p.falta, st: p.paga ? 'Recebida' : c.cancelado ? 'Cancelada' : 'A receber' })), ['bruto', 'impR', 'liq', 'rec', 'falta']);
}
function abaClientes(wb, contratos, cfg) {
  aba(wb, 'Clientes', 'CLIENTES', [
    { k: 'emp', t: 'Cliente', w: 36 }, { k: 'cnpj', t: 'CNPJ', w: 20 }, { k: 'resp', t: 'Responsável', w: 18 }, { k: 'tel', t: 'Telefone', w: 16 }, { k: 'mod', t: 'Modalidade', w: 12 },
    { k: 'op', t: 'Operadora', w: 16 }, { k: 'plano', t: 'Plano', w: 40 }, { k: 'vidas', t: 'Vidas', w: 8, f: 'num' }, { k: 'fat', t: 'Fatura mensal', w: 15, f: 'brl' }, { k: 'vig', t: 'Vigência', w: 12, f: 'data' },
    { k: 'imp', t: 'Imposto', w: 10, f: 'pct' }, { k: 'rec', t: 'Recebido líquido', w: 16, f: 'brl' }, { k: 'falta', t: 'Falta receber', w: 14, f: 'brl' }, { k: 'sit', t: 'Situação', w: 12 }, { k: 'aniv', t: 'Próximo reajuste', w: 15, f: 'data' },
  ], [...contratos].sort((a, b) => a.empresa.localeCompare(b.empresa, 'pt-BR')).map(c => { const r = resumoContrato(c), a = reajusteDe(c, hojeISO(), cfg?.avisoReajusteDias); return { emp: c.empresa, cnpj: c.cnpj, resp: c.responsavel, tel: c.telefone, mod: modalidadeNome(c.modalidade), op: c.operadora, plano: c.plano, vidas: Number(c.vidas) || null, fat: Number(c.fatura) || 0, vig: dt(c.vigencia), imp: c.imposto, rec: r.recebido, falta: r.falta, sit: r.situacao, aniv: a ? dt(a.data) : null }; }), ['vidas', 'fat', 'rec', 'falta']);
}
function abaDespesas(wb, despesas) {
  aba(wb, 'Despesas', 'DESPESAS', [{ k: 'd', t: 'Despesa', w: 34 }, { k: 'cat', t: 'Categoria', w: 18 }, { k: 'v', t: 'Vencimento', w: 13, f: 'data' }, { k: 'val', t: 'Valor', w: 15, f: 'brl' }, { k: 'p', t: 'Pago em', w: 13, f: 'data' }, { k: 'st', t: 'Status', w: 12 }],
    [...despesas].sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento))).map(d => ({ d: d.descricao, cat: d.categoria, v: dt(d.vencimento), val: Number(d.valor) || 0, p: dt(d.pagoEm), st: d.pagoEm ? 'Paga' : 'Pendente' })), ['val']);
}
function abaRetiradas(wb, retiradas) {
  aba(wb, 'Retiradas', 'RETIRADAS DOS SÓCIOS', [{ k: 's', t: 'Sócio', w: 24 }, { k: 'd', t: 'Data', w: 13, f: 'data' }, { k: 'f', t: 'Forma', w: 15 }, { k: 'o', t: 'Observação', w: 40 }, { k: 'v', t: 'Valor', w: 15, f: 'brl' }],
    [...retiradas].sort((a, b) => String(b.data).localeCompare(String(a.data))).map(x => ({ s: x.socio, d: dt(x.data), f: x.forma, o: x.obs, v: Number(x.valor) || 0 })), ['v']);
}
function abaResultado(wb, contratos, despesas, retiradas) {
  aba(wb, 'Lucro por mês', 'LUCRO E RETIRADAS POR MÊS', [{ k: 'm', t: 'Mês', w: 22 }, { k: 'r', t: 'Comissões recebidas', w: 20, f: 'brl' }, { k: 'd', t: 'Despesas pagas', w: 17, f: 'brl' }, { k: 'l', t: 'Lucro', w: 15, f: 'brl' }, { k: 'x', t: 'Retiradas', w: 15, f: 'brl' }, { k: 's', t: 'Ficou na empresa', w: 18, f: 'brl' }],
    resultadoMeses(contratos, despesas, retiradas, 12).map(m => ({ m: mesNome(m.mes), r: m.recebido, d: m.despesas, l: m.lucro, x: m.retiradas, s: m.sobra })), ['r', 'd', 'l', 'x', 's']);
}
function abaResumo(wb, contratos, despesas, cfg, retiradas) {
  const cx = caixa(contratos, despesas, cfg, retiradas);
  const ws = aba(wb, 'Resumo', 'RESUMO FINANCEIRO', [{ k: 'a', t: 'Indicador', w: 32 }, { k: 'b', t: 'Valor', w: 18, f: 'brl' }],
    [{ a: 'Saldo atual em conta', b: cx.saldo }, { a: 'Comissões já recebidas', b: cx.recebidas }, { a: 'Comissões a receber', b: cx.aReceber }, { a: 'Despesas a pagar', b: cx.aPagar }, { a: 'Retiradas após o saldo', b: cx.retPend }, { a: 'Saldo projetado', b: cx.projetado }]);
  const u = ws.getRow(9); u.font = { bold: true, color: { argb: AZUL } }; u.getCell(1).fill = u.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CIANO } };
}

export async function baixarExcel(tipo, { contratos, despesas, cfg, retiradas = [] }) {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook(); wb.creator = 'Seletto Seguros'; wb.created = new Date();
  if (tipo === 'geral') { abaResumo(wb, contratos, despesas, cfg, retiradas); abaResultado(wb, contratos, despesas, retiradas); abaComissoes(wb, contratos); abaClientes(wb, contratos, cfg); abaDespesas(wb, despesas); abaRetiradas(wb, retiradas); }
  if (tipo === 'retiradas') { abaResultado(wb, contratos, despesas, retiradas); abaRetiradas(wb, retiradas); }
  if (tipo === 'comissoes') abaComissoes(wb, contratos);
  if (tipo === 'clientes') abaClientes(wb, contratos, cfg);
  if (tipo === 'despesas') abaDespesas(wb, despesas);
  const buf = await wb.xlsx.writeBuffer();
  const nome = `Seletto - ${{ geral: 'Relatório financeiro', comissoes: 'Comissões', clientes: 'Clientes', despesas: 'Despesas', retiradas: 'Lucro e retiradas' }[tipo]} - ${dataTxt(hojeISO()).replace(/\//g, '-')}.xlsx`;
  const arq = new File([buf], nome, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const { enviar, baixar } = await import('./gerar-pdf.js'); const r = await enviar(arq); if (r === 'gesto') baixar(arq);
}
