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

// ======================= Más bloques que se repiten (perfiles que no son Type Network)
const NOTA_GF = 'Es una regla de Google Fonts: solo importa si la familia se va a publicar ahí.';
const NOTA_MS = 'Es una regla de Microsoft, pensada para las fuentes que vienen con Windows y Office. Para cualquier otra fuente, tomala como una sugerencia.';
const NOTA_MT = 'Es una regla de Monotype: solo importa si la fuente se entrega a Monotype.';
const NOTA_FW = 'Es una regla de Fontwerk: solo importa si la fuente se entrega a Fontwerk.';
const NOTA_ISO = 'ISO 15008 trata de la legibilidad de las pantallas dentro del auto. Pasar este chequeo no garantiza que se cumpla la norma, y solo importa si la fuente es para ese uso.';

const repoGF = (archivo, que) => `Este chequeo no mira la fuente: lee \`${archivo}\`, un archivo que va junto a las fuentes en la carpeta de la familia del repositorio google/fonts. No hay nada que cambiar en Glyphs.

${que}

Solo corre cuando ese archivo se suelta junto con las fuentes.`;

const metricasGF = (v) => `Google Fonts pide el mismo esquema que Type Network, con una condición más: \`hheaAscender\` + |\`hheaDescender\`| tiene que estar entre el 120 % y el 200 % de las unidades por em (por encima del 150 % es un WARN).

${metricasVerticales(v)}`;

const statGlyphs = (v) => `Glyphs arma la tabla STAT solo a partir de los ejes (${P(v).font} > **Axes**), el **Style Name** de cada export y el **Axis Location** de masters y exports. Lo que se puede ajustar, en ${P(v).exports} > el export > ${P(v).params}:
- **Style Name as STAT entry** (valor: la etiqueta del eje, p. ej. \`wght\`): usa el nombre de ese export como nombre de su valor en ese eje.
- **Elidable STAT Axis Value Name** (valor: la etiqueta del eje): marca ese nombre como uno que se puede omitir (el "Regular" de cada eje).`;

const fsTypeGlyphs = (v, valor) => `${P(v).font} > ${P(v).params}: agregá **fsType** y elegí ${valor}. También se puede poner por export en ${P(v).exports}.`;

const pesoGlyphs = (v) => `${P(v).exports} > seleccioná el export > **Weight Class** (en ${P(v).props}): elegí el peso que corresponde al nombre; el campo también acepta el número. En una fuente variable, el valor sale del export que está en el origen.`;

// ======================= Chequeos universales, de OpenType y de contornos que suman los motores más nuevos
G['STAT_strings'] = { titulo: 'Textos de STAT', que: 'En STAT, la palabra "Italic" solo puede nombrar valores del eje ital.', pasos: (v) => `Suele pasar en el archivo itálico de una familia: los nombres del eje de peso salen como "Light Italic", "Bold Italic"…

${statGlyphs(v)}

Para que "Italic" no quede en los nombres de peso, dale a la familia un eje Italic (mirá \`opentype/STAT/ital_axis\`), así Glyphs pone esa palabra en su propio eje.` };
G['alt_caron'] = {
  titulo: 'Ľ ď ľ ť armadas con el acento equivocado',
  que: 'Lcaron, dcaron, lcaron y tcaron tienen que usar el caron vertical (parece una cuña chica o un apóstrofo), no el caron normal, una coma ni una comilla.',
  pasos: (v) => `1. ${P(v).addGlyphs}: agregá \`caroncomb.alt\` y dibujá el caron vertical (más angosto y más derecho que un apóstrofo).
2. Seleccioná \`Lcaron\`, \`dcaron\`, \`lcaron\` y \`tcaron\` y rearmalos: **Glyph > Create Composite**. Con \`caroncomb.alt\` en la fuente, Glyphs lo usa solo.
3. Revisá la posición (ancla \`topright\` en las letras base) y el espaciado después del acento, en todos los masters.`,
  nota: 'Es WARN. Importa para el checo y el eslovaco.',
};
G['cjk_chws_feature'] = { titulo: 'Fuente CJK sin chws ni vchw', que: 'Las fuentes CJK deberían tener los features de espaciado contextual chws y vchw.', pasos: (v) => `Solo para fuentes CJK. Agregá los features en ${P(v).features}, o agregalos después de exportar con la utilidad \`chws_tool\` que nombra el texto de abajo.`, nota: 'Es WARN y no aplica a las fuentes latinas.' };
G['cjk_not_enough_glyphs'] = { titulo: 'Pocos caracteres CJK en la fuente', que: 'La fuente tiene algunos caracteres CJK, pero menos de 150 (el set CJK más chico, kana).', pasos: (v) => `Si la fuente no es CJK, probablemente esos caracteres estén codificados por error: buscá los glifos de la lista y corregí o quitá su valor Unicode en ${P(v).glyphInfo}. Si es CJK, completá el set.` };
G['cmap/format_12'] = { titulo: 'cmap formato 12 mal armado', que: 'Una subtabla cmap de formato 12 tiene que contener caracteres más allá de U+FFFF, y también todos los caracteres de la subtabla de formato 4.', pasos: compilador };
G['color_cpal_brightness'] = {
  titulo: 'Capas de color demasiado oscuras o demasiado claras',
  que: 'En una fuente COLRv0 los colores son fijos: una capa muy oscura desaparece sobre fondo oscuro, y una muy clara sobre fondo blanco.',
  pasos: (v) => `1. ${P(v).font} > ${P(v).params} > **Color Palettes**: cambiá los colores que lista el mensaje por otros de brillo medio.
2. Si una capa tiene que tomar el color del texto, no le des un color de la paleta: usá el color del texto (foreground) para esa capa.
3. Reexportá.`,
  nota: 'Es WARN y solo aplica a las fuentes de color.',
};
G['empty_glyph_on_gid1_for_colrv0'] = {
  titulo: 'COLRv0: el segundo glifo tiene que estar vacío',
  que: 'Windows 10 pinta el glifo de la posición 1 (justo después de .notdef) encima de otros glifos en las fuentes COLR versión 0. Un glifo vacío ahí lo evita.',
  pasos: (v) => `${P(v).font} > ${P(v).params} > **glyphOrder**: poné \`.notdef\` primero y un glifo vacío justo después (\`space\`, por ejemplo). Reexportá.`,
  nota: 'Solo para fuentes de color COLRv0.',
};
G['file_size'] = {
  titulo: 'El archivo es demasiado grande',
  que: 'Los archivos de fuente muy grandes tardan en servirse y en cargarse. El mensaje da el tamaño y el límite del perfil.',
  pasos: (v) => `Lo que vuelve pesado un archivo, de más a menos:
1. El **hinting** en TTF: exportá sin él, o achicá el rango en **TTFAutohint options** (mirá \`hinting_impact\`).
2. **Muchos masters o ejes** en una fuente variable: revisá que cada master haga falta.
3. **Contornos descompuestos**: en TTF dejá las letras acentuadas como componentes (sin el parámetro **Decompose Components**).
4. **Glifos que no hacen falta** en esta versión: **Remove Glyphs** o **Export Glyphs** en el export.`,
};
G['hinting_impact'] = { titulo: 'Cuánto pesa el hinting', que: 'Informativo: compara el tamaño del archivo con y sin hinting.', pasos: (v) => `No hay nada que corregir. Si el hinting ocupa demasiado del archivo, achicá el rango de tamaños en **TTFAutohint options** (${P(v).exports} > el export > ${P(v).params}) o exportá sin hinting.` };
G['math_signs_width'] = {
  titulo: 'Signos matemáticos con anchos distintos',
  que: 'Los signos matemáticos (+ − × ÷ = < > ± ≈ ≠ ≤ ≥ …) suelen compartir un mismo ancho, idealmente el de las cifras tabulares.',
  pasos: (v) => `1. Elegí el ancho (el mensaje da el más común).
2. En cada signo, poné el mismo ancho: con todos seleccionados, escribilo en el campo de ancho de ${P(v).paletaInfo}, o vinculalos con una clave de métricas (\`=plus\` en el campo de ancho).
3. Centrá el dibujo y repetí en todos los masters.`,
  nota: 'Es WARN: una convención, no una regla.',
};
G['name/no_copyright_on_description'] = { titulo: 'Copyright dentro de la descripción', que: 'La descripción (nameID 10) no debe llevar el aviso de copyright: eso va en el nameID 0.', pasos: (v) => `${P(v).font} > ${P(v).props}: pasá el texto del copyright de **Descriptions** a **Copyrights**. Revisá también los exports.` };
G['opentype/family/panose_familytype'] = { titulo: 'El tipo de familia PANOSE difiere entre estilos', que: 'El primer número PANOSE (tipo de familia: 2 Latin Text, 3 Script, 4 Decorative, 5 Symbol) tiene que ser el mismo en toda la familia.', pasos: (v) => `${P(v).font} > ${P(v).params} > **panose**: poné el mismo primer valor en todos los archivos .glyphs de la familia. Si un export tiene su propio parámetro **panose** (${P(v).exports}), hacelo coincidir o quitalo.` };
G['opentype/vendor_id'] = { titulo: 'El vendor ID difiere de la configuración', que: 'OS/2.achVendID tiene que ser el que está escrito en el archivo de configuración del chequeo.', pasos: (v) => `${P(v).font} > ${P(v).params} > **vendorID**: los cuatro caracteres de tu fundidora.`, nota: 'Sin archivo de configuración este chequeo no corre.' };
G['os2_metrics_match_hhea'] = { titulo: 'Las métricas de OS/2 y hhea difieren', que: 'typoAscender/typoDescender/typoLineGap tienen que ser iguales a hheaAscender/hheaDescender/hheaLineGap, así el interlineado es el mismo en Mac, Windows y Linux.', pasos: metricasVerticales, nota: 'En una fuente que ya está publicada, cambiar estos valores mueve las líneas en los documentos de quienes la usan.' };
G['outline_direction'] = {
  titulo: 'Dirección de los contornos',
  que: 'El contorno exterior de cada glifo tiene que ir para un lado y las contraformas para el otro. Con la dirección equivocada algunos programas rellenan las contraformas o dejan la letra vacía.',
  pasos: (v) => `1. Abrí los glifos de la lista (copiá los nombres del mensaje y pegalos en una pestaña nueva como \`/a/b/c\`).
2. **Path > Correct Path Direction** (⇧⌘R). Con ⌥ apretada el menú ofrece **Correct Path Direction for all Masters**.
3. Para hacer toda la fuente: seleccioná todos los glifos en la vista de fuente y corré el mismo comando.
4. Revisá los glifos donde una forma está dentro de otra a propósito (\`®\`, \`©\`, \`@\`): ahí la dirección se pone a mano con **Path > Reverse Contours**.`,
};
G['overlapping_path_segments'] = {
  titulo: 'Segmentos de contorno uno encima de otro',
  que: 'Dos segmentos comparten las mismas coordenadas: generalmente un contorno pegado dos veces, o un segmento que va y vuelve por la misma línea.',
  pasos: (v) => contornos(v, 'Borrá el contorno duplicado, o unificá las formas con **Path > Remove Overlap** (⇧⌘O). Si un segmento se dobla sobre sí mismo, borrá el punto de más.'),
};
G['varfont/unsupported_axes'] = { titulo: 'Fuente variable con un eje ital', que: 'Chrome todavía no soporta el eje ital, así que este chequeo pide fuentes variables sin él.', pasos: (v) => `Si la romana y la itálica están en la misma fuente variable, exportalas como dos archivos (un .glyphs o un Variable Font Setting para cada una). Si el eje está solo para rotular la tabla STAT (mirá \`opentype/STAT/ital_axis\`), este chequeo y ese piden cosas opuestas: decidí según adónde va la fuente.`, nota: 'Google Fonts quiere la itálica como un archivo aparte. Type Network acepta fuentes con un eje ital.' };
G['vtt_volt_data'] = { titulo: 'Datos fuente de VTT o VOLT', que: 'Las tablas fuente de Visual TrueType (TSI*) y de VOLT no deben viajar en la fuente final.', pasos: (v) => `Glyphs no las escribe. Vienen de hacer el hinting o editar la fuente con esas herramientas después de exportar: usá su opción "ship", o reexportá desde Glyphs.` };

