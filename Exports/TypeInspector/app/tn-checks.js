// Los 15 chequeos "typenetwork/*" portados de FontBakery 1.0.1
// (fontbakery/checks/vendorspecific/typenetwork). FontSpector los nombra en su perfil
// typenetwork.toml pero no los implementa, así que su motor los saltea.
//
// Port fiel: mismas condiciones (SKIP "Unfulfilled Conditions"), mismos códigos y mensajes,
// incluso donde el original tiene errores (se marcan con "COMO EN FONTBAKERY").
import { Font } from './sfnt.js';
import { L } from './i18n.js';
import { TN_LATIN_SET } from './data/tn_latin_set.js';

export const TN_SECTION = 'Type Network';

const NAME_ID = { 0: 'COPYRIGHT_NOTICE', 1: 'FONT_FAMILY_NAME', 2: 'FONT_SUBFAMILY_NAME', 3: 'UNIQUE_FONT_IDENTIFIER', 4: 'FULL_FONT_NAME', 5: 'VERSION_STRING', 6: 'POSTSCRIPT_NAME', 7: 'TRADEMARK', 8: 'MANUFACTURER_NAME', 9: 'DESIGNER', 10: 'DESCRIPTION', 11: 'VENDOR_URL', 12: 'DESIGNER_URL', 13: 'LICENSE_DESCRIPTION', 14: 'LICENSE_INFO_URL', 16: 'TYPOGRAPHIC_FAMILY_NAME', 17: 'TYPOGRAPHIC_SUBFAMILY_NAME' };
const STATIC_STYLE_NAMES = ['Thin', 'ExtraLight', 'Light', 'Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black', 'Thin Italic', 'ExtraLight Italic', 'Light Italic', 'Italic', 'Medium Italic', 'SemiBold Italic', 'Bold Italic', 'ExtraBold Italic', 'Black Italic'];
const RIBBI_STYLE_NAMES = ['Regular', 'Italic', 'Bold', 'BoldItalic', 'Bold Italic'];
const PRINTABLE = new Set([...'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~ \t\n\r\x0b\x0c']);

// ---------- utilidades que imitan a Python / fontbakery.utils
const pyRound = (x) => { const r = Math.round(x); return Math.abs(x % 1) === 0.5 && r % 2 !== 0 ? r - 1 : r; };
const pyFloat = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));
const pyStr = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const pyList = (xs, f = pyStr) => `[${xs.map(f).join(', ')}]`;
const basename = (p) => String(p).split('/').pop();

function prettyPrintList(cfg, values, { shorten = 10, sep = ', ', glue = ' and ', quiet = false } = {}) {
  if (values.length === 1) return String(values[0]);
  if (cfg.fullLists) shorten = null;
  if (shorten && values.length > shorten + 2) {
    let msg = `${values.slice(0, shorten).join(sep)}${glue}${values.length - shorten} more.`;
    if (!quiet) msg += '\n\nUse -F or --full-lists to disable shortening of long lists.';
    return msg;
  }
  return `${values.slice(0, -1).join(sep)}${glue}${values[values.length - 1]}`;
}
const bulletList = (cfg, items, bullet = '-', ind = '\t') =>
  `${ind}${bullet} ` + prettyPrintList(cfg, items, { sep: `\n\n${ind}${bullet} `, glue: `\n\n${ind}${bullet} ` });

class Skip { constructor(conds) { this.conds = conds; } }
const sub = (severity, code, message) => ({ severity, code: code ?? null, message, metadata: null });

