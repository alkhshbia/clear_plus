/* Report blocks and built-in templates. A template = ordered list of blocks {t, w:'full'|'half', pb, title, ...params}.
   Blocks declare the scopes they support: 'agg' (national or region) and/or 'fac' (one facility).
   Every visible string goes through L() (plain text) or H() (text with HTML placeholders) so it can be translated. */
(function () {
'use strict';
const C = window.CLR, S = C.S, esc = C.esc, pct = C.pct, num = C.num, avg = C.avg;
const L = (s, p) => C.t(s, p);
const H = (s, p) => C.th(s, p);
const bandColor = b => b ? ({ LOW: 'var(--low)', DEV: 'var(--dev)', GOOD: 'var(--good)' }[b.code]) : 'var(--na)';
const bandHex = b => b ? S.theme.bandColors[b.code] : S.theme.naColor;
const bar = s => `<div class="bar"><span style="width:${s == null ? 0 : Math.max(2, s)}%;background:${bandColor(C.bandOf(s))}"></span></div>`;
const bandTag = b => b ? `<span class="band ${esc(b.code)}">${esc(b.label)}</span>` : '<span class="muted">–</span>';
const riskTag = r => r ? `<span class="band ${r === 'Low' ? 'GOOD' : r === 'Medium' ? 'DEV' : 'LOW'}">${esc(L(r))}</span>` : '<span class="muted">–</span>';
const heat = s => { const b = C.bandOf(s); return `<td class="r" style="background:${b ? ({ LOW: 'var(--lowbg)', DEV: 'var(--devbg)', GOOD: 'var(--goodbg)' }[b.code]) : '#f4f5f7'}">${pct(s)}</td>`; };
const modName = c => (S.cfg.modules.find(m => m.code === c) || {}).name || c;
const bare = n => String(n || '').replace(/^\d+\.\s*/, '');
const ouName = id => (S.ous[id] || {}).name || id;
const itemBy = () => Object.fromEntries(S.cfg.items.map(i => [i.id, i]));
const ANS = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low', DK: "Don't know", NA: 'Not applicable' };
const ans = a => L(ANS[a] || a);
const card = (b, title, body, sub) => `<div class="card"><div class="card-h"><h3>${esc(b.title || title)}</h3>${sub ? `<span class="muted small">${esc(sub)}</span>` : ''}</div>${body}</div>`;
const tcard = (b, title, table, sub) => `<div class="card tbl-card"><div class="card-h"><h3>${esc(b.title || title)}</h3>${sub ? `<span class="muted small">${esc(sub)}</span>` : ''}</div>${table}</div>`;
const th = (s, r) => `<th${r ? ' class="r"' : ''}>${esc(L(s))}</th>`;
const none = (n, s) => `<tr><td colspan="${n}" class="muted">${esc(L(s || 'None'))}</td></tr>`;
const lim = (b, d) => +(b.n || d);
const metricOptions = () => [['overall', L('Overall readiness')], ...S.cfg.modules.filter(m => S.cfg.items.some(i => i.module === m.code)).map(m => ['mod:' + m.code, m.name]),
  ...Object.entries(S.cfg.hazardGroups).map(([k, l]) => ['haz:' + k, L('Readiness: {hazard}', { hazard: l })])];
function metricValue(r, metric) {
  if (!metric || metric === 'overall') return r.overall.score;
  if (metric.startsWith('mod:')) return (r.modules.find(m => m.code === metric.slice(4)) || {}).score;
  if (metric.startsWith('haz:')) { const g = metric.slice(4); const items = S.cfg.items.filter(i => i.hazards.includes(g) || (S.cfg.scoring.hazardReadinessIncludesALL && i.hazards.includes('ALL')));
    return C.scoreOf(items.filter(i => !((i.scope === 'HOSP' && r.kind === 'PHC') || (i.scope === 'PHC' && r.kind === 'HOSP'))), r.v).score; }
  return null;
}
const metricLabel = m => (metricOptions().find(x => x[0] === (m || 'overall')) || [0, L('Overall readiness')])[1];

const B = {};
// ------------------------------------------------------------------ common
B.header = { label: 'Report header', group: 'Layout', scopes: ['agg', 'fac'], word: 'text', render: (ctx, b) => `<div class="rep-h"><div class="rep-org">${esc(L(S.theme.orgName))}</div>
  <h1>${esc(b.title || L(S.theme.reportTitle))}</h1><div class="rep-sub">${esc(ctx.templateName)} · ${esc(ctx.scopeName)} · ${esc(new Date().toISOString().slice(0, 10))}${ctx.typeLabel ? ' · ' + esc(ctx.typeLabel) : ''}</div></div>` };
B.heading = { label: 'Section heading', group: 'Layout', scopes: ['agg', 'fac'], word: 'heading', render: (ctx, b) => `<div class="sec-h"><h2>${esc(b.title || L('Section'))}</h2></div>` };
B.text = { label: 'Commentary text', group: 'Layout', scopes: ['agg', 'fac'], word: 'text', params: [{ key: 'body', type: 'textarea', label: 'Text' }],
  render: (ctx, b) => `<div class="card">${b.title ? `<h3>${esc(b.title)}</h3>` : ''}<p class="prose">${esc(b.body || '').replace(/\n/g, '<br>')}</p></div>` };
B.aiNote = { label: 'AI-assisted recommendations (saved)', group: 'Recommendations', scopes: ['agg', 'fac'], word: 'text', render: (ctx, b) => {
  const n = C.ui ? C.ui.aiNoteFor(ctx.key) : S.aiNotes[ctx.key];
  if (n && n.pending) return `<div class="card ai-note"><div class="card-h"><h3>${esc(b.title || L('AI-assisted recommendations'))}</h3></div>
    <p class="muted">${esc(n.failed ? L('These recommendations exist only in {lang} and could not be translated automatically ({error}). Generate them again below the report.', { lang: L(C.LANGS[n.from].name), error: n.failed })
      : L('Translating the saved recommendations from {lang}…', { lang: L(C.LANGS[n.from].name) }))}</p></div>`;
  return `<div class="card ai-note"><div class="card-h"><h3>${esc(b.title || L('AI-assisted recommendations'))}</h3>${n ? `<span class="muted small">${esc(L(n.draft ? 'Unsaved draft by {provider} · {model} · {date} — requires technical review' : 'Draft by {provider} · {model} · {date} — requires technical review', { provider: n.provider, model: n.model, date: (n.at || '').slice(0, 10) }))}${n.translatedFrom ? ' · ' + esc(L(n.reviewedAt ? 'machine-translated from {lang}, reviewed' : 'machine-translated from {lang}, not reviewed', { lang: L((C.LANGS[n.translatedFrom] || C.LANGS.en).name) })) : ''}</span>` : ''}</div>
  ${n ? `<div class="md">${C.md(n.text)}</div>` : `<p class="muted">${esc(L('No AI recommendations saved for this scope yet. Generate them below the report and press “Save to report”.'))}</p>`}</div>`; } };
B.methodology = { label: 'Methodology note', group: 'Layout', scopes: ['agg', 'fac'], word: 'text', render: (ctx, b) => card(b, L('Methodology'),
  `<p class="prose small">${esc(L("Scores use the CLEAR+ standard (config v{version}). High = 2, Medium = 1, Low and Don't know = 0 points; Not applicable and blank answers are excluded. Score = points ÷ (2 × answered applicable items).", { version: S.cfg.version }))}
  ${esc(L('Bands: {bands}.', { bands: S.cfg.scoring.bands.map(x => `${x.label} ${x.min}–${Math.round(x.max)}%`).join(', ') }))} ${esc(L("Data confidence = share of answers that are not “Don't know”."))}
  ${esc(L('Hazard readiness uses items tagged to the hazard plus all-hazard core items; priority = likelihood × impact × (1 − readiness). Red flags are raised by a Low answer on critical items.'))}
  ${esc(L('Aggregates use the latest assessment of each facility. WASH service levels approximate the WHO/UNICEF JMP ladders.'))}</p>`) };

// ------------------------------------------------------------------ aggregate
B.findings = { label: 'Key findings (automatic)', group: 'Summary', scopes: ['agg'], word: 'text', render: (ctx, b) => {
  const R = ctx.R; if (!R.length) return card(b, L('Key findings'), `<p class="muted">${esc(L('No assessments in this scope.'))}</p>`);
  const a = avg(R.map(r => r.overall.score)), flagged = R.filter(r => r.flags.length).length;
  const mods = S.cfg.modules.map(m => ({ m, v: avg(R.map(r => (r.modules.find(x => x.code === m.code) || {}).score)) })).filter(x => x.v != null).sort((x, y) => x.v - y.v);
  const fc = {}; R.forEach(r => r.flags.forEach(f => { fc[f.id] = { n: (fc[f.id]?.n || 0) + 1, t: f.text }; }));
  const topF = Object.entries(fc).sort((x, y) => y[1].n - x[1].n)[0];
  const hz = {}; R.forEach(r => r.priority.forEach(p => { if (p.group && p.priority != null) (hz[p.group] = hz[p.group] || []).push(p.priority); }));
  const topH = Object.entries(hz).map(([g, v]) => [g, avg(v), v.length]).sort((x, y) => y[1] - x[1])[0];
  const lowN = R.filter(r => r.overall.band && r.overall.band.code === 'LOW').length;
  const conf = avg(R.map(r => r.overall.confidence)), bb = x => `<b>${esc(x)}</b>`;
  const items = [
    H('{n} facilities assessed ({share} of facilities in scope); average readiness {avg} — {band}.', { n: bb(R.length), share: pct(R.length / Math.max(1, ctx.nFacilities) * 100), avg: bb(pct(a)), band: esc(C.bandOf(a)?.label || '') }),
    H('{n} facilities have low readiness (below {cut}%).', { n: bb(lowN), cut: Math.round(S.cfg.scoring.bands[1].min) }),
    topF ? H('{n} facilities have at least one red flag; the most frequent is {flag} ({m} facilities).', { n: bb(flagged), flag: bb(topF[1].t), m: topF[1].n }) : H('{n} facilities have at least one red flag.', { n: bb(flagged) }),
    mods.length ? H('Weakest area: {weak} ({wv}); strongest: {strong} ({sv}).', { weak: bb(bare(mods[0].m.name)), wv: pct(mods[0].v), strong: bb(bare(mods[mods.length - 1].m.name)), sv: pct(mods[mods.length - 1].v) }) : '',
    topH ? H('Highest-priority hazard: {hazard}, reported by {n} facilities (average priority {p} of 25).', { hazard: bb(S.cfg.hazardGroups[topH[0]]), n: topH[2], p: num(topH[1], 1) }) : '',
    conf != null && conf < S.cfg.scoring.confidenceThreshold ? H("Data confidence is {c}: many “Don't know” answers — results are provisional.", { c: pct(conf * 100) }) : '',
  ].filter(Boolean);
  return card(b, L('Key findings'), `<ul class="findings">${items.map(i => `<li>${i}</li>`).join('')}</ul>`); } };
B.kpis = { label: 'Headline numbers', group: 'Summary', scopes: ['agg'], word: 'image', render: (ctx, b) => {
  const R = ctx.R, a = avg(R.map(r => r.overall.score)), k = (v, l) => `<div class="kpi"><div class="v">${v}</div><div class="l">${l}</div></div>`;
  return `<div class="kpis">${k(R.length, esc(L('Facilities assessed of {n}', { n: ctx.nFacilities })))}${k(pct(a), esc(L('Average readiness')) + ' ' + bandTag(C.bandOf(a)))}
  ${k(R.filter(r => r.flags.length).length, esc(L('Facilities with a red flag')))}${k(R.filter(r => r.overall.band && r.overall.band.code === 'LOW').length, esc(L('Facilities with low readiness')))}
  ${k(pct(avg(R.map(r => r.overall.confidence * 100))), esc(L('Average data confidence')))}</div>`; } };
B.map = { label: 'Map', group: 'Maps', scopes: ['agg', 'fac'], word: 'image', params: [{ key: 'metric', type: 'metric', label: 'Colour facilities and areas by' }, { key: 'height', type: 'number', label: 'Height (px)' }],
  render: (ctx, b) => {
    const ms = S.mapSettings, metric = b.metric || 'overall', byOu = Object.fromEntries(ctx.Rall.map(r => [r.ev.orgUnit, r]));
    const regionId = ctx.regionId || (ctx.F && (S.ous[ctx.F.ev.orgUnit] || {}).region.id);
    const bySub = ctx.scope !== 'national' && !!S.levels.sub; /* without a sub-area level, region maps show the region itself */
    const inRegion = g => !regionId || String(g.path || '').split('/').includes(regionId);
    const top = S.geo.region.filter(g => !regionId || g.id === regionId);
    const polys = bySub ? S.geo.sub.filter(inRegion) : top;
    const fillFor = id => { if (ms.regionFill !== 'score') return null; const rs = ctx.R.filter(r => { const o = S.ous[r.ev.orgUnit] || {}; return (bySub ? o.sub : o.region).id === id; });
      const v = avg(rs.map(r => metricValue(r, metric))); return v == null ? null : { c: bandHex(C.bandOf(v)), v, n: rs.length }; };
    const regions = polys.map(g => { const f = fillFor(g.id); return { id: g.id, name: g.name, geometry: g.geometry, fill: f && f.c, tip: f ? L('{v} ({n} facilities)', { v: pct(f.v), n: f.n }) : L('not assessed') }; });
    const subs = ms.borderLevels.includes(3) && !bySub ? S.geo.sub.filter(inRegion).map(g => g.geometry) : [];
    const inScopeOu = o => !regionId || o.region.id === regionId;
    const points = Object.values(S.ous).filter(o => o.geometry && o.geometry.type === 'Point' && inScopeOu(o)).map(o => {
      const r = byOu[o.id], v = r ? metricValue(r, metric) : null; if (!r && !ms.showUnassessed) return null;
      return { lon: o.geometry.coordinates[0], lat: o.geometry.coordinates[1], color: r ? bandHex(C.bandOf(v)) : S.theme.naColor, r: r ? ms.pointSize : Math.max(3, ms.pointSize - 3),
        ring: ctx.F && o.id === ctx.F.ev.orgUnit, title: o.name + (r ? `: ${pct(v)}${r.flags.length ? ' · ' + L('{n} red flags', { n: r.flags.length }) : ''}` : ' (' + L('not assessed') + ')') };
    }).filter(Boolean);
    const legend = S.cfg.scoring.bands.map(x => ({ color: S.theme.bandColors[x.code], label: x.label })).concat(ms.showUnassessed ? [{ color: S.theme.naColor, label: L('Not assessed') }] : []);
    return card(b, L('Map: {metric}', { metric: metricLabel(metric) }), C.map.placeholder({ regions, subs, points, height: +b.height || ms.height, legend }), ms.regionFill === 'score' ? L('Areas shaded by the average of their assessed facilities') : '');
  } };
B.bandMix = { label: 'Facilities by readiness band', group: 'Summary', scopes: ['agg'], word: 'image', render: (ctx, b) => {
  const R = ctx.R, tot = R.length || 1, counts = S.cfg.scoring.bands.map(x => ({ x, n: R.filter(r => r.overall.band && r.overall.band.code === x.code).length }));
  const byType = ['HOSP', 'PHC'].map(k => ({ k, rs: R.filter(r => r.kind === k) })).filter(g => g.rs.length);
  const stack = rs => `<div class="stk">${S.cfg.scoring.bands.map(x => { const n = rs.filter(r => r.overall.band && r.overall.band.code === x.code).length; return n ? `<div class="seg" style="flex:${n};background:${bandColor(x)}" title="${esc(x.label)}: ${n}">${n}</div>` : ''; }).join('')}</div>`;
  return card(b, L('Facilities by readiness band'), `${stack(R)}<div class="legend">${counts.map(c => `<span><i style="background:${bandColor(c.x)}"></i>${esc(c.x.label)} <b>${c.n}</b> (${pct(c.n / tot * 100)})</span>`).join('')}</div>
    ${byType.map(g => `<h4>${esc(L(g.k === 'HOSP' ? 'Hospitals' : 'Primary care'))} (${g.rs.length})</h4>${stack(g.rs)}`).join('')}`); } };
B.moduleBars = { label: 'Average readiness by module', group: 'Scores', scopes: ['agg'], word: 'table', render: (ctx, b) => tcard(b, L('Average readiness by module'),
  `<table><thead><tr>${th('Module')}${th('Score')}${th('Average', 1)}${th('Low band', 1)}</tr></thead><tbody>${S.cfg.modules.filter(m => S.cfg.items.some(i => i.module === m.code)).map(m => {
    const vals = ctx.R.map(r => (r.modules.find(x => x.code === m.code) || {}).score), a = avg(vals); return `<tr><td>${esc(m.name)}</td><td style="width:35%">${bar(a)}</td><td class="r">${pct(a)}</td><td class="r">${vals.filter(v => C.bandOf(v)?.code === 'LOW').length}</td></tr>`; }).join('')}</tbody></table>`) };
B.componentBars = { label: 'Average readiness by WHO component', group: 'Scores', scopes: ['agg'], word: 'table', render: (ctx, b) => tcard(b, L('Average readiness by WHO component'),
  `<table><thead><tr>${th('Component')}${th('Score')}${th('Average', 1)}</tr></thead><tbody>${Object.entries(S.cfg.components).map(([k, l]) => { const a = avg(ctx.R.map(r => (r.components.find(c => c.code === k) || {}).score));
    return a == null ? '' : `<tr><td>${esc(l)}</td><td style="width:40%">${bar(a)}</td><td class="r">${pct(a)}</td></tr>`; }).join('')}</tbody></table>`) };
B.hazardSummary = { label: 'Priority hazards and readiness', group: 'Hazards', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const hz = {}; ctx.R.forEach(r => r.priority.forEach(p => { if (!p.group) return; const h = hz[p.group] || (hz[p.group] = { n: 0, ready: [], prio: [] }); h.n++; h.ready.push(p.readiness); h.prio.push(p.priority); }));
  const rows = Object.entries(hz).sort((x, y) => (avg(y[1].prio) || 0) - (avg(x[1].prio) || 0));
  return tcard(b, L('Priority hazards and readiness'), `<table><thead><tr>${th('Hazard group')}${th('Facilities', 1)}${th('Avg readiness', 1)}${th('Avg priority', 1)}${th('Risk')}</tr></thead><tbody>${rows.map(([g, h]) =>
    `<tr><td>${esc(S.cfg.hazardGroups[g])}</td><td class="r">${h.n}</td>${heat(avg(h.ready))}<td class="r">${num(avg(h.prio), 1)}</td><td>${riskTag(C.riskBand(avg(h.prio)))}</td></tr>`).join('') || none(5, 'No priority hazards entered')}</tbody></table>`, L('Priority = likelihood × impact × (1 − readiness), out of 25')); } };
B.areaScorecard = { label: 'Area scorecard (regions or sub-areas)', group: 'Scores', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const mods = S.cfg.modules.filter(m => S.cfg.items.some(i => i.module === m.code)), sub = ctx.scope === 'region';
  const groups = {}; ctx.R.forEach(r => { const o = S.ous[r.ev.orgUnit] || {}; const a = sub ? o.sub : o.region; (groups[a.id] = groups[a.id] || { name: a.name || '—', rs: [] }).rs.push(r); });
  const rows = Object.values(groups).sort((x, y) => (avg(x.rs.map(r => r.overall.score)) ?? 999) - (avg(y.rs.map(r => r.overall.score)) ?? 999));
  return tcard(b, L(sub ? 'Scorecard by sub-area' : 'Scorecard by region'), `<table class="heat"><thead><tr>${th(sub ? 'Sub-area' : 'Region')}${th('Facilities', 1)}${th('Overall', 1)}${mods.map(m => `<th class="r" title="${esc(m.name)}">${esc(m.code)}</th>`).join('')}${th('Red flags', 1)}</tr></thead><tbody>
  ${rows.map(g => `<tr><td>${esc(g.name)}</td><td class="r">${g.rs.length}</td>${heat(avg(g.rs.map(r => r.overall.score)))}${mods.map(m => heat(avg(g.rs.map(r => (r.modules.find(x => x.code === m.code) || {}).score)))).join('')}<td class="r">${g.rs.reduce((s, r) => s + r.flags.length, 0)}</td></tr>`).join('')}</tbody></table>`, mods.map(m => m.code + ' = ' + bare(m.name)).join(' · ')); } };
