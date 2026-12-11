// Lector mínimo de OpenType (.otf/.ttf) para los chequeos Type Network portados de FontBakery.
// Reproduce lo que fontTools devuelve para los campos que esos chequeos usan.
import { CFF_STD_STRINGS, MAC_GLYPH_NAMES } from './data/std_names.js';
import { L } from './i18n.js';

const utf16 = new TextDecoder('utf-16be');
const macRoman = new TextDecoder('macintosh');

export class Font {
  constructor(filename, bytes) {
    this.filename = filename;
    this.bytes = bytes;
    this.dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const sig = this.tag(0);
    if (sig === 'wOFF' || sig === 'wOF2') throw new Error(L('WOFF/WOFF2 is not supported: use the .otf/.ttf', 'WOFF/WOFF2 no soportado: usá el .otf/.ttf'));
    if (sig === 'ttcf') throw new Error(L('.ttc collections are not supported', 'Colecciones .ttc no soportadas'));
    const numTables = this.u16(4);
    this.tables = {};
    for (let i = 0; i < numTables; i++) {
      const r = 12 + 16 * i;
      this.tables[this.tag(r)] = { offset: this.u32(r + 8), length: this.u32(r + 12) };
    }
    this._cache = {};
  }

  // --- primitivas
  u8(o) { return this.dv.getUint8(o); }
  u16(o) { return this.dv.getUint16(o); }
  i16(o) { return this.dv.getInt16(o); }
  u32(o) { return this.dv.getUint32(o); }
  i32(o) { return this.dv.getInt32(o); }
  fixed(o) { return this.i32(o) / 65536; }
  tag(o) { return String.fromCharCode(this.u8(o), this.u8(o + 1), this.u8(o + 2), this.u8(o + 3)); }
  has(tag) { return tag in this.tables; }
  off(tag) {
    const t = this.tables[tag];
    if (!t) throw new Error(L(`KeyError: '${tag}' (the font does not have that table)`, `KeyError: '${tag}' (la fuente no tiene esa tabla)`));
    return t.offset;
  }
  memo(key, fn) { return key in this._cache ? this._cache[key] : (this._cache[key] = fn()); }

  // --- tablas simples
  get head() {
    return this.memo('head', () => {
      const o = this.off('head');
      return { unitsPerEm: this.u16(o + 18), macStyle: this.u16(o + 44), indexToLocFormat: this.i16(o + 50) };
    });
  }
  get hhea() {
    return this.memo('hhea', () => {
      const o = this.off('hhea');
      return { ascent: this.i16(o + 4), descent: this.i16(o + 6), lineGap: this.i16(o + 8), numberOfHMetrics: this.u16(o + 34) };
    });
  }
  get os2() {
    return this.memo('os2', () => {
      const o = this.off('OS/2');
      const version = this.u16(o);
      const t = {
        version,
        usWeightClass: this.u16(o + 4),
        yStrikeoutSize: this.i16(o + 26),
        yStrikeoutPosition: this.i16(o + 28),
        fsSelection: this.u16(o + 62),
        sTypoAscender: this.i16(o + 68),
        sTypoDescender: this.i16(o + 70),
        sTypoLineGap: this.i16(o + 72),
        usWinAscent: this.u16(o + 74),
        usWinDescent: this.u16(o + 76),
      };
      if (version >= 2) t.sCapHeight = this.i16(o + 88);
      return t;
    });
  }
  get post() {
    return this.memo('post', () => {
      const o = this.off('post');
      return { version: this.fixed(o), italicAngle: this.fixed(o + 4), underlinePosition: this.i16(o + 8), underlineThickness: this.i16(o + 10) };
    });
  }
  get numGlyphs() { return this.memo('numGlyphs', () => this.u16(this.off('maxp') + 4)); }

  get isVariable() { return this.has('fvar'); }
  get isTTF() { return this.has('glyf'); }

  get fvarAxes() {
    return this.memo('fvar', () => {
      const o = this.off('fvar');
      const axesOff = o + this.u16(o + 4), count = this.u16(o + 8), size = this.u16(o + 10);
      const axes = [];
      for (let i = 0; i < count; i++) {
        const a = axesOff + i * size;
        axes.push({ axisTag: this.tag(a), minValue: this.fixed(a + 4), defaultValue: this.fixed(a + 8), maxValue: this.fixed(a + 12) });
      }
      return axes;
    });
  }

