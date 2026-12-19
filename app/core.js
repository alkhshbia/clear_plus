/* CLEAR+ core: DHIS2 connection, configuration, data loading, scoring engine, indicators, AI.
   All questionnaire knowledge comes from dataStore clearplus/config. */
(function () {
'use strict';
const S = {
  base: '', cfg: null, deByCode: {}, codeByDe: {}, ous: {}, regions: {}, events: [], latest: [], results: {}, missing: [],
  aiSettings: null, templates: [], theme: null, mapSettings: null, aiNotes: {}, aiDraft: {}, authorities: [], levels: { region: 2, sub: 3 }, geo: { region: [], sub: [] }, geoLoaded: {}, geoReady: {}, truncated: false, aiTr: {}, version: 0,
  view: { template: 'policy-brief', scope: 'national', region: '', facilityEvent: '', type: '' },
};
const DEFAULT_THEME = { orgName: 'World Health Organization · Eastern Mediterranean Region', reportTitle: 'CLEAR+ Climate and Emergency Readiness of Health Facilities',
  accent: '#0f6e56', accent2: '#1d4f91', bandColors: { LOW: '#c0392b', DEV: '#e0a100', GOOD: '#2e8b57' }, naColor: '#b0b7c0', footer: 'Source: CLEAR+ assessments in DHIS2', font: 'Segoe UI' };
const DEFAULT_MAP = { basemap: 'esri-gray', customUrl: '', customAttribution: '', opacity: 1, borderLevels: [2], borderColor: '#334155', borderWidth: 1.4,
  subBorderColor: '#94a3b8', subBorderWidth: 0.7, regionFill: 'score', fillOpacity: 0.35, pointSize: 7, showLabels: true, height: 420, showUnassessed: true };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* ---- validation of stored look settings. Values come from the dataStore, so they are checked when loaded, before saving, and escaped when written to HTML. */
const hexColor = (v, d) => /^#[0-9a-f]{6}$/i.test(v) ? String(v) : d;
const clampNum = (v, min, max, d) => { const n = typeof v === 'string' && !v.trim() ? NaN : Number(v); return typeof v === 'object' || !Number.isFinite(n) ? d : Math.min(max, Math.max(min, n)); };
const text = (v, d, max = 300) => typeof v === 'string' ? v.slice(0, max) : d;
const FONTS = ['Segoe UI', 'Arial', 'Calibri', 'Georgia', 'Roboto', 'Tahoma', 'Noto Sans Arabic'];
/* tile URL: absolute http(s) address with {z}, {x} and {y}, and no quotes, spaces or angle brackets */
function tileUrl(v) {
  if (typeof v !== 'string' || v.length > 1000 || /[\s"'<>`\\]/.test(v) || !['{z}', '{x}', '{y}'].every(p => v.includes(p))) return '';
  try { return /^https?:$/.test(new URL(v.replace(/[{}]/g, '')).protocol) ? v : ''; } catch (e) { return ''; }
}
function cleanMap(m) {
  m = m && typeof m === 'object' ? m : {}; const D = DEFAULT_MAP, url = tileUrl(m.customUrl);
  let basemap = Object.prototype.hasOwnProperty.call(window.CLR.map.BASEMAPS, m.basemap) ? m.basemap : D.basemap; if (basemap === 'custom' && !url) basemap = D.basemap;
  return { basemap, customUrl: url, customAttribution: text(m.customAttribution, ''), opacity: clampNum(m.opacity, 0.1, 1, D.opacity),
    borderLevels: Array.isArray(m.borderLevels) && m.borderLevels.includes(3) ? [2, 3] : [2], borderColor: hexColor(m.borderColor, D.borderColor), borderWidth: clampNum(m.borderWidth, 0, 10, D.borderWidth),
    subBorderColor: hexColor(m.subBorderColor, D.subBorderColor), subBorderWidth: clampNum(m.subBorderWidth, 0, 10, D.subBorderWidth),
    regionFill: m.regionFill === 'none' ? 'none' : 'score', fillOpacity: clampNum(m.fillOpacity, 0, 1, D.fillOpacity), pointSize: clampNum(m.pointSize, 2, 20, D.pointSize),
    showLabels: m.showLabels !== false, height: clampNum(m.height, 200, 2000, D.height), showUnassessed: m.showUnassessed !== false };
}
/* organisation unit levels used as regions and sub-areas; sub is null when there is no level between region and facility */
function cleanLevels(l) {
  l = l && typeof l === 'object' ? l : { region: 2, sub: 3 }; const ok = n => Number.isInteger(n) && n >= 1 && n <= 20, region = ok(l.region) ? l.region : 2;
  return { region, sub: ok(l.sub) && l.sub > region ? l.sub : null };
}
function cleanTheme(t) {
  t = t && typeof t === 'object' ? t : {}; const D = DEFAULT_THEME, b = t.bandColors && typeof t.bandColors === 'object' ? t.bandColors : {};
  return { orgName: text(t.orgName, D.orgName), reportTitle: text(t.reportTitle, D.reportTitle), footer: text(t.footer, D.footer), accent: hexColor(t.accent, D.accent), accent2: hexColor(t.accent2, D.accent2),
    bandColors: { LOW: hexColor(b.LOW, D.bandColors.LOW), DEV: hexColor(b.DEV, D.bandColors.DEV), GOOD: hexColor(b.GOOD, D.bandColors.GOOD) }, naColor: hexColor(t.naColor, D.naColor), font: FONTS.includes(t.font) ? t.font : D.font };
}
/* AI endpoint: https anywhere; http only for a host on the local machine or a private network */
function parseUrl(u) { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && !x.username && !x.password ? x : null; } catch (e) { return null; } }
function isLocalUrl(u) {
  const x = parseUrl(u); if (!x) return false; const h = x.hostname;
  return h === 'localhost' || h === '[::1]' || /\.(local|localhost|internal|lan)$/.test(h) || /^127(\.\d+){3}$/.test(h) || /^10(\.\d+){3}$/.test(h) || /^192\.168(\.\d+){2}$/.test(h) || /^172\.(1[6-9]|2\d|3[01])(\.\d+){2}$/.test(h);
}
const aiUrlOk = u => { const x = parseUrl(u); return !!x && (x.protocol === 'https:' || isLocalUrl(u)); };

const pct = v => v == null || isNaN(v) ? '–' : Math.round(v) + '%';
const num = (v, d = 0) => v == null || isNaN(v) ? '–' : Number(v).toLocaleString('en-GB', { maximumFractionDigits: d });
const round = x => x == null || isNaN(x) ? null : Math.round(x * 10) / 10;
const avg = a => { const b = a.filter(x => x != null && !isNaN(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };

async function api(path, opts = {}) {
  const r = await fetch(S.base + '/api' + path, { credentials: 'include', ...opts, headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(opts.headers || {}) } });
  const txt = await r.text(); let body; try { body = txt ? JSON.parse(txt) : null; } catch { body = txt; }
  if (!r.ok) { const e = new Error((body && (body.message || (body.error && body.error.message) || body.error)) || ('HTTP ' + r.status)); e.status = r.status; e.body = body; throw e; }
  return body;
}
async function dsGet(key, ns = 'clearplus') { try { return await api(`/dataStore/${ns}/${key}`); } catch (e) { if (e.status === 404) return null; throw e; } }
async function dsPut(key, val, ns = 'clearplus') {
  try { return await api(`/dataStore/${ns}/${key}`, { method: 'PUT', body: JSON.stringify(val) }); }
  catch (e) { if (e.status !== 404) throw e; }
  /* new key: DHIS2 makes it writable by everyone by default, so restrict it straight away */
  await api(`/dataStore/${ns}/${key}`, { method: 'POST', body: JSON.stringify(val) });
  try { await secureKey(key, await accessGroups()); }
  catch (e) { throw new Error(window.CLR.t('saved, but access could not be restricted ({error}). Use Settings → Access and security.', { error: e.message })); }
}

// ------------------------------------------------------------------ access control
/* Settings are for users with the app authority CLEARPLUS_ADMIN (declared in manifest.webapp) or ALL.
   The server enforces the same rule through sharing: dataStore keys are read-only except for the admin user group, and the AI route is private to the app's groups. */
const ADMIN_AUTHORITY = 'CLEARPLUS_ADMIN';
const GROUPS = { admin: 'CLEARPLUS_ADMIN', viewer: 'CLEARPLUS_VIEWER' };
const isAdmin = () => S.authorities.includes('ALL') || S.authorities.includes(ADMIN_AUTHORITY);
async function accessGroups() {
  const j = await api(`/userGroups?filter=code:in:[${Object.values(GROUPS).join(',')}]&fields=id,code&paging=false`), by = Object.fromEntries((j.userGroups || []).map(g => [g.code, g.id]));
  return { admin: by[GROUPS.admin] || null, viewer: by[GROUPS.viewer] || null };
}
const keyAccess = g => ({ pub: 'r-------', groups: g.admin ? { [g.admin]: 'rw------' } : {} });
const routeAccess = g => ({ pub: '--------', groups: { ...(g.viewer ? { [g.viewer]: 'r-------' } : {}), ...(g.admin ? { [g.admin]: 'rw------' } : {}) } });
const keyUid = async key => (await api(`/dataStore/clearplus/${encodeURIComponent(key)}/metaData`)).id;
const getSharing = async (type, id) => (await api(`/sharing?type=${type}&id=${id}`)).object;
const sharingOk = (o, want) => o.publicAccess === want.pub && !o.externalAccess && Object.entries(want.groups).every(([id, a]) => (o.userGroupAccesses || []).some(x => x.id === id && x.access === a));
/* sets public access and the app's groups; access given on purpose to other users or groups is kept */
async function setSharing(type, id, want) {
  const o = await getSharing(type, id); if (sharingOk(o, want)) return;
  const others = (o.userGroupAccesses || []).filter(x => !want.groups[x.id]).map(x => ({ id: x.id, access: x.access }));
  await api(`/sharing?type=${type}&id=${id}`, { method: 'POST', body: JSON.stringify({ object: { publicAccess: want.pub, externalAccess: false, user: o.user || {},
    userAccesses: (o.userAccesses || []).map(x => ({ id: x.id, access: x.access })), userGroupAccesses: others.concat(Object.entries(want.groups).map(([gid, access]) => ({ id: gid, access }))) } }) });
}
const secureKey = async (key, g) => setSharing('dataStore', await keyUid(key), keyAccess(g));
const routeCode = () => (S.cfg && S.cfg.ai && S.cfg.ai.routeCode) || 'clearplus-ai';
const findRoute = async fields => ((await api(`/routes?filter=code:eq:${encodeURIComponent(routeCode())}&fields=${fields}&paging=false`)).routes || [])[0] || null;
/* every object the app owns, with the access it should have */
async function accessTargets(g) {
  const keys = await api('/dataStore/clearplus').catch(e => { if (e.status === 404) return []; throw e; }), out = [];
  for (const k of keys) out.push({ name: k, type: 'dataStore', id: await keyUid(k), want: keyAccess(g) });
  const r = await findRoute('id'); if (r) out.push({ name: routeCode(), type: 'route', id: r.id, want: routeAccess(g) });
  return out;
}
async function checkAccess() {
  const g = await accessGroups(), open = [];
  for (const t of await accessTargets(g)) if (!sharingOk(await getSharing(t.type, t.id), t.want)) open.push(t.name);
  return { open, missingGroups: Object.entries(GROUPS).filter(([k]) => !g[k]).map(([, c]) => c) };
}
async function applyAccess() { const g = await accessGroups(); for (const t of await accessTargets(g)) await setSharing(t.type, t.id, t.want); return checkAccess(); }

async function boot() {
  const m = await fetch('manifest.webapp').then(r => r.json()).catch(() => null);
  S.base = (m && m.activities && m.activities.dhis && m.activities.dhis.href && m.activities.dhis.href !== '*') ? m.activities.dhis.href.replace(/\/$/, '') : '../../..';
  const [me, info] = await Promise.all([api('/me?fields=authorities'), api('/system/info').catch(() => null)]);
  S.version = Number((/^2\.(\d+)/.exec((info && info.version) || '') || [])[1]) || 0;
  S.authorities = Array.isArray(me && me.authorities) ? me.authorities : [];
  S.cfgSrc = await dsGet('config');
  await window.CLR.initI18n();
  const [levels, ai, tpl, theme, map, notes] = await Promise.all([dsGet('org-units'), dsGet('ai-settings'), dsGet('templates'), dsGet('theme'), dsGet('map-settings'), dsGet('ai-notes')]);
  S.aiSettings = ai || { provider: 'openai', model: '', temperature: 0.2, language: 'auto', mode: 'route' };
  /* settings saved before v1.2 had no “auto” language: follow the interface language unless re-saved */
  if (!S.aiSettings.v12 && (!S.aiSettings.language || S.aiSettings.language === 'English')) S.aiSettings.language = 'auto';
  S.levels = cleanLevels(levels);
  S.templates = Array.isArray(tpl) ? tpl : [];
  S.theme = cleanTheme(theme); S.mapSettings = cleanMap(map);
  S.aiNotes = notes || {};
  try { const v = JSON.parse(localStorage.getItem('clearplus:view') || 'null'); if (v) Object.assign(S.view, v); } catch (e) { }
  applyTheme();
  if (S.cfgSrc) { await localizeConfig(); await loadData(); }
}
/* S.cfgSrc = English source config (what Settings saves). S.cfg = copy in the UI language.
   Questionnaire wording (questions, targets, option labels, hazards) comes from the DHIS2 metadata translations,
   so the same edits made in the Maintenance / Translations app show in the Capture form and in the reports.
   Fixed report vocabulary (modules, components, bands, recommendation templates) comes from the app dictionary. */
async function localizeConfig() {
  const t = window.CLR.t, src = S.cfgSrc, cfg = JSON.parse(JSON.stringify(src)), lang = window.CLR.lang();
  const map = o => Object.keys(o || {}).forEach(k => { o[k] = t(o[k]); });
  cfg.modules.forEach(m => { m.name = t(m.name); });
  map(cfg.hazardGroups); map(cfg.components); map(cfg.cost); map(cfg.owner); map(cfg.recommendationTemplates);
  cfg.scoring.bands.forEach(b => { b.label = t(b.label); });
  Object.values(cfg.hazards).forEach(h => { h.label = t(h.label); });
  Object.values(cfg.optionLabels).forEach(map);
  cfg.items.forEach(i => { i.section = t(i.section); }); cfg.context.forEach(c => { c.section = t(c.section); });
  if (lang !== 'en') {
    try {
      const q = `filter=code:like:${encodeURIComponent(src.dePrefix)}&paging=false&translate=true&locale=${lang}`;
      const [d, o] = await Promise.all([api(`/dataElements?${q}&fields=code,name,formName,displayName,displayFormName`),
        api(`/optionSets?${q}&fields=code,options[code,name,displayName]`)]);
      const de = Object.fromEntries((d.dataElements || []).map(x => [x.code, x]));
      const strip = n => String(n || '').replace(/^CLEAR\s+\S+\s+/, '');
      const tr = (x, f, df) => x && x[df] && x[df] !== x[f] ? x[df] : null;
      cfg.items.forEach(i => { const x = de[i.code]; const n = tr(x, 'name', 'displayName'), fq = tr(x, 'formName', 'displayFormName');
        if (n) i.target = strip(n); if (fq) i.question = fq; });
      cfg.context.forEach(c => { const fq = tr(de[c.code], 'formName', 'displayFormName'); if (fq) c.label = fq; });
      (o.optionSets || []).forEach(os => { const key = os.code.slice(src.dePrefix.length).replace(/_MS$/, ''); const lab = cfg.optionLabels[key];
        (os.options || []).forEach(op => { const v = op.displayName && op.displayName !== op.name ? op.displayName : null; if (!v) return;
          if (lab && op.code in lab) lab[op.code] = v; if (key === 'HAZ_ALL' && cfg.hazards[op.code]) cfg.hazards[op.code].label = v; }); });
    } catch (e) { console.warn('CLEAR+: could not load metadata translations:', e.message); }
  }
  S.cfg = cfg;
}
function saveView() { try { localStorage.setItem('clearplus:view', JSON.stringify(S.view)); } catch (e) { } }
function applyTheme() {
  const r = document.documentElement.style, t = S.theme;
  r.setProperty('--accent', t.accent); r.setProperty('--accent2', t.accent2);
  r.setProperty('--low', t.bandColors.LOW); r.setProperty('--dev', t.bandColors.DEV); r.setProperty('--good', t.bandColors.GOOD); r.setProperty('--na', t.naColor);
  r.setProperty('--font', `${t.font}, -apple-system, Roboto, Arial, sans-serif`);
}

async function loadData() {
  const des = await api(`/dataElements?filter=code:like:${encodeURIComponent(S.cfg.dePrefix)}&fields=id,code&paging=false`);
  S.deByCode = {}; S.codeByDe = {};
  des.dataElements.forEach(d => { S.deByCode[d.code] = d.id; S.codeByDe[d.id] = d.code; });
  S.missing = [...S.cfg.items.map(i => i.code), ...S.cfg.context.map(c => c.code)].filter(c => !S.deByCode[c]);
  /* start-up loads names and the hierarchy only; coordinates and boundaries follow when a map is shown (ensureGeo) */
  const prog = await api(`/programs/${S.cfg.programId}?fields=id,organisationUnits[id,name,level,ancestors[id,name,level]]`);
  S.ous = {}; S.regions = {}; S.geo = { region: [], sub: [] }; S.geoLoaded = {}; S.geoReady = {};
  const at = (o, level) => (level && (o.ancestors || []).find(a => a.level === level)) || { id: '', name: '' };
  prog.organisationUnits.forEach(o => {
    const reg = at(o, S.levels.region);
    S.ous[o.id] = { ...o, region: reg, sub: at(o, S.levels.sub) };
    if (reg.id) S.regions[reg.id] = reg.name;
  });
  if (S.view.region && !S.regions[S.view.region]) { S.view.region = ''; S.view.scope = 'national'; }
  /* list of assessments without their answers, newest first; then the answers of the latest assessment of each facility.
     Answers of older assessments are loaded only when one is opened (ensureValues). */
  S.events = []; S.truncated = false;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const list = listOf(await api(`/tracker/events?program=${S.cfg.programId}&fields=event,orgUnit,occurredAt,status&order=occurredAt:desc&pageSize=${PAGE}&page=${page}`));
    S.events.push(...list); if (list.length < PAGE) break; if (page === MAX_PAGES) S.truncated = true;
  }
  const byOu = {};
  S.events.forEach(ev => { if (!byOu[ev.orgUnit] || ev.occurredAt > byOu[ev.orgUnit].occurredAt) byOu[ev.orgUnit] = ev; });
  S.latest = Object.values(byOu); S.results = {};
  await ensureValues(S.latest);
  S.latest = S.latest.filter(ev => S.results[ev.event]);
}
const PAGE = 1000, MAX_PAGES = 10, BATCH = 50;
const listOf = j => j.events || j.instances || [];
/* loads the answers of the given assessments, in batches, and scores them */
async function ensureValues(evs) {
  const todo = evs.filter(e => !e.dataValues), batches = []; for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
  const work = async () => { for (let b; (b = batches.shift());) {
    const got = Object.fromEntries(listOf(await api(`/tracker/events?program=${S.cfg.programId}&events=${b.map(e => e.event).join(',')}&fields=event,dataValues[dataElement,value]&pageSize=${BATCH}`)).map(e => [e.event, e]));
    b.forEach(e => { if (got[e.event]) e.dataValues = got[e.event].dataValues || []; }); } };
  await Promise.all([work(), work(), work(), work()]);
  evs.forEach(e => { if (e.dataValues) S.results[e.event] = compute(e); });
}
function recompute() { S.results = {}; S.events.forEach(e => { if (e.dataValues) S.results[e.event] = compute(e); }); }
/* facility coordinates and boundaries, loaded once per session; sub-area boundaries only when a map needs them */
function ensureGeo(withSub) {
  const ready = S.geoReady, once = (k, f) => S.geoLoaded[k] || (S.geoLoaded[k] = f().catch(e => console.warn('CLEAR+: map data not loaded:', e.message)).then(() => { ready[k] = true; }));
  const polygons = async (k, level) => { S.geo[k] = ((await api(`/organisationUnits?filter=level:eq:${level}&fields=id,name,path,geometry&paging=false`)).organisationUnits || []).filter(u => u.geometry && /Polygon/.test(u.geometry.type)); };
  return Promise.all([
    once('points', async () => { (await api(`/programs/${S.cfg.programId}?fields=organisationUnits[id,geometry]`)).organisationUnits.forEach(o => { if (S.ous[o.id]) S.ous[o.id].geometry = o.geometry; }); }),
    once('region', () => polygons('region', S.levels.region)), withSub && S.levels.sub ? once('sub', () => polygons('sub', S.levels.sub)) : null]);
}

// ------------------------------------------------------------------ scoring engine
const multi = s => (s ? String(s).split(',').map(x => x.trim()).filter(Boolean) : []);
const n0 = s => (s === undefined || s === '' || s === null) ? null : Number(s);
function valuesOf(ev) { const v = {}; (ev.dataValues || []).forEach(dv => { const c = S.codeByDe[dv.dataElement]; if (c) v[c.slice(S.cfg.dePrefix.length)] = dv.value; }); return v; }
function facKind(v) { const t = v.FAC_TYPE; if (!t) return null; if (S.cfg.facilityTypes.hospital.includes(t)) return 'HOSP'; if (S.cfg.facilityTypes.phc.includes(t)) return 'PHC'; return null; }
const inScope = (it, kind) => !((it.scope === 'HOSP' && kind === 'PHC') || (it.scope === 'PHC' && kind === 'HOSP'));
function bandOf(score) { if (score == null) return null; const B = S.cfg.scoring.bands; return B.find(b => score >= b.min && score <= b.max) || B[B.length - 1]; }
function riskBand(p) { if (p == null) return null; const r = Math.max(1, Math.round(p)); return (S.cfg.scoring.riskBands.find(b => r >= b.min && r <= b.max) || {}).label; }
function scoreOf(items, v) {
  const pts = S.cfg.scoring.points; let nm = 0, den = 0, dk = 0, na = 0, blank = 0, H = 0, M = 0, L = 0;
  items.forEach(it => { const a = v[it.id]; if (!a) { blank++; return; } if (S.cfg.scoring.exclude.includes(a)) { na++; return; }
    den++; nm += pts[a] ?? 0; if (a === 'DK') dk++; if (a === 'HIGH') H++; if (a === 'MEDIUM') M++; if (a === 'LOW') L++; });
  const score = den ? (nm / (2 * den)) * 100 : null;
  return { score, den, dk, na, blank, H, M, L, total: items.length, confidence: den ? 1 - dk / den : null,
    optimistic: (den - dk) ? (nm / (2 * (den - dk))) * 100 : null, band: bandOf(score) };
}
const hazardGroupOf = code => { const h = S.cfg.hazards[code]; return h ? h.group : null; };
function compute(ev) {
  const C = S.cfg, v = valuesOf(ev), kind = facKind(v), items = C.items.filter(it => inScope(it, kind));
  const overall = scoreOf(items, v);
  const modules = C.modules.filter(m => items.some(i => i.module === m.code)).map(m => ({ ...m, ...scoreOf(items.filter(i => i.module === m.code), v) }));
  const components = Object.entries(C.components).map(([k, label]) => ({ code: k, label, ...scoreOf(items.filter(i => i.component === k), v) })).filter(c => c.total);
  const withCore = g => items.filter(i => i.hazards.includes(g) || (C.scoring.hazardReadinessIncludesALL && i.hazards.includes('ALL')));
  const priority = [1, 2, 3].map(n => {
    const code = v[`HAZ_${n}`]; if (!code) return null; const group = hazardGroupOf(code);
    const lik = n0(v[`HAZ_${n}_LIK`]), imp = n0(v[`HAZ_${n}_IMP`]); const rs = group ? scoreOf(withCore(group), v) : { score: null };
    const prio = (lik && imp && rs.score != null) ? lik * imp * (1 - rs.score / 100) : null;
    return { rank: n, code, label: (C.hazards[code] || {}).label || code, group, groupLabel: C.hazardGroups[group] || '—', lik, imp, readiness: rs.score,
      confidence: rs.confidence, priority: prio, risk: riskBand(prio), peak: multi(v[`HAZ_${n}_PEAK`]).map(m => (C.optionLabels.MONTHS || {})[m] || m) };
  }).filter(Boolean);
  const groups = new Set([...multi(v.HAZ_INTERNAL), ...multi(v.HAZ_EXTERNAL)].map(hazardGroupOf).filter(Boolean)); priority.forEach(p => p.group && groups.add(p.group));
  const hazardTable = [...groups].map(g => ({ group: g, label: C.hazardGroups[g], ...scoreOf(withCore(g), v), specific: scoreOf(items.filter(i => i.hazards.includes(g)), v) }))
    .sort((a, b) => (a.score ?? 999) - (b.score ?? 999));
  const flags = items.filter(i => i.redFlag && v[i.id] === 'LOW').map(i => ({ id: i.id, text: i.target, module: i.module }));
  if (v.WASH_SUPPLY === 'NONE') flags.unshift({ id: 'WASH_SUPPLY', text: window.CLR.t('No water supply at the facility'), module: 'WASH' });
  if (['UNPROT_WELL', 'SURFACE'].includes(v.WASH_SOURCE) && ['LOW', undefined].includes(v.WASH_02)) flags.push({ id: 'WASH_SOURCE', text: window.CLR.t('Unimproved primary water source without proven treatment'), module: 'WASH' });
  if (multi(v.WASH_SANITATION).includes('OPEN_DEF')) flags.push({ id: 'WASH_SANITATION', text: window.CLR.t('Open defecation reported at the facility'), module: 'WASH' });
  const hazPrio = {}; priority.forEach(p => { if (p.group && p.priority != null) hazPrio[p.group] = Math.max(hazPrio[p.group] || 0, p.priority); });
  const gapW = { LOW: 2, DK: 1.5, MEDIUM: 1 };
  const actions = items.filter(i => gapW[v[i.id]]).map(i => {
    const a = v[i.id];
    const hp = Math.max(0, ...i.hazards.map(h => hazPrio[h] || 0), i.hazards.includes('ALL') ? Math.max(0, ...Object.values(hazPrio)) * 0.5 : 0);
    const p = gapW[a] * (1 + hp / 25) * (i.redFlag && a === 'LOW' ? 2 : 1);
    const tpl = (i.recommendations && i.recommendations[a]) || C.recommendationTemplates[a] || '{target}';
    const tgt = /^[A-Z][a-z]/.test(i.target) ? i.target.charAt(0).toLowerCase() + i.target.slice(1) : i.target;
    let horizon;
    if (i.owner === 'N' || i.owner === 'D') horizon = (i.redFlag && a === 'LOW') ? 'System ask (urgent)' : 'System ask';
    else if (i.cost === 'C') horizon = 'Investment';
    else if ((i.redFlag && a === 'LOW') || i.cost === 'L') horizon = 'Immediate (0–3 months)';
    else horizon = 'Short term (3–12 months)';
    return { id: i.id, module: i.module, answer: a, text: tpl.replace('{target}', tgt), target: i.target, priority: p, horizon, cost: C.cost[i.cost], owner: C.owner[i.owner],
      ownerCode: i.owner, costCode: i.cost, component: C.components[i.component], redFlag: i.redFlag && a === 'LOW', hazards: i.hazards.filter(h => h !== 'ALL') };
  }).sort((x, y) => y.priority - x.priority);
  return { ev, v, kind, overall, modules, components, priority, hazardTable, flags, actions, indicators: indicators(v) };
}
function indicators(v) {
  const I = S.cfg.indicators, out = {};
  const improved = ['UTILITY', 'BOREHOLE', 'PROT_WELL', 'RAIN'], onPrem = ['PIPED_IN', 'PIPED_OUT', 'NONPIPED_ON'], issues = multi(v.WASH_WATER_ISSUES);
  let water = null;
  if (v.WASH_SUPPLY === 'NONE' || ['UNPROT_WELL', 'SURFACE'].includes(v.WASH_SOURCE)) water = 'No service';
  else if (improved.includes(v.WASH_SOURCE) || v.WASH_SOURCE === 'TANKER') water = (improved.includes(v.WASH_SOURCE) && onPrem.includes(v.WASH_SUPPLY) && !issues.includes('NOT_ALWAYS')) ? 'Basic' : 'Limited';
  const san = multi(v.WASH_SANITATION), impSan = ['FLUSH_SEWER', 'FLUSH_SEPTIC', 'PIT_SLAB', 'COMPOST'];
  let sanitation = null; if (san.length) sanitation = san.some(s => impSan.includes(s)) ? ((v.WASH_06 === 'HIGH' && v.WASH_07 && v.WASH_07 !== 'LOW') ? 'Basic' : 'Limited') : 'No service';
  const lvl = (a, b) => (!a && !b) ? null : (a === 'HIGH' && (b === 'HIGH' || !b)) ? 'Basic' : (a === 'LOW' && (b === 'LOW' || !b)) ? 'No service' : 'Limited';
  out.jmp = { Water: water, Sanitation: sanitation, Hygiene: lvl(v.WASH_21, v.WASH_08), 'Health care waste': lvl(v.WASH_12, v.WASH_13), 'Environmental cleaning': lvl(v.WASH_26, v.WASH_27) };
  const opd = n0(v.HS_OPD_3M), beds = n0(v.HS_BEDS), occ = n0(v.HS_OCCUPANCY);
  const opdDay = opd != null ? opd / 90 : null, inpDay = beds != null ? beds * ((occ != null ? occ : 100) / 100) : null;
  out.waterDemand = (opdDay != null || inpDay != null) ? (opdDay || 0) * I.waterLitres.opdPerVisit + (inpDay || 0) * I.waterLitres.inpatientPerBedDay : null;
  out.waterReserve = out.waterDemand != null ? out.waterDemand * I.waterLitres.reserveDays : null;
  out.stockoutRate = v.HS_STOCKOUT_LIST !== undefined || v.HS_SERVICES ? multi(v.HS_STOCKOUT_LIST).length / I.tracerMedicineCount * 100 : null;
  out.equipAvail = v.HS_EQUIP_GAP_LIST !== undefined || v.HS_SERVICES ? (1 - multi(v.HS_EQUIP_GAP_LIST).length / I.basicEquipmentCount) * 100 : null;
  out.occupancy = occ; out.daysOver85 = n0(v.HS_DAYS_OVER85); out.edWait = n0(v.HS_ED_WAIT);
  const cad = S.cfg.context.filter(c => c.id.startsWith('HWF_N_')).map(c => n0(v[c.id]));
  out.staffTotal = cad.some(x => x != null) ? cad.reduce((s, x) => s + (x || 0), 0) : null;
  const sk = ['DOC', 'NURSE', 'MIDW'].map(c => n0(v['HWF_N_' + c])), skilled = sk.some(x => x != null) ? sk.reduce((s, x) => s + (x || 0), 0) : null, ca = n0(v.FAC_CATCHMENT);
  out.skilledPer10k = (skilled != null && ca) ? skilled / ca * 10000 : null;
  const kwh = ['INF_KWH_M1', 'INF_KWH_M2', 'INF_KWH_M3'].map(k => n0(v[k])).filter(x => x != null), fuel = ['INF_FUEL_M1', 'INF_FUEL_M2', 'INF_FUEL_M3'].map(k => n0(v[k])).filter(x => x != null);
  out.kwhMonth = avg(kwh); out.fuelMonth = avg(fuel);
  out.scope1 = out.fuelMonth != null ? out.fuelMonth * 12 * I.fuelKgCO2PerLitre / 1000 : null;
  out.scope2 = (out.kwhMonth != null && I.gridKgCO2PerKWh) ? out.kwhMonth * 12 * I.gridKgCO2PerKWh / 1000 : null;
  return out;
}

// ------------------------------------------------------------------ AI
const PROVIDERS = {
  openai: { label: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', style: 'openai', auth: k => ({ Authorization: 'Bearer ' + k }), placeholder: 'your OpenAI model name' },
  anthropic: { label: 'Anthropic Claude', url: 'https://api.anthropic.com/v1/messages', style: 'anthropic', auth: k => ({ 'x-api-key': k }), headers: { 'anthropic-version': '2023-06-01' }, placeholder: 'e.g. claude-sonnet-5-5' },
  deepseek: { label: 'DeepSeek', url: 'https://api.deepseek.com/chat/completions', style: 'openai', auth: k => ({ Authorization: 'Bearer ' + k }), placeholder: 'e.g. deepseek-chat' },
  local: { label: 'Local LLM (OpenAI-compatible: Ollama, LM Studio, vLLM)', url: 'http://localhost:11434/v1/chat/completions', style: 'openai', auth: k => (k ? { Authorization: 'Bearer ' + k } : {}), placeholder: 'e.g. llama3.1' },
  custom: { label: 'Other OpenAI-compatible endpoint', url: '', style: 'openai', auth: k => ({ Authorization: 'Bearer ' + k }), placeholder: 'model name' },
};
const SYSTEM_PROMPT = `You are a WHO technical adviser on climate-resilient, environmentally sustainable and emergency-ready health facilities.
You receive structured results of CLEAR+ assessments. Use ONLY the data provided; do not invent figures. Where data is missing or confidence is low, say so.
Audience: {audience}. Write concise, practical recommendations: (1) a 3-sentence situation summary; (2) the top priorities linked to red flags and the highest-risk hazards;
(3) quick wins; (4) investments and requests to district/national level; (5) data gaps to fix. Refer to item IDs in brackets. Keep it under 450 words.
Format the answer in Markdown: use "## " headings for each part, "- " bullet points, **bold** for key figures, and a pipe table only if it helps. Do not wrap the answer in a code block.`;
async function callAI(system, user) {
  const st = S.aiSettings, p = PROVIDERS[st.provider];
  if (!p) throw new Error('No AI provider configured (Settings).'); if (!st.model) throw new Error('No model set (Settings → AI provider).');
  const body = p.style === 'anthropic'
    ? { model: st.model, max_tokens: 1500, temperature: Number(st.temperature ?? 0.2), system, messages: [{ role: 'user', content: user }] }
    : { model: st.model, temperature: Number(st.temperature ?? 0.2), messages: [{ role: 'system', content: system }, { role: 'user', content: user }] };
  let res;
  if (st.mode === 'browser') {
    if (st.provider !== 'local') throw new Error('Direct browser mode is only allowed for a local LLM.');
    if (!isLocalUrl(st.url || p.url)) throw new Error(window.CLR.t('Direct browser mode only accepts an address on this computer or a private network.'));
    const r = await fetch(st.url || p.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    res = await r.json(); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { body: res });
  } else {
    if (!st.routeId) throw new Error('AI route not created yet (Settings → AI provider → Save).');
    res = await api(`/routes/${st.routeId}/run`, { method: 'POST', body: JSON.stringify(body) });
  }
  if (p.style === 'anthropic') return (res.content || []).map(c => c.text || '').join('\n') || JSON.stringify(res);
  return res.choices?.[0]?.message?.content || JSON.stringify(res);
}
async function saveRoute(n, key, prev) {
  const p = PROVIDERS[n.provider], code = routeCode(), want = routeAccess(await accessGroups());
  const route = { code, name: 'CLEAR+ AI (' + p.label + ')', url: n.url || p.url, disabled: false, headers: { ...(p.headers || {}) }, responseTimeoutSeconds: 60 }; /* AI answers take longer than the 5 s DHIS2 default */
  const ah = p.auth(key); if (key && Object.keys(ah).length) route.auth = { type: 'api-headers', headers: ah };
  const existing = await findRoute('id,url,auth,sharing');
  /* private from the moment it is created: no public access, only the app's user groups */
  const old = (existing && existing.sharing) || {};
  route.sharing = { ...(old.owner ? { owner: old.owner } : {}), public: want.pub, external: false, users: old.users || {}, userGroups: { ...(old.userGroups || {}), ...Object.fromEntries(Object.entries(want.groups).map(([id, access]) => [id, { id, access }])) } };
  if (existing) {
    if (!key && existing.auth) { if (route.url !== existing.url || prev.provider !== n.provider) throw new Error('Changing provider or URL requires re-entering the API key.'); await setSharing('route', existing.id, want); return existing.id; }
    await api(`/routes/${existing.id}`, { method: 'PUT', body: JSON.stringify(route) }); await setSharing('route', existing.id, want); return existing.id;
  }
  const res = await api('/routes', { method: 'POST', body: JSON.stringify(route) });
  const id = (res.response && res.response.uid) || (await findRoute('id')).id; await setSharing('route', id, want); return id;
}

Object.assign(window.CLR = window.CLR || {}, { S, DEFAULT_THEME, DEFAULT_MAP, esc, pct, num, round, avg, multi, api, dsGet, dsPut, boot, loadData, saveView, applyTheme,
  bandOf, riskBand, scoreOf, compute, localizeConfig, PROVIDERS, SYSTEM_PROMPT, callAI, saveRoute,
  FONTS, cleanMap, cleanTheme, tileUrl, aiUrlOk, isLocalUrl, isAdmin, checkAccess, applyAccess,
  cleanLevels, ensureValues, ensureGeo, recompute });
})();