// ======================= Font Bureau
G['fontbureau/ytlc_sanity'] = { titulo: 'Eje YTLC con valores inusuales', que: 'En el eje paramétrico YTLC (x-height), Font Bureau espera valores en milésimas del em, igual que la x-height misma.', pasos: (v) => `${P(v).masters} > cada master > **Axis Location** (en ${P(v).params}): poné para YTLC la x-height real de ese master, en unidades de un em de 1000 (una x-height de 500 → 500).`, nota: 'Solo para fuentes con ejes paramétricos.' };

// ======================= ISO 15008 (pantallas dentro del auto)
G['iso15008/proportions'] = { titulo: 'Proporciones de la H', que: 'El ancho de la H dividido por su altura tiene que estar entre 0,65 y 0,80.', pasos: (v) => `Es una decisión de diseño: ensanchá o angostá las mayúsculas (y con ellas el resto de la fuente) hasta que la H caiga en ese rango. Revisá todos los masters.`, nota: NOTA_ISO };
G['iso15008/stem_width'] = { titulo: 'Peso de las astas', que: 'El ancho del asta dividido por la altura de la ascendente tiene que estar entre 0,10 y 0,20: ni muy fina ni muy negra.', pasos: (v) => `Es una decisión de diseño. Para uso en el auto exportá solo los pesos que caen en ese rango (de Regular a SemiBold, normalmente), o agregá un export hecho para eso.`, nota: NOTA_ISO };
G['iso15008/intercharacter_spacing'] = { titulo: 'Espacio entre letras', que: 'Entre dos astas verticales ("ll") tiene que haber 150–240 % del ancho del asta; entre una diagonal y una vertical ("vl") al menos 85 %; dos diagonales ("vv") no deben tocarse.', pasos: (v) => `1. Revisá los sidebearings de \`l\` y \`v\` (y el kerning de \`vv\` y \`vl\`) en ${P(v).paletaInfo} y en **Window > Kerning**.
2. Si la fuente está ajustada a propósito, hacé una versión más abierta para este uso: un export con un filtro que sume tracking, o un master espaciado para eso.`, nota: NOTA_ISO };
G['iso15008/interword_spacing'] = { titulo: 'Ancho del espacio', que: 'El espacio tiene que medir entre el 250 % y el 300 % del hueco entre la l y la m.', pasos: (v) => `Cambiá el ancho de \`space\` (y de \`nbspace\`, con la clave \`=space\`) en todos los masters. El mensaje da los valores medidos.`, nota: NOTA_ISO };
G['iso15008/interline_spacing'] = { titulo: 'Interlineado', que: 'Entre la parte de abajo de las descendentes de una línea y la parte de arriba de las ascendentes de la siguiente tiene que haber al menos el ancho de un asta.', pasos: (v) => `Subí \`typoAscender\`/\`hheaAscender\` o bajá \`typoDescender\`/\`hheaDescender\` hasta que exista ese espacio.

${metricasVerticales(v)}`, nota: NOTA_ISO };

// ======================= Fontwerk
G['fontwerk/embedding_bit'] = { titulo: 'El embedding (fsType) no es Preview & Print', que: 'Fontwerk pide OS/2.fsType = 4, Preview & Print embedding.', pasos: (v) => fsTypeGlyphs(v, '**Preview & Print embedding** solamente'), nota: NOTA_FW };
G['fontwerk/glyph_coverage'] = { titulo: 'Falta el set mínimo de caracteres de Fontwerk', que: 'Fontwerk pide al menos los caracteres de su set "FW LAT Std". El mensaje lista los que faltan.', pasos: (v) => `1. Copiá los nombres de la lista.
2. ${P(v).addGlyphs}: pegalos y hacé clic en **Generate**.
3. Dibujalos; los compuestos los arma Glyphs.

La dirección del texto de abajo tiene el set como archivo de filtro de Glyphs, para ver en la vista de fuente qué falta.`, nota: NOTA_FW };
G['fontwerk/name_consistency'] = { titulo: 'Nombres escritos distinto dentro de la tabla name', que: 'Familia + estilo tienen que leerse igual en cada par: nameID 1 + 2, nameID 4, nameID 16 + 17 y nameID 21 + 22 ("Regular" puede omitirse).', pasos: nombresExport, nota: 'La causa habitual es un nombre puesto a mano en un lugar (un Full Name o un Typographic Family Name escrito distinto). Quitar la propiedad hecha a mano y dejar que Glyphs arme los nombres lo arregla.' };
G['fontwerk/name_entries'] = { titulo: 'Las entradas de la tabla name difieren de la configuración', que: 'Las entradas name que lista el archivo de configuración del chequeo tienen que estar en la fuente, con ese texto exacto.', pasos: (v) => `${P(v).font} > ${P(v).props}: corregí la propiedad que nombra el mensaje (Copyrights, Trademarks, Manufacturers, Designers, Licenses, las URLs…). La tabla de qué propiedad es cada nameID está en \`typenetwork/name/mandatory_entries\`.`, nota: 'Sin archivo de configuración este chequeo no corre.' };
G['fontwerk/weightclass'] = { titulo: 'usWeightClass no coincide con el nombre del peso (Fontwerk)', que: 'Hairline 1–99, Thin 100, XLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, XBold 800, Black 900, XBlack 901–1000.', pasos: pesoGlyphs, nota: NOTA_FW };

