# MenuTitle: 🔘 Node Duplicator (Current Layer)
# -*- coding: utf-8 -*-
# Version: 1.4
# Description: Duplicates selected nodes in Current Layer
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


def duplicateNode(thisPath, nodeIndex):
    """Insert a copy of the node after it, joined by a line."""
    newNode = thisPath.nodes[nodeIndex].copy()
    newNode.type = LINE
    thisPath.nodes.insert(nodeIndex + 1, newNode)


def main():
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font first.", "No font open")
        return

    thisLayer = thisFont.selectedLayers[0] if thisFont.selectedLayers else None  # Active layer
    nodeIndexes = selectedNodeIndexes(thisLayer) if thisLayer else []
    if not nodeIndexes:
        Message("Please select one or more nodes to duplicate.", "No nodes selected")
        return

    for pathIndex, nodeIndex in reversed(nodeIndexes):  # In reverse, so that the indexes stay valid
        duplicateNode(thisLayer.paths[pathIndex], nodeIndex)

    Glyphs.redraw()


main()
