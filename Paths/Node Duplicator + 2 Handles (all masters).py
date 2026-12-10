# MenuTitle: 🔘⭕️ Node Duplicator + 2 Handles (All Masters)
# -*- coding: utf-8 -*-
# Version: 1.2
# Description: Duplicates selected nodes and adds overlaped handles without altering the shape in all Masters
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import *


def selectedNodeIndexes(thisLayer):
    """Return the selected on-curve nodes of a layer as a list of (path index, node index)."""
    return [
        (pathIndex, nodeIndex)
        for pathIndex, thisPath in enumerate(thisLayer.paths)
        for nodeIndex, thisNode in enumerate(thisPath.nodes)
        if thisNode.selected and thisNode.type != OFFCURVE
    ]


def pathStructure(thisLayer):
    """Return the node types of every path, to compare layers."""
    return [[thisNode.type for thisNode in thisPath.nodes] for thisPath in thisLayer.paths]


def duplicateNodeWithHandles(thisPath, nodeIndex):
    """Insert a copy of the node after it, joined by a curve with both handles on the node."""
    thisNode = thisPath.nodes[nodeIndex]

    newNode = thisNode.copy()
    newNode.type = CURVE  # or LINE, if no curve is wanted

    # In order: OFFCURVE - OFFCURVE - CURVE
    for offset in (1, 2):
        newHandle = GSNode()
        newHandle.type = OFFCURVE
        newHandle.position = thisNode.position
        thisPath.nodes.insert(nodeIndex + offset, newHandle)
    thisPath.nodes.insert(nodeIndex + 3, newNode)


def main():
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font first.", "No font open")
        return

    changedGlyphs = False
    skippedLayers = []
    for activeLayer in thisFont.selectedLayers or []:
        # Each glyph uses its own selection
        nodeIndexes = selectedNodeIndexes(activeLayer)
        if not nodeIndexes:
            continue
        changedGlyphs = True
        thisGlyph = activeLayer.parent
        activeStructure = pathStructure(activeLayer)
        for thisLayer in thisGlyph.layers:
            # In a layer with other paths or nodes, the same index would be a different node
            if pathStructure(thisLayer) != activeStructure:
                if thisLayer.isMasterLayer or thisLayer.isSpecialLayer:
                    skippedLayers.append(f"{thisGlyph.name}: {thisLayer.name}")
                continue
            for pathIndex, nodeIndex in reversed(nodeIndexes):  # In reverse, so that the indexes stay valid
                duplicateNodeWithHandles(thisLayer.paths[pathIndex], nodeIndex)

    if not changedGlyphs:
        Message("Please select one or more nodes to duplicate.", "No nodes selected")
        return

    Glyphs.redraw()
    if skippedLayers:
        Message("These layers have different paths or nodes and were not changed:\n\n" + "\n".join(skippedLayers), "Some layers were skipped")


main()
