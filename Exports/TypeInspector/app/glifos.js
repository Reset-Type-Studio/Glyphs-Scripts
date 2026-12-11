// Dibuja los glifos señalados por un chequeo, con el problema marcado encima.
// Usa harfbuzzjs (la misma biblioteca que la web oficial de FontSpector): soporta TrueType, CFF, CFF2
// y variables en cualquier posición del espacio de diseño.
import { esc } from './markdown.js';
import { traducir } from './traduccion.js';
import { L, idioma } from './i18n.js';

let hbCarga = null;
const hb = () => (hbCarga ||= import('./vendor/harfbuzzjs/index.mjs'));
const fuentes = new Map(); // nombre+posición → { font, upm, asc, desc, xh, cap }

async function fuente(nombre, bytes, ubicacion) {
  const clave = nombre + '|' + JSON.stringify(ubicacion || {});
  if (fuentes.has(clave)) return fuentes.get(clave);
  const H = await hb();
  const face = new H.Face(new H.Blob(bytes.slice().buffer));
  const font = new H.Font(face);
  if (ubicacion && Object.keys(ubicacion).length) font.setVariations(Object.entries(ubicacion).map(([t, v]) => new H.Variation(t, v)));
  const ext = font.hExtents();
  const m = (tag) => { try { return font.getMetricPosition(H.MetricsTag[tag]); } catch { return undefined; } };
  const info = { font, upm: face.upem, asc: ext.ascender, desc: ext.descender, xh: m('X_HEIGHT'), cap: m('CAP_HEIGHT') };
  fuentes.set(clave, info);
  return info;
}

// "Line(Line { p0: (407.0, 541.0), p1: (51.0, 540.0) })" → [[407,541],[51,540]]
const puntos = (s) => [...String(s || '').matchAll(/\((-?[\d.]+),\s*(-?[\d.]+)\)/g)].map(m => [+m[1], +m[2]]);

// Agrupa los GlyphProblem de un mensaje por glifo (y posición del variable)
export function problemasDeGlifo(metadata) {
  const grupos = new Map();
  for (const m of metadata || []) {
    const g = m.GlyphProblem;
    if (!g || g.glyph_id == null) continue;
    const clave = g.glyph_id + '|' + JSON.stringify(g.userspace_location || {});
    if (!grupos.has(clave)) grupos.set(clave, { id: g.glyph_id, nombre: String(g.glyph_name || '').replace(/\s*\(U\+[0-9A-F]+\)$/, ''), ubicacion: g.userspace_location || null, marcas: [] });
    grupos.get(clave).marcas.push(g);
  }
  return [...grupos.values()];
}

function marcasSVG(g, r, etiquetas) {
  let out = '';
  for (const p of g.marcas) {
    const a = p.actual || {}, e = p.expected || {};
    // segmentos involucrados
    let seg = [];
    if (a.prev_seg_start) seg = [a.prev_seg_start, a.prev_seg_end, a.cur_seg_start, a.cur_seg_end];
    else if (a.p0 && a.p1) seg = [a.p0, a.p1, a.p2].filter(Boolean);
    else if (a.segment) seg = puntos(a.segment);
    if (seg.length > 1) out += `<polyline class="seg" points="${seg.map(q => q.join(',')).join(' ')}" stroke-width="${r * 0.55}"/>`;
    // línea esperada (puntos casi alineados)
    if (e.y != null && e.line_name) {
      out += `<line class="esperada" x1="-100000" x2="100000" y1="${e.y}" y2="${e.y}" stroke-width="${r * 0.3}" stroke-dasharray="${r * 1.4} ${r}"/>`;
      if (etiquetas) out += `<text class="etq" x="${(p.position?.[0] ?? 0) + r * 2.2}" y="${-e.y - r}" font-size="${r * 2.6}">${esc(e.line_name)} ${e.y}</text>`;
    }
    if (p.position) {
      const [x, y] = p.position;
      out += `<circle class="marca" cx="${x}" cy="${y}" r="${r}" stroke-width="${r * 0.45}"/>`;
      if (etiquetas) out += `<text class="etq" x="${x + r * 1.8}" y="${-y + r * 3.4}" font-size="${r * 2.6}">${Math.round(x * 10) / 10}, ${Math.round(y * 10) / 10}</text>`;
    }
  }
  return out;
}

