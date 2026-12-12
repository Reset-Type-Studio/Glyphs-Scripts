// Guide: how to fix each check in Glyphs 3 and Glyphs 4.
//
// Each entry has:
//   titulo   title in English
//   que      what it measures, in one line
//   pasos    (v) => markdown with the steps; v is 'g3' or 'g4'
//   nota     when it can be ignored / TN context (optional)
//   codigos  { code: { titulo, pasos } } for specific messages (optional)
// Menu paths and names that change between versions live in UI[v], so they are fixed in one place.

// Names verified against the bundles of Glyphs 3.5.1 and Glyphs 4.1.1
// (GSFontInfo*DefaultParameters.plist / GSInfo*DefaultParameters.plist and custom*Parameters.plist).
const UI = {
  g3: {
    nombre: 'Glyphs 3',
    font: '**Font Info > Font**',
    masters: '**Font Info > Masters**',
    exports: '**Font Info > Exports**',
    features: '**Font Info > Features**',
    other: '**Font Info > Other**',
    props: 'the **General** section (**+** button to add properties)',
    params: 'the **Custom Parameters** section (**+** button)',
    exportar: '**File > Export…** (⌘E)',
    glyphInfo: '**Edit > Info for Selection** (or the info box at the bottom left of the Font view)',
    updateInfo: '**Glyph > Update Glyph Info**',
    addGlyphs: '**Glyph > Add Glyphs…** (⌃⌘G)',
    anchors: '**Glyph > Set Anchors** (⌘U)',
    tidyUp: '**Path > Tidy up Paths**',
    decompose: '**Glyph > Decompose Components**',
    filtros: '**Filter** menu',
    paletaInfo: 'the glyph info palette (width and sidebearings)',
    // name properties (General)
    familyName: '**Family Name** (and **Localized Family Names**)',
    styleLinking: 'the **Style Linking** section of the instance ("This instance is the Bold/Italic of …")',
    psName: '**Font Name**',
    fullName: '**Full Names**',
    smFam: '**Style Map Family Names**',
    smStyle: '**Style Map Style Names**',
    typoFam: '**Typographic Family Names**',
    version: 'in ${font} > **Version**; per instance, the **versionMajor** / **versionMinor** parameters',
    extraContornos: '',
  },
  g4: {
    nombre: 'Glyphs 4',
    font: '**Font Info > Font**',
    masters: '**Font Info > Masters**',
    exports: '**Font Info > Exports**',
    features: '**Font Info > Features**',
    other: '**Font Info > Document**',
    props: 'the **General** section (**+** button to add properties)',
    params: 'the **Custom Parameters** section (**+** button)',
    exportar: '**File > Export…** (⌘E)',
    glyphInfo: 'the left sidebar of the Font view (Glyph Details) or **Edit > Info for Selection**',
    updateInfo: '**Glyph > Update Glyph Info**',
    addGlyphs: '**Glyph > Add Glyphs…** (⌃⌘G)',
    anchors: '**Glyph > Set Anchors** (⌘U)',
    tidyUp: '**Path > Tidy up Paths**',
    decompose: '**Glyph > Decompose Components**',
    filtros: '**Filter** menu (in Glyphs 4 it adds **Simplify**)',
    paletaInfo: 'the glyph info palette (width and sidebearings)',
    familyName: '**Family Name** (a single, localizable property)',
    styleLinking: 'the **Style Linking** row inside **General** of the instance',
    psName: '**PostScript Name**',
    fullName: '**Full Name**',
    smFam: '**Style Map Family Name**',
    smStyle: '**Style Map Style Name**',
    typoFam: '**Typographic Family Name**',
    version: 'in ${font} > **Version**; per instance, the **Version** property (the versionMajor/versionMinor parameters no longer exist)',
    extraContornos: ' Glyphs 4 also marks duplicated shapes and repeated segments in purple.',
  },
};
for (const v of Object.values(UI)) v.version = v.version.replace('${font}', v.font);

// ---------------------------------------------------------------- repeated blocks
const P = (v) => UI[v];

const metricasVerticales = (v) => `The scheme Type Network asks for (and that passes all the metrics checks):

1. **Use Typo Metrics** is on by default. Check in ${P(v).font} > ${P(v).params} that there is no **Use Typo Metrics** switched off (and none in the instances either).
2. In ${P(v).masters}, in **every master**, ${P(v).params}, with **the same numbers in all masters**:
   - \`typoAscender\` = \`hheaAscender\` (e.g. the height of the tallest accented capital, Å/Ǻ)
   - \`typoDescender\` = \`hheaDescender\` (negative value, e.g. the lowest descender)
   - \`typoLineGap\` = \`hheaLineGap\` = **0**
   - \`winAscent\` = the highest point of the **whole family** (yMax) · \`winDescent\` = the lowest, **as a positive number** (|yMin|)
3. If you want more line spacing, add it to \`typoAscender\`/\`hheaAscender\` and \`typoDescender\`/\`hheaDescender\`, never to the lineGap.
4. Re-export the **whole family** (static fonts and variable font) with the same values.${v === 'g4' ? '\n\nThe official Glyphs 4 tutorial says these parameters can also be set once in Font > Custom Parameters. Per master works for sure in both versions.' : ''}`;

const nombresExport = (v) => `In ${P(v).exports}, select each instance and check:
- **Style Name**. For RIBBI: *Regular, Italic, Bold, Bold Italic*.
- ${P(v).styleLinking}: tick *Bold* and/or *Italic* only on the styles that really are, and link them to the base style (Bold → Regular, Bold Italic → Italic).
- Special names in ${P(v).props}: ${P(v).smFam} / ${P(v).smStyle} (nameID 1/2), ${P(v).typoFam} (16), ${P(v).fullName} (4), ${P(v).psName} (6).

Glyphs builds nameID 1/2/4/6/16/17 from ${P(v).familyName} (${P(v).font}) + **Style Name** + Style Linking. With those three set correctly, everything normally comes out on its own; the individual properties are for special cases.`;

const anguloRecto = (v) => `For an **upright with a designed slant**, add the **italicAngle** parameter with value \`0\` (or \`latin: 0\`) to each instance, or to the Variable Font Setting, in ${P(v).params}. It overrides the master's Italic Angle only on export: the drawing and the slanted guides stay the same, and the binary comes out as upright (post.italicAngle, caret and CFF). The Glyphs help recommends it precisely for "upright fonts with an angle other than 0°".`;

const reexportar = (v) => `Re-export with ${P(v).exportar}. If the problem persists, it comes from the exporter: update ${P(v).nombre} to the latest version and try again. If it still persists, send the file to the Glyphs forum with the check message.`;

const compilador = (v) => `This check looks at the binary structure built by the exporter; there is nothing to change in the .glyphs file.

${reexportar(v)}`;

const contornos = (v, extra = '') => `1. Open the glyphs in the list: copy the names from the message, open a new tab and paste them as text (\`/a/b/c\`), or search for them in the Font view.
2. ${extra || 'Check the flagged points and fix them by hand.'}
3. Useful tools: ${P(v).tidyUp}, **Path > Add Extremes** and, in the ${P(v).filtros}, the cleanup filters.${P(v).extraContornos}
4. Check all masters (and the intermediate/brace layers).`;

const verLista = 'The list of affected glyphs is in the message above.';

// ---------------------------------------------------------------- guide per check
const G = {};

