/* PDF (jsPDF + html2canvas) and Word (docx) export.
   Kinds: view (current report), booklet (current template for national + each region, or every facility),
   full (cover + national part + each region part + optional facility annex).
   Maps are drawn with basemap tiles before capture. In Word: tables are native, text and AI notes are real paragraphs,
   charts and maps are images, and half-width pairs are laid out side by side in a two-column borderless table. */
(function () {
'use strict';
const C = window.CLR, S = C.S, L = (s, p) => C.t(s, p);
const STAGE_W = 1100, SCALE = 2, loaded = {};
const loadScript = src => loaded[src] || (loaded[src] = new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete loaded[src]; fail(new Error('Could not load ' + src)); }; document.head.appendChild(s); }));
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
const today = () => new Date().toISOString().slice(0, 10);
const slug = s => String(s).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
let veil;
function progress(title, done, total) {
  if (!veil) { veil = document.createElement('div'); veil.className = 'export-veil no-print'; veil.innerHTML = '<div class="export-box" role="status"><b></b><span></span><div class="export-bar"><i></i></div></div>'; document.body.appendChild(veil); }
  veil.querySelector('b').textContent = title; veil.querySelector('span').textContent = total ? L('Part {n} of {total}', { n: Math.min(done + 1, total), total }) : '';
  veil.querySelector('i').style.width = (total ? done / total * 100 : 5) + '%';
}
const closeVeil = () => { if (veil) { veil.remove(); veil = null; } };
function stage() { let st = document.getElementById('export-stage'); if (!st) { st = document.createElement('div'); st.id = 'export-stage'; document.body.appendChild(st); } return st; }
async function renderToStage(item) {
  const st = stage(); st.innerHTML = item.cover ? C.ui.renderCover(item) : C.ui.renderScope(item.sc, item.t, { part: item.part, partNo: item.partNo, first: item.first }); await frame();
  C.map.drawAll(st); await C.map.waitTiles(st); await frame();
  return st.firstElementChild;
}
const capture = el => window.html2canvas(el, { scale: SCALE, backgroundColor: '#ffffff', logging: false, useCORS: true, windowWidth: STAGE_W + 40, scrollX: 0, scrollY: -window.scrollY,
  ignoreElements: n => n.classList && (n.classList.contains('map-ctl') || n.classList.contains('no-print')) });
function itemsFor(kind) {
  if (kind === 'booklet') return C.ui.bookletScopes();
  if (kind === 'full') return C.ui.fullScopes(S.view.full || {});
  return [{ sc: C.ui.currentScope(), t: C.ui.curTemplate() }];
}
const fileBase = kind => kind === 'full' ? 'CLEAR-Full-report-national-and-regions-' + today()
  : 'CLEAR-' + slug(C.ui.curTemplate().name) + '-' + slug(kind === 'booklet' ? L('Booklet') : C.ui.scopeName(C.ui.currentScope())) + '-' + today();
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
const label = it => it.cover ? L(S.theme.reportTitle) : `${L(S.theme.reportTitle)} · ${it.t.name} · ${C.ui.scopeName(it.sc)}`;

