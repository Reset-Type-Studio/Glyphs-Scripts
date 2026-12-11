import { md, esc } from './markdown.js';
import { Font } from './sfnt.js';
import { runTypeNetworkChecks, uniqueNamesCorregido } from './tn-checks.js';
import * as guiaES from './guia.js';
import * as guiaEN from './guia_en.js';
import { L, idioma, ponerIdioma, LOC } from './i18n.js';
import { traducir, prepararChrome, activarChrome, estadoTraductor } from './traduccion.js';
import { fuentesDeZip } from './zip.js';
import { PORQUE_ES } from './data/porque_es.js';
import { pintarGaleria, cantidadGlifos } from './glifos.js';
import { ARREGLOS } from './arreglos.js';

// ---------------------------------------------------------------- idioma
// Inglés por defecto, castellano opcional (ver i18n.js). La guía tiene un archivo por idioma.
const guias = () => (idioma() === 'es' ? guiaES : guiaEN);
const guiaPara = (id, codes = []) => guias().guiaPara(id, codes);
const problemaMotor = (id) => guias().PROBLEMAS_MOTOR[id];
const arreglo = (id) => { const a = ARREGLOS[id]; return a && idioma() !== 'es' && a.en ? { ...a, ...a.en } : a; };
const nArchivos = (n) => L(`${n} file${n > 1 ? 's' : ''}`, `${n} archivo${n > 1 ? 's' : ''}`);
// Los rótulos de los grupos se guardan en castellano (así llegan también desde el script de Glyphs) y se traducen al mostrarlos.
const ROTULOS_EN = { Todos: 'All', 'Estáticas': 'Static', Variables: 'Variable', 'Estáticas OTF': 'Static OTF', 'Estáticas TTF': 'Static TTF' };
const rotulo = (l) => (idioma() === 'es' ? l : ROTULOS_EN[l] || l);
// Un aviso puede ser un texto o una función que lo arma: así se vuelve a escribir al cambiar de idioma.
const T = (t) => (typeof t === 'function' ? t() : t);

// ---------------------------------------------------------------- constantes
const PROFILES = {
  typenetwork: 'Type Network',
  universal: 'Universal',
  opentype: 'OpenType',
  adobefonts: 'Adobe Fonts',
  googlefonts: 'Google Fonts',
  fontbureau: 'Font Bureau',
  fontwerk: 'Fontwerk',
  microsoft: 'Microsoft',
  monotype: 'Monotype',
  iso15008: 'ISO 15008',
  workspace: 'Google Workspace',
};
// Orden de presentación, íconos (los mismos de la web oficial) y rango de gravedad (igual que StatusCode de FontSpector)
const DISPLAY = ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO', 'PASS', 'SKIP'];
const ICON = { FATAL: '💀', ERROR: '💥', FAIL: '🔥', WARN: '⚠️', INFO: 'ℹ️', PASS: '✅', SKIP: '⏩' };
const RANK = { SKIP: 0, PASS: 1, INFO: 2, WARN: 3, FAIL: 4, FATAL: 5, ERROR: 6 };
const HINT = {
  FATAL: ['Breaks the font', 'Rompe la fuente'], ERROR: ['The check could not run', 'El chequeo no pudo correr'], FAIL: ['Must be fixed', 'Hay que arreglarlo'],
  WARN: ['To review', 'Revisar'], INFO: ['Informational', 'Informativo'], PASS: ['Correct', 'Correcto'], SKIP: ['Does not apply', 'No aplica'],
};
const hint = (s) => L(...HINT[s]);
const worse = (a, b) => (RANK[a] >= RANK[b] ? a : b);
const SECTION_ORDER = ['Type Network', 'Fontwerk', 'Universal Profile Checks', 'Opentype Specification Checks', 'Outline Checks', 'Shaping Checks', 'Adobe Fonts', 'Google Fonts', 'Font File Checks', 'Family Checks'];
const SECTION_ES = {
  'Type Network': 'Type Network', 'Fontwerk': 'Fontwerk (incluido en el perfil TN)', 'Universal Profile Checks': 'Universal',
  'Opentype Specification Checks': 'Especificación OpenType', 'Outline Checks': 'Contornos', 'Shaping Checks': 'Shaping',
  'Adobe Fonts': 'Adobe Fonts', 'Google Fonts': 'Google Fonts', 'Font File Checks': 'Archivo', 'Family Checks': 'Familia',
};
const SECTION_EN = {
  'Fontwerk': 'Fontwerk (included in the TN profile)', 'Universal Profile Checks': 'Universal', 'Opentype Specification Checks': 'OpenType specification',
  'Outline Checks': 'Outlines', 'Shaping Checks': 'Shaping', 'Font File Checks': 'File', 'Family Checks': 'Family',
};
const seccion = (s) => (idioma() === 'es' ? SECTION_ES : SECTION_EN)[s] || s;
const pill = (s, chico = false) => `<span class="pill${chico ? ' chico' : ''} st-${s}"><span class="ico" aria-hidden="true">${ICON[s]}</span>${s}</span>`;

// ---------------------------------------------------------------- estado
// Por defecto no se muestran los chequeos que pasaron (PASS) ni los que no aplican (SKIP).
const FILTROS_POR_DEFECTO = ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO'];
const saved = JSON.parse(localStorage.getItem('inspector-ajustes') || '{}');
const state = {
  files: new Map(), // nombre -> { bytes, variable }
  grupos: null, // nombre -> grupo ("Estáticas OTF", "Variables"…) cuando las fuentes llegan exportadas desde Glyphs
  settings: { profile: 'typenetwork', glyphs: 'g3', fullLists: false, separar: true, groupBy: 'severidad', ...saved, lang: idioma() },
  run: null, // { groups: [{ label, files, results, family }], ms }
  filters: new Set(FILTROS_POR_DEFECTO),
  query: '',
  group: 0,
  open: new Set(),
  engine: { version: null, checks: {} },
  motorInfo: null, // lo que informa servidor.py (versión bajada, actualización, versión anterior)
  textos: [], // textos en inglés de los mensajes visibles (para traducir al pasar el mouse)
  galerias: [], // { archivo, metadata } de los mensajes con glifos para dibujar
  aceptados: {}, // { familia: { check_id: { nota, fecha, codigos, estado } } }
  verAceptados: false,
  panelArreglos: false,
  arreglados: null, // { zip, log } del último arreglo
};
const persist = () => localStorage.setItem('inspector-ajustes', JSON.stringify(state.settings));
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------------------------------------------------------------- motor (worker oficial de FontSpector)
class Motor {
  constructor() {
    this.pending = null;
    this.worker = new Worker(new URL('../motor/webworker.js', import.meta.url), { type: 'module' });
    this.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(L('the engine did not answer in time', 'el motor no respondió a tiempo'))), 30000);
      this.worker.onerror = (e) => { const err = new Error(e.message || L('The engine could not be loaded', 'No se pudo cargar el motor')); if (this.pending) this.pending.reject(err); else { clearTimeout(timer); reject(err); } };
      this.worker.onmessage = (ev) => {
        const m = ev.data;
        if (m.id === 'ready') {
          clearTimeout(timer);
          // Control mínimo de que el motor (quizás recién actualizado) habla el mismo idioma
          if (!m.checks || Object.keys(m.checks).length < 50) reject(new Error(L('the engine loaded but does not report its checks', 'el motor cargó pero no informa sus chequeos')));
          else resolve(m);
          return;
        }
        if (!this.pending) return;
        if (m.id === 'name') this.pending.family = m.name;
        else if (m.id === 'check_result') { this.pending.resolve({ results: m.results, family: this.pending.family }); this.pending = null; }
        else if (m.id === 'error' || m.error) { this.pending.reject(new Error(m.error)); this.pending = null; }
      };
    });
  }
  // Aplica arreglos automáticos. El worker arregla los archivos de la última revisión, así que primero se
  // cargan (con un perfil chico) y después se pide el arreglo. Devuelve el .zip que arma el motor.
  async fix(files, requests) {
    await this.run(files, 'opentype', false);
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject, family: null };
      const prev = this.worker.onmessage;
      this.worker.onmessage = (ev) => {
        const m = ev.data;
        if (m.id === 'fix_result') { this.worker.onmessage = prev; this.pending = null; resolve(m.zipfile); }
        else if (m.id === 'error' || m.error) { this.worker.onmessage = prev; this.pending = null; reject(new Error(m.error)); }
      };
      this.worker.postMessage({ id: 'fix', requests, download: false });
    });
  }
  run(files, profile, fullLists) {
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject, family: null };
      const copy = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.slice()]));
      this.worker.postMessage({ id: 'run_checks', files: copy, profile, fulllists: fullLists, loglevels: 'SKIP' });
    });
  }
}
let motor;