// ---------- condiciones de FontBakery
function fbStyle(font) {
  const acceptable = STATIC_STYLE_NAMES.map(n => n.replace(/ /g, ''));
  const filename = basename(font.filename);
  if (font.isVariable) {
    const wght = font.fvarAxes.find(a => a.axisTag === 'wght');
    const italic = filename.includes('Italic');
    if (wght && wght.defaultValue === 700) return italic ? 'BoldItalic' : 'Bold';
    return italic ? 'Italic' : 'Regular';
  }
  if (filename.includes('-')) {
    const stylename = filename.replace(/\.[^.]*$/, '').split('-')[1];
    if (acceptable.includes(stylename)) return stylename;
  }
  return null;
}
function fbStylename(font) {
  return font.getDebugName(16) ? font.getDebugName(17) : font.getDebugName(2);
}
function tnExpectedOs2Weight(font) {
  const TN_EXPECTED_WEIGHTS = [['Thin', [100, 250]], ['ExtraLight', [200, 275]], ['Light', 300], ['Regular', 400], ['Medium', 500], ['SemiBold', 600], ['Bold', 700], ['ExtraBold', 800], ['Black', 900]];
  let stylename = fbStylename(font);
  if (!stylename) return null;
  for (const prefix of ['Semi ', 'Ultra ', 'Extra ']) if (stylename.includes(prefix)) stylename = stylename.split(prefix).join(prefix.trim());
  let weightName;
  if (stylename === 'Italic') weightName = 'Regular';
  else if (stylename.endsWith('Italic')) weightName = stylename.split('Italic').join('').replace(/\s+$/, '');
  else if (stylename.endsWith('Oblique')) weightName = stylename.split('Oblique').join('').replace(/\s+$/, '');
  else weightName = stylename;
  let expected = null;
  for (const [n, v] of TN_EXPECTED_WEIGHTS) if (weightName.toLowerCase().split(' ').includes(n.toLowerCase())) { expected = v; break; }
  return { name: weightName, weightClass: expected };
}

// ---------- definición de los chequeos
const CHECKS = [];
const def = (c) => CHECKS.push(c);

def({
  id: 'typenetwork/composite_glyphs', scope: 'font',
  description: 'Check if TTF font uses composite glyphs.',
  rationale: 'For performance reasons, it is recommended that TTF fonts use composite glyphs.',
  conditions: { is_ttf: f => f.isTTF },
  *run(f) {
    const order = f.glyphOrder, info = f.glyfInfo();
    const failed = order.filter((name, i) => !PRINTABLE.has(name) && !info[i].composite);
    const pct = pyRound(failed.length * 100 / f.numGlyphs);
    if (pct > 50) yield sub('WARN', 'low-composites', `${pct}% of the glyphs are not composites.`);
    else yield sub('PASS', null, `${100 - pct}% of the glyphs are composites.`);
  },
});

def({
  id: 'typenetwork/family/duplicated_names', scope: 'family',
  description: 'Check if font doesn’t have duplicated names within a family.',
  rationale: 'Having duplicated name records can produce several issues like not all fonts being listed on design apps or incorrect automatic creation of CSS classes and @font-face rules.',
  *run(fonts) {
    const seenFull = new Set(), dupFull = new Set(), seenPS = new Set(), dupSubfam = new Set(), dupPS = new Set();
    for (const f of fonts) {
      const full = f.getName(4, 3, 1, 0x409);
      if (full) { if (seenFull.has(full.string)) dupFull.add(full.string); else seenFull.add(full.string); }
      const ps = f.getName(6, 3, 1, 0x409);
      // COMO EN FONTBAKERY: los PostScript duplicados se guardan en otra variable y nunca se reportan.
      if (ps) { if (seenPS.has(ps.string)) dupSubfam.add(ps.string); else seenPS.add(ps.string); }
    }
    if (dupFull.size) yield sub('FAIL', 'duplicate-full-names', 'Following full names are duplicate:\n\n' + [...dupFull].sort().map(n => `* ${n}\n`).join(''));
    if (dupPS.size) yield sub('FAIL', 'duplicate-postscript-names', 'Following postscript names are duplicate:\n\n' + [...dupPS].sort().map(n => `* ${n}\n`).join(''));
    if (!dupFull.size && !dupPS.size) yield sub('PASS', null, 'All names are unique');
  },
});

