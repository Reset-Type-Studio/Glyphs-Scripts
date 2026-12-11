# MenuTitle: 🧽 Delete Selection (all Masters)
# -*- coding: utf-8 -*-
# Version: 1.0
# Description: Deletes the selected nodes, handles, paths, components, anchors and corner components in all Masters
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, Message, GSPath, GSComponent, OFFCURVE

STR_TITLE = "Delete Selection (all Masters)"


# =============================
# Reading the layer
# =============================

def layerStructure(thisLayer):
    """Return the shapes of a layer (node types of each path, name of each component), to compare layers."""
    listStructure = []
    for thisShape in thisLayer.shapes:
        if isinstance(thisShape, GSPath):
            listStructure.append((bool(thisShape.closed), tuple(thisNode.type for thisNode in thisShape.nodes)))
        elif isinstance(thisShape, GSComponent):
            listStructure.append(("component", thisShape.componentName))
        else:
            listStructure.append((thisShape.className(),))
    return listStructure


def nodeAddress(thisNode):
    """Return a node as (shape index, node index), or None if it is not a node of a path."""
    try:
        thisPath = thisNode.parent
        thisLayer = thisPath.parent
        return (list(thisLayer.shapes).index(thisPath), list(thisPath.nodes).index(thisNode))
    except Exception:
        return None  # Also a node that was deleted


def hintKey(thisHint):
    """Return what identifies a hint attached to nodes (corner, cap, segment…) in any layer, or None."""
    listNodes = [thisHint.originNode, thisHint.targetNode, thisHint.otherNode1, thisHint.otherNode2]
    listAddresses = [nodeAddress(thisNode) if thisNode is not None else None for thisNode in listNodes]
    if listAddresses[0] is None:
        return None  # Not attached to a node: its place in other layers is unknown
    return (thisHint.type, thisHint.name, tuple(listAddresses))


def collectSelection(thisLayer):
    """Return the selected items of a layer as indexes and names, so they can be found in other layers."""
    dictSelection = {
        "shapes": [],   # indexes of the whole shapes to delete (components and fully selected paths)
        "nodes": [],    # (shape index, node index) of the on-curve nodes to delete
        "handles": [],  # (shape index, node index) of the handles whose segment becomes a line
        "anchors": [],  # anchor names
        "hints": [],    # hint keys
    }
    for shapeIndex, thisShape in enumerate(thisLayer.shapes):
        if not isinstance(thisShape, GSPath):
            if thisShape.selected:
                dictSelection["shapes"].append(shapeIndex)
            continue
        listNodes = list(thisShape.nodes)
        listSelected = [thisNode.selected for thisNode in listNodes]
        if not any(listSelected):
            continue
        if all(listSelected):
            dictSelection["shapes"].append(shapeIndex)
            continue
        intCount = len(listNodes)
        for nodeIndex, thisNode in enumerate(listNodes):
            if not listSelected[nodeIndex]:
                continue
            if thisNode.type != OFFCURVE:
                dictSelection["nodes"].append((shapeIndex, nodeIndex))
                continue
            # A handle next to a selected node goes away with its node
            boolNodeSelected = False
            for neighbourIndex in (nodeIndex - 1, nodeIndex + 1):
                if not thisShape.closed and not 0 <= neighbourIndex < intCount:
                    continue
                neighbourIndex %= intCount
                if listNodes[neighbourIndex].type != OFFCURVE and listSelected[neighbourIndex]:
                    boolNodeSelected = True
            if not boolNodeSelected:
                dictSelection["handles"].append((shapeIndex, nodeIndex))

    dictSelection["anchors"] = [thisAnchor.name for thisAnchor in thisLayer.anchors if thisAnchor.selected]
    for thisHint in thisLayer.hints:
        if thisHint.selected:
            key = hintKey(thisHint)
            if key is not None:
                dictSelection["hints"].append(key)
    return dictSelection


# =============================
# Deleting
# =============================

