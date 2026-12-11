// Traducción al castellano de los mensajes de FontSpector y de los chequeos portados.
//
// 1. Diccionario propio: moldes de los mensajes reales (sacados del código de FontSpector 1.6 y FontBakery 1.0.1).
//    Conserva números, nombres de glifos y listas tal cual.
// 2. Lo que el diccionario no cubre (líneas que siguen en inglés), lo traduce el traductor local de Chrome
//    (Translator API: corre en la máquina, no manda nada afuera). Si no está disponible, queda en inglés.

import { MOLDES } from './data/moldes_es.js';

// Convierte una frase en una RegExp tolerante a espacios/saltos de línea (los mensajes de Rust traen sangrías).
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const lit = (s) => new RegExp(esc(s).replace(/\s+/g, '\\s+'), 'g');

// Motivos de los overrides del perfil TN (profiles/typenetwork.toml)
const MOTIVOS = [
  ['For TN, this is desired but not mandatory.', 'Para TN es deseable, pero no obligatorio.'],
  ['This is allowed by the spec is not a error in the font but on the systems.', 'La especificación lo permite: no es un error de la fuente sino de los sistemas.'],
  ['This is a feature, not really needed to the font perform well.', 'Es una prestación extra; no hace falta para que la fuente funcione bien.'],
  ['Adobe and Type Network recommend, but do not require having a Bold instance.', 'Adobe y Type Network recomiendan, pero no exigen, tener una instancia Bold.'],
  ["Adobe and Type Network recommend (but do not require) that instance should have coordinate 700 on the 'wght' axis.", "Adobe y Type Network recomiendan (sin exigirlo) que esa instancia esté en 700 en el eje 'wght'."],
  ['Adobe and Type Network recommend, but do not require having a Regular instance.', 'Adobe y Type Network recomiendan, pero no exigen, tener una instancia Regular.'],
  ['When non mark characters are on the GDEF Mark class, will produce an overlap.', 'Si hay caracteres que no son marcas en la clase Mark de GDEF, se superponen al escribir.'],
  ["This is desirable but 'simple script' fonts can work without it.", 'Es deseable, pero las fuentes de escrituras simples pueden funcionar sin él.'],
  ['This is something rather new and really unknown for many partners. It will fail on a lot of fonts and in many cases it will cause much more headaches than benefits.', 'Es algo bastante nuevo y poco conocido para muchos socios. Va a fallar en muchas fuentes y muchas veces trae más dolores de cabeza que beneficios.'],
  ['It’s up to foundries to decide.', 'Lo decide cada fundición.'],
  ['It’s Microsoft Office specific and not possible to achieve on some families with abbreviated names.', 'Es algo propio de Microsoft Office y no se puede cumplir en algunas familias con nombres abreviados.'],
  ['Since it can have a big impact on font production, it’s a foundry decision what to do regarding this situation.', 'Como puede afectar mucho la producción, qué hacer es decisión de la fundición.'],
  ['These issues can be a major fail, for instance a bad avar on VFs will make the font to not interpolate.', 'Pueden ser fallas graves: por ejemplo, un avar mal hecho hace que el variable no interpole.'],
];

const SI_NO = { true: 'activado', false: 'desactivado' };
const CUAL = { highest: 'más alto', lowest: 'más bajo' };
const METRICA = { baseline: 'la línea de base', 'cap-height': 'la cap height', 'x-height': 'la x-height', ascender: 'el ascendente', descender: 'el descendente' };