def({
  id: 'typenetwork/family/equal_numbers_of_glyphs', scope: 'family',
  description: 'Equal number of glyphs',
  rationale: 'Check if all fonts in a family have the same number of glyphs.',
  conditions: { roman_ttFonts: fs => fs.some(f => !f.isItalic), italic_ttFonts: fs => fs.some(f => f.isItalic) },
  *run(fonts) {
    const pyDict = (o) => `{${Object.entries(o).map(([k, v]) => `${pyStr(k)}: ${v}`).join(', ')}}`;
    const group = (list) => {
      let max = 0, maxFont = null; const failed = {};
      for (const f of list) if (f.numGlyphs > max) { max = f.numGlyphs; maxFont = f.filename; }
      for (const f of list) if (f.numGlyphs !== max) failed[f.filename] = f.numGlyphs;
      return { max, maxFont, failed };
    };
    const r = group(fonts.filter(f => !f.isItalic)), it = group(fonts.filter(f => f.isItalic));
    if (Object.keys(r.failed).length) yield sub('WARN', 'roman-different-number-of-glyphs', `Romans doesn’t have the same number of glyphs${r.maxFont} has ${r.max} and \n\t${pyDict(r.failed)}`);
    else yield sub('PASS', null, 'All roman files in this family have an equal total ammount of glyphs.');
    if (Object.keys(it.failed).length) yield sub('WARN', 'italic-different-number-of-glyphs', `Italics doesn’t have the same number of glyphs${it.maxFont} has ${it.max} and \n\t${pyDict(it.failed)}`);
    else yield sub('PASS', null, 'All italics files in this family have an equal total ammount of glyphs.');
  },
});

def({
  id: 'typenetwork/family/tnum_horizontal_metrics', scope: 'family',
  description: 'All tabular figures must have the same width across the family.',
  rationale: 'Tabular figures need to have the same metrics in all styles in order to allow tables to be set with proper typographic control, but to maintain the placement of decimals and numeric columns between rows.',
  *run(fonts, cfg) {
    const widths = new Map();
    const suffixes = ['.tnum', '.tf', '.tosf', '.tsc', '.tab', '.tabular'];
    for (const f of fonts) {
      const adv = f.advances;
      f.glyphOrder.forEach((name, gid) => {
        if (!suffixes.some(s => name.includes(s))) return;
        const w = adv[gid];
        if (!widths.has(w)) widths.set(w, [name]); else widths.get(w).push(name);
      });
    }
    let maxNum = 0, common = null, half = null, halfGlyphs = [];
    for (const [w, gs] of widths) if (gs.length > maxNum) { maxNum = gs.length; common = w; }
    if (common) widths.delete(common);
    for (const [w, gs] of widths) if (pyRound(common / 2) === w) { half = w; halfGlyphs = gs; }
    if (half) widths.delete(half);
    if (half) yield sub('INFO', 'half-widths', `The are other glyphs with half of the width (${half}) of the most common width such as the following ones:\n\n${bulletList(cfg, halfGlyphs)}.`);
    if (widths.size) {
      let s = '';
      for (const [w, gs] of widths) s += `${w}: ${prettyPrintList(cfg, gs)}\n\n`;
      yield sub('WARN', 'inconsistent-widths', `The most common tabular glyph width is ${common}. But there are other tabular glyphs with different widths such as the following ones:\n\n${s}.`);
    } else yield sub('PASS', null, 'OK');
  },
});

def({
  id: 'typenetwork/family/valid_strikeout', scope: 'font',
  description: 'Font has a value strikeout size?',
  rationale: 'If strikeout size is not set, nothing gets rendered on Figma.',
  *run(f) {
    const s = f.os2.yStrikeoutSize;
    if (s == null || s === 0) yield sub('FAIL', 'invalid-strikeout-size', `Size of the strikeout is ${s ?? 'None'} which is not valid.`);
  },
});

def({
  id: 'typenetwork/family/valid_underline', scope: 'font',
  description: 'Font has a valid underline thickness?',
  rationale: 'If underline thickness is not set nothing gets rendered on Figma.',
  *run(f) {
    const t = f.post.underlineThickness;
    if (t == null || t === 0) yield sub('FAIL', 'invalid-underline-thickness', `Thickness of the underline is ${t ?? 'None'} which is not valid.`);
  },
});