B.facilityRanking = { label: 'Facility ranking (heatmap)', group: 'Scores', scopes: ['agg'], word: 'table', params: [{ key: 'n', type: 'number', label: 'Max rows' }], render: (ctx, b) => {
  const mods = S.cfg.modules.filter(m => S.cfg.items.some(i => i.module === m.code));
  const R = ctx.R.slice().sort((x, y) => (x.overall.score ?? 999) - (y.overall.score ?? 999)).slice(0, lim(b, 100));
  return tcard(b, L('Facility ranking (lowest first)'), `<table class="heat"><thead><tr>${th('Facility')}${th('Area')}${th('Type')}${th('Overall', 1)}${mods.map(m => `<th class="r">${esc(m.code)}</th>`).join('')}${th('Flags', 1)}${th('Conf.', 1)}</tr></thead><tbody>
  ${R.map(r => `<tr><td><a href="#" data-goto="${r.ev.event}">${esc(ouName(r.ev.orgUnit))}</a></td><td>${esc((ctx.scope === 'region' ? S.ous[r.ev.orgUnit]?.sub?.name : S.ous[r.ev.orgUnit]?.region?.name) || '')}</td><td>${esc(r.v.FAC_TYPE || '')}</td>${heat(r.overall.score)}${mods.map(m => heat((r.modules.find(x => x.code === m.code) || {}).score)).join('')}<td class="r">${r.flags.length ? `<b class="neg">${r.flags.length}</b>` : '0'}</td><td class="r">${pct(r.overall.confidence * 100)}</td></tr>`).join('')}</tbody></table>`); } };
