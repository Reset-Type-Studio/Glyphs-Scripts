// Guía: cómo arreglar cada chequeo en Glyphs 3 y Glyphs 4.
//
// Cada entrada tiene:
//   titulo   título en castellano
//   que      qué mide, en una línea
//   pasos    (v) => markdown con los pasos; v es 'g3' o 'g4'
//   nota     cuándo se puede ignorar / contexto TN (opcional)
//   codigos  { codigo: { titulo, pasos } } para mensajes concretos (opcional)
// Las rutas de menú y nombres que cambian entre versiones viven en UI[v], así se corrigen en un solo lugar.

// Nombres verificados contra los bundles de Glyphs 3.5.1 y Glyphs 4.1.1
// (GSFontInfo*DefaultParameters.plist / GSInfo*DefaultParameters.plist y custom*Parameters.plist).
const UI = {
  g3: {
    nombre: 'Glyphs 3',
    font: '**Font Info > Font**',
    masters: '**Font Info > Masters**',
    exports: '**Font Info > Exports**',
    features: '**Font Info > Features**',
    other: '**Font Info > Other**',
    props: 'la sección **General** (botón **+** para agregar propiedades)',
    params: 'la sección **Custom Parameters** (botón **+**)',
    exportar: '**File > Export…** (⌘E)',
    glyphInfo: '**Edit > Info for Selection** (o el recuadro de info abajo a la izquierda de la vista de fuente)',
    updateInfo: '**Glyph > Update Glyph Info**',
    addGlyphs: '**Glyph > Add Glyphs…** (⌃⌘G)',
    anchors: '**Glyph > Set Anchors** (⌘U)',
    tidyUp: '**Path > Tidy up Paths**',
    decompose: '**Glyph > Decompose Components**',
    filtros: 'menú **Filter**',
    paletaInfo: 'la paleta de info del glifo (ancho y sidebearings)',
    // propiedades de nombres (General)
    familyName: '**Family Name** (y **Localized Family Names**)',
    styleLinking: 'la sección **Style Linking** del export ("This instance is the Bold/Italic of …")',
    psName: '**Font Name**',
    fullName: '**Full Names**',
    smFam: '**Style Map Family Names**',
    smStyle: '**Style Map Style Names**',
    typoFam: '**Typographic Family Names**',
    version: 'en ${font} > **Version**; por export, los parámetros **versionMajor** / **versionMinor**',
    extraContornos: '',
  },
  g4: {
    nombre: 'Glyphs 4',
    font: '**Font Info > Font**',
    masters: '**Font Info > Masters**',
    exports: '**Font Info > Exports**',
    features: '**Font Info > Features**',
    other: '**Font Info > Document**',
    props: 'la sección **General** (botón **+** para agregar propiedades)',
    params: 'la sección **Custom Parameters** (botón **+**)',
    exportar: '**File > Export…** (⌘E)',
    glyphInfo: 'la barra lateral izquierda de la vista de fuente (Glyph Details) o **Edit > Info for Selection**',
    updateInfo: '**Glyph > Update Glyph Info**',
    addGlyphs: '**Glyph > Add Glyphs…** (⌃⌘G)',
    anchors: '**Glyph > Set Anchors** (⌘U)',
    tidyUp: '**Path > Tidy up Paths**',
    decompose: '**Glyph > Decompose Components**',
    filtros: 'menú **Filter** (en Glyphs 4 suma **Simplify**)',
    paletaInfo: 'la paleta de info del glifo (ancho y sidebearings)',
    familyName: '**Family Name** (una sola propiedad, localizable)',
    styleLinking: 'la fila **Style Linking** dentro de **General** del export',
    psName: '**PostScript Name**',
    fullName: '**Full Name**',
    smFam: '**Style Map Family Name**',
    smStyle: '**Style Map Style Name**',
    typoFam: '**Typographic Family Name**',
    version: 'en ${font} > **Version**; por export, la propiedad **Version** (los parámetros versionMajor/versionMinor ya no existen)',
    extraContornos: ' Glyphs 4 además marca en violeta las formas duplicadas y los segmentos repetidos.',
  },
};
for (const v of Object.values(UI)) v.version = v.version.replace('${font}', v.font);

// ---------------------------------------------------------------- bloques que se repiten
const P = (v) => UI[v];

const metricasVerticales = (v) => `Esquema que pide Type Network (y que pasa todos los chequeos de métricas):

1. **Use Typo Metrics** viene activado por defecto. Revisá en ${P(v).font} > ${P(v).params} que no haya un **Use Typo Metrics** apagado (y tampoco en los exports).
2. En ${P(v).masters}, en **cada master**, ${P(v).params}, con **los mismos números en todos los masters**:
   - \`typoAscender\` = \`hheaAscender\` (p. ej. la altura de las mayúsculas acentuadas más alta, Å/Ǻ)
   - \`typoDescender\` = \`hheaDescender\` (valor negativo, p. ej. el descendente más bajo)
   - \`typoLineGap\` = \`hheaLineGap\` = **0**
   - \`winAscent\` = el punto más alto de **toda la familia** (yMax) · \`winDescent\` = el más bajo, **en positivo** (|yMin|)
3. Si querés más interlineado, sumalo a \`typoAscender\`/\`hheaAscender\` y \`typoDescender\`/\`hheaDescender\`, nunca al lineGap.
4. Reexportá **toda la familia** (estáticas y variable) con los mismos valores.${v === 'g4' ? '\n\nEl tutorial oficial de Glyphs 4 dice que estos parámetros también se pueden poner una sola vez en Font > Custom Parameters. Por master funciona seguro en las dos versiones.' : ''}`;

const nombresExport = (v) => `En ${P(v).exports}, seleccioná cada export y revisá:
- **Style Name**. Para RIBBI: *Regular, Italic, Bold, Bold Italic*.
- ${P(v).styleLinking}: marcá *Bold* y/o *Italic* solo en los estilos que de verdad lo son, y vinculalos al estilo base (Bold → Regular, Bold Italic → Italic).
- Nombres especiales en ${P(v).props}: ${P(v).smFam} / ${P(v).smStyle} (nameID 1/2), ${P(v).typoFam} (16), ${P(v).fullName} (4), ${P(v).psName} (6).

Glyphs arma los nameID 1/2/4/6/16/17 a partir de ${P(v).familyName} (${P(v).font}) + **Style Name** + Style Linking. Con esos tres bien puestos, normalmente todo sale solo; las propiedades sueltas son para casos especiales.`;

const anguloRecto = (v) => `Para una **romana con ángulo de diseño**, agregá a cada export, o al Variable Font Setting, en ${P(v).params}, el parámetro **italicAngle** con valor \`0\` (o \`latin: 0\`). Pisa el Italic Angle del master solo al exportar: el dibujo y las guías inclinadas quedan iguales, y el binario sale como recto (post.italicAngle, caret y CFF). La ayuda de Glyphs lo recomienda justamente para "upright fonts with an angle other than 0°".`;

const reexportar = (v) => `Reexportá con ${P(v).exportar}. Si el problema sigue, es del exportador: actualizá ${P(v).nombre} a la última versión y probá de nuevo. Si persiste, mandá el archivo al foro de Glyphs con el mensaje del chequeo.`;

const compilador = (v) => `Este chequeo mira la estructura binaria que arma el exportador; en el archivo .glyphs no hay nada que tocar.

${reexportar(v)}`;

const contornos = (v, extra = '') => `1. Abrí los glifos de la lista: copiá los nombres del mensaje, abrí una pestaña nueva y pegalos como texto (\`/a/b/c\`), o buscalos en la vista de fuente.
2. ${extra || 'Revisá los puntos señalados y corregí a mano.'}
3. Herramientas útiles: ${P(v).tidyUp}, **Path > Add Extremes** y, en ${P(v).filtros}, los filtros de limpieza.${P(v).extraContornos}
4. Revisá todos los masters (y las capas intermedias/brace).`;

const verLista = 'La lista de glifos afectados está en el mensaje de arriba.';

// ---------------------------------------------------------------- guía por chequeo
const G = {};