def({
  id: 'typenetwork/font_is_centered_vertically', scope: 'font',
  description: 'Checking if font is vertically centered.',
  rationale: 'FIXME! This check still does not have rationale documentation.',
  *run(f) {
    const missing = ['OS/2', 'hhea'].filter(t => !f.has(t));
    if (missing.length) { for (const t of missing) yield sub('FAIL', 'lacks-table', `Font lacks '${t}' table.`); return; }
    if (f.os2.sCapHeight === undefined) throw new Error("AttributeError: 'table_O_S_2f_2' object has no attribute 'sCapHeight' (OS/2 version < 2)");
    const ascent = f.hhea.ascent - f.os2.sCapHeight, descent = Math.abs(f.hhea.descent);
    const m = Math.max(ascent, descent);
    if (m === 0) throw new Error('ZeroDivisionError: division by zero');
    const ratio = Math.abs(ascent - descent) / m;
    const t1 = 0.1, t2 = 0.3;
    // COMO EN FONTBAKERY: "t1 >= ratio > t2" nunca se cumple, así que el WARN es inalcanzable.
    if (t1 >= ratio && ratio > t2) {
      yield sub('WARN', 'uncentered', 'The font will display slightly vertically uncentered on web environments.');
    } else if (ratio >= t2) {
      yield sub('FAIL', 'very-uncentered', `The font will display significantly vertically uncentered on web environments. Top space above cap height is ${ascent} and under baseline is ${descent}`);
    } else yield sub('PASS', 'centered', 'The font will display vertically centered on web environments.');
  },
});

def({
  id: 'typenetwork/glyph_coverage', scope: 'font',
  description: 'Check Type Network minimum glyph coverage.',
  rationale: 'Type Network expects that fonts in its catalog support at least the minimal set of characters.',
  conditions: { font_codepoints: f => (f.bestCmap ? f.bestCmap.size > 0 : (() => { throw new Error("AttributeError: 'NoneType' object has no attribute 'keys'"); })()) },
  *run(f, cfg) {
    const have = f.bestCmap;
    const missing = Object.keys(TN_LATIN_SET).map(h => parseInt(h, 16)).filter(c => !have.has(c)).sort((a, b) => a - b)
      .filter(c => TN_LATIN_SET[c.toString(16).toUpperCase()])
      .map(c => `uni${c.toString(16).toUpperCase().padStart(4, '0')} ${String.fromCodePoint(c)} (${TN_LATIN_SET[c.toString(16).toUpperCase()]})\n`);
    if (missing.length) yield sub('WARN', 'missing-codepoints', `Missing required codepoints:\n\n${bulletList(cfg, missing)}`);
  },
});

def({
  id: 'typenetwork/marks_width', scope: 'font',
  description: 'Check if marks glyphs have the correct width.',
  rationale: 'To avoid incorrect overlappings when typing, glyphs that are spacing marks must have width, on the other hand, combining marks should be 0 width.',
  *run(f, cfg) {
    const nonSpacing = /^[\p{Mn}\p{Me}]$/u, spacing = /^[\p{Sk}\p{Lm}]$/u;
    const order = f.glyphOrder, adv = f.advances, gidOf = new Map(order.map((n, i) => [n, i]));
    const badNS = [], badS = [];
    for (const [c, name] of f.bestCmapNames) {
      const ch = String.fromCodePoint(c), w = adv[gidOf.get(name)];
      if (nonSpacing.test(ch) && w !== 0) badNS.push(name);
      if (spacing.test(ch) && w === 0) badS.push(name);
    }
    if (badNS.length) yield sub('FAIL', 'non-spacing-not-zero', `Combining accents with width advance width:\n\n${bulletList(cfg, badNS)}`);
    // COMO EN FONTBAKERY: este segundo caso reusa el código "non-spacing-not-zero".
    if (badS.length) yield sub('FAIL', 'non-spacing-not-zero', `Spacing marks without advance width:\n\n${bulletList(cfg, badS)}`);
    if (!badNS.length && !badS.length) yield sub('PASS', null, 'Marks have correct widths.');
  },
});