async function svgGlifo(nombreArchivo, bytes, g, grande) {
  const f = await fuente(nombreArchivo, bytes, g.ubicacion);
  const path = f.font.glyphToPath(g.id);
  const adv = f.font.glyphHAdvance(g.id);
  const ext = f.font.glyphExtents(g.id) || { xBearing: 0, yBearing: 0, width: 0, height: 0 };
  const pts = g.marcas.flatMap(p => [p.position, ...(p.actual?.prev_seg_start ? [p.actual.prev_seg_start, p.actual.prev_seg_end] : [])]).filter(Boolean);
  const xs = [0, adv, ext.xBearing, ext.xBearing + ext.width, ...pts.map(p => p[0])];
  const ys = [f.asc, f.desc, ext.yBearing, ext.yBearing + ext.height, ...pts.map(p => p[1])];
  const pad = f.upm * 0.08;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
  const r = (y1 - y0) * (grande ? 0.012 : 0.025);
  const lineas = [['base', 0], ['x', f.xh], ['cap', f.cap], ['asc', f.asc], ['desc', f.desc]].filter(([, v]) => v);
  // Coordenadas de fuente (y hacia arriba): se invierte con scale(1,-1); los textos van sin invertir.
  return `<svg class="glifo-svg" viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" role="img" aria-label="${esc(g.nombre)}">
    <g transform="scale(1,-1)">
      ${lineas.map(([n, v]) => `<line class="metrica${n === 'base' ? ' base' : ''}" x1="${x0}" x2="${x1}" y1="${v}" y2="${v}"/>`).join('')}
      <line class="metrica avance" x1="0" x2="0" y1="${y0}" y2="${y1}"/><line class="metrica avance" x1="${adv}" x2="${adv}" y1="${y0}" y2="${y1}"/>
      <path class="contorno" d="${path}"/>
      ${marcasSVG(g, r, false)}
    </g>
    ${grande ? `<g>${marcasSVG({ marcas: [] }, r, true)}${g.marcas.map(p => (p.position ? `<text class="etq" x="${p.position[0] + r * 1.8}" y="${-p.position[1] + r * 3.4}" font-size="${r * 2.4}">${Math.round(p.position[0] * 10) / 10}, ${Math.round(p.position[1] * 10) / 10}</text>` : '') + (p.expected?.y != null && p.expected?.line_name ? `<text class="etq esperada-t" x="${x0 + r}" y="${-p.expected.y - r}" font-size="${r * 2.4}">${esc(p.expected.line_name)} = ${p.expected.y}</text>` : '')).join('')}</g>` : ''}
  </svg>`;
}

const describe = (g) => {
  const p = g.marcas[0] || {};
  if (p.actual?.contour_count != null) return L(`has ${p.actual.contour_count} contour${p.actual.contour_count === 1 ? '' : 's'}; expected ${(p.expected?.allowed_counts || []).join(' or ')}`,
    `tiene ${p.actual.contour_count} contorno${p.actual.contour_count === 1 ? '' : 's'}; se esperaba ${(p.expected?.allowed_counts || []).join(' o ')}`);
  if (g.marcas.length > 1) return L(`${g.marcas.length} points`, `${g.marcas.length} puntos`);
  return '';
};
const ubic = (u) => (u ? Object.entries(u).map(([k, v]) => `${k}=${v}`).join(' ') : '');

export async function pintarGaleria(cont, archivo, bytes, metadata, max = 36) {
  const grupos = problemasDeGlifo(metadata);
  cont.innerHTML = `<p class="glifos-cargando">${L('Drawing…', 'Dibujando…')}</p>`;
  try {
    const items = [];
    for (const g of grupos.slice(0, max)) {
      items.push(`<button class="glifo" data-glifo="${grupos.indexOf(g)}" title="${L('See it large', 'Ver grande')}">${await svgGlifo(archivo, bytes, g, false)}
        <span class="glifo-nombre">${esc(g.nombre)}</span><span class="glifo-det">${esc([ubic(g.ubicacion), describe(g)].filter(Boolean).join(' · '))}</span></button>`);
    }
    cont.innerHTML = `<p class="glifos-fuente">${L(`In ${esc(archivo)}${grupos.length > max ? ` · showing ${max} of ${grupos.length} glyphs` : ''} · click a glyph to see it large`,
      `En ${esc(archivo)}${grupos.length > max ? ` · se muestran ${max} de ${grupos.length} glifos` : ''} · clic en un glifo para verlo grande`)}</p><div class="glifos">${items.join('')}</div>`;
    cont.onclick = async (e) => {
      const b = e.target.closest('[data-glifo]');
      if (!b) return;
      const g = grupos[+b.dataset.glifo];
      const d = document.getElementById('glifo-grande');
      d.querySelector('.gg-titulo').textContent = `${g.nombre} · ${archivo}${g.ubicacion ? ' · ' + ubic(g.ubicacion) : ''}`;
      d.querySelector('.gg-dibujo').innerHTML = await svgGlifo(archivo, bytes, g, true);
      const textos = await Promise.all(g.marcas.map(p => (idioma() === 'es' ? traducir(p.message || '').then(t => t.es) : p.message || '')));
      d.querySelector('.gg-lista').innerHTML = g.marcas.map((p, i) => `<li>${esc(textos[i])}${p.position ? ` — ${L('at', 'en')} (${p.position.map(n => Math.round(n * 10) / 10).join(', ')})` : ''}</li>`).join('');
      d.showModal();
    };
  } catch (err) {
    cont.innerHTML = `<p class="glifos-cargando">${L('The glyphs could not be drawn', 'No se pudieron dibujar los glifos')}: ${esc(err.message)}</p>`;
  }
}

export const cantidadGlifos = (metadata) => problemasDeGlifo(metadata).length;