// [patrón, reemplazo]. Orden: de lo más específico a lo más general.
const REGLAS = [
  // ---- overrides del perfil
  ...MOTIVOS.map(([en, es]) => [lit(`(Overriden: ${en})`), `(cambiado por el perfil TN: ${es})`]),
  [/\(Overriden: ([^)]*)\)/g, '(cambiado por el perfil: $1)'],

  // ---- listas recortadas
  [/\.\.\. and (\d+) others/g, '… y $1 más'],
  [lit('Use -F or --full-lists to disable shortening of long lists.'), 'Activá «Listas completas» (arriba a la derecha) para ver la lista entera.'],
  [/ and (\d+) more\./g, ' y $1 más.'],
  [/(\d+) more\./g, '$1 más.'],

  // ---- FontSpector: contornos
  [lit('The following glyphs have jaggy segments:'), 'Estos glifos tienen segmentos dentados (ángulos muy cerrados):'],
  [lit('The following glyphs have semi-vertical/semi-horizontal lines:'), 'Estos glifos tienen líneas casi verticales o casi horizontales:'],
  [lit('The following glyphs have short segments:'), 'Estos glifos tienen segmentos muy cortos:'],
  [lit('The following glyphs have colinear vectors:'), 'Estos glifos tienen segmentos rectos consecutivos en la misma dirección:'],
  [lit('The following glyphs have on-curve points which have potentially incorrect y coordinates:'), 'Estos glifos tienen puntos sobre la curva con la Y posiblemente mal:'],
  [/\(should be at (baseline|cap-height|x-height|ascender|descender) (-?[\d.]+)\?\)/g, (_, m, v) => `(¿debería estar en ${METRICA[m]}, ${v}?)`],
  [/Point should be on (baseline|cap-height|x-height|ascender|descender) line/g, (_, m) => `El punto debería estar sobre ${METRICA[m]}`],
  [/ contains a short segment /g, ' tiene un segmento corto '],
  [/\(length: ([\d.]+), total outline: ([\d.]+)\)/g, '(largo: $1, contorno total: $2)'],
  [/\(angle: (-?[\d.]+) degrees, expected: (-?[\d.]+) degrees\)/g, '(ángulo: $1°, esperado: $2°)'],
  [/ = (-?[\d.]+) degrees/g, ' = $1°'],
  [/from (\([^)]*\)) to (\([^)]*\)) is colinear with segment from (\([^)]*\)) to (\([^)]*\))/g, 'de $1 a $2 es colineal con el segmento de $3 a $4'],
  [lit('x-height and cap-height checks are skipped because OS/2 table version is only 1 and version >= 2 is required for those checks.'), 'Se saltean las comprobaciones de x-height y cap height: la tabla OS/2 es versión 1 y hace falta la 2 o más.'],
  [lit('This check inspects the glyph outlines and detects the total number of contours in each of them. The expected values are inferred from the typical amounts of contours observed in a large collection of reference font families. The divergences listed below may simply indicate a significantly different design on some of your glyphs. On the other hand, some of these may flag actual bugs in the font such as glyphs mapped to an incorrect codepoint. Please consider reviewing the design and codepoint assignment of these to make sure they are correct.'),
    'Este chequeo cuenta los contornos de cada glifo y los compara con lo habitual en una gran colección de familias de referencia. Las diferencias de abajo pueden ser simplemente un diseño distinto; pero algunas pueden ser errores reales, como glifos con el Unicode equivocado. Revisá el dibujo y el Unicode de cada uno.'],
  [lit('The following glyphs do not have the recommended number of contours:'), 'Estos glifos no tienen la cantidad de contornos recomendada:'],
  [/\(U\+([0-9A-F]+)\): found (\d+), expected one of: (\[[^\]]*\])/g, '(U+$1): tiene $2, se esperaba alguno de: $3'],
  [/\(unencoded\): found (\d+), expected one of: (\[[^\]]*\])/g, '(sin Unicode): tiene $1, se esperaba alguno de: $2'],
  [lit('The following glyphs have no contours even though they were expected to have some:'), 'Estos glifos no tienen contornos aunque se esperaba que tuvieran:'],

  // ---- interpolación
  [/Interpolation issue in ([^:\n]+): /g, 'Problema de interpolación en $1: '],
  [/Wrong start point: contour (\d+) should start at (\d+) in (\S+) \(and contour should be reversed\)/g, 'punto de inicio incorrecto: el contorno $1 debería empezar en el nodo $2 en $3 (y además invertir su dirección)'],
  [/Wrong start point: contour (\d+) should start at (\d+) in (\S+)/g, 'punto de inicio incorrecto: el contorno $1 debería empezar en el nodo $2 en $3'],
  [/Contour (\d+) becomes underweight in (\S+) compared to default/g, 'el contorno $1 queda más flaco en $2 que en el default'],
  [/Contour (\d+) becomes overweight in (\S+) compared to default/g, 'el contorno $1 queda más grueso en $2 que en el default'],
  [/Kink in contour (\d+) at node (\d+)/g, 'quiebre en el contorno $1, nodo $2'],
  [/Contour order mismatch: (\[[^\]]*\]) in default vs (\[[^\]]*\]) in (\S+)/g, 'orden de contornos distinto: $1 en el default contra $2 en $3'],

  // ---- métricas
  [/OS\/2\.usWinAscent value should be equal or greater than (\d+), but got (\d+) instead\./g, 'OS/2.usWinAscent debería ser igual o mayor que $1, pero es $2.'],
  [/OS\/2\.usWinDescent value should be equal or greater than (\d+), but got (\d+) instead\./g, 'OS/2.usWinDescent debería ser igual o mayor que $1, pero es $2.'],
  [/The (highest|lowest) point is in glyph '([^']+)' at ([^\n]+?)\.(?=\s|$)/g, (_, w, g, l) => `El punto ${CUAL[w]} está en el glifo '${g}', en ${l}.`],
  [/The (highest|lowest) point is in glyph '([^']+)'\./g, (_, w, g) => `El punto ${CUAL[w]} está en el glifo '${g}'.`],
  [/OS\/2\.usWinAscent value (\d+) is too large\. It should be less than double the yMax\. Current yMax value is (\d+)\./g, 'OS/2.usWinAscent ($1) es demasiado grande: debería ser menos del doble del yMax. El yMax actual es $2.'],
  [/OS\/2\.usWinDescent value (\d+) is too large\. It should be less than double the yMin\. Current absolute yMin value is (\d+)\./g, 'OS/2.usWinDescent ($1) es demasiado grande: debería ser menos del doble del yMin. El |yMin| actual es $2.'],
  [/OS\/2\.sTypoAscender value should be greater than (\d+), but got (\d+) instead/g, 'OS/2.sTypoAscender debería ser mayor que $1, pero es $2'],
  [/(\w+) is not the same across the family:/g, '$1 no es igual en toda la familia:'],
  [lit('OS/2 sTypoLineGap is not equal to 0.'), 'OS/2 sTypoLineGap no es 0.'],
  [lit('hhea lineGap is not equal to 0.'), 'hhea lineGap no es 0.'],
  [lit('typo lineGap is not equal to 0.'), 'typo lineGap no es 0.'],
  [/hhea\.caretSlopeRise and hhea\.caretSlopeRun do not match with post\.italicAngle\.\s*Got caretSlopeRise: (\S+), caretSlopeRun: (\S+), expected caretSlopeRise: (\S+), caretSlopeRun: (\S+)/g, 'hhea.caretSlopeRise y hhea.caretSlopeRun no coinciden con post.italicAngle. Tiene caretSlopeRise: $1, caretSlopeRun: $2; se esperaba caretSlopeRise: $3, caretSlopeRun: $4'],
  [lit('caretSlopeRise must not be zero. Set it to 1 for upright fonts.'), 'caretSlopeRise no puede ser 0. En romanas, ponelo en 1.'],

  // ---- itálica / estilo
  [lit('Font is not italic, so post.italicAngle should equal to zero.'), 'La fuente no es itálica, así que post.italicAngle debería ser 0.'],
  [lit('Font is italic, so post.italicAngle should be non-zero.'), 'La fuente es itálica, así que post.italicAngle no debería ser 0.'],
  [lit('The value of post.italicAngle is positive, which is likely a mistake and should become negative for right-leaning Italics.'), 'post.italicAngle es positivo, probablemente por error: en itálicas inclinadas a la derecha debería ser negativo.'],
  [lit('The value of post.italicAngle is negative, which is likely a mistake and should become positive for left-leaning Italics.'), 'post.italicAngle es negativo, probablemente por error: en itálicas inclinadas a la izquierda debería ser positivo.'],
  [/angle calculated from outlines:/g, 'ángulo calculado desde los contornos:'],
  [lit('If this font is left-leaning, ignore this warning'), 'Si la fuente se inclina a la izquierda, ignorá este aviso'],
  [/fsSelection (\w+) flag (true|false) does not match font style ([^\n]+)/g, (_, l, f, s) => `El indicador ${l} de fsSelection está ${SI_NO[f]} y no coincide con el estilo de la fuente (${s})`],
  [/fsSelection (\w+) flag (true|false) does not match macStyle (\S+) flag/g, (_, l, f, s) => `El indicador ${l} de fsSelection está ${SI_NO[f]} y no coincide con el de macStyle (${s})`],
  [/macStyle (bold|italic) flag (true|false) does not match font style ([^\n]+)/g, (_, l, f, s) => `El indicador ${l} de macStyle está ${SI_NO[f]} y no coincide con el estilo de la fuente (${SI_NO[s] ?? s})`],
  [lit('No style detected'), 'No se pudo detectar el estilo'],
  [/Name ID 2 \(Subfamily Name\) does not conform to specs\. Only R\/I\/B\/BI are allowed, found ([^\n]+)/g, 'El Name ID 2 (subfamilia) no cumple la especificación: solo se permite Regular/Italic/Bold/Bold Italic y dice «$1»'],
  [lit("Name ID 17 (Typographic Subfamily Name) must contain 'Italic'."), "El Name ID 17 (subfamilia tipográfica) tiene que contener 'Italic'."],
  [lit("Name ID 1 (Family Name) must not contain 'Italic'."), "El Name ID 1 (familia) no puede contener 'Italic'."],
  [lit("Name ID 16 (Typographic Family Name) must not contain 'Italic'."), "El Name ID 16 (familia tipográfica) no puede contener 'Italic'."],
  [/Font (\S+) lacks an 'ital' axis in the STAT table\./g, "La fuente $1 no tiene eje 'ital' en la tabla STAT."],
  [/Font (\S+) has no STAT table/g, 'La fuente $1 no tiene tabla STAT'],
  [/Font (\S+) has 'ital' axis in position (\d+) of (\d+)\./g, "La fuente $1 tiene el eje 'ital' en la posición $2 de $3 (debería ser el último)."],
  [lit("Variable font is missing the 'STAT' table."), "Al variable le falta la tabla 'STAT'."],
  [lit("Static font is missing the 'STAT' table."), "A la estática le falta la tabla 'STAT'."],
  [lit('None of the fonts lack a STAT table.'), 'Todas las fuentes tienen tabla STAT.'],
  [lit('And these are the most common STAT axis orderings:'), 'Y estos son los órdenes de ejes STAT más comunes:'],
  [/This font does not have a STAT table: ([^\n]+)/g, 'Esta fuente no tiene tabla STAT: $1'],

  // ---- nombres
  [/PostScript name '([^']+)' contains invalid characters/g, "El PostScript name '$1' tiene caracteres no permitidos"],
  [/Variable font instance name '([^']+)' formed by space-separated concatenation of font family name \(nameID FAMILY_NAME\) and instance subfamily nameID ([^\n]+?) exceeds 32 characters \((\d+) characters too long\)\./g, "El nombre de instancia '$1' (familia + subfamilia «$2») pasa los 32 caracteres (sobran $3)."],
  [lit('This has been found to cause shaping issues for some accented letters in Microsoft Word on Windows 10 and 11.'), 'Se vio que causa problemas con algunas letras acentuadas en Microsoft Word en Windows 10 y 11.'],
  [/Name table record (\S+) has repeated characters (`[^`]+`):/g, 'El registro de name $1 tiene caracteres repetidos $2:'],
  [/Name table record (\S+) has trailing spaces that must be removed:/g, 'El registro de name $1 tiene espacios al final que hay que borrar:'],
  [/Please remove name ID (\S+)/g, 'Borrá el name ID $1 (entrada Mac)'],
  [/The name '([^']+)' is not unique within the family\. Found in fonts: ([^\n]+)/g, "El nombre '$1' no es único en la familia. Aparece en: $2"],
  [/Font (\S+) is missing a ([A-Z_]+|\d+) entry, but has a ([A-Z_]+|\d+) entry/g, 'A la fuente $1 le falta la entrada de name $2, pero tiene la entrada $3'],
  [/Font (\S+) is missing a ([A-Z_]+|\d+) entry/g, 'A la fuente $1 le falta la entrada de name $2'],
  [/Missing or non-array config key '([^']+)' for ([^\s]+?)\./g, "Falta la clave de configuración '$1' para $2 (o no es una lista)."],
  [/(\d+) different family names were found:/g, 'Se encontraron $1 nombres de familia distintos:'],
  [/\(found in fonts ([^)]+)\)/g, '(en $1)'],
  [lit('Typographic Family name is not consistent across fonts.'), 'El nombre de familia tipográfica (nameID 16) no es igual en todas las fuentes.'],
  [lit('Version info differs among font files of the same font project.'), 'La versión no es la misma en todos los archivos de la familia.'],
  [lit('The following values were found:'), 'Se encontraron estos valores:'],
  [/Font (\S+) has the same selection flags \(([^)]*)\) as another font \(([^\n]*)\)/g, 'La fuente $1 tiene los mismos indicadores de estilo ($2) que otra fuente ($3)'],
  [lit("OS/2 fsSelection WWS bit is not set, and the font does not have name IDs 21/22 (WWS Family/Subfamily). If the font's naming is WWS-conformant, the WWS bit should be set."), 'El bit WWS de OS/2 fsSelection no está activo y la fuente no tiene name IDs 21/22 (familia/subfamilia WWS). Si los nombres siguen el esquema WWS, el bit debería estar activo.'],

  // ---- variables
  [lit('The font does not have a default instance.'), 'La fuente no tiene instancia por defecto.'],
  [/(\S+) instance has the same coordinates as the default instance; its subfamily name should be ([^\n]+?)\./g, 'La instancia $1 tiene las mismas coordenadas que la instancia por defecto; su nombre de subfamilia debería ser $2.'],
  [/Note: It is alternatively possible that Name ID 17 is incorrect, and should be set to the default instance subfamily name, ([^,]+), rather than '([^']*)'\. If the default instance is ([^,]+), NameID 17 is probably the problem\./g, "Nota: también puede ser que el Name ID 17 esté mal y deba ser el nombre de la instancia por defecto ($1) en vez de '$2'. Si la instancia por defecto es $3, el problema probablemente sea el Name ID 17."],
  [/(\S+) instance has the same coordinates as the default instance; its postscript name should be (\S+) instead of (\S+)\./g, 'La instancia $1 tiene las mismas coordenadas que la instancia por defecto; su PostScript name debería ser $2 en vez de $3.'],
  [lit('"Regular" instance not present.'), 'No hay instancia "Regular".'],
  [/Regular instance has opsz coordinate of (\S+), expected between 10 and 16/g, 'La instancia Regular tiene opsz = $1; se esperaba entre 10 y 16'],
  [/Regular instance has (\w+) coordinate of (\S+), expected (\S+)/g, 'La instancia Regular tiene $1 = $2; se esperaba $3'],
  [/This variable font uses an unregistered axis tag "([^"]+)"\./g, 'Este variable usa un tag de eje no registrado: "$1".'],
  [/OS\/2 usWeightClass is (\d+), but fvar default is (\S+)/g, 'OS/2 usWeightClass es $1, pero el valor por defecto de fvar es $2'],
  [/The '(\w+)' axis has maxValue \(([\d.-]+)\) <= minValue \(([\d.-]+)\)\. This defines no usable variation range\./g, "El eje '$1' tiene maxValue ($2) <= minValue ($3): no define un rango de variación útil."],

  // ---- tablas, glifos, GDEF
  [lit('This font contains the following optional tables:'), 'La fuente tiene estas tablas opcionales:'],
  [lit('This font is missing the following required tables:'), 'A la fuente le faltan estas tablas obligatorias:'],
  [lit('The following unsupported font tables were found:'), 'Se encontraron estas tablas no soportadas:'],
  [/Unwanted AAT tables were found in the font and should be removed,\s*either by fonttools\/ttx or by editing them using the tool\s*they're built with:/g, 'Hay tablas AAT no deseadas: hay que sacarlas con fonttools/ttx o con la herramienta que las generó:'],
  [lit('This font has a digital signature (DSIG table) which is only required — even if only a placeholder — on old programs like MS Office 2013 in order to work properly. The current recommendation is to completely remove the DSIG table.'), 'La fuente tiene firma digital (tabla DSIG). Solo hace falta (aunque sea vacía) en programas viejos como MS Office 2013; hoy se recomienda sacarla del todo.'],
  [lit('Mismatch in number of glyphs between the "hmtx" table and the "cff" table.'), 'La cantidad de glifos no coincide entre las tablas "hmtx" y "CFF".'],
  [lit('The following glyphs could not be reached by codepoint or substitution rules:'), 'A estos glifos no se llega ni por Unicode ni por reglas de sustitución:'],
  [lit('The following glyphs do not have overlaps but the overlaps bit is set:'), 'Estos glifos no tienen superposiciones, pero el bit de superposición está activo:'],
  [lit('The following glyphs have overlaps but the overlaps bit is not set:'), 'Estos glifos tienen superposiciones, pero el bit de superposición no está activo:'],
  [lit('The following glyphs have components which are themselves component glyphs:'), 'Estos glifos usan componentes que a su vez son glifos compuestos:'],
  [lit('The following glyphs had components with scaling or rotation or inverted outline direction:'), 'Estos glifos tienen componentes escalados, rotados o con la dirección del contorno invertida:'],
  [/\(component (\S+)\)/g, '(componente $1)'],
  [lit('The following mark characters should be in the GDEF mark glyph class:'), 'Estos caracteres combinantes deberían estar en la clase Mark de GDEF:'],
  [lit('The following non-mark characters should not be in the GDEF mark glyph class:'), 'Estos caracteres no son marcas y no deberían estar en la clase Mark de GDEF:'],
  [lit('The following glyphs seem to be spacing (because they have width > 0 on the hmtx table) so they may be in the GDEF mark glyph class by mistake, or they should have zero width instead:'), 'Estos glifos parecen de espaciado (tienen ancho > 0 en hmtx): o están en la clase Mark de GDEF por error, o deberían tener ancho 0:'],
  [/Legacy accent "([^"]+)" is defined in GDEF as a mark \(class 3\)\./g, 'El acento legacy "$1" está definido en GDEF como marca (clase 3).'],
  [/(\S+) is defined in GDEF as a mark \(class 3\)\./g, '$1 está definido en GDEF como marca (clase 3).'],
  [lit('The following glyphs had zero advance width:'), 'Estos glifos tienen ancho de avance 0:'],
  [/(U\+[0-9A-F]+ [A-Z][A-Z -]*[A-Z]) has non-zero advance width: (\d+)/g, '$1 tiene ancho de avance distinto de 0: $2'],
  [lit('The following glyphs have ink; they should be replaced by an empty glyph:'), 'Estos glifos tienen dibujo; deberían estar vacíos:'],
  [lit('The following glyphs could not be attached to the dotted circle glyph:'), 'Estos glifos no se pueden enganchar al círculo punteado:'],
  [lit('No dotted circle glyph present and font uses a complex shaper'), 'No hay glifo de círculo punteado y la fuente usa un shaper complejo'],
  [lit('No dotted circle glyph present'), 'No hay glifo de círculo punteado'],
  [lit('The following glyph names do not comply with naming conventions:'), 'Estos nombres de glifo no cumplen las convenciones:'],
  [/A glyph name must be entirely comprised of characters\s+from the following set: A-Z a-z 0-9 \.\(period\) _\(underscore\)\.\s+A glyph name must not start with a digit or period\.\s+There are a few exceptions such as the special glyph '\.notdef'\.\s+The glyph names "twocents", "a1", and "_" are all valid,\s+while "2cents" and "\.twocents" are not\.'?/g,
    'Un nombre de glifo solo puede tener A-Z a-z 0-9 . (punto) y _ (guion bajo), y no puede empezar con un número ni con punto (salvo casos especiales como ".notdef"). "twocents", "a1" y "_" son válidos; "2cents" y ".twocents" no.'],
  [lit('The following glyph names are too long:'), 'Estos nombres de glifo son demasiado largos:'],
  [lit('These glyph names occur more than once:'), 'Estos nombres de glifo aparecen más de una vez:'],
  [/Glyph 0x00A0 is called (\S+); must be named 'uni00A0'\./g, "El glifo 0x00A0 se llama $1; tiene que llamarse 'uni00A0'."],
  [/Missing case-swapping counterpart for (U\+[0-9A-F]+)/g, 'Falta la contraparte en mayúscula/minúscula de $1'],
  [lit('GPOS table lacks kerning information.'), 'La tabla GPOS no tiene kerning.'],
  [lit('This font lacks caret position values for ligature glyphs on its GDEF table.'), 'La fuente no tiene posiciones de cursor para las ligaduras en la tabla GDEF.'],
  [/Kerning between (\S+) and (\S+)/g, 'Hay kerning entre $1 y $2'],
  [lit("This font has a 'Soft Hyphen' character."), "La fuente tiene el carácter 'Soft Hyphen' (guion blando)."],
  [lit("The '.notdef' glyph should be the font's first glyph."), "El glifo '.notdef' debería ser el primero de la fuente."],
  [lit("The '.notdef' glyph should contain a drawing, but it is blank."), "El glifo '.notdef' debería tener dibujo, pero está vacío."],
  [lit("Font should contain the '.notdef' glyph."), "La fuente debería tener el glifo '.notdef'."],
  [/(U\+[0-9A-F]+) should be visible, but its glyph \('([^']+)'\) is empty\./g, "$1 debería verse, pero su glifo ('$2') está vacío."],
  [/Font (\S+) has codepoints not present in sibling fonts: /g, 'La fuente $1 tiene caracteres que las otras no tienen: '],
  [/Other fonts have codepoints not present in (\S+): /g, 'Las otras fuentes tienen caracteres que $1 no tiene: '],
  [lit("The 'prep' table does not contain TrueType instructions enabling smart dropout control. To fix, export the font with autohinting enabled, or run ttfautohint on the font, or run the `gftools fix-nonhinting` script."), "La tabla 'prep' no tiene instrucciones TrueType que activen el smart dropout control. Para arreglarlo, exportá con autohint, pasale ttfautohint o corré el script `gftools fix-nonhinting`."],
  [lit('The dot of soft dotted characters used in orthographies _must_ disappear in the following strings:'), 'En estas secuencias, que se usan en ortografías reales, el punto de la i/j _tiene_ que desaparecer:'],
  [lit('The dot of soft dotted characters _should_ disappear in other cases, for example:'), ' En otros casos el punto _debería_ desaparecer, por ejemplo:'],
  [/The OpenType spec recommends at (\S+) that hhea\.numberOfHMetrics be set to (\d+) but this font has (\d+) instead\./g, 'La especificación OpenType recomienda ($1) que hhea.numberOfHMetrics sea $2, pero esta fuente tiene $3.'],
  [/Please read (\S+) to decide whether this makes sense for your font\./g, 'Leé $1 para decidir si tiene sentido en tu fuente.'],
  [/OS\/2 xAvgCharWidth is (\d+) but it should be (\d+) which corresponds to the average of the widths of all glyphs in the font\./g, 'OS/2 xAvgCharWidth es $1, pero debería ser $2, que es el promedio de los anchos de todos los glifos.'],
  [/These are similar values, which may be a symptom of the slightly different calculation of the xAvgCharWidth value in font editors\. There's further discussion on this at (\S+)/g, 'Son valores parecidos: puede deberse a que los editores calculan xAvgCharWidth de forma un poco distinta. Más detalles en $1'],
  [lit('This may indicate a problem with the font editor or the font compiler.'), 'Puede indicar un problema del editor o del compilador.'],

  [/\.notdef is expected to have a few contours only, but this has (\d+)\. Best practice is a simple TOFU or question mark in a box\./g, '.notdef debería tener pocos contornos, pero tiene $1. Lo recomendable es un rectángulo simple (tofu) o un signo de pregunta en una caja.'],
  [/\.notdef has (\d+) contours\. It might be a black box with a white question mark\./g, '.notdef tiene $1 contornos. Puede ser una caja negra con un signo de pregunta blanco.'],
  [/\.notdef has (\d+) contours\. It might be a TOFU with a question mark\./g, '.notdef tiene $1 contornos. Puede ser un tofu con signo de pregunta.'],
  [/\.notdef has (\d+) contours\. It looks like it is a TOFU with a cross\./g, '.notdef tiene $1 contornos. Parece un tofu con una cruz.'],
  [lit('.notdef is expected to have a width.'), '.notdef debería tener ancho.'],
  [/The '\.notdef' glyph should not have a Unicode codepoint value assigned, but has (0x[0-9A-F]+)\./g, "El glifo '.notdef' no debería tener Unicode, pero tiene $1."],
  [lit('Font is missing the Indian Rupee Sign glyph. Please add a glyph for Indian Rupee Sign (₹) at codepoint U+20B9.'), 'Falta el signo de rupia india. Agregá un glifo para ₹ en U+20B9.'],
  [lit('Underline thickness is inconsistent. Detected underline thickness values are:'), 'El grosor del subrayado no es igual en toda la familia. Valores encontrados:'],
  [lit('The following issues have been found:'), 'Se encontraron estos problemas:'],
  [/Non-unique first 31 characters in name \(NID ([^,]+), (\([^)]*\))\): /g, 'Los primeros 31 caracteres no son únicos en el nombre (nameID $1, $2): '],
  [lit('All of the fonts lack a STAT table.'), 'Ninguna de las fuentes tiene tabla STAT.'],
  [lit('This font lacks caret positioning values for these ligature glyphs:'), 'Faltan las posiciones de cursor de estas ligaduras:'],
  [/The arabic letter high hamza \(U\+0674\) should have roughly the same size the arabic letter hamza \(U\+0621\), but a different glyph outline area was detected\./g, 'La hamza alta árabe (U+0674) debería tener más o menos el tamaño de la hamza (U+0621), pero su área de contorno es distinta.'],
  [/^Failed with ([^\n]+)/gm, 'El chequeo falló: $1'],
  [/Failed to load font file: ([^\n]+)/g, 'No se pudo cargar la fuente: $1'],
  [/Failed to add (empty )?glyph: ([^\n]+)/g, 'No se pudo agregar el glifo: $2'],
  [/Can't convert glyph (\S+)/g, 'No se pudo convertir el glifo $1'],
  [lit('This control character can lead to rendering issues on some platforms. Remove it from the font.'), 'Este carácter de control puede dar problemas de renderizado en algunas plataformas. Sacalo de la fuente.'],
  [/OS\/2 xAvgCharWidth is (\S+) but it should be (\S+) which corresponds to the weighted average of the widths of the latin lowercase glyphs in the font\./g, 'OS/2 xAvgCharWidth es $1, pero debería ser $2, que es el promedio ponderado de los anchos de las minúsculas latinas.'],
  [/^(\d+: .*?) and (\S+)$/gm, '$1 y $2'],
  // ---- chequeos portados de FontBakery (typenetwork/*, fontwerk/style_linking)
  [/Unfulfilled Conditions: ([^\n]+)/g, 'Condiciones no cumplidas: $1 (el chequeo no aplica)'],
  [lit('All looks good!'), '¡Todo bien!'],
  [/(\d+)% of the glyphs are not composites\./g, 'El $1 % de los glifos no son compuestos.'],
  [/(\d+)% of the glyphs are composites\./g, 'El $1 % de los glifos son compuestos.'],
  [lit('Following full names are duplicate:'), 'Estos nombres completos están repetidos:'],
  [lit('Following postscript names are duplicate:'), 'Estos PostScript names están repetidos:'],
  [lit('All names are unique'), 'Todos los nombres son únicos'],
  [/Romans doesn’t have the same number of glyphs(.*?) has (\d+) and /g, 'Las romanas no tienen la misma cantidad de glifos: $1 tiene $2, y '],
  [/Italics doesn’t have the same number of glyphs(.*?) has (\d+) and /g, 'Las itálicas no tienen la misma cantidad de glifos: $1 tiene $2, y '],
  [lit('All roman files in this family have an equal total ammount of glyphs.'), 'Todas las romanas tienen la misma cantidad de glifos.'],
  [lit('All italics files in this family have an equal total ammount of glyphs.'), 'Todas las itálicas tienen la misma cantidad de glifos.'],
  [/The are other glyphs with half of the width \((\d+)\) of the most common width such as the following ones:/g, 'Hay glifos con la mitad ($1) del ancho tabular más común, por ejemplo:'],
  [/The most common tabular glyph width is (\d+)\. But there are other tabular glyphs with different widths such as the following ones:/g, 'El ancho tabular más común es $1, pero hay glifos tabulares con otros anchos:'],
  [/Size of the strikeout is (\S+) which is not valid\./g, 'El grosor del tachado es $1, que no es válido.'],
  [/Thickness of the underline is (\S+) which is not valid\./g, 'El grosor del subrayado es $1, que no es válido.'],
  [/Font lacks '([^']+)' table\./g, "A la fuente le falta la tabla '$1'."],
  [/The font will display significantly vertically uncentered on web environments\. Top space above cap height is (-?\d+) and under baseline is (-?\d+)/g, 'En la web, la fuente se va a ver bastante descentrada en vertical. Espacio sobre la cap height: $1; debajo de la línea de base: $2'],
  [lit('The font will display vertically centered on web environments.'), 'En la web, la fuente se va a ver centrada en vertical.'],
  [lit('Missing required codepoints:'), 'Faltan estos caracteres obligatorios:'],
  [lit('Combining accents with width advance width:'), 'Acentos combinantes con ancho de avance:'],
  [lit('Spacing marks without advance width:'), 'Marcas de espaciado sin ancho de avance:'],
  [lit('Marks have correct widths.'), 'Las marcas tienen el ancho correcto.'],
  [/Font lacks entry with nameId=(\d+) \((\w+)\)/g, 'Falta la entrada nameID=$1 ($2)'],
  [/Font have unnecessary name entry with nameId=(\d+) \((\w+)\)/g, 'Hay una entrada de name innecesaria: nameID=$1 ($2)'],
  [lit('Font contains values for all mandatory name table entries.'), 'Están todas las entradas obligatorias de la tabla name.'],
  [lit('Glyphs with PUA codepoints:'), 'Glifos con Unicode de uso privado (PUA):'],
  [lit('No PUA encoded glyphs.'), 'No hay glifos en PUA.'],
  [/'(\w+)' axis has no variation its min and max values are (\([^)]*\))/g, "El eje '$1' no varía: mínimo y máximo son $2"],
  [lit('All font axes has variation.'), 'Todos los ejes varían.'],
  [lit('The font has a STAT table. This will control instances order.'), 'La fuente tiene tabla STAT: eso controla el orden de las instancias.'],
  [/Font’s registered axes are not in a correct order to get good\s*instances sorting on Adobe apps\./g, 'Los ejes registrados no están en el orden que hace que las apps de Adobe ordenen bien las instancias.'],
  [/Current order is ([^\n]+?), but it should be ([^\n]+)/g, 'El orden actual es $1 y debería ser $2'],
  [lit('Font’s axes follow the preferred sorting.'), 'Los ejes siguen el orden recomendado.'],
  [lit('The font has custom axes with the indicated order:'), 'La fuente tiene ejes propios en este orden:'],
  [/Its order can depend on the kind of variation and the subfamily\s*groups that may create\./g, 'El orden puede depender del tipo de variación y de los grupos de subfamilias que generen.'],
  [/OS\/2 sTypoAscender \((-?\d+)\) and hhea ascent \((-?\d+)\) must be equal\./g, 'OS/2 sTypoAscender ($1) y hhea ascent ($2) tienen que ser iguales.'],
  [/OS\/2 sTypoDescender \((-?\d+)\) and hhea descent \((-?\d+)\) must be equal\./g, 'OS/2 sTypoDescender ($1) y hhea descent ($2) tienen que ser iguales.'],
  [lit('Typo and hhea metrics are equal.'), 'Las métricas typo y hhea son iguales.'],
  [lit('OS/2 fsSelection USE_TYPO_METRICS is not enabled.'), 'OS/2 fsSelection USE_TYPO_METRICS no está activado.'],
  [lit('Type Networks recommends to enable it and follow the vertical metrics scheme where basically hhea matches typo metrics. Read in more detail about it in our vertical metrics guide.'), 'Type Network recomienda activarlo y seguir el esquema en el que hhea es igual a typo. Más detalles en su guía de métricas verticales.'],
  [lit('OS/2.fsSelection bit 7 (USE_TYPO_METRICS) is not enabled'), 'El bit 7 de OS/2.fsSelection (USE_TYPO_METRICS) no está activado'],
  [/hhea ascent \((-?\d+)\) and OS\/2 win ascent \((\d+)\) must be equal\./g, 'hhea ascent ($1) y OS/2 winAscent ($2) tienen que ser iguales.'],
  [/hhea descent \((-?\d+)\) and OS\/2 win ascent \((\d+)\) must be equal\./g, 'hhea descent ($1) y OS/2 winDescent ($2) tienen que ser iguales (el mensaje original dice "win ascent" por error).'],
  [/OS\/2 typo metrics sum \((-?\d+)\) must be equal to win metrics sum \((-?\d+)\)/g, 'La suma de métricas typo ($1) tiene que ser igual a la suma de hhea ($2)'],
  [lit('hhea and Win metrics are equal and useTypoMetrics is disabled.'), 'hhea y Win son iguales y useTypoMetrics está desactivado.'],
  [/OS\/2 usWeightClass is '([^']+)' when it should be '([^']+)'\./g, "OS/2 usWeightClass es '$1' y debería ser '$2'."],
  [/OS\/2 usWeightClass is '([^']+)' and weight name is '([^']+)'\./g, "OS/2 usWeightClass es '$1' y el nombre del peso es '$2' (no es un peso estándar)."],
  [lit('OS/2 usWeightClass is good'), 'OS/2 usWeightClass está bien'],
  [/OS\/2 fsSelection flag should be \(most likely\) '([^']+)'\./g, "El indicador de OS/2 fsSelection debería ser (seguramente) '$1'."],
  [/head macStyle flag should be \(most likely\) '([^']+)'\./g, "El indicador de head macStyle debería ser (seguramente) '$1'."],
  [/name ID should be \(most likely\) '([^']+)'\./g, "El name ID 2 debería ser (seguramente) '$1'."],
  [lit('post talbe italic angle should be (most likely) different to 0.'), 'El ángulo de itálica de la tabla post debería ser (seguramente) distinto de 0.'],
];

// Moldes con {} (data/moldes_es.js) → RegExp. El primer valor, si abre la frase, es una palabra;
// el último, si la cierra, llega hasta el fin de línea; los del medio, lo mínimo posible.
function molde(en, es) {
  const partes = en.split('{}');
  let src = '';
  partes.forEach((parte, i) => {
    src += esc(parte).replace(/\s+/g, '\\s+');
    if (i === partes.length - 1) return;
    const primero = i === 0 && parte === '';
    const ultimo = i === partes.length - 2 && partes[i + 1] === '';
    src += primero ? '(\\S+)' : ultimo ? '([^\\n]*)' : '([^\\n]*?)';
  });
  return [new RegExp(src, 'g'), es];
}
// Los más largos primero, para que un molde corto no se coma parte de uno largo.
REGLAS.push(...[...MOLDES].sort((x, y) => y[0].length - x[0].length).map(([en, es]) => molde(en, es)));

// Palabras que delatan que una línea sigue en inglés (se ignoran las palabras en MAYÚSCULAS: nombres Unicode).
const INGLES_SET = new Set('the is are was were should must not has have had does do of with this these following which than instead please there its will could found missing contains lacks been may but and'.split(' '));
const INGLES = { test: (l) => (l.match(/[\p{L}\p{N}_.\-+]+/gu) || []).some(w => /^\p{L}+$/u.test(w) && w.length > 1 && w !== w.toUpperCase() && INGLES_SET.has(w.toLowerCase())) };
const sinCodigo = (l) => l.replace(/`[^`]*`/g, '').replace(/'[^']*'|"[^"]*"/g, '').replace(/https?:\/\/\S+/g, '');
const esLista = (l) => /^\s*(?:[-*•]|\d+[.)])\s/.test(l);

