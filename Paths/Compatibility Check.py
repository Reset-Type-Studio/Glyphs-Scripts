# MenuTitle: ⚖️ Compatibility Check (Node Report)
# -*- coding: utf-8 -*-
# Version: 1.3
# Description: Reports node and handle counts per master for selected glyphs. Highlights differences in paths, nodes, components and anchors between masters.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import *
import vanilla

# ----------------------------
# Utility
# ----------------------------

def compare_path_nodes(ref_path, test_path):
    ref_nodes = list(ref_path.nodes)
    test_nodes = list(test_path.nodes)
    max_len = max(len(ref_nodes), len(test_nodes))

    for i in range(max_len):
        if i >= len(ref_nodes):
            return i, None, test_nodes[i].type
        if i >= len(test_nodes):
            return i, ref_nodes[i].type, None
        if ref_nodes[i].type != test_nodes[i].type:
            return i, ref_nodes[i].type, test_nodes[i].type
    return None  # No differences


def nodeTypeName(t):
    if t is None:
        return "—"
    if t == LINE:
        return "LINE"
    if t == CURVE:
        return "CURVE"
    if t == QCURVE:
        return "QCURVE"
    if t == OFFCURVE:
        return "OFFCURVE"
    return str(t)


def describe_shape(shape):
    return f"component {shape.componentName}" if isinstance(shape, GSComponent) else "path"


def compare_layers(ref_layer, layer):
    """Return the differences between a layer and the reference layer, as lines of text."""
    differences = []

    # Paths
    ref_paths, paths = list(ref_layer.paths), list(layer.paths)
    if len(ref_paths) != len(paths):
        differences.append(f"Paths: Expected {len(ref_paths)}, Found {len(paths)}")
    for i, (ref_path, path) in enumerate(zip(ref_paths, paths)):
        mismatch = compare_path_nodes(ref_path, path)
        if mismatch:
            ref_off = sum(1 for n in ref_path.nodes if n.type == OFFCURVE)
            test_off = sum(1 for n in path.nodes if n.type == OFFCURVE)
            index, expected_type, found_type = mismatch
            differences.append(
                f"Path #{i + 1} mismatch (nodes, handles) → "
                f"Expected ({len(ref_path.nodes) - ref_off}, {ref_off}), "
                f"Found ({len(path.nodes) - test_off}, {test_off})"
            )
            differences.append(
                f"First difference at point #{index + 1}: "
                f"Expected {nodeTypeName(expected_type)}, "
                f"Found {nodeTypeName(found_type)}"
            )
        if bool(ref_path.closed) != bool(path.closed):
            differences.append(
                f"Path #{i + 1}: Expected {'closed' if ref_path.closed else 'open'}, "
                f"Found {'closed' if path.closed else 'open'}"
            )

    # Components
    ref_components = [c.componentName for c in ref_layer.components]
    components = [c.componentName for c in layer.components]
    if ref_components != components:
        differences.append(
            f"Components: Expected {', '.join(ref_components) or 'none'}, "
            f"Found {', '.join(components) or 'none'}"
        )

    # Order of paths and components, only when everything else matches
    if not differences:
        ref_order = [describe_shape(shape) for shape in ref_layer.shapes]
        order = [describe_shape(shape) for shape in layer.shapes]
        if ref_order != order:
            differences.append(f"Shape order: Expected {', '.join(ref_order)}, Found {', '.join(order)}")

    # Anchors
    ref_anchors = {a.name for a in ref_layer.anchors}
    anchors = {a.name for a in layer.anchors}
    if ref_anchors - anchors:
        differences.append(f"Anchors missing: {', '.join(sorted(ref_anchors - anchors))}")
    if anchors - ref_anchors:
        differences.append(f"Anchors not in the reference master: {', '.join(sorted(anchors - ref_anchors))}")

    return differences


# ----------------------------
# UI
# ----------------------------

class CompatibilityReportWindow(object):
    def __init__(self, text):
        self.w = vanilla.FloatingWindow(
            (500, 500),
            "Compatibility Check – Node Report"
        )

        self.w.report = vanilla.TextEditor(
            (10, 10, -10, -10),
            text,
            readOnly=True
        )

        self.w.open()


# ----------------------------
# Report logic
# ----------------------------

class CompatibilityReporter(object):
    def __init__(self):
        self.lines = []

    def write(self, text=""):
        self.lines.append(text)

    def run(self):
        Glyphs.clearLog()
        font = Glyphs.font

        if not font:
            Message("Please open a font first.", "No font open")
            return

        # Each glyph once, in the order of the selection
        glyph_names = list(dict.fromkeys(l.parent.name for l in font.selectedLayers or [] if l.parent))
        if not glyph_names:
            Message("Please select one or more glyphs.", "No glyph selected")
            return
        glyphs_to_check = [font.glyphs[name] for name in glyph_names]

        for glyph in glyphs_to_check:
            glyph_is_compatible = True

            self.write(f"🔠 Glyph: {glyph.name}")

            reference_master = font.masters[0]
            reference_layer = glyph.layers[reference_master.id]

            # Per master report
            for master in font.masters:
                layer = glyph.layers[master.id]
                self.write(f"\n    ⭕️ Master: {master.name}")
                self.write(f"     • Paths: {len(layer.paths)}")
                if layer.components:
                    self.write(f"     • Components: {', '.join(c.componentName for c in layer.components)}")

                for path in layer.paths:
                    oncurves = [n for n in path.nodes if n.type != OFFCURVE]
                    offcurves = [n for n in path.nodes if n.type == OFFCURVE]

                    n_lines = sum(1 for n in oncurves if n.type == LINE)
                    n_curves = sum(1 for n in oncurves if n.type in (CURVE, QCURVE))

                    self.write(f"     • Nodes: {len(oncurves)} (Lines: {n_lines} · Curves: {n_curves})")
                    self.write(f"     • Handles: {len(offcurves)}")
                    self.write(f"     • Total Points: {len(path.nodes)}")

            # Compare against reference
            for master in font.masters[1:]:
                layer = glyph.layers[master.id]

                differences = compare_layers(reference_layer, layer)
                if differences:
                    glyph_is_compatible = False
                    self.write(f"\n  ⚠️ Incompatibility in master '{master.name}':")
                    for difference in differences:
                        self.write(f"     • {difference}")

            self.write("\n")
            self.write("-" * 100)
            if not glyph_is_compatible:
                self.write("  ❌ The masters are not compatible.")
            elif not glyph.mastersCompatible:
                self.write("  ⚠️ The masters match, but Glyphs finds the glyph incompatible: check its intermediate and bracket layers.")
            else:
                self.write("  ✅ All masters are fully compatible with the reference master.")
            self.write()

        CompatibilityReportWindow("\n".join(self.lines))


# ----------------------------
# Run
# ----------------------------

CompatibilityReporter().run()