def({
  id: 'typenetwork/name/mandatory_entries', scope: 'font',
  description: 'Font has all mandatory \'name\' table entries?',
  rationale: 'For proper functioning, fonts must have some specific records. Other name records are optional but desireable to be present.',
  conditions: { style: f => fbStyle(f) },
  *run(f) {
    const style = fbStyle(f);
    const optional = [0, 3, 5, 7, 8, 9, 10, 11, 12, 13, 14];
    const required = [1, 2, 4, 6];
    const unnecessary = [];
    if (!RIBBI_STYLE_NAMES.includes(style)) required.push(16, 17); else unnecessary.push(16, 17);
    let passed = true;
    for (const id of required) for (const e of f.nameEntryStrings(id)) if (e.length === 0) { passed = false; yield sub('FAIL', 'missing-required-entry', `Font lacks entry with nameId=${id} (${NAME_ID[id]})`); }
    for (const id of optional) if (f.nameEntryStrings(id).length === 0) { passed = false; yield sub('INFO', 'missing-optional-entry', `Font lacks entry with nameId=${id} (${NAME_ID[id]})`); }
    for (const id of unnecessary) if (f.nameEntryStrings(id).length !== 0) { passed = false; yield sub('INFO', 'unnecessary-entry', `Font have unnecessary name entry with nameId=${id} (${NAME_ID[id]})`); }
    if (passed) yield sub('PASS', null, 'Font contains values for all mandatory name table entries.');
  },
});

def({
  id: 'typenetwork/PUA_encoded_glyphs', scope: 'font',
  description: 'Check if font has PUA encoded glyphs.',
  rationale: 'Using Private Use Area (PUA) encodings is not recommended. They are defined by users and are not standardized. That said, PUA are font specific so they will break if the user tries to copy/paste, search/replace, or change the font. Using PUA to encode small caps, for example, is not recommended as small caps can and should be accessible via Open Type substitution instead.\n\nIf you must encode your characters in the Private Use Area (PUA), do so with great caution.',
  *run(f, cfg) {
    const inPUA = c => (c >= 0xE000 && c <= 0xF8FF) || (c >= 0xF0000 && c <= 0xFFFFD) || (c >= 0x100000 && c <= 0x10FFFD);
    const pua = [];
    for (const [c, name] of f.bestCmapNames) if (inPUA(c) && c !== 0xF8FF) pua.push(name + ` U+${c.toString(16).padStart(2, '0')}`.toUpperCase());
    if (pua.length) yield sub('WARN', 'pua-encoded', `Glyphs with PUA codepoints:\n\n${bulletList(cfg, pua)}`);
    else yield sub('PASS', null, 'No PUA encoded glyphs.');
  },
});

def({
  id: 'typenetwork/varfont/axes_have_variation', scope: 'font',
  description: 'Check if font axes have variation',
  rationale: 'Axes on a variable font must have variation. In other words min and max values need to be different. It’s common to find fonts with unnecesary axes added like `ital`.',
  conditions: { is_variable_font: f => f.isVariable },
  *run(f) {
    const failed = f.fvarAxes.filter(a => a.minValue === a.maxValue);
    for (const a of failed) yield sub('FAIL', 'axis-has-no-variation', `'${a.axisTag}' axis has no variation its min and max values are (${pyFloat(a.minValue)}, ${pyFloat(a.maxValue)})`);
    if (!failed.length) yield sub('PASS', null, 'All font axes has variation.');
  },
});

def({
  id: 'typenetwork/varfont/fvar_axes_order', scope: 'font',
  description: 'Check fvar axes order',
  rationale: 'If a font doesn’t have a STAT table, instances get sorted better on Adobe Apps when fvar axes follow a specific order: \'opsz\', \'wdth\', \'wght\',\'ital\', \'slnt\'.\n\nWe should deprecate this check since STAT is a required table.',
  conditions: { is_variable_font: f => f.isVariable },
  *run(f) {
    const preferred = ['opsz', 'wdth', 'wght', 'ital', 'slnt'];
    if (f.has('STAT')) { yield sub('SKIP', null, 'The font has a STAT table. This will control instances order.'); return; }
    const registered = [], custom = [];
    f.fvarAxes.forEach((a, i) => (preferred.includes(a.axisTag) ? registered.push(a.axisTag) : custom.push([a.axisTag, i])));
    const filtered = preferred.filter(t => registered.includes(t));
    if (filtered.join() !== registered.join()) yield sub('WARN', 'axes-incorrect-order', `Font’s registered axes are not in a correct order to get goodinstances sorting on Adobe apps.\n\nCurrent order is ${pyList(registered)}, but it should be ${pyList(filtered)}`);
    else yield sub('PASS', null, 'Font’s axes follow the preferred sorting.');
    if (custom.length) yield sub('INFO', 'custom-axes', `The font has custom axes with the indicated order:\n\n${pyList(custom, ([t, i]) => `(${pyStr(t)}, ${i})`)}\n\nIts order can depend on the kind of variation and the subfamilygroups that may create.`);
  },
});

