// Leitor de PDFs exportados pelo Koter (koter.app).
// Recebe um documento pdf.js já aberto e devolve planos, valores e rede credenciada.

const money = s => { const m = String(s).match(/R\$\s*([\d.]+,\d{2})/); return m ? Number(m[1].replace(/\./g, '').replace(',', '.')) : null; };
const near = (a, b, t) => Math.abs(a - b) <= t;
const cx = it => it.x + it.w / 2;

function rowsOf(items, tol = 3) {
  const rows = [];
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const r = rows.find(r => near(r.y, it.y, tol));
    if (r) r.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  for (const r of rows) r.items.sort((a, b) => a.x - b.x);
  return rows;
}
const text = its => its.map(i => i.s).join(' ').replace(/\s+/g, ' ').replace(/\s+([),.])/g, '$1').replace(/\(\s+/g, '(').trim();

async function pageItems(doc, n) {
  const pg = await doc.getPage(n);
  const tc = await pg.getTextContent();
  return tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str.trim(), x: i.transform[4], y: i.transform[5], w: i.width }));
}

// ---------- tabela de preços ----------
function parsePrices(items) {
  const acom = items.find(i => i.s === 'Acomodação' && i.x < 80);
  if (!acom) return null;
  const labelMax = acom.x + 60;
  const cols = items.filter(i => near(i.y, acom.y, 3) && i.x > labelMax).map(cx).sort((a, b) => a - b);
  if (!cols.length) return null;
  const sp = cols.length > 1 ? (cols[cols.length - 1] - cols[0]) / (cols.length - 1) : 80;
  const colOf = it => { let b = -1, d = 1e9; cols.forEach((c, i) => { const dd = Math.abs(cx(it) - c); if (dd < d) { d = dd; b = i; } }); return d < sp * 0.75 ? b : -1; };
  const plans = cols.map(() => ({ produto: '', operadora: '', acomodacao: '', copart: '', faixas: [], iof: null, subtotal: null, total: null }));

  // cabeçalho (produto e operadora) entre "Plano" e "Acomodação"
  const top = items.find(i => i.s === 'Plano' && i.x < 80);
  const head = items.filter(i => i.x > labelMax && i.y > acom.y + 2 && i.y < (top ? top.y + 6 : acom.y + 45) && i.s !== '—');
  cols.forEach((_, ci) => {
    const its = head.filter(i => colOf(i) === ci).sort((a, b) => b.y - a.y || a.x - b.x);
    const op = its.filter(i => / - PME$|- PME|PME$/.test(i.s));
    plans[ci].operadora = text(op).replace(/\s*-\s*PME$/, '').trim();
    plans[ci].produto = text(its.filter(i => !op.includes(i)));
  });

  const left = items.filter(i => i.x < labelMax && i.y < acom.y + 2);
  const labels = rowsOf(left, 1.5).map(r => ({ y: r.y, t: text(r.items) }));
  const gaps = labels.slice(1).map((l, i) => labels[i].y - l.y).filter(g => g > 1).sort((a, b) => a - b);
  const tol = Math.min(6, (gaps[Math.floor(gaps.length / 2)] || 12) * 0.45);
  const vals = items.filter(i => i.x > labelMax && i.y <= acom.y + 2 && !/^Total\b/i.test(i.s));
  const stopY = (labels.find(l => /^TOTAL/.test(l.t)) || { y: -1e9 }).y - 6;

  for (const l of labels) {
    if (l.y < stopY) break;
    const cells = vals.filter(v => near(v.y, l.y, Math.max(tol, 2)) || (/^\d/.test(l.t) && near(v.y, l.y, 6) && /^R\$/.test(v.s)));
    // em faixas com mais de uma vida o valor unitário fica acima do rótulo: pegue o mais próximo por coluna
    const byCol = {};
    for (const v of cells) { const c = colOf(v); if (c < 0) continue; if (!byCol[c] || Math.abs(v.y - l.y) < Math.abs(byCol[c].y - l.y)) byCol[c] = v; }
    let m;
    if (l.t === 'Acomodação') cols.forEach((_, c) => plans[c].acomodacao = byCol[c]?.s || '');
    else if (/^Copart/.test(l.t)) cols.forEach((_, c) => plans[c].copart = byCol[c] ? text(cells.filter(v => colOf(v) === c)) : '');
    else if ((m = l.t.match(/^(\d+)\s*(?:à|a)\s*(\d+)\s*\((\d+)\)|^(\d+)\+\s*\((\d+)\)/))) {
      const faixa = m[4] ? `${m[4]}+` : `${m[1]} a ${m[2]}`, vidas = +(m[3] || m[5]);
      cols.forEach((_, c) => { const v = money(byCol[c]?.s); if (v != null) plans[c].faixas.push({ faixa, vidas, valor: v }); });
    }
    else if (/^IOF/.test(l.t)) cols.forEach((_, c) => plans[c].iof = money(byCol[c]?.s));
    else if (/^SUBTOTAL/.test(l.t)) cols.forEach((_, c) => plans[c].subtotal = money(byCol[c]?.s));
    else if (/^TOTAL/.test(l.t)) cols.forEach((_, c) => plans[c].total = money(byCol[c]?.s));
  }
  for (const p of plans) {
    if (p.total == null) p.total = p.subtotal ?? +p.faixas.reduce((a, f) => a + f.valor * f.vidas, 0).toFixed(2);
    if (p.subtotal == null) p.subtotal = p.total;
  }
  return plans.filter(p => p.produto);
}

