/* CLEAR+ UI: report view (templates × scope), AI panel, template editor, settings (AI, map & look, configuration). */
(function () {
'use strict';
const C = window.CLR, S = C.S, esc = C.esc, L = (s, p) => C.t(s, p);
const $ = (s, el) => (el || document).querySelector(s);
const $app = () => document.getElementById('app');
const ouName = id => (S.ous[id] || {}).name || id;
const allTemplates = () => C.TEMPLATES.concat(S.templates || []);
const curTemplate = () => allTemplates().find(t => t.id === S.view.template) || C.TEMPLATES[0];
const clone = o => JSON.parse(JSON.stringify(o));
const ANNEX = () => L('Annex — facility reports');
const audLabel = t => t.builtin ? (t.audienceLabel || L(t.audience)) : L(t.audience || 'Custom');
const tid = () => 'tpl-' + Math.random().toString(36).slice(2, 9);
const typeLabel = () => S.view.type === 'HOSP' ? L('Hospitals') : S.view.type === 'PHC' ? L('Primary care') : '';

// ------------------------------------------------------------------ scope & context
function currentScope() {
  const t = curTemplate();
  if (t.scope === 'fac') {
    const evs = facilityEvents(); let e = S.view.facilityEvent && S.events.some(x => x.event === S.view.facilityEvent) ? S.view.facilityEvent : (evs[0] && evs[0].event);
    return { kind: 'facility', event: e };
  }
  if (S.view.scope === 'region' && S.view.region) return { kind: 'region', id: S.view.region };
  return { kind: 'national' };
}
/* facility type of an assessment; for an older one that is not loaded yet, the type of the facility's latest assessment */
const kindOf = e => (S.results[e.event] || S.results[(S.latest.find(x => x.orgUnit === e.orgUnit) || {}).event] || {}).kind;
function facilityEvents() {
  return S.events.filter(e => { const o = S.ous[e.orgUnit] || {}; return (!S.view.region || o.region?.id === S.view.region) && (!S.view.type || kindOf(e) === S.view.type); })
    .sort((a, b) => ouName(a.orgUnit).localeCompare(ouName(b.orgUnit)) || (b.occurredAt || '').localeCompare(a.occurredAt || ''));
}
function scopeName(sc) {
  if (sc.kind === 'facility') { const r = S.results[sc.event]; return r ? ouName(r.ev.orgUnit) : '—'; }
  if (sc.kind === 'region') return (S.regions[sc.id] || L('Region'));
  return L('National');
}
function context(sc, t) {
  const Rall = S.latest.map(e => S.results[e.event]);
  const regionId = sc.kind === 'region' ? sc.id : '';
  const R = Rall.filter(r => (!regionId || (S.ous[r.ev.orgUnit] || {}).region?.id === regionId) && (!S.view.type || r.kind === S.view.type));
  const nFacilities = Object.values(S.ous).filter(o => !regionId || o.region?.id === regionId).length;
  return { scope: sc.kind, regionId, R, Rall, F: sc.kind === 'facility' ? S.results[sc.event] : null, nFacilities, templateName: t.name, scopeName: scopeName(sc), typeLabel: typeLabel(),
    key: sc.kind === 'facility' ? 'fac:' + sc.event : sc.kind === 'region' ? 'region:' + sc.id : 'national' };
}
function renderScope(sc, t, opts = {}) {
  t = t || curTemplate(); const ctx = context(sc, t), kind = sc.kind === 'facility' ? 'fac' : 'agg';
  if (kind === 'fac' && !ctx.F) return `<div class="report"><div class="empty">${esc(L('No assessment selected.'))}</div></div>`;
  let html = opts.part ? `<section class="blk part-h${opts.first ? '' : ' pb-print'}" data-word="part"><div class="part-no">${esc(opts.partNo || '')}</div><h1>${esc(opts.part)}</h1><div class="muted">${esc(t.name)}</div></section>` : '', half = [];
  const flush = () => { if (half.length) { html += `<div class="grid g2">${half.join('')}</div>`; half = []; } };
  const blocks = t.blocks.slice();
  if (t.aiAuto !== false && !blocks.some(b => b.t === 'aiNote') && aiNoteFor(ctx.key)) blocks.push({ t: 'aiNote' });
  blocks.forEach(b => {
    const d = C.blocks[b.t]; if (!d || !d.scopes.includes(kind)) return;
    if (opts.part && b.t === 'header') return;
    let inner; try { inner = d.render(ctx, b); } catch (e) { console.error('CLEAR+ block failed:', b.t, e.message); inner = `<div class="card warn">${esc(L('Block “{block}” failed: {error}', { block: L(d.label), error: e.message }))}</div>`; }
    const sec = `<section class="blk${b.pb ? ' pb-print' : ''}" data-word="${d.word}">${inner}</section>`;
    if (b.w === 'half') { if (b.pb && half.length) flush(); half.push(sec); if (half.length === 2) flush(); } else { flush(); html += sec; }
  });
  flush();
  return `<div class="report">${html}${opts.part ? '' : `<div class="foot">${esc(L(S.theme.footer))} · ${esc(L('CLEAR+ config v{version} · generated {date}', { version: S.cfg.version, date: new Date().toISOString().slice(0, 10) }))}</div>`}</div>`;
}
/* AI notes are kept per language: English uses the scope key (as before v1.2), other languages "<key>@<lang>".
   When a note exists only in another language, the configured AI provider translates it for this session. The translation is labelled
   as not reviewed and is stored only after an administrator has checked it and pressed “Approve and save translation”. */
const LKEYS = () => Object.keys(C.LANGS);
const noteKey = (key, l) => { l = l || C.lang(); return l === 'en' ? key : key + '@' + l; };
function sourceNote(key) { /* prefer text written in that language over a translation */
  const l = ['en', ...LKEYS().filter(x => x !== 'en')].filter(x => x !== C.lang()).map(x => ({ ...(S.aiNotes[noteKey(key, x)] || {}), lang: x })).filter(n => n.text);
  return l.find(n => !n.translatedFrom) || l[0] || null; }
const pending = {}, failed = {};
function aiNoteFor(key) {
  const nk = noteKey(key), d = S.aiDraft[nk]; if (d && d.text && d.text.trim()) return { ...d, draft: true };
  if (S.aiNotes[nk]) return S.aiNotes[nk]; if (S.aiTr[nk]) return S.aiTr[nk];
  const src = sourceNote(key); if (src) return { pending: true, failed: failed[nk], from: src.lang, text: src.text };
  return null;
}
async function ensureNote(key) {
  const nk = noteKey(key); if (S.aiNotes[nk] || S.aiTr[nk] || failed[nk]) return; const src = sourceNote(key); if (!src) return;
  if (pending[nk]) return pending[nk];
  pending[nk] = (async () => {
    try {
      const lang = C.LANGS[C.lang()].ai, sys = `You are a professional translator of WHO public health documents. Translate the user's Markdown text from ${C.LANGS[src.lang].ai} into ${lang}.
Translate everything, including headings and table contents. Keep the Markdown structure, numbers, percentages and item IDs in square brackets (e.g. [ERM_01]) exactly as they are. Output only the translated Markdown, with no comments and no code block.`;
      const text = cleanAI(await C.callAI(sys, src.text));
      S.aiTr[nk] = { text, provider: src.provider, model: src.model, at: src.at, translatedFrom: src.lang, translatedBy: S.aiSettings.model };
    } catch (e) { failed[nk] = e.message || String(e); console.warn('CLEAR+ translation failed:', e.message); }
    finally { delete pending[nk]; }
  })();
  return pending[nk];
}
/* translate every missing note the given scopes need (used before exports) */
async function ensureNotes(keys, onStep) { const todo = [...new Set(keys)].filter(k => { const n = aiNoteFor(k); return n && n.pending && !n.failed; });
  for (let i = 0; i < todo.length; i++) { if (onStep) onStep(i, todo.length); await ensureNote(todo[i]); } }
const sortedRegions = () => [...new Set(S.latest.map(e => (S.ous[e.orgUnit] || {}).region?.id).filter(Boolean))].sort((a, b) => S.regions[a].localeCompare(S.regions[b]));
function bookletScopes() {
  const t = curTemplate();
  if (t.scope === 'fac') return facilityEvents().filter(e => S.latest.includes(e)).map(e => ({ sc: { kind: 'facility', event: e.event }, t }));
  return [{ sc: { kind: 'national' }, t }].concat(sortedRegions().filter(id => !S.view.region || id === S.view.region).map(id => ({ sc: { kind: 'region', id }, t })));
}
/* Full report: cover + national part + one part per region (+ optional facility annex). */
function fullScopes(o) {
  const nat = allTemplates().find(x => x.id === o.national) || C.TEMPLATES[0], reg = allTemplates().find(x => x.id === o.regional) || C.TEMPLATES[0];
  const regs = sortedRegions(), items = [{ cover: true }]; let n = 1;
  items.push({ sc: { kind: 'national' }, t: nat, part: L('National overview'), partNo: L('Part {n}', { n: n++ }), first: true });
  regs.forEach(id => items.push({ sc: { kind: 'region', id }, t: reg, part: L('Region: {name}', { name: S.regions[id] }), partNo: L('Part {n}', { n: n++ }) }));
  if (o.facilities) { const ft = allTemplates().find(x => x.id === o.facilities);
    if (ft) S.latest.slice().sort((a, b) => (S.ous[a.orgUnit]?.region?.name || '').localeCompare(S.ous[b.orgUnit]?.region?.name || '') || ouName(a.orgUnit).localeCompare(ouName(b.orgUnit)))
      .forEach((e, i) => items.push({ sc: { kind: 'facility', event: e.event }, t: ft, part: L('Facility: {name} ({region})', { name: ouName(e.orgUnit), region: S.ous[e.orgUnit]?.region?.name || '' }), partNo: i === 0 ? ANNEX() : '', annex: true })); }
  items[0].contents = items.slice(1).filter(x => x.partNo).map(x => ({ no: x.partNo, title: x.annex ? L('Facility reports ({n})', { n: S.latest.length }) : x.part, tpl: x.t.name }));
  return items;
}
function renderCover(item) {
  const R = S.latest.map(e => S.results[e.event]), a = C.avg(R.map(r => r.overall.score));
  return `<div class="report cover"><section class="blk" data-word="cover"><div class="cover-in">
    <div class="rep-org">${esc(L(S.theme.orgName))}</div><h1>${esc(L(S.theme.reportTitle))}</h1>
    <div class="cover-sub">${esc(L('Full report — national and subnational levels'))}</div><div class="muted">${esc(new Date().toISOString().slice(0, 10))} · ${esc(L('{n} facilities assessed in {r} regions · average readiness {avg}', { n: R.length, r: sortedRegions().length, avg: C.pct(a) }))}</div>
    <h3>${esc(L('Contents'))}</h3><ol class="toc">${item.contents.map(c => `<li><b>${esc(c.no)}</b> — ${esc(c.title)} <span class="muted small">(${esc(c.tpl)})</span></li>`).join('')}</ol></div></section></div>`;
}
function openFullDialog() {
  let dlg = $('#full-dlg'); if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'full-dlg'; document.body.appendChild(dlg); }
  const agg = allTemplates().filter(t => t.scope !== 'fac'), fac = allTemplates().filter(t => t.scope === 'fac'), cur = curTemplate();
  const opt = (l, v) => l.map(t => `<option value="${esc(t.id)}" ${t.id === v ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const f = S.view.full || { national: cur.scope !== 'fac' ? cur.id : 'policy-brief', regional: 'province-review', facilities: '' };
  dlg.innerHTML = `<h3>${esc(L('Full report: national and subnational levels'))}</h3><p class="small muted">${esc(L('One document: cover and contents, the national report, then one report per region ({n} regions with assessments). Saved AI recommendations for each level are included.', { n: sortedRegions().length }))}</p>
    <div class="form"><label>${esc(L('National part'))}<select id="fr-nat">${opt(agg, f.national)}</select></label><label>${esc(L('Each region'))}<select id="fr-reg">${opt(agg, f.regional)}</select></label>
    <label>${esc(L('Facility annex'))}<select id="fr-fac"><option value="">${esc(L('No facility annex'))}</option>${opt(fac, f.facilities)}</select></label></div>
    <div class="dlg-a"><button class="btn secondary" data-fr="cancel">${esc(L('Cancel'))}</button><button class="btn" data-fr="pdf">${esc(L('Create PDF'))}</button><button class="btn" data-fr="docx">${esc(L('Create Word'))}</button></div>`;
  dlg.onclick = e => { const b = e.target.closest('[data-fr]'); if (!b) return; if (b.dataset.fr === 'cancel') return dlg.close();
    S.view.full = { national: $('#fr-nat').value, regional: $('#fr-reg').value, facilities: $('#fr-fac').value }; C.saveView(); dlg.close();
    C.exporter.run(b.dataset.fr + '-full'); };
  dlg.showModal();
}

// ------------------------------------------------------------------ report view
/* loads map data the first time a map is on screen, then redraws */
function loadMap(el, redraw) {
  if (!el || !el.querySelector('.cmap')) return; const sub = !!S.levels.sub && (currentScope().kind !== 'national' || S.mapSettings.borderLevels.includes(3));
  if (S.geoReady.points && S.geoReady.region && (!sub || S.geoReady.sub)) return;
  C.ensureGeo(sub).then(() => { if (el.isConnected) redraw(); });
}
function renderReports() {
  if (!S.cfg) return show('settings');
  const t = curTemplate(), sc = currentScope();
  if (sc.kind === 'facility' && sc.event && !S.results[sc.event]) { /* older assessment: load its answers first */
    $app().innerHTML = `<div class="loading">${esc(L('Loading assessment…'))}</div>`;
    C.ensureValues(S.events.filter(e => e.event === sc.event)).then(() => { if (!S.results[sc.event]) throw new Error(L('No assessment selected.')); }).catch(e => { S.view.facilityEvent = ''; console.warn('CLEAR+: assessment not loaded:', e.message); })
      .then(() => { const v = $('#tabs button.active'); if (!v || v.dataset.view === 'reports') renderReports(); }); return; }
  const groups = {}; allTemplates().forEach(x => { const g = audLabel(x); (groups[g] = groups[g] || []).push(x); });
  const regs = Object.entries(S.regions).sort((a, b) => a[1].localeCompare(b[1]));
  const evs = facilityEvents();
  $app().innerHTML = `<div class="toolbar no-print">
    <label>${esc(L('Report'))}<select id="f-tpl">${Object.entries(groups).map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(x => `<option value="${esc(x.id)}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
    ${t.scope === 'fac' ? '' : `<label>${esc(L('Level'))}<select id="f-scope"><option value="national" ${sc.kind === 'national' ? 'selected' : ''}>${esc(L('National'))}</option><option value="region" ${sc.kind === 'region' ? 'selected' : ''}>${esc(L('Region / province'))}</option></select></label>`}
    <label>${esc(L('Region'))}<select id="f-region"><option value="">${esc(L(t.scope === 'fac' ? 'All regions' : 'Choose…'))}</option>${regs.map(([id, n]) => `<option value="${id}" ${S.view.region === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    ${t.scope === 'fac' ? `<label>${esc(L('Facility assessment'))}<select id="f-ev">${evs.map(e => `<option value="${e.event}" ${e.event === sc.event ? 'selected' : ''}>${esc(ouName(e.orgUnit))} — ${esc((e.occurredAt || '').slice(0, 10))}</option>`).join('')}</select></label>` : ''}
    <label>${esc(L('Facility type'))}<select id="f-type"><option value="">${esc(L('All'))}</option><option value="HOSP" ${S.view.type === 'HOSP' ? 'selected' : ''}>${esc(L('Hospitals'))}</option><option value="PHC" ${S.view.type === 'PHC' ? 'selected' : ''}>${esc(L('Primary care'))}</option></select></label>
    <span class="tb-actions"><button class="btn secondary" id="b-print">${esc(L('Print'))}</button>
    <details class="menu" id="m-export"><summary class="btn">${esc(L('Export'))} ▾</summary><div class="menu-list">
      <button data-export="pdf-view">${esc(L('PDF · this report'))}</button><button data-export="pdf-booklet">${esc(L(t.scope === 'fac' ? 'PDF · booklet (all facilities)' : 'PDF · booklet (national + each region)'))}</button>
      <button data-export="docx-view">${esc(L('Word · this report'))}</button><button data-export="docx-booklet">${esc(L('Word · booklet'))}</button>
      <button id="b-full" class="menu-strong">${esc(L('Full report · national + regions…'))}</button></div></details>
    ${C.isAdmin() ? `<button class="btn secondary" id="b-tpl">${esc(L('Templates'))}</button>` : ''}</span></div>
    <div class="tpl-desc no-print muted small">${esc(t.description || '')} <b>${esc(audLabel(t))}</b> · ${esc(L('{n} assessments · {f} facilities', { n: S.events.length, f: Object.keys(S.ous).length }))}${S.truncated ? ' · ' + esc(L('Only the {n} most recent assessments are loaded.', { n: S.events.length })) : ''}</div>
    <main id="report">${S.events.length ? renderScope(sc, t) : `<div class="empty">${esc(L('No CLEAR+ assessments yet. Enter them in the Capture app.'))}</div>`}</main>
    ${S.events.length ? aiPanel(sc, t) : ''}`;
  C.map.drawAll($('#report')); loadMap($('#report'), renderNoteBlocks);
  $('#f-tpl').onchange = e => { S.view.template = e.target.value; const nt = curTemplate(); if (nt.defaultScope === 'region') { S.view.scope = 'region'; if (!S.view.region) S.view.region = Object.keys(S.regions)[0] || ''; } C.saveView(); renderReports(); };
  const fs = $('#f-scope'); if (fs) fs.onchange = e => { S.view.scope = e.target.value; if (S.view.scope === 'region' && !S.view.region) S.view.region = regs[0] ? regs[0][0] : ''; C.saveView(); renderReports(); };
  $('#f-region').onchange = e => { S.view.region = e.target.value; if (t.scope !== 'fac') S.view.scope = e.target.value ? 'region' : 'national'; C.saveView(); renderReports(); };
  const fe = $('#f-ev'); if (fe) fe.onchange = e => { S.view.facilityEvent = e.target.value; C.saveView(); renderReports(); };
  $('#f-type').onchange = e => { S.view.type = e.target.value; C.saveView(); renderReports(); };
  $('#b-print').onclick = () => window.print();
  $('#b-full').onclick = () => { $('#m-export').open = false; openFullDialog(); };
  if ($('#b-tpl')) $('#b-tpl').onclick = () => openEditor();
  document.querySelectorAll('[data-goto]').forEach(a => a.onclick = ev => { ev.preventDefault(); const fac = allTemplates().find(x => x.scope === 'fac'); S.view.template = fac.id; S.view.facilityEvent = a.dataset.goto; C.saveView(); renderReports(); window.scrollTo(0, 0); });
  bindAi(sc, t);
  const k = context(sc, t).key, n = aiNoteFor(k);
  if (n && n.pending && !n.failed) ensureNote(k).then(() => { if (document.getElementById('report') && context(currentScope(), curTemplate()).key === k) renderReports(); });
}

// ------------------------------------------------------------------ AI panel
/* AI answer language: explicit setting, or the interface language when set to “auto”. */
const aiLang = () => C.LANGS[C.lang()].ai;
function aiSummary(sc) {
  const ctx = context(sc, curTemplate()), r1 = x => C.round(x);
  if (sc.kind === 'facility') { const r = ctx.F;
    return { level: 'facility', facilityType: (S.cfg.optionLabels.FAC_TYPE || {})[r.v.FAC_TYPE] || null, region: (S.ous[r.ev.orgUnit] || {}).region?.name, assessmentDate: (r.ev.occurredAt || '').slice(0, 10),
      overall: { score: r1(r.overall.score), band: r.overall.band?.label, confidence: r1(r.overall.confidence * 100) }, modules: r.modules.map(m => ({ module: m.name, score: r1(m.score), dontKnow: m.dk })),
      redFlags: r.flags.map(f => `${f.id}: ${f.text}`), priorityHazards: r.priority.map(p => ({ hazard: p.label, likelihood: p.lik, impact: p.imp, readiness: r1(p.readiness), risk: p.risk, peakMonths: p.peak })),
      indicators: Object.fromEntries(Object.entries(r.indicators).map(([k, v]) => [k, typeof v === 'number' ? r1(v) : v])),
      topActions: r.actions.slice(0, 20).map(a => ({ id: a.id, answer: a.answer, action: a.text, cost: a.cost, owner: a.owner, horizon: a.horizon })) };
  }
  const R = ctx.R, ib = Object.fromEntries(S.cfg.items.map(i => [i.id, i]));
  const gaps = {}, flags = {}, hz = {};
  R.forEach(r => { r.actions.forEach(a => { if (a.answer === 'LOW') gaps[a.id] = (gaps[a.id] || 0) + 1; }); r.flags.forEach(f => flags[f.id] = (flags[f.id] || 0) + 1);
    r.priority.forEach(p => { if (p.group) { (hz[p.group] = hz[p.group] || []).push(p.priority); } }); });
  return { level: sc.kind, area: ctx.scopeName, facilityType: ctx.typeLabel || 'all', facilitiesAssessed: R.length, facilitiesInScope: ctx.nFacilities, averageScore: r1(C.avg(R.map(r => r.overall.score))),
    bands: S.cfg.scoring.bands.map(b => ({ band: b.label, facilities: R.filter(r => r.overall.band?.code === b.code).length })),
    modules: S.cfg.modules.map(m => ({ module: m.name, average: r1(C.avg(R.map(r => (r.modules.find(x => x.code === m.code) || {}).score))) })).filter(x => x.average != null),
    topGaps: Object.entries(gaps).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([id, n]) => ({ id, target: ib[id]?.target, facilitiesLow: n, owner: S.cfg.owner[ib[id]?.owner] })),
    redFlags: Object.entries(flags).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, facilities: n, text: ib[id]?.target || id })),
    priorityHazards: Object.entries(hz).map(([g, v]) => ({ hazard: S.cfg.hazardGroups[g], facilities: v.length, averagePriority: r1(C.avg(v)) })) };
}
function renderNoteBlocks() { const r = document.getElementById('report'); if (!r) return; const sc = currentScope(), t = curTemplate(); const y = window.scrollY; r.innerHTML = renderScope(sc, t); C.map.drawAll(r); window.scrollTo(0, y); }
function cleanAI(t) { return String(t || '').replace(/^```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/i, '$1').replace(/<think>[\s\S]*?<\/think>/gi, '').trim(); }
const baseKeyOf = (sc, t) => context(sc, t).key;
function aiPanel(sc, t) {
  const p = C.PROVIDERS[S.aiSettings.provider] || C.PROVIDERS.openai, n0 = aiNoteFor(context(sc, t).key), n = n0 && !n0.pending ? n0 : null, tr = !!(n && n.translatedFrom && !n.reviewedAt);
  return `<section class="card no-print ai-panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(L('AI-assisted recommendations'))} · ${esc(scopeName(sc))}</h3>
    <span class="small muted">${esc(p.label)} · ${esc(S.aiSettings.model || L('model not set'))} · ${esc(L(aiLang()))} · ${esc(L('audience: {a}', { a: audLabel(t) }))}</span></div>
    <div class="row" style="margin:8px 0"><input id="ai-extra" style="flex:1" placeholder="${esc(L('Optional instruction, e.g. focus on heat and water for the 2027 budget'))}">
    <button class="btn" id="ai-run">${esc(L('Generate'))}</button><button class="btn secondary" id="ai-save" ${n ? '' : 'disabled'}${C.isAdmin() ? '' : ' hidden'}>${esc(L(tr ? 'Approve and save translation' : 'Save to report'))}</button><button class="btn secondary" id="ai-data">${esc(L('Show data sent'))}</button></div>
    <div class="small muted">${esc(L('Only the computed summary leaves DHIS2 (no respondent names). Saved text appears in the “AI-assisted recommendations” block of any report for this scope and is exported with it.'))}${C.isAdmin() ? '' : ' ' + esc(L('Only CLEAR+ administrators can save recommendations for all users.'))}</div>
    ${tr ? `<div class="notice" id="ai-tr" style="margin-top:8px">${esc(L('Machine translation, not reviewed. Compare it with the original and correct it before approving. Until it is approved, it is not stored for other users.'))}<details><summary>${esc(L('Show the original'))}</summary><div class="md">${C.md((S.aiNotes[noteKey(baseKeyOf(sc, t), n.translatedFrom)] || {}).text || '')}</div></details></div>` : ''}
    <div class="ai-tabs"><button class="on" data-aitab="preview">${esc(L('Preview'))}</button><button data-aitab="edit">${esc(L('Edit Markdown'))}</button></div>
    <div class="md ai-preview" id="ai-prev">${n ? C.md(n.text) : `<p class="muted">${esc(L('Generated recommendations appear here, formatted.'))}</p>`}</div>
    <textarea class="ai-out" id="ai-out" rows="14" hidden placeholder="${esc(L('Markdown text. Edit before saving.'))}">${esc(n ? n.text : '')}</textarea></section>`;
}
function bindAi(sc, t) {
  if (!$('#ai-run')) return;
  const out = $('#ai-out'), save = $('#ai-save'), prev = $('#ai-prev'), baseKey = baseKeyOf(sc, t), key = noteKey(baseKey), cur = aiNoteFor(baseKey);
  let tr = cur && !cur.pending && cur.translatedFrom ? { translatedFrom: cur.translatedFrom, translatedBy: cur.translatedBy, provider: cur.provider, model: cur.model } : null; /* set while the text is a translation */
  const refresh = () => { prev.innerHTML = out.value.trim() ? C.md(out.value) : `<p class="muted">${esc(L('Nothing yet.'))}</p>`; };
  const tab = which => { document.querySelectorAll('[data-aitab]').forEach(b => b.classList.toggle('on', b.dataset.aitab === which)); out.hidden = which !== 'edit'; prev.hidden = which === 'edit'; if (which !== 'edit') refresh(); };
  document.querySelectorAll('[data-aitab]').forEach(b => b.onclick = () => tab(b.dataset.aitab));
  const note = () => ({ text: out.value.trim(), provider: (C.PROVIDERS[S.aiSettings.provider] || {}).label, model: S.aiSettings.model, at: new Date().toISOString(), ...(tr || {}) });
  const draft = () => { S.aiDraft[key] = { ...note(), text: out.value }; };
  out.oninput = () => { save.disabled = !out.value.trim(); draft(); };
  $('#ai-data').onclick = () => { out.value = ''; tab('preview'); prev.innerHTML = `<pre class="md-pre">${esc(JSON.stringify(aiSummary(sc), null, 1))}</pre>`; save.disabled = true; };
  $('#ai-run').onclick = async () => {
    const btn = $('#ai-run'); btn.disabled = true; out.value = ''; tab('preview'); prev.innerHTML = `<p class="muted">${esc(L('Generating…'))}</p>`;
    try {
      const sys = C.SYSTEM_PROMPT.replace('{audience}', ((t.builtin ? (C.TEMPLATES_SRC.find(x => x.id === t.id) || t).audience : t.audience) || 'health managers') + (sc.kind === 'facility' ? ' (facility team)' : sc.kind === 'region' ? ' (regional directorate)' : ' (national level)'));
      const extra = $('#ai-extra').value;
      out.value = await C.callAI(sys + `\nWrite the ENTIRE answer in ${aiLang()}, including all headings and table text, even though the data below is partly in English. Keep item IDs in square brackets (e.g. [ERM_01]) unchanged.`,
        `Language of the answer: ${aiLang()}.${extra ? ' Additional instruction: ' + extra : ''}\n\nCLEAR+ results (JSON):\n${JSON.stringify(aiSummary(sc))}`);
      out.value = cleanAI(out.value); tr = null; if ($('#ai-tr')) $('#ai-tr').remove(); save.textContent = L('Save to report'); refresh(); draft(); save.disabled = false; renderNoteBlocks();
    } catch (e) { out.value = ''; prev.innerHTML = `<div class="notice">${esc(L('AI request failed: {error}', { error: e.message }))}${e.body ? '<br><code>' + esc(JSON.stringify(e.body).slice(0, 600)) + '</code>' : ''}</div>`; save.disabled = true; }
    btn.disabled = false;
  };
  save.onclick = async () => {
    const before = clone(S.aiNotes);
    try { S.aiNotes[key] = tr ? { ...note(), reviewedAt: new Date().toISOString() } : note();
      /* new text: versions in other languages are out of date, so drop them. An approved translation leaves the original in place. */
      if (!tr) LKEYS().forEach(l => { const k = noteKey(baseKey, l); if (k !== key) { delete S.aiNotes[k]; delete S.aiTr[k]; delete failed[k]; } });
      await C.dsPut('ai-notes', S.aiNotes); delete S.aiDraft[key]; delete S.aiTr[key]; renderReports(); }
    catch (e) { S.aiNotes = before; out.value += '\n\n' + L('Save failed: {error}', { error: e.message }); }
  };
}

// ------------------------------------------------------------------ template editor
let work = null, sel = null;
function openEditor() {
  work = clone(S.templates || []); sel = S.view.template;
  let dlg = $('#tpl-dlg');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'tpl-dlg'; dlg.className = 'wide'; document.body.appendChild(dlg); bindEditor(dlg); }
  drawEditor(); dlg.showModal();
}
const edList = () => C.TEMPLATES.concat(work);
const edCur = () => edList().find(t => t.id === sel) || edList()[0];
function paramInput(p, b, i, dis) {
  const v = b[p.key] ?? '', opt = (val, l) => `<option value="${esc(val)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`;
  if (p.type === 'metric') return `<label class="in">${esc(L(p.label))}<select data-f="${p.key}" data-i="${i}"${dis}>${C.metricOptions().map(([k, l]) => opt(k, l)).join('')}</select></label>`;
  if (p.type === 'horizon') return `<label class="in">${esc(L(p.label))}<select data-f="${p.key}" data-i="${i}"${dis}>${opt('', L('All'))}${['Immediate', 'Short term', 'Investment', 'System ask'].map(h => opt(h, L(h))).join('')}</select></label>`;
  if (p.type === 'owner') return `<label class="in">${esc(L(p.label))}<select data-f="${p.key}" data-i="${i}"${dis}>${opt('', L('District and national'))}${opt('D', L('District / province'))}${opt('N', L('National'))}</select></label>`;
  if (p.type === 'textarea') return `<label class="in">${esc(L(p.label))}<textarea rows="3" data-f="${p.key}" data-i="${i}"${dis}>${esc(v)}</textarea></label>`;
  return `<label class="in">${esc(L(p.label))}<input type="number" min="1" data-f="${p.key}" data-i="${i}" value="${esc(v)}"${dis}></label>`;
}
function drawEditor() {
  const dlg = $('#tpl-dlg'), t = edCur(), ro = !!t.builtin, dis = ro ? ' disabled' : '', kind = t.scope || 'agg';
  const groups = {}; edList().forEach(x => { const g = audLabel(x); (groups[g] = groups[g] || []).push(x); });
  const lib = {}; Object.entries(C.blocks).filter(([, d]) => d.scopes.includes(kind)).forEach(([k, d]) => (lib[L(d.group)] = lib[L(d.group)] || []).push([k, d]));
  dlg.innerHTML = `<h3>${esc(L('Report templates'))}</h3><div class="tpl-wrap"><aside class="tpl-list">${Object.entries(groups).map(([g, l]) => `<div class="tpl-g">${esc(g)}</div>${l.map(x => `<button class="tpl-i${x.id === t.id ? ' on' : ''}" data-pick="${esc(x.id)}">${esc(x.name)}</button>`).join('')}`).join('')}
    <div class="tpl-acts"><button class="btn secondary" data-act="new-agg">${esc(L('New aggregate'))}</button><button class="btn secondary" data-act="new-fac">${esc(L('New facility'))}</button><button class="btn secondary" data-act="import">${esc(L('Import JSON'))}</button></div></aside>
    <section class="tpl-main"><div class="tpl-head">${ro ? `<div><b>${esc(t.name)}</b> <span class="pill">${esc(L('built-in'))} · ${esc(audLabel(t))}</span><p class="muted small">${esc(t.description)}</p></div>` :
      `<div class="row"><label>${esc(L('Name'))}<input id="tpl-name" value="${esc(t.name)}"></label><label>${esc(L('Audience'))}<select id="tpl-aud">${['Policy makers', 'Operational', 'Province', 'Facility', 'Technical', 'Custom'].map(a => `<option value="${a}" ${t.audience === a ? 'selected' : ''}>${esc(L(a))}</option>`).join('')}</select></label>
       <span class="pill">${esc(L(kind === 'fac' ? 'Facility report' : 'Aggregate report (national / region)'))}</span><label class="chk"><input type="checkbox" id="tpl-ai" ${t.aiAuto !== false ? 'checked' : ''}> ${esc(L('Add saved AI recommendations automatically'))}</label></div><label>${esc(L('Description'))}<input id="tpl-desc" value="${esc(t.description || '')}" style="width:100%"></label>`}
    <div class="row"><button class="btn secondary" data-act="copy">${esc(L(ro ? 'Copy to customise' : 'Duplicate'))}</button><button class="btn secondary" data-act="export">${esc(L('Export JSON'))}</button>${ro ? '' : `<button class="btn secondary" data-act="delete">${esc(L('Delete'))}</button>`}</div></div>
    <table class="tpl-blocks"><thead><tr><th>#</th><th>${esc(L('Block'))}</th><th>${esc(L('Width'))}</th><th>${esc(L('New page'))}</th><th>${esc(L('Title and options'))}</th><th></th></tr></thead><tbody>
    ${t.blocks.map((b, i) => { const d = C.blocks[b.t] || { label: b.t + ' (?)', params: [] };
      return `<tr><td>${i + 1}</td><td><b>${esc(L(d.label))}</b><div class="muted small">${esc(L(d.group || ''))}</div></td>
      <td><select data-f="w" data-i="${i}"${dis}><option value="full" ${b.w !== 'half' ? 'selected' : ''}>${esc(L('Full'))}</option><option value="half" ${b.w === 'half' ? 'selected' : ''}>${esc(L('Half'))}</option></select></td>
      <td><input type="checkbox" data-f="pb" data-i="${i}" ${b.pb ? 'checked' : ''}${dis}></td>
      <td class="tpl-opts"><input data-f="title" data-i="${i}" placeholder="${esc(L('Title (optional)'))}" value="${esc(b.title || '')}"${dis}>${(d.params || []).map(p => paramInput(p, b, i, dis)).join('')}</td>
      <td class="tpl-mv">${ro ? '' : `<button class="btn sm" data-mv="-1" data-i="${i}">↑</button><button class="btn sm" data-mv="1" data-i="${i}">↓</button><button class="btn sm" data-del="${i}">✕</button>`}</td></tr>`; }).join('')}</tbody></table>
    ${ro ? `<p class="small muted">${esc(L('Built-in templates are read-only. Use “Copy to customise”, then add, remove, reorder and configure blocks.'))}</p>` :
      `<div class="row"><select id="tpl-new">${Object.entries(lib).map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(([k, d]) => `<option value="${k}">${esc(L(d.label))}</option>`).join('')}</optgroup>`).join('')}</select><button class="btn secondary" data-act="add">${esc(L('Add block'))}</button></div>`}
    <textarea id="tpl-json" hidden rows="6" style="width:100%" placeholder="${esc(L('Paste template JSON, then press Import JSON again'))}"></textarea></section></div>
    <div class="dlg-a"><span id="tpl-msg" class="muted small"></span><button class="btn secondary" data-act="cancel">${esc(L('Cancel'))}</button><button class="btn" data-act="save">${esc(L('Save templates'))}</button></div>`;
}
function bindEditor(dlg) {
  dlg.addEventListener('click', async e => {
    const x = e.target.closest('[data-pick],[data-act],[data-mv],[data-del]'); if (!x) return; const t = edCur();
    if (x.dataset.pick) { sel = x.dataset.pick; return drawEditor(); }
    if (x.dataset.mv) { const i = +x.dataset.i, j = i + +x.dataset.mv; if (j < 0 || j >= t.blocks.length) return; [t.blocks[i], t.blocks[j]] = [t.blocks[j], t.blocks[i]]; return drawEditor(); }
    if (x.dataset.del) { t.blocks.splice(+x.dataset.del, 1); return drawEditor(); }
    const a = x.dataset.act, msg = $('#tpl-msg');
    if (a === 'new-agg' || a === 'new-fac') { const n = { id: tid(), name: L('New template'), audience: 'Custom', scope: a === 'new-fac' ? 'fac' : 'agg', description: '', blocks: a === 'new-fac' ? [{ t: 'facilityHeader' }] : [{ t: 'header' }, { t: 'kpis' }] }; work.push(n); sel = n.id; drawEditor(); }
    if (a === 'copy') { const c = clone(t); c.id = tid(); delete c.builtin; c.name = t.name + ' ' + L(t.builtin ? '(custom)' : 'copy'); if (t.builtin) { const src = C.TEMPLATES_SRC.find(x => x.id === t.id); if (src) c.audience = src.audience; delete c.audienceLabel; } work.push(c); sel = c.id; drawEditor(); }
    if (a === 'delete') { work = work.filter(w => w.id !== t.id); sel = C.TEMPLATES[0].id; drawEditor(); }
    if (a === 'add') { t.blocks.push({ t: $('#tpl-new').value }); drawEditor(); }
    if (a === 'export') { const bl = new Blob([JSON.stringify({ ...clone(t), builtin: undefined }, null, 2)], { type: 'application/json' }); const l = document.createElement('a'); l.href = URL.createObjectURL(bl); l.download = 'clearplus-template-' + t.name.replace(/[^A-Za-z0-9]+/g, '-') + '.json'; l.click(); }
    if (a === 'import') { const ta = $('#tpl-json'); if (ta.hidden) { ta.hidden = false; msg.textContent = L('Paste JSON, then press Import JSON again.'); return; }
      try { const o = JSON.parse(ta.value); (Array.isArray(o) ? o : [o]).forEach(p => { if (!p.blocks) throw new Error(L('No “blocks”')); p.id = tid(); delete p.builtin; p.scope = p.scope || 'agg'; work.push(p); sel = p.id; }); drawEditor(); }
      catch (err) { msg.textContent = L('Import failed: {error}', { error: err.message }); } }
    if (a === 'cancel') dlg.close();
    if (a === 'save') { try { msg.textContent = L('Saving…'); await C.dsPut('templates', work); S.templates = work; S.view.template = sel; C.saveView(); dlg.close(); renderReports(); } catch (err) { msg.textContent = L('Save failed: {error}', { error: err.message }); } }
  });
  dlg.addEventListener('input', e => {
    const t = edCur(); if (t.builtin) return; const x = e.target;
    if (x.id === 'tpl-name') { t.name = x.value; return; } if (x.id === 'tpl-desc') { t.description = x.value; return; } if (x.id === 'tpl-aud') { t.audience = x.value; return; } if (x.id === 'tpl-ai') { t.aiAuto = x.checked; return; }
    const i = x.dataset.i, f = x.dataset.f; if (i == null || !f) return; const b = t.blocks[+i];
    if (x.type === 'checkbox') b[f] = x.checked; else if (x.type === 'number') b[f] = x.value ? +x.value : undefined; else b[f] = x.value || undefined;
  });
}

// ------------------------------------------------------------------ settings
function renderSettings() {
  if (!C.isAdmin()) return;
  const st = S.aiSettings || {}, cfg = S.cfgSrc, ms = S.mapSettings, th = S.theme, T = s => esc(L(s));
  const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  $app().innerHTML = `<div class="grid g2 settings" style="margin-top:16px">
  <div>
  <div class="card"><h3>${T('Language and translations')}</h3>
   <div class="form"><div class="row"><label>${T('Interface and report language')}${sel('lang-sel', Object.entries(C.LANGS).map(([k, l]) => [k, l.native]), C.lang())}</label></div>
   <p class="small muted">${T('Questions, answer options, form sections and the item wording used in reports are DHIS2 metadata translations: edit them in the Maintenance or Translations app. The same text then appears in the Capture form (for users whose database language is Arabic or French) and in these reports.')}</p>
   <p class="small muted">${T('Interface and report wording (headings, labels, sentences) is edited below. Changes are saved in the DHIS2 dataStore (clearplus/i18n-ar, i18n-fr) for all users and replace the built-in translation.')}</p>
   <div class="row"><button class="btn secondary" id="tr-open">${T('Edit interface translations')}</button><button class="btn secondary" id="tr-pull">${T('Download questionnaire translations (for the generator)')}</button></div>
   <div id="tr-pull-msg" class="small"></div>
   <p class="small muted">${T('Before re-running the metadata generator after a questionnaire change, download the questionnaire translations and save the file as i18n/dhis2_overrides.json, so translations edited in DHIS2 are kept.')}</p></div></div>
  <div class="card" style="margin-top:16px"><h3>${T('Map and look')}</h3>
   <div class="form">
    <label>${T('Basemap')}${sel('m-basemap', Object.entries(C.map.BASEMAPS).map(([k, b]) => [k, L(b.label)]), ms.basemap)}</label>
    <label>${T('Custom tile URL')} <span class="muted small">({z}/{x}/{y}, {s})</span><input id="m-url" dir="ltr" value="${esc(ms.customUrl)}" placeholder="https://…/{z}/{x}/{y}.png"></label>
    <label>${T('Custom attribution')}<input id="m-attr" value="${esc(ms.customAttribution)}"></label>
    <div class="row"><label>${T('Basemap opacity')}<input id="m-op" type="number" min="0.1" max="1" step="0.05" value="${esc(ms.opacity)}"></label><label>${T('Map height (px)')}<input id="m-h" type="number" min="200" step="20" value="${esc(ms.height)}"></label></div>
    <div class="row"><label>${T('Region border')}<input id="m-bc" type="color" value="${esc(ms.borderColor)}"></label><label>${T('width')}<input id="m-bw" type="number" step="0.1" min="0" value="${esc(ms.borderWidth)}"></label>
    <label class="chk"><input type="checkbox" id="m-l3" ${ms.borderLevels.includes(3) ? 'checked' : ''}> ${T('Show sub-area borders on national maps')}</label></div>
    <div class="row"><label>${T('Sub-area border')}<input id="m-sc" type="color" value="${esc(ms.subBorderColor)}"></label><label>${T('width')}<input id="m-sw" type="number" step="0.1" min="0" value="${esc(ms.subBorderWidth)}"></label></div>
    <div class="row"><label>${T('Area shading')}${sel('m-fill', [['score', L('By average score')], ['none', L('None (borders only)')]], ms.regionFill)}</label><label>${T('Shading opacity')}<input id="m-fo" type="number" min="0" max="1" step="0.05" value="${esc(ms.fillOpacity)}"></label></div>
    <div class="row"><label>${T('Facility point size')}<input id="m-ps" type="number" min="2" max="20" value="${esc(ms.pointSize)}"></label><label class="chk"><input type="checkbox" id="m-lab" ${ms.showLabels ? 'checked' : ''}> ${T('Area labels')}</label>
    <label class="chk"><input type="checkbox" id="m-un" ${ms.showUnassessed ? 'checked' : ''}> ${T('Show unassessed facilities')}</label></div>
    <h4>${T('Report look')}</h4>
    <p class="small muted">${T('Organisation line, title and footer are written in English here and translated through the interface translations.')}</p>
    <label>${T('Organisation line')}<input id="t-org" value="${esc(th.orgName)}"></label><label>${T('Report title')}<input id="t-title" value="${esc(th.reportTitle)}"></label><label>${T('Footer')}<input id="t-foot" value="${esc(th.footer)}"></label>
    <div class="row"><label>${T('Main colour')}<input id="t-acc" type="color" value="${esc(th.accent)}"></label><label>${T('Heading colour')}<input id="t-acc2" type="color" value="${esc(th.accent2)}"></label>
    <label>${T('Low')}<input id="t-low" type="color" value="${esc(th.bandColors.LOW)}"></label><label>${T('Developing')}<input id="t-dev" type="color" value="${esc(th.bandColors.DEV)}"></label><label>${T('Good')}<input id="t-good" type="color" value="${esc(th.bandColors.GOOD)}"></label><label>${T('Not assessed')}<input id="t-na" type="color" value="${esc(th.naColor)}"></label></div>
    <label>${T('Font')}${sel('t-font', C.FONTS.map(f => [f, f]), th.font)}</label>
    <div class="row"><button class="btn secondary" id="m-preview">${T('Preview')}</button><button class="btn" id="m-save">${T('Save for all users')}</button><button class="btn secondary" id="m-reset">${T('Reset to defaults')}</button></div><div id="m-msg" class="small"></div>
   </div><div id="m-prev" style="margin-top:12px"></div></div></div>
  <div>
  <div class="card"><h3>${T('AI provider')}</h3>
   <p class="small muted">${T('The API key is stored only in a DHIS2 route on the server (never returned to browsers). Calls go through /api/routes/…/run.')}</p>
   <div class="form"><label>${T('Provider')}${sel('ai-provider', Object.entries(C.PROVIDERS).map(([k, p]) => [k, L(p.label)]), st.provider)}</label>
   <label>${T('Endpoint URL')}<input id="ai-url" dir="ltr" value="${esc(st.url || (C.PROVIDERS[st.provider] || C.PROVIDERS.openai).url)}"></label>
   <label>${T('Model')}<input id="ai-model" dir="ltr" value="${esc(st.model || '')}" placeholder="${esc((C.PROVIDERS[st.provider] || {}).placeholder || '')}"></label>
   <label>${T('API key')} <span class="small muted">${T('(leave empty to keep the current key)')}</span><input id="ai-key" type="password" autocomplete="off" dir="ltr"></label>
   <div class="row"><label>${T('Temperature')}<input id="ai-temp" type="number" step="0.1" min="0" max="1" value="${esc(st.temperature ?? 0.2)}"></label>
   <label>${T('Call mode')}${sel('ai-mode', [['route', L('Through DHIS2 route (recommended)')], ['browser', L('Direct from browser (local LLM only)')]], st.mode || 'route')}</label></div>
   <div class="row"><button class="btn" id="ai-save-p">${T('Save provider')}</button><button class="btn secondary" id="ai-test">${T('Test connection')}</button></div><div id="ai-msg" class="small"></div>
   <div class="small muted">${T('Route')}: ${st.routeId ? esc(st.routeId) : T('not created')}${st.keySetAt ? ' · ' + T('key set') + ' ' + esc(st.keySetAt.slice(0, 10)) : ''}. ${T('A local LLM must be reachable from the DHIS2 server (see route.remote_servers_allowed in dhis.conf).')}</div></div></div>
  <div class="card" style="margin-top:16px"><h3>${T('Organisation unit levels')}</h3>
   <p class="small muted">${T('Choose which levels of this DHIS2 hierarchy are used as regions and sub-areas in reports and maps.')}</p>
   <div class="form"><div class="row"><label>${T('Regions')}<select id="ou-reg"></select></label><label>${T('Sub-areas')}<select id="ou-sub"></select></label></div>
   <div class="row"><button class="btn secondary" id="ou-save">${T('Save levels')}</button></div></div><div id="ou-msg" class="small"></div></div>
  <div class="card" style="margin-top:16px"><h3>${T('Access and security')}</h3>
   <p class="small muted">${T('Saved settings can be read by users of this app and changed only by the user group CLEARPLUS_ADMIN. The AI route can be used only by the groups CLEARPLUS_ADMIN and CLEARPLUS_VIEWER.')}</p>
   <div id="acc-msg" class="small">${T('Checking…')}</div><div class="row" style="margin-top:8px"><button class="btn secondary" id="acc-apply">${T('Apply access settings')}</button></div></div>
  <div class="card" style="margin-top:16px"><h3>${T('Questionnaire configuration')}</h3>
   <table><tr><td>${T('Version')}</td><td><b>${esc(cfg?.version || '–')}</b></td></tr><tr><td>${T('Rated items / context fields')}</td><td>${cfg ? cfg.items.length + ' / ' + cfg.context.length : '–'}</td></tr>
   <tr><td>${T('Red-flag items')}</td><td>${cfg ? cfg.items.filter(i => i.redFlag).length : '–'}</td></tr><tr><td>${T('Custom report templates')}</td><td>${(S.templates || []).length}</td></tr>
   <tr><td>${T('Data elements missing on server')}</td><td>${S.missing.length ? `<span class="neg">${S.missing.length}: ${esc(S.missing.slice(0, 8).join(', '))}</span>` : T('none')}</td></tr></table>
   <label>${T('Grid emission factor (kg CO₂/kWh)')}<input id="grid-ef" type="number" step="0.01" value="${esc(cfg?.indicators?.gridKgCO2PerKWh ?? '')}"></label>
   <p class="small muted">${T('After a questionnaire change: run the generator, import the metadata, then upload the new clearplus_config.json. The previous version is kept in clearplus/config-backup.')}</p>
   <div class="row"><input type="file" id="cfg-file" accept=".json"><button class="btn secondary" id="cfg-up">${T('Upload config')}</button><button class="btn secondary" id="cfg-dl">${T('Download current')}</button><button class="btn secondary" id="ind-save">${T('Save indicator settings')}</button></div><div id="cfg-msg" class="small"></div></div>
  </div></div>`;
  const msg = (id, t, ok) => { $('#' + id).innerHTML = `<span class="${ok ? 'pos' : 'neg'}">${esc(t)}</span>`; };
  const fillLevels = list => { const opts = (cur, none) => (none ? `<option value="">${T('None')}</option>` : '') + list.map(l => `<option value="${esc(l.level)}" ${l.level === cur ? 'selected' : ''}>${esc(l.level)} · ${esc(l.displayName)}</option>`).join('');
    if (!$('#ou-reg')) return; $('#ou-reg').innerHTML = opts(S.levels.region); $('#ou-sub').innerHTML = opts(S.levels.sub, true); };
  C.api('/organisationUnitLevels?fields=level,displayName&order=level:asc&paging=false').then(j => fillLevels(j.organisationUnitLevels || [])).catch(e => { if ($('#ou-msg')) msg('ou-msg', L('Could not read the levels: {error}', { error: e.message }), false); });
  $('#ou-save').onclick = async () => { const region = +$('#ou-reg').value, sub = $('#ou-sub').value ? +$('#ou-sub').value : null;
    try { if (!region) return; if (sub && sub <= region) throw new Error(L('Sub-areas must be below regions.'));
      const n = C.cleanLevels({ region, sub }); await C.dsPut('org-units', n); S.levels = n; if (S.cfg) await C.loadData(); C.saveView(); msg('ou-msg', L('Saved for all users.'), true); preview(); }
    catch (e) { msg('ou-msg', L('Save failed: {error}', { error: e.message }), false); } };
  const showAccess = r => { const el = $('#acc-msg'); if (!el) return; const l = [];
    if (r.missingGroups.length) l.push([0, L('User groups not found: {groups}. Import clearplus_user_groups.json, then apply the access settings.', { groups: r.missingGroups.join(', ') })]);
    if (r.open.length) l.push([0, L('Access needs correcting for: {names}.', { names: r.open.join(', ') })]);
    if (!l.length) l.push([1, L('Access is restricted as intended.')]);
    el.innerHTML = l.map(([ok, t]) => `<div class="${ok ? 'pos' : 'neg'}">${esc(t)}</div>`).join(''); };
  const accFail = e => { if ($('#acc-msg')) msg('acc-msg', L('Could not check access: {error}', { error: e.message }), false); };
  C.checkAccess().then(showAccess).catch(accFail);
  $('#acc-apply').onclick = async () => { const b = $('#acc-apply'); b.disabled = true; try { msg('acc-msg', L('Saving…'), true); showAccess(await C.applyAccess()); } catch (e) { accFail(e); } b.disabled = false; };
  $('#lang-sel').onchange = async e => { C.setLang(e.target.value); const ls = document.getElementById('lang-switch'); if (ls) ls.value = e.target.value; if (S.cfgSrc) { await C.localizeConfig(); C.recompute(); } renderSettings(); };
  $('#tr-open').onclick = () => openTranslations();
  $('#tr-pull').onclick = async () => {
    try { msg('tr-pull-msg', L('Reading translations from DHIS2…'), true); const c = S.cfgSrc, q = `filter=code:like:${encodeURIComponent(c.dePrefix)}&paging=false`, out = {};
      const add = list => (list || []).forEach(o => { if (o.translations && o.translations.length) out[o.id] = o.translations.map(t => ({ property: t.property, locale: t.locale, value: t.value })); });
      const [d, os, st, pr] = await Promise.all([C.api(`/dataElements?${q}&fields=id,translations`), C.api(`/optionSets?${q}&fields=options[id,translations]`),
        C.api(`/programStages/${c.stageId}?fields=id,translations,programStageSections[id,translations]`), C.api(`/programs/${c.programId}?fields=id,translations`)]);
      add(d.dataElements); (os.optionSets || []).forEach(x => add(x.options)); add([st, pr]); add(st.programStageSections);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })); a.download = 'dhis2_overrides.json'; a.click();
      msg('tr-pull-msg', L('{n} translated objects saved to dhis2_overrides.json.', { n: Object.keys(out).length }), true); }
    catch (e) { msg('tr-pull-msg', L('Save failed: {error}', { error: e.message }), false); } };
  const readLook = () => ({
    map: C.cleanMap({ ...S.mapSettings, basemap: $('#m-basemap').value, customUrl: $('#m-url').value.trim(), customAttribution: $('#m-attr').value.trim(), opacity: +$('#m-op').value, height: +$('#m-h').value,
      borderColor: $('#m-bc').value, borderWidth: +$('#m-bw').value, borderLevels: $('#m-l3').checked ? [2, 3] : [2], subBorderColor: $('#m-sc').value, subBorderWidth: +$('#m-sw').value,
      regionFill: $('#m-fill').value, fillOpacity: +$('#m-fo').value, pointSize: +$('#m-ps').value, showLabels: $('#m-lab').checked, showUnassessed: $('#m-un').checked }),
    theme: C.cleanTheme({ ...S.theme, orgName: $('#t-org').value, reportTitle: $('#t-title').value, footer: $('#t-foot').value, accent: $('#t-acc').value, accent2: $('#t-acc2').value, naColor: $('#t-na').value, font: $('#t-font').value,
      bandColors: { LOW: $('#t-low').value, DEV: $('#t-dev').value, GOOD: $('#t-good').value } }) });
  const urlBad = () => { const u = $('#m-url').value.trim(); return (u || $('#m-basemap').value === 'custom') && !C.tileUrl(u); };
  const preview = () => { const l = readLook(); S.mapSettings = l.map; S.theme = l.theme; C.applyTheme();
    if (!S.cfg || !S.events.length) return; $('#m-prev').innerHTML = renderScope({ kind: 'national' }, { name: L('Preview'), blocks: [{ t: 'map', height: 340 }] }); C.map.drawAll($('#m-prev')); loadMap($('#m-prev'), preview); };
  $('#m-preview').onclick = preview; ['m-basemap', 'm-fill', 'm-l3', 'm-lab', 'm-un'].forEach(id => $('#' + id).onchange = preview);
  $('#m-save').onclick = async () => { try { if (urlBad()) throw new Error(L('The custom tile URL must start with https:// and contain {z}, {x} and {y}.')); preview(); await C.dsPut('map-settings', S.mapSettings); await C.dsPut('theme', S.theme); msg('m-msg', L('Saved for all users.'), true); } catch (e) { msg('m-msg', L('Save failed: {error}', { error: e.message }), false); } };
  $('#m-reset').onclick = async () => { S.mapSettings = { ...C.DEFAULT_MAP }; S.theme = clone(C.DEFAULT_THEME); C.applyTheme(); renderSettings(); };
  setTimeout(preview, 50);
  const prov = $('#ai-provider');
  prov.onchange = () => { const p = C.PROVIDERS[prov.value]; $('#ai-url').value = p.url; $('#ai-model').placeholder = p.placeholder; };
  $('#ai-save-p').onclick = async () => {
    try { const n = { ...st, provider: prov.value, url: $('#ai-url').value.trim(), model: $('#ai-model').value.trim(), temperature: +$('#ai-temp').value, language: 'auto', mode: $('#ai-mode').value, v12: true };
      if (!C.PROVIDERS[n.provider] || !C.aiUrlOk(n.url)) throw new Error(L('The endpoint must be an https:// address (http:// only on a private network).'));
      if (n.mode === 'browser' && (n.provider !== 'local' || !C.isLocalUrl(n.url))) throw new Error(L('Direct browser mode only accepts an address on this computer or a private network.'));
      const key = $('#ai-key').value.trim(); if (n.mode === 'route') n.routeId = await C.saveRoute(n, key, st); if (key) n.keySetAt = new Date().toISOString();
      await C.dsPut('ai-settings', n); S.aiSettings = n; msg('ai-msg', L('Saved.'), true); }
    catch (e) { msg('ai-msg', L('Save failed: {error}', { error: e.message }), false); } };
  $('#ai-test').onclick = async () => { try { msg('ai-msg', L('Testing…'), true); const t = await C.callAI('Reply with the single word OK.', 'Connection test'); msg('ai-msg', L('Response: {text}', { text: t.slice(0, 120) }), true); }
    catch (e) { msg('ai-msg', L('Test failed: {error}', { error: e.message + (e.body ? ' ' + JSON.stringify(e.body).slice(0, 300) : '') }), false); } };
  /* Configuration is always read and written in its English source form (S.cfgSrc); the translated copy is rebuilt afterwards. */
  $('#cfg-dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.cfgSrc, null, 1)], { type: 'application/json' })); a.download = 'clearplus_config.json'; a.click(); };
  $('#cfg-up').onclick = async () => { const f = $('#cfg-file').files[0]; if (!f) return msg('cfg-msg', L('Choose a file first.'), false);
    try { const n = JSON.parse(await f.text()); if (!Array.isArray(n.items) || !n.programId || !n.scoring) throw new Error(L('Not a CLEAR+ config.'));
      if (S.cfgSrc) await C.dsPut('config-backup', S.cfgSrc); await C.dsPut('config', n); S.cfgSrc = n; await C.localizeConfig(); await C.loadData(); msg('cfg-msg', L('Configuration v{version} loaded ({n} items).', { version: n.version, n: n.items.length }), true); }
    catch (e) { msg('cfg-msg', L('Upload failed: {error}', { error: e.message }), false); } };
  $('#ind-save').onclick = async () => { try { const v = $('#grid-ef').value; S.cfgSrc.indicators.gridKgCO2PerKWh = v === '' ? null : +v; await C.dsPut('config', S.cfgSrc); await C.localizeConfig(); await C.loadData(); msg('cfg-msg', L('Saved.'), true); }
    catch (e) { msg('cfg-msg', L('Save failed: {error}', { error: e.message }), false); } };
}

// ------------------------------------------------------------------ interface translation editor (dataStore clearplus/i18n-<lang>)
let trLang = null, trWork = null;
function trKeys() {
  /* every English string the app knows: built-in dictionary keys + configuration vocabulary + strings seen in this session */
  const k = new Set([...Object.keys(C.builtinDict('fr')), ...Object.keys(C.builtinDict('ar')), ...C.i18n.used]);
  const c = S.cfgSrc; if (c) { c.modules.forEach(m => k.add(m.name)); [c.hazardGroups, c.components, c.cost, c.owner, c.recommendationTemplates].forEach(o => Object.values(o || {}).forEach(v => k.add(v)));
    c.scoring.bands.forEach(b => k.add(b.label)); c.scoring.riskBands.forEach(b => k.add(b.label)); }
  [S.theme.orgName, S.theme.reportTitle, S.theme.footer].forEach(x => x && k.add(x));
  return [...k].filter(x => x && x.trim()).sort((a, b) => a.localeCompare(b));
}
function openTranslations() {
  let dlg = $('#tr-dlg'); if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'tr-dlg'; dlg.className = 'wide'; document.body.appendChild(dlg); bindTranslations(dlg); }
  trLang = C.lang() === 'en' ? 'fr' : C.lang(); trWork = clone(C.i18n.overrides[trLang] || {}); drawTranslations(); dlg.showModal();
}
function drawTranslations(filter) {
  const dlg = $('#tr-dlg'), q = (filter ?? ($('#tr-q') || {}).value ?? '').toLowerCase(), only = $('#tr-only') && $('#tr-only').checked, B = C.builtinDict(trLang), keys = trKeys();
  const rows = keys.filter(k => { const v = trWork[k] ?? B[k] ?? ''; if (only && (trWork[k] || B[k])) return false; return !q || k.toLowerCase().includes(q) || v.toLowerCase().includes(q); });
  const done = keys.filter(k => trWork[k] || B[k]).length, dir = C.LANGS[trLang].dir;
  dlg.innerHTML = `<h3>${esc(L('Interface translations'))}</h3>
   <div class="row"><label>${esc(L('Language'))}<select id="tr-lang">${Object.entries(C.LANGS).filter(([k]) => k !== 'en').map(([k, l]) => `<option value="${k}" ${k === trLang ? 'selected' : ''}>${esc(l.native)}</option>`).join('')}</select></label>
   <label style="flex:1">${esc(L('Search'))}<input id="tr-q" value="${esc(q)}" placeholder="${esc(L('English or translated text'))}"></label>
   <label class="chk"><input type="checkbox" id="tr-only" ${only ? 'checked' : ''}> ${esc(L('Only missing'))}</label>
   <span class="small muted">${esc(L('{done} of {total} translated · {n} edited', { done, total: keys.length, n: Object.keys(trWork).length }))}</span></div>
   <p class="small muted">${esc(L('Keep placeholders such as {n} or {name} unchanged. An empty box uses the built-in translation (shown in grey).'))}</p>
   <div class="tr-wrap"><table class="tr-tbl"><thead><tr><th>English</th><th>${esc(C.LANGS[trLang].native)}</th><th></th></tr></thead><tbody>
   ${rows.slice(0, 400).map(k => `<tr><td class="small" dir="ltr">${esc(k)}</td><td><textarea rows="${k.length > 90 ? 3 : 1}" dir="${dir}" data-k="${esc(k)}" placeholder="${esc(B[k] || '')}" class="${trWork[k] ? 'edited' : ''}">${esc(trWork[k] || '')}</textarea></td>
     <td>${trWork[k] ? `<button class="btn sm" data-reset="${esc(k)}" title="${esc(L('Back to built-in'))}">↺</button>` : ''}</td></tr>`).join('')}
   ${rows.length > 400 ? `<tr><td colspan="3" class="muted small">${esc(L('{n} more — refine the search.', { n: rows.length - 400 }))}</td></tr>` : ''}</tbody></table></div>
   <div class="dlg-a"><span id="tr-msg" class="muted small"></span>
    <input type="file" id="tr-file" accept=".json" hidden><button class="btn secondary" data-tr="import">${esc(L('Import JSON'))}</button><button class="btn secondary" data-tr="export">${esc(L('Export JSON'))}</button>
    <button class="btn secondary" data-tr="cancel">${esc(L('Close'))}</button><button class="btn" data-tr="save">${esc(L('Save for all users'))}</button></div>`;
  const qi = $('#tr-q'); if (filter != null) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
}
function bindTranslations(dlg) {
  let tmr;
  dlg.addEventListener('input', e => {
    const x = e.target;
    if (x.id === 'tr-q') { clearTimeout(tmr); tmr = setTimeout(() => drawTranslations(x.value), 250); return; }
    if (x.dataset.k != null) { const v = x.value; if (v.trim()) trWork[x.dataset.k] = v; else delete trWork[x.dataset.k]; x.classList.toggle('edited', !!v.trim()); }
  });
  dlg.addEventListener('change', e => {
    if (e.target.id === 'tr-lang') { trLang = e.target.value; trWork = clone(C.i18n.overrides[trLang] || {}); drawTranslations(); }
    if (e.target.id === 'tr-only') drawTranslations();
    if (e.target.id === 'tr-file') { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const o = JSON.parse(t); const d = o[trLang] && typeof o[trLang] === 'object' ? o[trLang] : o;
      Object.entries(d).forEach(([k, v]) => { if (typeof v === 'string' && v.trim()) trWork[k] = v; }); drawTranslations(); $('#tr-msg').textContent = L('Imported — press Save to keep.'); })
      .catch(err => { $('#tr-msg').textContent = L('Import failed: {error}', { error: err.message }); }); }
  });
  dlg.addEventListener('click', async e => {
    const r = e.target.closest('[data-reset]'); if (r) { delete trWork[r.dataset.reset]; return drawTranslations(); }
    const b = e.target.closest('[data-tr]'); if (!b) return; const a = b.dataset.tr, m = $('#tr-msg');
    if (a === 'cancel') return dlg.close();
    if (a === 'import') return $('#tr-file').click();
    if (a === 'export') { const full = {}; trKeys().forEach(k => { full[k] = trWork[k] || C.builtinDict(trLang)[k] || ''; });
      const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([JSON.stringify(full, null, 1)], { type: 'application/json' })); l.download = `clearplus-i18n-${trLang}.json`; l.click(); return; }
    if (a === 'save') { try { m.textContent = L('Saving…'); await C.dsPut('i18n-' + trLang, trWork); C.i18n.overrides[trLang] = clone(trWork);
        if (trLang === C.lang() && S.cfgSrc) { await C.localizeConfig(); C.recompute(); }
        m.textContent = L('Saved for all users.'); } catch (err) { m.textContent = L('Save failed: {error}', { error: err.message }); } }
  });
}

// ------------------------------------------------------------------ shell
function show(view) {
  if (view === 'settings' && !C.isAdmin()) { if (S.cfg) view = 'reports'; else { $app().innerHTML = `<div class="empty">${esc(L('CLEAR+ is not configured yet. Ask a CLEAR+ administrator to load the configuration.'))}</div>`; return; } }
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  if (view === 'settings') renderSettings(); else renderReports();
}
/* DHIS2 2.41 has no global shell, so the app shows the standard DHIS2 header bar itself */
function headerBar() {
  const s = document.createElement('script'); s.src = 'lib/headerbar.js?v=1.2.1';
  s.onload = () => { document.documentElement.classList.add('in-shell'); window.CLRHeaderBar.mount($('#dhis2-header'), { baseUrl: new URL(S.base, location.href).href.replace(/\/$/, ''), apiVersion: S.version, appName: 'CLEAR+ Readiness' }); };
  s.onerror = () => console.warn('CLEAR+: header bar not loaded'); document.head.appendChild(s);
}
async function start() {
  /* DHIS2 2.42+ shows the app inside the global shell, which already has the header bar: hide the app name there */
  const inShell = window.self !== window.top; document.documentElement.classList.toggle('in-shell', inShell);
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => show(b.dataset.view));
  try { await C.boot(); if (!inShell && S.version && S.version < 42) headerBar(); $('#tabs [data-view="settings"]').hidden = !C.isAdmin(); bindLangSwitch(); if (!S.cfg) { show('settings'); if ($('#cfg-msg')) $('#cfg-msg').innerHTML = `<span class="neg">${esc(L('No configuration in dataStore clearplus/config. Upload one.'))}</span>`; return; } show('reports'); }
  catch (e) { $app().innerHTML = `<div class="empty">${esc(L('Could not start: {error}', { error: e.message }))}</div>`; console.error('CLEAR+ could not start:', e.message); }
}
/* quick language switch in the app's navigation row */
function bindLangSwitch() {
  const el = document.getElementById('lang-switch'); if (!el) return;
  el.innerHTML = Object.entries(C.LANGS).map(([k, l]) => `<option value="${k}" ${k === C.lang() ? 'selected' : ''}>${esc(l.native)}</option>`).join('');
  el.onchange = async () => { C.setLang(el.value); if (S.cfgSrc) { await C.localizeConfig(); C.recompute(); }
    const v = document.querySelector('#tabs button.active'); show(v ? v.dataset.view : 'reports'); };
}
C.ui = { renderScope, renderCover, fullScopes, aiNoteFor, ensureNote, ensureNotes, renderReports, bookletScopes, currentScope, scopeName, curTemplate, show };
start();
})();