// ---------------------------------------------------------------- carga de archivos
// Cada vez que se sueltan o eligen archivos arranca una revisión nueva con esos archivos.
async function nuevaTanda(lista, { mantenerAviso = false, conservarArreglados = false, grupos = null } = {}) {
  const ignorados = [], fuentes = [];
  for (const f of lista) {
    if (f.ilegible) { ignorados.push(`${f.name} (${L('could not be read', 'no se pudo leer')})`); continue; }
    if (/\.(otf|ttf)$/i.test(f.name)) fuentes.push(f);
    else if (/\.zip$/i.test(f.name)) {
      try { const dentro = await fuentesDeZip(f); if (dentro.length) fuentes.push(...dentro); else ignorados.push(`${f.name} (${L('no fonts inside', 'sin fuentes adentro')})`); }
      catch (e) { ignorados.push(`${f.name} (${e.message})`); }
    } else if (!f.name.startsWith('.')) ignorados.push(f.name);
  }
  if (!fuentes.length) {
    aviso(() => (ignorados.length
      ? L(`No .otf, .ttf or .zip with fonts found. Ignored: ${ignorados.join(', ')}`, `No encontré .otf, .ttf ni .zip con fuentes. Ignorados: ${ignorados.join(', ')}`)
      : L('No file arrived.', 'No llegó ningún archivo.')));
    return;
  }
  state.files.clear();
  if (!conservarArreglados) { state.arreglados = null; state.panelArreglos = false; state.grupos = grupos; }
  state.filters = new Set(FILTROS_POR_DEFECTO);
  state.query = ''; $('#buscar').value = '';
  for (const file of fuentes) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let variable = false;
    try { variable = new Font(file.name, bytes).isVariable; } catch { /* el motor lo va a reportar */ }
    state.files.set(file.name, { bytes, variable, size: bytes.length });
  }
  renderFiles();
  if (!mantenerAviso) aviso(ignorados.length ? () => L(`Ignored (only .otf, .ttf or .zip): ${ignorados.join(', ')}`, `Se ignoraron (solo .otf, .ttf o .zip): ${ignorados.join(', ')}`) : '');
  await revisar();
}
// Fuentes exportadas por el script de Glyphs (GlyphsScripts/Exports/RST TypeInspector.py): llegan con ?tanda=<id> en la dirección.
async function cargarTanda(id) {
  setStatus(() => L('Fetching the fonts exported from Glyphs…', 'Trayendo las fuentes exportadas desde Glyphs…'), true);
  try {
    const base = `/api/tanda/${encodeURIComponent(id)}`;
    const r = await fetch(base, { cache: 'no-store' });
    if (r.status === 404) throw new Error(L('that export is no longer stored. Run “RST TypeInspector” again from the Script menu in Glyphs', 'esa exportación ya no está guardada. Volvé a correr «RST TypeInspector» desde el menú Script de Glyphs'));
    if (!r.ok) throw new Error(await r.text());
    const t = await r.json();
    const archivos = [];
    for (const a of t.archivos || []) {
      const f = await fetch(`${base}/${encodeURIComponent(a.nombre)}`, { cache: 'no-store' });
      if (!f.ok) throw new Error(L(`${a.nombre} could not be read`, `no se pudo leer ${a.nombre}`));
      archivos.push(new File([await f.blob()], a.nombre));
    }
    if (t.glyphs === 'g3' || t.glyphs === 'g4') { state.settings.glyphs = t.glyphs; persist(); syncSettingsUI(); }
    const errores = t.errores || [];
    const hora = t.fecha ? new Date(t.fecha).toLocaleTimeString('es-UY', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
    const app = t.glyphs === 'g4' ? 'Glyphs 4' : 'Glyphs 3';
    const fallas = errores.map(e => `${e.instancia} (${e.formato}): ${e.error}`).join(' · ');
    aviso(() => L(`Exported from ${app}${hora ? ` at ${hora}` : ''}`, `Exportado desde ${app}${hora ? ` a las ${hora}` : ''}`) + (t.origen ? ` · ${t.origen}` : '') +
      (errores.length ? L(` · Glyphs could not export ${errores.length === 1 ? 'one' : errores.length}: ${fallas}`, ` · Glyphs no pudo exportar ${errores.length === 1 ? 'una' : errores.length}: ${fallas}`) : ''));
    setStatus('');
    await nuevaTanda(archivos, { mantenerAviso: true, grupos: new Map((t.archivos || []).filter(a => a.grupo).map(a => [a.nombre, a.grupo])) });
  } catch (e) {
    setStatus('');
    aviso(() => L(`The fonts from Glyphs could not be loaded: ${e.message}.`, `No se pudieron cargar las fuentes de Glyphs: ${e.message}.`));
  }
}
async function filesFromDrop(dt) {
  const out = [];
  const walk = async (entry) => {
    if (entry.isFile) {
      try { out.push(await new Promise((res, rej) => entry.file(res, rej))); }
      catch { out.push({ name: entry.name, ilegible: true }); }
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      for (;;) {
        const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        if (!batch.length) break;
        for (const e of batch) await walk(e);
      }
    }
  };
  // Las entradas hay que pedirlas ya, antes de cualquier await (después el navegador las invalida)
  const entries = [...dt.items].filter(i => i.kind === 'file').map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  const plain = [...dt.files];
  if (entries.length) for (const e of entries) await walk(e);
  if (!out.some(f => !f.ilegible)) return plain.length ? plain : out;
  return out;
}
let avisoActual = '';
function aviso(texto) {
  avisoActual = texto;
  const a = $('#aviso-carga'), t = T(texto);
  a.textContent = t;
  a.hidden = !t;
}

function renderFiles() {
  const list = $('#lista-archivos');
  const files = [...state.files.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es', { numeric: true }));
  $('#carga').classList.toggle('con-archivos', files.length > 0);
  list.innerHTML = files.map(([name, f]) => `
    <li><span class="tipo ${f.variable ? 'var' : 'est'}">${f.variable ? 'Variable' : L('Static', 'Estática')}</span>
      <span class="nombre">${esc(name)}</span><span class="peso">${(f.size / 1024).toFixed(0)} KB</span>
      <button class="quitar" data-quitar="${esc(name)}" aria-label="${L('Remove', 'Quitar')} ${esc(name)}">×</button></li>`).join('');
  const nVar = files.filter(([, f]) => f.variable).length, nEst = files.length - nVar;
  $('#resumen-archivos').textContent = files.length
    ? nArchivos(files.length) + (nVar && nEst ? L(` · ${nEst} static and ${nVar} variable`, ` · ${nEst} estática${nEst > 1 ? 's' : ''} y ${nVar} variable${nVar > 1 ? 's' : ''}`) : '')
    : '';
  $('#opcion-separar').hidden = !(nVar && nEst);
  $('#revisar').disabled = !files.length;
}

// ---------------------------------------------------------------- correr chequeos
let revisando = null;
async function revisar() {
  if (!state.files.size) return;
  // Si ya hay una revisión corriendo, se espera a que termine y se vuelve a revisar con lo nuevo.
  if (revisando) { await revisando.catch(() => {}); }
  revisando = revisarAhora();
  try { await revisando; } finally { revisando = null; }
}
async function revisarAhora() {
  const btn = $('#revisar');
  btn.disabled = true;
  setStatus(() => L('Checking…', 'Revisando…'), true);
  const t0 = performance.now();
  try {
    await motor.ready;
    const all = Object.fromEntries([...state.files.entries()].map(([n, f]) => [n, f.bytes]));
    const est = Object.fromEntries(Object.entries(all).filter(([n]) => !state.files.get(n).variable));
    const vars = Object.fromEntries(Object.entries(all).filter(([n]) => state.files.get(n).variable));
    let plan = state.settings.separar && Object.keys(est).length && Object.keys(vars).length
      ? [['Estáticas', est], ['Variables', vars]]
      : [['Todos', all]];
    // Desde Glyphs cada formato exportado se revisa por separado (p. ej. las estáticas en OTF y en TTF)
    const nombres = Object.keys(all);
    if (state.grupos && nombres.every(n => state.grupos.has(n))) {
      const etiquetas = [...new Set(nombres.map(n => state.grupos.get(n)))];
      if (etiquetas.length > 1) plan = etiquetas.map(g => [g, Object.fromEntries(nombres.filter(n => state.grupos.get(n) === g).map(n => [n, all[n]]))]);
    }
    const groups = [];
    for (const [label, files] of plan) {
      setStatus(() => {
        const nombre = rotulo(label), que = label === 'Todos' ? '' : nombre[0].toLowerCase() + nombre.slice(1) + ' ';
        return L(`Checking ${que}with FontSpector…`, `Revisando ${que}con FontSpector…`);
      }, true);
      const { results, family } = await motor.run(files, state.settings.profile, state.settings.fullLists);
      corregirMotor(results, files);
      let extra = [];
      if (state.settings.profile === 'typenetwork') {
        // Si algún día FontSpector implementa estos chequeos, se usa su resultado y no el port.
        const delMotor = new Set(results.map(r => r.check_id));
        extra = runTypeNetworkChecks(files, { fullLists: state.settings.fullLists }).filter(r => !delMotor.has(r.check_id));
      }
      groups.push({ label, files: Object.keys(files), family, results: [...extra, ...results] });
    }
    state.run = { groups, ms: performance.now() - t0, profile: state.settings.profile, fecha: new Date() };
    state.group = 0;
    state.open.clear();
    setStatus('');
    renderResults();
    $('#resultados').scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (e) {
    setStatus(`Error: ${e.message}`);
    ofrecerMotorAnterior(e);
  } finally {
    btn.disabled = !state.files.size;
  }
}

// Falsos positivos conocidos del motor: se reemplazan por el mismo chequeo corrido bien.
function corregirMotor(results, files) {
  for (const r of results) {
    if (r.check_id === 'opentype/family/unique_names' && (r.subresults || []).some(s => s.code === 'invalid-config')) {
      const c = uniqueNamesCorregido(files);
      r.subresults = c.subresults;
      r.worst_status = c.worst_status;
      r.corregido = true;
    }
  }
}

let estadoActual = '';
function setStatus(text, busy = false) {
  estadoActual = text;
  const s = $('#estado');
  s.textContent = T(text);
  s.classList.toggle('ocupado', busy);
}

// ---------------------------------------------------------------- motor: versión y vuelta atrás
async function infoMotor() {
  try {
    const r = await fetch('/api/motor', { cache: 'no-store' });
    if (r.ok) state.motorInfo = await r.json();
  } catch { /* sin servidor propio: solo se muestra la versión */ }
}
function pintarVersion() {
  const i = state.motorInfo;
  const el = $('#version-motor');
  let t = `FontSpector ${state.engine.version || '…'}`;
  if (i?.bajado) t += L(` · engine of ${i.bajado.slice(0, 10)}`, ` · motor del ${i.bajado.slice(0, 10).split('-').reverse().join('/')}`);
  if (i?.actualizado) t += L(' · just updated', ' · recién actualizado');
  el.textContent = t;
  el.title = i ? [`Worker: ${i.worker}`, `Wasm: ${i.wasm}`, i.ultimo_chequeo ? `${L('Last check for updates', 'Última búsqueda de actualizaciones')}: ${i.ultimo_chequeo}` : '', i.error ? `${L('Notice', 'Aviso')}: ${i.error}` : '', i.anterior ? `${L('Previous version kept', 'Versión anterior guardada')}: ${i.anterior}` : ''].filter(Boolean).join('\n') : '';
}
function ofrecerMotorAnterior(err) {
  if (!state.motorInfo?.anterior) return;
  const s = $('#estado');
  estadoActual = '';
  s.innerHTML = `${esc(`${L('Engine error', 'Error del motor')}: ${err.message}`)} <button class="boton secundario chico" id="revertir">${L('Go back to the previous engine', 'Volver al motor anterior')}</button>`;
  $('#revertir').addEventListener('click', revertirMotor);
}
async function revertirMotor() {
  try {
    const r = await fetch('/api/motor/revertir', { method: 'POST' });
    if (!r.ok) throw new Error(await r.text());
    location.reload();
  } catch (e) { setStatus(() => L(`Could not go back: ${e.message}`, `No se pudo volver atrás: ${e.message}`)); }
}

// ---------------------------------------------------------------- aceptados
// Se guardan en aceptados.json (al lado de la herramienta, vía servidor.py) para que no dependan del navegador.
let aceptadosEnServidor = false;
async function cargarAceptados() {
  try {
    const r = await fetch('/api/aceptados', { cache: 'no-store' });
    if (r.ok) { state.aceptados = await r.json(); aceptadosEnServidor = true; return; }
  } catch { /* sin servidor propio */ }
  state.aceptados = JSON.parse(localStorage.getItem('inspector-aceptados') || '{}');
}
async function guardarAceptados() {
  if (aceptadosEnServidor) {
    const r = await fetch('/api/aceptados', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(state.aceptados, null, 1) });
    if (!r.ok) throw new Error(await r.text());
  } else localStorage.setItem('inspector-aceptados', JSON.stringify(state.aceptados));
}
// «Sin nombre» es la clave con la que se guardan en aceptados.json las familias sin nombre: no se traduce. Lo que se muestra, sí.
const familiaDe = (g) => (g.family && g.family !== 'Unknown' ? g.family : 'Sin nombre');
const familiaVisible = (g) => (g.family && g.family !== 'Unknown' ? g.family : L('Unnamed', 'Sin nombre'));
const codigosDe = (c) => [...new Set(c.entries.flatMap(e => e.subs.filter(s => s.severity !== 'PASS' && s.severity !== 'SKIP').map(s => s.code || '(sin código)')))].sort();
function estadoAceptado(c, g) {
  const a = state.aceptados[familiaDe(g)]?.[c.id];
  if (!a || c.worst === 'PASS' || c.worst === 'SKIP') return null;
  const nuevos = codigosDe(c).filter(x => !(a.codigos || []).includes(x));
  return { ...a, nuevos };
}

// ---------------------------------------------------------------- modelo de resultados
const short = (f) => (f == null || f === 'A collection' ? null : String(f).split('/').pop());
function buildChecks(group) {
  const map = new Map();
  for (const r of group.results) {
    let c = map.get(r.check_id);
    if (!c) {
      const meta = state.engine.checks[r.check_id] || {};
      c = { id: r.check_id, name: r.check_name || meta.description || r.check_id, rationale: r.check_rationale || meta.rationale || '', section: r.section || (meta.sections || [])[0] || '', ported: !!r.ported, corregido: !!r.corregido, hotfix: false, proposal: meta.proposal || [], entries: [], worst: 'SKIP' };
      map.set(r.check_id, c);
    }
    c.entries.push({ file: short(r.filename), worst: r.worst_status, subs: r.subresults || [], hotfix: !!r.hotfix_available });
    if (r.hotfix_available && r.worst_status !== 'PASS' && r.worst_status !== 'SKIP') c.hotfix = true;
    c.worst = worse(c.worst, r.worst_status);
  }
  return [...map.values()];
}
function distinctMessages(check, nFiles) {
  const showPass = check.worst === 'PASS' || check.worst === 'SKIP';
  const groups = new Map();
  for (const e of check.entries) for (const s of e.subs) {
    if (!showPass && (s.severity === 'PASS' || s.severity === 'SKIP')) continue;
    const key = `${s.severity}\u0001${s.code || ''}\u0001${s.message || ''}`;
    if (!groups.has(key)) groups.set(key, { ...s, files: [] });
    if (e.file && !groups.get(key).files.includes(e.file)) groups.get(key).files.push(e.file);
  }
  const okFiles = showPass ? 0 : check.entries.filter(e => e.worst === 'PASS').length;
  const list = [...groups.values()].sort((a, b) => RANK[b.severity] - RANK[a.severity]);
  return { list, okFiles, nFiles };
}

// ---------------------------------------------------------------- render resultados
function renderResults() {
  const run = state.run;
  if (!run) return;
  ocultarTraduccion();
  state.textos = [];
  state.galerias = [];
  $('#resultados').hidden = false;
  const g = run.groups[state.group];
  const todos = buildChecks(g);
  for (const c of todos) c.acept = estadoAceptado(c, g);
  // Un chequeo aceptado sale de los contadores, salvo que tenga problemas nuevos (códigos que no estaban al aceptarlo)
  const aceptados = todos.filter(c => c.acept && !c.acept.nuevos.length);
  const checks = todos.filter(c => !aceptados.includes(c));
  const counts = Object.fromEntries(DISPLAY.map(s => [s, 0]));
  for (const c of checks) counts[c.worst]++;
  pintarPanelArreglos(g, checks);

  $('#grupos').innerHTML = run.groups.length > 1
    ? run.groups.map((gr, i) => `<button role="tab" aria-selected="${i === state.group}" data-grupo="${i}">${esc(rotulo(gr.label))} <span>${gr.files.length}</span></button>`).join('')
    : '';
  $('#grupos').hidden = run.groups.length < 2;

  $('#titulo-resultados').textContent = g.family && g.family !== 'Unknown' ? g.family : L('Results', 'Resultados');
  $('#meta-resultados').textContent = `${nArchivos(g.files.length)} · ${L(`${PROFILES[run.profile]} profile`, `perfil ${PROFILES[run.profile]}`)} · FontSpector ${state.engine.version}` +
    (run.profile === 'typenetwork' ? L(' + 16 checks ported from FontBakery', ' + 16 chequeos portados de FontBakery') : '') + ` · ${(run.ms / 1000).toFixed(1)} s`;

  const chip = (s) => `
    <button class="chip st-${s}${counts[s] ? '' : ' cero'}" aria-pressed="${state.filters.has(s)}" data-filtro="${s}" title="${hint(s)}${state.filters.has(s) ? '' : L(' · hidden (click to show)', ' · oculto (clic para mostrar)')}">
      <span class="ico" aria-hidden="true">${ICON[s]}</span><b>${counts[s]}</b> ${s}</button>`;
  $('#filtros').innerHTML = FILTROS_POR_DEFECTO.map(chip).join('') +
    `<span class="ocultos"><span class="ocultos-rotulo">${L('Hidden by default:', 'Ocultos por defecto:')}</span>${['PASS', 'SKIP'].map(chip).join('')}` +
    `<button class="chip aceptados-chip${aceptados.length ? '' : ' cero'}" aria-pressed="${state.verAceptados}" data-ver-aceptados title="${L('Problems you marked as accepted for this family', 'Problemas que marcaste como aceptados para esta familia')}"><span class="ico" aria-hidden="true">🤝</span><b>${aceptados.length}</b> ${L('ACCEPTED', 'ACEPTADOS')}</button></span>`;

  const q = state.query.trim().toLowerCase();
  const visible = checks.filter(c => state.filters.has(c.worst)).filter(c => !q ||
    c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) ||
    c.entries.some(e => (e.file || '').toLowerCase().includes(q) || e.subs.some(s => (s.message || '').toLowerCase().includes(q))));
  const secIdx = (s) => { const i = SECTION_ORDER.indexOf(s); return i < 0 ? 99 : i; };
  const bySeverity = (a, b) => DISPLAY.indexOf(a.worst) - DISPLAY.indexOf(b.worst) || secIdx(a.section) - secIdx(b.section) || a.id.localeCompare(b.id);

  let html = '';
  if (!visible.length) html = `<p class="vacio">${checks.length ? L('Nothing to show with these filters.', 'Nada para mostrar con estos filtros.') : L('No results.', 'Sin resultados.')}</p>`;
  else if (state.settings.groupBy === 'seccion') {
    const secs = [...new Set(visible.map(c => c.section))].sort((a, b) => secIdx(a) - secIdx(b));
    for (const s of secs) {
      const cs = visible.filter(c => c.section === s).sort(bySeverity);
      html += `<h3 class="seccion">${esc(seccion(s))} <span>${cs.length}</span></h3>` + cs.map(c => card(c, g)).join('');
    }
  } else {
    let last = null;
    for (const c of visible.sort(bySeverity)) {
      if (c.worst !== last) { html += `<h3 class="seccion">${pill(c.worst)} ${hint(c.worst)} <span>${counts[c.worst]}</span></h3>`; last = c.worst; }
      html += card(c, g);
    }
  }
  if (state.verAceptados && aceptados.length) {
    html += `<h3 class="seccion"><span class="pill st-ACEPT"><span class="ico" aria-hidden="true">🤝</span>${L('ACCEPTED', 'ACEPTADO')}</span> ${L('Decisions made for', 'Decisiones tomadas para')} ${esc(familiaVisible(g))} <span>${aceptados.length}</span></h3>` +
      aceptados.sort(bySeverity).map(c => card(c, g)).join('');
  }
  $('#lista-chequeos').innerHTML = html;
  for (const id of state.open) { const d = $(`details[data-id="${CSS.escape(id)}"]`); if (d) d.open = true; }
}

const rotuloGaleria = (n, abierta) => (abierta
  ? L(n === 1 ? 'Hide the glyph' : `Hide the ${n} glyphs`, n === 1 ? 'Ocultar el glifo' : `Ocultar los ${n} glifos`)
  : L(n === 1 ? 'Show the glyph' : `Show the ${n} glyphs`, n === 1 ? 'Ver el glifo' : `Ver los ${n} glifos`));
function galeriaHTML(m, g) {
  const n = cantidadGlifos(m.metadata);
  if (!n) return '';
  const archivo = m.files[0] || g.files[0];
  const i = state.galerias.push({ archivo, metadata: m.metadata }) - 1;
  return `<button class="boton secundario chico ver-glifos" data-gal="${i}" data-n="${n}">${rotuloGaleria(n, false)}</button><div class="galeria" data-galeria="${i}" hidden></div>`;
}

function aceptacionHTML(c, g) {
  if (c.worst === 'PASS' || c.worst === 'SKIP') return '';
  const fam = esc(familiaVisible(g));
  if (c.acept) {
    const fecha = esc(new Date(c.acept.fecha).toLocaleDateString(LOC()));
    const nuevos = c.acept.nuevos.map(x => `<code>${esc(x)}</code>`).join(' ');
    return `<div class="aceptacion activa">
      <p>${L(`<strong>Accepted</strong> for ${fam} on ${fecha}`, `<strong>Aceptado</strong> para ${fam} el ${fecha}`)} (${esc(c.acept.estado)}).</p>
      ${c.acept.nota ? `<blockquote>${esc(c.acept.nota)}</blockquote>` : ''}
      ${c.acept.nuevos.length ? `<p class="aviso-nuevo">${L(`New problems appeared since you accepted it: ${nuevos}. That is why it is back in the list.`, `Desde que lo aceptaste aparecieron problemas nuevos: ${nuevos}. Por eso volvió a la lista.`)}</p>` : ''}
      <div class="aceptacion-acciones">
        ${c.acept.nuevos.length ? `<button class="boton secundario chico" data-aceptar="${esc(c.id)}">${L('Accept the new ones too', 'Aceptar también lo nuevo')}</button>` : ''}
        <button class="boton secundario chico" data-quitar-acept="${esc(c.id)}">${L('Remove the acceptance', 'Quitar la aceptación')}</button>
      </div>
    </div>`;
  }
  return `<div class="aceptacion">
    <button class="boton secundario chico" data-abrir-acept="${esc(c.id)}">${L('Accept this problem…', 'Aceptar este problema…')}</button>
    <form class="form-acept" data-form-acept="${esc(c.id)}" hidden>
      <label>${L('Note (why it is accepted; it goes into the report)', 'Nota (por qué se acepta; sale en el informe)')}
        <textarea rows="2" placeholder="${L('e.g. Slanted by design: it is intentional', 'p. ej. Oblicua de diseño: es a propósito')}"></textarea></label>
      <div class="aceptacion-acciones"><button class="boton primario chico" data-aceptar="${esc(c.id)}">${L(`Accept for ${fam}`, `Aceptar para ${fam}`)}</button>
      <button type="button" class="boton secundario chico" data-cancelar-acept>${L('Cancel', 'Cancelar')}</button></div>
    </form>
  </div>`;
}

async function aceptar(id, nota) {
  const g = state.run.groups[state.group];
  const c = buildChecks(g).find(x => x.id === id);
  if (!c) return;
  const fam = familiaDe(g);
  const previo = state.aceptados[fam]?.[id];
  (state.aceptados[fam] ||= {})[id] = {
    nota: nota ?? previo?.nota ?? '',
    fecha: new Date().toISOString(),
    estado: c.worst,
    codigos: [...new Set([...(previo?.codigos || []), ...codigosDe(c)])].sort(),
    titulo: guiaPara(id, [])?.titulo || c.name,
  };
  await guardarAceptados();
  rememberOpen(); state.open.delete(id); renderResults();
}
async function quitarAceptacion(id) {
  const fam = familiaDe(state.run.groups[state.group]);
  delete state.aceptados[fam]?.[id];
  if (state.aceptados[fam] && !Object.keys(state.aceptados[fam]).length) delete state.aceptados[fam];
  await guardarAceptados();
  rememberOpen(); renderResults();
}

// ---------------------------------------------------------------- arreglos automáticos
function arreglables(g, checks) {
  return checks.filter(c => c.hotfix && ARREGLOS[c.id] && !(c.acept && !c.acept.nuevos.length))
    .map(c => ({ c, archivos: c.entries.filter(e => e.hotfix && e.file && e.worst !== 'PASS' && e.worst !== 'SKIP').map(e => e.file) }))
    .filter(x => x.archivos.length);
}
function pintarPanelArreglos(g, checks) {
  const lista = arreglables(g, checks);
  const btn = $('#abrir-arreglos');
  btn.hidden = !lista.length;
  btn.textContent = L(`Automatic fixes (${lista.length})`, `Arreglos automáticos (${lista.length})`);
  const p = $('#panel-arreglos');
  p.hidden = !state.panelArreglos || !lista.length;
  if (p.hidden) return;
  const fila = ({ c, archivos }) => {
    const a = arreglo(c.id);
    return `<label class="arreglo ${a.seguro ? 'seguro' : 'cuidado'}">
      <input type="checkbox" data-arreglo="${esc(c.id)}" ${a.seguro ? 'checked' : ''}>
      <span class="arreglo-txt">${pill(c.worst, true)} <strong>${esc(guiaPara(c.id, [])?.titulo || c.name)}</strong> <code>${esc(c.id)}</code>
        <span class="arreglo-hace">${esc(a.hace)} · ${archivos.length === g.files.length && archivos.length > 1 ? L(`all (${archivos.length})`, `todos (${archivos.length})`) : esc(archivos.join(', '))}</span>
        ${a.ojo ? `<span class="arreglo-ojo">${md(a.ojo).replace(/^<p>|<\/p>$/g, '')}</span>` : ''}</span>
    </label>`;
  };
  const seguros = lista.filter(x => ARREGLOS[x.c.id].seguro), cuidado = lista.filter(x => !ARREGLOS[x.c.id].seguro);
  p.innerHTML = `
    <div class="arreglos-cab"><h3>${L('FontSpector automatic fixes', 'Arreglos automáticos de FontSpector')}</h3>
      <p>${L('They fix <strong>the binary</strong>, not the .glyphs file: the next export from Glyphs loses them. They are useful to rush a delivery; the real fix is in each guide.',
    'Corrigen <strong>el binario</strong>, no el .glyphs: la próxima exportación desde Glyphs los pierde. Sirven para apurar una entrega; el arreglo de fondo está en cada guía.')}</p></div>
    ${seguros.length ? `<h4>${L('They change neither the design nor the line spacing', 'No cambian el diseño ni el interlineado')}</h4>${seguros.map(fila).join('')}` : ''}
    ${cuidado.length ? `<h4>${L('Review before applying them', 'Revisá antes de aplicarlos')}</h4>${cuidado.map(fila).join('')}` : ''}
    <div class="arreglos-acciones">
      <button class="boton primario" data-aplicar="bajar">${L('Apply and download .zip', 'Aplicar y bajar .zip')}</button>
      <button class="boton secundario" data-aplicar="revisar">${L('Apply and check again', 'Aplicar y volver a revisar')}</button>
      <span class="arreglos-estado" role="status"></span>
    </div>
    ${state.arreglados ? `<div class="arreglos-log"><p><strong>${L('Last fix', 'Último arreglo')}</strong> · <button class="boton secundario chico" data-bajar-arreglados>${L('Download the .zip again', 'Bajar el .zip otra vez')}</button></p><pre>${esc(state.arreglados.log)}</pre></div>` : ''}`;
}
const logES = (t) => (idioma() !== 'es' ? t : t.replace(/^Fixing (.+):$/gm, 'Arreglando $1:').replace(/Applied fix for (\S+)/g, 'Aplicado: $1')
  .replace(/Fix for (\S+) did not apply cleanly \((.*)\), manual review needed/g, 'El arreglo de $1 no se aplicó del todo ($2): revisalo a mano')
  .replace(/Fix for (\S+) needs more information, manual review needed/g, 'El arreglo de $1 necesita más datos: revisalo a mano')
  .replace(/Error applying fix for (\S+): (.*)/g, 'Error al aplicar $1: $2'));
async function aplicarArreglos(modo) {
  const g = state.run.groups[state.group];
  const ids = $$('#panel-arreglos [data-arreglo]:checked').map(i => i.dataset.arreglo);
  const est = $('#panel-arreglos .arreglos-estado');
  if (!ids.length) { est.textContent = L('Tick at least one fix.', 'Marcá al menos un arreglo.'); return; }
  const lista = arreglables(g, buildChecks(g)).filter(x => ids.includes(x.c.id));
  const requests = lista.flatMap(({ c, archivos }) => archivos.map(filename => ({ filename, check_id: c.id })));
  est.textContent = L('Applying…', 'Aplicando…');
  try {
    const files = Object.fromEntries(g.files.map(n => [n, state.files.get(n).bytes]));
    const zip = await motor.fix(files, requests);
    const blob = new Blob([zip], { type: 'application/zip' });
    const dentro = await fuentesDeZip(new File([blob], 'arreglados.zip'));
    let log = '';
    try {
      const { leerTexto } = await import('./zip.js');
      log = logES(await leerTexto(new File([blob], 'arreglados.zip'), 'fix_log.txt'));
    } catch { log = L('(no log)', '(sin registro)'); }
    state.arreglados = { blob, nombre: `${familiaDe(g).replace(/[^\w-]+/g, '-')}${L('-fixed', '-arreglados')}.zip`, log };
    if (modo === 'bajar') bajarArreglados();
    else {
      const otros = [...state.files.entries()].filter(([n]) => !g.files.includes(n)).map(([n, f]) => new File([f.bytes], n));
      aviso(() => L(`Checking the fixed files (${ids.length} fix${ids.length > 1 ? 'es' : ''}). To keep them: “Download the .zip again” in the fixes panel.`,
        `Revisando los archivos arreglados (${ids.length} arreglo${ids.length > 1 ? 's' : ''}). Para guardarlos: «Bajar el .zip otra vez» en el panel de arreglos.`));
      await nuevaTanda([...dentro, ...otros], { mantenerAviso: true, conservarArreglados: true });
      state.panelArreglos = true;
      renderResults();
    }
    est.textContent = '';
  } catch (e) {
    est.textContent = L(`It did not work: ${e.message}`, `No se pudo: ${e.message}`);
  }
}
function bajarArreglados() {
  const a = state.arreglados;
  if (!a) return;
  const el = Object.assign(document.createElement('a'), { href: URL.createObjectURL(a.blob), download: a.nombre });
  el.click();
  setTimeout(() => URL.revokeObjectURL(el.href), 1000);
}

function filesLabel(files, nFiles) {
  if (!files.length) return L('family', 'familia');
  if (files.length === nFiles && nFiles > 1) return L(`all (${nFiles})`, `todos (${nFiles})`);
  return files.join(', ');
}
// Registra un texto en inglés para poder traducirlo al pasar el mouse (solo con la página en castellano)
const traducible = (texto) => (texto && idioma() === 'es' ? ` data-tr="${state.textos.push(texto) - 1}"` : '');

function card(c, g) {
  const nFiles = g.files.length;
  const affected = c.entries.filter(e => e.worst === c.worst && e.file).length;
  const scope = c.entries.length === 1 && !c.entries[0].file ? L('family', 'familia') : L(`${affected} of ${nFiles}`, `${affected} de ${nFiles}`);
  const { list, okFiles } = distinctMessages(c, nFiles);
  const codes = [...new Set(c.entries.flatMap(e => e.subs.map(s => s.code)).filter(Boolean))];
  const guia = guiaPara(c.id, codes);
  const nota = c.corregido ? problemaMotor(c.id) : null;
  const ver = state.settings.glyphs;
  return `
  <details class="chequeo st-${c.worst}" data-id="${esc(c.id)}">
    <summary>
      ${pill(c.worst)}
      <span class="nombre-chequeo">${esc(guia?.titulo || c.name)}</span>
      <span class="id">${esc(c.id)}</span>
      <span class="alcance" title="${L('Files with this status', 'Archivos con este estado')}">${scope}</span>
      ${c.ported ? `<span class="etiqueta tn" title="${L('FontSpector does not implement this check: the FontBakery 1.0.1 port runs instead', 'FontSpector no implementa este chequeo: corre el port de FontBakery 1.0.1')}">FontBakery</span>` : ''}
      ${c.corregido ? `<span class="etiqueta motor" title="${L('The engine gave a false positive; this is the corrected result', 'El motor dio un falso positivo; este es el resultado corregido')}">${L('corrected', 'corregido')}</span>` : ''}
      ${c.acept ? `<span class="etiqueta acept" title="${esc(c.acept.nota || '')}">${c.acept.nuevos.length ? L('accepted · there are new problems', 'aceptado · hay problemas nuevos') : L('accepted', 'aceptado')}</span>` : ''}
      ${c.hotfix && ARREGLOS[c.id] ? `<span class="etiqueta arreglo" title="${L('FontSpector can fix it in the binary', 'FontSpector puede arreglarlo en el binario')}">${L('automatic fix', 'arreglo automático')}</span>` : ''}
    </summary>
    <div class="cuerpo">
      ${nota ? `<div class="aviso">${md(nota.texto)}</div>` : ''}
      ${aceptacionHTML(c, g)}
      ${guia?.que ? `<p class="que">${md(guia.que).replace(/^<p>|<\/p>$/g, '')}</p>` : ''}
      <div class="mensajes">
        ${list.map(m => `
          <div class="mensaje">
            <div class="mensaje-cab">${pill(m.severity, true)}
              ${m.code ? `<code class="codigo">${esc(m.code)}</code>` : ''}
              <span class="en-archivos">${esc(filesLabel(m.files, nFiles))}</span></div>
            ${m.message ? `<div class="md"${traducible(m.message)}>${md(m.message)}</div>` : ''}
            ${galeriaHTML(m, g)}
          </div>`).join('')}
        ${okFiles ? `<p class="ok-resto">${L(`${okFiles} file${okFiles > 1 ? 's' : ''} with no problems in this check.`, `${okFiles} archivo${okFiles > 1 ? 's' : ''} sin problemas en este chequeo.`)}</p>` : ''}
      </div>
      ${guia ? guiaHTML(guia, codes, ver) : sinGuia(c)}
      ${porque(c)}
    </div>
  </details>`;
}

function porque(c) {
  const es = idioma() === 'es' ? PORQUE_ES[c.id] : null;
  if (!es && !c.rationale) return '';
  const fuente = c.proposal?.length ? `<p class="fuente">${L('Proposal', 'Propuesta')}: ${c.proposal.map(p => `<a href="${esc(p)}" target="_blank" rel="noopener">${esc(p.replace(/^https?:\/\//, ''))}</a>`).join(' · ')}</p>` : '';
  // Con traducción propia: castellano a la vista y el original plegado. Sin ella: original, traducible con el mouse.
  if (es) return `<details class="porque"><summary>Por qué existe este chequeo</summary><div class="md">${md(es)}</div>
        ${c.rationale ? `<details class="original"><summary>Texto original en inglés</summary><div class="md">${md(c.rationale)}</div></details>` : ''}${fuente}</details>`;
  return `<details class="porque"><summary>${L('Why this check exists', 'Por qué existe este chequeo (texto original)')}</summary><div class="md"${traducible(c.rationale)}>${md(c.rationale)}</div>${fuente}</details>`;
}

function guiaHTML(g, codes, ver) {
  const porCodigo = (g.porCodigo || []).filter(x => codes.includes(x.code));
  const body = (o) => md(o[ver] || o.g3 || '');
  return `
  <section class="guia" aria-label="${L('How to fix it in Glyphs', 'Cómo arreglarlo en Glyphs')}">
    <div class="guia-cab">
      <h4>${L('How to fix it', 'Cómo arreglarlo')}</h4>
      <div class="segmentado chico" role="tablist" aria-label="${L('Glyphs version', 'Versión de Glyphs')}">
        <button role="tab" data-glyphs="g3" aria-selected="${ver === 'g3'}">Glyphs 3</button>
        <button role="tab" data-glyphs="g4" aria-selected="${ver === 'g4'}">Glyphs 4</button>
      </div>
    </div>
    ${porCodigo.map(x => `<div class="por-codigo"><p class="para-codigo">${L('For', 'Para')} <code>${esc(x.code)}</code>${x.titulo ? ` — ${esc(x.titulo)}` : ''}</p><div class="md">${body(x)}</div></div>`).join('')}
    <div class="md">${body(g)}</div>
    ${g.nota ? `<div class="nota md">${md(g.nota)}</div>` : ''}
  </section>`;
}
function sinGuia(c) {
  return `<section class="guia sin"><h4>${L('How to fix it', 'Cómo arreglarlo')}</h4><p>${L(`There is no Glyphs guide for <code>${esc(c.id)}</code> yet. The text below explains what the check measures.`, `Todavía no hay guía de Glyphs para <code>${esc(c.id)}</code>. El texto de abajo explica qué mide el chequeo.`)}</p></section>`;
}

// ---------------------------------------------------------------- traducción al pasar el mouse
const tip = () => $('#traduccion');
let tipTimer = null, tipActual = null, tipFuera = null;
const FUENTE = {
  diccionario: 'Traducción',
  mixta: 'Traducción (diccionario + traductor de Chrome)',
  chrome: 'Traducción automática de Chrome',
};
function pieTraduccion(fuente) {
  if (FUENTE[fuente]) return FUENTE[fuente];
  const e = estadoTraductor();
  if (e === 'descargable') return 'Algunas partes quedan en inglés. Hacé clic en cualquier lugar de la página para activar el traductor de Chrome (se descarga una sola vez).';
  if (e === 'bajando') return 'Descargando el traductor de Chrome… volvé a pasar el mouse en unos segundos.';
  return 'Algunas partes quedan en inglés (este navegador no tiene traductor incorporado).';
}
async function mostrarTraduccion(el) {
  const texto = state.textos[+el.dataset.tr];
  if (!texto) return;
  tipActual = el;
  const t = tip();
  t.innerHTML = '<p class="tr-cargando">Traduciendo…</p>';
  t.hidden = false;
  colocar(t, el);
  const { es, fuente } = await traducir(texto);
  if (tipActual !== el) return;
  t.innerHTML = `<div class="md">${md(es)}</div><p class="tr-pie">${esc(pieTraduccion(fuente))}</p>`;
  colocar(t, el);
}
function colocar(t, el) {
  const r = el.getBoundingClientRect(), w = Math.min(620, window.innerWidth - 24);
  t.style.width = `${w}px`;
  t.style.left = `${Math.max(12, Math.min(r.left, window.innerWidth - w - 12))}px`;
  const h = t.offsetHeight;
  const abajo = r.bottom + 8 + h < window.innerHeight || r.top - 8 - h < 0;
  t.style.top = `${abajo ? r.bottom + 8 : r.top - 8 - h}px`;
}
function ocultarTraduccion() {
  clearTimeout(tipTimer);
  clearTimeout(tipFuera);
  tipActual = null;
  if (tip()) tip().hidden = true;
}
function bindTraduccion() {
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest('#traduccion')) { clearTimeout(tipFuera); return; } // el mouse está sobre el globo: se queda
    const el = e.target.closest('[data-tr]');
    if (el) {
      clearTimeout(tipFuera); // entrar a un mensaje cancela cualquier "ocultar" pendiente
      if (el === tipActual) return;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => mostrarTraduccion(el), 220);
    } else {
      clearTimeout(tipTimer);
      clearTimeout(tipFuera);
      tipFuera = setTimeout(ocultarTraduccion, 200);
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ocultarTraduccion(); });
  window.addEventListener('scroll', () => { if (tipActual && !tip().hidden) colocar(tip(), tipActual); }, { passive: true });
  // El traductor de Chrome necesita un clic del usuario para descargarse la primera vez
  document.addEventListener('pointerdown', () => { if (idioma() === 'es') activarChrome(() => { if (tipActual) mostrarTraduccion(tipActual); }); });
  if (idioma() === 'es') prepararChrome();
}

// ---------------------------------------------------------------- informe .md
function informe() {
  const run = state.run, ver = state.settings.glyphs === 'g4' ? 'Glyphs 4' : 'Glyphs 3';
  const lines = [L(`# QC report — ${PROFILES[run.profile]} profile`, `# Informe de control — perfil ${PROFILES[run.profile]}`), '', `${L('Date', 'Fecha')}: ${run.fecha.toLocaleString(LOC())}  `,
    L(`Engine: FontSpector ${state.engine.version} (official)${run.profile === 'typenetwork' ? ' + TN checks ported from FontBakery 1.0.1' : ''}  `,
      `Motor: FontSpector ${state.engine.version} (oficial)${run.profile === 'typenetwork' ? ' + chequeos TN portados de FontBakery 1.0.1' : ''}  `), `${L('Guides for', 'Guías para')}: ${ver}`, ''];
  for (const g of run.groups) {
    const todos = buildChecks(g);
    for (const c of todos) c.acept = estadoAceptado(c, g);
    const aceptados = todos.filter(c => c.acept && !c.acept.nuevos.length);
    const checks = todos.filter(c => ['FATAL', 'ERROR', 'FAIL', 'WARN', 'INFO'].includes(c.worst) && !aceptados.includes(c))
      .sort((a, b) => DISPLAY.indexOf(a.worst) - DISPLAY.indexOf(b.worst) || a.id.localeCompare(b.id));
    lines.push(`## ${g.label === 'Todos' ? (g.family || L('Files', 'Archivos')) : rotulo(g.label)}${g.family ? ` — ${g.family}` : ''}`, '', g.files.map(f => `- ${f}`).join('\n'), '');
    const counts = DISPLAY.map(s => `${ICON[s]} ${s} ${buildChecks(g).filter(c => c.worst === s).length}`).join(' · ');
    lines.push(`${L('Summary by check', 'Resumen por chequeo')}: ${counts}`, '');
    for (const c of checks) {
      const codes = [...new Set(c.entries.flatMap(e => e.subs.map(s => s.code)).filter(Boolean))];
      const guia = guiaPara(c.id, codes);
      lines.push(`### ${ICON[c.worst]} ${c.worst} · ${guia?.titulo || c.name}`, '', `\`${c.id}\`${c.ported ? L(' (FontBakery port)', ' (port de FontBakery)') : ''}${c.corregido ? L(' (corrected: the engine gave a false positive)', ' (corregido: el motor dio un falso positivo)') : ''}`, '');
      for (const m of distinctMessages(c, g.files.length).list) lines.push(`- **${m.severity}**${m.code ? ` \`${m.code}\`` : ''} — ${filesLabel(m.files, g.files.length)}`, '', '  ' + String(m.message || '').replace(/\n/g, '\n  '), '');
      if (c.acept?.nuevos.length) lines.push(L(`> It was accepted, but new problems appeared: ${c.acept.nuevos.join(', ')}.`, `> Estaba aceptado, pero aparecieron problemas nuevos: ${c.acept.nuevos.join(', ')}.`), '');
      if (guia) {
        const k = state.settings.glyphs;
        lines.push(`**${L('How to fix it', 'Cómo arreglarlo')} (${ver})**`, '');
        for (const x of (guia.porCodigo || []).filter(x => codes.includes(x.code))) lines.push(`${L('For', 'Para')} \`${x.code}\`:`, '', x[k] || x.g3, '');
        lines.push(guia[k] || guia.g3, '');
        if (guia.nota) lines.push(`> ${guia.nota.replace(/\n/g, '\n> ')}`, '');
      }
    }
  }
  for (const g of run.groups) {
    const ac = buildChecks(g).map(c => (c.acept = estadoAceptado(c, g), c)).filter(c => c.acept && !c.acept.nuevos.length);
    if (!ac.length) continue;
    lines.push(`## ${L('Accepted', 'Aceptados')} — ${familiaVisible(g)}`, '', L('Problems the studio reviewed and decided not to change:', 'Problemas que el estudio revisó y decidió no cambiar:'), '');
    for (const c of ac) lines.push(`- ${ICON[c.worst]} **${c.worst}** · ${guiaPara(c.id, [])?.titulo || c.name} (\`${c.id}\`) — ${L('accepted on', 'aceptado el')} ${new Date(c.acept.fecha).toLocaleDateString(LOC())}${c.acept.nota ? `: ${c.acept.nota}` : ''}`);
    lines.push('');
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/markdown' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${L('report', 'informe')}-${(run.groups[0].family || L('fonts', 'fuentes')).replace(/[^\w-]+/g, '-')}-${run.fecha.toISOString().slice(0, 10)}.md` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------------------------------------------------------------- eventos
function syncSettingsUI() {
  $('#perfil').value = state.settings.profile;
  $$('#version-glyphs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.glyphs === state.settings.glyphs)));
  $('#listas').checked = state.settings.fullLists;
  $('#separar').checked = state.settings.separar;
  $$('#agrupar button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.agrupar === state.settings.groupBy)));
  $$('#idioma button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.lang === idioma())));
}
// Textos que viven en atributos (los visibles del HTML están en los dos idiomas y los alterna el CSS)
function textosFijos() {
  $('#buscar').placeholder = L('Search check, glyph, file…', 'Buscar chequeo, glifo, archivo…');
  $('#buscar').setAttribute('aria-label', L('Search', 'Buscar'));
  $('#version-glyphs').setAttribute('aria-label', L('Glyphs version', 'Versión de Glyphs'));
  $('#carga').setAttribute('aria-label', L('Fonts to check', 'Fuentes a revisar'));
  $('#panel-arreglos').setAttribute('aria-label', L('Automatic fixes', 'Arreglos automáticos'));
  $('#filtros').setAttribute('aria-label', L('Filter by status', 'Filtrar por estado'));
  $('#agrupar').setAttribute('aria-label', L('Group', 'Agrupar'));
}
function cambiarIdioma(l) {
  if (l === idioma()) return;
  ponerIdioma(l);
  state.settings.lang = idioma();
  persist();
  if (idioma() === 'es') prepararChrome();
  textosFijos();
  syncSettingsUI();
  renderFiles();
  if (state.engine.version) pintarVersion();
  if (avisoActual) aviso(avisoActual);
  if (estadoActual) setStatus(estadoActual, $('#estado').classList.contains('ocupado'));
  if (state.run) { rememberOpen(); renderResults(); }
}

function bindArrastre() {
  const capa = $('#soltar');
  let profundidad = 0;
  const conArchivos = (e) => [...(e.dataTransfer?.types || [])].includes('Files');
  document.addEventListener('dragenter', (e) => { if (!conArchivos(e)) return; e.preventDefault(); profundidad++; capa.hidden = false; });
  document.addEventListener('dragover', (e) => { if (!conArchivos(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  document.addEventListener('dragleave', (e) => { if (!conArchivos(e)) return; profundidad = Math.max(0, profundidad - 1); if (!profundidad) capa.hidden = true; });
  document.addEventListener('drop', async (e) => {
    if (!conArchivos(e)) return;
    e.preventDefault();
    profundidad = 0; capa.hidden = true;
    const lista = await filesFromDrop(e.dataTransfer);
    await nuevaTanda(lista);
  });
}

function bind() {
  bindArrastre();
  bindTraduccion();
  $('#elegir').addEventListener('change', async (e) => { await nuevaTanda([...e.target.files]); e.target.value = ''; });
  $('#vaciar').addEventListener('click', () => { state.files.clear(); renderFiles(); aviso(''); });
  $('#revisar').addEventListener('click', revisar);
  $('#lista-archivos').addEventListener('click', (e) => { const b = e.target.closest('[data-quitar]'); if (b) { state.files.delete(b.dataset.quitar); renderFiles(); } });

  $('#perfil').addEventListener('change', (e) => { state.settings.profile = e.target.value; persist(); });
  $('#listas').addEventListener('change', (e) => { state.settings.fullLists = e.target.checked; persist(); });
  $('#separar').addEventListener('change', (e) => { state.settings.separar = e.target.checked; persist(); });

  document.addEventListener('click', (e) => {
    const il = e.target.closest('[data-lang]');
    if (il) { cambiarIdioma(il.dataset.lang); return; }
    const gv = e.target.closest('[data-glyphs]');
    if (gv) { state.settings.glyphs = gv.dataset.glyphs; persist(); syncSettingsUI(); rememberOpen(); renderResults(); return; }
    const f = e.target.closest('[data-filtro]');
    if (f) { const s = f.dataset.filtro; state.filters.has(s) ? state.filters.delete(s) : state.filters.add(s); rememberOpen(); renderResults(); return; }
    const gr = e.target.closest('[data-grupo]');
    if (gr) { state.group = +gr.dataset.grupo; state.open.clear(); renderResults(); return; }
    const va = e.target.closest('[data-ver-aceptados]');
    if (va) { state.verAceptados = !state.verAceptados; rememberOpen(); renderResults(); return; }
    const ab = e.target.closest('[data-abrir-acept]');
    if (ab) { const f = ab.parentElement.querySelector('[data-form-acept]'); f.hidden = false; ab.hidden = true; f.querySelector('textarea').focus(); return; }
    if (e.target.closest('[data-cancelar-acept]')) { const f = e.target.closest('[data-form-acept]'); f.hidden = true; f.parentElement.querySelector('[data-abrir-acept]').hidden = false; return; }
    const ac = e.target.closest('[data-aceptar]');
    if (ac) { e.preventDefault(); const f = ac.closest('[data-form-acept]'); aceptar(ac.dataset.aceptar, f ? f.querySelector('textarea').value.trim() : undefined).catch(err => alert(L(`Could not save: ${err.message}`, `No se pudo guardar: ${err.message}`))); return; }
    const qa = e.target.closest('[data-quitar-acept]');
    if (qa) { quitarAceptacion(qa.dataset.quitarAcept).catch(err => alert(L(`Could not save: ${err.message}`, `No se pudo guardar: ${err.message}`))); return; }
    const gb = e.target.closest('[data-gal]');
    if (gb) {
      const cont = gb.parentElement.querySelector(`[data-galeria="${gb.dataset.gal}"]`);
      cont.hidden = !cont.hidden;
      gb.textContent = rotuloGaleria(+gb.dataset.n, !cont.hidden);
      if (!cont.hidden && !cont.dataset.listo) {
        cont.dataset.listo = '1';
        const { archivo, metadata } = state.galerias[+gb.dataset.gal];
        pintarGaleria(cont, archivo, state.files.get(archivo).bytes, metadata);
      }
      return;
    }
    if (e.target.closest('#abrir-arreglos')) { state.panelArreglos = !state.panelArreglos; rememberOpen(); renderResults(); if (state.panelArreglos) $('#panel-arreglos').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
    const ap = e.target.closest('[data-aplicar]');
    if (ap) { aplicarArreglos(ap.dataset.aplicar); return; }
    if (e.target.closest('[data-bajar-arreglados]')) { bajarArreglados(); return; }
    if (e.target.closest('[data-cerrar-glifo]')) { $('#glifo-grande').close(); return; }
    const ag = e.target.closest('[data-agrupar]');
    if (ag) { state.settings.groupBy = ag.dataset.agrupar; persist(); syncSettingsUI(); rememberOpen(); renderResults(); return; }
  });
  $('#buscar').addEventListener('input', (e) => { state.query = e.target.value; rememberOpen(); renderResults(); });
  $('#abrir-todo').addEventListener('click', () => { const ds = $$('#lista-chequeos details.chequeo'); const open = ds.some(d => !d.open); ds.forEach(d => (d.open = open)); });
  $('#informe').addEventListener('click', informe);
  $('#otra-vez').addEventListener('click', revisar);
}
function rememberOpen() {
  state.open = new Set($$('#lista-chequeos details.chequeo[open]').map(d => d.dataset.id));
}

// ---------------------------------------------------------------- inicio
async function init() {
  $('#perfil').innerHTML = Object.entries(PROFILES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  persist(); // el idioma pudo llegar en la dirección (?lang=): queda guardado
  textosFijos();
  syncSettingsUI();
  bind();
  renderFiles();
  if (location.protocol === 'file:') {
    setStatus('');
    $('#aviso-file').hidden = false;
    return;
  }
  const info = infoMotor();
  await cargarAceptados();
  try {
    motor = new Motor();
    setStatus(() => L('Loading the engine…', 'Cargando motor…'), true);
    const ready = await motor.ready;
    state.engine = { version: ready.version, checks: ready.checks };
    await info;
    pintarVersion();
    setStatus('');
    const tanda = new URLSearchParams(location.search).get('tanda');
    if (tanda) await cargarTanda(tanda);
  } catch (e) {
    await info;
    pintarVersion();
    setStatus(() => L(`The engine could not be loaded: ${e.message}`, `No se pudo cargar el motor: ${e.message}`));
    // Recién instalado: el motor de FontSpector no viene con la herramienta, se baja solo la primera vez
    if (state.motorInfo && !state.motorInfo.worker) {
      setStatus(() => L('The FontSpector engine is missing. It downloads by itself the first time the Inspector starts, and that needs an internet connection: connect and open it again.',
        'Falta el motor de FontSpector. Se baja solo la primera vez que arranca el Inspector y para eso hace falta internet: conectate y volvé a abrirlo.'));
      return;
    }
    // Si el motor recién actualizado no anda, se vuelve solo a la versión anterior (una vez).
    if (state.motorInfo?.anterior && state.motorInfo?.actualizado && !sessionStorage.getItem('inspector-revertido')) {
      sessionStorage.setItem('inspector-revertido', '1');
      setStatus(() => L('The new engine did not start: going back to the previous version…', 'El motor nuevo no arrancó: volviendo a la versión anterior…'), true);
      await revertirMotor();
    } else ofrecerMotorAnterior(e);
  }
}
init();
