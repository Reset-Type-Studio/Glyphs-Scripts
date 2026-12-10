# MenuTitle: ⛓️‍💥 Decompose Specific Components (all masters)
# -*- coding: utf-8 -*-
# Version: 1.5
# Description: Decomposes only the specified component (and nested components) in all masters.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

import objc
from GlyphsApp import Glyphs, GSComponent
from vanilla import Window, EditText, Button, TextBox

class SmartDecomposeComponentsUI:
    """Vanilla UI for decomposing a selected component and its nested components inside the glyph."""

    def __init__(self):
        self.w = Window((320, 180), "Decompose Specific Components", minSize=(320, 180), maxSize=(320, 180))

        # UI Elements
        self.w.label = TextBox((10, 10, -10, 20), "Component to Decompose:")
        self.w.component_input = EditText((10, 30, -10, 20), placeholder="Enter component name")

        self.w.decompose_button = Button((10, 70, -10, 30), "Decompose Component", callback=self.decompose_callback)
        self.w.status_message = TextBox((10, 110, -10, 20), "Status: Ready", sizeStyle="small")

        self.w.open()
        self.w.makeKey()  # Ensures the window stays on top

    def decompose_with_nested(self, layer, component):
        """Decomposes a component, and then the components that came out of it, at any depth."""
        shapes_before = list(layer.shapes)
        ids_before = {objc.pyobjc_id(shape) for shape in shapes_before}
        layer.decomposeComponent_(component)
        for shape in list(layer.shapes):
            if isinstance(shape, GSComponent) and objc.pyobjc_id(shape) not in ids_before:
                self.decompose_with_nested(layer, shape)

    def decompose_smart(self, font, component_to_decompose):
        """Decomposes the specified component and its nested components inside the glyph, keeping all others intact."""
        if not font:
            self.w.status_message.set("⚠️ No font open")
            print("Error: No font open.")
            return

        selected_glyphs = {layer.parent for layer in font.selectedLayers}
        if not selected_glyphs:
            self.w.status_message.set("⚠️ No glyphs selected")
            print("Error: No glyphs selected.")
            return

        # Collect all component names in the font
        all_components = {comp.name for glyph in font.glyphs for layer in glyph.layers for comp in layer.components}

        if component_to_decompose not in all_components:
            self.w.status_message.set(f"❌ '{component_to_decompose}' not found")
            print(f"Error: Component '{component_to_decompose}' does not exist in the font.")
            return

        found = False
        for thisMaster in font.masters:
            for thisGlyph in selected_glyphs:
                thisLayer = thisGlyph.layers[thisMaster.id]
                for thisComponent in list(thisLayer.components):
                    if thisComponent.name == component_to_decompose:
                        self.decompose_with_nested(thisLayer, thisComponent)
                        found = True
                        print(f"✔ Decomposed '{component_to_decompose}' in '{thisGlyph.name}' ({thisMaster.name})")

        if found:
            Glyphs.redraw()
            self.w.status_message.set("✅ Smart Decomposition completed!")
            print(f"✔ Successfully decomposed '{component_to_decompose}' and its nested components.")
            self.w.close()  
        else:
            self.w.status_message.set("❌ No matching components found")
            print(f"Warning: Component '{component_to_decompose}' was not found in selected glyphs.")

    def decompose_callback(self, sender):
        """Callback function to execute smart decomposition on button press."""
        component_to_decompose = self.w.component_input.get().strip()
        self.decompose_smart(Glyphs.font, component_to_decompose)

# Run the UI
SmartDecomposeComponentsUI()