  // --- advance widths (hmtx)
  get advances() {
    return this.memo('advances', () => {
      const o = this.off('hmtx'), n = this.hhea.numberOfHMetrics, total = this.numGlyphs;
      const out = new Array(total);
      let last = 0;
      for (let i = 0; i < total; i++) {
        if (i < n) last = this.u16(o + 4 * i);
        out[i] = last;
      }
      return out;
    });
  }

  // --- name
  get names() {
    return this.memo('names', () => {
      if (!this.has('name')) return [];
      const o = this.off('name'), count = this.u16(o + 2), strOff = o + this.u16(o + 4);
      const out = [];
      for (let i = 0; i < count; i++) {
        const r = o + 6 + 12 * i;
        const rec = { platformID: this.u16(r), platEncID: this.u16(r + 2), langID: this.u16(r + 4), nameID: this.u16(r + 6) };
        const len = this.u16(r + 8), start = strOff + this.u16(r + 10);
        const raw = this.bytes.subarray(start, start + len);
        rec.string = (rec.platformID === 0 || rec.platformID === 3) ? utf16.decode(raw)
          : rec.platformID === 1 && rec.platEncID === 0 ? macRoman.decode(raw)
          : null; // codificación no soportada: fontTools también la omite al decodificar
        out.push(rec);
      }
      return out;
    });
  }
  // fontTools name.getDebugName
  getDebugName(nameID) {
    let english = null, some = null;
    for (const n of this.names) {
      if (n.nameID !== nameID || n.string == null) continue;
      some = n.string;
      if ((n.platformID === 1 && n.langID === 0) || (n.platformID === 3 && n.langID === 0x409)) { english = n.string; break; }
    }
    return english || some || null;
  }
  // fontTools name.getName(nameID, platformID, platEncID, langID)
  getName(nameID, platformID, platEncID, langID) {
    return this.names.find(n => n.nameID === nameID && n.platformID === platformID && n.platEncID === platEncID && n.langID === langID) || null;
  }
  // fontbakery.utils.get_name_entry_strings
  nameEntryStrings(nameID) {
    return this.names.filter(n => n.nameID === nameID).map(n => n.string ?? '');
  }

  // --- cmap (fontTools getBestCmap)
  get bestCmap() {
    return this.memo('cmap', () => {
      if (!this.has('cmap')) return null;
      const o = this.off('cmap'), n = this.u16(o + 2);
      const subs = {};
      for (let i = 0; i < n; i++) {
        const r = o + 4 + 8 * i;
        const key = `${this.u16(r)},${this.u16(r + 2)}`;
        if (!(key in subs)) subs[key] = o + this.u32(r + 4);
      }
      for (const key of ['3,10', '0,6', '0,4', '3,1', '0,3', '0,2', '0,1', '0,0']) {
        if (key in subs) {
          const m = this.parseCmapSubtable(subs[key]);
          if (m) return m;
        }
      }
      return null;
    });
  }
  parseCmapSubtable(o) {
    const fmt = this.u16(o), map = new Map();
    if (fmt === 0) {
      for (let c = 0; c < 256; c++) { const g = this.u8(o + 6 + c); if (g) map.set(c, g); }
    } else if (fmt === 4) {
      const segX2 = this.u16(o + 6), ends = o + 14, starts = ends + segX2 + 2, deltas = starts + segX2, ros = deltas + segX2;
      for (let s = 0; s < segX2 / 2; s++) {
        const end = this.u16(ends + 2 * s), start = this.u16(starts + 2 * s), delta = this.i16(deltas + 2 * s), roAddr = ros + 2 * s, ro = this.u16(roAddr);
        for (let c = start; c <= end && c !== 0xFFFF; c++) {
          let g;
          if (ro === 0) g = (c + delta) & 0xFFFF;
          else {
            g = this.u16(roAddr + ro + 2 * (c - start));
            if (g) g = (g + delta) & 0xFFFF;
          }
          if (g) map.set(c, g);
        }
      }
    } else if (fmt === 6) {
      const first = this.u16(o + 6), cnt = this.u16(o + 8);
      for (let i = 0; i < cnt; i++) { const g = this.u16(o + 10 + 2 * i); if (g) map.set(first + i, g); }
    } else if (fmt === 12 || fmt === 13) {
      const groups = this.u32(o + 12);
      for (let i = 0; i < groups; i++) {
        const r = o + 16 + 12 * i, s = this.u32(r), e = this.u32(r + 4), g0 = this.u32(r + 8);
        for (let c = s; c <= e; c++) map.set(c, fmt === 12 ? g0 + (c - s) : g0);
      }
    } else return null;
    // fontTools devuelve nombre de glifo; guardamos gid y lo convertimos al pedirlo
    return map;
  }
  /** Map codepoint → nombre de glifo, como ttFont.getBestCmap() */
  get bestCmapNames() {
    return this.memo('cmapNames', () => {
      const m = this.bestCmap, order = this.glyphOrder, out = new Map();
      if (!m) return out;
      for (const [c, g] of m) out.set(c, order[g] ?? `glyph${String(g).padStart(5, '0')}`);
      return out;
    });
  }