B.topGaps = { label: 'Most frequent gaps', group: 'Gaps & actions', scopes: ['agg'], word: 'table', params: [{ key: 'n', type: 'number', label: 'Rows' }], render: (ctx, b) => {
  const g = {}, ib = itemBy(); ctx.R.forEach(r => r.actions.forEach(a => { if (a.answer === 'LOW') g[a.id] = (g[a.id] || 0) + 1; }));
  const rows = Object.entries(g).sort((x, y) => y[1] - x[1]).slice(0, lim(b, 15));
  return tcard(b, L('Most frequent gaps (answered Low)'), `<table><thead><tr>${th('Item')}${th('What good looks like')}${th('Module')}${th('Facilities', 1)}${th('Share', 1)}</tr></thead><tbody>${rows.map(([id, n]) =>
    `<tr><td><b>${esc(id)}</b>${ib[id]?.redFlag ? ` <span class="band LOW">${esc(L('flag'))}</span>` : ''}</td><td>${esc(ib[id]?.target)}</td><td>${esc(bare(modName(ib[id]?.module)))}</td><td class="r">${n}</td><td class="r">${pct(n / ctx.R.length * 100)}</td></tr>`).join('') || none(5, 'No gaps')}</tbody></table>`); } };
B.redFlagSummary = { label: 'Red flags across facilities', group: 'Gaps & actions', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const f = {}; ctx.R.forEach(r => r.flags.forEach(x => { f[x.id] = f[x.id] || { t: x.text, fac: [] }; f[x.id].fac.push(ouName(r.ev.orgUnit)); }));
  const rows = Object.entries(f).sort((x, y) => y[1].fac.length - x[1].fac.length);
  return tcard(b, L('Red flags across facilities'), `<table><thead><tr>${th('Red flag')}${th('Facilities', 1)}${th('Where')}</tr></thead><tbody>${rows.map(([id, x]) =>
    `<tr><td><b>${esc(id)}</b> ${esc(x.t)}</td><td class="r">${x.fac.length}</td><td class="small">${esc(x.fac.slice(0, 8).join(', '))}${x.fac.length > 8 ? '…' : ''}</td></tr>`).join('') || none(3, 'No red flags')}</tbody></table>`); } };