// ---------- rede credenciada ----------
const REGIAO = /^(CAPITAL|DEMAIS|INTERIOR|REGI|GRANDE|METROPOL)/;
function parseNetwork(items) {
  const hdr = items.find(i => /^REDE\s*\/\s*CIDADE/.test(i.s));
  if (!hdr) return null;
  const band = items.filter(i => i.x > hdr.x + hdr.w + 5 && near(i.y, hdr.y, 12));
  const clusters = [];
  for (const it of band.sort((a, b) => cx(a) - cx(b))) {
    const c = clusters.find(c => Math.abs(c.cx - cx(it)) < 18);
    if (c) { c.items.push(it); c.cx = c.items.reduce((a, i) => a + cx(i), 0) / c.items.length; } else clusters.push({ cx: cx(it), items: [it] });
  }
  const cols = clusters.map(c => ({ cx: c.cx, nome: text(c.items.sort((a, b) => b.y - a.y)) }));
  if (!cols.length) return null;
  const sp = cols.length > 1 ? (cols[cols.length - 1].cx - cols[0].cx) / (cols.length - 1) : 100;
  const leftMax = cols[0].cx - sp * 0.55;
  const body = items.filter(i => i.y < hdr.y - 10 && i.y > 30);
  const colOf = it => { let b = -1, d = 1e9; cols.forEach((c, i) => { const dd = Math.abs(cx(it) - c.cx); if (dd < d) { d = dd; b = i; } }); return d < sp * 0.7 ? b : -1; };
  const cells = body.filter(i => cx(i) > leftMax && colOf(i) >= 0 && /^(—|-|[A-Z][A-Z .,]*)$/.test(i.s));
  const leftIt = body.filter(i => i.x < leftMax);
  // linhas de células (junta quebras de linha próximas)
  const crow = rowsOf(cells, 2).sort((a, b) => b.y - a.y);
  const recs = [];
  for (const r of crow) {
    const prev = recs[recs.length - 1];
    if (prev && prev.y - r.y < 11 && r.items.every(i => !prev.cols[colOf(i)] || prev.cols[colOf(i)] !== '—')) { for (const i of r.items) prev.cols[colOf(i)] = (prev.cols[colOf(i)] ? prev.cols[colOf(i)] + ' ' : '') + i.s; prev.ys.push(r.y); continue; }
    const rec = { y: r.y, ys: [r.y], cols: {}, lines: [] };
    for (const i of r.items) rec.cols[colOf(i)] = (rec.cols[colOf(i)] ? rec.cols[colOf(i)] + ' ' : '') + i.s;
    recs.push(rec);
  }
  for (const rec of recs) rec.cy = rec.ys.reduce((a, b) => a + b, 0) / rec.ys.length;
  const regions = [];
  for (const r of rowsOf(leftIt, 2)) {
    const t = text(r.items);
    if (REGIAO.test(t) && t === t.toUpperCase()) { regions.push({ y: r.y, t: t.replace(/:$/, '') }); continue; }
    let best = null, d = 1e9;
    for (const rec of recs) { const dd = Math.abs(rec.cy - r.y); if (dd < d) { d = dd; best = rec; } }
    if (best && d < 22) best.lines.push({ y: r.y, t });
  }
  const out = [];
  for (const rec of recs) {
    const lines = rec.lines.sort((a, b) => b.y - a.y).map(l => l.t);
    if (!lines.length) continue;
    const reg = regions.filter(g => g.y > rec.y).sort((a, b) => a.y - b.y)[0];
    out.push({ lines, regiao: reg?.t || null, atendimento: cols.map((_, c) => (rec.cols[c] || '').replace(/\s*,\s*/g, ', ').replace(/,\s*$/, '').trim() || '—') });
  }
  return { colunas: cols.map(c => c.nome), hospitais: out };
}

