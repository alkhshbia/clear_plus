/* Tile basemap + SVG overlay map. No library; plain positioned <img> tiles so html2canvas can capture it for PDF/Word. */
(function () {
'use strict';
const C = window.CLR;
const BASEMAPS = {
  'esri-gray': { label: 'Light grey (Esri Canvas)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri, HERE, Garmin, OpenStreetMap contributors' },
  'esri-street': { label: 'Streets (Esri)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri' },
  'carto-light': { label: 'Light (CARTO Positron) — may need a CARTO key', url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors © CARTO' },
  'carto-voyager': { label: 'Streets (CARTO Voyager) — may need a CARTO key', url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors © CARTO' },
  'carto-dark': { label: 'Dark (CARTO Dark Matter) — may need a CARTO key', url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors © CARTO' },
  'osm': { label: 'OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', attr: '© OpenStreetMap contributors' },
  'esri-imagery': { label: 'Satellite (Esri World Imagery)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri, Maxar, Earthstar Geographics' },
  'esri-topo': { label: 'Topographic (Esri)', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}', attr: 'Tiles © Esri' },
  'none': { label: 'No basemap (boundaries only)', url: '', attr: '' },
  'custom': { label: 'Custom tile URL', url: '', attr: '' },
};
const specs = {}; let seq = 0;
const lon2x = (lon, z) => (lon + 180) / 360 * 256 * Math.pow(2, z);
const lat2y = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * Math.pow(2, z); };
function rings(g) { if (!g) return []; if (g.type === 'Polygon') return [g.coordinates]; if (g.type === 'MultiPolygon') return g.coordinates; return []; }
function bbox(geoms, pts) {
  let a = [180, 90, -180, -90];
  const add = c => { a[0] = Math.min(a[0], c[0]); a[1] = Math.min(a[1], c[1]); a[2] = Math.max(a[2], c[0]); a[3] = Math.max(a[3], c[1]); };
  geoms.forEach(g => rings(g).forEach(p => p.forEach(r => r.forEach(add)))); (pts || []).forEach(p => add([p.lon, p.lat]));
  return a[0] > a[2] ? null : a;
}
function labelPoint(g) {
  let best = null, ba = 0;
  rings(g).forEach(p => { const r = p[0]; let ar = 0, cx = 0, cy = 0; for (let i = 0; i < r.length - 1; i++) { const f = r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; ar += f; cx += (r[i][0] + r[i + 1][0]) * f; cy += (r[i][1] + r[i + 1][1]) * f; }
    if (Math.abs(ar) > ba && ar) { ba = Math.abs(ar); best = [cx / (3 * ar), cy / (3 * ar)]; } });
  return best;
}
/* spec: { regions:[{id,name,geometry,fill}], subs:[geometry], points:[{lat,lon,color,r,title,ring}], height, legend:[{color,label}], title } */
function placeholder(spec) {
  const id = 'map' + (++seq); spec.zoom = 0; spec.pan = [0, 0]; specs[id] = spec;
  const ms = C.S.mapSettings;
  return `<div class="cmap" data-map="${id}" style="height:${C.esc(Number(spec.height) || ms.height)}px"></div>
    ${spec.legend && spec.legend.length ? `<div class="legend">${spec.legend.map(l => `<span><i style="background:${C.esc(l.color)}"></i>${C.esc(l.label)}</span>`).join('')}</div>` : ''}`;
}
function draw(el) {
  const spec = specs[el.dataset.map]; if (!spec) return;
  const ms = C.S.mapSettings, W = el.clientWidth || 800, H = Number(spec.height) || ms.height;
  const bb = bbox(spec.regions.map(r => r.geometry).concat(spec.subs || []), spec.points);
  if (!bb) { el.innerHTML = '<div class="muted" style="padding:20px">' + C.esc(C.t('No boundaries or coordinates available.')) + '</div>'; return; }
  const pad = 24, bw = lon2x(bb[2], 0) - lon2x(bb[0], 0), bh = lat2y(bb[1], 0) - lat2y(bb[3], 0);
  let z = Math.floor(Math.log2(Math.min((W - 2 * pad) / Math.max(bw, 1e-9), (H - 2 * pad) / Math.max(bh, 1e-9))));
  z = Math.max(2, Math.min(17, z + spec.zoom));
  const cx = (lon2x(bb[0], z) + lon2x(bb[2], z)) / 2 + spec.pan[0] * Math.pow(2, spec.zoom), cy = (lat2y(bb[1], z) + lat2y(bb[3], z)) / 2 + spec.pan[1] * Math.pow(2, spec.zoom);
  const left = cx - W / 2, top = cy - H / 2;
  const P = c => [(lon2x(c[0], z) - left).toFixed(1), (lat2y(c[1], z) - top).toFixed(1)];
  const bm = ms.basemap === 'custom' ? { url: ms.customUrl, attr: ms.customAttribution } : (BASEMAPS[ms.basemap] || BASEMAPS['esri-gray']);
  let tiles = '';
  if (bm.url) {
    const n = Math.pow(2, z);
    for (let tx = Math.floor(left / 256); tx <= Math.floor((left + W) / 256); tx++)
      for (let ty = Math.floor(top / 256); ty <= Math.floor((top + H) / 256); ty++) {
        if (ty < 0 || ty >= n) continue;
        const x = ((tx % n) + n) % n, s = 'abc'[(x + ty) % 3];
        const url = bm.url.replace('{s}', s).replace('{z}', z).replace('{x}', x).replace('{y}', ty);
        tiles += `<img class="tile" crossorigin="anonymous" src="${C.esc(url)}" style="left:${Math.round(tx * 256 - left)}px;top:${Math.round(ty * 256 - top)}px;opacity:${C.esc(ms.opacity)}" alt="">`;
      }
  }
  const pathOf = g => rings(g).map(p => p.map(r => 'M' + r.map(c => P(c).join(' ')).join('L') + 'Z').join('')).join('');
  const subs = (spec.subs || []).map(g => `<path d="${pathOf(g)}" fill="none" stroke="${C.esc(ms.subBorderColor)}" stroke-width="${C.esc(ms.subBorderWidth)}" stroke-dasharray="3 2"/>`).join('');
  const regs = spec.regions.map(r => `<path d="${pathOf(r.geometry)}" fill="${C.esc(r.fill || 'none')}" fill-opacity="${C.esc(r.fill ? ms.fillOpacity : 0)}" stroke="${C.esc(ms.borderColor)}" stroke-width="${C.esc(ms.borderWidth)}"><title>${C.esc(r.name + (r.tip ? ': ' + r.tip : ''))}</title></path>`).join('');
  const pts = (spec.points || []).slice().sort((a, b) => (a.r || 0) - (b.r || 0)).map(p => { const [x, y] = P([p.lon, p.lat]);
    return `${p.ring ? `<circle cx="${x}" cy="${y}" r="${C.esc(Number(p.r || ms.pointSize) + 5)}" fill="none" stroke="#111" stroke-width="2"/>` : ''}<circle cx="${x}" cy="${y}" r="${C.esc(p.r || ms.pointSize)}" fill="${C.esc(p.color)}" stroke="#fff" stroke-width="1.5"><title>${C.esc(p.title)}</title></circle>`; }).join('');
  const labels = ms.showLabels ? spec.regions.map(r => { const lp = labelPoint(r.geometry); if (!lp) return ''; const [x, y] = P(lp);
    return `<text x="${x}" y="${y}" text-anchor="middle" class="maplbl">${C.esc(r.name)}</text>`; }).join('') : '';
  el.innerHTML = `<div class="tiles">${tiles}</div><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${regs}${subs}${pts}${labels}</svg>
    <div class="map-ctl no-print" data-html2canvas-ignore="true"><button data-mz="1" title="Zoom in">+</button><button data-mz="-1" title="Zoom out">−</button><button data-mz="0" title="Reset">⟲</button></div>
    ${bm.attr ? `<div class="map-attr">${C.esc(bm.attr)}</div>` : ''}`;
}
function drawAll(root) { (root || document).querySelectorAll('.cmap[data-map]').forEach(draw); }
function waitTiles(root) {
  return Promise.all([...(root || document).querySelectorAll('img.tile')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; setTimeout(ok, 8000); })));
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mz]'); if (!b) return; const el = b.closest('.cmap'); const sp = specs[el.dataset.map];
  const d = +b.dataset.mz; if (d === 0) { sp.zoom = 0; sp.pan = [0, 0]; } else sp.zoom = Math.max(-3, Math.min(6, sp.zoom + d)); draw(el);
});
let drag = null;
document.addEventListener('mousedown', e => { const el = e.target.closest('.cmap'); if (!el || e.target.closest('.map-ctl')) return; drag = { el, x: e.clientX, y: e.clientY }; e.preventDefault(); });
document.addEventListener('mouseup', e => {
  if (!drag) return; const sp = specs[drag.el.dataset.map], dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 3) { const f = Math.pow(2, sp.zoom); sp.pan = [sp.pan[0] - dx / f, sp.pan[1] - dy / f]; draw(drag.el); } drag = null;
});
let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => drawAll(document.getElementById('report')), 200); });
C.map = { BASEMAPS, placeholder, draw, drawAll, waitTiles, rings };
})();