B.redFlagFacilities = { label: 'Red flags by facility', group: 'Gaps & actions', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const R = ctx.R.filter(r => r.flags.length).sort((x, y) => y.flags.length - x.flags.length);
  return tcard(b, L('Red flags by facility'), `<table><thead><tr>${th('Facility')}${th('Flags', 1)}${th('Red flags')}</tr></thead><tbody>${R.map(r =>
    `<tr><td>${esc(ouName(r.ev.orgUnit))}</td><td class="r"><b class="neg">${r.flags.length}</b></td><td class="small">${r.flags.map(f => `<b>${esc(f.id)}</b> ${esc(f.text)}`).join('<br>')}</td></tr>`).join('') || none(3, 'No red flags')}</tbody></table>`); } };
B.actionsAggregate = { label: 'Most common actions', group: 'Gaps & actions', scopes: ['agg'], word: 'table', params: [{ key: 'n', type: 'number', label: 'Rows' }, { key: 'horizon', type: 'horizon', label: 'Horizon' }], render: (ctx, b) => {
  const a = {}; ctx.R.forEach(r => r.actions.forEach(x => { if (b.horizon && !x.horizon.startsWith(b.horizon)) return; const k = x.id + '|' + x.answer; (a[k] = a[k] || { x, n: 0, p: 0 }); a[k].n++; a[k].p += x.priority; }));
  const rows = Object.values(a).sort((x, y) => y.p - x.p).slice(0, lim(b, 25));
  return tcard(b, L('Most common actions') + (b.horizon ? ' · ' + L(b.horizon) : ''), `<table><thead><tr>${th('Item')}${th('Action')}${th('Horizon')}${th('Owner')}${th('Facilities', 1)}</tr></thead><tbody>${rows.map(r =>
    `<tr><td><b>${esc(r.x.id)}</b></td><td>${esc(r.x.text)}</td><td class="small">${esc(L(r.x.horizon))}</td><td class="small">${esc(r.x.owner)}</td><td class="r">${r.n}</td></tr>`).join('') || none(5)}</tbody></table>`, L('Ranked by total priority across facilities')); } };