function finishNetwork(net) {
  // decide se a última linha de cada registro é a cidade
  const lasts = net.hospitais.filter(h => h.lines.length > 1).map(h => h.lines[h.lines.length - 1]);
  const freq = {}; lasts.forEach(l => freq[l] = (freq[l] || 0) + 1);
  const cityish = l => freq[l] >= 2 && l.length < 30;
  for (const h of net.hospitais) {
    let city = null;
    if (h.lines.length > 1 && cityish(h.lines[h.lines.length - 1])) city = h.lines.pop();
    h.nome = h.lines.join(' ').replace(/\s+-\s*$/, '').replace(/\s+/g, ' ').trim();
    h.cidade = city || (h.regiao && /SALVADOR/.test(h.regiao) ? 'Salvador' : null);
    h.apenasPediatria = h.atendimento.map(a => /\bPED\b/.test(a) && !/\bH\b(?! PED)/.test(a.replace(/H PED|P\.S PED/g, '')));
    delete h.lines;
  }
  return net;
}

export async function parseKoter(doc) {
  const res = { cotacao: null, dataCalculo: null, planos: [], rede: null, alertas: [], paginas: doc.numPages };
  const nets = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const items = await pageItems(doc, n);
    const all = items.map(i => i.s).join(' ');
    res.cotacao ??= (all.match(/Nº:\s*#\s*([A-Z0-9]{6})/) || all.match(/Cotação nº\s*([A-Z0-9]{6})/) || [])[1] || null;
    res.dataCalculo ??= (all.match(/Data do cálculo:\s*(\d{2}\/\d{2}\/\d{4})/) || [])[1] || null;
    const pr = parsePrices(items); if (pr) res.planos.push(...pr);
    const nw = parseNetwork(items); if (nw) nets.push(nw);
    const nv = all.match(/Produtos?: (.+?) não fo(?:i|ram) validad/); if (nv) res.alertas.push(`Não validados junto à seguradora: ${nv[1]}`);
  }
  if (nets.length) {
    const merged = { colunas: nets[0].colunas, hospitais: [] };
    for (const n of nets) {
      if (n.colunas.join('|') !== merged.colunas.join('|')) { merged.outras ??= []; merged.outras.push(n); continue; }
      merged.hospitais.push(...n.hospitais);
    }
    res.rede = finishNetwork(merged);
    if (merged.outras) for (const o of merged.outras) finishNetwork(o);
  }
  res.alertas = [...new Set(res.alertas)];
  return res;
}
