# Glyphs Scripts Collection by Reset Type Studio 🧑🏻‍💻

A collection of Python scripts that streamline workflows in **Glyphs App**.

Each script appears in the **Script** menu under the name shown below. Unless noted otherwise, a script works on the glyphs you have selected, in Font view or in Edit view.

---

## **Available Scripts**

### **Bracket Layers**

- **💫 Bracket Layers → Alternate Glyphs (Switching Shapes Method)**
  - Bracket layers do not work in Illustrator and other Adobe apps. This script converts them to the *Alternate Glyphs* method described in the *Switching Shapes* tutorial: https://glyphsapp.com/learn/switching-shapes
  - For every glyph with bracket layers, and every glyph that uses one as a component (at any nesting depth), it creates a suffixed alternate (`.switch` by default) in which the bracket layers become the regular layers.
  - If the font has more than one bracket condition, each condition gets its own suffix (`.switch`, `.switch2`, `.switch3`…). You can run the script again after adding bracket layers: the alternates already made keep their suffix and their substitutions.
  - Options:
    - **Add feature code** writes the `condition` / `sub` code for the variable font into `rlig` and `rvrn`, keeping any other code those features already have.
    - **Add custom parameters to instances** adds *Rename Glyphs* to the static instances that fall inside a condition, and *Remove Glyphs* to all static instances.
    - **Open in a new tab** shows the new glyphs.
    - **Erase existing bracket layers** removes them from the original glyphs. They are kept where the font already had another glyph with the name of the alternate.
  - New alternates are colored purple (made from a glyph's own bracket layers) or blue (made because a component switches). A final report lists the conditions found, the glyphs created and any conditions that overlap only partly.

- **🖥️ New Tab with Glyphs containing Bracket Layers**
  - Opens a new tab with all the glyphs that have bracket layers, followed by the glyphs that use them as components (nested components included). Works on the whole font.

- **📄 Report Glyphs containing Bracket Layers**
  - Shows the same two lists, with their counts, in a text window. Works on the whole font.

### **Components**

- **🔁 Component Swapper (all masters)**
  - Asks for two glyph names and replaces one component with the other in all masters of the selected glyphs.

- **⛓️‍💥 Decompose Specific Components (all masters)**
  - Asks for a component name and decomposes only that component, and the components nested in it, in all masters of the selected glyphs. All other components are left alone.

### **Exports**

- **🎁 Trial Font Maker**
  - Exports trial versions of **all open fonts**. It works on a copy, so your files are not modified.
  - It adds a prefix (`TRIAL` by default) to the family name and to the instance names, keeps only the glyphs you list (basic A–Z, a–z, figures, period and comma by default), removes all features, classes and prefixes (leaving only an automatic `liga`), and exports every active instance to the folder you choose: static instances as OTF, variable font settings as TTF.

- **🔎 RST TypeInspector**
  - Exports the frontmost font and checks it in **RST TypeInspector**, Reset Type Studio's quality-control tool (FontSpector with the Type Network profile), with no need to export and drag the files by hand.
  - A window lets you choose what to export and check: the variable font, the static instances as OTF, the static instances as TTF, or any combination. For the static instances you can also turn *Remove Overlap* and *Autohint* on or off; they start as they are set in **File → Export**.
  - It exports every active instance to a temporary folder (`~/Library/Caches/RSTTypeInspector/tandas/`, where only the last five exports are kept), starts the inspector if it is not running and opens the browser with the results, each format in its own tab. The window stays open, so after fixing something one more click exports and checks again.
  - If Glyphs cannot export an instance, the reason is shown on the results page and in the Macro Panel.
  - The tool itself comes with the script, in the `TypeInspector` folder next to it: keep the two together. It is a web page that runs on your Mac (nothing is uploaded) and needs Python 3. The first time it starts it downloads the FontSpector engine (about 14 MB), so that first run needs an internet connection. The window and the results page are in English, with Spanish available: choose the language in the script window, or with the **EN | ES** switch on the page.
  - `TypeInspector` holds work by others: the engine is [FontSpector](https://github.com/fonttools/fontspector) (Apache 2.0), the Type Network checks are ported from [FontBakery](https://github.com/fonttools/fontbakery) (Apache 2.0) and the glyph drawings use [harfbuzzjs](https://github.com/harfbuzz/harfbuzzjs) (MIT).

### **Font Info**

- **📊 Copy Axis Coordinates to Location (Custom Parameter)**
  - Adds the *Axis Location* custom parameter to every master and every instance, filled with their current axis coordinates. A starting point when you need to set external axis values.
  - Variable font settings are skipped.

- **🪪 Set Font Info (Custom or Retail)**
  - Fills **Font Info** with the standard data of your foundry, so every file leaves with the same copyright, trademark, designer, manufacturer, license and Vendor ID. It works for any foundry: nothing in it is fixed to one.
  - A window asks if the font is a **custom font** or a **retail font**, and for the family name, the year, the version and the client (custom) or the designers (retail). Each one is written once and used in every text that names it. The window starts with what the font already has.
  - The window has three tabs, called as the tabs of Font Info: **Font**, **Masters** and **Exports**. Next to them it shows the complete result before you apply it, in sections (Font, Custom parameters, Vertical metrics, Masters, Exports) with the names in bold and the remarks in italics, such as the value the font has now when it is another. Opening a tab takes that text to its section.
  - The data of the foundry is asked in the same window: Designer URL, Manufacturer, Manufacturer URL, Vendor ID and License URL. It is remembered for the next fonts, so you write it only the first time (once in Glyphs 3 and once in Glyphs 4); the Designer URL and the License URL are remembered separately for custom and for retail fonts. Only the Manufacturer is required, and the License URL in a retail font; the other fields say `(none)` while they have nothing, and a field that says `(none)` is not added to the font.
  - In a custom font the copyright and the trademark belong to the client, the license is an in-house one with the client's name, and the License URL is optional. In a retail font they belong to the manufacturer, and the license points to your EULA at the License URL.
  - Inside the texts, the family name is written as the variable `{{{familyName}}}` (and the Designer URL and the Manufacturer URL as `{{{designerURL}}}` and `{{{manufacturerURL}}}`, if a text names them). Glyphs fills them in when it exports, so the trademark follows the family name if you change it later by hand. Only the variables that work in Glyphs 3 and in Glyphs 4 are used. In a variable font export with its own family name, the trademark carries that name.
  - It also sets these custom parameters of the font. Each one has a checkbox in the window, and only the checked ones are set; your choice is remembered for the next fonts:
    - `glyphOrder`: choose Basic, Extended or Full, and add Vietnamese and Cyrillic if the font has them. "Leave as it is" keeps the order the font has.
    - `fsType`: the embedding, Installable for custom and for retail fonts. It can be changed for each kind at the top of the script (`"embedding"` in `TEMPLATES`).
    - `unicodeRanges` and `codePageRanges`: calculated from the characters the font has.
    - `Family Alignment Zones`: taken from the Regular instance, or from the instance closest to it; from a master if the font has no instances.
    - `EditView Line Height`: the units per em.
    - `blueScale`: only when an alignment zone is bigger than 25 units, which is when the PostScript autohinter needs it. With smaller zones the checkbox is gray and nothing is set.
    - `Has WWS Names`, `Use Extension Kerning`, `Enforce Compatibility Check` and `Use Typo Metrics`: turned on.
  - With **Set the vertical metrics** on, it calculates them from the font and sets them in Font Info → Font, the same for all the masters (a master that has its own loses them, so that the ones of the font count):
    - `winAscent` and `winDescent`: the highest and the lowest point of the font, in all the masters.
    - `typoAscender` and `hheaAscender`: the top of Aacute in the master where it is highest (the boldest one).
    - `typoDescender` and `hheaDescender`: the lowest point of Ccedilla.
    - Those six are rounded up to the next multiple of 10.
    - `typoLineGap` and `hheaLineGap`: 0.
    - `strikeoutSize` and `underlineThickness`: the thickness of the horizontal bar of H in the Regular.
    - `strikeoutPosition`: a little above the middle of the x-height. `underlinePosition`: the underline ends where the descenders end, overshoot included.
    - Under the checkbox, the window reports what it measured: the highest and the lowest point (with the glyph and the master), the top of Aacute, the bottom of Ccedilla, the bar of H, and the x-height, descender and overshoot of the Regular. The result shows each value, and the one the font has now if it is another.
  - In the **Masters** tab, three checkboxes decide what every master gets in Font Info → Masters. All of it serves automatic hinting; nothing for manual hinting (`TTFStems`, `TTFZones`) is added or touched:
    - **Stems**: a vertical and a horizontal stem called H, measured on the H of each master. They are what the PostScript autohinter works with.
    - **Master Icon Glyph Name**: `a` for the masters that have none. A master that has its own keeps it.
    - **Axis Location**: the coordinates of the master, for the masters that have none. A master that maps to other values keeps them.
  - In the **Exports** tab, seven checkboxes decide what every export gets in Font Info → Exports. Each thing is added to the exports that do not have it; what an export already has stays, so file names and options written by hand are kept:
    - **fileName**: `{{{familyName}}} {{{name}}}`, which Glyphs fills in when it exports.
    - **Update Features**: turned on.
    - **Autohint**: turned on, so every static font is exported with automatic hinting (PostScript in OTF, TTFAutohint in TTF), whatever the export dialog says.
    - **TTFAutohint options**: the usual options for a text font, and the fallback stem width measured on the H of that export. An export with its own options keeps them; only its fallback stem width is measured again.
    - **Axis Location**: the place of the export on each axis, following the Axis Location of the masters.
    - **Style linking**: Bold is the bold of Regular, Italic the italic of Regular, Bold Italic both, and every other italic the italic of its upright. A link made by hand stays, unless it is broken: it points to a style that is not there, or it repeats the link of another export.
    - **Variable font names**: in the variable font export, the family name and the file name with `VF` at the end, and the Variable PostScript Name Prefix. The Variable Font Origin is not touched, and no variable font export is created if the font has none.
  - Only those fields and parameters are touched, and other languages of the same fields are removed. Units per Em is never changed: the script tells you if it is not 1000.
  - At the end a report lists what was changed, in the same sections.
  - **Reset Font Info…** leaves Font Info at zero, to start again: it takes away everything this script sets, whoever put it there (the fields of the Font tab, the glyph order, the custom parameters and the vertical metrics; the icon and the Axis Location of the masters; the file names, Update Features, Autohint, TTFAutohint options, Axis Location and style linking of the exports, and the names of the variable font), and opens the window again. The family name, the version, the units per em, the stems and every other parameter stay. It asks first, and it does not save the font: closing it without saving brings everything back.
  - The texts can be changed at the top of the script (`TEMPLATES`), and so can the glyph sets (`GLYPH_SETS`) and the glyphs the vertical metrics are measured on, the file name and the TTFAutohint options of the exports.

- **🖥️ Set TTFAutohint Options Automatically**
  - Adds the *TTFAutohint options* custom parameter to every active static instance, replacing the one already there.
  - A window lets you choose a preset (UI, Text or Display, for Sans or Serif), the hinting range, the hinting limit, the scripts and the TTFAutohint flags.
  - The *Fallback Stem Width* is calculated for each instance from its first vertical stem.

### **Guides**

- **📐 Perpendicular Guides**
  - Adds local guides to the current layer, depending on what is selected:
    - A segment (both of its nodes, or just its handles): a guide across the segment at its middle point.
    - Single nodes: a guide across the path at each node.
    - Two nodes that are not neighbours: a guide across the line between them, at its middle.
    - Components: a horizontal and a vertical guide through the center of each one. In italic masters the vertical guide follows the italic angle.
  - Guides that already exist are not added twice.

### **KernOn**

- **🧨 Delete KernOn / KernOff**
  - Deletes **all** kerning pairs in all masters (left to right, right to left and vertical) and clears the kerning groups of every glyph, to start kerning from scratch. Works on the whole font.

### **Layers**

- **🕳️ Delete '(empty)' Layers**
  - Deletes the non-master layers that have no name, in the whole font. Glyphs shows them as *(empty)* and they can break other scripts.

### **Metrics**

- **🔓 Decompose Metrics**
  - Converts metrics keys and formulas into plain numeric sidebearings and widths, then removes the keys (both glyph keys and layer keys).
  - Works on the selected glyphs, or on the whole font (after asking) if nothing is selected.

- **🔼 Space Superiors, Inferiors, Numerators and Denominators**
  - Sets the left and right metrics keys of the selected superiors, inferiors, numerators and denominators to 70% of their base glyph (e.g. `=one*0.7` for `onesuperior`, `one.numr` or `one.dnom`).
  - Glyphs built from auto-aligned components are left alone: they follow their component.
  - The factor can be changed at the top of the script (`FACTOR`).

### **Paths**

- **🔪 Auto Sharpen Rounded Corners**
  - Detects small rounded corners in the selected layers and converts them into sharp corners.
  - A rounded corner needs a straight line running into it on at least one side. Dots, round stroke endings and small arcs that are part of a curve are left alone.
  - Only corners whose two ends are within 40 units of the sharp point are converted. The distance can be changed at the top of the script (`MAX_DISTANCE_TO_CORNER`).

- **🎯 Sharpen Selected Rounded Corners**
  - Converts the selected rounded corners into sharp corners. Selecting two nodes or handles of a rounded corner is enough.

- **⚖️ Compatibility Check (Node Report)**
  - Reports, for each selected glyph, the paths, nodes (lines and curves) and handles of every master.
  - Compares the paths, nodes, components and anchors of all masters with the first one, and points to where the structure starts to differ.

- **🩹 Kink Fixer**
  - Fixes the interpolation kink of the selected smooth node: the other masters take the proportions the node has in the current layer, which is left as it is. Run it from the master where the node is right.
  - What you select is what moves in the other masters. The node slides between its two neighbours; a handle gets longer or shorter; with both handles selected, the two share the length they had.
  - A node only kinks when both its angle and its proportions change between masters. The script uses the same test as the *Show Kinks* plugin, so it fixes the nodes the plugin marks in yellow and leaves the rest alone: you can select the whole outline to fix all the kinks of the glyph.
  - Works on the glyph open in Edit view, in its masters and brace layers (from a bracket layer, in the bracket layers with the same rule). It follows the grid of the font and the *Ignore Kinks Along Axes* parameter of Show Kinks. Layers with different paths or nodes are left alone, and a message lists them.

- **📍 Nodes At Extremes (Italics)**
  - Adds the missing nodes at extremes, then removes the smooth curve nodes that are not at an extreme (the diagonal nodes left after slanting), keeping the shape as close as possible.
  - Inflection points and corner nodes are kept.
  - If curve nodes are selected, only those are considered for removal.

- **🔘 Node Duplicator (all Masters)**
  - Duplicates the selected nodes in all layers of the glyph. Layers with different paths or nodes are left alone, and a message lists them.

- **🔘 Node Duplicator (Current Layer)**
  - Duplicates the selected nodes in the current layer only.

- **🔘⭕️ Node Duplicator + 2 Handles (All Masters)**
  - Duplicates the selected nodes and adds two retracted handles between each node and its copy, so the shape does not change. It works on all layers of the glyph, like the Node Duplicator.

- **🧽 Delete Selection (all Masters)**
  - Deletes what is selected in the current layer from all masters of the glyph (and from its brace and bracket layers): nodes, handles, whole paths, components, anchors and corner components. It works like mekkablue's *Magic Remove* palette, as a script, so you can give it a keyboard shortcut.
  - Nodes are removed as the Delete key does: the path stays closed and Glyphs rebuilds the segment. Deleting a handle turns its segment into a line.
  - Works on the glyph open in Edit view. Layers with different paths, nodes or components only lose the selected anchors, and a message lists them. Backup layers and guides are left alone.

### **Smart Components**

- **🧠 Selected to Smart Components (all masters)**
  - Turns the glyphs used as components in the selected glyphs into smart glyphs: it adds one smart axis per font axis, from the lowest to the highest master value, and assigns the master layers to the poles.
  - The poles are the masters at the ends of the axes. With intermediate masters, Glyphs 3 interpolates in a straight line between the ends. Glyphs 4 would draw wrong shapes, so there the script stops and tells you.

- **🔢 Values for Smart Components (all masters)**
  - A window asks for one value per master and axis, and applies them to the smart components of the selected glyphs. Components that are not smart yet are converted first.

- **🤯 Smart to Normal Components (all masters)**
  - Removes the smart axes and pole assignments from the glyphs used as components in the selected glyphs, turning them back into normal components.

---

## Installation & Usage
1. Download or clone this repository.
2. In Glyphs, choose **Script → Open Scripts Folder** and place the scripts there.
3. Hold down the Option key and choose **Script → Reload Scripts**. The scripts now appear in the **Script** menu.

Requirements:
- Glyphs 3 or Glyphs 4.
- The scripts that open a window need the **Vanilla** module: install it from **Window → Plugin Manager → Modules**.

## Contributions & Feedback
- Found a bug? Have an idea for a new feature?
- Open an issue, or propose the change as a Pull Request to this repository.

## Acknowledgements
- Thanks to Peter Nowell for teaching me Python for Glyphs
- In some scripts I used the help of AI, especially for Vanilla stuff (sorry Peter)

## License
Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.

These scripts are free to use, but they are not open source:

- You may install and use them free of charge, for personal and commercial work. The fonts you make with them are entirely yours.
- You may share complete, unmodified copies free of charge, as long as the license is included.
- You may not modify them, copy their code into other software, or sell them.

The full terms are in [LICENSE.txt](LICENSE.txt).

The `Exports/TypeInspector` folder also holds work by others, which keeps its own license: the checks ported from FontBakery and the texts taken from FontSpector are under Apache 2.0 ([LICENSE-Apache-2.0.txt](Exports/TypeInspector/LICENSE-Apache-2.0.txt)), and harfbuzzjs is under MIT.
