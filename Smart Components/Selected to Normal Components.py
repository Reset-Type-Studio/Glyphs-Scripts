# MenuTitle: 🤯 Smart to Normal Components (all masters)
# -*- coding: utf-8 -*-
# Version: 1.4
# Description: Converts the smart components of the selected glyphs back to normal components.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, Message

IS_GLYPHS_4 = Glyphs.versionNumber >= 4  # Glyphs 4 stores smart axes and poles in a different way

def get_smart_axes(glyph):
    """Returns the smart component axes of a glyph."""
    axes = glyph.axes if IS_GLYPHS_4 else glyph.smartComponentAxes
    return [axes[i] for i in range(len(axes))]  # In Glyphs 3, looping over it fails when there are none

def find_smart_components(font, selected_layers):
    """Finds all smart components in the selected glyphs."""
    smart_components = []
    for layer in selected_layers:
        for component in layer.components:
            component_glyph = font.glyphs[component.name]
            if component_glyph and component.name not in smart_components and get_smart_axes(component_glyph):
                smart_components.append(component.name)
    return smart_components

def remove_smart_axes(glyph):
    """Removes the smart component axes of a glyph and the poles of its layers."""
    axis_ids = [axis.id for axis in get_smart_axes(glyph)]
    if not IS_GLYPHS_4:
        glyph.smartComponentAxes = []
        for layer in glyph.layers:
            layer.setPartSelection_(None)
        return

    glyph.axes = []
    for layer in glyph.layers:
        coordinates = layer.attributes["coordinates"]
        if not coordinates:
            continue
        # Intermediate layers keep their position on the font axes
        font_coordinates = {axis_id: coordinates[axis_id] for axis_id in coordinates.keys() if axis_id not in axis_ids}
        if font_coordinates:
            layer.attributes["coordinates"] = font_coordinates
        else:
            del layer.attributes["coordinates"]

def remove_smart_values(font, smart_components):
    """Removes the values that the components in the font still have for the removed axes."""
    for glyph in font.glyphs:
        for layer in glyph.layers:
            for component in layer.components:
                if component.name in smart_components and component.pieceSettings():
                    component.setPieceSettings_(None)

def main():
    font = Glyphs.font
    if not font:
        Message("Please open a font first.", "No font open")
        return

    selected_layers = [layer for layer in font.selectedLayers or [] if layer.components]

    if not selected_layers:
        Message("Please select one or more glyphs that contain components.", "No components found")
        return

    smart_components = find_smart_components(font, selected_layers)

    if not smart_components:
        print("⚠️ No smart components found in selected glyphs.")
        return

    for name in smart_components:
        remove_smart_axes(font.glyphs[name])
    remove_smart_values(font, smart_components)

    print(f"✅ {len(smart_components)} smart components have been converted to normal components: {', '.join(smart_components)}.")
    Glyphs.redraw()


# Run the script
main()