  // --- glyf: ¿qué glifos son compuestos?
  glyfInfo() {
    return this.memo('glyf', () => {
      const loca = this.off('loca'), glyf = this.off('glyf'), long = this.head.indexToLocFormat === 1, n = this.numGlyphs;
      const at = i => long ? this.u32(loca + 4 * i) : this.u16(loca + 2 * i) * 2;
      const out = [];
      for (let i = 0; i < n; i++) {
        const a = at(i), b = at(i + 1);
        out.push({ empty: b <= a, composite: b > a && this.i16(glyf + a) < 0 });
      }
      return out;
    });
  }

  // --- nombres de glifos (fontTools getGlyphOrder)
  get glyphOrder() {
    return this.memo('glyphOrder', () => {
      const n = this.numGlyphs;
      let names = null;
      if (this.has('CFF ')) names = this.cffGlyphNames();
      if (!names && this.has('post')) names = this.postGlyphNames();
      if (!names) names = this.syntheticGlyphNames();
      // fontTools hace únicos los nombres repetidos agregando "#1", "#2"...
      const seen = new Map();
      return names.slice(0, n).map(nm => {
        if (!seen.has(nm)) { seen.set(nm, 0); return nm; }
        const k = seen.get(nm) + 1; seen.set(nm, k); return `${nm}#${k}`;
      });
    });
  }
  postGlyphNames() {
    const o = this.off('post'), v = this.fixed(o), n = this.numGlyphs;
    if (v === 1) return MAC_GLYPH_NAMES.slice(0, n);
    if (v !== 2) return null;
    const count = this.u16(o + 32);
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(this.u16(o + 34 + 2 * i));
    const extra = [];
    let p = o + 34 + 2 * count;
    const end = o + this.tables['post'].length;
    while (p < end) {
      const len = this.u8(p);
      extra.push(String.fromCharCode(...this.bytes.subarray(p + 1, p + 1 + len)));
      p += 1 + len;
    }
    return idx.map(i => (i < 258 ? MAC_GLYPH_NAMES[i] : extra[i - 258] ?? `glyph${i}`));
  }
  syntheticGlyphNames() {
    // Aproximación de fontTools cuando no hay nombres (post v3 en TTF): uniXXXX para glifos mapeados.
    const n = this.numGlyphs, names = Array.from({ length: n }, (_, i) => (i === 0 ? '.notdef' : `glyph${String(i).padStart(5, '0')}`));
    const m = this.bestCmap;
    if (m) for (const [c, g] of [...m].sort((a, b) => a[0] - b[0])) {
      if (g > 0 && g < n && names[g].startsWith('glyph')) names[g] = c <= 0xFFFF ? `uni${c.toString(16).toUpperCase().padStart(4, '0')}` : `u${c.toString(16).toUpperCase()}`;
    }
    return names;
  }
  cffGlyphNames() {
    const base = this.off('CFF ');
    const hdrSize = this.u8(base + 2);
    const readIndex = (p) => {
      const count = this.u16(p);
      if (count === 0) return { items: [], end: p + 2 };
      const offSize = this.u8(p + 2);
      const rdOff = (q) => { let v = 0; for (let k = 0; k < offSize; k++) v = v * 256 + this.u8(q + k); return v; };
      const offs = [];
      for (let i = 0; i <= count; i++) offs.push(rdOff(p + 3 + i * offSize));
      const data = p + 3 + (count + 1) * offSize - 1;
      const items = [];
      for (let i = 0; i < count; i++) items.push([data + offs[i], data + offs[i + 1]]);
      return { items, end: data + offs[count] };
    };
    const nameIdx = readIndex(base + hdrSize);
    const topIdx = readIndex(nameIdx.end);
    const strIdx = readIndex(topIdx.end);
    const strings = strIdx.items.map(([a, b]) => String.fromCharCode(...this.bytes.subarray(a, b)));
    const [ta, tb] = topIdx.items[0];
    const dict = this.parseCffDict(ta, tb);
    const nGlyphs = this.numGlyphs;
    const sid = (s) => (s < CFF_STD_STRINGS.length ? CFF_STD_STRINGS[s] : strings[s - CFF_STD_STRINGS.length]);
    const isCID = dict.has('12 30');
    const charsetOff = dict.has('15') ? dict.get('15')[0] : 0;
    const ids = [0];
    if (charsetOff <= 2) {
      for (let i = 1; i < nGlyphs; i++) ids.push(i); // ISOAdobe (y aproximación para Expert)
    } else {
      const p0 = base + charsetOff, fmt = this.u8(p0);
      let p = p0 + 1;
      if (fmt === 0) {
        for (let i = 1; i < nGlyphs; i++, p += 2) ids.push(this.u16(p));
      } else {
        while (ids.length < nGlyphs) {
          const first = this.u16(p), nLeft = fmt === 1 ? this.u8(p + 2) : this.u16(p + 2);
          p += fmt === 1 ? 3 : 4;
          for (let k = 0; k <= nLeft && ids.length < nGlyphs; k++) ids.push(first + k);
        }
      }
    }
    return ids.map((id, i) => (isCID ? (i === 0 ? '.notdef' : `cid${String(id).padStart(5, '0')}`) : sid(id)));
  }
  parseCffDict(a, b) {
    const out = new Map();
    let ops = [], p = a;
    while (p < b) {
      const b0 = this.u8(p);
      if (b0 <= 21) {
        let key = String(b0); p++;
        if (b0 === 12) { key = `12 ${this.u8(p)}`; p++; }
        out.set(key, ops); ops = [];
      } else if (b0 === 28) { ops.push(this.i16(p + 1)); p += 3; }
      else if (b0 === 29) { ops.push(this.i32(p + 1)); p += 5; }
      else if (b0 === 30) { p++; for (;;) { const x = this.u8(p++); if ((x & 0xF) === 0xF || (x >> 4) === 0xF) break; } ops.push(0); }
      else if (b0 >= 32 && b0 <= 246) { ops.push(b0 - 139); p++; }
      else if (b0 >= 247 && b0 <= 250) { ops.push((b0 - 247) * 256 + this.u8(p + 1) + 108); p += 2; }
      else if (b0 >= 251 && b0 <= 254) { ops.push(-(b0 - 251) * 256 - this.u8(p + 1) - 108); p += 2; }
      else p++;
    }
    return out;
  }

  // --- condiciones de FontBakery
  fullNameHasKeyword(keyword) {
    return this.names.some(n => n.nameID === 4 && n.string && n.string.toLowerCase().split(/\s+/).includes(keyword));
  }
  get isBold() {
    return this.memo('isBold', () => {
      const adjacent = this.names.some(n => n.nameID === 4 && n.string &&
        ['extra bold', 'extrabold', 'semi bold', 'semibold', 'demi bold', 'demibold'].some(x => n.string.toLowerCase().includes(x)));
      return Boolean((this.has('OS/2') && (this.os2.fsSelection & 32)) ||
        (this.has('head') && (this.head.macStyle & 1)) ||
        (this.fullNameHasKeyword('bold') && !adjacent));
    });
  }
  get isItalic() {
    return this.memo('isItalic', () =>
      Boolean((this.has('OS/2') && (this.os2.fsSelection & 1)) ||
        (this.has('head') && (this.head.macStyle & 2)) ||
        this.names.some(n => n.nameID === 4 && n.string && n.string.toLowerCase().split(/\s+/).includes('italic')) ||
        (this.has('post') && this.post.italicAngle)));
  }
}