// ======================= Microsoft
G['microsoft/STAT_axis_values'] = { titulo: 'Valores repetidos en STAT', que: 'En cada eje, cada valor de la tabla STAT tiene que aparecer una sola vez.', pasos: (v) => `Dos exports comparten un lugar en un eje con nombres distintos, o el mismo nombre está en dos lugares.

${statGlyphs(v)}

Revisá el **Axis Location** de los exports: dos exports que deberían compartir un valor en un eje (Bold y Bold Italic en el eje de peso) tienen que tener exactamente el mismo número.`, nota: NOTA_MS };
G['microsoft/STAT_table_axis_order'] = { titulo: 'Orden de los ejes en STAT', que: 'Microsoft espera los ejes de STAT en un orden fijo: tamaño óptico, ancho, peso, inclinación, itálica.', pasos: (v) => `${P(v).font} > **Axes**: reordená arrastrando (opsz, wdth, wght, slnt, ital). Glyphs escribe fvar y STAT en ese orden. Reexportá.`, nota: NOTA_MS };
G['microsoft/STAT_table_eliding_bit'] = { titulo: 'STAT: los nombres "normales" no están marcados como omitibles', que: 'Los nombres que significan "normal" en cada eje (Regular, Normal, Roman, Upright) tienen que estar marcados como omitibles, para que el estilo se llame "Bold" y no "Bold Regular".', pasos: (v) => `En ${P(v).exports}, en el export que está en el valor normal del eje (el Regular), agregá en ${P(v).params} **Elidable STAT Axis Value Name** con la etiqueta del eje (\`wght\`). Agregá uno por cada eje en el que ese export sea el normal (\`wdth\`, \`ital\`…).`, nota: NOTA_MS };
G['microsoft/fvar_STAT_axis_ranges'] = { titulo: 'Instancias con nombre fuera de los rangos de STAT', que: 'Cada valor de una instancia con nombre tiene que caer dentro de un rango de la tabla STAT, y de uno solo.', pasos: (v) => `Revisá que cada export de la fuente variable esté en un lugar que tenga nombre: el **Axis Location** de cada export tiene que coincidir con los valores que Glyphs escribe en STAT (los lugares de los otros exports en ese eje). Un export en un lugar intermedio raro no tiene rango propio.

${reexportar(v)}`, nota: NOTA_MS };
G['microsoft/copyright'] = { titulo: 'Sin copyright', que: 'El copyright (nameID 0) tiene que existir y no estar vacío.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Copyrights**: escribilo (p. ej. \`Copyright © 2026 Foundry. All rights reserved.\`).` };
G['microsoft/fstype'] = { titulo: 'El embedding (fsType) no es Editable', que: 'Microsoft pide OS/2.fsType = 8, Editable embedding.', pasos: (v) => fsTypeGlyphs(v, '**Editable embedding** solamente'), nota: NOTA_MS };
G['microsoft/license_description'] = { titulo: 'Descripción de la licencia', que: 'La descripción de la licencia (nameID 13) tiene que llevar el texto que Microsoft usa en sus propias fuentes.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Licenses**.`, nota: 'Espera el texto de licencia de las fuentes que publica Microsoft. Para fuentes propias, con licencia propia, este FAIL se puede ignorar.' };
G['microsoft/manufacturer'] = { titulo: 'Sin fabricante', que: 'El fabricante (nameID 8) tiene que existir y no estar vacío.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Manufacturers**: el nombre de la fundidora.` };
G['microsoft/office_ribz_req'] = { titulo: 'Office: Regular, Bold, Italic, Bold Italic', que: 'Para Office, el nameID 2 solo puede ser Regular, Italic, Bold o Bold Italic. Cualquier otra palabra de estilo (Light, SemiBold, Condensed…) tiene que estar en el nombre de la familia, nameID 1.', pasos: nombresExport, nota: 'Es lo que hace Glyphs por defecto: un export "Light" recibe nameID 1 "Familia Light" y nameID 2 "Regular". Si falla, buscá un Style Map Style Name puesto a mano.' };
G['microsoft/trademark'] = { titulo: 'Sin trademark', que: 'El trademark (nameID 7) tiene que existir y no estar vacío.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Trademarks** (p. ej. \`Family is a trademark of Foundry.\`).` };
G['microsoft/vendor_url'] = { titulo: 'URL del fabricante', que: 'La URL del fabricante (nameID 11) tiene que apuntar a microsoft.com.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Manufacturer URL**.`, nota: 'Solo tiene sentido para las fuentes que publica Microsoft. En tus propias fuentes la URL es la de tu fundidora, y este FAIL se puede ignorar.' };
G['microsoft/version'] = { titulo: 'Formato del texto de versión', que: 'La versión (nameID 5) tiene que empezar con "Version X.YY", con dígitos.', pasos: (v) => `Poné la versión ${P(v).version}. Si hay un parámetro **versionString** en ${P(v).font} > ${P(v).params}, tiene que empezar con \`Version %d.%03d\` (Glyphs completa los números); quitá cualquier texto que haya antes.` };
G['microsoft/vertical_metrics'] = { titulo: 'Las métricas hhea y win difieren (sin Use Typo Metrics)', que: 'Cuando Use Typo Metrics está apagado, hheaAscender tiene que ser igual a winAscent, hheaDescender igual a winDescent y hheaLineGap tiene que ser 0.', pasos: (v) => `Hay dos salidas:
1. Activá **Use Typo Metrics** (${P(v).font} > ${P(v).params}) y seguí el esquema de abajo; entonces el chequeo no aplica.
2. Dejalo apagado y poné, en cada master, \`hheaAscender\` = \`winAscent\`, \`hheaDescender\` = −\`winDescent\`, \`hheaLineGap\` = 0.

${metricasVerticales(v)}` };
G['name_id_1'] = { titulo: 'Sin nombre de familia (nameID 1)', que: 'La tabla name tiene que tener un nameID 1.', pasos: (v) => `Glyphs siempre lo escribe a partir de ${P(v).familyName} en ${P(v).font}. Si falta, el nombre de la familia está vacío o lo reemplaza un **Name Table Entry** puesto a mano. ${reexportar(v)}` };
G['name_id_2'] = { titulo: 'Sin nombre de estilo (nameID 2)', que: 'La tabla name tiene que tener un nameID 2.', pasos: (v) => `Glyphs siempre lo escribe a partir del **Style Name** del export y su Style Linking (${P(v).exports}). Si falta, revisá que el export tenga un Style Name. ${reexportar(v)}` };
G['name_length_req'] = { titulo: 'Familia + estilo con más de 31 caracteres', que: 'Para Office, el nombre de la familia y el del estilo juntos tienen que tener 31 caracteres o menos.', pasos: (v) => `Poné nombres más cortos para Windows en ${P(v).exports} > ${P(v).props} > ${P(v).smFam}, o abreviá los estilos (ExtraBold → ExBold, Condensed → Cond).` };
G['tnum_glyphs_equal_widths'] = { titulo: 'Cifras tabulares con anchos distintos', que: 'Todos los glifos que el feature tnum pone en su lugar tienen que tener el mismo ancho.', pasos: (v) => `1. Seleccioná los glifos tabulares (\`.tf\`, \`.tosf\`; buscá "tf" en la vista de fuente).
2. Con todos seleccionados, escribí el ancho en el campo de ancho de ${P(v).paletaInfo}.
3. Repetí en todos los masters. Mirá también \`typenetwork/family/tnum_horizontal_metrics\`.` };

// ======================= Monotype
G['monotype/DSIG'] = { titulo: 'Sin tabla DSIG', que: 'Monotype pide una tabla DSIG (firma digital); alcanza con una vacía.', pasos: (v) => `${P(v).font} > ${P(v).params}: agregá **Export DSIG Table** y dejalo **activado** (también se puede poner por export).${v === 'g4' ? ' Glyphs 4 ya la exporta por defecto en TrueType; el parámetro hace falta para OTF.' : ''}`, nota: 'El chequeo universal `dsig` pide lo contrario (sin DSIG). Monotype es la excepción.' };
G['monotype/GSUB/feature_dependencies'] = { titulo: 'subs sin sinf (o al revés)', que: 'Los subíndices (subs) y los inferiores científicos (sinf) van juntos: si la fuente tiene uno, tiene que tener el otro.', pasos: (v) => `${P(v).features}: con los glifos inferiores en la fuente (\`.subs\` o \`.sinf\`, o \`zeroinferior\`…), hacé clic en **Update** y Glyphs escribe los dos features. Si aparece uno solo, agregá el otro a mano con las mismas sustituciones.`, nota: NOTA_MT };
G['monotype/GSUB/stylistic_set_names'] = { titulo: 'Nombres de sets estilísticos fuera de la lista de Monotype', que: 'Monotype tiene una lista de nombres para los sets estilísticos, para que se lean igual en todas sus fuentes.', pasos: (v) => `${P(v).features} > el feature \`ss01\`…\`ss20\`: en el bloque \`featureNames\` al principio de su código (mirá \`stylisticset_description\`), usá uno de los nombres que sugiere el mensaje. Si el nombre menciona alternativas de una letra, ese glifo tiene que estar en la fuente.`, nota: NOTA_MT };
G['monotype/OS2/fsselection_subfamily'] = { titulo: 'fsSelection no coincide con el nombre del estilo (nameID 2)', que: 'Los bits Bold e Italic de OS/2.fsSelection tienen que decir lo mismo que el nameID 2: "Bold" ↔ bit de negrita, "Italic" ↔ bit de itálica.', pasos: nombresExport, nota: NOTA_MT };
G['monotype/OS2/fstype'] = { titulo: 'Embedding (fsType) para Monotype', que: 'Fuentes retail: Preview & Print embedding (4). Fuentes custom, en la mayoría de los casos: Editable embedding (8).', pasos: (v) => fsTypeGlyphs(v, '**Preview & Print embedding** (retail) o **Editable embedding** (custom)'), nota: NOTA_MT };
G['monotype/OS2/weightclass'] = { titulo: 'usWeightClass no coincide con el nombre del peso (Monotype)', que: 'Hairline 50, Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900, ExtraBlack 950.', pasos: pesoGlyphs, nota: NOTA_MT };
G['monotype/OS2/widthclass'] = { titulo: 'usWidthClass no coincide con el nombre del ancho', que: 'ExtraCompressed 1, Compressed 2, Condensed 3, SemiCondensed 4, normal 5, SemiExtended 6, Extended 7, Wide 8, ExtraWide 9.', pasos: (v) => `${P(v).exports} > seleccioná el export > **Width Class** (en ${P(v).props}): elegí el ancho que corresponde al nombre.`, nota: NOTA_MT };
G['monotype/STAT/axis_value_names'] = { titulo: 'Nombres repetidos en STAT', que: 'El mismo nombre aparece en más de un valor de la tabla STAT, así que los menús de las fuentes muestran entradas ambiguas.', pasos: (v) => `El caso típico es "Regular" usado como valor normal de dos ejes (peso y ancho). Solo uno de los dos tiene que quedar visible:

${statGlyphs(v)}`, nota: NOTA_MT };
G['monotype/STAT/elided_fallback_name'] = { titulo: 'STAT: nombre de respaldo', que: 'El nombre que STAT usa cuando se omiten todos los demás (elidedFallbackNameID) tiene que existir y ser igual al nombre del estilo (nameID 2).', pasos: compilador, nota: NOTA_MT };
G['monotype/STAT/fvar_axis_names'] = { titulo: 'Los nombres de los ejes difieren entre fvar y STAT', que: 'Cada eje tiene que llamarse igual en fvar y en STAT.', pasos: (v) => `Los dos nombres salen de ${P(v).font} > **Axes** > el nombre del eje, así que normalmente coinciden. ${reexportar(v)}`, nota: NOTA_MT };
G['monotype/cmap/bmp_has_cmap_format4_subtable'] = { titulo: 'Sin cmap de formato 4', que: 'Una fuente con caracteres solo hasta U+FFFF tiene que tener una subtabla cmap de formato 4.', pasos: compilador };
G['monotype/cmap/recordings_and_subtables'] = { titulo: 'Registros y formatos del cmap', que: 'El cmap tiene que tener un registro Unicode (plataforma 0 o 3) y cada uno en su formato: 4 para el plano básico, 12 para el repertorio completo.', pasos: compilador };
G['monotype/cmap/required_codepoints'] = {
  titulo: 'Faltan caracteres de control',
  que: 'Monotype pide NULL (U+0000), CR (U+000D), el guion blando (U+00AD) y el espacio de ancho cero sin separación (U+FEFF) en el cmap.',
  pasos: (v) => `1. ${P(v).addGlyphs}: \`NULL\`, \`CR\`, \`softhyphen\` y \`uniFEFF\`.
2. Dejalos vacíos. \`NULL\` y \`uniFEFF\` con ancho 0; \`CR\` con el ancho del espacio; \`softhyphen\` como componente de \`hyphen\`.
3. Revisá en ${P(v).glyphInfo} que cada uno tenga su valor Unicode.`,
  nota: 'El chequeo universal `soft_hyphen` avisa cuando U+00AD está. Monotype lo pide: es la excepción.',
};
G['monotype/filename'] = { titulo: 'Nombre de archivo fuera de las reglas de Monotype', que: 'Nombres de archivo cortos y simples, con la extensión que corresponde a los contornos de adentro (.otf para CFF, .ttf para TrueType).', pasos: (v) => `${P(v).exports} > el export > ${P(v).params} > **fileName** (sin la extensión): solo letras, dígitos y guiones, p. ej. \`Family-BoldItalic\`. En el Variable Font Setting, el mismo parámetro.`, nota: NOTA_MT };
G['monotype/gasp'] = { titulo: 'Tabla gasp para Monotype', que: 'Monotype pide una tabla gasp versión 1, con escala de grises y suavizado simétrico en los tamaños chicos.', pasos: (v) => `Solo para TrueType con hinting. ${P(v).font} > ${P(v).params} > **GASP Table**: poné los dos umbrales de tamaño como pide el mensaje. Glyphs escribe la tabla gasp solo cuando el TTF se exporta con hinting.`, nota: NOTA_MT };
G['monotype/legacy_kern_table'] = { titulo: 'TrueType sin tabla kern', que: 'Algunos programas (PowerPoint, sobre todo) ignoran el kerning de GPOS: Monotype pide a los TTF estáticos también la tabla kern vieja.', pasos: (v) => `${P(v).exports} > cada export TrueType > ${P(v).params}: agregá **Export kern Table**. La tabla vieja tiene lugar para pocos pares: Glyphs escribe los que entran.`, nota: NOTA_MT };
G['monotype/name/mac_windows_match'] = { titulo: 'Los nombres de Mac y de Windows difieren', que: 'Si la fuente tiene registros de nombre de Mac (plataforma 1), cada uno tiene que decir lo mismo que su registro de Windows.', pasos: (v) => `Glyphs no escribe los nombres de Mac si no se lo pedís. Sacalos (el parámetro **Export Mac Name Table Entries** apagado, en ${P(v).font} > ${P(v).params}) o buscá un **Name Table Entry** puesto a mano para la plataforma 1 con otro texto.` };
G['monotype/name/style_in_family_name'] = { titulo: 'Palabras de estilo dentro del nombre de la familia', que: 'El nameID 1 no debe contener "Regular". "Bold" e "Italic" pueden estar solo si no están también en el nameID 2. "Book", "Ultra", "Normal" y "Roman" son anticuados y dan un WARN.', pasos: nombresExport, nota: 'Rompe el style linking de Office. La causa habitual es un Style Map Family Name escrito a mano.' };
G['monotype/table_alignment'] = { titulo: 'Tablas no alineadas a 4 bytes', que: 'Todas las tablas del archivo tienen que empezar en un múltiplo de 4 bytes.', pasos: compilador };
G['monotype/unnecessary_tables'] = { titulo: 'Tablas que no hacen falta', que: 'Tablas privadas de otras herramientas y bitmaps incrustados; en fuentes CFF también gasp, cvt y kern.', pasos: (v) => `Mirá cuáles lista el mensaje. Si vienen de otra herramienta (FontForge, VTT), reexportá desde Glyphs. \`kern\` en un OTF viene del parámetro **Export kern Table**: sacalo de los exports OTF.`, nota: NOTA_MT };
G['monotype/vertical_metrics_sane'] = { titulo: 'Métricas verticales que no cierran', que: 'Signos y ceros en typo, hhea y win; typoAscender − typoDescender de al menos un em; hhea igual a typo (con Use Typo Metrics activado) o a win; win cubriendo el punto más alto y el más bajo.', pasos: metricasVerticales, nota: 'El mensaje dice cuál de las condiciones falla.' };
G['monotype/wrong_table_tags'] = { titulo: 'Etiquetas de tabla mal escritas o desconocidas', que: 'Una tabla cuya etiqueta está mal escrita (`Cmap`, `cvt_`) no la lee nadie.', pasos: (v) => `Glyphs no las produce: vienen de otra herramienta o de un archivo dañado. ${reexportar(v)}` };

// ======================= Google Fonts: la fuente
G['googlefonts/STAT/axisregistry'] = {
  titulo: 'Los nombres de STAT difieren del registro de ejes de Google Fonts',
  que: 'Cada nombre y valor de STAT tiene que ser uno del registro: en wght, Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900.',
  pasos: (v) => `1. Nombrá las instancias con las palabras del registro y ponelas en los valores del registro (**Axis Location**, o las coordenadas si la fuente no tiene): SemiBold en 600, no "Semibold" ni "Demi" en 620.
2. ${statGlyphs(v)}
3. Para los demás ejes (wdth, opsz, slnt…) los nombres y valores están en el registro enlazado en el texto de abajo.`,
  nota: 'Google rehace la tabla STAT de las familias que publica con su propia herramienta (gftools), así que en la práctica lo que cuenta son los nombres de las instancias.',
};
G['googlefonts/STAT/compulsory_axis_values'] = { titulo: 'Faltan valores en STAT', que: 'STAT tiene que listar los valores del registro que caen dentro de cada eje: un eje wght de 100 a 900 necesita los nueve pesos.', pasos: (v) => `Glyphs escribe un valor de STAT por cada export. Agregá los exports que faltan en ${P(v).exports} (todos los pesos entre los dos extremos) y dejalos activos en la fuente variable.`, nota: NOTA_GF };
G['googlefonts/STAT/opsz_not_elided'] = { titulo: 'Tamaño óptico marcado como elidible', que: 'Los nombres del eje opsz tienen que mostrarse siempre: ninguno puede ser elidible.', pasos: (v) => `${P(v).exports}: sacá **Elidable STAT Axis Value Name** = \`opsz\` del export que lo tenga.`, nota: NOTA_GF };
G['googlefonts/axisregistry/fvar_axis_defaults'] = { titulo: 'El valor por defecto de un eje no tiene nombre en el registro', que: 'El lugar donde arranca la fuente variable tiene que ser un valor con nombre de cada eje (wght 400 Regular, wdth 100 Normal…).', pasos: (v) => `${P(v).font} > ${P(v).params} > **Variable Font Origin**: elegí un master que esté en valores con nombre (el Regular). Si ese master tiene coordenadas raras, dale un **Axis Location** con el valor del registro.`, nota: NOTA_GF };
G['googlefonts/axisregistry/fvar_axis_ranges'] = { titulo: 'Rango de un eje fuera del registro', que: 'Cada eje tiene que quedar dentro de los límites que le da el registro de Google Fonts (wght 1–1000, wdth 25–200…).', pasos: (v) => `Revisá el **Axis Location** de los masters en los dos extremos del eje (${P(v).masters} > ${P(v).params}): esos son los límites que quedan escritos en la fuente.`, nota: NOTA_GF };
G['googlefonts/canonical_filename'] = { titulo: 'Nombre de archivo', que: 'Fuentes estáticas: `Family-Style.ttf` (`Nunito-BoldItalic.ttf`). Fuentes variables: los ejes entre corchetes, en orden alfabético (`Roboto[wdth,wght].ttf`, `Family-Italic[wght].ttf`).', pasos: (v) => `${P(v).exports} > cada export > ${P(v).params} > **fileName**, sin la extensión: \`Family-BoldItalic\`. En el Variable Font Setting: \`Family[wght]\` o \`Family-Italic[wght]\`. Sin espacios.`, nota: NOTA_GF };
G['googlefonts/cjk_vertical_metrics'] = { titulo: 'Métricas verticales CJK', que: 'Las familias CJK tienen su propio esquema en Google Fonts: typoAscender 0,88 em, typoDescender −0,12 em, typoLineGap 0, hhea igual a win y Use Typo Metrics apagado.', pasos: (v) => `Solo para fuentes CJK. Poné los parámetros en ${P(v).masters} > ${P(v).params}, iguales en todos los masters, siguiendo la especificación enlazada en el texto de abajo.`, nota: NOTA_GF };
G['googlefonts/cjk_vertical_metrics_regressions'] = { titulo: 'Cambiaron las métricas verticales CJK', que: 'Compara las métricas verticales con las de la misma familia que ya está en Google Fonts.', pasos: (v) => `Solo para familias CJK que ya están publicadas. Dejá los valores publicados en ${P(v).masters} > ${P(v).params}.`, nota: NOTA_GF };
G['googlefonts/color_fonts'] = { titulo: 'Tablas de fuentes de color', que: 'Una fuente estática COLRv1 necesita también una tabla SVG (Safari y las apps de Adobe no leen COLRv1). Una fuente COLRv0 no debe llevarla.', pasos: (v) => `${P(v).exports} > el export > ${P(v).params}: **Export COLR Table** y **Export SVG Table** deciden qué tablas salen; **Color Layers to COLR** y **Color Layers to SVG** deciden con qué se arman. Google arma el par con la herramienta que nombra el texto de abajo.`, nota: NOTA_GF };
G['googlefonts/family/italics_have_roman_counterparts'] = { titulo: 'Itálica sin su romana', que: 'Todo estilo itálico necesita la romana del mismo peso en la familia (una Bold Italic sin Bold falla).', pasos: (v) => `${P(v).exports}: agregá el export romano que falta, o sacá la itálica que no tiene pareja.`, nota: NOTA_GF };
G['googlefonts/family/tnum_horizontal_metrics'] = { titulo: 'Cifras tabulares con anchos distintos en la familia', que: 'Los glifos tabulares tienen que tener el mismo ancho en Regular, Italic, Bold y Bold Italic.', pasos: (v) => `1. Elegí un ancho (el mensaje da el más común).
2. Seleccioná los glifos tabulares (\`.tf\`, \`.tosf\`) y escribí ese ancho en ${P(v).paletaInfo}.
3. Usá el mismo número en todos los masters y en el archivo itálico.` };
G['googlefonts/family_name_compliance'] = { titulo: 'Nombre de la familia contra la guía de Google Fonts', que: 'Sin CamelCase ("FamilyName"), sin abreviaturas, sin iniciales de la fundidora, y solo letras, dígitos y espacios.', pasos: (v) => `${P(v).font} > ${P(v).familyName}: escribí el nombre con espacios entre las palabras y sin abreviaturas. El texto de abajo dice cómo pedir una excepción.`, nota: NOTA_GF };
G['googlefonts/font_copyright'] = { titulo: 'Formato del aviso de copyright', que: 'El copyright tiene que seguir el patrón de Google Fonts: `Copyright 2026 The Family Project Authors (https://github.com/user/repository)`.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Copyrights**: escribilo exactamente con ese patrón (año, "The … Project Authors" y la dirección del repositorio entre paréntesis), en una sola línea.`, nota: NOTA_GF };
G['googlefonts/font_names'] = {
  titulo: 'Nombres contra las reglas de Google Fonts',
  que: 'Revisa nameID 1, 2, 4, 6, 16 y 17 contra el esquema de nombres de Google Fonts. El mensaje muestra una tabla con el valor actual y el esperado de cada uno.',
  pasos: (v) => `1. Compará las dos columnas de la tabla del mensaje: el arreglo está en las filas donde difieren.
2. Usá solo los nombres de estilo que Google Fonts admite: Thin, ExtraLight, Light, Regular, Medium, SemiBold, Bold, ExtraBold, Black, y lo mismo con Italic. Escritos así: \`SemiBold\`, no "Semi Bold" ni "Demi".
3. ${nombresExport(v)}
4. En una fuente variable los nombres son los del export que está en el origen (**Variable Font Origin**), y el nombre de la familia no debe llevar "VF" ni "Variable".`,
  nota: 'La mayoría de las fallas vienen de un nombre escrito a mano en una propiedad: sacarlo y dejar que Glyphs arme los nombres a partir de Family Name + Style Name + Style Linking suele alcanzar. ' + NOTA_GF,
};
G['googlefonts/fstype'] = { titulo: 'El embedding (fsType) no es Installable', que: 'Google Fonts pide OS/2.fsType = 0, Installable embedding: sin restricciones.', pasos: (v) => fsTypeGlyphs(v, '**Installable embedding** (ninguna casilla marcada)'), nota: NOTA_GF };
G['googlefonts/fvar_instances'] = {
  titulo: 'Instancias de la fuente variable',
  que: 'Google Fonts quiere en la fuente variable solo las instancias de peso: de Thin a Black (más Italic en el archivo itálico), en 100–900, con todos los demás ejes en su valor por defecto.',
  pasos: (v) => `1. ${P(v).exports}: dejá activos en la fuente variable solo los exports con nombre de peso. Los exports de otros ejes (Condensed, Display…) no tienen que entrar en la fuente variable.
2. Nombralos como lo hace Google Fonts (\`ExtraLight\`, \`SemiBold\`, \`ExtraBold Italic\`) y poné cada uno en su valor: 100, 200 … 900 en el eje de peso (**Axis Location** si las coordenadas son otras).
3. Reexportá. El mensaje muestra una tabla con lo que encontró y lo que espera.`,
  nota: NOTA_GF,
};
G['googlefonts/gasp'] = { titulo: 'Tabla gasp', que: 'Las fuentes TrueType tienen que tener una tabla gasp con un solo rango para todos los tamaños (hasta 65535) y todas las banderas activadas.', pasos: (v) => `Glyphs escribe la tabla gasp cuando el TTF sale con hinting: exportá con **Autohint** (ttfautohint) y sale con ese único rango. Los rangos también se pueden poner en ${P(v).font} > ${P(v).params} > **GASP Table**. Para fuentes sin hinting, Google agrega la tabla después de exportar, con su propia herramienta (gftools).`, nota: 'No corresponde a OTF. ' + NOTA_GF };
G['googlefonts/glyph_coverage'] = { titulo: 'Falta el set mínimo de caracteres de Google Fonts', que: 'Google Fonts pide al menos los caracteres de su set "GF Latin Core". El mensaje lista los que faltan.', pasos: (v) => `1. Copiá los nombres de la lista.
2. ${P(v).addGlyphs}: pegalos y hacé clic en **Generate**.
3. Dibujalos; los compuestos los arma Glyphs.
4. Reexportá.`, nota: NOTA_GF };
G['googlefonts/glyphsets/shape_languages'] = {
  titulo: 'Idiomas que no se componen bien',
  que: 'Para los idiomas que la fuente parece cubrir, arma palabras de prueba y verifica que los acentos se peguen, que no falte nada y que estén las formas locales.',
  pasos: (v) => `El mensaje nombra el idioma y lo que falló:
- **Una marca que no se pega**: el glifo base o la marca no tiene ancla. Seleccionalos y usá ${P(v).anchors}; después ${P(v).features} > **Update** para que se rehaga el feature de marcas.
- **Un carácter que falta**: ${P(v).addGlyphs}.
- **Una forma local** (Ș Ț del rumano, IJ del neerlandés, punt volat del catalán…): agregá el glifo (\`.loclXXX\` donde corresponda) y actualizá los features, así Glyphs escribe \`locl\`.`,
  nota: 'Informa muchos idiomas a la vez; los que están fuera del alcance de la fuente se pueden dejar. ' + NOTA_GF,
};
G['googlefonts/has_ttfautohint_params'] = { titulo: 'Ajustes de ttfautohint no guardados en la fuente', que: 'Un TTF con hinting de ttfautohint tiene que guardar en su cadena de versión los ajustes con los que se le hizo el hinting, para poder repetirlo.', pasos: (v) => `${P(v).exports} > el export > ${P(v).params} > **TTFAutohint options**: sacá \`--no-info\` (en la hoja de opciones, la casilla que deja afuera la info de ttfautohint). Reexportá.`, nota: NOTA_GF };
G['googlefonts/meta/script_lang_tags'] = { titulo: 'Sin etiquetas de escritura e idioma (tabla meta)', que: 'La tabla meta dice para qué escrituras e idiomas se diseñó la fuente (dlng) y cuáles soporta (slng).', pasos: (v) => `${P(v).font} > ${P(v).params} > **meta Table**: agregá una entrada \`dlng\` y una \`slng\` con las etiquetas, separadas por comas (\`Latn\` para una fuente latina; \`Latn, Cyrl\` si también tiene cirílico).`, nota: 'Es un WARN. ' + NOTA_GF };
G['googlefonts/name/description_max_length'] = { titulo: 'Descripción de más de 200 caracteres', que: 'La descripción (nameID 10) no debe pasar de 200 caracteres.', pasos: (v) => `${P(v).font} > ${P(v).props} > **Descriptions**: acortala. Si el texto en realidad es un copyright o una licencia, pasalo a su propia propiedad.`, nota: NOTA_GF };
G['googlefonts/name/familyname_first_char'] = { titulo: 'El nombre de la familia empieza con un dígito', que: 'Los programas de Windows muchas veces no listan las familias cuyo nombre empieza con un número.', pasos: (v) => `${P(v).font} > ${P(v).familyName}: empezalo con una letra ("Seven Sans", no "7 Sans").` };
G['googlefonts/name/illegal_particles'] = { titulo: '"VF" o un número de versión en el nombre de la familia', que: 'El nombre de la familia no debe llevar "VF" ni una versión ("v2", "V1.0").', pasos: (v) => `${P(v).font} > ${P(v).familyName}, y el nombre de la familia del Variable Font Setting en ${P(v).exports}: sacá la partícula. La fuente variable usa el mismo nombre de familia que las estáticas.`, nota: 'Las fundidoras que venden fuentes estáticas y variables juntas sí agregan "VF" o "Variable", para poder instalar las dos a la vez. ' + NOTA_GF };
G['googlefonts/name/license'] = { titulo: 'Texto de la licencia (nameID 13)', que: 'La descripción de la licencia tiene que ser la frase estándar de la licencia que acompaña a la familia (OFL, Apache o UFL).', pasos: (v) => `${P(v).font} > ${P(v).props} > **Licenses**. Para la OFL: \`This Font Software is licensed under the SIL Open Font License, Version 1.1. This license is available with a FAQ at: https://openfontlicense.org\``, nota: NOTA_GF };
G['googlefonts/name/license_url'] = { titulo: 'URL de la licencia (nameID 14)', que: 'La URL de la licencia tiene que ser la que va con el texto de licencia del nameID 13.', pasos: (v) => `${P(v).font} > ${P(v).props} > **License URL**. Para la OFL: \`https://openfontlicense.org\``, nota: NOTA_GF };
G['googlefonts/name/line_breaks'] = { titulo: 'Saltos de línea en la tabla name', que: 'Ninguna entrada de la tabla name puede tener saltos de línea.', pasos: (v) => `${P(v).font} > ${P(v).props}: mirá la propiedad que nombra el mensaje (por lo general **Copyrights**, **Licenses** o **Descriptions**) y dejá el texto en una sola línea.`, nota: NOTA_GF };
G['googlefonts/name/mandatory_entries'] = { titulo: 'Faltan entradas obligatorias del name', que: 'Pide nombre de familia, nombre de estilo, nombre completo, diseñador y nombre PostScript; y los nombres tipográficos de familia y de estilo (nameID 16/17) en los estilos que no son Regular, Italic, Bold ni Bold Italic.', pasos: (v) => `${nombresExport(v)}

El diseñador está en ${P(v).font} > ${P(v).props} > **Designers**.` };
G['googlefonts/name/rfn'] = { titulo: '"Reserved Font Name" en la tabla name', que: 'Google Fonts no acepta la cláusula Reserved Font Name de la OFL.', pasos: (v) => `${P(v).font} > ${P(v).props}: sacá la frase "with Reserved Font Name …" de **Copyrights** (y de **Licenses**, si está ahí).`, nota: NOTA_GF };
G['googlefonts/name/version_format'] = { titulo: 'Formato de la versión', que: 'La cadena de versión tiene que ser "Version X.Y", con un número de 1.000 o más.', pasos: (v) => `Poné la versión ${P(v).version}: 1.000 o más. Si hay un parámetro **versionString**, tiene que empezar con \`Version %d.%03d\`.`, nota: NOTA_GF };
G['googlefonts/no_oblique_bit'] = { titulo: 'Bit Oblique activado', que: 'Google Fonts no quiere el bit OBLIQUE de OS/2.fsSelection: los estilos inclinados se tratan como itálicas.', pasos: (v) => `Nombrá el estilo **Italic** (no "Oblique") y marcalo como Italic en ${P(v).styleLinking}. Si el bit viene de una herramienta usada después de exportar, reexportá desde Glyphs.`, nota: NOTA_GF };
G['googlefonts/old_ttfautohint'] = { titulo: 'Hinting hecho con un ttfautohint viejo', que: 'Compara la versión de ttfautohint escrita en la fuente con la última.', pasos: (v) => `Glyphs trae su propio ttfautohint: actualizá ${P(v).nombre}. Para usar uno más nuevo que el de la app, **TTFAutohint binary path** en ${P(v).exports} > ${P(v).params}.`, nota: 'Es informativo.' };
G['googlefonts/parametric_axes_hidden'] = { titulo: 'Los ejes paramétricos están visibles', que: 'Los ejes paramétricos (XOPQ, YOPQ, XTRA, YTAS, YTDE, YTFI, YTLC, YTUC, XTFI) no son para el usuario final: tienen que estar ocultos.', pasos: (v) => `${P(v).font} > **Axes**: marcá **Hidden** en cada uno de esos ejes. Reexportá.` };
G['googlefonts/render_own_name'] = { titulo: 'La fuente no puede escribir su propio nombre', que: 'La Regular tiene que tener los glifos para componer el nombre de su propia familia.', pasos: (v) => `Agregá los caracteres que faltan (${P(v).addGlyphs}), o cambiá el nombre de la familia. Pasa en fuentes con solo mayúsculas, o con un nombre que tiene un dígito o un acento que la fuente no tiene.` };
G['googlefonts/separator_glyphs'] = { titulo: 'Faltan los separadores de línea y de párrafo', que: 'U+2028 (separador de línea) y U+2029 (separador de párrafo) tienen que estar en la fuente, o algunos programas muestran un cuadrado vacío.', pasos: (v) => `${P(v).addGlyphs}: \`uni2028\` y \`uni2029\`. Dejalos vacíos.`, nota: NOTA_GF };
G['googlefonts/tofu'] = { titulo: 'Faltan caracteres en los textos de muestra', que: 'Para cada idioma que Google Fonts considera soportado, la fuente tiene que componer el texto de muestra de ese idioma sin cuadrados vacíos.', pasos: (v) => `El mensaje lista los caracteres. Agregalos con ${P(v).addGlyphs}; si el idioma está fuera del alcance de la fuente, el arreglo está en la lista de idiomas de METADATA.pb.`, nota: NOTA_GF };
G['googlefonts/unitsperem'] = { titulo: 'Unidades por em para Google Fonts', que: 'Google Fonts prefiere 1000 (también 2000 o 2048). Por encima de 4000 los archivos crecen sin motivo.', pasos: (v) => `${P(v).font} > **Units per Em**. Si lo cambiás con la opción de escalar, se escala todo el dibujo.`, nota: NOTA_GF };
G['googlefonts/use_typo_metrics'] = { titulo: 'Use Typo Metrics está apagado', que: 'Todas las fuentes tienen que tener activado el bit 7 de OS/2.fsSelection, para que cada programa tome el interlineado de los valores typo.', pasos: (v) => `${P(v).font} > ${P(v).params}: agregá **Use Typo Metrics** y dejalo activado. Revisá que ningún export lo apague.

${metricasVerticales(v)}`, nota: 'No corresponde a fuentes CJK.' };
G['googlefonts/varfont/has_HVAR'] = { titulo: 'Fuente variable sin HVAR', que: 'Sin la tabla HVAR, los programas tienen que calcular los anchos de cada glifo en cada tamaño, y eso es lento.', pasos: compilador };
G['googlefonts/varfont/slnt_needs_italic'] = { titulo: 'Eje de inclinación sin archivo itálico', que: 'Google Docs, Sheets y Slides no usan el eje slnt para obtener la itálica: la familia necesita además un archivo Italic aparte.', pasos: (v) => `Exportá la itálica como su propia fuente variable: un segundo Variable Font Setting en ${P(v).exports} (o un segundo archivo .glyphs) fijo en el extremo inclinado del eje, con el nombre Italic.`, nota: NOTA_GF };
G['googlefonts/vendor_id'] = { titulo: 'Vendor ID', que: 'OS/2.achVendID tiene que ser el ID de cuatro caracteres de la fundidora, registrado en Microsoft; no vacío y no el valor por defecto de una herramienta (UKWN, PfEd…).', pasos: (v) => `${P(v).font} > ${P(v).params} > **vendorID**: tus cuatro caracteres. El texto de abajo enlaza la lista y el formulario para registrar uno.`, nota: 'Es un WARN.' };
G['googlefonts/version_bump'] = { titulo: 'La versión no subió', que: 'La versión tiene que ser mayor que la de la misma familia en Google Fonts.', pasos: (v) => `Subí la versión ${P(v).version}.`, nota: 'Solo corresponde a familias que ya están en Google Fonts.' };
G['googlefonts/vertical_metrics'] = { titulo: 'Métricas verticales contra el esquema de Google Fonts', que: 'Line gaps en 0, typo igual a hhea, y hhea ascender + descender entre el 120 % y el 200 % del em.', pasos: metricasGF, nota: NOTA_GF };
G['googlefonts/vertical_metrics_regressions'] = { titulo: 'Las métricas verticales cambiaron desde la versión publicada', que: 'Compara las métricas verticales con la Regular de la misma familia en Google Fonts: el interlineado no debe cambiar para quienes ya la usan.', pasos: (v) => `Dejá los valores publicados de \`typoAscender\`, \`typoDescender\`, \`hheaAscender\`, \`hheaDescender\`, \`winAscent\` y \`winDescent\` en ${P(v).masters} > ${P(v).params}. El mensaje da los números.`, nota: 'Solo corresponde a familias que ya están en Google Fonts.' };
G['googlefonts/weightclass'] = { titulo: 'usWeightClass no coincide con el nombre del peso (Google Fonts)', que: 'Thin 100, ExtraLight 200, Light 300, Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800, Black 900. En OTF estáticos, Thin tiene que ser 250 y ExtraLight 275; en TTF estáticos se aceptan los dos.', pasos: pesoGlyphs, nota: 'Por debajo de 250, las fuentes OTF estáticas pueden verse borrosas en programas viejos de Windows. El texto original menciona un parámetro `weightClass`: es de Glyphs 2 y ya no existe en Glyphs 3 ni 4.' };

// ======================= Google Fonts: archivos del repositorio (no la fuente)
G['googlefonts/article/images'] = { titulo: 'Imágenes del artículo', que: 'Tamaño y resolución de las imágenes del artículo, y que el artículo tenga texto y al menos una imagen.', pasos: (v) => repoGF('ARTICLE.en_us.html', 'Hacé las imágenes más livianas o más chicas, como pide el mensaje.'), nota: NOTA_GF };
G['googlefonts/description/eof_linebreak'] = { titulo: 'Descripción: sin salto de línea al final', que: 'DESCRIPTION.en_us.html tiene que terminar con un salto de línea.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Abrilo en un editor de texto y agregá una línea vacía al final.'), nota: NOTA_GF };
G['googlefonts/description/git_url'] = { titulo: 'Descripción: sin enlace al repositorio', que: 'La descripción tiene que enlazar al repositorio donde están las fuentes de la tipografía.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Agregá un enlace al repositorio (GitHub o similar).'), nota: NOTA_GF };
G['googlefonts/description/has_article'] = { titulo: 'Descripción y artículo', que: 'Una familia tiene una descripción o un artículo, no los dos (salvo las fuentes Noto).', pasos: (v) => `Este chequeo no mira la fuente: mira la carpeta de la familia del repositorio google/fonts. No hay nada que cambiar en Glyphs.

Dejá solo uno de los dos archivos: \`DESCRIPTION.en_us.html\` o \`ARTICLE.en_us.html\`.`, nota: NOTA_GF };
G['googlefonts/description/has_unsupported_elements'] = { titulo: 'Descripción: HTML no soportado', que: 'El sitio de Google Fonts no muestra algunos elementos HTML.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Sacá los elementos que lista el mensaje.'), nota: NOTA_GF };
G['googlefonts/description/min_length'] = { titulo: 'Descripción demasiado corta', que: 'La descripción tiene que tener más de 200 bytes.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Escribí unas frases sobre la familia.'), nota: NOTA_GF };
G['googlefonts/description/no_free_word'] = { titulo: 'Descripción: la palabra "free"', que: 'Toda fuente de Google es gratuita, así que la descripción no debe decirlo.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Sacá la palabra.'), nota: NOTA_GF };
G['googlefonts/description/urls'] = { titulo: 'Descripción: enlaces con http(s)', que: 'El texto visible de un enlace no debe empezar con http:// ni https://.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Dejá el prefijo en la dirección del enlace y sacalo de su texto visible.'), nota: NOTA_GF };
G['googlefonts/description/valid_html'] = { titulo: 'Descripción: HTML roto', que: 'La descripción tiene que ser un fragmento de HTML bien formado.', pasos: (v) => repoGF('DESCRIPTION.en_us.html', 'Corregí las etiquetas que señala el mensaje.'), nota: NOTA_GF };
G['googlefonts/family/file_size'] = { titulo: 'La familia es demasiado grande', que: 'Google Fonts rechaza las familias cuyos archivos suman más de 25 MB.', pasos: (v) => `Aliviá los archivos (mirá \`file_size\`), o entregá la fuente variable sin las estáticas.`, nota: NOTA_GF };
G['googlefonts/family/has_license'] = { titulo: 'Sin archivo de licencia', que: 'La carpeta de la familia tiene que tener un OFL.txt o un LICENSE.txt.', pasos: (v) => repoGF('OFL.txt', 'Agregá el archivo de licencia a la carpeta.'), nota: NOTA_GF };
G['googlefonts/license/OFL_body_text'] = { titulo: 'Texto de la OFL modificado', que: 'El cuerpo de OFL.txt tiene que ser el texto original de la licencia, completo.', pasos: (v) => repoGF('OFL.txt', 'Copiá el texto de nuevo desde openfontlicense.org y dejá solo tu línea de copyright arriba.'), nota: NOTA_GF };
G['googlefonts/license/OFL_copyright'] = { titulo: 'OFL: primera línea', que: 'La primera línea de OFL.txt tiene que ser el copyright, con el patrón de Google Fonts: `Copyright 2026 The Family Project Authors (https://github.com/user/repository)`.', pasos: (v) => repoGF('OFL.txt', 'Escribí la primera línea con ese patrón. Tiene que ser el mismo texto que el copyright de la fuente (mirá `googlefonts/font_copyright`).'), nota: NOTA_GF };
G['googlefonts/metadata/axes'] = { titulo: 'METADATA: ejes', que: 'Los ejes listados en METADATA.pb tienen que estar registrados y dentro de los límites del registro de ejes.', pasos: (v) => repoGF('METADATA.pb', 'Corregí las entradas de `axes` para que coincidan con la fuente. Si la que está fuera de rango es la fuente, mirá `googlefonts/axisregistry/fvar_axis_ranges`.'), nota: NOTA_GF };
G['googlefonts/metadata/can_render_samples'] = { titulo: 'METADATA: textos de muestra que no se pueden componer', que: 'La fuente tiene que tener los caracteres de los textos de muestra declarados en METADATA.pb.', pasos: (v) => `Agregá los caracteres que faltan con ${P(v).addGlyphs}, o sacá ese idioma de METADATA.pb.`, nota: NOTA_GF };
G['googlefonts/metadata/category'] = { titulo: 'METADATA: categoría', que: 'La categoría tiene que ser MONOSPACE, SANS_SERIF, SERIF, DISPLAY o HANDWRITING.', pasos: (v) => repoGF('METADATA.pb', 'Corregí el campo `category`.'), nota: NOTA_GF };
G['googlefonts/metadata/consistent_repo_urls'] = { titulo: 'METADATA: dos direcciones de repositorio distintas', que: 'La dirección del copyright y la de `repository_url` tienen que ser la misma.', pasos: (v) => repoGF('METADATA.pb', 'Hacé que las dos direcciones coincidan (y el copyright de la fuente con ellas).'), nota: NOTA_GF };
G['googlefonts/metadata/consistent_with_fonts'] = { titulo: 'METADATA no coincide con las fuentes', que: 'Los nombres de archivo, de estilo, completos y PostScript de METADATA.pb tienen que ser los de los archivos de fuente.', pasos: (v) => repoGF('METADATA.pb', 'Generalo de nuevo a partir de las fuentes finales (Google lo hace con gftools), o corregí los campos que nombra el mensaje.'), nota: NOTA_GF };
G['googlefonts/metadata/copyright'] = { titulo: 'METADATA: el copyright difiere entre fuentes', que: 'El campo copyright tiene que ser el mismo para todas las fuentes de la familia.', pasos: (v) => repoGF('METADATA.pb', 'Usá el mismo copyright en todas las entradas de `fonts`; tiene que ser el de los archivos de fuente.'), nota: NOTA_GF };
G['googlefonts/metadata/escaped_strings'] = { titulo: 'METADATA: caracteres escapados', que: 'Los nombres con acentos tienen que escribirse tal cual ("Julián"), no con códigos ("Juli\\303\\241n").', pasos: (v) => repoGF('METADATA.pb', 'Escribí el texto con sus caracteres reales.'), nota: NOTA_GF };
G['googlefonts/metadata/family_directory_name'] = { titulo: 'Nombre de la carpeta', que: 'La carpeta de la familia es su nombre en minúsculas y sin espacios ("Family Sans" → `familysans`).', pasos: (v) => repoGF('METADATA.pb', 'Renombrá la carpeta.'), nota: NOTA_GF };
G['googlefonts/metadata/familyname'] = { titulo: 'METADATA: el nombre de la familia difiere entre fuentes', que: 'El nombre de la familia tiene que ser el mismo en todas las entradas de `fonts`.', pasos: (v) => repoGF('METADATA.pb', 'Usá el mismo nombre en todas las entradas.'), nota: NOTA_GF };
G['googlefonts/metadata/has_regular'] = { titulo: 'METADATA: sin Regular', que: 'Google Fonts espera que toda familia tenga un estilo Regular.', pasos: (v) => `Si la familia no tiene Regular, agregá el export en ${P(v).exports} (peso 400) y generá METADATA.pb de nuevo.`, nota: NOTA_GF };
G['googlefonts/metadata/license'] = { titulo: 'METADATA: licencia', que: 'El campo license tiene que ser OFL, APACHE2 o UFL, y coincidir con el archivo de licencia de la carpeta.', pasos: (v) => repoGF('METADATA.pb', 'Corregí el campo `license` (OFL.txt → "OFL").'), nota: NOTA_GF };
G['googlefonts/metadata/primary_script'] = { titulo: 'METADATA: escritura principal', que: 'Adivina la escritura principal de la fuente contando sus glifos y la compara con METADATA.pb.', pasos: (v) => repoGF('METADATA.pb', 'Poné `primary_script` si la fuente no es latina. Es una suposición: leelo con cuidado.'), nota: NOTA_GF };
G['googlefonts/metadata/regular_is_400'] = { titulo: 'METADATA: la Regular no es 400', que: 'La Regular tiene que tener peso 400.', pasos: (v) => `En la fuente: ${P(v).exports} > Regular > **Weight Class** = 400. Después generá METADATA.pb de nuevo.`, nota: NOTA_GF };
G['googlefonts/metadata/reserved_font_name'] = { titulo: 'METADATA: "Reserved Font Name"', que: 'El copyright de METADATA.pb no debe llevar la cláusula Reserved Font Name.', pasos: (v) => repoGF('METADATA.pb', 'Sacá la cláusula ahí y en la fuente (mirá `googlefonts/name/rfn`).'), nota: NOTA_GF };
G['googlefonts/metadata/subsets_correct'] = { titulo: 'METADATA: subsets', que: 'Los subsets tienen que ser los que la fuente realmente cubre, en orden alfabético, siempre con `menu` y `latin`.', pasos: (v) => repoGF('METADATA.pb', 'Corregí la lista de `subsets` como dice el mensaje.'), nota: NOTA_GF };
G['googlefonts/metadata/unreachable_subsetting'] = { titulo: 'Caracteres fuera de todos los subsets', que: 'Google Fonts sirve la fuente cortada en subsets. Un carácter que no está en ninguno de los declarados nunca le llega al usuario.', pasos: (v) => `En la mayoría de los casos es informativo. Si los caracteres importan, agregá su subset a METADATA.pb; si son sobrantes, sacales el valor Unicode o sacá el glifo en ${P(v).glyphInfo}.`, nota: NOTA_GF };
G['googlefonts/metadata/valid_nameid25'] = { titulo: 'Fuente variable itálica: nameID 25', que: 'En una fuente variable itálica, el Variations PostScript Name Prefix (nameID 25) tiene que terminar en "Italic", para que InDesign no la confunda con la romana.', pasos: (v) => `${P(v).exports} > el Variable Font Setting > ${P(v).props}: agregá **Variable PostScript Name Prefix** con el nombre de la familia y "Italic", sin espacios: \`FamilyItalic\`.`, nota: NOTA_GF };
G['googlefonts/metadata/valid_primary_script_language'] = { titulo: 'METADATA: escritura o idioma no válidos', que: '`primary_script` tiene que ser un código de escritura ("Latn", "Arab") y `primary_language` un idioma de la lista de Google Fonts ("en_Latn").', pasos: (v) => repoGF('METADATA.pb', 'Corregí los dos campos.'), nota: NOTA_GF };
G['googlefonts/metadata/validate'] = { titulo: 'METADATA no se puede leer', que: 'METADATA.pb está mal formado.', pasos: (v) => repoGF('METADATA.pb', 'Corregí la línea que señala el mensaje, o generá el archivo de nuevo.'), nota: NOTA_GF };
G['googlefonts/metadata/weightclass'] = { titulo: 'METADATA: pesos', que: 'El peso de cada entrada tiene que ser el usWeightClass de su fuente. Para una fuente variable: 400 si el eje lo incluye, o el valor más cercano.', pasos: (v) => repoGF('METADATA.pb', 'Corregí los campos `weight`. Si la equivocada es la fuente, mirá `googlefonts/weightclass`.'), nota: NOTA_GF };
G['googlefonts/repo/ascii_filenames'] = { titulo: 'Nombres de archivo con caracteres no ASCII', que: 'Todos los archivos de la carpeta tienen que tener un nombre con caracteres ASCII simples.', pasos: (v) => `Renombrá los archivos sin acentos ni símbolos. Para las fuentes: **fileName** en ${P(v).exports} > ${P(v).params}.`, nota: NOTA_GF };
G['googlefonts/repo/dirname_matches_nameid_1'] = { titulo: 'El nombre de la carpeta difiere del nombre de la familia', que: 'La carpeta tiene que llamarse como el nombre de la familia de la Regular (nameID 1), en minúsculas y sin espacios ni guiones.', pasos: (v) => `Este chequeo no mira la fuente: mira la carpeta de la familia del repositorio google/fonts. No hay nada que cambiar en Glyphs.

Renombrá la carpeta.`, nota: NOTA_GF };
G['googlefonts/repo/vf_has_static_fonts'] = { titulo: 'Carpeta de fuentes estáticas', que: 'Junto a una fuente variable, una carpeta `static/` solo se acepta si esas fuentes tienen hinting a mano.', pasos: (v) => `Este chequeo no mira la fuente: mira la carpeta de la familia del repositorio google/fonts. No hay nada que cambiar en Glyphs.

Sacá la carpeta \`static/\` si las fuentes estáticas no tienen hinting a mano.`, nota: NOTA_GF };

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