B.investment = { label: 'Investment pipeline', group: 'Gaps & actions', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const g = {}; ctx.R.forEach(r => r.actions.filter(a => a.costCode === 'C').forEach(a => { (g[a.id] = g[a.id] || { a, n: 0 }).n++; }));
  const rows = Object.values(g).sort((x, y) => y.n - x.n).slice(0, lim(b, 12));
  return tcard(b, L('Investment pipeline (capital actions)'), `<table><thead><tr>${th('Investment')}${th('Component')}${th('Facilities', 1)}</tr></thead><tbody>${rows.map(r =>
    `<tr><td><b>${esc(r.a.id)}</b> ${esc(r.a.target)}</td><td class="small">${esc(r.a.component)}</td><td class="r">${r.n}</td></tr>`).join('') || none(3)}</tbody></table>`); } };
B.systemAsks = { label: 'Requests to district / national level', group: 'Gaps & actions', scopes: ['agg'], word: 'table', params: [{ key: 'owner', type: 'owner', label: 'Level' }], render: (ctx, b) => {
  const g = {}; ctx.R.forEach(r => r.actions.filter(a => (a.ownerCode === 'D' || a.ownerCode === 'N') && (!b.owner || a.ownerCode === b.owner)).forEach(a => { (g[a.id] = g[a.id] || { a, n: 0, urgent: 0 }).n++; if (a.redFlag) g[a.id].urgent++; }));
  const rows = Object.values(g).sort((x, y) => (y.urgent - x.urgent) || (y.n - x.n)).slice(0, lim(b, 12));
  return tcard(b, L(b.owner === 'D' ? 'Requests to district / province level' : b.owner === 'N' ? 'Requests to national level' : 'Requests to district and national level'), `<table><thead><tr>${th('Request')}${th('Level')}${th('Facilities', 1)}${th('Urgent', 1)}</tr></thead><tbody>${rows.map(r =>
    `<tr><td><b>${esc(r.a.id)}</b> ${esc(r.a.target)}</td><td class="small">${esc(r.a.owner)}</td><td class="r">${r.n}</td><td class="r">${r.urgent ? `<b class="neg">${r.urgent}</b>` : 0}</td></tr>`).join('') || none(4)}</tbody></table>`); } };