def({
  id: 'typenetwork/vertical_metrics', scope: 'font',
  description: 'Checking vertical metrics.',
  rationale: 'OS/2 and hhea vertical metric values should match. This will produce the same linespacing on Mac, GNU+Linux and Windows.\n\n- Mac OS X uses the hhea values.\n- Windows uses OS/2 or Win, depending on the OS or fsSelection bit value.\n\nWhen OS/2 and hhea vertical metrics match, the same linespacing results on macOS, GNU+Linux and Windows.',
  *run(f) {
    const missing = ['OS/2', 'hhea'].filter(t => !f.has(t));
    if (missing.length) { for (const t of missing) yield sub('FAIL', 'lacks-table', `Font lacks '${t}' table.`); return; }
    const o = f.os2, h = f.hhea;
    const useTypo = o.fsSelection & (1 << 7);
    const aTypo = h.ascent === o.sTypoAscender, dTypo = Math.abs(h.descent) === Math.abs(o.sTypoDescender);
    const aWin = h.ascent === o.usWinAscent, dWin = Math.abs(h.descent) === o.usWinDescent;
    const typoSum = o.sTypoAscender + Math.abs(o.sTypoDescender) + o.sTypoLineGap;
    const hheaSum = h.ascent + Math.abs(h.descent) + h.lineGap;
    if (useTypo) {
      if (!aTypo) yield sub('FAIL', 'ascender', `OS/2 sTypoAscender (${o.sTypoAscender}) and hhea ascent (${h.ascent}) must be equal.`);
      else if (!dTypo) yield sub('FAIL', 'descender', `OS/2 sTypoDescender (${o.sTypoDescender}) and hhea descent (${h.descent}) must be equal.`);
      else if (o.sTypoLineGap !== 0) yield sub('FAIL', 'hhea', 'typo lineGap is not equal to 0.');
      else if (h.lineGap !== 0) yield sub('FAIL', 'hhea', 'hhea lineGap is not equal to 0.');
      else yield sub('PASS', null, 'Typo and hhea metrics are equal.');
    } else {
      yield sub('WARN', 'metrics-recommendation', 'OS/2 fsSelection USE_TYPO_METRICS is not enabled.\n\nType Networks recommends to enable it and follow the vertical metrics scheme where basically hhea matches typo metrics. Read in more detail about it in our vertical metrics guide.');
      if (aTypo && dWin) yield sub('FAIL', 'useTypoMetricsDisabled', 'OS/2.fsSelection bit 7 (USE_TYPO_METRICS) is not enabled');
      else if (!aWin) yield sub('FAIL', 'ascender', `hhea ascent (${h.ascent}) and OS/2 win ascent (${o.usWinAscent}) must be equal.`);
      else if (!dWin) yield sub('FAIL', 'descender', `hhea descent (${h.descent}) and OS/2 win ascent (${o.usWinDescent}) must be equal.`);
      else if (typoSum !== hheaSum) yield sub('FAIL', 'typo-and-hhea-sum', `OS/2 typo metrics sum (${typoSum}) must be equal to win metrics sum (${hheaSum})`);
      else yield sub('PASS', null, 'hhea and Win metrics are equal and useTypoMetrics is disabled.');
    }
  },
});