// ======================= Type Network (FontBakery port)
G['typenetwork/composite_glyphs'] = {
  titulo: 'TTF with few composite glyphs',
  que: 'In TTF, TN recommends that accented glyphs and similar ones be components (references), not copied outlines: it weighs less.',
  pasos: (v) => `1. Select the accented glyphs that are drawn as loose outlines.
2. To rebuild them as components: **Glyph > Create Composite** (or delete the content and use ${P(v).updateInfo}; Glyphs rebuilds them with components if the "recipe" exists in Glyph Info).
3. On export, do **not** tick decompose: check that the instance has no **Decompose Components** parameter.
4. ${P(v).exportar} > **TrueType** format (or \`Save as TrueType\` in the instance).`,
  nota: 'It is a WARN: TN recommends it but does not reject the font. It only runs on TTF.',
};
G['typenetwork/family/duplicated_names'] = {
  titulo: 'Repeated full names in the family',
  que: 'Two files in the family have the same full name (nameID 4). Applications show only one of them.',
  pasos: (v) => `1. Check the message to see which names are repeated.
2. ${nombresExport(v)}
3. Typical causes: two instances with the same **Style Name**, or the same ${P(v).fullName} set by hand in two instances.`,
  nota: 'The original FontBakery check does not report duplicated PostScript names even when it finds them (a bug in the check). See also `opentype/family/unique_names`.',
};
G['typenetwork/family/equal_numbers_of_glyphs'] = {
  titulo: 'Different number of glyphs between styles',
  que: 'All uprights should have the same number of glyphs (and all italics the same as each other).',
  pasos: (v) => `1. Check the message to see which file has more glyphs and which have fewer.
2. Look for per-instance parameters that remove glyphs: in ${P(v).exports}, ${P(v).params}, check **Remove Glyphs**, **Keep Glyphs** or **Export Glyphs**.
3. Check for glyphs with **Export** switched off in only some masters, or special layers (brace/bracket) that generate extra glyphs.
4. Re-export and compare.`,
  nota: 'FontBakery decides what is "italic" by fsSelection, macStyle, the full name **or the italicAngle**: if your uprights have an angle (designed slant), it counts them as italics.',
};
G['typenetwork/family/tnum_horizontal_metrics'] = {
  titulo: 'Tabular figures with different widths',
  que: 'All tabular glyphs (.tf, .tnum, .tosf…) must have the same width across the whole family, so columns do not shift when the weight changes.',
  pasos: (v) => `1. Pick a single width (the message gives the most common one).
2. Select all \`.tf\` / \`.tnum\` / \`.tosf\` glyphs (search for "tf" in the Font view).
3. In ${P(v).paletaInfo}, with all of them selected, type the width in the **width** field (it applies to all).
4. Do it in **all masters** with the **same number**. For optical centering, use sidebearings with metrics such as \`=|\` or the center tool.
5. If you have tabular signs (e.g. \`period.tf\`, \`comma.tf\`) at half width on purpose, the check reports it as INFO, not as an error.`,
};
G['typenetwork/family/valid_strikeout'] = {
  titulo: 'Strikeout without thickness',
  que: 'OS/2.yStrikeoutSize is 0: in Figma the strikethrough is not visible.',
  pasos: (v) => `1. ${P(v).masters} > each master > ${P(v).params}: add **strikeoutSize** (thickness, e.g. the same as the dash or hyphen) and **strikeoutPosition** (height, e.g. half the x-height plus a little).
2. Use similar values in all masters.
3. Re-export.`,
};
G['typenetwork/family/valid_underline'] = {
  titulo: 'Underline without thickness',
  que: 'post.underlineThickness is 0: in Figma the underline is not visible.',
  pasos: (v) => `1. ${P(v).masters} > **each master** > ${P(v).params}: add **underlineThickness** (e.g. 50–80 units) and **underlinePosition** (negative, e.g. −100).
2. Use **the same thickness in all masters**: \`opentype/family/underline_thickness\` requires the same value across the whole family.
3. Re-export.`,
};
G['typenetwork/font_is_centered_vertically'] = {
  titulo: 'The font is not vertically centered on the web',
  que: 'Compares the space above the cap height (hhea ascender − cap height) with the space below the baseline (hhea descender). If they differ a lot, text looks shifted in web buttons and boxes.',
  pasos: (v) => `1. Check the two values in the message (above the cap height and below the baseline).
2. Adjust \`hheaAscender\` and \`hheaDescender\` (and the matching \`typo…\` ones) in ${P(v).masters} > ${P(v).params} so those two spaces are similar (difference under 30 %).
3. Verify the master's **Cap Height**: this check uses that value (OS/2.sCapHeight).

${metricasVerticales(v)}`,
  nota: 'In the original FontBakery check the WARN level is never reached: the result is PASS or FAIL.',
};
G['typenetwork/glyph_coverage'] = {
  titulo: 'TN minimum character coverage is missing',
  que: 'TN asks for a minimal Latin set (361 characters). The message lists the missing ones.',
  pasos: (v) => `1. Copy the names from the list (e.g. \`uni2248\`).
2. ${P(v).addGlyphs}: paste the names (one per line; Glyphs accepts \`uni2248\` or the nice name, e.g. \`approxequal\`) and click **Generate**.
3. Draw them or, if they are composites, Glyphs builds them on its own.
4. Re-export.`,
  nota: 'It is a WARN. Typical omissions: ≈ (approxequal), ∂, ∆, ∏, ∑, Ω, π, ◊, ﬁ ﬂ.',
};
G['typenetwork/marks_width'] = {
  titulo: 'Combining accents with width (or spacing marks without width)',
  que: 'Combining accents (U+0300…) must have width 0; spacing modifiers (ˆ ˜ ¨ as standalone characters, category Sk/Lm) must have width.',
  pasos: (v) => `**Combining marks with width** (\`gravecomb\`, \`acutecomb\`…):
1. Glyphs sets the width of *Nonspacing* marks to 0 on export, **if they are categorized correctly**. Check in ${P(v).glyphInfo} that they are **Category: Mark**, **Subcategory: Nonspacing**; if not, ${P(v).updateInfo}.
2. If they still come out with width, look for a parameter that disables the automatic behaviors (e.g. **DisableAllAutomaticBehaviour**) and remove it, or set the width to 0 by hand in all masters.

**Spacing marks without width** (\`circumflex\`, \`tilde\`, \`dieresis\`, \`acute\`… the ASCII/Latin-1 ones):
1. Those are not combining marks: they must have normal width and sidebearings.
2. Check that they are not marked as Mark/Nonspacing (they should be **Symbol / Modifier**) and give them width.`,
};
G['typenetwork/name/mandatory_entries'] = {
  titulo: 'Mandatory or optional entries are missing from the name table',
  que: 'Requires nameID 1, 2, 4 and 6 (plus 16/17 if the style is not RIBBI) and suggests copyright, version, manufacturer, designer, description, URLs and license.',
  pasos: (v) => `Each nameID comes from a property in ${P(v).font} > ${P(v).props} (they can also be set per instance):
- **0** → **Copyrights** · **7** → **Trademarks**
- **8** → **Manufacturers** · **11** → **Manufacturer URL**
- **9** → **Designers** · **12** → **Designer URL**
- **10** → **Descriptions**
- **13** → **Licenses** · **14** → **License URL**
- **3** → **Unique Font Identifier** (if missing, Glyphs builds it on its own) · **5** → **Version String**, or the version ${P(v).version}.

The "unnecessary entry" INFO messages (16/17 in a RIBBI style) appear when the file is Regular/Italic/Bold/Bold Italic and still has typographic names. Glyphs adds them when the family has more styles than RIBBI; it is not serious.`,
  nota: 'FontBakery only runs this check if it can infer the style **from the file name** (what comes after the first hyphen must be Regular, Bold, SemiBold Italic…). With names like `ABC-Family-Regular.otf` it is skipped.',
};
G['typenetwork/PUA_encoded_glyphs'] = {
  titulo: 'Glyphs with Private Use Area (PUA) Unicode',
  que: 'Glyphs encoded in U+E000–F8FF: they break when copying/pasting or switching fonts.',
  pasos: (v) => `1. In the Font view, filter by Unicode or search for the names in the message.
2. If the glyph is an alternate (small cap, ss01, ligature…), **remove its Unicode**: ${P(v).glyphInfo} > clear the Unicode field. It will be reached through OpenType.
3. If it has a standard Unicode, use that instead of the PUA one.
4. Check that the corresponding feature (smcp, ss01, liga…) includes it: ${P(v).features} > **Update**.`,
  nota: 'U+F8FF (Apple logo) is ignored on purpose.',
};
G['typenetwork/varfont/axes_have_variation'] = {
  titulo: 'Variable font axis without a range',
  que: 'An axis of the variable font has minimum = maximum. It often happens with an extra `ital` axis.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: check the axes.
2. If the axis does not vary in this file (e.g. \`ital\` in an upright-only VF), remove it from the Variable Font Setting or make a separate VF.
3. If it should vary, check that the masters have different coordinates on that axis (${P(v).masters} > each axis's coordinates) and the **Axis Location** parameters.`,
};
G['typenetwork/varfont/fvar_axes_order'] = {
  titulo: 'Axis order in fvar (without STAT)',
  que: 'Without a STAT table, Adobe orders instances better if the axes go opsz, wdth, wght, ital, slnt.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: reorder by dragging (opsz, wdth, wght, ital, slnt).
2. Even better: make sure the VF has STAT (Glyphs always generates it in recent variable fonts; if not, update Glyphs).`,
};
G['typenetwork/vertical_metrics'] = {
  titulo: 'Vertical metrics that do not match',
  que: 'TN asks for Use Typo Metrics on, typo = hhea and lineGap 0. That way the line spacing is the same on Mac, Windows and the web.',
  pasos: metricasVerticales,
  codigos: {
    'metrics-recommendation': { titulo: 'Use Typo Metrics switched off', pasos: (v) => `${P(v).font} > ${P(v).params} > **Use Typo Metrics** ✓.` },
    'typo-and-hhea-sum': { titulo: 'The typo sum ≠ the hhea sum', pasos: (v) => `With Use Typo Metrics switched off, typoAsc + |typoDesc| + typoLineGap must equal hheaAsc + |hheaDesc| + hheaLineGap. Easier: switch on Use Typo Metrics and set typo = hhea, lineGap 0.` },
  },
};
G['typenetwork/weightclass'] = {
  titulo: 'usWeightClass does not match the weight name',
  que: 'Thin 100 (or 250), ExtraLight 200 (or 275), Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900. In variable fonts: the same as the default value of the wght axis.',
  pasos: (v) => `1. ${P(v).exports} > select the instance > **Weight Class** (in ${P(v).props}): pick the weight that matches the name; the field also accepts the number (e.g. 250).
2. In the variable font, \`usWeightClass\` is the origin's (**Variable Font Origin**, in ${P(v).font} > ${P(v).params}): it must match the default value of the wght axis. Check the **Weight Class** of the instance at the origin.`,
  nota: 'TN accepts Thin 250 and ExtraLight 275 in static fonts, to keep text from looking blurry in old Windows apps. If the style name has no known weight (e.g. "ExLight"), the check gives an INFO "no-value": use standard names (ExtraLight) or ignore it. The original FontBakery text mentions a `weightClass` parameter: it is from Glyphs 2 and no longer exists in Glyphs 3 or 4.',
};
G['fontwerk/style_linking'] = {
  titulo: 'Inconsistent style linking (Bold/Italic)',
  que: 'If the font looks bold or italic (by fsSelection, macStyle, name or italicAngle), all four indicators must say the same thing.',
  pasos: (v) => `${nombresExport(v)}

Also, the **italicAngle** comes from each master (${P(v).masters} > Metrics > **Italic Angle**). If an upright has an angle, FontBakery and FontSpector consider it italic.

${anguloRecto(v)}`,
  nota: '**Designed slant case:** if the uprights have an Italic Angle ≠ 0 because the design is slanted but the style is sold as upright, this check and several others (`opentype/italic_angle`, `name/italic_names`, `opentype/fsselection`, `opentype/mac_style`) fail. With the `italicAngle = 0` parameter in the instances they are all solved without touching the drawing. The other option is to leave it and explain to TN that it is a designed slant.',
};

// ======================= Outlines
G['outline_alignment_miss'] = {
  titulo: 'Points almost aligned to a metric',
  que: 'Points that ended up 1–2 units from the baseline, x-height, cap height, ascender or descender. They are usually mistakes.',
  pasos: (v) => contornos(v, 'Move each point exactly onto the line (select the point and type the Y in the Info palette). Turn on **View > Show Metrics** and **Snap to metrics**.'),
  nota: 'It is a WARN and heuristic: legitimate overshoots should not show up, but intentional points on serifs or terminals will. Check case by case.',
};
G['outline_colinear_vectors'] = {
  titulo: 'Consecutive straight segments in the same direction',
  que: 'A point in the middle of a straight line, which is superfluous.',
  pasos: (v) => contornos(v, `Delete the intermediate point (select it and press **Delete**; Glyphs keeps the shape). ${P(v).tidyUp} removes them in batch.`),
  nota: 'It does not run on variable fonts (there they are sometimes needed for compatibility between masters).',
};
G['outline_jaggy_segments'] = {
  titulo: 'Very sharp angles in the outline',
  que: 'Segments that form a very tight spike: usually a misplaced point or an inverted handle.',
  pasos: (v) => contornos(v, 'Look at the flagged point zoomed in; fix the handle or the point.'),
  nota: 'False positives on very pronounced ink traps.',
};
G['outline_semi_vertical'] = {
  titulo: 'Almost vertical or horizontal lines',
  que: 'Lines 1–2° off vertical/horizontal: almost always a point that has shifted.',
  pasos: (v) => contornos(v, 'Align the point with its neighbor (same X for verticals, same Y for horizontals). **Path > Align Selection** with both points selected.'),
  nota: 'It does not run on italics.',
};
G['outline_short_segments'] = {
  titulo: 'Very short segments',
  que: 'Stretches shorter than 0.6 % of the outline length: duplicated or nearly duplicated points.',
  pasos: (v) => contornos(v, `Merge or delete the nearly overlapping points. ${P(v).tidyUp} helps.`),
  nota: 'It does not run on variable fonts, and it passes if there are more than 100 cases (it assumes false positives).',
};

// ======================= OpenType
G['opentype/GDEF_mark_chars'] = {
  titulo: 'Combining accents outside the Mark class (GDEF)',
  que: 'Combining characters (Mn) that are not in the mark class in GDEF.',
  pasos: (v) => `1. Select the glyphs in the list and ${P(v).updateInfo}.
2. Verify in ${P(v).glyphInfo}: **Category: Mark**, **Subcategory: Nonspacing**.
3. Glyphs builds GDEF from those categories: re-export.`,
};
G['opentype/GDEF_non_mark_chars'] = {
  titulo: 'Non-mark glyphs in the Mark class',
  que: 'Non-combining characters (e.g. standalone ´ ¨ ˆ) are in the GDEF Mark class: they overlap when typed.',
  pasos: (v) => `1. Glyphs in the list → ${P(v).glyphInfo}: change to **Category: Symbol**, **Subcategory: Modifier** (or whatever fits), or ${P(v).updateInfo}.
2. If you have a hand-written GDEF in ${P(v).features} (prefix or class), remove it from there.`,
  nota: 'TN raises it to FAIL: it causes overlaps.',
};
G['opentype/GDEF_spacing_marks'] = {
  titulo: 'Marks with width in the Mark class',
  que: 'Glyphs in the GDEF Mark class with a width other than 0.',
  pasos: (v) => `For each glyph in the list: if it is combining, set the width to **0** in all masters; if it is not, take it out of Mark (${P(v).glyphInfo} → non-Mark Category).`,
};
G['opentype/STAT/ital_axis'] = {
  titulo: 'Missing "ital" axis in STAT',
  que: 'In families with uprights and italics, the STAT of each file should have an ital axis (0 upright, 1 italic) at the end.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: add an **Italic** axis (tag \`ital\`) even if it does not vary, and tick **Hidden** if you do not want it to show as a slider.
2. In each master, give it coordinate 0 (uprights) or 1 (italics).
3. Make sure it is the **last** axis.
4. In static fonts, Glyphs writes STAT if the font has axes defined; re-export.`,
  nota: 'In upright-only families it can be ignored. TN accepts fonts with an ital axis.',
};
G['opentype/caret_slope'] = {
  titulo: 'Caret slope does not match the angle',
  que: 'hhea.caretSlopeRise/Run must correspond to the italicAngle.',
  pasos: (v) => `Glyphs calculates the caret from the **Italic Angle** of each master (${P(v).masters}) or from the export's **italicAngle** parameter if there is one. Set the correct angle (0 in uprights) and re-export.

${anguloRecto(v)}`,
};
G['opentype/code_pages'] = {
  titulo: 'Empty code page ranges',
  que: 'OS/2.ulCodePageRange does not declare any code page; some Windows apps hide the font.',
  pasos: (v) => `Glyphs calculates them from the characters. If they are empty, go to ${P(v).font} > ${P(v).params} > **codePageRanges** and choose at least *1252 Latin 1*. Check that there is no empty **codePageRanges** set by hand.`,
};
G['opentype/family/bold_italic_unique_for_nameid1'] = {
  titulo: 'Bold/Italic combination repeated within the same family name',
  que: 'Within a single nameID 1 there can be only one Regular, one Bold, one Italic and one Bold Italic.',
  pasos: nombresExport,
};
G['opentype/family/consistent_family_name'] = {
  titulo: 'Family name differs between files',
  que: 'The typographic family name (nameID 16, or 1) must be the same in all files.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).familyName}: the same for the whole file.
2. In ${P(v).exports}, check that no instance has a different ${v === 'g4' ? '**Family Name**' : '**Localized Family Names**'} or ${P(v).typoFam} in ${P(v).props}.
3. If the family comes from several .glyphs files (e.g. uprights and italics), the Family Name must be identical in all of them.`,
};
G['opentype/family/equal_font_versions'] = {
  titulo: 'Different versions between files',
  que: 'head.fontRevision differs between files of the family.',
  pasos: (v) => `The version is set ${P(v).version}. It must be the same in all .glyphs files and instances of the family. If you set **Version String** by hand, it must say the same thing. Re-export everything together.`,
};
G['opentype/family/max_4_fonts_per_family_name'] = {
  titulo: 'More than 4 files with the same nameID 1',
  que: 'Each nameID 1 groups at most one RIBBI set (4 styles).',
  pasos: (v) => `Glyphs builds nameID 1 = family + style (except for RIBBI). If more than 4 come out with the same nameID 1, check that Style Linking is not marking styles as Regular/Bold/Italic when they are not, and that there are no repeated ${P(v).smFam}.

${nombresExport(v)}`,
};
G['opentype/family/underline_thickness'] = {
  titulo: 'Underline thickness differs across the family',
  que: 'post.underlineThickness must be the same in all files.',
  pasos: (v) => `**underlineThickness** is a master parameter (or an instance parameter): ${P(v).masters} > ${P(v).params}. Set **the same number in all masters** (and in all .glyphs files of the family). If an instance overrides it, check that too.`,
};
G['opentype/family/unique_names'] = {
  titulo: 'Names that should be unique in the family',
  que: 'nameID 3, 4, 6 and 25 (PostScript prefix of the variable font) and the pairs 1+2, 16+17, 21+22 cannot be repeated between files.',
  pasos: nombresExport,
  codigos: {
    'missing-name-id-VARIATIONS_POSTSCRIPT_NAME_PREFIX': { titulo: 'nameID 25 is missing in a variable font', pasos: (v) => `Glyphs writes it if the variable font has a PostScript name. Check the **Variable PostScript Name Prefix** property in ${P(v).font} > ${P(v).props} (it can also be set in the Variable Font Setting).` },
  },
};
G['opentype/family_naming_recommendations'] = {
  titulo: 'Recommendations for name length and characters',
  que: 'Maximum lengths and allowed characters in nameID 1, 2, 4, 6, 16, 17 (e.g. PostScript ≤ 63 characters, no spaces).',
  pasos: (v) => `Shorten the **Family Name** or the **Style Name**s, or set specific short names in ${P(v).props} of the instance (${P(v).psName}, ${P(v).smFam}). For PostScript: ASCII only, no spaces, in the format \`Family-Style\`.`,
};
G['opentype/font_version'] = {
  titulo: 'head and name versions do not match',
  que: 'head.fontRevision must match the nameID 5 version.',
  pasos: (v) => `Set the version ${P(v).version}, and delete any **Version String** that says a different number. Re-export.`,
};
G['opentype/fsselection'] = {
  titulo: 'fsSelection does not match the style',
  que: 'The Regular/Bold/Italic bits of OS/2.fsSelection must correspond to the style.',
  pasos: nombresExport,
  codigos: {
    'bad-ITALIC': { titulo: 'the Italic bit', pasos: (v) => `Only instances marked as Italic in Style Linking carry the bit. If it is an upright with a designed slant, FontSpector expects the bit because it sees italicAngle ≠ 0.\n\n${anguloRecto(v)}` },
    'bad-BOLD': { titulo: 'the Bold bit', pasos: (v) => `Only the style linked as Bold in Style Linking carries the bit. Untick it in SemiBold, ExtraBold, Black…` },
    'bad-REGULAR': { titulo: 'the Regular bit', pasos: (v) => `The Regular bit is set only if the style is neither Bold nor Italic. Check Style Linking.` },
  },
};
G['opentype/fsselection_wws'] = {
  titulo: 'fsSelection WWS bit',
  que: 'Bit 8 (WWS) should be on if the names are already pure weight/width/slope, and off if there are nameID 21/22.',
  pasos: (v) => `1. If the family uses only weight/width/italic in the names (e.g. "Bold Italic", "Condensed Light"), add the **Has WWS Names** parameter, switched on, in ${P(v).font} > ${P(v).params}.
2. If there are styles that are not WWS (e.g. "Display", "Text"), do not switch it on; in that case use the **WWS Family Name** / **WWS Subfamily Name** properties of the instance.`,
  nota: 'WARN. Many foundries leave it as it is.',
};
G['opentype/fvar/axis_ranges_correct'] = {
  titulo: 'Axis ranges outside what the specification defines',
  que: 'wght 1–1000, wdth > 0, ital 0–1, slnt −90 to 90, opsz > 0; and the instances within those ranges.',
  pasos: (v) => `Check the coordinates of the masters and instances (${P(v).masters} / ${P(v).exports}) and the **Axis Location**s. The coordinates the user sees must be within valid ranges.`,
};
G['opentype/fvar/registered_axis_tags'] = {
  titulo: 'Registered axis tag misspelled',
  que: 'Registered axes in lowercase (wght, wdth, slnt, ital, opsz); the designer\'s own in UPPERCASE.',
  pasos: (v) => `${P(v).font} > **Axes**: fix the tag. Custom axes: 4 uppercase letters (e.g. \`CLAS\`).`,
  nota: 'An INFO "unregistered-axis-tag" only reports that there is a custom axis.',
};
G['opentype/fvar/regular_coords_correct'] = {
  titulo: 'There is no Regular instance (or it is at another coordinate)',
  que: 'A "Regular" instance is expected at wght 400 (and wdth 100, slnt 0, ital 0).',
  pasos: (v) => `${P(v).exports}: make sure you have a **Regular** instance with wght = 400 (use **Axis Location** if your internal coordinates are different) and that it is active for the variable font.`,
  nota: 'TN lowers it to WARN: recommended, not mandatory.',
};
G['opentype/fvar/valid_range'] = {
  titulo: 'Axis with invalid range',
  que: 'Maximum ≤ minimum, or default value outside the range.',
  pasos: (v) => `Check the extreme masters and the **Variable Font Origin** in ${P(v).font} > ${P(v).params}: the origin must be within the range of each axis. If an axis does not vary, remove it (see \`typenetwork/varfont/axes_have_variation\`).`,
};
G['opentype/glyf_non_transformed_duplicate_components'] = {
  titulo: 'Duplicate components in the same place',
  que: 'A glyph has the same component twice in the same position.',
  pasos: (v) => `Open the glyph from the list and delete the repeated component (select one of the two overlapping ones with **Tab** and press **Delete**).`,
};
G['opentype/glyf_unused_data'] = { titulo: 'Leftover data at the end of the glyf table', que: 'Bytes that no glyph uses.', pasos: compilador };
G['opentype/hmtx_cff_num_glyphs'] = { titulo: 'Different number of glyphs between hmtx and CFF', que: 'Structural error in the binary.', pasos: compilador };
G['opentype/italic_angle'] = {
  titulo: 'Wrong italic angle',
  que: 'post.italicAngle must be 0 in uprights, negative (slanting to the right) in italics, and reasonable (< 30°).',
  pasos: (v) => `${P(v).masters} > each master > Metrics > **Italic Angle**. In Glyphs the angle is entered as positive to slant to the right; on export it ends up negative in the table, which is correct. An **italicAngle** parameter in the instance overrides it.`,
  codigos: {
    'non-zero-upright': { titulo: 'upright with an angle', pasos: (v) => `A font presented as upright (no "Italic" in the name and no Italic bit) has an angle ≠ 0.\n\n${anguloRecto(v)}\n\nIf it is actually an italic or an oblique, name it and link it as such (Style Linking > Italic).` },
  },
};
G['opentype/layout_valid_feature_tags'] = {
  titulo: 'Invalid feature tag',
  que: 'Features with names that do not exist in the OpenType registry.',
  pasos: (v) => `${P(v).features}: rename the feature (4 registered letters, or \`ss01\`–\`ss20\`, \`cv01\`–\`cv99\`).`,
};
G['opentype/layout_valid_language_tags'] = {
  titulo: 'Invalid language tag',
  que: 'A `language XXX;` with a tag that does not exist.',
  pasos: (v) => `${P(v).features} (Prefix, **languagesystems** and \`locl\` features): fix the tag (e.g. \`TRK\`, \`ROM\`, \`MOL\`, \`CAT\`, \`NLD\`). If you use automatic \`locl\` generation, check the glyph suffixes (\`.loclTRK\`).`,
};
G['opentype/layout_valid_script_tags'] = {
  titulo: 'Invalid script tag',
  que: 'A `script xxxx;` with a tag that does not exist.',
  pasos: (v) => `${P(v).features}: fix \`languagesystem\` and the \`script\` statements (e.g. \`latn\`, \`cyrl\`, \`grek\`, \`DFLT\`).`,
};
G['opentype/loca/maxp_num_glyphs'] = { titulo: 'loca and maxp do not match', que: 'Structural error in the TTF binary.', pasos: compilador };
G['opentype/mac_style'] = {
  titulo: 'head.macStyle does not match the style',
  que: 'The Bold/Italic bits of head.macStyle must correspond to the style.',
  pasos: (v) => `It comes from the same place as fsSelection: the **Style Linking** of each instance.

${nombresExport(v)}`,
  codigos: { 'bad-ITALIC': { titulo: 'Italic bit', pasos: (v) => `If it is an upright with a designed slant:\n\n${anguloRecto(v)}` } },
};
G['opentype/maxadvancewidth'] = { titulo: 'advanceWidthMax does not match', que: 'hhea.advanceWidthMax is not the real maximum width.', pasos: compilador };
G['opentype/maxp_version'] = { titulo: 'Wrong maxp version', que: '0.5 for CFF, 1.0 for TrueType.', pasos: compilador };
G['opentype/monospace'] = {
  titulo: 'Inconsistent monospace metadata',
  que: 'If the font is monospaced, post.isFixedPitch, Panose and hhea.numberOfHMetrics must say so; if it is not, they must not.',
  pasos: (v) => `1. If it **is** mono: ${P(v).font} > ${P(v).params} > **isFixedPitch** ✓. **Careful:** according to the Glyphs help, this parameter *sets the width of all glyphs to that of the space*; afterwards check the marks and the zero-width glyphs.
2. If it is **not** mono, remove **isFixedPitch**.
3. \`bad-numberOfHMetrics\`: in a mono, glyphs with widths different from the mono width (other than zero-width ones) prevent hmtx from being optimized. It is a WARN.`,
};
G['opentype/name/empty_records'] = {
  titulo: 'Empty entries in the name table',
  que: 'A nameID with empty text.',
  pasos: (v) => `Look in ${P(v).font} and in each instance (${P(v).props}) for an empty Property (e.g. a blank *Description* or *License*) and delete it or fill it in.`,
};
G['opentype/name/match_familyname_fullfont'] = {
  titulo: 'The full name does not start with the family name',
  que: 'nameID 4 should start with nameID 1 (a Microsoft Office thing).',
  pasos: (v) => `If you use custom ${P(v).smFam} or ${P(v).fullName} in ${P(v).props} of the instance, make the full name start with the family name. If you do not use them, it normally comes out right on its own.`,
  nota: 'TN lowers it to WARN: with abbreviated names it is sometimes not possible.',
};
G['opentype/name/postscript_name_consistency'] = {
  titulo: 'PostScript name differs between platforms',
  que: 'nameID 6 must be identical in all entries (Mac/Windows).',
  pasos: (v) => `Use a single ${P(v).psName} per instance (${P(v).props}) and do not add records by hand with the **Name Table Entry** parameter for nameID 6.`,
};
G['opentype/name/postscript_vs_cff'] = {
  titulo: 'PostScript name ≠ name in CFF',
  que: 'In OTF CFF, the FontName of the CFF table must match nameID 6.',
  pasos: (v) => `It happens if nameID 6 is overridden with **Name Table Entry**. Use the ${P(v).psName} property of the instance (Glyphs writes it in both places) and re-export.`,
};
G['opentype/points_out_of_bounds'] = { titulo: 'Points outside the bounding box', que: 'Coordinates outside the declared limits.', pasos: (v) => `It is usually a rounding problem on export. ${reexportar(v)}` };
G['opentype/post_table_version'] = {
  titulo: 'post table version',
  que: 'OTF CFF: post v3 (no names). TTF: v2 (with names) or v3.',
  pasos: (v) => `By default Glyphs exports post v2 in TTF and v3 in CFF, which is correct. If there is a **Post Table Type** parameter in ${P(v).font} or in an instance, check it or remove it and re-export.`,
};
G['opentype/postscript_name'] = {
  titulo: 'PostScript name with disallowed characters',
  que: 'Printable ASCII only, no spaces or `[](){}<>/%`, 63 characters maximum.',
  pasos: (v) => `${P(v).exports} > each instance > ${P(v).props} > ${P(v).psName}: write it as \`Family-Style\`, with no spaces or accents. If you do not set it, Glyphs builds it from Family Name + Style Name: check that those do not have odd characters.`,
};
G['opentype/slant_direction'] = {
  titulo: 'slnt axis direction',
  que: 'On the slnt axis, slanting to the right is negative.',
  pasos: (v) => `Check the coordinates of the **slnt** axis in ${P(v).masters} and the **Axis Location**s: the master slanted to the right goes in negative (e.g. −12).`,
};
G['opentype/unitsperem'] = { titulo: 'Unusual UPM', que: 'unitsPerEm outside 16–16384 or not recommended.', pasos: (v) => `${P(v).font} > **Units per Em**. Use 1000 (CFF) or 1000/2048. Changing it with **Scale** scales the whole drawing.` };
G['opentype/varfont/STAT_axis_record_for_each_axis'] = { titulo: 'STAT without a record for some axis', que: 'Each fvar axis needs its Axis Record in STAT.', pasos: (v) => `Glyphs generates STAT from ${P(v).font} > **Axes**. Check that all axes are defined there and re-export.` };
G['opentype/varfont/distinct_instance_records'] = { titulo: 'Repeated instances in the variable font', que: 'Two instances with the same coordinates or the same name.', pasos: (v) => `${P(v).exports}: look for two instances with the same coordinates or the same Style Name and delete or fix one. Deactivate in the variable font the instances that do not belong.` };
G['opentype/varfont/family_axis_ranges'] = { titulo: 'Different axis ranges between variable fonts of the family', que: 'Upright and italic variable fonts must cover the same ranges.', pasos: (v) => `Make the extreme masters (or the **Axis Location**s) of the family\'s .glyphs files match.` };
G['opentype/varfont/foundry_defined_tag_name'] = { titulo: 'Invalid custom axis tag', que: 'Custom axes: 4 characters, uppercase letters and digits, starting with a letter.', pasos: (v) => `${P(v).font} > **Axes**: fix the tag.` };
G['opentype/varfont/same_size_instance_records'] = { titulo: 'Instances of different sizes', que: 'All fvar instances must have a PostScript name, or none.', pasos: (v) => `If you set ${v === 'g4' ? '**Variable PostScript Name**' : '**Variable Font Name**'} in an instance, set it in all of those that go into the variable font, or in none.` };
G['opentype/varfont/valid_default_instance_nameids'] = {
  titulo: 'Default instance names',
  que: 'The instance at the VF origin must be named the same as the file\'s style (nameID 2/17) and have a consistent PostScript name.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).params} > **Variable Font Origin**: choose the master that is the origin.
2. In ${P(v).exports}, there must be an instance at those same coordinates (e.g. if the origin is Thin, a Thin instance).
3. In the Variable Font Setting, the style (Style Name) must be that of that instance.`,
};
G['opentype/varfont/valid_nameids'] = { titulo: 'Instance nameIDs out of range', que: 'fvar instances must use nameIDs between 256 and 32767 (or 2/17).', pasos: compilador };
G['opentype/weight_class_fvar'] = {
  titulo: 'usWeightClass ≠ default value of wght',
  que: 'In a variable font, OS/2.usWeightClass must be the wght of the origin.',
  pasos: (v) => `See \`typenetwork/weightclass\`: the origin (Variable Font Origin) defines the usWeightClass. If your origin is Thin (wght 100), weightClass = 100.`,
};
G['opentype/xavgcharwidth'] = {
  titulo: 'xAvgCharWidth does not match the average',
  que: 'OS/2.xAvgCharWidth is not the average of the widths.',
  pasos: (v) => `The exporter calculates it. If you set **xAvgCharWidth** by hand in ${P(v).params}, remove it. INFO "close": minimal difference, ignore it.`,
  nota: 'It is usually a compiler matter, not a design one.',
};

// ======================= Universal
G['STAT_in_statics'] = { titulo: 'STAT of static fonts with extra values', que: 'In a static font, each STAT axis must have a single value.', pasos: (v) => `Check the **Axis Location**s of the static instances and that they have no extra STAT parameters. ${reexportar(v)}` };
G['adobefonts/STAT_strings'] = { titulo: 'STAT texts', que: 'STAT names must not include "Italic" except on the ital axis.', pasos: (v) => `In ${P(v).exports}, check that the names used per axis (e.g. *Style Names* per axis / **Axis Values**) do not repeat "Italic" on the weight axis.` };
G['arabic_high_hamza'] = { titulo: 'High hamza classified as a mark', que: 'U+0674 must not be Mark in GDEF.', pasos: (v) => `${P(v).glyphInfo}: Category **Letter** for \`highhamza-ar\`.` };
G['arabic_spacing_symbols'] = { titulo: 'Arabic spacing symbols as marks', que: 'U+FBB2–FBC1 must not be Mark.', pasos: (v) => `${P(v).glyphInfo}: Category **Symbol** for those glyphs.` };
G['base_has_width'] = {
  titulo: 'Base characters without width (or zero-width spaces with width)',
  que: 'Letters and signs must have width > 0; ZWJ, ZWNJ, ZWSP must have 0.',
  pasos: (v) => `Glyphs in the list: give them width in all masters, or if they are zero-width (ZWJ U+200D, ZWNJ U+200C, ZWSP U+200B) set 0.`,
};
G['case_mapping'] = {
  titulo: 'Missing uppercase/lowercase counterpart',
  que: 'You have a letter but not its case pair (e.g. ŀ without Ŀ).',
  pasos: (v) => `${P(v).addGlyphs} with the missing pairs (the message lists them). If they already exist, check that they have the correct Unicode.`,
};
G['colr_glyph_entry_with_no_layers'] = { titulo: 'COLR glyph without layers', que: 'Color fonts only.', pasos: (v) => 'Check the color layers of that glyph (Color layers) or remove the glyph from COLR.' };
G['contour_count'] = {
  titulo: 'Unusual number of outlines',
  que: 'Compares with what is expected for each glyph (e.g. "o" = 2). Detects stray outlines or overlaps.',
  pasos: (v) => contornos(v, 'Open each glyph: look for duplicate outlines, stray leftovers or parts that should be joined (or separate). If the design is like that on purpose (e.g. a double-storey "g", open eyes), ignore it.'),
  nota: 'Indicative WARN. In OTF, overlaps are removed on export, which changes the count.',
};
G['control_chars'] = { titulo: 'Control characters with a glyph', que: 'U+0001–U+001F should not have a glyph (except .null/CR).', pasos: (v) => 'Delete those glyphs or remove their Unicode.' };
G['dsig'] = {
  titulo: 'DSIG table',
  que: 'DSIG is no longer needed and can cause trouble.',
  pasos: (v) => `${P(v).font} > ${P(v).params}: add **Export DSIG Table** and leave it **off** (it can also be set per instance).${v === 'g4' ? ' In Glyphs 4 the DSIG is exported **by default in TrueType**, so this parameter is needed for TTF.' : ''}`,
};
G['empty_letters'] = { titulo: 'Letters with no drawing', que: 'A letter character mapped to an empty glyph.', pasos: (v) => `Draw the glyphs in the list, or remove their Unicode / turn off **Export**.` };
G['family/uniqueness_first_31_characters'] = {
  titulo: 'The first 31 characters of the name are not unique',
  que: 'Windows truncates family+style (nameID 1+2) to 31 characters; if two match, they get confused.',
  pasos: (v) => `Shorten the **Family Name**, or set shorter ${P(v).smFam} in ${P(v).props} of the affected instances.`,
};
G['family/vertical_metrics'] = {
  titulo: 'Vertical metrics differ between styles',
  que: 'typo, hhea and win must be the same in every file of the family.',
  pasos: (v) => `Set the parameters with **the same value in all masters**. If a parameter is in only one master, the others use a different calculation.

${metricasVerticales(v)}`,
};
G['family/win_ascent_and_descent'] = {
  titulo: 'winAscent/winDescent do not cover all outlines',
  que: 'They must be ≥ the highest and lowest point of the whole family, otherwise Windows clips.',
  pasos: (v) => `1. Find the family\'s yMax and yMin (the message gives them; they are usually Ǻ, Ṻ, ǰ, ℚ or a ligature).
2. ${P(v).masters} > every master > ${P(v).params}: **winAscent** = yMax, **winDescent** = |yMin| (positive). The same number in all masters.`,
};
G['field_values'] = { titulo: 'Fields with unexpected values', que: 'Out-of-the-ordinary values in basic tables.', pasos: compilador };
G['fvar_instance_ps_names'] = { titulo: 'Variable font instances without a PostScript name', que: 'Every fvar instance should have its PostScript name.', pasos: (v) => `Glyphs writes them if each instance has a valid name. Check that no instance of the variable font is turned off in an odd way, and re-export.` };
G['fvar_name_entries'] = { titulo: 'Instance names missing from name', que: 'fvar points to nameIDs that do not exist.', pasos: compilador };
G['gpos7'] = { titulo: 'GPOS lookups of type 7', que: 'A lookup type with little support.', pasos: (v) => `If you wrote contextual positioning by hand in ${P(v).features}, convert it to type 8 (chained). Glyphs does not generate type 7 on its own.` };
G['gpos_kerning_info'] = { titulo: 'No kerning', que: 'There is no kerning in GPOS.', pasos: (v) => `Check in **Window > Kerning**. If the design is mono or does not need kerning, ignore it.` };
G['has_features'] = { titulo: 'No OpenType features', que: 'The font has no features.', pasos: (v) => `${P(v).features} > **Update** (or turn on automatic generation).` };
G['has_glyphs'] = { titulo: 'Required glyphs are missing', que: 'Depends on the configuration.', pasos: (v) => `${P(v).addGlyphs} with the ones the message lists.` };
G['has_unicodes'] = { titulo: 'Required Unicodes are missing', que: 'Depends on the configuration.', pasos: (v) => `${P(v).addGlyphs} with the ones the message lists.` };
G['integer_ppem_if_hinted'] = { titulo: 'Hinting without integer PPEM', que: 'Hinted fonts must have head.flags bit 3.', pasos: (v) => `If you use TTFAutohint/Glyphs hinting, update Glyphs and re-export. ${reexportar(v)}` };
G['interpolation_issues'] = {
  titulo: 'Possible interpolation errors',
  que: 'Different start point, direction or outline order between masters: the glyph warps in between.',
  pasos: (v) => `1. Open the glyphs in the list and compare the masters${v === 'g4' ? ' (Glyphs 4 has a **Compatibility** panel that shows what does not match)' : ''}.
2. Put the start point on the same node in all masters (right-click the node) and use **Path > Correct Path Direction for all Masters**.
3. Order outlines and components the same way in all masters.
4. Check the result in an intermediate instance before re-exporting.`,
};
G['legacy_accents'] = {
  titulo: '"Legacy" accents used as components or with anchors',
  que: 'ASCII/Latin-1 accents (´ ` ˆ ¨ ˜ ¸) must not be used to build letters or carry anchors; that is what the combining marks (acutecomb…) are for.',
  pasos: (v) => `1. In the accented letters, replace components \`acute\` → \`acutecomb\`, \`grave\` → \`gravecomb\`, etc. (or ${P(v).updateInfo} and regenerate the composites).
2. Delete the anchors (\`_top\`, \`top\`) from the legacy accents.
3. Give the legacy accents a positive width. If you like, build them as components of the combining marks (the other way round).`,
};
G['ligature_carets'] = {
  titulo: 'Ligatures without cursor positions',
  que: 'Every ligature should declare where the cursor can go (GDEF ligature carets).',
  pasos: (v) => `1. In each ligature (\`f_f\`, \`f_i\`…), add anchors **\`caret_1\`**, **\`caret_2\`**… (right-click > **Add Anchor**) at the X position where the cursor goes between letters.
2. In all masters. Glyphs turns them into GDEF on export.`,
  nota: 'TN lowers it to INFO when they are missing altogether ("lacks-caret-pos"). If some exist but are incomplete, it is a WARN.',
};
G['linegaps'] = { titulo: 'lineGap other than zero', que: 'hhea.lineGap and typoLineGap should be 0.', pasos: metricasVerticales };
G['mandatory_avar_table'] = { titulo: 'Variable font without an avar table', que: 'avar is recommended so interpolation follows the weight scale.', pasos: (v) => `Define the coordinate mapping: the **Axis Location** parameter in each master and instance, or **Axis Mappings** in ${P(v).font} > ${P(v).params}. Glyphs generates avar from that.${v === 'g4' ? ' Glyphs 4 adds **Axis Mappings 2** (avar2), which is not needed for this.' : ''}` };
G['mandatory_glyphs'] = {
  titulo: '.notdef missing, empty or misplaced',
  que: '.notdef must be the first glyph and have an outline (a rectangle).',
  pasos: (v) => `1. ${P(v).addGlyphs} > \`.notdef\` if it does not exist, and draw a rectangle in it (Glyphs creates it automatically if missing, but it may be empty or have Export turned off).
2. To keep it first: do not move it in the order; if you use **glyphOrder** in ${P(v).font} > ${P(v).params}, put \`.notdef\` first.
3. "too-many-contours": it should have one or two contours (a rectangle with a counter).`,
};
G['missing_small_caps_glyphs'] = { titulo: 'Incomplete small caps', que: 'If there is smcp/c2sc, every letter must have its small cap.', pasos: (v) => `${P(v).addGlyphs} with the missing \`.sc\` glyphs, and ${P(v).features} > **Update**.` };
G['name/char_restrictions'] = { titulo: 'Characters not allowed in name', que: 'Out-of-range characters in the name table.', pasos: (v) => `Check Family Name, Style Name and the properties in ${P(v).props}: remove odd characters (typographic quotes in IDs that only accept ASCII, etc.).` };
G['name/family_and_style_max_length'] = {
  titulo: 'Family + style too long',
  que: 'nameID 1 + 2 must not exceed 27–32 characters (Windows/Office).',
  pasos: (v) => `Set short names for Windows in ${P(v).exports} > ${P(v).props} > ${P(v).smFam}, or abbreviate the styles (ExtraBold → ExBold).`,
};
G['name/italic_names'] = {
  titulo: 'Names do not match upright/italic',
  que: 'If the font is italic, nameID 2/17 must say Italic; if it is upright, they must not.',
  pasos: (v) => `${nombresExport(v)}

${anguloRecto(v)}`,
  nota: 'If it is an upright with a designed slant, FontSpector treats it as italic because of the italicAngle.',
};
G['name/repeating_characters'] = { titulo: 'Repeated characters in name', que: 'Text with suspiciously repeated characters (e.g. two spaces).', pasos: (v) => `Check Family Name, Style Name and the properties in General: look for double spaces or repetitions.` };
G['universal/required_name_ids'] = {
  titulo: 'Required nameIDs are missing',
  que: 'Basic names are missing (family, style, full name, PostScript, version…).',
  pasos: (v) => `Glyphs writes them all if the ${P(v).familyName} and the **Style Name** of each instance are filled in. Check that there is no **Prevent Name ID** parameter or empty **Name Table Entry** that removes or overrides them.\n\n${reexportar(v)}`,
};
G['name/trailing_spaces'] = { titulo: 'Trailing spaces in names', que: 'A name ends with a space.', pasos: (v) => `Check Family Name, Style Name and all the properties (Copyrights, Licenses…) in ${P(v).font} and ${P(v).exports}: delete the trailing space.` };
G['nested_components'] = {
  titulo: 'Nested components',
  que: 'A composite uses another composite (e.g. ǻ = å + acute, and å is itself a composite).',
  pasos: (v) => `1. Cleanest: rebuild the glyph from base components (e.g. ǻ = \`a\` + \`ringcomb\` + \`acutecomb\` instead of \`aring\` + \`acutecomb\`).
2. Alternative in TTF: the **Decompose Components** parameter on the instance decomposes everything (heavier file; in OTF CFF everything is decomposed anyway).
3. Or leave it: TN lowers it to WARN because the specification allows it.`,
  nota: 'A WARN for TN. Only matters in TTF: in OTF CFF the components are always decomposed.',
};
G['no_mac_entries'] = {
  titulo: 'Mac entries (platform 1) in name',
  que: 'Macintosh name records are no longer needed.',
  pasos: (v) => `Glyphs 3 normally does not write them. If they show up, check for parameters such as **Name Table Entry** with platform 1 in ${P(v).font} or in the instances and remove them.`,
  nota: 'TN: desirable, not required (WARN).',
};
G['no_vert_and_vrt2'] = { titulo: 'vert and vrt2 together', que: 'Only one of the two features.', pasos: (v) => `${P(v).features}: delete one.` };
G['overlaps_bit'] = {
  titulo: 'Overlap bit (variable TTF)',
  que: 'In TTF with overlapping outlines (typical in variable fonts) the OVERLAP_SIMPLE bit must be on so macOS fills them correctly.',
  pasos: (v) => `Glyphs does not expose it as an option. ${reexportar(v)} If the WARN is "overlaps-bit-set" in a font with no overlaps, it does not matter.`,
  nota: 'A WARN, usually down to the exporter.',
};
G['required_tables'] = { titulo: 'Required and optional tables', que: 'Required OpenType tables are missing (or it reports the optional ones present).', pasos: (v) => `INFO "optional-tables" is only informative. If a required one is missing: ${reexportar(v)}` };
G['rupee'] = { titulo: 'Rupee sign missing', que: 'Only for Indic fonts.', pasos: (v) => `${P(v).addGlyphs} > \`rupeeIndian\` (U+20B9).` };
G['sfnt_version'] = { titulo: 'Wrong sfntVersion', que: 'OTTO for CFF, 0x00010000 for TrueType.', pasos: compilador };
G['smallcaps_before_ligatures'] = { titulo: 'smcp after liga', que: 'Small-cap lookups must come before ligature lookups.', pasos: (v) => `${P(v).features}: drag \`smcp\` (and \`c2sc\`) above \`liga\` in the feature list.` };
G['smart_dropout'] = {
  titulo: 'No smart dropout control (TTF)',
  que: 'Hinted TTF should enable dropout control in the prep table.',
  pasos: (v) => `If you export TTF with **Autohint** (ttfautohint) it is included. Without hinting you can ignore it.`,
  nota: 'TN lowers it to WARN: the studio\'s call.',
};
G['soft_hyphen'] = { titulo: 'Soft hyphen (U+00AD)', que: 'Having a glyph for the soft hyphen can show extra hyphens.', pasos: (v) => `If \`uni00AD\`/\`softhyphen\` exists, remove its Unicode or turn off Export.` , nota: 'A debated opinion; it is a WARN.'};
G['stylisticset_description'] = {
  titulo: 'Stylistic sets without a name',
  que: 'Every ssXX should have a visible name (featureNames).',
  pasos: (v) => `${P(v).features} > select \`ss01\` (and the others) and add at the top of the code:
\`\`\`
featureNames {
  name "Alternate a";
};
\`\`\`
Re-export. The name is the one InDesign, Illustrator and Figma show.`,
};
G['suspicious_sidebearings'] = { titulo: 'Suspicious sidebearings in the variable font', que: 'Sidebearings that change inconsistently between masters.', pasos: (v) => `Check the glyphs in the list in all masters with **Window > Kerning**/**Text** and the metrics (metrics keys like \`=n\`).` };
G['tabular_kerning'] = {
  titulo: 'Tabular figures with kerning',
  que: 'Tabular figures must not have kerning, otherwise the columns misalign.',
  pasos: (v) => `1. **Window > Kerning**: filter by the \`.tf\` glyphs and delete the pairs.
2. Remove the \`.tf\` glyphs from the kerning groups: ${P(v).glyphInfo} → empty left/right group fields (or the Info > Kerning groups palette).`,
};
G['transformed_components'] = {
  titulo: 'Scaled or rotated components',
  que: 'Components with scaling or mirroring look wrong in some rasterizers (especially with hinting).',
  pasos: (v) => `1. When exporting TTF, Glyphs already decomposes scaled or vertically shifted components, **unless** there is a **Keep Transformed Components** parameter on the instance or in the Variable Font Setting: look for it and remove it.
2. If the warning persists (e.g. rotated or mirrored components), decompose those glyphs by hand (${P(v).decompose}) or rebuild them without the transformation.
3. TN lowers it to WARN: it is the studio\'s call.`,
};
G['typoascender_exceeds_Agrave'] = {
  titulo: 'typoAscender lower than the height of À',
  que: 'If typoAscender < Agrave\'s yMax, macOS ignores the metrics and uses a huge line spacing.',
  pasos: (v) => `Raise **typoAscender** (and hheaAscender likewise) above the top of À in all masters.

${metricasVerticales(v)}`,
};
G['typographic_family_name'] = { titulo: 'Inconsistent typographic family', que: 'nameID 16 differs between files.', pasos: (v) => `${P(v).font} > ${P(v).familyName} the same in all .glyphs files; check that no instance has a different ${P(v).typoFam}.` };
G['unique_glyphnames'] = { titulo: 'Duplicate glyph names', que: 'Two glyphs with the same name in the binary.', pasos: (v) => `Look for duplicates (sometimes caused by repeated production names, e.g. two glyphs that get the same \`uniXXXX\`). Rename one or change its Unicode; look at ${P(v).glyphInfo} > Production Name.` };
G['unreachable_glyphs'] = {
  titulo: 'Unreachable glyphs',
  que: 'Glyphs that have no Unicode and do not appear in any feature: they only add weight.',
  pasos: (v) => `1. For each glyph in the list: either connect it to a feature (${P(v).features} > **Update**, or add it to \`ss01\`, \`salt\`, etc.), or turn off **Export**.
2. Helper glyphs that are only used as components (\`_part.xxx\`) should have Export turned off: Glyphs decomposes them on export.`,
};
G['unwanted_aat_tables'] = { titulo: 'AAT tables', que: 'Apple tables (morx, kerx…) that are not needed.', pasos: (v) => 'Glyphs does not generate them; they probably come from another post-processing tool. Re-export from Glyphs.' };
G['unwanted_tables'] = { titulo: 'Unwanted tables', que: 'Tables from development tools (FFTM, TTFA, prop, etc.).', pasos: (v) => `If the table is TTFA (ttfautohint) it is nothing serious; if it comes from another tool, re-export from Glyphs.` };
G['valid_glyphnames'] = {
  titulo: 'Invalid glyph names',
  que: 'Names with disallowed characters, longer than 63 characters or malformed.',
  pasos: (v) => `1. Glyphs uses *production names* on export; check them in ${P(v).glyphInfo} > **Production Name**.
2. Valid names: letters, numbers, \`.\` and \`_\`, not starting with a number, 63 max.
3. \`non-compliant-00A0\`: the no-break space should be named \`uni00A0\` (not \`nbspace\`): ${P(v).updateInfo} on that glyph.`,
};
G['varfont/consistent_axes'] = { titulo: 'Variable fonts with different axes', que: 'All variable fonts in the family must have the same axes and ranges.', pasos: (v) => `Make ${P(v).font} > **Axes** and the extreme masters match in all .glyphs files.` };
G['varfont/duplexed_axis_reflow'] = { titulo: '"Duplexed" axis that changes widths', que: 'Axes such as GRAD must not change the advance.', pasos: (v) => `In the masters of that axis, keep the same width as the base master (metrics keys \`=a\` or matching widths).` };
G['varfont/instances_in_order'] = { titulo: 'Instances out of order', que: 'fvar instances should be in increasing wght order.', pasos: (v) => `${P(v).exports}: reorder the instances by dragging (from Thin to Black).` };
G['whitespace_glyphs'] = { titulo: 'Spaces missing', que: 'There must be a space (U+0020) and a nbspace (U+00A0).', pasos: (v) => `${P(v).addGlyphs} > \`space\` and \`nbspace\` (uni00A0), with the same width.` };
G['whitespace_ink'] = { titulo: 'Spaces with a drawing', que: 'Space glyphs (space, nbspace, thinspace…) must not have outlines.', pasos: (v) => `Open the glyphs in the list and delete any outline or component.` };
G['whitespace_widths'] = { titulo: 'space and nbspace with different widths', que: 'They must have the same width.', pasos: (v) => `In \`nbspace\`, set the **=space** metric on both sides or the same width, in all masters.` };

// ======================= Adobe / Google included in the TN profile
G['adobefonts/family/consistent_upm'] = { titulo: 'UPM differs between styles', que: 'The whole family with the same unitsPerEm.', pasos: (v) => `${P(v).font} > **Units per Em** the same in all .glyphs files.` };
G['adobefonts/nameid_1_win_english'] = { titulo: 'Windows English nameID 1 missing', que: 'The nameID 1 record (3, 1, 0x409) must exist.', pasos: (v) => `Glyphs always writes it; if it is missing, check any **Name Table Entry** set by hand. ${reexportar(v)}` };
G['adobefonts/unsupported_tables'] = { titulo: 'Tables not supported by Adobe', que: 'Adobe rejects certain tables.', pasos: (v) => `See which ones the message lists. If they come from post-processing, re-export from Glyphs. If it is a color or hinting table you added on purpose, check with TN.` };
G['googlefonts/STAT/axis_order'] = { titulo: 'Axis order in STAT', que: 'Informative only.', pasos: (v) => 'Nothing to do.' };
G['googlefonts/family/equal_codepoint_coverage'] = {
  titulo: 'Character coverage differs between styles',
  que: 'All styles must have the same characters.',
  pasos: (v) => `See in the message which characters one style has and another does not. Check **Remove Glyphs** / **Keep Glyphs** per instance and glyphs with Export turned off (${P(v).exports} > ${P(v).params}).`,
};

// ======================= Shaping
G['dotted_circle'] = {
  titulo: 'Dotted circle (◌)',
  que: 'U+25CC is shown when a mark is left without a base; it should exist and accept marks.',
  pasos: (v) => `1. ${P(v).addGlyphs} > \`dottedCircle\`.
2. Draw it (or copy it from another font) and give it anchors \`top\`, \`bottom\` (${P(v).anchors}).
3. ${P(v).features} > **Update**: Glyphs includes it in mark/mkmk.`,
  nota: 'TN lowers it to INFO when it is missing (simple-script fonts can live without it).',
};
G['soft_dotted'] = {
  titulo: 'i/j do not lose the dot under accents above',
  que: 'With i, j, į, ị… followed by a combining accent above (e.g. į̀), the dot must disappear.',
  pasos: (v) => `1. Have the dotless versions: \`idotless\` and \`jdotless\` (${P(v).addGlyphs}). With those, Glyphs generates the soft-dotted code in \`ccmp\` on its own: ${P(v).features} > **Update** and re-export.
2. If the message still lists cases such as į̀ or ị̀, build dotless versions of those letters, e.g. \`iogonek.dotless\` and \`idotbelow.dotless\` (components: \`idotless\` + the accent below), and add at the end of \`ccmp\`:
   \`\`\`
   lookup soft_dotted {
     sub [i j iogonek idotbelow]' @CombiningTopAccents by [idotless jdotless iogonek.dotless idotbelow.dotless];
   } soft_dotted;
   \`\`\`
   (define the class \`@CombiningTopAccents\` with your combining accents above if it does not exist).
3. Test in **Window > Text** with \`į̀\`.`,
  nota: 'TN lowers it to WARN: "it is new and little known; it may cause more headaches than benefits". Your call.',
};

// ======================= More repeated blocks (profiles other than Type Network)
const NOTA_GF = 'A Google Fonts rule: it only matters if the family is going to be published there.';
const NOTA_MS = 'A Microsoft rule, written for the fonts that ship with Windows and Office. For any other font, take it as a suggestion.';
const NOTA_MT = 'A Monotype rule: it only matters if the font is delivered to Monotype.';
const NOTA_FW = 'A Fontwerk rule: it only matters if the font is delivered to Fontwerk.';
const NOTA_ISO = 'ISO 15008 is about the legibility of in-car displays. Passing this check does not guarantee compliance with the standard, and it only matters if the font is meant for that use.';

const repoGF = (archivo, que) => `This check does not look at the font: it reads \`${archivo}\`, a file that goes next to the fonts in the family's folder of the google/fonts repository. There is nothing to change in Glyphs.

${que}

It only runs when that file is dropped together with the fonts.`;

const metricasGF = (v) => `Google Fonts asks for the same scheme as Type Network, with one more condition: \`hheaAscender\` + |\`hheaDescender\`| must be between 120 % and 200 % of the units per em (above 150 % it is a WARN).

${metricasVerticales(v)}`;

const statGlyphs = (v) => `Glyphs builds the STAT table on its own from the axes (${P(v).font} > **Axes**), the **Style Name** of each instance and the **Axis Location** of masters and instances. What can be adjusted, in ${P(v).exports} > the instance > ${P(v).params}:
- **Style Name as STAT entry** (value: the axis tag, e.g. \`wght\`): uses the name of that instance as the name of its value on that axis.
- **Elidable STAT Axis Value Name** (value: the axis tag): marks that name as one that can be left out (the "Regular" of each axis).`;

const fsTypeGlyphs = (v, valor) => `${P(v).font} > ${P(v).params}: add **fsType** and choose ${valor}. It can also be set per instance in ${P(v).exports}.`;

const pesoGlyphs = (v) => `${P(v).exports} > select the instance > **Weight Class** (in ${P(v).props}): pick the weight that matches the name; the field also accepts the number. In a variable font, the value comes from the instance at the origin.`;

// ======================= Universal, OpenType and outline checks added by newer engines
G['STAT_strings'] = { titulo: 'STAT texts', que: 'In STAT, the word "Italic" may only name values of the ital axis.', pasos: (v) => `It usually happens in the italic file of a family: the names of the weight axis come out as "Light Italic", "Bold Italic"…

${statGlyphs(v)}

To keep "Italic" out of the weight names, give the family an Italic axis (see \`opentype/STAT/ital_axis\`), so Glyphs puts that word under its own axis.` };
G['alt_caron'] = {
  titulo: 'Ľ ď ľ ť built with the wrong accent',
  que: 'Lcaron, dcaron, lcaron and tcaron must use the vertical caron (it looks like a small wedge or apostrophe), not the normal caron, a comma or a quote.',
  pasos: (v) => `1. ${P(v).addGlyphs}: add \`caroncomb.alt\` and draw the vertical caron (narrower and more upright than an apostrophe).
2. Select \`Lcaron\`, \`dcaron\`, \`lcaron\` and \`tcaron\` and rebuild them: **Glyph > Create Composite**. With \`caroncomb.alt\` in the font, Glyphs uses it on its own.
3. Check the position (anchor \`topright\` on the base letters) and the spacing after the accent, in all masters.`,
  nota: 'It is a WARN. It matters for Czech and Slovak.',
};
G['cjk_chws_feature'] = { titulo: 'CJK font without chws and vchw', que: 'CJK fonts should have the contextual spacing features chws and vchw.', pasos: (v) => `Only for CJK fonts. Add the features in ${P(v).features}, or add them after exporting with the \`chws_tool\` utility named in the text below.`, nota: 'It is a WARN and it does not apply to Latin fonts.' };
G['cjk_not_enough_glyphs'] = { titulo: 'A few CJK characters in the font', que: 'The font has some CJK characters, but fewer than 150 (the smallest CJK set, kana).', pasos: (v) => `If the font is not CJK, those characters are probably encoded by mistake: look for the glyphs in the list and fix or remove their Unicode value in ${P(v).glyphInfo}. If it is CJK, complete the set.` };
G['cmap/format_12'] = { titulo: 'cmap format 12 built wrong', que: 'A format 12 cmap subtable must hold characters beyond U+FFFF, and also every character of the format 4 subtable.', pasos: compilador };
G['color_cpal_brightness'] = {
  titulo: 'Color layers too dark or too light',
  que: 'In a COLRv0 font the colors are fixed: a very dark layer disappears on a dark background, and a very light one on a white background.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).params} > **Color Palettes**: change the colors the message lists for ones of medium brightness.
2. If a layer should take the color of the text, do not give it a palette color: use the text color (foreground) for that layer.
3. Re-export.`,
  nota: 'It is a WARN and it only applies to color fonts.',
};
G['empty_glyph_on_gid1_for_colrv0'] = {
  titulo: 'COLRv0: the second glyph must be empty',
  que: 'Windows 10 paints the glyph in position 1 (right after .notdef) over other glyphs in COLR version 0 fonts. An empty glyph there avoids it.',
  pasos: (v) => `${P(v).font} > ${P(v).params} > **glyphOrder**: put \`.notdef\` first and an empty glyph right after it (\`space\`, for example). Re-export.`,
  nota: 'Only for COLRv0 color fonts.',
};
G['file_size'] = {
  titulo: 'The file is too big',
  que: 'Very large font files are slow to serve and to load. The message gives the size and the limit of the profile.',
  pasos: (v) => `What makes a file heavy, from most to least:
1. **Hinting** in TTF: export without it, or narrow the range in **TTFAutohint options** (see \`hinting_impact\`).
2. **Many masters or axes** in a variable font: check that every master is needed.
3. **Decomposed outlines**: in TTF keep the accented letters as components (no **Decompose Components** parameter).
4. **Glyphs that are not needed** in this version: **Remove Glyphs** or **Export Glyphs** in the instance.`,
};
G['hinting_impact'] = { titulo: 'How much the hinting weighs', que: 'Informative: compares the size of the file with and without hinting.', pasos: (v) => `Nothing to fix. If the hinting takes too much of the file, narrow the range of sizes in **TTFAutohint options** (${P(v).exports} > the instance > ${P(v).params}) or export without hinting.` };
G['math_signs_width'] = {
  titulo: 'Math signs with different widths',
  que: 'The math signs (+ − × ÷ = < > ± ≈ ≠ ≤ ≥ …) usually share one width, ideally the one of the tabular figures.',
  pasos: (v) => `1. Choose the width (the message gives the most common one).
2. In each sign, set the same width: with all of them selected, type it in the width field of ${P(v).paletaInfo}, or link them with a metrics key (\`=plus\` in the width field).
3. Center the drawing and repeat in all masters.`,
  nota: 'It is a WARN: a convention, not a rule.',
};
G['name/no_copyright_on_description'] = { titulo: 'Copyright inside the description', que: 'The description (nameID 10) must not carry the copyright notice: that goes in nameID 0.', pasos: (v) => `${P(v).font} > ${P(v).props}: move the copyright text from **Descriptions** to **Copyrights**. Check the instances too.` };
G['opentype/family/panose_familytype'] = { titulo: 'PANOSE family type differs between styles', que: 'The first PANOSE number (family type: 2 Latin Text, 3 Script, 4 Decorative, 5 Symbol) must be the same in the whole family.', pasos: (v) => `${P(v).font} > ${P(v).params} > **panose**: set the same first value in all the .glyphs files of the family. If an instance has its own **panose** parameter (${P(v).exports}), make it match or remove it.` };
G['opentype/vendor_id'] = { titulo: 'Vendor ID differs from the configuration', que: 'OS/2.achVendID must be the one written in the configuration file of the check.', pasos: (v) => `${P(v).font} > ${P(v).params} > **vendorID**: the four characters of your foundry.`, nota: 'Without a configuration file this check does not run.' };
G['os2_metrics_match_hhea'] = { titulo: 'OS/2 and hhea metrics differ', que: 'typoAscender/typoDescender/typoLineGap must be equal to hheaAscender/hheaDescender/hheaLineGap, so the line spacing is the same on Mac, Windows and Linux.', pasos: metricasVerticales, nota: 'In a font that is already published, changing these values moves the lines in the documents of those who use it.' };
G['outline_direction'] = {
  titulo: 'Path direction',
  que: 'The outer contour of each glyph must go one way and the counters the other. With the wrong direction some programs fill the counters or leave the letter empty.',
  pasos: (v) => `1. Open the glyphs in the list (copy the names from the message and paste them in a new tab as \`/a/b/c\`).
2. **Path > Correct Path Direction** (⇧⌘R). Holding ⌥ the menu offers **Correct Path Direction for all Masters**.
3. To do the whole font: select all the glyphs in the Font view and run the same command.
4. Check the glyphs where one shape sits inside another on purpose (\`®\`, \`©\`, \`@\`): there the direction is set by hand with **Path > Reverse Contours**.`,
};
G['overlapping_path_segments'] = {
  titulo: 'Path segments on top of each other',
  que: 'Two segments share the same coordinates: usually a contour pasted twice, or a segment that goes and comes back along the same line.',
  pasos: (v) => contornos(v, 'Delete the duplicated contour, or merge the shapes with **Path > Remove Overlap** (⇧⌘O). If a segment folds back on itself, delete the extra point.'),
};
G['varfont/unsupported_axes'] = { titulo: 'Variable font with an ital axis', que: 'The ital axis is not supported by Chrome yet, so this check asks for variable fonts without it.', pasos: (v) => `If upright and italic are in the same variable font, export them as two files (one .glyphs or one variable font setting each). If the axis is there only to label the STAT table (see \`opentype/STAT/ital_axis\`), this check and that one ask for opposite things: decide by where the font is going.`, nota: 'Google Fonts wants the italic as a separate file. Type Network accepts fonts with an ital axis.' };
G['vtt_volt_data'] = { titulo: 'VTT or VOLT source data', que: 'The source tables of Visual TrueType (TSI*) and VOLT must not ship in the final font.', pasos: (v) => `Glyphs does not write them. They come from hinting or editing the font with those tools after exporting: use their "ship" option, or re-export from Glyphs.` };

// ======================= Font Bureau
G['fontbureau/ytlc_sanity'] = { titulo: 'YTLC axis with unusual values', que: 'In the parametric axis YTLC (x-height), Font Bureau expects values in thousandths of the em, like the x-height itself.', pasos: (v) => `${P(v).masters} > each master > **Axis Location** (in ${P(v).params}): set for YTLC the real x-height of that master, in units of a 1000 em (an x-height of 500 → 500).`, nota: 'Only for fonts with parametric axes.' };

// ======================= ISO 15008 (in-car displays)
G['iso15008/proportions'] = { titulo: 'Proportions of H', que: 'The width of H divided by its height must be between 0.65 and 0.80.', pasos: (v) => `A design decision: widen or narrow the capitals (and with them the rest of the font) until H falls in that range. Check every master.`, nota: NOTA_ISO };
G['iso15008/stem_width'] = { titulo: 'Stem weight', que: 'The stem width divided by the ascender height must be between 0.10 and 0.20: neither too light nor too bold.', pasos: (v) => `A design decision. For in-car use export only the weights that fall in that range (Regular to SemiBold, usually), or add an instance made for it.`, nota: NOTA_ISO };
G['iso15008/intercharacter_spacing'] = { titulo: 'Spacing between letters', que: 'Between two vertical stems ("ll") there must be 150–240 % of the stem width; between a diagonal and a vertical ("vl") at least 85 %; two diagonals ("vv") must not touch.', pasos: (v) => `1. Check the sidebearings of \`l\` and \`v\` (and the kerning of \`vv\` and \`vl\`) in ${P(v).paletaInfo} and **Window > Kerning**.
2. If the font is tight on purpose, make a looser version for this use: an instance with a filter that adds tracking, or a master spaced for it.`, nota: NOTA_ISO };
G['iso15008/interword_spacing'] = { titulo: 'Width of the space', que: 'The space must measure between 250 % and 300 % of the gap between l and m.', pasos: (v) => `Change the width of \`space\` (and \`nbspace\`, with the \`=space\` key) in all masters. The message gives the measured values.`, nota: NOTA_ISO };
G['iso15008/interline_spacing'] = { titulo: 'Line spacing', que: 'Between the bottom of the descenders of one line and the top of the ascenders of the next there must be at least one stem width.', pasos: (v) => `Raise \`typoAscender\`/\`hheaAscender\` or lower \`typoDescender\`/\`hheaDescender\` until that gap exists.

${metricasVerticales(v)}`, nota: NOTA_ISO };

// ======================= Fontwerk
G['fontwerk/embedding_bit'] = { titulo: 'Embedding (fsType) is not Preview & Print', que: 'Fontwerk asks for OS/2.fsType = 4, Preview & Print embedding.', pasos: (v) => fsTypeGlyphs(v, '**Preview & Print embedding** only'), nota: NOTA_FW };
G['fontwerk/glyph_coverage'] = { titulo: 'Fontwerk minimum character set is missing', que: 'Fontwerk asks for at least the characters of its "FW LAT Std" set. The message lists the missing ones.', pasos: (v) => `1. Copy the names from the list.
2. ${P(v).addGlyphs}: paste them and click **Generate**.
3. Draw them; the composites are built by Glyphs.

The address in the text below has the set as a Glyphs filter file, to see in the Font view what is missing.`, nota: NOTA_FW };
G['fontwerk/name_consistency'] = { titulo: 'Names written differently inside the name table', que: 'Family + style must read the same in every pair: nameID 1 + 2, nameID 4, nameID 16 + 17 and nameID 21 + 22 ("Regular" may be left out).', pasos: nombresExport, nota: 'The usual cause is a name set by hand in one place (a Full Name or a Typographic Family Name written differently). Removing the hand-made property and letting Glyphs build the names fixes it.' };
G['fontwerk/name_entries'] = { titulo: 'Name table entries differ from the configuration', que: 'The name entries listed in the configuration file of the check must be in the font, with that exact text.', pasos: (v) => `${P(v).font} > ${P(v).props}: fix the property the message names (Copyrights, Trademarks, Manufacturers, Designers, Licenses, the URLs…). The table of which property is which nameID is in \`typenetwork/name/mandatory_entries\`.`, nota: 'Without a configuration file this check does not run.' };
G['fontwerk/weightclass'] = { titulo: 'usWeightClass does not match the weight name (Fontwerk)', que: 'Hairline 1–99, Thin 100, XLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, XBold 800, Black 900, XBlack 901–1000.', pasos: pesoGlyphs, nota: NOTA_FW };

// ======================= Microsoft
G['microsoft/STAT_axis_values'] = { titulo: 'Repeated values in STAT', que: 'On each axis, every value of the STAT table must appear once.', pasos: (v) => `Two instances share a place on an axis under different names, or the same name sits at two places.

${statGlyphs(v)}

Check the **Axis Location** of the instances: two instances that should share a value on an axis (Bold and Bold Italic on the weight axis) must have exactly the same number.`, nota: NOTA_MS };
G['microsoft/STAT_table_axis_order'] = { titulo: 'Axis order in STAT', que: 'Microsoft expects the STAT axes in a set order: optical size, width, weight, slant, italic.', pasos: (v) => `${P(v).font} > **Axes**: reorder by dragging (opsz, wdth, wght, slnt, ital). Glyphs writes fvar and STAT in that order. Re-export.`, nota: NOTA_MS };
G['microsoft/STAT_table_eliding_bit'] = { titulo: 'STAT: the "normal" names are not marked as elidable', que: 'The names that mean "normal" on each axis (Regular, Normal, Roman, Upright) must be marked as elidable, so the style is called "Bold" and not "Bold Regular".', pasos: (v) => `In ${P(v).exports}, on the instance that sits at the normal value of the axis (the Regular), add in ${P(v).params} **Elidable STAT Axis Value Name** with the tag of the axis (\`wght\`). Add one for each axis where that instance is the normal one (\`wdth\`, \`ital\`…).`, nota: NOTA_MS };
G['microsoft/fvar_STAT_axis_ranges'] = { titulo: 'Named instances outside the STAT ranges', que: 'Each value of a named instance must fall inside one range of the STAT table, and only one.', pasos: (v) => `Check that every instance of the variable font sits on a place that has a name: the **Axis Location** of each instance must match the values Glyphs writes in STAT (the places of the other instances on that axis). An instance at an odd in-between place has no range of its own.

${reexportar(v)}`, nota: NOTA_MS };
G['microsoft/copyright'] = { titulo: 'No copyright', que: 'The copyright (nameID 0) must exist and not be empty.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Copyrights**: write it (e.g. \`Copyright © 2026 Foundry. All rights reserved.\`).` };
G['microsoft/fstype'] = { titulo: 'Embedding (fsType) is not Editable', que: 'Microsoft asks for OS/2.fsType = 8, Editable embedding.', pasos: (v) => fsTypeGlyphs(v, '**Editable embedding** only'), nota: NOTA_MS };
G['microsoft/license_description'] = { titulo: 'License description', que: 'The license description (nameID 13) must carry the text Microsoft uses in its own fonts.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Licenses**.`, nota: 'It expects the license text of the fonts Microsoft publishes. For your own fonts, with your own license, this FAIL can be ignored.' };
G['microsoft/manufacturer'] = { titulo: 'No manufacturer', que: 'The manufacturer (nameID 8) must exist and not be empty.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Manufacturers**: the name of the foundry.` };
G['microsoft/office_ribz_req'] = { titulo: 'Office: Regular, Bold, Italic, Bold Italic', que: 'For Office, nameID 2 can only be Regular, Italic, Bold or Bold Italic. Every other style word (Light, SemiBold, Condensed…) must be in the family name, nameID 1.', pasos: nombresExport, nota: 'It is what Glyphs does by default: a "Light" instance gets nameID 1 "Family Light" and nameID 2 "Regular". If it fails, look for a Style Map Style Name set by hand.' };
G['microsoft/trademark'] = { titulo: 'No trademark', que: 'The trademark (nameID 7) must exist and not be empty.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Trademarks** (e.g. \`Family is a trademark of Foundry.\`).` };
G['microsoft/vendor_url'] = { titulo: 'Vendor URL', que: 'The manufacturer URL (nameID 11) must point to microsoft.com.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Manufacturer URL**.`, nota: 'It only makes sense for the fonts Microsoft publishes. In your own fonts the URL is your foundry\'s, and this FAIL can be ignored.' };
G['microsoft/version'] = { titulo: 'Version string format', que: 'The version (nameID 5) must start with "Version X.YY", with digits.', pasos: (v) => `Set the version ${P(v).version}. If there is a **versionString** parameter in ${P(v).font} > ${P(v).params}, it must start with \`Version %d.%03d\` (Glyphs fills in the numbers); remove any text before it.` };
G['microsoft/vertical_metrics'] = { titulo: 'hhea and win metrics differ (without Use Typo Metrics)', que: 'When Use Typo Metrics is off, hheaAscender must equal winAscent, hheaDescender must equal winDescent and hheaLineGap must be 0.', pasos: (v) => `Two ways out:
1. Turn **Use Typo Metrics** on (${P(v).font} > ${P(v).params}) and follow the scheme below; the check then does not apply.
2. Keep it off and set, in every master, \`hheaAscender\` = \`winAscent\`, \`hheaDescender\` = −\`winDescent\`, \`hheaLineGap\` = 0.

${metricasVerticales(v)}` };
G['name_id_1'] = { titulo: 'No family name (nameID 1)', que: 'The name table must have a nameID 1.', pasos: (v) => `Glyphs always writes it from ${P(v).familyName} in ${P(v).font}. If it is missing, the family name is empty or a **Name Table Entry** set by hand replaces it. ${reexportar(v)}` };
G['name_id_2'] = { titulo: 'No style name (nameID 2)', que: 'The name table must have a nameID 2.', pasos: (v) => `Glyphs always writes it from the **Style Name** of the instance and its Style Linking (${P(v).exports}). If it is missing, check that the instance has a Style Name. ${reexportar(v)}` };
G['name_length_req'] = { titulo: 'Family + style longer than 31 characters', que: 'For Office, family name and style name together must be 31 characters or fewer.', pasos: (v) => `Set shorter names for Windows in ${P(v).exports} > ${P(v).props} > ${P(v).smFam}, or abbreviate the styles (ExtraBold → ExBold, Condensed → Cond).` };
G['tnum_glyphs_equal_widths'] = { titulo: 'Tabular figures with different widths', que: 'All the glyphs the tnum feature puts in place must have the same width.', pasos: (v) => `1. Select the tabular glyphs (\`.tf\`, \`.tosf\`; search for "tf" in the Font view).
2. With all of them selected, type the width in the width field of ${P(v).paletaInfo}.
3. Repeat in all masters. See also \`typenetwork/family/tnum_horizontal_metrics\`.` };

// ======================= Monotype
G['monotype/DSIG'] = { titulo: 'No DSIG table', que: 'Monotype asks for a DSIG table (digital signature); an empty one is enough.', pasos: (v) => `${P(v).font} > ${P(v).params}: add **Export DSIG Table** and leave it **on** (it can also be set per instance).${v === 'g4' ? ' Glyphs 4 already exports it by default in TrueType; the parameter is needed for OTF.' : ''}`, nota: 'The universal `dsig` check asks for the opposite (no DSIG). Monotype is the exception.' };
G['monotype/GSUB/feature_dependencies'] = { titulo: 'subs without sinf (or the other way round)', que: 'Subscript (subs) and scientific inferiors (sinf) go together: if the font has one, it must have the other.', pasos: (v) => `${P(v).features}: with the inferior glyphs in the font (\`.subs\` or \`.sinf\`, or \`zeroinferior\`…), click **Update** and Glyphs writes both features. If only one appears, add the other by hand with the same substitutions.`, nota: NOTA_MT };
G['monotype/GSUB/stylistic_set_names'] = { titulo: 'Stylistic set names outside the Monotype list', que: 'Monotype has a list of names for stylistic sets, so they read the same in all its fonts.', pasos: (v) => `${P(v).features} > the \`ss01\`…\`ss20\` feature: in the \`featureNames\` block at the top of its code (see \`stylisticset_description\`), use one of the names the message suggests. If the name mentions alternates of a letter, that glyph must be in the font.`, nota: NOTA_MT };
G['monotype/OS2/fsselection_subfamily'] = { titulo: 'fsSelection does not match the style name (nameID 2)', que: 'The Bold and Italic bits of OS/2.fsSelection must say the same as nameID 2: "Bold" ↔ bold bit, "Italic" ↔ italic bit.', pasos: nombresExport, nota: NOTA_MT };
G['monotype/OS2/fstype'] = { titulo: 'Embedding (fsType) for Monotype', que: 'Retail fonts: Preview & Print embedding (4). Custom fonts, in most cases: Editable embedding (8).', pasos: (v) => fsTypeGlyphs(v, '**Preview & Print embedding** (retail) or **Editable embedding** (custom)'), nota: NOTA_MT };
G['monotype/OS2/weightclass'] = { titulo: 'usWeightClass does not match the weight name (Monotype)', que: 'Hairline 50, Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900, ExtraBlack 950.', pasos: pesoGlyphs, nota: NOTA_MT };
G['monotype/OS2/widthclass'] = { titulo: 'usWidthClass does not match the width name', que: 'ExtraCompressed 1, Compressed 2, Condensed 3, SemiCondensed 4, normal 5, SemiExtended 6, Extended 7, Wide 8, ExtraWide 9.', pasos: (v) => `${P(v).exports} > select the instance > **Width Class** (in ${P(v).props}): pick the width that matches the name.`, nota: NOTA_MT };
G['monotype/STAT/axis_value_names'] = { titulo: 'Repeated names in STAT', que: 'The same name appears in more than one value of the STAT table, so the font menus show ambiguous entries.', pasos: (v) => `The usual case is "Regular" used as the normal value of two axes (weight and width). Only one of them should be visible:

${statGlyphs(v)}`, nota: NOTA_MT };
G['monotype/STAT/elided_fallback_name'] = { titulo: 'STAT: fallback name', que: 'The name STAT uses when every other name is left out (elidedFallbackNameID) must exist and be the same as the style name (nameID 2).', pasos: compilador, nota: NOTA_MT };
G['monotype/STAT/fvar_axis_names'] = { titulo: 'Axis names differ between fvar and STAT', que: 'Each axis must have the same name in fvar and in STAT.', pasos: (v) => `Both names come from ${P(v).font} > **Axes** > the name of the axis, so they normally match. ${reexportar(v)}`, nota: NOTA_MT };
G['monotype/cmap/bmp_has_cmap_format4_subtable'] = { titulo: 'No format 4 cmap', que: 'A font with characters only up to U+FFFF must have a format 4 cmap subtable.', pasos: compilador };
G['monotype/cmap/recordings_and_subtables'] = { titulo: 'cmap records and formats', que: 'The cmap must have a Unicode record (platform 0 or 3) and each one in its format: 4 for the basic plane, 12 for the full repertoire.', pasos: compilador };
G['monotype/cmap/required_codepoints'] = {
  titulo: 'Control characters missing',
  que: 'Monotype asks for NULL (U+0000), CR (U+000D), the soft hyphen (U+00AD) and the zero width no-break space (U+FEFF) in the cmap.',
  pasos: (v) => `1. ${P(v).addGlyphs}: \`NULL\`, \`CR\`, \`softhyphen\` and \`uniFEFF\`.
2. Leave them empty. \`NULL\` and \`uniFEFF\` with width 0; \`CR\` with the width of the space; \`softhyphen\` as a component of \`hyphen\`.
3. Check in ${P(v).glyphInfo} that each one has its Unicode value.`,
  nota: 'The universal `soft_hyphen` check warns when U+00AD is there. Monotype asks for it: it is the exception.',
};
G['monotype/filename'] = { titulo: 'File name outside the Monotype rules', que: 'Short, simple file names, with the extension that matches the outlines inside (.otf for CFF, .ttf for TrueType).', pasos: (v) => `${P(v).exports} > the instance > ${P(v).params} > **fileName** (without the extension): letters, digits and hyphens only, e.g. \`Family-BoldItalic\`. In the variable font setting, the same parameter.`, nota: NOTA_MT };
G['monotype/gasp'] = { titulo: 'gasp table for Monotype', que: 'Monotype asks for a version 1 gasp table, with gray scale and symmetric smoothing in the small sizes.', pasos: (v) => `Only for hinted TrueType. ${P(v).font} > ${P(v).params} > **GASP Table**: set the two size thresholds as the message asks. Glyphs writes the gasp table only when the TTF is exported with hinting.`, nota: NOTA_MT };
G['monotype/legacy_kern_table'] = { titulo: 'TrueType without a kern table', que: 'Some programs (PowerPoint, notably) ignore GPOS kerning: Monotype asks static TTFs for the old kern table too.', pasos: (v) => `${P(v).exports} > each TrueType instance > ${P(v).params}: add **Export kern Table**. The old table has room for few pairs: Glyphs writes the ones that fit.`, nota: NOTA_MT };
G['monotype/name/mac_windows_match'] = { titulo: 'Mac and Windows names differ', que: 'If the font has Mac name records (platform 1), each one must say the same as its Windows record.', pasos: (v) => `Glyphs does not write Mac names unless asked. Either remove them (the **Export Mac Name Table Entries** parameter off, in ${P(v).font} > ${P(v).params}) or look for a **Name Table Entry** set by hand for platform 1 with another text.` };
G['monotype/name/style_in_family_name'] = { titulo: 'Style words inside the family name', que: 'nameID 1 must not contain "Regular". "Bold" and "Italic" may be there only if they are not in nameID 2 as well. "Book", "Ultra", "Normal" and "Roman" are old-fashioned and give a WARN.', pasos: nombresExport, nota: 'It breaks the style linking of Office. The usual cause is a Style Map Family Name written by hand.' };
G['monotype/table_alignment'] = { titulo: 'Tables not aligned to 4 bytes', que: 'Every table of the file must start at a multiple of 4 bytes.', pasos: compilador };
G['monotype/unnecessary_tables'] = { titulo: 'Tables that are not needed', que: 'Private tables of other tools and embedded bitmaps; in CFF fonts also gasp, cvt and kern.', pasos: (v) => `See which ones the message lists. If they come from another tool (FontForge, VTT), re-export from Glyphs. \`kern\` in an OTF comes from the **Export kern Table** parameter: remove it from the OTF instances.`, nota: NOTA_MT };
G['monotype/vertical_metrics_sane'] = { titulo: 'Vertical metrics that do not add up', que: 'Signs and zeros in typo, hhea and win; typoAscender − typoDescender at least one em; hhea equal to typo (with Use Typo Metrics on) or to win; win covering the tallest and the lowest point.', pasos: metricasVerticales, nota: 'The message says which of the conditions fails.' };
G['monotype/wrong_table_tags'] = { titulo: 'Misspelled or unknown table tags', que: 'A table whose tag is misspelled (`Cmap`, `cvt_`) is not read by anything.', pasos: (v) => `Glyphs does not produce them: they come from another tool or from a damaged file. ${reexportar(v)}` };

// ======================= Google Fonts: the font
G['googlefonts/STAT/axisregistry'] = {
  titulo: 'STAT names differ from the Google Fonts axis registry',
  que: 'Each name and value in STAT must be one of the registry: on wght, Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900.',
  pasos: (v) => `1. Name the instances with the registry's words and put them on the registry's values (**Axis Location**, or the coordinates if the font has none): SemiBold at 600, not "Semibold" or "Demi" at 620.
2. ${statGlyphs(v)}
3. For the other axes (wdth, opsz, slnt…) the names and values are in the registry linked in the text below.`,
  nota: 'Google rebuilds the STAT table of the families it publishes with its own tool (gftools), so in practice the names of the instances are what counts.',
};
G['googlefonts/STAT/compulsory_axis_values'] = { titulo: 'STAT values missing', que: 'STAT must list the registry values that fall inside each axis: a wght axis from 100 to 900 needs the nine weights.', pasos: (v) => `Glyphs writes one STAT value for each instance. Add the instances that are missing in ${P(v).exports} (all the weights between the two ends) and keep them active in the variable font.`, nota: NOTA_GF };
G['googlefonts/STAT/opsz_not_elided'] = { titulo: 'Optical size marked as elidable', que: 'The names of the opsz axis must always show: none of them may be elidable.', pasos: (v) => `${P(v).exports}: remove **Elidable STAT Axis Value Name** = \`opsz\` from the instance that has it.`, nota: NOTA_GF };
G['googlefonts/axisregistry/fvar_axis_defaults'] = { titulo: 'The default of an axis has no name in the registry', que: 'The place where the variable font starts must be a named value of each axis (wght 400 Regular, wdth 100 Normal…).', pasos: (v) => `${P(v).font} > ${P(v).params} > **Variable Font Origin**: choose a master that sits on named values (the Regular). If that master has odd coordinates, give it an **Axis Location** with the registry's value.`, nota: NOTA_GF };
G['googlefonts/axisregistry/fvar_axis_ranges'] = { titulo: 'Axis range outside the registry', que: 'Each axis must stay inside the limits the Google Fonts registry gives it (wght 1–1000, wdth 25–200…).', pasos: (v) => `Check the **Axis Location** of the masters at the two ends of the axis (${P(v).masters} > ${P(v).params}): those are the limits written in the font.`, nota: NOTA_GF };
G['googlefonts/canonical_filename'] = { titulo: 'File name', que: 'Static fonts: `Family-Style.ttf` (`Nunito-BoldItalic.ttf`). Variable fonts: the axes in square brackets, in alphabetical order (`Roboto[wdth,wght].ttf`, `Family-Italic[wght].ttf`).', pasos: (v) => `${P(v).exports} > each instance > ${P(v).params} > **fileName**, without the extension: \`Family-BoldItalic\`. In the variable font setting: \`Family[wght]\` or \`Family-Italic[wght]\`. No spaces.`, nota: NOTA_GF };
G['googlefonts/cjk_vertical_metrics'] = { titulo: 'CJK vertical metrics', que: 'CJK families have their own scheme at Google Fonts: typoAscender 0.88 em, typoDescender −0.12 em, typoLineGap 0, hhea equal to win, and Use Typo Metrics off.', pasos: (v) => `Only for CJK fonts. Set the parameters in ${P(v).masters} > ${P(v).params}, the same in all masters, following the specification linked in the text below.`, nota: NOTA_GF };
G['googlefonts/cjk_vertical_metrics_regressions'] = { titulo: 'CJK vertical metrics changed', que: 'Compares the vertical metrics with the ones of the same family already on Google Fonts.', pasos: (v) => `Only for CJK families that are already published. Keep the published values in ${P(v).masters} > ${P(v).params}.`, nota: NOTA_GF };
G['googlefonts/color_fonts'] = { titulo: 'Color font tables', que: 'A COLRv1 static font also needs an SVG table (Safari and Adobe apps do not read COLRv1). A COLRv0 font must not carry one.', pasos: (v) => `${P(v).exports} > the instance > ${P(v).params}: **Export COLR Table** and **Export SVG Table** decide which tables go out; **Color Layers to COLR** and **Color Layers to SVG** decide what they are built from. Google builds the pair with the tool named in the text below.`, nota: NOTA_GF };
G['googlefonts/family/italics_have_roman_counterparts'] = { titulo: 'Italic without its upright', que: 'Every italic style needs the upright of the same weight in the family (a Bold Italic without Bold fails).', pasos: (v) => `${P(v).exports}: add the upright instance that is missing, or remove the italic that has no partner.`, nota: NOTA_GF };
G['googlefonts/family/tnum_horizontal_metrics'] = { titulo: 'Tabular figures with different widths in the family', que: 'The tabular glyphs must have the same width in Regular, Italic, Bold and Bold Italic.', pasos: (v) => `1. Choose one width (the message gives the most common one).
2. Select the tabular glyphs (\`.tf\`, \`.tosf\`) and type that width in ${P(v).paletaInfo}.
3. Use the same number in all masters and in the italic file.` };
G['googlefonts/family_name_compliance'] = { titulo: 'Family name against the Google Fonts guide', que: 'No CamelCase ("FamilyName"), no abbreviations, no foundry initials, and only letters, digits and spaces.', pasos: (v) => `${P(v).font} > ${P(v).familyName}: write the name with spaces between the words and no abbreviations. The text below says how to ask for an exception.`, nota: NOTA_GF };
G['googlefonts/font_copyright'] = { titulo: 'Copyright notice format', que: 'The copyright must follow the Google Fonts pattern: `Copyright 2026 The Family Project Authors (https://github.com/user/repository)`.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Copyrights**: write it exactly with that pattern (year, "The … Project Authors" and the address of the repository in parentheses), in one line.`, nota: NOTA_GF };
G['googlefonts/font_names'] = {
  titulo: 'Names against the Google Fonts rules',
  que: 'Checks nameID 1, 2, 4, 6, 16 and 17 against the naming scheme of Google Fonts. The message shows a table with the current and the expected value of each one.',
  pasos: (v) => `1. Compare the two columns of the table in the message: the fix is in the rows where they differ.
2. Use only the style names Google Fonts supports: Thin, ExtraLight, Light, Regular, Medium, SemiBold, Bold, ExtraBold, Black, and the same with Italic. Written like that: \`SemiBold\`, not "Semi Bold" or "Demi".
3. ${nombresExport(v)}
4. In a variable font the names are those of the instance at the origin (**Variable Font Origin**), and the family name must not carry "VF" or "Variable".`,
  nota: 'Most failures come from a name written by hand in a property: removing it and letting Glyphs build the names from Family Name + Style Name + Style Linking is usually enough. ' + NOTA_GF,
};
G['googlefonts/fstype'] = { titulo: 'Embedding (fsType) is not Installable', que: 'Google Fonts asks for OS/2.fsType = 0, Installable embedding: no restrictions.', pasos: (v) => fsTypeGlyphs(v, '**Installable embedding** (no box ticked)'), nota: NOTA_GF };
G['googlefonts/fvar_instances'] = {
  titulo: 'Instances of the variable font',
  que: 'Google Fonts wants only the weight instances in the variable font: Thin to Black (plus Italic in the italic file), at 100–900, with every other axis at its default.',
  pasos: (v) => `1. ${P(v).exports}: leave active in the variable font only the instances named after a weight. Instances of other axes (Condensed, Display…) must not go into the variable font.
2. Name them as Google Fonts does (\`ExtraLight\`, \`SemiBold\`, \`ExtraBold Italic\`) and put each one on its value: 100, 200 … 900 on the weight axis (**Axis Location** if the coordinates are others).
3. Re-export. The message shows a table with what it found and what it expects.`,
  nota: NOTA_GF,
};
G['googlefonts/gasp'] = { titulo: 'gasp table', que: 'TrueType fonts must have a gasp table with one range for all sizes (up to 65535) and every flag on.', pasos: (v) => `Glyphs writes the gasp table when the TTF goes out hinted: export with **Autohint** (ttfautohint) and it comes out with that single range. The ranges can also be set in ${P(v).font} > ${P(v).params} > **GASP Table**. For unhinted fonts, Google adds the table after exporting, with its own tool (gftools).`, nota: 'It does not apply to OTF. ' + NOTA_GF };
G['googlefonts/glyph_coverage'] = { titulo: 'Google Fonts minimum character set is missing', que: 'Google Fonts asks for at least the characters of its "GF Latin Core" set. The message lists the missing ones.', pasos: (v) => `1. Copy the names from the list.
2. ${P(v).addGlyphs}: paste them and click **Generate**.
3. Draw them; the composites are built by Glyphs.
4. Re-export.`, nota: NOTA_GF };
G['googlefonts/glyphsets/shape_languages'] = {
  titulo: 'Languages that do not shape well',
  que: 'For the languages the font seems to cover, it sets test words and checks that accents attach, that nothing is missing and that the local forms are there.',
  pasos: (v) => `The message names the language and what failed:
- **A mark that does not attach**: the base glyph or the mark has no anchor. Select them and use ${P(v).anchors}; then ${P(v).features} > **Update** so the mark feature is rebuilt.
- **A missing character**: ${P(v).addGlyphs}.
- **A local form** (Romanian Ș Ț, Dutch IJ, Catalan punt volat…): add the glyph (\`.loclXXX\` where it applies) and update the features, so Glyphs writes \`locl\`.`,
  nota: 'It reports many languages at once; the ones outside the scope of the font can be left. ' + NOTA_GF,
};
G['googlefonts/has_ttfautohint_params'] = { titulo: 'ttfautohint settings not stored in the font', que: 'A TTF hinted with ttfautohint must keep the settings it was hinted with in its version string, so the hinting can be repeated.', pasos: (v) => `${P(v).exports} > the instance > ${P(v).params} > **TTFAutohint options**: remove \`--no-info\` (in the options sheet, the box that leaves the ttfautohint info out). Re-export.`, nota: NOTA_GF };
G['googlefonts/meta/script_lang_tags'] = { titulo: 'No script and language tags (meta table)', que: 'The meta table tells which scripts and languages the font was designed for (dlng) and which it supports (slng).', pasos: (v) => `${P(v).font} > ${P(v).params} > **meta Table**: add a \`dlng\` and an \`slng\` entry with the tags, separated by commas (\`Latn\` for a Latin font; \`Latn, Cyrl\` if it also has Cyrillic).`, nota: 'It is a WARN. ' + NOTA_GF };
G['googlefonts/name/description_max_length'] = { titulo: 'Description longer than 200 characters', que: 'The description (nameID 10) must not go beyond 200 characters.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Descriptions**: shorten it. If the text is really a copyright or a license, move it to its own property.`, nota: NOTA_GF };
G['googlefonts/name/familyname_first_char'] = { titulo: 'Family name starts with a digit', que: 'Windows programs often do not list families whose name starts with a number.', pasos: (v) => `${P(v).font} > ${P(v).familyName}: start it with a letter ("Seven Sans", not "7 Sans").` };
G['googlefonts/name/illegal_particles'] = { titulo: '"VF" or a version number in the family name', que: 'The family name must not carry "VF" or a version ("v2", "V1.0").', pasos: (v) => `${P(v).font} > ${P(v).familyName}, and the family name of the variable font setting in ${P(v).exports}: remove the particle. The variable font uses the same family name as the static fonts.`, nota: 'Foundries that sell static and variable fonts side by side do add "VF" or "Variable", so both can be installed at once. ' + NOTA_GF };
G['googlefonts/name/license'] = { titulo: 'License text (nameID 13)', que: 'The license description must be the standard sentence of the license that ships with the family (OFL, Apache or UFL).', pasos: (v) => `${P(v).font} > ${P(v).props} > **Licenses**. For the OFL: \`This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org\``, nota: NOTA_GF };
G['googlefonts/name/license_url'] = { titulo: 'License URL (nameID 14)', que: 'The license URL must be the one that goes with the license text of nameID 13.', pasos: (v) => `${P(v).font} > ${P(v).props} > **License URL**. For the OFL: \`https://openfontlicense.org\``, nota: NOTA_GF };
G['googlefonts/name/line_breaks'] = { titulo: 'Line breaks in the name table', que: 'No entry of the name table may have line breaks.', pasos: (v) => `${P(v).font} > ${P(v).props}: look at the property the message names (usually **Copyrights**, **Licenses** or **Descriptions**) and leave the text in one line.`, nota: NOTA_GF };
G['googlefonts/name/mandatory_entries'] = { titulo: 'Mandatory name entries missing', que: 'Asks for family name, style name, full name, designer and PostScript name; and the typographic family and style names (nameID 16/17) in the styles that are not Regular, Italic, Bold or Bold Italic.', pasos: (v) => `${nombresExport(v)}

The designer is ${P(v).font} > ${P(v).props} > **Designers**.` };
G['googlefonts/name/rfn'] = { titulo: '"Reserved Font Name" in the name table', que: 'Google Fonts does not accept the Reserved Font Name clause of the OFL.', pasos: (v) => `${P(v).font} > ${P(v).props}: remove the sentence "with Reserved Font Name …" from **Copyrights** (and from **Licenses**, if it is there).`, nota: NOTA_GF };
G['googlefonts/name/version_format'] = { titulo: 'Version format', que: 'The version string must be "Version X.Y", with a number of 1.000 or more.', pasos: (v) => `Set the version ${P(v).version}: 1.000 or more. If there is a **versionString** parameter, it must start with \`Version %d.%03d\`.`, nota: NOTA_GF };
G['googlefonts/no_oblique_bit'] = { titulo: 'Oblique bit set', que: 'Google Fonts does not want the OBLIQUE bit of OS/2.fsSelection: slanted styles are treated as italics.', pasos: (v) => `Name the style **Italic** (not "Oblique") and mark it as Italic in ${P(v).styleLinking}. If the bit comes from a tool used after exporting, re-export from Glyphs.`, nota: NOTA_GF };
G['googlefonts/old_ttfautohint'] = { titulo: 'Hinted with an old ttfautohint', que: 'Compares the ttfautohint version written in the font with the latest one.', pasos: (v) => `Glyphs brings its own ttfautohint: update ${P(v).nombre}. To use a newer one than the app has, **TTFAutohint binary path** in ${P(v).exports} > ${P(v).params}.`, nota: 'It is informative.' };
G['googlefonts/parametric_axes_hidden'] = { titulo: 'Parametric axes are visible', que: 'The parametric axes (XOPQ, YOPQ, XTRA, YTAS, YTDE, YTFI, YTLC, YTUC, XTFI) are not for the end user: they must be hidden.', pasos: (v) => `${P(v).font} > **Axes**: tick **Hidden** on each of those axes. Re-export.` };
G['googlefonts/render_own_name'] = { titulo: 'The font cannot write its own name', que: 'The Regular must have the glyphs to set its own family name.', pasos: (v) => `Add the characters that are missing (${P(v).addGlyphs}), or change the family name. It happens in fonts with only capitals, or with a name that has a digit or an accent the font lacks.` };
G['googlefonts/separator_glyphs'] = { titulo: 'Line and paragraph separators missing', que: 'U+2028 (line separator) and U+2029 (paragraph separator) must be in the font, or some programs show an empty box.', pasos: (v) => `${P(v).addGlyphs}: \`uni2028\` and \`uni2029\`. Leave them empty.`, nota: NOTA_GF };
G['googlefonts/tofu'] = { titulo: 'Missing characters in the sample texts', que: 'For each language Google Fonts considers supported, the font must set that language\'s sample text without empty boxes.', pasos: (v) => `The message lists the characters. Add them with ${P(v).addGlyphs}; if the language is outside the scope of the font, the fix is in the language list of METADATA.pb.`, nota: NOTA_GF };
G['googlefonts/unitsperem'] = { titulo: 'Units per em for Google Fonts', que: 'Google Fonts prefers 1000 (also 2000 or 2048). Above 4000 the files grow for no reason.', pasos: (v) => `${P(v).font} > **Units per Em**. Changing it with the scale option scales the whole drawing.`, nota: NOTA_GF };
G['googlefonts/use_typo_metrics'] = { titulo: 'Use Typo Metrics is off', que: 'All fonts must have bit 7 of OS/2.fsSelection on, so every program takes the line spacing from the typo values.', pasos: (v) => `${P(v).font} > ${P(v).params}: add **Use Typo Metrics** and leave it on. Check that no instance turns it off.

${metricasVerticales(v)}`, nota: 'It does not apply to CJK fonts.' };
G['googlefonts/varfont/has_HVAR'] = { titulo: 'Variable font without HVAR', que: 'Without the HVAR table, programs have to work out the widths of every glyph at each size, which is slow.', pasos: compilador };
G['googlefonts/varfont/slnt_needs_italic'] = { titulo: 'Slant axis without an italic file', que: 'Google Docs, Sheets and Slides do not use the slnt axis to get the italic: the family also needs a separate Italic file.', pasos: (v) => `Export the italic as its own variable font: a second variable font setting in ${P(v).exports} (or a second .glyphs file) fixed at the slanted end of the axis, named Italic.`, nota: NOTA_GF };
G['googlefonts/vendor_id'] = { titulo: 'Vendor ID', que: 'OS/2.achVendID must be the four-character ID of the foundry, registered with Microsoft; not empty and not the default of a tool (UKWN, PfEd…).', pasos: (v) => `${P(v).font} > ${P(v).params} > **vendorID**: your four characters. The text below links to the list and to the form to register one.`, nota: 'It is a WARN.' };
G['googlefonts/version_bump'] = { titulo: 'The version did not go up', que: 'The version must be higher than the one of the same family on Google Fonts.', pasos: (v) => `Raise the version ${P(v).version}.`, nota: 'It only applies to families that are already on Google Fonts.' };
G['googlefonts/vertical_metrics'] = { titulo: 'Vertical metrics against the Google Fonts scheme', que: 'Line gaps at 0, typo equal to hhea, and hhea ascender + descender between 120 % and 200 % of the em.', pasos: metricasGF, nota: NOTA_GF };
G['googlefonts/vertical_metrics_regressions'] = { titulo: 'Vertical metrics changed since the published version', que: 'Compares the vertical metrics with the Regular of the same family on Google Fonts: the line spacing must not change for those who already use it.', pasos: (v) => `Keep the published values of \`typoAscender\`, \`typoDescender\`, \`hheaAscender\`, \`hheaDescender\`, \`winAscent\` and \`winDescent\` in ${P(v).masters} > ${P(v).params}. The message gives the numbers.`, nota: 'It only applies to families that are already on Google Fonts.' };
G['googlefonts/weightclass'] = { titulo: 'usWeightClass does not match the weight name (Google Fonts)', que: 'Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900. In static OTF, Thin must be 250 and ExtraLight 275; in static TTF both are accepted.', pasos: pesoGlyphs, nota: 'Below 250, static OTF fonts can look blurry in old Windows programs. The original text mentions a `weightClass` parameter: it is from Glyphs 2 and no longer exists in Glyphs 3 or 4.' };

// ======================= Google Fonts: files of the repository (not the font)
G['googlefonts/article/images'] = { titulo: 'Article images', que: 'Size and resolution of the images of the article, and that the article has text and at least one image.', pasos: (v) => repoGF('ARTICLE.en_us.html', 'Make the images lighter or smaller, as the message asks.'), nota: NOTA_GF };
G['googlefonts/description/eof_linebreak'] = { titulo: 'Description: no line break at the end', que: 'DESCRIPTION.en_us.html must end with a line break.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Open it in a text editor and add an empty line at the end.'), nota: NOTA_GF };
G['googlefonts/description/git_url'] = { titulo: 'Description: no link to the repository', que: 'The description must link to the repository where the sources of the font are.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Add a link to the repository (GitHub or similar).'), nota: NOTA_GF };
G['googlefonts/description/has_article'] = { titulo: 'Description and article', que: 'A family has a description or an article, not both (except the Noto fonts).', pasos: (v) => `This check does not look at the font: it looks at the family folder of the google/fonts repository. There is nothing to change in Glyphs.

Keep only one of the two files: \`DESCRIPTION.en_us.html\` or \`ARTICLE.en_us.html\`.`, nota: NOTA_GF };
G['googlefonts/description/has_unsupported_elements'] = { titulo: 'Description: HTML that is not supported', que: 'The Google Fonts site does not show some HTML elements.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Remove the elements the message lists.'), nota: NOTA_GF };
G['googlefonts/description/min_length'] = { titulo: 'Description too short', que: 'The description must have more than 200 bytes.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Write a few sentences about the family.'), nota: NOTA_GF };
G['googlefonts/description/no_free_word'] = { titulo: 'Description: the word "free"', que: 'Every Google Font is free, so the description must not say it.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Remove the word.'), nota: NOTA_GF };
G['googlefonts/description/urls'] = { titulo: 'Description: links with http(s)', que: 'The visible text of a link must not start with http:// or https://.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Leave the prefix in the address of the link, and take it out of its visible text.'), nota: NOTA_GF };
G['googlefonts/description/valid_html'] = { titulo: 'Description: broken HTML', que: 'The description must be a well-formed piece of HTML.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Fix the tags the message points at.'), nota: NOTA_GF };
G['googlefonts/family/file_size'] = { titulo: 'The family is too big', que: 'Google Fonts rejects families whose files add up to more than 25 MB.', pasos: (v) => `Lighten the files (see \`file_size\`), or deliver the variable font without the static ones.`, nota: NOTA_GF };
G['googlefonts/family/has_license'] = { titulo: 'No license file', que: 'The folder of the family must have an OFL.txt or a LICENSE.txt.', pasos: (v) => repoGF('OFL.txt', 'Add the license file to the folder.'), nota: NOTA_GF };
G['googlefonts/license/OFL_body_text'] = { titulo: 'OFL text changed', que: 'The body of OFL.txt must be the original text of the license, complete.', pasos: (v) => repoGF('OFL.txt', 'Copy the text again from openfontlicense.org and keep only your copyright line at the top.'), nota: NOTA_GF };
G['googlefonts/license/OFL_copyright'] = { titulo: 'OFL: first line', que: 'The first line of OFL.txt must be the copyright, with the Google Fonts pattern: `Copyright 2026 The Family Project Authors (https://github.com/user/repository)`.', pasos: (v) => repoGF('OFL.txt', 'Write the first line with that pattern. It must be the same text as the copyright of the font (see `googlefonts/font_copyright`).'), nota: NOTA_GF };
G['googlefonts/metadata/axes'] = { titulo: 'METADATA: axes', que: 'The axes listed in METADATA.pb must be registered and inside the limits of the axis registry.', pasos: (v) => repoGF('METADATA.pb', 'Fix the `axes` entries so they match the font. If the font is the one out of range, see `googlefonts/axisregistry/fvar_axis_ranges`.'), nota: NOTA_GF };
G['googlefonts/metadata/can_render_samples'] = { titulo: 'METADATA: sample texts that cannot be set', que: 'The font must have the characters of the sample texts declared in METADATA.pb.', pasos: (v) => `Add the characters that are missing with ${P(v).addGlyphs}, or take that language out of METADATA.pb.`, nota: NOTA_GF };
G['googlefonts/metadata/category'] = { titulo: 'METADATA: category', que: 'The category must be MONOSPACE, SANS_SERIF, SERIF, DISPLAY or HANDWRITING.', pasos: (v) => repoGF('METADATA.pb', 'Fix the `category` field.'), nota: NOTA_GF };
G['googlefonts/metadata/consistent_repo_urls'] = { titulo: 'METADATA: two different repository addresses', que: 'The address in the copyright and the one in `repository_url` must be the same.', pasos: (v) => repoGF('METADATA.pb', 'Make the two addresses match (and the copyright of the font with them).'), nota: NOTA_GF };
G['googlefonts/metadata/consistent_with_fonts'] = { titulo: 'METADATA does not match the fonts', que: 'File names, style names, full names and PostScript names in METADATA.pb must be the ones of the font files.', pasos: (v) => repoGF('METADATA.pb', 'Generate it again from the final fonts (Google does it with gftools), or fix the fields the message names.'), nota: NOTA_GF };
G['googlefonts/metadata/copyright'] = { titulo: 'METADATA: copyright differs between fonts', que: 'The copyright field must be the same for every font of the family.', pasos: (v) => repoGF('METADATA.pb', 'Use the same copyright in all the `fonts` entries; it must be the one of the font files.'), nota: NOTA_GF };
G['googlefonts/metadata/escaped_strings'] = { titulo: 'METADATA: escaped characters', que: 'Names with accents must be written as they are ("Julián"), not with codes ("Juli\\303\\241n").', pasos: (v) => repoGF('METADATA.pb', 'Write the text with its real characters.'), nota: NOTA_GF };
G['googlefonts/metadata/family_directory_name'] = { titulo: 'Folder name', que: 'The folder of the family is its name in lowercase and without spaces ("Family Sans" → `familysans`).', pasos: (v) => repoGF('METADATA.pb', 'Rename the folder.'), nota: NOTA_GF };
G['googlefonts/metadata/familyname'] = { titulo: 'METADATA: family name differs between fonts', que: 'The family name must be the same in every `fonts` entry.', pasos: (v) => repoGF('METADATA.pb', 'Use the same name in all the entries.'), nota: NOTA_GF };
G['googlefonts/metadata/has_regular'] = { titulo: 'METADATA: no Regular', que: 'Google Fonts expects every family to have a Regular style.', pasos: (v) => `If the family has no Regular, add the instance in ${P(v).exports} (weight 400) and generate METADATA.pb again.`, nota: NOTA_GF };
G['googlefonts/metadata/license'] = { titulo: 'METADATA: license', que: 'The license field must be OFL, APACHE2 or UFL, and match the license file in the folder.', pasos: (v) => repoGF('METADATA.pb', 'Fix the `license` field (OFL.txt → "OFL").'), nota: NOTA_GF };
G['googlefonts/metadata/primary_script'] = { titulo: 'METADATA: primary script', que: 'Guesses the main script of the font by counting its glyphs and compares it with METADATA.pb.', pasos: (v) => repoGF('METADATA.pb', 'Set `primary_script` if the font is not Latin. It is a guess: read it with care.'), nota: NOTA_GF };
G['googlefonts/metadata/regular_is_400'] = { titulo: 'METADATA: Regular is not 400', que: 'The Regular must have weight 400.', pasos: (v) => `In the font: ${P(v).exports} > Regular > **Weight Class** = 400. Then generate METADATA.pb again.`, nota: NOTA_GF };
G['googlefonts/metadata/reserved_font_name'] = { titulo: 'METADATA: "Reserved Font Name"', que: 'The copyright in METADATA.pb must not carry the Reserved Font Name clause.', pasos: (v) => repoGF('METADATA.pb', 'Remove the clause there and in the font (see `googlefonts/name/rfn`).'), nota: NOTA_GF };
G['googlefonts/metadata/subsets_correct'] = { titulo: 'METADATA: subsets', que: 'The subsets must be the ones the font really covers, in alphabetical order, always with `menu` and `latin`.', pasos: (v) => repoGF('METADATA.pb', 'Fix the `subsets` list as the message says.'), nota: NOTA_GF };
G['googlefonts/metadata/unreachable_subsetting'] = { titulo: 'Characters outside every subset', que: 'Google Fonts serves the font cut in subsets. A character that is in none of the declared ones never reaches the user.', pasos: (v) => `Informative in most cases. If the characters matter, add their subset to METADATA.pb; if they are leftovers, remove their Unicode value or the glyph in ${P(v).glyphInfo}.`, nota: NOTA_GF };
G['googlefonts/metadata/valid_nameid25'] = { titulo: 'Italic variable font: nameID 25', que: 'In an italic variable font, the Variations PostScript Name Prefix (nameID 25) must end in "Italic", so InDesign does not mix it up with the upright.', pasos: (v) => `${P(v).exports} > the variable font setting > ${P(v).props}: add **Variable PostScript Name Prefix** with the family name and "Italic", without spaces: \`FamilyItalic\`.`, nota: NOTA_GF };
G['googlefonts/metadata/valid_primary_script_language'] = { titulo: 'METADATA: script or language not valid', que: '`primary_script` must be a script code ("Latn", "Arab") and `primary_language` a language of the Google Fonts list ("en_Latn").', pasos: (v) => repoGF('METADATA.pb', 'Fix the two fields.'), nota: NOTA_GF };
G['googlefonts/metadata/validate'] = { titulo: 'METADATA cannot be read', que: 'METADATA.pb is malformed.', pasos: (v) => repoGF('METADATA.pb', 'Fix the line the message points at, or generate the file again.'), nota: NOTA_GF };
G['googlefonts/metadata/weightclass'] = { titulo: 'METADATA: weights', que: 'The weight of each entry must be the usWeightClass of its font. For a variable font: 400 if the axis includes it, or the nearest value.', pasos: (v) => repoGF('METADATA.pb', 'Fix the `weight` fields. If the wrong one is the font, see `googlefonts/weightclass`.'), nota: NOTA_GF };
G['googlefonts/repo/ascii_filenames'] = { titulo: 'File names with non-ASCII characters', que: 'Every file of the folder must have a name with plain ASCII characters.', pasos: (v) => `Rename the files without accents or symbols. For the fonts: **fileName** in ${P(v).exports} > ${P(v).params}.`, nota: NOTA_GF };
G['googlefonts/repo/dirname_matches_nameid_1'] = { titulo: 'Folder name differs from the family name', que: 'The folder must be called like the family name of the Regular (nameID 1), in lowercase and without spaces or hyphens.', pasos: (v) => `This check does not look at the font: it looks at the family folder of the google/fonts repository. There is nothing to change in Glyphs.

Rename the folder.`, nota: NOTA_GF };
G['googlefonts/repo/vf_has_static_fonts'] = { titulo: 'Folder of static fonts', que: 'Next to a variable font, a `static/` folder is only accepted if those fonts are hinted by hand.', pasos: (v) => `This check does not look at the font: it looks at the family folder of the google/fonts repository. There is nothing to change in Glyphs.

Remove the \`static/\` folder if the static fonts are not hinted by hand.`, nota: NOTA_GF };

// ---------------------------------------------------------------- engine problems
export const PROBLEMAS_MOTOR = {
  'opentype/family/unique_names': {
    codes: ['invalid-config'],
    texto: '**Corrected result.** FontSpector\'s official engine (1.6) always returns a false FAIL (`invalid-config`) because this check is missing its default configuration. What you see here is the same check, with the same algorithm, run with the configuration FontSpector documents: unique nameIDs 3, 4, 6 and 25, and the pairs 1+2, 16+17 and 21+22. If a new version of the engine fixes it, the engine\'s own result is used directly.',
  },
};

// ---------------------------------------------------------------- API
export function guiaPara(id, codes = []) {
  const e = G[id];
  if (!e) return null;
  const out = { titulo: e.titulo, que: e.que, nota: e.nota, g3: e.pasos('g3'), g4: e.pasos('g4') };
  out.porCodigo = Object.entries(e.codigos || {}).filter(([c]) => codes.includes(c))
    .map(([code, x]) => ({ code, titulo: x.titulo, g3: x.pasos('g3'), g4: x.pasos('g4') }));
  return out;
}
export const CHEQUEOS_CON_GUIA = Object.keys(G);