function aplicarReglas(texto) {
  let t = texto;
  for (const [re, rep] of REGLAS) t = t.replace(re, rep);
  return t;
}

// ---------------------------------------------------------------- traductor de Chrome (opcional)
let traductor = null, estadoChrome = 'sin-api';
export async function prepararChrome() {
  if (!('Translator' in self)) { estadoChrome = 'sin-api'; return estadoChrome; }
  try {
    const disp = await Translator.availability({ sourceLanguage: 'en', targetLanguage: 'es' });
    if (disp === 'unavailable') { estadoChrome = 'no-disponible'; return estadoChrome; }
    if (disp === 'available') { traductor = await Translator.create({ sourceLanguage: 'en', targetLanguage: 'es' }); estadoChrome = 'listo'; }
    else estadoChrome = 'descargable'; // hace falta un clic del usuario para bajar el modelo
  } catch { estadoChrome = 'no-disponible'; }
  return estadoChrome;
}
// Llamar dentro de un clic (activación del usuario) para bajar el modelo la primera vez.
export function activarChrome(alTerminar) {
  if (estadoChrome !== 'descargable' || traductor) return;
  estadoChrome = 'bajando';
  Translator.create({ sourceLanguage: 'en', targetLanguage: 'es' })
    .then(t => { traductor = t; estadoChrome = 'listo'; alTerminar?.(); })
    .catch(() => { estadoChrome = 'descargable'; });
}
export const estadoTraductor = () => estadoChrome;