B.wash = { label: 'WASH service levels', group: 'Indicators', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const svc = ['Water', 'Sanitation', 'Hygiene', 'Health care waste', 'Environmental cleaning'], lv = ['Basic', 'Limited', 'No service'];
  return tcard(b, L('WASH service levels (JMP approximation)'), `<table><thead><tr>${th('Service')}${lv.map(l => th(l, 1)).join('')}${th('No data', 1)}</tr></thead><tbody>${svc.map(s => {
    const c = lv.map(l => ctx.R.filter(r => r.indicators.jmp[s] === l).length), nd = ctx.R.length - c.reduce((a, x) => a + x, 0);
    return `<tr><td>${esc(L(s))}</td>${c.map((n, i) => `<td class="r" style="background:${n ? ['var(--goodbg)', 'var(--devbg)', 'var(--lowbg)'][i] : ''}">${n} (${pct(n / (ctx.R.length || 1) * 100)})</td>`).join('')}<td class="r">${nd}</td></tr>`; }).join('')}</tbody></table>`); } };
B.indicatorsSummary = { label: 'Key indicators (aggregate)', group: 'Indicators', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const I = ctx.R.map(r => r.indicators), sum = k => { const v = I.map(i => i[k]).filter(x => x != null); return v.length ? v.reduce((a, x) => a + x, 0) : null; };
  const rows = [['Average tracer-medicine stock-out rate', pct(avg(I.map(i => i.stockoutRate)))], ['Average basic equipment availability', pct(avg(I.map(i => i.equipAvail)))],
    ['Average bed occupancy', pct(avg(I.map(i => i.occupancy)))], ['Total estimated water demand', num(sum('waterDemand')) + ' ' + L('L/day')], ['Total staff recorded', num(sum('staffTotal'))],
    ['Electricity use', num(sum('kwhMonth')) + ' ' + L('kWh/month')], ['Fuel use', num(sum('fuelMonth')) + ' ' + L('L/month')], ['Scope 1 emissions (fuel)', num(sum('scope1'), 1) + ' ' + L('tCO₂e/year')],
    ['Scope 2 emissions (electricity)', sum('scope2') != null ? num(sum('scope2'), 1) + ' ' + L('tCO₂e/year') : L('grid factor not set')]];
  return tcard(b, L('Key indicators'), `<table><thead><tr>${th('Indicator')}${th('Value', 1)}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(L(r[0]))}</td><td class="r">${esc(r[1])}</td></tr>`).join('')}</tbody></table>`); } };
B.dataQuality = { label: 'Data quality and coverage', group: 'Indicators', scopes: ['agg'], word: 'table', render: (ctx, b) => {
  const R = ctx.R.slice().sort((x, y) => (x.overall.confidence ?? 0) - (y.overall.confidence ?? 0));
  return tcard(b, L('Data quality and coverage'), `<p class="small muted">${esc(L('{n} of {total} facilities assessed ({share}).', { n: ctx.R.length, total: ctx.nFacilities, share: pct(ctx.R.length / Math.max(1, ctx.nFacilities) * 100) }))}</p><table><thead><tr>${th('Facility')}${th('Date')}${th('Status')}${th('Items answered', 1)}${th("Don't know", 1)}${th('Confidence', 1)}</tr></thead><tbody>${R.map(r =>
    `<tr><td>${esc(ouName(r.ev.orgUnit))}</td><td>${esc((r.ev.occurredAt || '').slice(0, 10))}</td><td>${esc(L(r.ev.status === 'COMPLETED' ? 'Completed' : r.ev.status === 'ACTIVE' ? 'Active' : (r.ev.status || '')))}</td><td class="r">${r.overall.den} / ${r.overall.total - r.overall.na}</td><td class="r">${r.overall.dk}</td>${heat(r.overall.confidence * 100)}</tr>`).join('')}</tbody></table>`); } };

// ------------------------------------------------------------------ facility
B.facilityHeader = { label: 'Facility summary', group: 'Facility', scopes: ['fac'], word: 'image', render: (ctx, b) => { const r = ctx.F, o = S.ous[r.ev.orgUnit] || {};
  return `<div class="card fac-h"><div><h2>${esc(ouName(r.ev.orgUnit))}</h2><div class="muted">${esc([o.region?.name, o.sub?.name].filter(Boolean).join(' · '))} · ${esc((S.cfg.optionLabels.FAC_TYPE || {})[r.v.FAC_TYPE] || L('Type not entered'))} · ${esc(L('Assessment {date}', { date: (r.ev.occurredAt || '').slice(0, 10) }))}</div>
  <div class="small muted">${esc(L('{n} of {total} items answered · {na} N/A · {flags} red flags', { n: r.overall.den, total: r.overall.total, na: r.overall.na, flags: r.flags.length }))}</div></div>
  <div class="fac-score"><div class="big">${pct(r.overall.score)}</div>${bandTag(r.overall.band)}<div class="small muted">${esc(L('Confidence {c}', { c: pct(r.overall.confidence * 100) }))}${r.overall.confidence < S.cfg.scoring.confidenceThreshold ? ' · ' + esc(L('provisional')) : ''}</div></div></div>`; } };
B.facilityScorecard = { label: 'Facility scores by module', group: 'Facility', scopes: ['fac'], word: 'table', render: (ctx, b) => tcard(b, L('Readiness by module'),
  `<table><thead><tr>${th('Module')}${th('Score')}<th class="r">%</th>${th('Band')}${th('H/M/L/DK', 1)}</tr></thead><tbody>${ctx.F.modules.map(m => `<tr><td>${esc(m.name)}</td><td style="width:30%">${bar(m.score)}</td><td class="r">${pct(m.score)}</td><td>${bandTag(m.band)}</td><td class="r small">${m.H}/${m.M}/${m.L}/${m.dk}</td></tr>`).join('')}</tbody></table>`) };
B.facilityComponents = { label: 'Facility scores by WHO component', group: 'Facility', scopes: ['fac'], word: 'table', render: (ctx, b) => tcard(b, L('Readiness by WHO component'),
  `<table><thead><tr>${th('Component')}${th('Score')}<th class="r">%</th></tr></thead><tbody>${ctx.F.components.map(c => `<tr><td>${esc(c.label)}</td><td style="width:40%">${bar(c.score)}</td><td class="r">${pct(c.score)}</td></tr>`).join('')}</tbody></table>`) };
B.facilityFlags = { label: 'Facility red flags', group: 'Facility', scopes: ['fac'], word: 'table', render: (ctx, b) => tcard(b, L('Red flags'), ctx.F.flags.length
  ? `<table><thead><tr>${th('Item')}${th('Critical gap')}${th('Module')}</tr></thead><tbody>${ctx.F.flags.map(f => `<tr class="flagrow"><td><b>${esc(f.id)}</b></td><td>${esc(f.text)}</td><td class="small">${esc(modName(f.module))}</td></tr>`).join('')}</tbody></table>`
  : `<div class="ok">${esc(L('No red flags raised.'))}</div>`) };
B.facilityHazards = { label: 'Facility hazard readiness', group: 'Facility', scopes: ['fac'], word: 'table', render: (ctx, b) => { const r = ctx.F;
  return tcard(b, L('Hazard readiness and risk'), `<table><thead><tr><th>#</th>${th('Priority hazard')}${th('Likelihood', 1)}${th('Impact', 1)}${th('Readiness', 1)}${th('Priority', 1)}${th('Risk')}</tr></thead><tbody>${r.priority.map(p =>
    `<tr><td>${p.rank}</td><td>${esc(p.label)}<div class="small muted">${esc(p.groupLabel)}${p.peak.length ? ' · ' + esc(L('peak {months}', { months: p.peak.join(', ') })) : ''}</div></td><td class="r">${p.lik ?? '–'}</td><td class="r">${p.imp ?? '–'}</td>${heat(p.readiness)}<td class="r">${num(p.priority, 1)}</td><td>${riskTag(p.risk)}</td></tr>`).join('') || none(7, 'No priority hazards entered')}</tbody></table>
    <h4>${esc(L('All hazards selected'))}</h4><table><thead><tr>${th('Hazard group')}${th('With core items', 1)}${th('Hazard-specific items', 1)}</tr></thead><tbody>${r.hazardTable.map(h => `<tr><td>${esc(h.label)}</td>${heat(h.score)}${heat(h.specific.score)}</tr>`).join('') || none(3)}</tbody></table>`); } };
B.facilityIndicators = { label: 'Facility indicators', group: 'Facility', scopes: ['fac'], word: 'table', render: (ctx, b) => { const I = ctx.F.indicators;
  const lvl = l => l ? `<span class="band ${l === 'Basic' ? 'GOOD' : l === 'Limited' ? 'DEV' : 'LOW'}">${esc(L(l))}</span>` : '–';
  const row = (k, v) => `<tr><td>${esc(k)}</td><td class="r">${v}</td></tr>`;
  return tcard(b, L('Calculated indicators'), `<table><thead><tr>${th('Indicator')}${th('Value', 1)}</tr></thead><tbody>
  ${Object.entries(I.jmp).map(([k, l]) => row(L('WASH service level — {service}', { service: L(k) }), lvl(l))).join('')}
  ${row(L('Estimated water demand'), num(I.waterDemand) + ' ' + esc(L('L/day')))}${row(L('Water reserve needed ({d} days)', { d: S.cfg.indicators.waterLitres.reserveDays }), num(I.waterReserve) + ' L')}
  ${row(L('Tracer medicine stock-out rate'), pct(I.stockoutRate))}${row(L('Basic equipment available'), pct(I.equipAvail))}
  ${row(L('Bed occupancy · days/month above 85%'), pct(I.occupancy) + ' · ' + num(I.daysOver85))}${row(L('ED waiting time'), num(I.edWait, 1) + ' h')}
  ${row(L('Total staff · doctors, nurses, midwives per 10 000'), num(I.staffTotal) + ' · ' + num(I.skilledPer10k, 1))}
  ${row(L('Electricity · fuel per month'), num(I.kwhMonth) + ' kWh · ' + num(I.fuelMonth) + ' L')}
  ${row(L('Scope 1 · Scope 2 emissions per year'), num(I.scope1, 1) + ' · ' + (I.scope2 != null ? num(I.scope2, 1) : 'n/a') + ' tCO₂e')}</tbody></table>`); } };
B.facilityActionPlan = { label: 'Facility action plan', group: 'Facility', scopes: ['fac'], word: 'table', params: [{ key: 'n', type: 'number', label: 'Max actions' }, { key: 'horizon', type: 'horizon', label: 'Horizon' }], render: (ctx, b) => {
  const order = ['Immediate (0–3 months)', 'System ask (urgent)', 'Short term (3–12 months)', 'Investment', 'System ask'];
  const A = ctx.F.actions.filter(a => !b.horizon || a.horizon.startsWith(b.horizon)).slice(0, lim(b, 200));
  return order.map(h => { const a = A.filter(x => x.horizon === h); if (!a.length) return '';
    return tcard({}, `${b.title || L('Action plan')} — ${L(h)} (${a.length})`, `<table><thead><tr>${th('Item')}${th('Action')}${th('Now')}${th('Cost')}${th('Owner')}${th('Priority', 1)}${th('Responsible')}${th('Due')}</tr></thead><tbody>${a.map(x =>
      `<tr${x.redFlag ? ' class="flagrow"' : ''}><td><b>${esc(x.id)}</b></td><td>${esc(x.text)}</td><td>${esc(ans(x.answer))}</td><td class="small">${esc(x.cost)}</td><td class="small">${esc(x.owner)}</td><td class="r">${num(x.priority, 1)}</td><td></td><td></td></tr>`).join('')}</tbody></table>`); }).join('') || card(b, L('Action plan'), `<p class="muted">${esc(L('No actions.'))}</p>`); } };

// ------------------------------------------------------------------ built-in templates (names, audiences and descriptions are translated at display)
const TPL = [
  { id: 'policy-brief', builtin: 1, audience: 'Policy makers', scope: 'agg', name: 'Policy brief', description: 'Two to three pages for ministers and senior managers: key findings, map, readiness bands, hazards, red flags, investment and requests to higher levels.',
    blocks: [{ t: 'header' }, { t: 'findings' }, { t: 'kpis' }, { t: 'map', w: 'half' }, { t: 'bandMix', w: 'half' }, { t: 'moduleBars', w: 'half', pb: 1 }, { t: 'hazardSummary', w: 'half' },
      { t: 'redFlagSummary' }, { t: 'investment', w: 'half', pb: 1 }, { t: 'systemAsks', w: 'half', owner: 'N' }, { t: 'areaScorecard' }, { t: 'aiNote' }] },
  { id: 'policy-climate', builtin: 1, audience: 'Policy makers', scope: 'agg', name: 'Climate and hazard briefing', description: 'Climate-focused brief: hazard readiness maps, priority hazards, WASH and energy, emissions baseline.',
    blocks: [{ t: 'header' }, { t: 'findings' }, { t: 'map', metric: 'haz:HEAT', w: 'half', titleKey: 'Extreme heat readiness' }, { t: 'map', metric: 'haz:FLOOD', w: 'half', titleKey: 'Flood readiness' },
      { t: 'hazardSummary' }, { t: 'componentBars', w: 'half', pb: 1 }, { t: 'wash', w: 'half' }, { t: 'indicatorsSummary' }, { t: 'methodology' }] },
  { id: 'ops-plan', builtin: 1, audience: 'Operational', scope: 'agg', name: 'Operational improvement plan', description: 'For programme managers and partners: facility ranking, most frequent gaps, red flags by facility, common actions, WASH and data quality.',
    blocks: [{ t: 'header' }, { t: 'kpis' }, { t: 'facilityRanking' }, { t: 'topGaps', pb: 1 }, { t: 'redFlagFacilities' }, { t: 'actionsAggregate', n: 30, pb: 1 }, { t: 'wash', w: 'half' }, { t: 'indicatorsSummary', w: 'half' }, { t: 'dataQuality', pb: 1 }] },
  { id: 'province-review', builtin: 1, audience: 'Province', scope: 'agg', defaultScope: 'region', name: 'Province / region review', description: 'For regional health directorates: map zoomed to the region with sub-area borders, facility ranking, sub-area scorecard, gaps, red flags and requests to the national level.',
    blocks: [{ t: 'header' }, { t: 'findings' }, { t: 'kpis' }, { t: 'map', w: 'half' }, { t: 'moduleBars', w: 'half' }, { t: 'areaScorecard', pb: 1 }, { t: 'facilityRanking' }, { t: 'topGaps', n: 10, pb: 1 },
      { t: 'redFlagFacilities' }, { t: 'systemAsks', owner: 'N' }, { t: 'aiNote' }] },
  { id: 'facility-full', builtin: 1, audience: 'Facility', scope: 'fac', name: 'Facility report (full)', description: 'Complete facility report: summary, scores, red flags, hazard readiness, indicators, map and the full prioritised action plan.',
    blocks: [{ t: 'header' }, { t: 'facilityHeader' }, { t: 'facilityScorecard', w: 'half' }, { t: 'facilityComponents', w: 'half' }, { t: 'facilityFlags' }, { t: 'facilityHazards', w: 'half', pb: 1 }, { t: 'map', w: 'half', height: 360 },
      { t: 'facilityIndicators' }, { t: 'facilityActionPlan', pb: 1 }, { t: 'aiNote' }] },
  { id: 'facility-plan', builtin: 1, audience: 'Facility', scope: 'fac', name: 'Facility action plan (short)', description: 'One to two pages for the facility team: summary, red flags and the top immediate and short-term actions with columns to assign owners and dates.',
    blocks: [{ t: 'facilityHeader' }, { t: 'facilityFlags' }, { t: 'facilityActionPlan', n: 25 }] },
  { id: 'technical', builtin: 1, audience: 'Technical', scope: 'agg', name: 'Full technical report', description: 'Every aggregate block plus methodology, for technical teams and partners.',
    blocks: [{ t: 'header' }, { t: 'findings' }, { t: 'kpis' }, { t: 'map' }, { t: 'bandMix', w: 'half', pb: 1 }, { t: 'moduleBars', w: 'half' }, { t: 'componentBars', w: 'half' }, { t: 'hazardSummary', w: 'half' }, { t: 'areaScorecard' },
      { t: 'facilityRanking', pb: 1 }, { t: 'topGaps', n: 20 }, { t: 'redFlagSummary', pb: 1 }, { t: 'actionsAggregate', n: 40 }, { t: 'investment', w: 'half', pb: 1 }, { t: 'systemAsks', w: 'half' }, { t: 'wash', w: 'half' }, { t: 'indicatorsSummary', w: 'half' }, { t: 'dataQuality', pb: 1 }, { t: 'methodology' }] },
];
/* Translated view of built-in templates: name, description, audience and default block titles follow the UI language. */
C.TEMPLATES_SRC = TPL;
Object.defineProperty(C, 'TEMPLATES', { configurable: true, get: () => TPL.map(t => ({ ...t, name: L(t.name), description: L(t.description), audienceLabel: L(t.audience),
  blocks: t.blocks.map(b => b.titleKey ? { ...b, title: L(b.titleKey) } : b) })) });
C.blocks = B; C.metricOptions = metricOptions;
})();
