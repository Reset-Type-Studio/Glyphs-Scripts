# MenuTitle: 🧠 Selected to Smart Components (all masters)
# -*- coding: utf-8 -*-
# Version: 1.4
# Description: Converts the components of the selected glyphs into smart components based on font master axes.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, GSAxis, GSSmartComponentAxis, Message

IS_GLYPHS_4 = Glyphs.versionNumber >= 4  # Glyphs 4 stores smart axes and poles in a different way

def get_smart_axes(glyph):
    """Returns the smart component axes of a glyph."""
    axes = glyph.axes if IS_GLYPHS_4 else glyph.smartComponentAxes
    return [axes[i] for i in range(len(axes))]  # In Glyphs 3, looping over it fails when there are none

def read_design_space(font):
    """Returns the range of each axis on which the masters differ, and the masters that sit at the ends of all of them."""
    ranges = {}
    for i in range(len(font.axes)):
        values = [master.axes[i] for master in font.masters]
        if min(values) < max(values):
            ranges[i] = (min(values), max(values))
    corner_masters = [master for master in font.masters if all(master.axes[i] in ranges[i] for i in ranges)]
    return ranges, corner_masters

def find_design_space_problem(font):
    """Returns the reason why the masters cannot be used as smart component poles, or None if they can."""
    ranges, corner_masters = read_design_space(font)
    if not ranges:
        return "The font needs at least two masters with different axis values."
    for i, (bottom, top) in ranges.items():
        if {master.axes[i] for master in corner_masters} != {bottom, top}:
            return f"There are no masters at both ends of the {font.axes[i].name} axis that are also at the ends of the other axes."
    if IS_GLYPHS_4 and len(corner_masters) < len(font.masters):
        middle_masters = [master.name for master in font.masters if master not in corner_masters]
        return f"Glyphs 4 draws wrong shapes when a smart component has intermediate masters ({', '.join(middle_masters)})."
    return None

def create_smart_axes(font, glyph):
    """Adds the font axes to a glyph as smart component axes, with the masters at the ends as poles."""
    ranges, corner_masters = read_design_space(font)
    smart_axis_ids = {}
    for i, (bottom, top) in ranges.items():
        new_axis = GSAxis() if IS_GLYPHS_4 else GSSmartComponentAxis()
        new_axis.name = font.axes[i].name
        if IS_GLYPHS_4:
            new_axis.axisTag = font.axes[i].axisTag
            new_axis.setDefaultValue_(bottom)
            glyph.axes.append(new_axis)
        else:
            new_axis.bottomValue = bottom
            new_axis.topValue = top
            glyph.smartComponentAxes.append(new_axis)
        smart_axis_ids[i] = get_smart_axes(glyph)[-1].id

    # Intermediate masters get no pole: a layer with a pole on only some of the axes distorts the result
    for master in corner_masters:
        layer = glyph.layers[master.id]
        if IS_GLYPHS_4:
            coordinates = {smart_axis_ids[i]: float(master.axes[i]) for i in ranges if master.axes[i] != ranges[i][0]}
            if coordinates:
                layer.attributes["coordinates"] = coordinates
        else:
            for i, (bottom, top) in ranges.items():
                layer.smartComponentPoleMapping[smart_axis_ids[i]] = 1 if master.axes[i] == bottom else 2

def collect_component_names(selected_layers):
    """Collects unique component names from the selected glyphs, in order."""
    return list(dict.fromkeys(component.name for layer in selected_layers for component in layer.components))

def main():
    font = Glyphs.font
    if not font:
        Message("Please open a font first.", "No font open")
        return

    selected_layers = [layer for layer in font.selectedLayers or [] if layer.components]

    if not selected_layers:
        Message("Please select one or more glyphs that contain components.", "No components found")
        return

    component_names = collect_component_names(selected_layers)
    missing_names = [name for name in component_names if not font.glyphs[name]]
    if missing_names:
        print(f"⚠️ Skipped, not in the font: {', '.join(missing_names)}.")

    # Components that are not smart yet
    new_names = [name for name in component_names if name not in missing_names and not get_smart_axes(font.glyphs[name])]

    if not new_names:
        print("⚠️ No new smart components to create.")
        return

    problem = find_design_space_problem(font)
    if problem:
        Message(problem, "Smart components not created")
        return

    for name in new_names:
        create_smart_axes(font, font.glyphs[name])

    print(f"✅ Now smart components: {', '.join(new_names)}.")
    Glyphs.redraw()

# Run the script
main()