// ------------------------------------------------------------------ PDF
async function exportPDF(kind) {
  await Promise.all([loadScript('lib/html2canvas.min.js'), loadScript('lib/jspdf.umd.min.js')]);
  const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
  const M = 10, W = 210 - 2 * M, H = 297 - 2 * M - 6, labels = []; let first = true;
  const items = itemsFor(kind);
  for (let i = 0; i < items.length; i++) {
    progress(L('Creating PDF…'), i, items.length);
    const el = await renderToStage(items[i]), canvas = await capture(el);
    const pxPerMm = canvas.width / W, pageH = Math.floor(H * pxPerMm), top = el.getBoundingClientRect().top;
    const cands = [], forced = [];
    el.querySelectorAll('.rep-h,.sec-h,.part-h,.kpis,.grid,.blk,.card,tr,.findings li,.md>*,.md li,.foot,.legend').forEach(n => cands.push(Math.round((n.getBoundingClientRect().bottom - top) * SCALE) + 2));
    el.querySelectorAll('.pb-print').forEach(n => forced.push(Math.round((n.getBoundingClientRect().top - top) * SCALE) - 4));
    cands.sort((a, b) => a - b);
    let y = 0;
    while (y < canvas.height - 4) {
      const limit = y + pageH; let cut;
      const f = forced.filter(v => v > y + 40 && v < limit)[0];
      if (f) cut = f; else if (limit >= canvas.height) cut = canvas.height;
      else { const ok = cands.filter(v => v > y + pageH * 0.3 && v <= limit); cut = ok.length ? ok[ok.length - 1] : limit; }
      const pc = document.createElement('canvas'); pc.width = canvas.width; pc.height = cut - y;
      const ctx = pc.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, pc.width, pc.height); ctx.drawImage(canvas, 0, y, canvas.width, cut - y, 0, 0, canvas.width, cut - y);
      if (!first) pdf.addPage(); first = false;
      pdf.addImage(pc.toDataURL('image/jpeg', 0.92), 'JPEG', M, M, W, (cut - y) / pxPerMm, undefined, 'FAST');
      labels.push(label(items[i])); y = cut;
    }
  }
  const n = pdf.getNumberOfPages();
  for (let p = 1; p <= n; p++) { pdf.setPage(p); pdf.setFontSize(7.5); pdf.setTextColor(110); /* jsPDF core fonts cannot shape Arabic: in Arabic the footer shows only date and page numbers. */
    if (!C.isRtl()) pdf.text(labels[p - 1] || '', M, 297 - M + 1);
    pdf.text(C.isRtl() ? `${today()} · ${p} / ${n}` : L('Generated {date} · Page {p} of {n}', { date: today(), p, n }), C.isRtl() ? M : 210 - M, 297 - M + 1, { align: C.isRtl() ? 'left' : 'right' }); }
  pdf.setProperties({ title: L(S.theme.reportTitle), subject: kind === 'full' ? L('Full report') : C.ui.curTemplate().name, creator: 'CLEAR+ Readiness (DHIS2)' });
  pdf.save(fileBase(kind) + '.pdf');
}

// ------------------------------------------------------------------ Word
const hex = c => { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m) return null; const a = m[4] == null ? 1 : +m[4]; if (a === 0) return null;
  return [m[1], m[2], m[3]].map(x => Math.round(+x * a + 255 * (1 - a)).toString(16).padStart(2, '0')).join('').toUpperCase(); };