def deleteInLayer(thisLayer, dictSelection, boolSameStructure):
    """Delete the items of dictSelection in a layer. Without the same structure, only the anchors go."""
    for anchorName in dictSelection["anchors"]:
        if thisLayer.anchors[anchorName]:
            thisLayer.removeAnchorWithName_(anchorName)
    if not boolSameStructure:
        return

    # Find every item first: deleting moves the indexes
    listShapes = list(thisLayer.shapes)
    listRemoveShapes = [listShapes[shapeIndex] for shapeIndex in dictSelection["shapes"]]
    listRemoveNodes = [listShapes[shapeIndex].nodes[nodeIndex] for shapeIndex, nodeIndex in sorted(dictSelection["nodes"], reverse=True)]
    listRemoveHandles = [listShapes[shapeIndex].nodes[nodeIndex] for shapeIndex, nodeIndex in sorted(dictSelection["handles"], reverse=True)]
    listAttachedHints = [thisHint for thisHint in thisLayer.hints if hintKey(thisHint) is not None]
    listRemoveHints = [thisHint for thisHint in listAttachedHints if hintKey(thisHint) in dictSelection["hints"]]

    for thisHint in listRemoveHints:
        thisLayer.removeHint_(thisHint)

    # Nodes first, then the handles that are still there. Glyphs rebuilds the segment, as the Delete key does
    for thisNode in listRemoveNodes + listRemoveHandles:
        thisPath = thisNode.parent
        if thisPath is None or thisNode not in list(thisPath.nodes):
            continue  # Already gone with a neighbour
        thisPath.removeNodeCheckKeepShape_normalizeHandles_(thisNode, True)
        if len(thisPath.nodes) == 0 and thisPath not in listRemoveShapes:
            listRemoveShapes.append(thisPath)

    for thisShape in listRemoveShapes:
        thisLayer.removeShape_(thisShape)

    # A corner component cannot stay without its node
    for thisHint in listAttachedHints:
        if thisHint not in listRemoveHints and hintKey(thisHint) is None:
            thisLayer.removeHint_(thisHint)


# =============================
# Main Execution
# =============================

def executeMainScript():
    """Delete the selection of the current layer in all the masters of its glyph."""
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font and try again.", STR_TITLE)
        return

    listLayers = thisFont.selectedLayers
    if not thisFont.currentTab or not listLayers or len(listLayers) != 1:
        Message("Open one glyph in Edit view and select what you want to delete.", STR_TITLE)
        return
    activeLayer = listLayers[0]
    thisGlyph = activeLayer.parent

    dictSelection = collectSelection(activeLayer)
    if not any(dictSelection.values()):
        Message("Select nodes, handles, paths, components, anchors or corner components.", STR_TITLE)
        return
    boolNeedsStructure = any(dictSelection[key] for key in ("shapes", "nodes", "handles", "hints"))

    # The current layer, plus the master, brace and bracket layers. Backup layers are left alone
    activeStructure = layerStructure(activeLayer)
    listTargets = []
    listSkipped = []
    for thisLayer in thisGlyph.layers:
        if thisLayer != activeLayer and not (thisLayer.isMasterLayer or thisLayer.isSpecialLayer):
            continue
        boolSameStructure = layerStructure(thisLayer) == activeStructure
        if boolNeedsStructure and not boolSameStructure:
            # With other paths or nodes, the same index would be a different item
            listSkipped.append(thisLayer)
        listTargets.append((thisLayer, boolSameStructure))

    # One undo step for all the layers
    thisGlyph.beginUndo()
    try:
        for thisLayer, boolSameStructure in listTargets:
            deleteInLayer(thisLayer, dictSelection, boolSameStructure)
        activeLayer.clearSelection()
    finally:
        thisGlyph.endUndo()
    Glyphs.redraw()

    # The layers that were the same before should still be the same
    listChanged = [thisLayer for thisLayer, boolSameStructure in listTargets if boolSameStructure]
    newStructure = layerStructure(activeLayer)
    listDifferent = [thisLayer for thisLayer in listChanged if layerStructure(thisLayer) != newStructure]

    listMessage = []
    if listSkipped:
        listMessage.append(
            "These layers have different paths, nodes or components, so only the anchors were deleted in them:\n\n"
            + "\n".join(str(thisLayer.name) for thisLayer in listSkipped)
        )
    if listDifferent:
        listMessage.append(
            "Glyphs rebuilt the outline differently in these layers, please check them:\n\n"
            + "\n".join(str(thisLayer.name) for thisLayer in listDifferent)
        )
    if listMessage:
        Message("\n\n".join(listMessage), STR_TITLE)


executeMainScript()