// ======================= Type Network (port de FontBakery)
G['typenetwork/composite_glyphs'] = {
  titulo: 'TTF con pocos glifos compuestos',
  que: 'En TTF, TN recomienda que los acentuados y similares sean componentes (referencias), no contornos copiados: pesa menos.',
  pasos: (v) => `1. Seleccioná los glifos acentuados que estén dibujados como contornos sueltos.
2. Para rearmarlos como componentes: **Glyph > Create Composite** (o borrá el contenido y usá ${P(v).updateInfo}; Glyphs los reconstruye con componentes si existe la "receta" en Glyph Info).
3. Al exportar, **no** marques que descomponga: revisá que en el export no haya un parámetro **Decompose Components**.
4. ${P(v).exportar} > formato **TrueType** (o \`Save as TrueType\` en el export).`,
  nota: 'Es WARN: TN lo recomienda pero no rechaza la fuente. Solo corre en TTF.',
};
G['typenetwork/family/duplicated_names'] = {
  titulo: 'Nombres completos repetidos en la familia',
  que: 'Dos archivos de la familia tienen el mismo nombre completo (nameID 4). Los programas muestran uno solo.',
  pasos: (v) => `1. Fijate en el mensaje qué nombres están repetidos.
2. ${nombresExport(v)}
3. Típico: dos exports con el mismo **Style Name**, o el mismo ${P(v).fullName} puesto a mano en dos exports.`,
  nota: 'El chequeo original de FontBakery no reporta PostScript names duplicados aunque los encuentre (es un error del chequeo). Mirá también `opentype/family/unique_names`.',
};
G['typenetwork/family/equal_numbers_of_glyphs'] = {
  titulo: 'Distinta cantidad de glifos entre estilos',
  que: 'Todas las romanas deberían tener la misma cantidad de glifos (y todas las itálicas entre sí).',
  pasos: (v) => `1. Mirá en el mensaje qué archivo tiene más glifos y cuáles menos.
2. Buscá parámetros por export que quiten glifos: en ${P(v).exports}, ${P(v).params}, revisá **Remove Glyphs**, **Keep Glyphs** o **Export Glyphs**.
3. Revisá glifos con **Export** desactivado solo en algunos masters o capas especiales (brace/bracket) que generan glifos de más.
4. Reexportá y compará.`,
  nota: 'FontBakery decide qué es "itálica" por fsSelection, macStyle, el nombre completo **o el italicAngle**: si tus romanas tienen ángulo (oblicua de diseño), las cuenta como itálicas.',
};
G['typenetwork/family/tnum_horizontal_metrics'] = {
  titulo: 'Cifras tabulares con anchos distintos',
  que: 'Todos los glifos tabulares (.tf, .tnum, .tosf…) deben tener el mismo ancho en toda la familia, para que las columnas no se muevan al cambiar de peso.',
  pasos: (v) => `1. Elegí un ancho único (el más común lo dice el mensaje).
2. Seleccioná todos los glifos \`.tf\` / \`.tnum\` / \`.tosf\` (buscá "tf" en la vista de fuente).
3. En ${P(v).paletaInfo}, con todos seleccionados, escribí el ancho en el campo **width** (se aplica a todos).
4. Hacelo en **todos los masters** con el **mismo número**. Para el centrado óptico usá sidebearings con métricas tipo \`=|\` o la herramienta de centrar.
5. Si tenés signos tabulares (p. ej. \`period.tf\`, \`comma.tf\`) a la mitad del ancho a propósito, el chequeo lo informa como INFO, no es error.`,
};
G['typenetwork/family/valid_strikeout'] = {
  titulo: 'Tachado sin grosor',
  que: 'OS/2.yStrikeoutSize está en 0: en Figma el tachado no se ve.',
  pasos: (v) => `1. ${P(v).masters} > cada master > ${P(v).params}: agregá **strikeoutSize** (grosor, p. ej. igual al de la raya o el guion) y **strikeoutPosition** (altura, p. ej. la mitad de la x-height más un poco).
2. Usá valores parecidos en todos los masters.
3. Reexportá.`,
};
G['typenetwork/family/valid_underline'] = {
  titulo: 'Subrayado sin grosor',
  que: 'post.underlineThickness está en 0: en Figma el subrayado no se ve.',
  pasos: (v) => `1. ${P(v).masters} > **cada master** > ${P(v).params}: agregá **underlineThickness** (p. ej. 50–80 unidades) y **underlinePosition** (negativo, p. ej. −100).
2. Usá **el mismo grosor en todos los masters**: \`opentype/family/underline_thickness\` pide el mismo valor en toda la familia.
3. Reexportá.`,
};
G['typenetwork/font_is_centered_vertically'] = {
  titulo: 'La fuente no queda centrada verticalmente en la web',
  que: 'Compara el espacio sobre la altura de mayúsculas (hhea ascender − cap height) con el de debajo de la línea de base (hhea descender). Si difieren mucho, en botones y cajas web el texto queda corrido.',
  pasos: (v) => `1. Mirá en el mensaje los dos valores (arriba de la cap height y abajo de la base).
2. Ajustá \`hheaAscender\` y \`hheaDescender\` (y los \`typo…\` iguales) en ${P(v).masters} > ${P(v).params} para que esos dos espacios se parezcan (diferencia menor al 30 %).
3. Verificá el **Cap Height** del master: este chequeo usa ese valor (OS/2.sCapHeight).

${metricasVerticales(v)}`,
  nota: 'En el original de FontBakery el nivel WARN nunca se alcanza: el resultado es PASS o FAIL.',
};
G['typenetwork/glyph_coverage'] = {
  titulo: 'Falta cobertura mínima de caracteres de TN',
  que: 'TN pide un set latino mínimo (361 caracteres). El mensaje lista los que faltan.',
  pasos: (v) => `1. Copiá los nombres de la lista (p. ej. \`uni2248\`).
2. ${P(v).addGlyphs}: pegá los nombres (uno por línea; Glyphs acepta \`uni2248\` o el nombre bonito, p. ej. \`approxequal\`) y **Generate**.
3. Dibujalos o, si son compuestos, Glyphs los arma solos.
4. Reexportá.`,
  nota: 'Es WARN. Faltas típicas: ≈ (approxequal), ∂, ∆, ∏, ∑, Ω, π, ◊, ﬁ ﬂ.',
};
G['typenetwork/marks_width'] = {
  titulo: 'Acentos combinantes con ancho (o marcas de espaciado sin ancho)',
  que: 'Los acentos combinantes (U+0300…) deben tener ancho 0; los modificadores de espaciado (ˆ ˜ ¨ como caracteres sueltos, categoría Sk/Lm) deben tener ancho.',
  pasos: (v) => `**Combinantes con ancho** (\`gravecomb\`, \`acutecomb\`…):
1. Glyphs pone en 0 el ancho de las marcas *Nonspacing* al exportar, **si están bien categorizadas**. Revisá en ${P(v).glyphInfo} que sean **Category: Mark**, **Subcategory: Nonspacing**; si no, ${P(v).updateInfo}.
2. Si aun así salen con ancho, buscá un parámetro que desactive los automatismos (p. ej. **DisableAllAutomaticBehaviour**) y sacalo, o poné el ancho en 0 a mano en todos los masters.

**Marcas de espaciado sin ancho** (\`circumflex\`, \`tilde\`, \`dieresis\`, \`acute\`… los de ASCII/Latin-1):
1. Esos no son combinantes: deben tener ancho y sidebearings normales.
2. Revisá que no estén marcados como Mark/Nonspacing (deben ser **Symbol / Modifier**) y dales ancho.`,
};
G['typenetwork/name/mandatory_entries'] = {
  titulo: 'Faltan entradas obligatorias u opcionales en la tabla name',
  que: 'Pide nameID 1, 2, 4 y 6 (más 16/17 si el estilo no es RIBBI) y sugiere copyright, versión, fabricante, diseñador, descripción, URLs y licencia.',
  pasos: (v) => `Cada nameID sale de una propiedad de ${P(v).font} > ${P(v).props} (también se pueden poner por export):
- **0** → **Copyrights** · **7** → **Trademarks**
- **8** → **Manufacturers** · **11** → **Manufacturer URL**
- **9** → **Designers** · **12** → **Designer URL**
- **10** → **Descriptions**
- **13** → **Licenses** · **14** → **License URL**
- **3** → **Unique Font Identifier** (si no está, Glyphs lo arma solo) · **5** → **Version String**, o la versión ${P(v).version}.

Los INFO de "unnecessary entry" (16/17 en un estilo RIBBI) aparecen cuando el archivo es Regular/Italic/Bold/Bold Italic y aun así tiene nombres tipográficos. Glyphs los agrega cuando la familia tiene más estilos que RIBBI; no es grave.`,
  nota: 'FontBakery solo corre este chequeo si puede deducir el estilo **del nombre de archivo** (lo que va después del primer guion debe ser Regular, Bold, SemiBold Italic…). Con nombres tipo `ABC-Familia-Regular.otf` se saltea.',
};
G['typenetwork/PUA_encoded_glyphs'] = {
  titulo: 'Glifos con Unicode de uso privado (PUA)',
  que: 'Glifos codificados en U+E000–F8FF: se rompen al copiar/pegar o cambiar de fuente.',
  pasos: (v) => `1. En la vista de fuente, filtrá por Unicode o buscá los nombres del mensaje.
2. Si el glifo es una alternativa (versalita, ss01, ligadura…), **sacale el Unicode**: ${P(v).glyphInfo} > borrá el campo Unicode. Se va a acceder por OpenType.
3. Si tiene un Unicode estándar, poné ese en lugar del PUA.
4. Revisá que el feature correspondiente (smcp, ss01, liga…) lo incluya: ${P(v).features} > **Update**.`,
  nota: 'U+F8FF (logo de Apple) se ignora a propósito.',
};
G['typenetwork/varfont/axes_have_variation'] = {
  titulo: 'Eje variable sin rango',
  que: 'Un eje del variable tiene mínimo = máximo. Suele pasar con un eje `ital` agregado de más.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: revisá los ejes.
2. Si el eje no varía en este archivo (p. ej. \`ital\` en un VF solo romano), sacalo del Variable Font Setting o hacé un VF por separado.
3. Si debería variar, revisá que los masters tengan coordenadas distintas en ese eje (${P(v).masters} > coordenadas de cada eje) y los parámetros **Axis Location**.`,
};
G['typenetwork/varfont/fvar_axes_order'] = {
  titulo: 'Orden de ejes en fvar (sin STAT)',
  que: 'Sin tabla STAT, Adobe ordena mejor las instancias si los ejes van opsz, wdth, wght, ital, slnt.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: reordená arrastrando (opsz, wdth, wght, ital, slnt).
2. Mejor todavía: asegurate de que el VF tenga STAT (Glyphs lo genera siempre en variables recientes; si no, actualizá Glyphs).`,
};
G['typenetwork/vertical_metrics'] = {
  titulo: 'Métricas verticales que no coinciden',
  que: 'TN pide Use Typo Metrics activado, typo = hhea y lineGap 0. Así el interlineado es igual en Mac, Windows y la web.',
  pasos: metricasVerticales,
  codigos: {
    'metrics-recommendation': { titulo: 'Use Typo Metrics apagado', pasos: (v) => `${P(v).font} > ${P(v).params} > **Use Typo Metrics** ✓.` },
    'typo-and-hhea-sum': { titulo: 'La suma typo ≠ suma hhea', pasos: (v) => `Con Use Typo Metrics apagado, typoAsc + |typoDesc| + typoLineGap debe dar lo mismo que hheaAsc + |hheaDesc| + hheaLineGap. Más fácil: activá Use Typo Metrics y poné typo = hhea, lineGap 0.` },
  },
};
G['typenetwork/weightclass'] = {
  titulo: 'usWeightClass no coincide con el nombre del peso',
  que: 'Thin 100 (o 250), ExtraLight 200 (o 275), Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900. En variables: igual al valor por defecto del eje wght.',
  pasos: (v) => `1. ${P(v).exports} > seleccioná el export > **Weight Class** (en ${P(v).props}): elegí el peso que corresponde al nombre; el campo también acepta el número (p. ej. 250).
2. En el variable, \`usWeightClass\` es el del origen (**Variable Font Origin**, en ${P(v).font} > ${P(v).params}): tiene que coincidir con el valor por defecto del eje wght. Revisá el **Weight Class** del export que está en el origen.`,
  nota: 'TN acepta Thin 250 y ExtraLight 275 en estáticas, para evitar que el texto se vea borroso en apps viejas de Windows. Si el nombre del estilo no tiene un peso conocido (p. ej. "ExLight"), el chequeo da INFO "no-value": usá nombres estándar (ExtraLight) o ignoralo. El texto original de FontBakery menciona un parámetro `weightClass`: es de Glyphs 2 y ya no existe en Glyphs 3 ni 4.',
};
G['fontwerk/style_linking'] = {
  titulo: 'Style linking inconsistente (Bold/Italic)',
  que: 'Si la fuente parece negrita o itálica (por fsSelection, macStyle, nombre o italicAngle), los cuatro indicadores tienen que decir lo mismo.',
  pasos: (v) => `${nombresExport(v)}

Además, el **italicAngle** sale de cada master (${P(v).masters} > Metrics > **Italic Angle**). Si una romana tiene ángulo, FontBakery y FontSpector la consideran itálica.

${anguloRecto(v)}`,
  nota: '**Caso oblicua de diseño:** si las romanas tienen Italic Angle ≠ 0 porque el diseño es inclinado pero el estilo se vende como recto, este chequeo y varios más (`opentype/italic_angle`, `name/italic_names`, `opentype/fsselection`, `opentype/mac_style`) fallan. Con el parámetro `italicAngle = 0` en los exports se resuelven todos sin tocar el dibujo. La otra opción es dejarlo y explicarle a TN que es una oblicua de diseño.',
};

// ======================= Contornos
G['outline_alignment_miss'] = {
  titulo: 'Puntos casi alineados a una métrica',
  que: 'Puntos que quedaron a 1–2 unidades de la base, x-height, cap height, ascendente o descendente. Suelen ser errores.',
  pasos: (v) => contornos(v, 'Llevá cada punto exactamente a la línea (seleccioná el punto y escribí la Y en la paleta Info). Activá **View > Show Metrics** y **Snap to metrics**.'),
  nota: 'Es WARN y heurístico: los overshoots legítimos no deberían aparecer, pero puntos de serifas o terminales a propósito sí. Revisá caso por caso.',
};
G['outline_colinear_vectors'] = {
  titulo: 'Segmentos rectos consecutivos en la misma dirección',
  que: 'Un punto en medio de una recta, que sobra.',
  pasos: (v) => contornos(v, `Borrá el punto intermedio (seleccionalo y **Delete**; Glyphs mantiene la forma). ${P(v).tidyUp} los elimina en lote.`),
  nota: 'No corre en variables (ahí a veces hacen falta para compatibilidad entre masters).',
};
G['outline_jaggy_segments'] = {
  titulo: 'Ángulos muy agudos en el contorno',
  que: 'Segmentos que forman un pico muy cerrado: suele ser un punto mal ubicado o una manija invertida.',
  pasos: (v) => contornos(v, 'Mirá el punto señalado con zoom alto; corregí la manija o el punto.'),
  nota: 'Falsos positivos en ink traps muy marcados.',
};
G['outline_semi_vertical'] = {
  titulo: 'Rectas casi verticales u horizontales',
  que: 'Líneas a 1–2° de la vertical/horizontal: casi siempre un punto corrido.',
  pasos: (v) => contornos(v, 'Alineá el punto con su vecino (misma X para verticales, misma Y para horizontales). **Path > Align Selection** con los dos puntos seleccionados.'),
  nota: 'No corre en itálicas.',
};
G['outline_short_segments'] = {
  titulo: 'Segmentos muy cortos',
  que: 'Tramos menores al 0,6 % del largo del contorno: puntos duplicados o casi.',
  pasos: (v) => contornos(v, `Uní o borrá los puntos casi superpuestos. ${P(v).tidyUp} ayuda.`),
  nota: 'No corre en variables, y pasa solo si hay más de 100 casos (asume falsos positivos).',
};

// ======================= OpenType
G['opentype/GDEF_mark_chars'] = {
  titulo: 'Acentos combinantes fuera de la clase Mark (GDEF)',
  que: 'Caracteres combinantes (Mn) que en GDEF no están en la clase de marcas.',
  pasos: (v) => `1. Seleccioná los glifos de la lista y ${P(v).updateInfo}.
2. Verificá en ${P(v).glyphInfo}: **Category: Mark**, **Subcategory: Nonspacing**.
3. Glyphs arma GDEF desde esas categorías: reexportá.`,
};
G['opentype/GDEF_non_mark_chars'] = {
  titulo: 'Glifos que no son marcas dentro de la clase Mark',
  que: 'Caracteres que no son combinantes (p. ej. ´ ¨ ˆ sueltos) están en la clase Mark del GDEF: se superponen al escribir.',
  pasos: (v) => `1. Glifos de la lista → ${P(v).glyphInfo}: cambiá a **Category: Symbol**, **Subcategory: Modifier** (o la que corresponda), o ${P(v).updateInfo}.
2. Si tenés un GDEF escrito a mano en ${P(v).features} (prefijo o clase), sacalos de ahí.`,
  nota: 'TN lo sube a FAIL: produce superposiciones.',
};
G['opentype/GDEF_spacing_marks'] = {
  titulo: 'Marcas con ancho en la clase Mark',
  que: 'Glifos en la clase Mark de GDEF con ancho distinto de 0.',
  pasos: (v) => `Para cada glifo de la lista: si es combinante, ancho **0** en todos los masters; si no lo es, sacalo de Mark (${P(v).glyphInfo} → Category no-Mark).`,
};
G['opentype/STAT/ital_axis'] = {
  titulo: 'Falta eje "ital" en STAT',
  que: 'En familias con romanas e itálicas, el STAT de cada archivo debería tener un eje ital (0 recta, 1 itálica) al final.',
  pasos: (v) => `1. ${P(v).font} > **Axes**: agregá un eje **Italic** (tag \`ital\`) aunque no varíe, y marcá **Hidden** si no querés que se vea como deslizador.
2. En cada master ponele coordenada 0 (romanas) o 1 (itálicas).
3. Asegurate de que sea el **último** eje.
4. En estáticas, Glyphs escribe STAT si la fuente tiene ejes definidos; reexportá.`,
  nota: 'En familias solo romanas puede ignorarse. TN acepta fuentes con eje ital.',
};
G['opentype/caret_slope'] = {
  titulo: 'Inclinación del cursor no coincide con el ángulo',
  que: 'hhea.caretSlopeRise/Run debe corresponder al italicAngle.',
  pasos: (v) => `Glyphs calcula el caret desde el **Italic Angle** de cada master (${P(v).masters}) o desde el parámetro **italicAngle** del export si existe. Poné el ángulo correcto (0 en romanas) y reexportá.

${anguloRecto(v)}`,
};
G['opentype/code_pages'] = {
  titulo: 'Rangos de code pages vacíos',
  que: 'OS/2.ulCodePageRange no declara ninguna code page; algunas apps de Windows esconden la fuente.',
  pasos: (v) => `Glyphs los calcula solo desde los caracteres. Si están vacíos, ${P(v).font} > ${P(v).params} > **codePageRanges** y elegí al menos *1252 Latin 1*. Revisá que no haya un **codePageRanges** vacío puesto a mano.`,
};
G['opentype/family/bold_italic_unique_for_nameid1'] = {
  titulo: 'Combinación Bold/Italic repetida dentro de un mismo nombre de familia',
  que: 'Dentro de un mismo nameID 1 solo puede haber un Regular, un Bold, un Italic y un Bold Italic.',
  pasos: nombresExport,
};
G['opentype/family/consistent_family_name'] = {
  titulo: 'Nombre de familia distinto entre archivos',
  que: 'El nombre de familia tipográfica (nameID 16, o 1) debe ser igual en todos los archivos.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).familyName}: el mismo para todo el archivo.
2. Revisá en ${P(v).exports} que ningún export tenga un ${v === 'g4' ? '**Family Name**' : '**Localized Family Names**'} o ${P(v).typoFam} distinto en ${P(v).props}.
3. Si la familia viene de varios .glyphs (p. ej. romanas e itálicas), el Family Name tiene que ser idéntico en todos.`,
};
G['opentype/family/equal_font_versions'] = {
  titulo: 'Versiones distintas entre archivos',
  que: 'head.fontRevision difiere entre archivos de la familia.',
  pasos: (v) => `La versión está ${P(v).version}. Tiene que ser igual en todos los .glyphs y exports de la familia. Si pusiste **Version String** a mano, que diga lo mismo. Reexportá todo junto.`,
};
G['opentype/family/max_4_fonts_per_family_name'] = {
  titulo: 'Más de 4 archivos con el mismo nameID 1',
  que: 'Cada nameID 1 agrupa como máximo un set RIBBI (4 estilos).',
  pasos: (v) => `Glyphs arma nameID 1 = familia + estilo (salvo los RIBBI). Si salen más de 4 con el mismo nameID 1, revisá que Style Linking no esté marcando como Regular/Bold/Italic estilos que no lo son, y que no haya ${P(v).smFam} repetidos.

${nombresExport(v)}`,
};
G['opentype/family/underline_thickness'] = {
  titulo: 'Grosor de subrayado distinto en la familia',
  que: 'post.underlineThickness debe ser igual en todos los archivos.',
  pasos: (v) => `**underlineThickness** es un parámetro de master (o de export): ${P(v).masters} > ${P(v).params}. Poné **el mismo número en todos los masters** (y en todos los .glyphs de la familia). Si algún export lo pisa, revisalo también.`,
};
G['opentype/family/unique_names'] = {
  titulo: 'Nombres que deberían ser únicos en la familia',
  que: 'nameID 3, 4, 6 y 25 (prefijo PostScript del variable) y los pares 1+2, 16+17, 21+22 no se pueden repetir entre archivos.',
  pasos: nombresExport,
  codigos: {
    'missing-name-id-VARIATIONS_POSTSCRIPT_NAME_PREFIX': { titulo: 'falta el nameID 25 en un variable', pasos: (v) => `Glyphs lo escribe si el variable tiene nombre PostScript. Revisá la propiedad **Variable PostScript Name Prefix** en ${P(v).font} > ${P(v).props} (también se puede poner en el Variable Font Setting).` },
  },
};
G['opentype/family_naming_recommendations'] = {
  titulo: 'Recomendaciones de largo y caracteres en los nombres',
  que: 'Largos máximos y caracteres permitidos en nameID 1, 2, 4, 6, 16, 17 (p. ej. PostScript ≤ 63 caracteres, sin espacios).',
  pasos: (v) => `Acortá el **Family Name** o los **Style Name**, o poné nombres cortos específicos en ${P(v).props} del export (${P(v).psName}, ${P(v).smFam}). Para PostScript: solo ASCII, sin espacios, formato \`Familia-Estilo\`.`,
};
G['opentype/font_version'] = {
  titulo: 'Versión de head y name no coinciden',
  que: 'head.fontRevision tiene que coincidir con la versión de nameID 5.',
  pasos: (v) => `Definí la versión ${P(v).version}, y borrá cualquier **Version String** que diga otro número. Reexportá.`,
};
G['opentype/fsselection'] = {
  titulo: 'fsSelection no coincide con el estilo',
  que: 'Los bits Regular/Bold/Italic de OS/2.fsSelection tienen que corresponder al estilo.',
  pasos: nombresExport,
  codigos: {
    'bad-ITALIC': { titulo: 'el bit Italic', pasos: (v) => `Solo los exports marcados como Italic en Style Linking llevan el bit. Si es una romana con ángulo (oblicua de diseño), FontSpector espera el bit porque ve italicAngle ≠ 0.\n\n${anguloRecto(v)}` },
    'bad-BOLD': { titulo: 'el bit Bold', pasos: (v) => `Solo el estilo vinculado como Bold en Style Linking lleva el bit. Desmarcalo en SemiBold, ExtraBold, Black…` },
    'bad-REGULAR': { titulo: 'el bit Regular', pasos: (v) => `El bit Regular va solo si el estilo no es Bold ni Italic. Revisá Style Linking.` },
  },
};
G['opentype/fsselection_wws'] = {
  titulo: 'Bit WWS de fsSelection',
  que: 'El bit 8 (WWS) debería estar activo si los nombres ya son peso/ancho/inclinación puros, y apagado si hay nameID 21/22.',
  pasos: (v) => `1. Si la familia usa solo peso/ancho/itálica en los nombres (p. ej. "Bold Italic", "Condensed Light"), agregá en ${P(v).font} > ${P(v).params} el parámetro **Has WWS Names** activado.
2. Si hay estilos que no son WWS (p. ej. "Display", "Text"), no lo actives; en ese caso usá las propiedades **WWS Family Name** / **WWS Subfamily Name** del export.`,
  nota: 'WARN. Muchos fabricantes lo dejan como está.',
};
G['opentype/fvar/axis_ranges_correct'] = {
  titulo: 'Rangos de ejes fuera de lo que define la especificación',
  que: 'wght 1–1000, wdth > 0, ital 0–1, slnt −90 a 90, opsz > 0; y las instancias dentro de esos rangos.',
  pasos: (v) => `Revisá las coordenadas de los masters y exports (${P(v).masters} / ${P(v).exports}) y los **Axis Location**. Las coordenadas que ve el usuario tienen que estar en rangos válidos.`,
};
G['opentype/fvar/registered_axis_tags'] = {
  titulo: 'Tag de eje registrado mal escrito',
  que: 'Ejes registrados en minúscula (wght, wdth, slnt, ital, opsz); los propios del diseñador en MAYÚSCULAS.',
  pasos: (v) => `${P(v).font} > **Axes**: corregí el tag. Ejes propios: 4 letras en mayúsculas (p. ej. \`CLAS\`).`,
  nota: 'Un INFO "unregistered-axis-tag" solo informa que hay un eje propio.',
};
G['opentype/fvar/regular_coords_correct'] = {
  titulo: 'No hay instancia Regular (o está en otra coordenada)',
  que: 'Se espera una instancia "Regular" en wght 400 (y wdth 100, slnt 0, ital 0).',
  pasos: (v) => `${P(v).exports}: asegurate de tener un export **Regular** con wght = 400 (usá **Axis Location** si tus coordenadas internas son otras) y que esté activo para el variable.`,
  nota: 'TN lo baja a WARN: recomendado, no obligatorio.',
};
G['opentype/fvar/valid_range'] = {
  titulo: 'Eje con rango inválido',
  que: 'Máximo ≤ mínimo, o valor por defecto fuera del rango.',
  pasos: (v) => `Revisá los masters extremos y el **Variable Font Origin** en ${P(v).font} > ${P(v).params}: el origen tiene que estar dentro del rango de cada eje. Si un eje no varía, sacalo (mirá \`typenetwork/varfont/axes_have_variation\`).`,
};
G['opentype/glyf_non_transformed_duplicate_components'] = {
  titulo: 'Componentes duplicados en el mismo lugar',
  que: 'Un glifo tiene dos veces el mismo componente en la misma posición.',
  pasos: (v) => `Abrí el glifo de la lista y borrá el componente repetido (seleccioná uno de los dos superpuestos con **Tab** y **Delete**).`,
};
G['opentype/glyf_unused_data'] = { titulo: 'Datos sobrantes al final de la tabla glyf', que: 'Bytes que ningún glifo usa.', pasos: compilador };
G['opentype/hmtx_cff_num_glyphs'] = { titulo: 'Cantidad de glifos distinta entre hmtx y CFF', que: 'Error estructural del binario.', pasos: compilador };
G['opentype/italic_angle'] = {
  titulo: 'Ángulo de itálica incorrecto',
  que: 'post.italicAngle debe ser 0 en romanas, negativo (inclinación a la derecha) en itálicas, y razonable (< 30°).',
  pasos: (v) => `${P(v).masters} > cada master > Metrics > **Italic Angle**. En Glyphs el ángulo se escribe positivo para inclinar a la derecha; al exportar queda negativo en la tabla, que es lo correcto. Un parámetro **italicAngle** en el export lo pisa.`,
  codigos: {
    'non-zero-upright': { titulo: 'romana con ángulo', pasos: (v) => `Una fuente que se presenta como recta (sin "Italic" en el nombre ni bit Italic) tiene ángulo ≠ 0.\n\n${anguloRecto(v)}\n\nSi en realidad es una itálica u oblicua, nombrala y vinculala como tal (Style Linking > Italic).` },
  },
};
G['opentype/layout_valid_feature_tags'] = {
  titulo: 'Tag de feature inválido',
  que: 'Features con nombres que no existen en el registro OpenType.',
  pasos: (v) => `${P(v).features}: renombrá el feature (4 letras registradas, o \`ss01\`–\`ss20\`, \`cv01\`–\`cv99\`).`,
};
G['opentype/layout_valid_language_tags'] = {
  titulo: 'Tag de idioma inválido',
  que: 'Un `language XXX;` con un tag que no existe.',
  pasos: (v) => `${P(v).features} (Prefix, **languagesystems** y features \`locl\`): corregí el tag (p. ej. \`TRK\`, \`ROM\`, \`MOL\`, \`CAT\`, \`NLD\`). Si usás la generación automática de \`locl\`, revisá los sufijos de los glifos (\`.loclTRK\`).`,
};
G['opentype/layout_valid_script_tags'] = {
  titulo: 'Tag de script inválido',
  que: 'Un `script xxxx;` con un tag que no existe.',
  pasos: (v) => `${P(v).features}: corregí \`languagesystem\` y los \`script\` (p. ej. \`latn\`, \`cyrl\`, \`grek\`, \`DFLT\`).`,
};
G['opentype/loca/maxp_num_glyphs'] = { titulo: 'loca y maxp no coinciden', que: 'Error estructural del binario TTF.', pasos: compilador };
G['opentype/mac_style'] = {
  titulo: 'head.macStyle no coincide con el estilo',
  que: 'Los bits Bold/Italic de head.macStyle deben corresponder al estilo.',
  pasos: (v) => `Sale del mismo lugar que fsSelection: **Style Linking** de cada export.

${nombresExport(v)}`,
  codigos: { 'bad-ITALIC': { titulo: 'bit Italic', pasos: (v) => `Si es una romana con ángulo de diseño:\n\n${anguloRecto(v)}` } },
};
G['opentype/maxadvancewidth'] = { titulo: 'advanceWidthMax no coincide', que: 'hhea.advanceWidthMax no es el ancho máximo real.', pasos: compilador };
G['opentype/maxp_version'] = { titulo: 'Versión de maxp incorrecta', que: '0.5 para CFF, 1.0 para TrueType.', pasos: compilador };
G['opentype/monospace'] = {
  titulo: 'Metadatos de monoespaciada incoherentes',
  que: 'Si la fuente es monoespaciada, post.isFixedPitch, Panose y hhea.numberOfHMetrics deben decirlo; si no lo es, no deben.',
  pasos: (v) => `1. Si **es** mono: ${P(v).font} > ${P(v).params} > **isFixedPitch** ✓. **Ojo:** según la ayuda de Glyphs, este parámetro *iguala el ancho de todos los glifos al del espacio*; revisá después las marcas y los glifos de ancho 0.
2. Si **no** es mono, sacá **isFixedPitch**.
3. \`bad-numberOfHMetrics\`: en una mono, glifos con anchos distintos al ancho mono (fuera de los de ancho 0) impiden optimizar hmtx. Es WARN.`,
};
G['opentype/name/empty_records'] = {
  titulo: 'Entradas vacías en la tabla name',
  que: 'Un nameID con texto vacío.',
  pasos: (v) => `Buscá en ${P(v).font} y en cada export (${P(v).props}) un Property vacío (p. ej. una *Description* o *License* en blanco) y borralo o completalo.`,
};
G['opentype/name/match_familyname_fullfont'] = {
  titulo: 'El nombre completo no empieza con el de la familia',
  que: 'nameID 4 debería empezar con nameID 1 (cosa de Microsoft Office).',
  pasos: (v) => `Si usás ${P(v).smFam} o ${P(v).fullName} personalizados en ${P(v).props} del export, hacé que el nombre completo empiece con el de la familia. Si no los usás, normalmente sale bien solo.`,
  nota: 'TN lo baja a WARN: con nombres abreviados a veces no se puede.',
};
G['opentype/name/postscript_name_consistency'] = {
  titulo: 'PostScript name distinto entre plataformas',
  que: 'nameID 6 tiene que ser idéntico en todas las entradas (Mac/Windows).',
  pasos: (v) => `Usá un solo ${P(v).psName} por export (${P(v).props}) y no agregues registros a mano con el parámetro **Name Table Entry** para el nameID 6.`,
};
G['opentype/name/postscript_vs_cff'] = {
  titulo: 'PostScript name ≠ nombre en CFF',
  que: 'En OTF CFF, el FontName de la tabla CFF debe coincidir con nameID 6.',
  pasos: (v) => `Pasa si se pisa el nameID 6 con **Name Table Entry**. Usá la propiedad ${P(v).psName} del export (Glyphs la escribe en los dos lugares) y reexportá.`,
};
G['opentype/points_out_of_bounds'] = { titulo: 'Puntos fuera del bounding box', que: 'Coordenadas fuera de los límites declarados.', pasos: (v) => `Suele ser un problema de redondeo al exportar. ${reexportar(v)}` };
G['opentype/post_table_version'] = {
  titulo: 'Versión de la tabla post',
  que: 'OTF CFF: post v3 (sin nombres). TTF: v2 (con nombres) o v3.',
  pasos: (v) => `Por defecto Glyphs exporta post v2 en TTF y v3 en CFF, que es lo correcto. Si en ${P(v).font} o en un export hay un parámetro **Post Table Type**, revisalo o sacalo y reexportá.`,
};
G['opentype/postscript_name'] = {
  titulo: 'PostScript name con caracteres no permitidos',
  que: 'Solo ASCII imprimible, sin espacios ni `[](){}<>/%`, máximo 63 caracteres.',
  pasos: (v) => `${P(v).exports} > cada export > ${P(v).props} > ${P(v).psName}: escribilo como \`Familia-Estilo\`, sin espacios ni acentos. Si no lo ponés, Glyphs lo arma desde Family Name + Style Name: revisá que esos no tengan caracteres raros.`,
};
G['opentype/slant_direction'] = {
  titulo: 'Dirección del eje slnt',
  que: 'En el eje slnt, inclinar a la derecha es negativo.',
  pasos: (v) => `Revisá las coordenadas del eje **slnt** en ${P(v).masters} y los **Axis Location**: el master inclinado a la derecha va en negativo (p. ej. −12).`,
};
G['opentype/unitsperem'] = { titulo: 'UPM poco común', que: 'unitsPerEm fuera de 16–16384 o no recomendado.', pasos: (v) => `${P(v).font} > **Units per Em**. Usá 1000 (CFF) o 1000/2048. Cambiarlo con **Scale** escala todo el dibujo.` };
G['opentype/varfont/STAT_axis_record_for_each_axis'] = { titulo: 'STAT sin registro para algún eje', que: 'Cada eje de fvar necesita su Axis Record en STAT.', pasos: (v) => `Glyphs genera STAT desde ${P(v).font} > **Axes**. Revisá que todos los ejes estén definidos ahí y reexportá.` };
G['opentype/varfont/distinct_instance_records'] = { titulo: 'Instancias repetidas en el variable', que: 'Dos instancias con las mismas coordenadas o el mismo nombre.', pasos: (v) => `${P(v).exports}: buscá dos exports con las mismas coordenadas o el mismo Style Name y borrá o corregí uno. Desactivá en el variable los exports que no correspondan.` };
G['opentype/varfont/family_axis_ranges'] = { titulo: 'Rangos de ejes distintos entre variables de la familia', que: 'Romana e itálica variables deben cubrir los mismos rangos.', pasos: (v) => `Igualá los masters extremos (o los **Axis Location**) de los .glyphs de la familia.` };
G['opentype/varfont/foundry_defined_tag_name'] = { titulo: 'Tag de eje propio inválido', que: 'Ejes propios: 4 caracteres, mayúsculas y números, empezando con letra.', pasos: (v) => `${P(v).font} > **Axes**: corregí el tag.` };
G['opentype/varfont/same_size_instance_records'] = { titulo: 'Instancias de tamaños distintos', que: 'Todas las instancias de fvar deben tener PostScript name, o ninguna.', pasos: (v) => `Si ponés ${v === 'g4' ? '**Variable PostScript Name**' : '**Variable Font Name**'} en un export, ponelo en todos los que van al variable, o en ninguno.` };
G['opentype/varfont/valid_default_instance_nameids'] = {
  titulo: 'Nombres de la instancia por defecto',
  que: 'La instancia en el origen del VF debe llamarse igual que el estilo del archivo (nameID 2/17) y tener PostScript name coherente.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).params} > **Variable Font Origin**: elegí el master que es el origen.
2. En ${P(v).exports}, tiene que existir un export en esas mismas coordenadas (p. ej. si el origen es Thin, un export Thin).
3. En el Variable Font Setting, el estilo (Style Name) debe ser el de ese export.`,
};
G['opentype/varfont/valid_nameids'] = { titulo: 'nameID de instancias fuera de rango', que: 'Las instancias de fvar deben usar nameIDs entre 256 y 32767 (o 2/17).', pasos: compilador };
G['opentype/weight_class_fvar'] = {
  titulo: 'usWeightClass ≠ valor por defecto de wght',
  que: 'En un variable, OS/2.usWeightClass debe ser el wght del origen.',
  pasos: (v) => `Mirá \`typenetwork/weightclass\`: el origen (Variable Font Origin) define el usWeightClass. Si tu origen es Thin (wght 100), weightClass = 100.`,
};
G['opentype/xavgcharwidth'] = {
  titulo: 'xAvgCharWidth no coincide con el promedio',
  que: 'OS/2.xAvgCharWidth no es el promedio de anchos.',
  pasos: (v) => `Lo calcula el exportador. Si pusiste **xAvgCharWidth** a mano en ${P(v).params}, sacalo. INFO "close": diferencia mínima, ignoralo.`,
  nota: 'Suele ser cosa del compilador, no del diseño.',
};

// ======================= Universal
G['STAT_in_statics'] = { titulo: 'STAT de estáticas con valores de más', que: 'En una estática, cada eje del STAT debe tener un solo valor.', pasos: (v) => `Revisá los **Axis Location** de los exports estáticos y que no tengan parámetros de STAT de más. ${reexportar(v)}` };
G['adobefonts/STAT_strings'] = { titulo: 'Textos del STAT', que: 'Los nombres del STAT no deben incluir "Italic" salvo en el eje ital.', pasos: (v) => `En ${P(v).exports}, revisá que los nombres usados por eje (p. ej. *Style Names* por eje / **Axis Values**) no repitan "Italic" en el eje de peso.` };
G['arabic_high_hamza'] = { titulo: 'Hamza alta clasificada como marca', que: 'U+0674 no debe ser Mark en GDEF.', pasos: (v) => `${P(v).glyphInfo}: Category **Letter** para \`highhamza-ar\`.` };
G['arabic_spacing_symbols'] = { titulo: 'Símbolos árabes de espaciado como marcas', que: 'U+FBB2–FBC1 no deben ser Mark.', pasos: (v) => `${P(v).glyphInfo}: Category **Symbol** para esos glifos.` };
G['base_has_width'] = {
  titulo: 'Caracteres base sin ancho (o espacios de ancho cero con ancho)',
  que: 'Letras y signos deben tener ancho > 0; ZWJ, ZWNJ, ZWSP deben tener 0.',
  pasos: (v) => `Glifos de la lista: dales ancho en todos los masters, o si son de ancho cero (ZWJ U+200D, ZWNJ U+200C, ZWSP U+200B) poné 0.`,
};
G['case_mapping'] = {
  titulo: 'Falta la contraparte mayúscula/minúscula',
  que: 'Tenés una letra pero no su par de caja (p. ej. ŀ sin Ŀ).',
  pasos: (v) => `${P(v).addGlyphs} con los pares que faltan (el mensaje los lista). Si ya existen, revisá que tengan el Unicode correcto.`,
};
G['colr_glyph_entry_with_no_layers'] = { titulo: 'Glifo COLR sin capas', que: 'Solo fuentes color.', pasos: (v) => 'Revisá las capas de color de ese glifo (Color layers) o quitá el glifo del COLR.' };
G['contour_count'] = {
  titulo: 'Cantidad de contornos poco habitual',
  que: 'Compara con lo esperado para cada glifo (p. ej. "o" = 2). Detecta contornos sueltos o superposiciones.',
  pasos: (v) => contornos(v, 'Abrí cada glifo: buscá contornos duplicados, restos sueltos o partes que deberían estar unidas (o separadas). Si el diseño es así a propósito (p. ej. una "g" de dos pisos, ojos abiertos), ignoralo.'),
  nota: 'WARN orientativo. En OTF las superposiciones se eliminan al exportar, lo que cambia la cuenta.',
};
G['control_chars'] = { titulo: 'Caracteres de control con glifo', que: 'U+0001–U+001F no deberían tener glifo (salvo .null/CR).', pasos: (v) => 'Borrá esos glifos o sacales el Unicode.' };
G['dsig'] = {
  titulo: 'Tabla DSIG',
  que: 'DSIG ya no hace falta y puede molestar.',
  pasos: (v) => `${P(v).font} > ${P(v).params}: agregá **Export DSIG Table** y dejalo **desactivado** (también se puede poner por export).${v === 'g4' ? ' En Glyphs 4 la DSIG se exporta **por defecto en TrueType**, así que en TTF hace falta este parámetro.' : ''}`,
};
G['empty_letters'] = { titulo: 'Letras sin dibujo', que: 'Un carácter de letra mapeado a un glifo vacío.', pasos: (v) => `Dibujá los glifos de la lista o sacales el Unicode / desactivá **Export**.` };
G['family/uniqueness_first_31_characters'] = {
  titulo: 'Los primeros 31 caracteres del nombre no son únicos',
  que: 'Windows trunca familia+estilo (nameID 1+2) a 31 caracteres; si dos coinciden, se confunden.',
  pasos: (v) => `Acortá el **Family Name**, o poné ${P(v).smFam} más cortos en ${P(v).props} de los exports afectados.`,
};
G['family/vertical_metrics'] = {
  titulo: 'Métricas verticales distintas entre estilos',
  que: 'typo, hhea y win tienen que ser iguales en todos los archivos de la familia.',
  pasos: (v) => `Poné los parámetros con **el mismo valor en todos los masters**. Si un parámetro está en un solo master, los demás usan otro cálculo.

${metricasVerticales(v)}`,
};
G['family/win_ascent_and_descent'] = {
  titulo: 'winAscent/winDescent no cubren todos los dibujos',
  que: 'Deben ser ≥ el punto más alto y el más bajo de toda la familia, si no Windows recorta.',
  pasos: (v) => `1. Buscá el yMax y yMin de la familia (el mensaje los dice; suelen ser Ǻ, Ṻ, ǰ, ℚ o una ligadura).
2. ${P(v).masters} > todos los masters > ${P(v).params}: **winAscent** = yMax, **winDescent** = |yMin| (positivo). El mismo número en todos los masters.`,
};
G['field_values'] = { titulo: 'Campos con valores inesperados', que: 'Valores fuera de lo normal en tablas básicas.', pasos: compilador };
G['fvar_instance_ps_names'] = { titulo: 'Instancias del variable sin PostScript name', que: 'Cada instancia de fvar debería tener su PostScript name.', pasos: (v) => `Glyphs los escribe si cada export tiene nombre válido. Revisá que ningún export del variable esté desactivado de forma rara y reexportá.` };
G['fvar_name_entries'] = { titulo: 'Nombres de instancias que faltan en name', que: 'fvar apunta a nameIDs que no existen.', pasos: compilador };
G['gpos7'] = { titulo: 'Lookups GPOS tipo 7', que: 'Tipo de lookup con poco soporte.', pasos: (v) => `Si escribiste contextual positioning a mano en ${P(v).features}, pasalo a tipo 8 (chained). Glyphs no genera tipo 7 solo.` };
G['gpos_kerning_info'] = { titulo: 'Sin kerning', que: 'No hay kerning en GPOS.', pasos: (v) => `**Window > Kerning** para revisar. Si el diseño es mono o no necesita kerning, ignoralo.` };
G['has_features'] = { titulo: 'Sin features OpenType', que: 'La fuente no tiene features.', pasos: (v) => `${P(v).features} > **Update** (o activá la generación automática).` };
G['has_glyphs'] = { titulo: 'Faltan glifos requeridos', que: 'Según configuración.', pasos: (v) => `${P(v).addGlyphs} con los que lista el mensaje.` };
G['has_unicodes'] = { titulo: 'Faltan Unicodes requeridos', que: 'Según configuración.', pasos: (v) => `${P(v).addGlyphs} con los que lista el mensaje.` };
G['integer_ppem_if_hinted'] = { titulo: 'Hinting sin PPEM entero', que: 'Fuentes con hinting deben tener head.flags bit 3.', pasos: (v) => `Si usás TTFAutohint/hinting de Glyphs, actualizá Glyphs y reexportá. ${reexportar(v)}` };
G['interpolation_issues'] = {
  titulo: 'Posibles errores de interpolación',
  que: 'Punto de inicio, dirección u orden de contornos distinto entre masters: el glifo se deforma en el medio.',
  pasos: (v) => `1. Abrí los glifos de la lista y compará los masters${v === 'g4' ? ' (Glyphs 4 tiene un panel de **Compatibility** que muestra qué no coincide)' : ''}.
2. Poné el punto de inicio en el mismo nodo en todos los masters (clic derecho sobre el nodo) y usá **Path > Correct Path Direction for all Masters**.
3. Ordená contornos y componentes igual en todos los masters.
4. Revisá el resultado en una instancia intermedia antes de reexportar.`,
};
G['legacy_accents'] = {
  titulo: 'Acentos "legacy" usados como componentes o con anchors',
  que: 'Los acentos ASCII/Latin-1 (´ ` ˆ ¨ ˜ ¸) no deben usarse para componer letras ni tener anchors; para eso están los combinantes (acutecomb…).',
  pasos: (v) => `1. En los acentuados, reemplazá componentes \`acute\` → \`acutecomb\`, \`grave\` → \`gravecomb\`, etc. (o ${P(v).updateInfo} y regenerá los compuestos).
2. Borrá los anchors (\`_top\`, \`top\`) de los acentos legacy.
3. Dales ancho positivo a los legacy. Si querés, armalos como componentes de los combinantes (al revés).`,
};
G['ligature_carets'] = {
  titulo: 'Ligaduras sin posiciones de cursor',
  que: 'Cada ligadura debería declarar dónde puede ir el cursor (GDEF ligature carets).',
  pasos: (v) => `1. En cada ligadura (\`f_f\`, \`f_i\`…), agregá anchors **\`caret_1\`**, **\`caret_2\`**… (clic derecho > **Add Anchor**) en la posición X donde va el cursor entre letras.
2. En todos los masters. Glyphs los convierte en GDEF al exportar.`,
  nota: 'TN lo baja a INFO cuando faltan del todo ("lacks-caret-pos"). Si hay algunos pero incompletos, es WARN.',
};
G['linegaps'] = { titulo: 'lineGap distinto de cero', que: 'hhea.lineGap y typoLineGap deberían ser 0.', pasos: metricasVerticales };
G['mandatory_avar_table'] = { titulo: 'Variable sin tabla avar', que: 'Se recomienda avar para que la interpolación siga la escala de pesos.', pasos: (v) => `Definí el mapeo de coordenadas: parámetro **Axis Location** en cada master y export, o **Axis Mappings** en ${P(v).font} > ${P(v).params}. Glyphs genera avar con eso.${v === 'g4' ? ' Glyphs 4 suma **Axis Mappings 2** (avar2), que no hace falta para esto.' : ''}` };
G['mandatory_glyphs'] = {
  titulo: '.notdef ausente, vacío o mal ubicado',
  que: '.notdef debe ser el primer glifo y tener dibujo (un rectángulo).',
  pasos: (v) => `1. ${P(v).addGlyphs} > \`.notdef\` si no existe, y dibujale un rectángulo (Glyphs lo crea solo si falta, pero puede ser que esté vacío o con Export desactivado).
2. Para que quede primero: no lo muevas en el orden; si usás **glyphOrder** en ${P(v).font} > ${P(v).params}, poné \`.notdef\` primero.
3. "too-many-contours": que tenga uno o dos contornos (rectángulo con contraforma).`,
};
G['missing_small_caps_glyphs'] = { titulo: 'Versalitas incompletas', que: 'Si hay smcp/c2sc, todas las letras deben tener su versalita.', pasos: (v) => `${P(v).addGlyphs} con los \`.sc\` que faltan, y ${P(v).features} > **Update**.` };
G['name/char_restrictions'] = { titulo: 'Caracteres no permitidos en name', que: 'Caracteres fuera de rango en la tabla name.', pasos: (v) => `Revisá Family Name, Style Name y las propiedades de ${P(v).props}: sacá caracteres raros (comillas tipográficas en IDs que solo admiten ASCII, etc.).` };
G['name/family_and_style_max_length'] = {
  titulo: 'Familia + estilo demasiado largos',
  que: 'nameID 1 + 2 no deben superar 27–32 caracteres (Windows/Office).',
  pasos: (v) => `Poné nombres cortos para Windows en ${P(v).exports} > ${P(v).props} > ${P(v).smFam}, o abreviá los estilos (ExtraBold → ExBold).`,
};
G['name/italic_names'] = {
  titulo: 'Nombres no coinciden con recta/itálica',
  que: 'Si la fuente es itálica, nameID 2/17 deben decir Italic; si es recta, no.',
  pasos: (v) => `${nombresExport(v)}

${anguloRecto(v)}`,
  nota: 'Si es una romana con ángulo (oblicua de diseño), FontSpector la considera itálica por el italicAngle.',
};
G['name/repeating_characters'] = { titulo: 'Caracteres repetidos en name', que: 'Texto con caracteres repetidos de forma sospechosa (p. ej. dos espacios).', pasos: (v) => `Revisá Family Name, Style Name y las propiedades de General: buscá espacios dobles o repeticiones.` };
G['universal/required_name_ids'] = {
  titulo: 'Faltan nameIDs obligatorios',
  que: 'Faltan nombres básicos (familia, estilo, nombre completo, PostScript, versión…).',
  pasos: (v) => `Glyphs los escribe todos si ${P(v).familyName} y el **Style Name** de cada export están completos. Revisá que no haya un parámetro **Prevent Name ID** o un **Name Table Entry** vacío que los elimine o pise.\n\n${reexportar(v)}`,
};
G['name/trailing_spaces'] = { titulo: 'Espacios al final de nombres', que: 'Algún nombre termina con espacio.', pasos: (v) => `Revisá Family Name, Style Name y todas las propiedades (Copyrights, Licenses…) en ${P(v).font} y ${P(v).exports}: borrá el espacio final.` };
G['nested_components'] = {
  titulo: 'Componentes anidados',
  que: 'Un compuesto usa otro compuesto (p. ej. ǻ = å + acute, y å a su vez es compuesto).',
  pasos: (v) => `1. Lo más limpio: rearmá el glifo con componentes base (p. ej. ǻ = \`a\` + \`ringcomb\` + \`acutecomb\` en vez de \`aring\` + \`acutecomb\`).
2. Alternativa en TTF: el parámetro **Decompose Components** del export descompone todo (pesa más; en OTF CFF siempre se descompone igual).
3. O dejarlo: TN lo baja a WARN porque la especificación lo permite.`,
  nota: 'WARN para TN. Solo importa en TTF: en OTF CFF los componentes siempre se descomponen.',
};
G['no_mac_entries'] = {
  titulo: 'Entradas Mac (platform 1) en name',
  que: 'Los name records de Macintosh ya no hacen falta.',
  pasos: (v) => `Glyphs 3 normalmente no los escribe. Si aparecen, revisá parámetros como **Name Table Entry** con platform 1 en ${P(v).font} o en los exports y sacalos.`,
  nota: 'TN: deseable, no obligatorio (WARN).',
};
G['no_vert_and_vrt2'] = { titulo: 'vert y vrt2 juntos', que: 'Solo uno de los dos features.', pasos: (v) => `${P(v).features}: borrá uno.` };
G['overlaps_bit'] = {
  titulo: 'Bit de superposición (TTF variable)',
  que: 'En TTF con contornos superpuestos (típico en variables) el bit OVERLAP_SIMPLE debe estar activo para que macOS los rellene bien.',
  pasos: (v) => `Glyphs no lo expone como opción. ${reexportar(v)} Si el WARN es "overlaps-bit-set" en una fuente sin superposiciones, no pasa nada.`,
  nota: 'WARN, suele ser cosa del exportador.',
};
G['required_tables'] = { titulo: 'Tablas requeridas y opcionales', que: 'Tablas obligatorias de OpenType ausentes (o informa las opcionales presentes).', pasos: (v) => `INFO "optional-tables" solo informa. Si falta una obligatoria: ${reexportar(v)}` };
G['rupee'] = { titulo: 'Falta el signo de rupia', que: 'Solo para fuentes índicas.', pasos: (v) => `${P(v).addGlyphs} > \`rupeeIndian\` (U+20B9).` };
G['sfnt_version'] = { titulo: 'sfntVersion incorrecto', que: 'OTTO para CFF, 0x00010000 para TrueType.', pasos: compilador };
G['smallcaps_before_ligatures'] = { titulo: 'smcp después de liga', que: 'Las lookups de versalitas deben ir antes que las de ligaduras.', pasos: (v) => `${P(v).features}: arrastrá \`smcp\` (y \`c2sc\`) arriba de \`liga\` en la lista de features.` };
G['smart_dropout'] = {
  titulo: 'Sin smart dropout control (TTF)',
  que: 'TTF con hinting debería activar dropout control en la tabla prep.',
  pasos: (v) => `Si exportás TTF con **Autohint** (ttfautohint) eso se incluye. Sin hinting podés ignorarlo.`,
  nota: 'TN lo baja a WARN: decisión del estudio.',
};
G['soft_hyphen'] = { titulo: 'Guion blando (U+00AD)', que: 'Tener un glifo para el soft hyphen puede mostrar guiones de más.', pasos: (v) => `Si existe \`uni00AD\`/\`softhyphen\`, sacale el Unicode o desactivá Export.` , nota: 'Opinión discutida; es WARN.'};
G['stylisticset_description'] = {
  titulo: 'Stylistic sets sin nombre',
  que: 'Cada ssXX debería tener un nombre visible (featureNames).',
  pasos: (v) => `${P(v).features} > seleccioná \`ss01\` (y los demás) y agregá al principio del código:
\`\`\`
featureNames {
  name "Alternativa de a";
};
\`\`\`
Reexportá. El nombre es el que muestran InDesign, Illustrator y Figma.`,
};
G['suspicious_sidebearings'] = { titulo: 'Sidebearings sospechosos en el variable', que: 'Márgenes que cambian de forma inconsistente entre masters.', pasos: (v) => `Revisá los glifos de la lista en todos los masters con **Window > Kerning**/**Text** y las métricas (claves de métricas tipo \`=n\`).` };
G['tabular_kerning'] = {
  titulo: 'Cifras tabulares con kerning',
  que: 'Las tabulares no deben tener kerning, si no las columnas se desalinean.',
  pasos: (v) => `1. **Window > Kerning**: filtrá por los \`.tf\` y borrá los pares.
2. Sacá los \`.tf\` de los grupos de kerning: ${P(v).glyphInfo} → campos de grupo izquierdo/derecho vacíos (o paleta Info > Kerning groups).`,
};
G['transformed_components'] = {
  titulo: 'Componentes escalados o rotados',
  que: 'Componentes con escala o espejado se ven mal en algunos rasterizadores (sobre todo con hinting).',
  pasos: (v) => `1. Glyphs ya descompone al exportar TTF los componentes escalados o desplazados verticalmente, **salvo** que haya un parámetro **Keep Transformed Components** en el export o en el Variable Font Setting: buscalo y sacalo.
2. Si el aviso sigue (p. ej. componentes rotados o espejados), descomponé esos glifos a mano (${P(v).decompose}) o rearmalos sin transformación.
3. TN lo baja a WARN: es decisión del estudio.`,
};
G['typoascender_exceeds_Agrave'] = {
  titulo: 'typoAscender menor que la altura de À',
  que: 'Si typoAscender < yMax de Agrave, macOS ignora las métricas y usa un interlineado enorme.',
  pasos: (v) => `Subí **typoAscender** (y hheaAscender igual) por encima del tope de À en todos los masters.

${metricasVerticales(v)}`,
};
G['typographic_family_name'] = { titulo: 'Familia tipográfica inconsistente', que: 'nameID 16 distinto entre archivos.', pasos: (v) => `${P(v).font} > ${P(v).familyName} igual en todos los .glyphs; revisá que ningún export tenga un ${P(v).typoFam} distinto.` };
G['unique_glyphnames'] = { titulo: 'Nombres de glifo repetidos', que: 'Dos glifos con el mismo nombre en el binario.', pasos: (v) => `Buscá duplicados (a veces por nombres de producción repetidos, p. ej. dos glifos que reciben el mismo \`uniXXXX\`). Renombrá uno o cambiale el Unicode; mirá ${P(v).glyphInfo} > Production Name.` };
G['unreachable_glyphs'] = {
  titulo: 'Glifos inalcanzables',
  que: 'Glifos que no tienen Unicode ni aparecen en ningún feature: solo suman peso.',
  pasos: (v) => `1. Para cada glifo de la lista: o lo conectás a un feature (${P(v).features} > **Update**, o agregándolo a \`ss01\`, \`salt\`, etc.), o desactivás **Export**.
2. Glifos auxiliares que solo se usan como componentes (\`_part.xxx\`) deberían tener Export apagado: Glyphs los descompone al exportar.`,
};
G['unwanted_aat_tables'] = { titulo: 'Tablas AAT', que: 'Tablas de Apple (morx, kerx…) que no hacen falta.', pasos: (v) => 'Glyphs no las genera; probablemente vengan de otra herramienta de post-proceso. Reexportá desde Glyphs.' };
G['unwanted_tables'] = { titulo: 'Tablas no deseadas', que: 'Tablas de herramientas de desarrollo (FFTM, TTFA, prop, etc.).', pasos: (v) => `Si la tabla es TTFA (ttfautohint) no pasa nada grave; si viene de otra herramienta, reexportá desde Glyphs.` };
G['valid_glyphnames'] = {
  titulo: 'Nombres de glifo inválidos',
  que: 'Nombres con caracteres no permitidos, de más de 63 caracteres o mal formados.',
  pasos: (v) => `1. Glyphs usa *nombres de producción* al exportar; revisalos en ${P(v).glyphInfo} > **Production Name**.
2. Nombres válidos: letras, números, \`.\` y \`_\`, sin empezar con número, máx. 63.
3. \`non-compliant-00A0\`: el espacio duro debería llamarse \`uni00A0\` (no \`nbspace\`): ${P(v).updateInfo} en ese glifo.`,
};
G['varfont/consistent_axes'] = { titulo: 'Variables con ejes distintos', que: 'Todos los variables de la familia deben tener los mismos ejes y rangos.', pasos: (v) => `Igualá ${P(v).font} > **Axes** y los masters extremos en todos los .glyphs.` };
G['varfont/duplexed_axis_reflow'] = { titulo: 'Eje "duplexado" que cambia anchos', que: 'Ejes como GRAD no deben cambiar el avance.', pasos: (v) => `En los masters de ese eje, mantené el mismo ancho que el master base (metrics keys \`=a\` o igualando widths).` };
G['varfont/instances_in_order'] = { titulo: 'Instancias desordenadas', que: 'Las instancias de fvar deberían ir en orden de wght creciente.', pasos: (v) => `${P(v).exports}: reordená los exports arrastrando (de Thin a Black).` };
G['whitespace_glyphs'] = { titulo: 'Faltan espacios', que: 'Debe haber space (U+0020) y nbspace (U+00A0).', pasos: (v) => `${P(v).addGlyphs} > \`space\` y \`nbspace\` (uni00A0), con el mismo ancho.` };
G['whitespace_ink'] = { titulo: 'Espacios con dibujo', que: 'Glifos de espacio (space, nbspace, thinspace…) no deben tener contornos.', pasos: (v) => `Abrí los glifos de la lista y borrá cualquier contorno o componente.` };
G['whitespace_widths'] = { titulo: 'space y nbspace con anchos distintos', que: 'Deben tener el mismo ancho.', pasos: (v) => `Poné en \`nbspace\` la métrica **=space** en ambos lados o el mismo width, en todos los masters.` };

// ======================= Adobe / Google incluidos en el perfil TN
G['adobefonts/family/consistent_upm'] = { titulo: 'UPM distinto entre estilos', que: 'Toda la familia con el mismo unitsPerEm.', pasos: (v) => `${P(v).font} > **Units per Em** igual en todos los .glyphs.` };
G['adobefonts/nameid_1_win_english'] = { titulo: 'Falta nameID 1 Windows inglés', que: 'Tiene que existir el registro nameID 1 (3, 1, 0x409).', pasos: (v) => `Glyphs lo escribe siempre; si falta, revisá **Name Table Entry** puestos a mano. ${reexportar(v)}` };
G['adobefonts/unsupported_tables'] = { titulo: 'Tablas no soportadas por Adobe', que: 'Adobe rechaza ciertas tablas.', pasos: (v) => `Mirá cuáles lista el mensaje. Si vienen de post-proceso, reexportá desde Glyphs. Si es una tabla de color o de hinting que agregaste a propósito, consultá con TN.` };
G['googlefonts/STAT/axis_order'] = { titulo: 'Orden de ejes en STAT', que: 'Solo informativo.', pasos: (v) => 'No hay que hacer nada.' };
G['googlefonts/family/equal_codepoint_coverage'] = {
  titulo: 'Cobertura de caracteres distinta entre estilos',
  que: 'Todos los estilos deben tener los mismos caracteres.',
  pasos: (v) => `Mirá en el mensaje qué caracteres tiene un estilo y no otro. Revisá **Remove Glyphs** / **Keep Glyphs** por export y glifos con Export apagado (${P(v).exports} > ${P(v).params}).`,
};

// ======================= Shaping
G['dotted_circle'] = {
  titulo: 'Círculo punteado (◌)',
  que: 'U+25CC se muestra cuando una marca queda sin base; debería existir y aceptar marcas.',
  pasos: (v) => `1. ${P(v).addGlyphs} > \`dottedCircle\`.
2. Dibujalo (o copialo de otra fuente) y ponele anchors \`top\`, \`bottom\` (${P(v).anchors}).
3. ${P(v).features} > **Update**: Glyphs lo incluye en mark/mkmk.`,
  nota: 'TN lo baja a INFO cuando falta (fuentes de escritura simple pueden vivir sin él).',
};
G['soft_dotted'] = {
  titulo: 'i/j no pierden el punto con acentos arriba',
  que: 'Con i, j, į, ị… seguidos de un acento combinante arriba (p. ej. į̀), el punto debe desaparecer.',
  pasos: (v) => `1. Tené las versiones sin punto: \`idotless\` y \`jdotless\` (${P(v).addGlyphs}). Con esos, Glyphs genera solo el código de soft-dotted en \`ccmp\`: ${P(v).features} > **Update** y reexportá.
2. Si el mensaje sigue listando casos como į̀ o ị̀, armá versiones sin punto de esas letras, p. ej. \`iogonek.dotless\` e \`idotbelow.dotless\` (componentes: \`idotless\` + el acento de abajo), y agregá al final de \`ccmp\`:
   \`\`\`
   lookup soft_dotted {
     sub [i j iogonek idotbelow]' @CombiningTopAccents by [idotless jdotless iogonek.dotless idotbelow.dotless];
   } soft_dotted;
   \`\`\`
   (definí la clase \`@CombiningTopAccents\` con tus acentos combinantes de arriba si no existe).
3. Probá en **Window > Text** con \`į̀\`.`,
  nota: 'TN lo baja a WARN: "es nuevo y poco conocido; puede dar más dolores de cabeza que beneficios". Decisión tuya.',
};

// ---------------------------------------------------------------- problemas del motor
export const PROBLEMAS_MOTOR = {
  'opentype/family/unique_names': {
    codes: ['invalid-config'],
    texto: '**Resultado corregido.** El motor oficial de FontSpector (1.6) devuelve siempre un FAIL falso (`invalid-config`) porque a este chequeo le falta su configuración por defecto. Lo que ves acá es el mismo chequeo, con el mismo algoritmo, corrido con la configuración que documenta FontSpector: nameIDs 3, 4, 6 y 25 únicos, y los pares 1+2, 16+17 y 21+22. Si una versión nueva del motor lo arregla, se usa directamente el resultado del motor.',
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