const cache = new Map();
/**
 * Traduce un mensaje (markdown). Devuelve { es, fuente } donde fuente es
 * 'diccionario', 'mixta' (diccionario + Chrome), 'chrome', 'parcial' (quedó algo en inglés) o 'nada'.
 */
export async function traducir(texto) {
  if (!texto) return { es: '', fuente: 'nada' };
  const clave = texto + '\u0001' + (traductor ? 1 : 0);
  if (cache.has(clave)) return cache.get(clave);
  const base = aplicarReglas(texto);
  const cambio = base !== texto;
  const lineas = base.split('\n');
  const pendientes = lineas.map((l, i) => [l, i]).filter(([l]) => INGLES.test(sinCodigo(esLista(l) ? l.replace(/^\s*(?:[-*•]|\d+[.)])\s/, '') : l)));
  let fuente = cambio ? (pendientes.length ? 'parcial' : 'diccionario') : (pendientes.length ? 'nada' : 'diccionario');
  if (pendientes.length && traductor) {
    for (const [l, i] of pendientes) {
      try { lineas[i] = await traductor.translate(l); } catch { /* se deja en inglés */ }
    }
    fuente = cambio ? 'mixta' : 'chrome';
  }
  const res = { es: lineas.join('\n'), fuente };
  cache.set(clave, res);
  return res;
}
