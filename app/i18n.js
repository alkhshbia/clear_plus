/* CLEAR+ i18n. English text is the key. Lookup order: dataStore override (clearplus/i18n-<lang>) → built-in (i18n-data.js) → English.
   Language: in-app choice (localStorage) → DHIS2 user interface language (keyUiLocale) → English. */
(function () {
'use strict';
const C = window.CLR, S = C.S;
const LANGS = { en: { name: 'English', native: 'English', dir: 'ltr', ai: 'English' }, fr: { name: 'French', native: 'Français', dir: 'ltr', ai: 'French' }, ar: { name: 'Arabic', native: 'العربية', dir: 'rtl', ai: 'Arabic' } };
const BUILTIN = window.CLR_I18N || {};
const I = { lang: 'en', overrides: {}, used: new Set() };
const fill = (s, p, enc) => p ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in p ? (enc ? enc(p[k]) : String(p[k] ?? '')) : m) : String(s);
function lookup(s) {
  if (s == null || s === '') return '';
  s = String(s); I.used.add(s);
  if (I.lang === 'en') return (I.overrides.en || {})[s] || s;
  return (I.overrides[I.lang] || {})[s] || (BUILTIN[I.lang] || {})[s] || s;
}
/* t: plain text with {param} substitution. th: translated template is escaped; params are inserted as given (already HTML). */
C.t = (s, p) => fill(lookup(s), p);
C.th = (s, p) => fill(C.esc(lookup(s)), p);
C.LANGS = LANGS;
C.i18n = I;
C.lang = () => I.lang;
C.isRtl = () => LANGS[I.lang].dir === 'rtl';
C.builtinDict = l => BUILTIN[l] || {};

async function initI18n() {
  let l = null;
  try { l = localStorage.getItem('clearplus:lang'); } catch (e) { }
  if (!LANGS[l]) {
    try { const u = await C.api('/userSettings/keyUiLocale'); l = String(typeof u === 'string' ? u : (u && u.keyUiLocale) || '').slice(0, 2); } catch (e) { l = null; }
  }
  I.lang = LANGS[l] ? l : 'en';
  const [ar, fr, en] = await Promise.all(['ar', 'fr', 'en'].map(x => C.dsGet('i18n-' + x).catch(() => null)));
  I.overrides = { ar: ar || {}, fr: fr || {}, en: en || {} };
  applyDir();
}
function applyDir() {
  const h = document.documentElement; h.lang = I.lang; h.dir = LANGS[I.lang].dir;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = C.t(el.dataset.i18n); });
}
function setLang(l) { if (!LANGS[l]) return; I.lang = l; try { localStorage.setItem('clearplus:lang', l); } catch (e) { } applyDir(); }
C.initI18n = initI18n; C.setLang = setLang; C.applyDir = applyDir;
})();