const b64 = d => { const b = atob(d.split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function exportDOCX(kind) {
  await Promise.all([loadScript('lib/html2canvas.min.js'), loadScript('lib/docx.umd.js')]);
  const D = window.docx, FONT = S.theme.font || 'Segoe UI', FULL_PX = 680, HALF_PX = 328, acc = (S.theme.accent2 || '#1d4f91').replace('#', '').toUpperCase();
  const bd = { style: D.BorderStyle.SINGLE, size: 2, color: 'E3E6EA' }, borders = { top: bd, bottom: bd, left: bd, right: bd };
  const none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, noBorders = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
  const RTL = C.isRtl();
  const run = (text, o = {}) => new D.TextRun({ text, font: FONT, size: 18, ...(RTL ? { rightToLeft: true } : {}), ...o });
  const para = (children, o = {}) => { if (RTL) { o = { ...o, bidirectional: true }; if (o.alignment === D.AlignmentType.LEFT) delete o.alignment; else if (o.alignment === D.AlignmentType.RIGHT) o.alignment = D.AlignmentType.LEFT; } return new D.Paragraph({ children, ...o }); };
  const pb = () => para([new D.PageBreak()]);
  function wordTable(tbl, half) {
    const rows = [...tbl.querySelectorAll('tr')]; const n = Math.max(...rows.map(r => r.children.length)); const fs = half ? 14 : 16;
    const first = n > 8 ? 22 : n > 4 ? 30 : 45, widths = [...Array(n)].map((_, c) => c === 0 ? first : (100 - first) / Math.max(1, n - 1));
    return new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: RTL, rows: rows.map((tr, ri) => { const head = tr.parentElement.tagName === 'THEAD' || (ri === 0 && tr.querySelector('th'));
      return new D.TableRow({ tableHeader: !!head, cantSplit: true, children: [...tr.children].map((td, ci) => { const cs = getComputedStyle(td), bg = head ? null : hex(cs.backgroundColor);
        const lines = (td.innerText || td.textContent || '').trim().split(/\n+/);
        return new D.TableCell({ width: { size: widths[ci] || 8, type: D.WidthType.PERCENTAGE }, columnSpan: +td.getAttribute('colspan') || 1, borders, margins: { top: 30, bottom: 30, left: 60, right: 60 },
          shading: head ? { type: D.ShadingType.CLEAR, color: 'auto', fill: 'F1F3F5' } : bg && bg !== 'FFFFFF' ? { type: D.ShadingType.CLEAR, color: 'auto', fill: bg } : undefined, verticalAlign: D.VerticalAlign.CENTER,
          children: [para(lines.map((l, k) => run(l, { size: head ? fs - 1 : fs, bold: !!head, break: k ? 1 : 0, color: head ? '52514E' : '1F2933' })), { alignment: td.classList.contains('r') ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT })] }); }) }); }) });
  }
  async function image(node, half) {
    const cv = await capture(node); let w = half ? HALF_PX : FULL_PX, h = Math.round(cv.height / cv.width * w); const maxH = half ? 600 : 900; if (h > maxH) { w = Math.round(w * maxH / h); h = maxH; }
    return para([new D.ImageRun({ type: 'png', data: b64(cv.toDataURL('image/png')), transformation: { width: w, height: h } })], { spacing: { after: 80 } });
  }
  function runsOf(node, fmt = {}) {
    const res = [];
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) { if (n.textContent) res.push(run(n.textContent, { size: 18, ...fmt })); return; }
      if (n.nodeType !== 1) return; const tg = n.tagName;
      if (tg === 'BR') { res.push(run('', { break: 1 })); return; } if (tg === 'UL' || tg === 'OL') return;
      const f = { ...fmt }; if (tg === 'STRONG' || tg === 'B') f.bold = true; if (tg === 'EM' || tg === 'I') f.italics = true; if (tg === 'CODE') f.font = 'Consolas';
      res.push(...runsOf(n, f));
    });
    return res;
  }
  function mdToDocx(el, half) {
    const out = [];
    const list = (lst, level) => { let k = 0; lst.querySelectorAll(':scope > li').forEach(li => { k++; const ord = lst.tagName === 'OL', rs = runsOf(li);
      out.push(para(ord ? [run(k + '. '), ...rs] : rs, ord ? { indent: { left: 360 * (level + 1), hanging: 260 }, spacing: { after: 60 } } : { bullet: { level }, spacing: { after: 60 } }));
      li.querySelectorAll(':scope > ul, :scope > ol').forEach(s => list(s, level + 1)); }); };
    el.childNodes.forEach(n => {
      if (n.nodeType !== 1) return; const tg = n.tagName;
      if (/^H[1-6]$/.test(tg)) out.push(para(runsOf(n, { bold: true, size: tg === 'H4' ? 22 : 20, color: acc }), { keepNext: true, spacing: { before: 180, after: 60 } }));
      else if (tg === 'P') out.push(para(runsOf(n), { spacing: { after: 100 } }));
      else if (tg === 'UL' || tg === 'OL') list(n, 0);
      else if (tg === 'TABLE') { out.push(wordTable(n, half)); out.push(para([run('')])); }
      else if (tg === 'BLOCKQUOTE') n.querySelectorAll('p,li').forEach(p => out.push(para(runsOf(p, { italics: true, color: '52514E' }), { indent: { left: 400 }, spacing: { after: 80 } })));
      else if (tg === 'PRE') n.textContent.split('\n').forEach(l => out.push(para([run(l, { font: 'Consolas', size: 16 })])));
      else if (tg === 'HR') out.push(para([run('')], { border: { bottom: { style: D.BorderStyle.SINGLE, size: 6, color: 'C9CFD8', space: 1 } } }));
    });
    return out;
  }
  const title = (t, half) => para([run(t, { bold: true, size: half ? 20 : 22, color: acc })], { keepNext: true, spacing: { before: 200, after: 80 } });
  const subtitle = t => para([run(t, { size: 15, color: '7B7A74', italics: true })], { keepNext: true });
  /* one report block -> array of docx elements */
  async function blockToDocx(blk, half) {
    const out = [], kindW = blk.dataset.word;
    if (kindW === 'cover') {
      const c = blk;
      out.push(para([run(c.querySelector('.rep-org').textContent, { size: 20, color: '5F6B7A' })], { spacing: { before: 2400 } }));
      out.push(para([run(c.querySelector('h1').textContent, { bold: true, size: 48, color: acc })], { spacing: { before: 120, after: 120 } }));
      out.push(para([run(c.querySelector('.cover-sub').textContent, { size: 28 })], { spacing: { after: 120 } }));
      out.push(para([run(c.querySelector('.muted').textContent, { size: 18, color: '5F6B7A' })], { spacing: { after: 600 } }));
      out.push(para([run(L('Contents'), { bold: true, size: 24, color: acc })], { spacing: { after: 120 } }));
      c.querySelectorAll('.toc li').forEach(li => out.push(para([run(li.textContent.trim(), { size: 20 })], { spacing: { after: 80 } })));
      return out;
    }
    if (kindW === 'part') {
      out.push(para([run(blk.querySelector('.part-no').textContent, { size: 20, color: '5F6B7A' })], { spacing: { before: 200 } }));
      out.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, children: [run(blk.querySelector('h1').textContent, { bold: true, size: 36, color: acc })], spacing: { after: 60 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: acc, space: 4 } } }));
      out.push(para([run(blk.querySelector('.muted').textContent, { size: 18, color: '5F6B7A' })], { spacing: { after: 200 } }));
      return out;
    }
    if (kindW === 'heading') { out.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: [run(blk.textContent.trim(), { bold: true, size: 28, color: acc })], keepNext: true, spacing: { before: 240, after: 100 }, border: { bottom: { style: D.BorderStyle.SINGLE, size: 12, color: acc, space: 2 } } })); return out; }
    if (kindW === 'table' && blk.querySelector('table')) {
      for (const cardEl of blk.querySelectorAll('.card')) {
        const h = cardEl.querySelector('h3'); if (h) out.push(title(h.textContent, half));
        const sub = cardEl.querySelector('.card-h .muted'); if (sub && sub.textContent) out.push(subtitle(sub.textContent));
        for (const n of cardEl.querySelectorAll(':scope > p, :scope > h4, :scope > table, :scope > .ok')) {
          if (n.tagName === 'TABLE') out.push(wordTable(n, half)); else out.push(para([run(n.textContent, { bold: n.tagName === 'H4', size: n.tagName === 'H4' ? 18 : 16 })], { spacing: { before: 100, after: 60 } }));
        }
      }
      return out;
    }
    if (kindW === 'text') {
      const rh = blk.querySelector('.rep-h');
      if (rh) { out.push(para([run(rh.querySelector('.rep-org').textContent, { size: 16, color: '5F6B7A' })]), para([run(rh.querySelector('h1').textContent, { bold: true, size: 36, color: acc })], { spacing: { before: 60, after: 60 } }), para([run(rh.querySelector('.rep-sub').textContent, { size: 18, color: '5F6B7A' })], { spacing: { after: 200 } })); return out; }
      const h = blk.querySelector('h3'); if (h) out.push(title(h.textContent, half));
      const sub = blk.querySelector('.card-h .muted'); if (sub && sub.textContent) out.push(subtitle(sub.textContent));
      const mdEl = blk.querySelector('.md'); if (mdEl) { out.push(...mdToDocx(mdEl, half)); return out; }
      const lis = blk.querySelectorAll('li');
      if (lis.length) lis.forEach(li => out.push(para(runsOf(li), { bullet: { level: 0 }, spacing: { after: 60 } })));
      else blk.querySelectorAll('p').forEach(p => out.push(para(runsOf(p), { spacing: { after: 80 } })));
      return out;
    }
    out.push(await image(blk.firstElementChild || blk, half));
    return out;
  }
  async function pairToDocx(grid) {
    const blks = [...grid.querySelectorAll(':scope > section.blk')];
    const cells = [];
    for (const b of blks) cells.push(await blockToDocx(b, true));
    while (cells.length < 2) cells.push([para([run('')])]);
    return new D.Table({ width: { size: 100, type: D.WidthType.PERCENTAGE }, visuallyRightToLeft: RTL, borders: noBorders, layout: D.TableLayoutType.FIXED, columnWidths: [5100, 5100],
      rows: [new D.TableRow({ cantSplit: false, children: cells.map((c, i) => new D.TableCell({ width: { size: 50, type: D.WidthType.PERCENTAGE }, borders: noBorders,
        margins: { left: i ? 120 : 0, right: i ? 0 : 120, top: 0, bottom: 0 }, children: c.length ? c : [para([run('')])] })) })] });
  }
  const sections = [], items = itemsFor(kind);
  let current = null;
  for (let i = 0; i < items.length; i++) {
    progress(L('Creating Word document…'), i, items.length);
    const it = items[i], el = await renderToStage(it), out = [];
    for (const node of el.children) {
      if (node.matches('section.blk')) { if (node.classList.contains('pb-print') && out.length) out.push(pb()); out.push(...await blockToDocx(node, false)); }
      else if (node.matches('.grid.g2')) { const firstB = node.querySelector(':scope > section.blk'); if (firstB && firstB.classList.contains('pb-print') && out.length) out.push(pb()); out.push(await pairToDocx(node)); out.push(para([run('')], { spacing: { after: 60 } })); }
      else if (node.matches('.foot')) out.push(para([run(node.textContent, { size: 14, color: '7B7A74' })], { spacing: { before: 160 } }));
    }
    const footer = new D.Footer({ children: [para([run(label(it) + '   ·   ' + L('Generated {date}', { date: today() }) + '   ·   ' + L('Page') + ' ', { size: 14, color: '7B7A74' }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 14, color: '7B7A74', font: FONT, ...(RTL ? { rightToLeft: true } : {}) })])] });
    sections.push({ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 850, bottom: 850, left: 850, right: 850, footer: 400 } } }, footers: { default: footer }, children: out });
  }
  const doc = new D.Document({ creator: 'CLEAR+ Readiness (DHIS2)', title: L(S.theme.reportTitle), styles: { default: { document: { run: { font: FONT, size: 18 } } } }, sections });
  download(await D.Packer.toBlob(doc), fileBase(kind) + '.docx');
}
let busy = false;
async function run(what) {
  if (busy) return; busy = true; const kind = what.includes('booklet') ? 'booklet' : what.includes('full') ? 'full' : 'view';
  try { progress(L('Preparing…'), 0, 0);
    /* make sure the saved AI recommendations exist in the export language before rendering */
    const keys = itemsFor(kind).filter(it => it.sc).map(it => it.sc.kind === 'facility' ? 'fac:' + it.sc.event : it.sc.kind === 'region' ? 'region:' + it.sc.id : 'national');
    await C.ensureGeo(true);
    await C.ui.ensureNotes(keys, (i, n) => progress(L('Translating AI recommendations…'), i, n));
    if (what.startsWith('pdf')) await exportPDF(kind); else await exportDOCX(kind); }
  catch (e) { console.error('CLEAR+ export failed:', e.message || String(e)); alertBox(L('Export failed: {error}', { error: e.message || e })); }
  finally { const st = document.getElementById('export-stage'); if (st) st.remove(); closeVeil(); busy = false; }
}
function alertBox(t) { const d = document.createElement('div'); d.className = 'notice no-print'; d.textContent = t; document.getElementById('app').prepend(d); setTimeout(() => d.remove(), 8000); }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-export]'); const m = document.getElementById('m-export');
  if (b) { if (m) m.open = false; run(b.dataset.export); return; }
  if (m && m.open && !e.target.closest('#m-export')) m.open = false;
});
C.exporter = { run };
})();
