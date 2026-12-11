# Reset Type Inspector (RTI)

Control de calidad de fuentes en el navegador, con el motor de **FontSpector**, el perfil **Type Network**
y una guía de cómo arreglar cada problema en **Glyphs 3** y **Glyphs 4**.

## Uso

1. Doble clic en **`Abrir Inspector.command`**. Busca si hay motor nuevo, y abre el navegador en `http://127.0.0.1:8742`.
   Hace falta este paso porque los navegadores no permiten correr el motor desde un archivo con doble clic.
2. Arrastrá a la ventana los `.otf` / `.ttf` de una familia, una carpeta o un `.zip`. Se revisan solos al soltarlos.
   Si hay estáticas y variables juntas, se revisan por separado, como hace TN.
3. Abrí cada chequeo para ver los mensajes y **Cómo arreglarlo**. Arriba elegís Glyphs 3 o Glyphs 4.
4. **Pasá el mouse sobre un mensaje en inglés** para verlo en castellano.
5. **Descargar informe .md** guarda los problemas junto con las instrucciones para la versión elegida.

Todo corre en tu máquina: las fuentes no se suben a ningún lado.

## Desde Glyphs, sin exportar a mano

En Glyphs 3 o Glyphs 4: **Script > RST GlyphsScripts > Exports > 🔎 RST TypeInspector**. Aparece una ventana para elegir qué exportar y revisar
(variable, estáticas OTF, estáticas TTF) y, para las estáticas, *Remove Overlap* y *Autohint* (arrancan como están en
File > Export). **Exportar y revisar** exporta las instancias activas de la fuente que está al frente, arranca el
Inspector si no estaba corriendo y abre el navegador con los resultados. La ventana queda abierta: después de un
arreglo, un clic más vuelve a exportar y a revisar.

- Cada formato se revisa por separado (pestañas *Variables*, *Estáticas OTF*, *Estáticas TTF*) y las guías quedan en
  la versión de Glyphs desde la que se exportó.
- Las fuentes van a `~/Library/Caches/RSTTypeInspector/tandas/` (se guardan las últimas cinco exportaciones). Son para
  revisar, no para entregar: para eso, File > Export como siempre.
- Si Glyphs no puede exportar alguna instancia, el motivo sale en la página y en Macro Panel.
- El Inspector arrancado así no tiene ventana de Terminal: se apaga solo tras 12 horas sin uso. Su registro queda en
  `~/Library/Caches/RSTTypeInspector/servidor.log`.
- El script es `RST TypeInspector.py`, en la carpeta `Exports` de los scripts de Glyphs de Reset Type Studio, y trae
  esta herramienta al lado, en `Exports/TypeInspector`. Usa esa copia; si no la encuentra, busca una en
  `Tools/RST TypeInspector` y, si tampoco, pregunta dónde está.
- Recién bajada de GitHub la herramienta viene sin el motor de FontSpector: se baja solo la primera vez que arranca
  (unos 14 MB, hace falta internet). Desde ahí funciona sin conexión.

## Idioma

Esta copia (la que viene con el script de Glyphs) abre **en inglés**. Con **EN | ES**, arriba a la derecha, pasa a
castellano y vuelve sin recargar, y lo elegido queda guardado. Si la página se abre desde Glyphs, usa el idioma
elegido en la ventana del script (*English* / *Español*). La guía de Glyphs está en los dos idiomas
(`app/guia.js` en castellano, `app/guia_en.js` en inglés: al cambiar una hay que cambiar la otra); el resto de
los textos están juntos, en cada lugar donde se usan, como `L('English', 'Castellano')`. Hay un resumen en
inglés en `README.md`.

## Aceptar problemas

Si un problema es a propósito (p. ej. una romana con ángulo de diseño), abrí el chequeo y **Aceptar este problema…**,
con una nota de por qué. Desde ahí:

- Sale de los contadores y de la lista. Se ve con el botón **🤝 ACEPTADOS**.
- Se guarda **por familia** en `aceptados.json`, al lado de la herramienta (va en el Dropbox).
- Si después aparece un problema **nuevo** en ese chequeo (un código que no estaba cuando lo aceptaste), vuelve a la
  lista marcado "aceptado · hay problemas nuevos".
- El informe `.md` los lista aparte, con fecha y nota.

## Ver los glifos

En los mensajes que señalan glifos (contornos, contour_count, interpolación…) aparece **Ver los N glifos**: los dibuja
con el problema marcado (punto en rojo, segmentos en naranja, línea esperada en azul) sobre las métricas. Clic en un
glifo para verlo grande con las coordenadas. En variables los dibuja en la posición del problema (p. ej. wght=900).
Usa harfbuzzjs 1.6.4 (MIT), la misma biblioteca que la web oficial (`app/vendor/harfbuzzjs`).

## Arreglos automáticos

Si FontSpector sabe arreglar algún problema, aparece el botón **Arreglos automáticos (N)**. Corrigen el binario, no el
.glyphs: sirven para apurar una entrega, pero la próxima exportación los pierde.

- **No cambian el diseño ni el interlineado** (marcados por defecto): borrar DSIG, entradas Mac y tablas sobrantes,
  recalcular xAvgCharWidth, bit de superposición, etc.
- **Revisá antes** (desmarcados): fsSelection/macStyle (en una romana con ángulo la marcarían itálica), lineGap (achica
  el interlineado), typoAscender (rompe typo = hhea), descomponer componentes, guion blando.
- **Aplicar y bajar .zip** o **Aplicar y volver a revisar** (revisa los arreglados y deja el .zip para bajar). El .zip
  trae `fix_log.txt` con lo que se aplicó.

