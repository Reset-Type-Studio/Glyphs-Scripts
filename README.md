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

### **Font Info**

- **📊 Copy Axis Coordinates to Location (Custom Parameter)**
  - Adds the *Axis Location* custom parameter to every master and every instance, filled with their current axis coordinates. A starting point when you need to set external axis values.
  - Variable font settings are skipped.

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