def({
  id: 'typenetwork/weightclass', scope: 'font',
  description: 'Checking OS/2 usWeightClass.',
  rationale: "For Variable Fonts, it should be equal to default wght, for static ttfs, Thin-Black can be 100-900 or 250-900, for static otfs, Thin-Black must be 250-900.\n\nIf static otfs are set lower than 250, text may appear blurry in legacy Windows applications. Glyphsapp users can change the usWeightClass value of an instance by adding a 'weightClass' customParameter.",
  conditions: { tn_expected_os2_weight: f => tnExpectedOs2Weight(f) },
  *run(f) {
    const exp = tnExpectedOs2Weight(f);
    const expected = exp.weightClass, weightName = exp.name.toLowerCase(), os2 = f.os2.usWeightClass;
    const show = v => (Array.isArray(v) ? `[${v.join(', ')}]` : v);
    const fail = (a, b) => `OS/2 usWeightClass is '${a}' when it should be '${show(b)}'.`;
    let failed = false;
    if (f.isVariable) {
      const wght = f.fvarAxes.find(a => a.axisTag === 'wght');
      if (wght) {
        if (os2 !== Math.trunc(wght.defaultValue)) { failed = true; yield sub('FAIL', 'bad-value', fail(os2, pyFloat(wght.defaultValue))); }
      } else if (os2 !== 400) { failed = true; yield sub('FAIL', 'bad-value', fail(os2, 400)); }
    } else if (!expected) {
      failed = true; yield sub('INFO', 'no-value', `OS/2 usWeightClass is '${os2}' and weight name is '${weightName}'.`);
    } else if (weightName.split(' ').includes('thin') || weightName.split(' ').includes('extralight')) {
      if (!expected.includes(os2)) { failed = true; yield sub('FAIL', 'bad-value', fail(os2, expected)); }
    } else if (os2 !== expected) { failed = true; yield sub('FAIL', 'bad-value', fail(os2, expected)); }
    if (!failed) yield sub('PASS', null, 'OS/2 usWeightClass is good');
  },
});

// El perfil TN también incluye este chequeo de Fontwerk, que FontSpector tampoco implementa.
def({
  id: 'fontwerk/style_linking', scope: 'font', section: 'Fontwerk',
  description: 'Checking style linking entries',
  rationale: 'Look for possible style linking issues.',
  *run(f) {
    const errs = [];
    if (f.isBold) {
      if (!(f.os2.fsSelection & 32)) errs.push("OS/2 fsSelection flag should be (most likely) 'Bold'.");
      if (!(f.head.macStyle & 1)) errs.push("head macStyle flag should be (most likely) 'Bold'.");
      if (!['Bold', 'Bold Italic'].includes(f.getDebugName(2))) errs.push(`name ID should be (most likely) '${f.isItalic ? 'Bold Italic' : 'Bold'}'.`);
    }
    if (f.isItalic) {
      if (f.has('post') && !f.post.italicAngle) errs.push('post talbe italic angle should be (most likely) different to 0.');
      if (!(f.os2.fsSelection & 1)) errs.push("OS/2 fsSelection flag should be (most likely) 'Italic'.");
      if (!(f.head.macStyle & 2)) errs.push("head macStyle flag should be (most likely) 'Italic'.");
      if (!['Italic', 'Bold Italic'].includes(f.getDebugName(2))) errs.push(`name ID should be (most likely) '${f.isBold ? 'Bold Italic' : 'Italic'}'.`);
    }
    for (const e of errs) yield sub('FAIL', 'style-linking-issue', e);
  },
});

// ---------- runner con la semántica de FontBakery
// Mismo orden que StatusCode de FontSpector: SKIP < PASS < INFO < WARN < FAIL < FATAL < ERROR
const ORDER = ['SKIP', 'PASS', 'INFO', 'WARN', 'FAIL', 'FATAL', 'ERROR'];
const worst = (subs) => subs.reduce((w, s) => (ORDER.indexOf(s.severity) > ORDER.indexOf(w) ? s.severity : w), 'SKIP');

function runOne(check, target, cfg, filename) {
  let subresults = [];
  try {
    const unfulfilled = Object.entries(check.conditions || {}).filter(([, fn]) => !fn(target)).map(([n]) => n);
    if (unfulfilled.length) subresults = [sub('SKIP', 'unfulfilled-conditions', `Unfulfilled Conditions: ${unfulfilled.join(', ')}`)];
    else subresults = [...check.run(target, cfg)];
  } catch (e) {
    subresults = [sub('ERROR', 'failed-check', `Failed with ${e.message}`)];
  }
  if (!subresults.length) subresults = [sub('PASS', 'ok', 'All looks good!')];
  return {
    check_id: check.id, check_name: check.description, check_rationale: check.rationale,
    filename, section: check.section || TN_SECTION, subresults, worst_status: worst(subresults),
    hotfix_available: false, sourcefix_available: false, ported: true,
  };
}

/**
 * @param {Record<string, Uint8Array>} files
 * @param {{fullLists?: boolean}} cfg
 */
