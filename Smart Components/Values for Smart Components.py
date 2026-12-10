# MenuTitle: 🔢 Values for Smart Components (all masters)
# -*- coding: utf-8 -*-
# Version: 1.5
# Description: Assigns values to smart components in selected glyphs for all axes and masters.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, GSAxis, GSSmartComponentAxis, Message
import vanilla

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

class SmartComponentAxesUI:
    """UI for setting axis values in smart components for selected glyphs across all masters."""

    def __init__(self, font):
        self.font = font
        self.axes = font.axes  # Get all axes in the font
        self.master_count = len(self.font.masters)
        self.axis_count = len(self.axes)

        window_height = 80 + (self.master_count * self.axis_count * 37)  # Dynamic window height

        self.w = vanilla.FloatingWindow((260, window_height), "Smart Component Axes Values", minSize=(260, 400), maxSize=(350, 1000))

        self.input_fields = {}

        y_offset = 15  # Y position tracking
        for i, master in enumerate(self.font.masters):
            # Master Label
            setattr(self.w, f"textLabel_master_{i}", vanilla.TextBox((10, y_offset, 240, 17), f"—— Master: {master.name}"))
            y_offset += 20  # Space between the master name and its first axis

            self.input_fields[master.id] = {}
            for j, axis in enumerate(self.axes):
                setattr(self.w, f"textLabel_{i}_{j}", vanilla.TextBox((10, y_offset, 80, 17), f"{axis.name}:"))
                self.input_fields[master.id][axis.name] = vanilla.EditText((100, y_offset - 2, 120, 22))
                setattr(self.w, f"inputField_{i}_{j}", self.input_fields[master.id][axis.name])
                y_offset += 25  # Normal space between axes

            y_offset += 10  # ✅ Adds extra spacing before the next master

        # Create "OK" and "Cancel" buttons
        self.w.okButton = vanilla.Button((10, -35, 85, 0), "OK", callback=self.ok_button_callback)
        self.w.cancelButton = vanilla.Button((100, -35, 85, 0), "Cancel", callback=self.cancel_button_callback)

        self.w.setDefaultButton(self.w.okButton)
        self.w.open()

    def collect_master_axis_values(self):
        """Collects and validates axis values from the UI."""
        master_axis_values = {}
        for master in self.font.masters:
            master_axis_values[master.id] = {}
            for axis in self.axes:
                try:
                    value = float(self.input_fields[master.id][axis.name].get())
                    master_axis_values[master.id][axis.name] = value
                except ValueError:
                    Message(f"Please enter a valid number for {axis.name} in {master.name}.", "Value missing")
                    return None
        return master_axis_values

    def apply_smart_component_values(self, master_axis_values):
        """Processes selected glyphs and assigns smart component axis values."""
        font = self.font
        selected_layers = [layer for layer in font.selectedLayers or [] if layer.components]

        if not selected_layers:
            Message("Please select one or more glyphs that contain components.", "No components found")
            return

        # Collect component names in selected glyphs
        component_names = {component.name for layer in selected_layers for component in layer.components}
        missing_names = {name for name in component_names if not font.glyphs[name]}
        if missing_names:
            print(f"⚠️ Skipped, not in the font: {', '.join(sorted(missing_names))}.")
            component_names -= missing_names

        # Convert the components that are not smart components yet
        new_names = [name for name in component_names if not get_smart_axes(font.glyphs[name])]
        if new_names:
            problem = find_design_space_problem(font)
            if problem:
                Message(problem, "Smart components not created")
                return
            for name in new_names:
                create_smart_axes(font, font.glyphs[name])

        # Assign smart component values for all axes, in every master of the selected glyphs
        processed_glyphs = list(dict.fromkeys(layer.parent.name for layer in selected_layers))
        for glyph_name in processed_glyphs:
            for master in font.masters:
                for component in font.glyphs[glyph_name].layers[master.id].components:
                    if component.name not in component_names:
                        continue
                    for axis in get_smart_axes(font.glyphs[component.name]):
                        if axis.name in master_axis_values[master.id]:
                            component.smartComponentValues[axis.id] = master_axis_values[master.id][axis.name]

        # Update the UI
        Glyphs.redraw()
        print(f"✅ {', '.join(processed_glyphs)} now have smart components with specific values for all axes and masters.")

    def ok_button_callback(self, sender):
        """Handles OK button click: validates input and applies axis values."""
        master_axis_values = self.collect_master_axis_values()
        if master_axis_values:
            self.w.close()
            self.apply_smart_component_values(master_axis_values)

    def cancel_button_callback(self, sender):
        """Closes the UI without applying changes."""
        self.w.close()

# Run the UI
if __name__ == "__main__":
    if Glyphs.font:
        SmartComponentAxesUI(Glyphs.font)
    else:
        Message("Please open a font first.", "No font open")

