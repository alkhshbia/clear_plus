/* Minimal, safe Markdown renderer for AI-generated text.
   All input is HTML-escaped first; only a fixed set of Markdown constructs is turned into HTML.
   Supports: headings, paragraphs, bold/italic, inline code, links (http/https only), bullet and numbered lists
   (one nesting level), pipe tables, block quotes and horizontal rules. */
(function () {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function inline(s) {
  const codes = [];
  s = esc(s).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+?)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>').replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[+i]}</code>`);
}
const isTableSep = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
function md(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  let html = '', i = 0, para = [];
  const flushPara = () => { if (para.length) { html += `<p>${para.map(inline).join('<br>')}</p>`; para = []; } };
  while (i < lines.length) {
    const line = lines[i], t = line.trim();
    if (!t) { flushPara(); i++; continue; }
    let m;
    if ((m = /^(#{1,6})\s+(.*?)\s*#*$/.exec(t))) { flushPara(); const lv = m[1].length <= 2 ? 4 : m[1].length === 3 ? 5 : 6; html += `<h${lv}>${inline(m[2])}</h${lv}>`; i++; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flushPara(); html += '<hr>'; i++; continue; }
    if (t.startsWith('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      flushPara(); const head = cells(t); i += 2; const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(cells(lines[i])); i++; }
      html += `<table class="md-table"><thead><tr>${head.map(h => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${head.map((_, k) => `<td>${inline(r[k] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      continue;
    }
    if (/^>\s?/.test(t)) { flushPara(); const q = []; while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; } html += `<blockquote>${md(q.join('\n'))}</blockquote>`; continue; }
    if (/^\s*([-*+•]|\d+[.)])\s+/.test(line)) {
      flushPara();
      const ordered = /^\s*\d+[.)]\s+/.test(line), base = line.match(/^\s*/)[0].length;
      let out = '', open = false, sub = null, subOrdered = false;
      const closeSub = () => { if (sub) { out += `<${subOrdered ? 'ol' : 'ul'}>${sub.join('')}</${subOrdered ? 'ol' : 'ul'}>`; sub = null; } };
      while (i < lines.length) {
        const l = lines[i]; if (!l.trim()) { if (i + 1 < lines.length && /^\s*([-*+•]|\d+[.)])\s+/.test(lines[i + 1])) { i++; continue; } break; }
        const mm = /^(\s*)([-*+•]|\d+[.)])\s+(.*)$/.exec(l);
        if (mm && mm[1].length > base + 1) { if (!sub) { sub = []; subOrdered = /\d/.test(mm[2]); } sub.push(`<li>${inline(mm[3])}</li>`); i++; continue; }
        if (mm && /\d/.test(mm[2]) !== ordered) break;
        if (mm) { closeSub(); if (open) out += '</li>'; out += `<li>${inline(mm[3])}`; open = true; i++; continue; }
        if (/^\s{2,}\S/.test(l) && open) { out += ' ' + inline(l.trim()); i++; continue; }
        break;
      }
      closeSub(); if (open) out += '</li>';
      html += `<${ordered ? 'ol' : 'ul'}>${out}</${ordered ? 'ol' : 'ul'}>`; continue;
    }
    para.push(t); i++;
  }
  flushPara();
  return html;
}
window.CLR = window.CLR || {}; window.CLR.md = md;
})();