export function runTypeNetworkChecks(files, cfg = {}) {
  const fonts = [], results = [];
  for (const [name, bytes] of Object.entries(files)) {
    try { fonts.push(new Font(name, bytes)); }
    catch (e) {
      results.push({ check_id: 'typenetwork/(lectura)', check_name: L('Reading the file', 'Lectura del archivo'), check_rationale: '', filename: name, section: TN_SECTION, subresults: [sub('ERROR', 'unreadable', e.message)], worst_status: 'ERROR', hotfix_available: false, sourcefix_available: false, ported: true });
    }
  }
  if (!fonts.length) return results;
  for (const check of CHECKS) {
    if (check.scope === 'family') results.push(runOne(check, fonts, cfg, null));
    else for (const f of fonts) results.push(runOne(check, f, cfg, f.filename));
  }
  return results;
}

export const TN_CHECKS = CHECKS.map(({ id, description, rationale }) => ({ id, description, rationale }));

// ---------------------------------------------------------------- correcciones del motor
// opentype/family/unique_names (FontSpector 1.6): el chequeo lee su lista de nameIDs de la configuración,
// pero el perfil no registra valores por defecto, así que siempre devuelve FAIL "invalid-config".
// Esto es el mismo algoritmo (profile-opentype/src/checks/opentype/family/unique_names.rs) con la
// configuración de ejemplo que documenta el propio chequeo. Solo se usa cuando el motor da invalid-config.
const NAMEID_RUST = { 1: 'FAMILY_NAME', 2: 'SUBFAMILY_NAME', 3: 'UNIQUE_ID', 4: 'FULL_NAME', 6: 'POSTSCRIPT_NAME', 16: 'TYPOGRAPHIC_FAMILY_NAME', 17: 'TYPOGRAPHIC_SUBFAMILY_NAME', 21: 'WWS_FAMILY_NAME', 22: 'WWS_SUBFAMILY_NAME', 25: 'VARIATIONS_POSTSCRIPT_NAME_PREFIX' };
const UNIQUE_IDS = [3, 4, 6, 25];
const UNIQUE_PAIRS = [[1, 2], [16, 17], [21, 22]];

function englishOrFirst(font, id) {
  // skrifa: LocalizedStrings::english_or_first (Unicode, Mac Roman y Windows)
  const recs = font.names.filter(n => n.nameID === id && n.string != null);
  const en = recs.find(n => (n.platformID === 1 && n.langID === 0) || (n.platformID === 3 && (n.langID & 0x3FF) === 0x09));
  return (en || recs[0])?.string ?? null;
}

export function uniqueNamesCorregido(files) {
  const fonts = [];
  for (const [name, bytes] of Object.entries(files)) { try { fonts.push(new Font(name, bytes)); } catch { /* el motor ya lo reporta */ } }
  const problems = [];
  const dupes = (map, code) => {
    for (const [str, paths] of map) if (paths.length > 1) problems.push(sub('FAIL', code, `The name '${str}' is not unique within the family. Found in fonts: ${paths.map(basename).join(', ')}`));
  };
  for (const id of UNIQUE_IDS) {
    const map = new Map();
    for (const f of fonts) {
      if (id === 25 && !f.isVariable) continue;
      const s = englishOrFirst(f, id);
      if (s != null) { if (!map.has(s)) map.set(s, []); map.get(s).push(f.filename); }
      else problems.push(sub('FAIL', `missing-name-id-${NAMEID_RUST[id]}`, `Font ${f.filename} is missing a ${NAMEID_RUST[id]} entry`));
    }
    dupes(map, `duplicate-name-id-${NAMEID_RUST[id]}`);
  }
  for (const [a, b] of UNIQUE_PAIRS) {
    const map = new Map();
    for (const f of fonts) {
      const fa = englishOrFirst(f, a), fb = englishOrFirst(f, b);
      if (fa != null && fb != null) { const k = `${fa} ${fb}`; if (!map.has(k)) map.set(k, []); map.get(k).push(f.filename); }
    }
    dupes(map, `duplicate-name-id-${NAMEID_RUST[a]}-${NAMEID_RUST[b]}`);
  }
  const subresults = problems.length ? problems : [{ severity: 'PASS', code: null, message: null, metadata: null }];
  return { subresults, worst_status: worst(subresults) };
}