## Traducción

- **Mensajes:** al pasar el mouse. Usa un diccionario propio (`app/traduccion.js` + `app/data/moldes_es.js`) con los
  moldes de los mensajes sacados del código de FontSpector 1.6 y de los chequeos portados. Conserva números, glifos y
  listas tal cual. Cubre los 598 mensajes distintos que salieron en las pruebas (menos un error técnico) y todos los
  moldes de mensaje que el código de FontSpector tiene para los chequeos del perfil TN.
- **"Por qué existe este chequeo":** se muestra directo en castellano (`app/data/porque_es.js`, 141 textos), con el
  original en inglés plegado debajo.
- Lo que no esté en el diccionario (por ejemplo, mensajes de un motor más nuevo) lo traduce el **traductor
  incorporado de Chrome**, que corre en la máquina. La primera vez Chrome baja el idioma: hace falta un clic en la
  página. En otros navegadores esas partes quedan en inglés.

## Qué corre exactamente

| Parte | Origen | Qué tan "igual" es |
|---|---|---|
| Casi todos los chequeos (~125) | `motor/`: el worker y el `.wasm` **oficiales** de FontSpector, bajados de fonttools.github.io/fontspector | Idénticos a la web oficial. Solo se cambió la ruta del `.wasm` |
| `typenetwork/*` (15) y `fontwerk/style_linking` | `app/tn-checks.js`: port a JavaScript del código de FontBakery 1.0.1 | El perfil de FontSpector los nombra pero **no los implementa** (los saltea sin avisar). Validado contra FontBakery: 474 resultados idénticos en estado, código y mensaje |

El port reproduce también los defectos del original, para que el veredicto sea el mismo que ve TN:
- `typenetwork/family/duplicated_names` nunca reporta PostScript names duplicados.
- `typenetwork/font_is_centered_vertically` nunca da WARN (solo PASS o FAIL).
- FontBakery deduce el estilo **del nombre de archivo** (lo que va después del primer guion).
  `ABC-Familia-Regular.otf` da "Familia", así que `typenetwork/name/mandatory_entries` se saltea.

### Diferencias conocidas con lo que ve TN (FontBakery)

- FontSpector es una reescritura de FontBakery y **a veces es más estricto**. Por ejemplo, en una familia
  con una romana de ángulo de diseño, FontBakery salteó `opentype/fsselection`, `opentype/mac_style`,
  `opentype/italic_angle` y `name/italic_names`, y FontSpector los corrió.
- `opentype/family/unique_names`: el motor actual siempre da un FAIL falso (`invalid-config`, le falta la
  configuración por defecto). La herramienta lo reemplaza por el mismo chequeo corrido con la configuración que documenta
  FontSpector (nameIDs 3, 4, 6, 25 y pares 1+2, 16+17, 21+22) y lo marca **corregido**. Si un motor nuevo lo arregla,
  se usa directamente el resultado del motor.
- En el navegador FontSpector no corre `fontdata_namecheck` (necesita internet) ni `freetype_rasterizer`.
  Ninguno de los dos corre OTS.

## Actualización del motor

Cada vez que abrís `Abrir Inspector.command` se fija si en fonttools.github.io/fontspector hay una versión nueva
(ese sitio se reconstruye con cada cambio en GitHub). Si la hay, la baja a `motor/` y guarda la anterior en
`motor-anterior/`. Si el motor nuevo no arranca en el navegador, la página vuelve sola a la versión anterior y esa
versión queda anotada en `motor-rechazados.txt` para no volver a bajarla. Sin internet, sigue con el motor que tiene.

- `./actualizar-motor.sh`: buscar y bajar ahora · `--forzar`: bajar aunque sea la misma · `--revertir`: volver a la anterior.
- Para no actualizar en una sesión: `python3 servidor.py --sin-actualizar`.
- `motor/ORIGEN.txt` registra qué versión es, cuándo se bajó y su SHA-256.

Los chequeos portados no se pisan: si alguna versión futura de FontSpector implementa `typenetwork/*`, se usa
el resultado del motor y el port queda sin efecto. La guía de Glyphs y el diccionario no se actualizan solos:
un chequeo nuevo aparece con "todavía no hay guía", y sus mensajes los traduce Chrome.

## Archivos

- `index.html`, `app/`: la interfaz (sin dependencias ni compilación).
- `app/guia.js`: la guía de Glyphs 3 / 4 por chequeo. Se edita a mano.
- `app/guia_en.js`: la misma guía en inglés. `app/i18n.js`: el idioma de la página (inglés por defecto).
- `app/tn-checks.js`, `app/sfnt.js`: chequeos TN portados, `unique_names` corregido y lector de binarios.
- `app/traduccion.js`, `app/data/moldes_es.js`, `app/data/porque_es.js`: traducciones. `app/zip.js`: lector de .zip.
- `app/glifos.js` + `app/vendor/harfbuzzjs/`: dibujo de glifos. `app/arreglos.js`: qué hace cada arreglo automático.
- `aceptados.json`: problemas aceptados por familia (se crea al aceptar el primero).
- `motor/`: FontSpector oficial (Apache 2.0, ver `LICENSE-fontspector.txt`).
- `servidor.py`: servidor local (solo escucha en 127.0.0.1) y actualización del motor.
- `RST TypeInspector.py` (en la carpeta `Exports` de los scripts de Glyphs): el script del menú Script (exporta y abre el Inspector con lo exportado).
- `LICENSE-Apache-2.0.txt`: licencia de FontSpector y de FontBakery, de donde salen el motor, los chequeos portados y los textos traducidos.
