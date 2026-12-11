# MenuTitle: 🩹 Kink Fixer
# -*- coding: utf-8 -*-
# Version: 1.0
# Description: Fixes the interpolation kink of the selected smooth nodes, giving the other masters the proportions of the current layer
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

import math
from GlyphsApp import Glyphs, Message, GSPath, GSComponent, OFFCURVE
from Foundation import NSPoint

STR_TITLE = "Kink Fixer"

# A smooth node kinks when both its angle and its proportions change between masters.
# These are the tolerances of the Show Kinks plugin, so the script fixes what the plugin marks.
ANGLE_TOLERANCE = 1.0        # degrees
PROPORTION_TOLERANCE = 0.5   # percent of the distance between the two neighbours of the node

FLOAT_MINIMUM = 0.001


# =============================
# Reading the layers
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


def layerAttribute(thisLayer, key):
    """Return an attribute of a layer (brace coordinates, bracket rules), or None."""
    try:
        return thisLayer.attributes[key]
    except Exception:
        return None


def isMasterLayer(thisLayer):
    return thisLayer.layerId == thisLayer.associatedMasterId


def isBraceLayer(thisLayer):
    return not isMasterLayer(thisLayer) and bool(layerAttribute(thisLayer, "coordinates"))


def layerCoordinates(thisLayer, thisFont):
    """Return the axis values of a master or brace layer, in the order of the font axes."""
    listValues = [float(value) for value in thisFont.masters[thisLayer.associatedMasterId].axes]
    if isBraceLayer(thisLayer):
        dictCoordinates = layerAttribute(thisLayer, "coordinates")
        for axisIndex, thisAxis in enumerate(thisFont.axes):
            try:
                value = dictCoordinates[thisAxis.axisId]
            except Exception:
                value = None
            if value is not None and axisIndex < len(listValues):
                listValues[axisIndex] = float(value)
    return listValues


def ignoredAxisIndexes(thisFont):
    """Return the indexes of the axes listed in the 'Ignore Kinks Along Axes' parameter of Show Kinks."""
    strParameter = thisFont.customParameters["Ignore Kinks Along Axes"]
    if not strParameter:
        return []
    listTags = [strTag.strip() for strTag in str(strParameter).split(",")]
    return [axisIndex for axisIndex, thisAxis in enumerate(thisFont.axes) if thisAxis.axisTag in listTags]


def interpolatingLayers(activeLayer):
    """Return the layers that interpolate with the active one (itself included), or None for a backup layer."""
    thisGlyph = activeLayer.parent
    thisFont = thisGlyph.parent

    # A bracket layer interpolates with the bracket layers that have the same rules
    activeRules = layerAttribute(activeLayer, "axisRules")
    if activeRules:
        return [thisLayer for thisLayer in thisGlyph.layers if layerAttribute(thisLayer, "axisRules") == activeRules]

    if not (isMasterLayer(activeLayer) or isBraceLayer(activeLayer)):
        return None

    # A master or brace layer interpolates with the other masters and brace layers.
    # With ignored axes, only with those at the same place on these axes
    listIgnored = ignoredAxisIndexes(thisFont)
    activeCoordinates = layerCoordinates(activeLayer, thisFont)
    listLayers = []
    for thisLayer in thisGlyph.layers:
        if layerAttribute(thisLayer, "axisRules"):
            continue
        if not (isMasterLayer(thisLayer) or isBraceLayer(thisLayer)):
            continue
        if listIgnored:
            theseCoordinates = layerCoordinates(thisLayer, thisFont)
            if any(theseCoordinates[axisIndex] != activeCoordinates[axisIndex] for axisIndex in listIgnored):
                continue
        listLayers.append(thisLayer)
    return listLayers


# =============================
# Reading the selection
# =============================

def neighbourIndexes(thisPath, nodeIndex):
    """Return the indexes of the nodes before and after a node, or None at the end of an open path."""
    intCount = len(thisPath.nodes)
    if intCount < 3:
        return None
    if thisPath.closed:
        return ((nodeIndex - 1) % intCount, (nodeIndex + 1) % intCount)
    if nodeIndex == 0 or nodeIndex == intCount - 1:
        return None
    return (nodeIndex - 1, nodeIndex + 1)


def collectTriplets(thisLayer):
    """
    Return the smooth connections the selection points at, and how many selected nodes point at none.
    Each one is {(shape index, node index): [previous index, next index, selected parts]},
    where the selected parts are "node", "prev" and "next".
    """
    dictTriplets = {}
    intOther = 0

    def addPart(shapeIndex, thisPath, nodeIndex, strPart):
        listNodes = thisPath.nodes
        if listNodes[nodeIndex].type == OFFCURVE or not listNodes[nodeIndex].smooth:
            return False
        tupleNeighbours = neighbourIndexes(thisPath, nodeIndex)
        if tupleNeighbours is None:
            return False
        key = (shapeIndex, nodeIndex)
        if key not in dictTriplets:
            dictTriplets[key] = [tupleNeighbours[0], tupleNeighbours[1], set()]
        dictTriplets[key][2].add(strPart)
        return True

    for shapeIndex, thisShape in enumerate(thisLayer.shapes):
        if not isinstance(thisShape, GSPath):
            continue
        for nodeIndex, thisNode in enumerate(thisShape.nodes):
            if not thisNode.selected:
                continue
            if thisNode.type != OFFCURVE:
                if not addPart(shapeIndex, thisShape, nodeIndex, "node"):
                    intOther += 1
                continue
            # A handle belongs to the smooth node next to it
            boolFound = False
            tupleNeighbours = neighbourIndexes(thisShape, nodeIndex)
            if tupleNeighbours is not None:
                # The handle is the next neighbour of the node before it, and the previous one of the node after it
                if addPart(shapeIndex, thisShape, tupleNeighbours[0], "next"):
                    boolFound = True
                if addPart(shapeIndex, thisShape, tupleNeighbours[1], "prev"):
                    boolFound = True
            if not boolFound:
                intOther += 1
    return dictTriplets, intOther


# =============================
# Measuring and fixing
# =============================

def tripletNodes(thisLayer, key, listTriplet):
    """Return the three nodes of a smooth connection in a layer: previous, smooth node, next."""
    listNodes = thisLayer.shapes[key[0]].nodes
    return listNodes[listTriplet[0]], listNodes[key[1]], listNodes[listTriplet[1]]


def distance(pointA, pointB):
    return math.hypot(pointB[0] - pointA[0], pointB[1] - pointA[1])


def measure(pointPrev, pointNode, pointNext):
    """Return the proportion of a smooth connection (percent, None if it has no length) and its angle."""
    floatBefore = distance(pointPrev, pointNode)
    floatAfter = distance(pointNode, pointNext)
    floatAngle = math.degrees(math.atan2(pointNext[1] - pointPrev[1], pointNext[0] - pointPrev[0]))
    if floatBefore + floatAfter < FLOAT_MINIMUM:
        return None, floatAngle
    return 100.0 * floatBefore / (floatBefore + floatAfter), floatAngle


def angleSpread(listAngles):
    """Return the largest difference between angles, in degrees."""
    floatSpread = 0.0
    for indexA, angleA in enumerate(listAngles):
        for angleB in listAngles[indexA + 1:]:
            floatDifference = abs(angleA - angleB) % 360.0
            floatSpread = max(floatSpread, min(floatDifference, 360.0 - floatDifference))
    return floatSpread


def unitVector(pointA, pointB):
    """Return the direction from A to B, or None if they are in the same place."""
    floatLength = distance(pointA, pointB)
    if floatLength < FLOAT_MINIMUM:
        return None
    return ((pointB[0] - pointA[0]) / floatLength, (pointB[1] - pointA[1]) / floatLength)


def fixedPositions(pointPrev, pointNode, pointNext, floatRatio, setParts):
    """
    Return the new positions {"prev" | "node" | "next": (x, y)} that give a smooth connection the ratio
    (distance before the node / distance between its neighbours), or None if it cannot be done.
    What moves is what was selected: the node slides between its neighbours, a handle changes its length.
    """
    if "node" in setParts:
        if distance(pointPrev, pointNext) < FLOAT_MINIMUM:
            return None
        return {"node": (
            pointPrev[0] + (pointNext[0] - pointPrev[0]) * floatRatio,
            pointPrev[1] + (pointNext[1] - pointPrev[1]) * floatRatio,
        )}

    floatBefore = distance(pointPrev, pointNode)
    floatAfter = distance(pointNode, pointNext)

    if setParts == {"prev", "next"}:
        # Both handles: they share the length they had
        direction = unitVector(pointPrev, pointNext)
        if direction is None:
            return None
        floatTotal = floatBefore + floatAfter
        return {
            "prev": (pointNode[0] - direction[0] * floatTotal * floatRatio, pointNode[1] - direction[1] * floatTotal * floatRatio),
            "next": (pointNode[0] + direction[0] * floatTotal * (1.0 - floatRatio), pointNode[1] + direction[1] * floatTotal * (1.0 - floatRatio)),
        }

    if setParts == {"prev"}:
        direction = unitVector(pointNext, pointNode)
        if direction is None or floatRatio > 1.0 - FLOAT_MINIMUM:
            return None
        floatLength = floatAfter * floatRatio / (1.0 - floatRatio)
        return {"prev": (pointNode[0] + direction[0] * floatLength, pointNode[1] + direction[1] * floatLength)}

    if setParts == {"next"}:
        direction = unitVector(pointPrev, pointNode)
        if direction is None or floatRatio < FLOAT_MINIMUM:
            return None
        floatLength = floatBefore * (1.0 - floatRatio) / floatRatio
        return {"next": (pointNode[0] + direction[0] * floatLength, pointNode[1] + direction[1] * floatLength)}

    return None


def roundToGrid(value, floatGrid):
    if floatGrid > 0:
        return round(value / floatGrid) * floatGrid
    return value


def fontGridLength(thisFont):
    """Return the distance between two points of the grid of the font (0 for no grid)."""
    try:
        floatGrid = float(thisFont.grid)
        floatSubDivisions = float(thisFont.gridSubDivisions or 1)
        return floatGrid / floatSubDivisions if floatGrid > 0 else 0.0
    except Exception:
        return 1.0


# =============================
# Main Execution
# =============================

def plural(intCount, strSingular, strPlural=None):
    if intCount == 1:
        return "1 %s" % strSingular
    return "%i %s" % (intCount, strPlural or strSingular + "s")


def executeMainScript():
    """Fix the kinks of the selected smooth nodes: the other masters take the proportions of the current layer."""
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font and try again.", STR_TITLE)
        return

    listSelectedLayers = thisFont.selectedLayers
    if not listSelectedLayers or len(listSelectedLayers) != 1:
        Message("Open one glyph in Edit view and select the kinked node.", STR_TITLE)
        return
    activeLayer = listSelectedLayers[0]
    thisGlyph = activeLayer.parent

    dictTriplets, intOther = collectTriplets(activeLayer)
    if not dictTriplets:
        Message("Select the kinked node (a smooth node, the green ones) or one of its handles.", STR_TITLE)
        return

    listLayers = interpolatingLayers(activeLayer)
    if listLayers is None:
        Message("This is a backup layer. Go to a master layer and try again.", STR_TITLE)
        return

    # Only the layers with the same paths and nodes: in the others, the same index is a different node
    activeStructure = layerStructure(activeLayer)
    listTargets = []
    listSkipped = []
    for thisLayer in listLayers:
        if thisLayer.layerId == activeLayer.layerId:
            continue
        if layerStructure(thisLayer) == activeStructure:
            listTargets.append(thisLayer)
        else:
            listSkipped.append(thisLayer)
    if not listTargets:
        if listSkipped:
            Message("The other masters of this glyph have different paths or nodes, so there is nothing to compare this node with.", STR_TITLE)
        else:
            Message("There is no other master to compare this glyph with, so nothing can kink.", STR_TITLE)
        return

    floatGrid = fontGridLength(thisFont)
    intFixed = 0
    intNotKinked = 0
    intImpossible = 0
    intNotExact = 0
    setChangedLayers = set()

    # One undo step for all the layers
    thisGlyph.beginUndo()
    try:
        for key in sorted(dictTriplets):
            listTriplet = dictTriplets[key]
            setParts = listTriplet[2]
            activePoints = [(thisNode.position.x, thisNode.position.y) for thisNode in tripletNodes(activeLayer, key, listTriplet)]
            activeProportion, activeAngle = measure(*activePoints)
            if activeProportion is None:
                intImpossible += 1
                continue

            # Is it a kink? Only if both the angle and the proportions change between layers
            listAngles = [round(activeAngle, 1)]
            listMeasured = []
            boolSameProportions = True
            for thisLayer in listTargets:
                listNodes = tripletNodes(thisLayer, key, listTriplet)
                listPoints = [(thisNode.position.x, thisNode.position.y) for thisNode in listNodes]
                thisProportion, thisAngle = measure(*listPoints)
                listAngles.append(round(thisAngle, 1))
                listMeasured.append([thisLayer, listNodes, listPoints, thisProportion])
                if thisProportion is None or abs(thisProportion - activeProportion) > PROPORTION_TOLERANCE:
                    boolSameProportions = False
            if boolSameProportions or angleSpread(listAngles) <= ANGLE_TOLERANCE:
                intNotKinked += 1
                continue

            # Every other layer takes the proportions of the current one, as close as its grid allows
            boolFixed = True
            listProportions = [activeProportion]
            for listLayer in listMeasured:
                thisLayer, listNodes, listPoints, thisProportion = listLayer
                dictPositions = fixedPositions(listPoints[0], listPoints[1], listPoints[2], activeProportion / 100.0, setParts)
                if dictPositions is None:
                    if thisProportion is None or abs(thisProportion - activeProportion) > PROPORTION_TOLERANCE:
                        boolFixed = False
                    continue
                listNewPoints = list(listPoints)
                for strPart, position in dictPositions.items():
                    partIndex = ("prev", "node", "next").index(strPart)
                    listNewPoints[partIndex] = (roundToGrid(position[0], floatGrid), roundToGrid(position[1], floatGrid))
                newProportion = measure(*listNewPoints)[0]
                # Not if it was already as close: a layer that is right stays as it is
                boolBetter = newProportion is not None and (
                    thisProportion is None
                    or abs(newProportion - activeProportion) < abs(thisProportion - activeProportion) - FLOAT_MINIMUM
                )
                if boolBetter:
                    for partIndex, newPosition in enumerate(listNewPoints):
                        if newPosition != listPoints[partIndex]:
                            listNodes[partIndex].position = NSPoint(newPosition[0], newPosition[1])
                    setChangedLayers.add(thisLayer.layerId)
                    thisProportion = newProportion
                listProportions.append(thisProportion)
            if boolFixed:
                intFixed += 1
                # On the grid, short handles cannot always get the same proportions in every layer
                if max(listProportions) - min(listProportions) > PROPORTION_TOLERANCE:
                    intNotExact += 1
            else:
                intImpossible += 1
    finally:
        thisGlyph.endUndo()
    Glyphs.redraw()

    listMessage = []
    if intFixed:
        Glyphs.showNotification(STR_TITLE, "%s: fixed %s in %s." % (
            thisGlyph.name, plural(intFixed, "kink"), plural(len(setChangedLayers), "other layer"),
        ))
    elif intNotKinked and not intImpossible:
        listMessage.append(
            "Nothing to fix: the selected %s the same angle or the same proportions in all masters, so %s not kink."
            % (("node has", "it does") if intNotKinked == 1 else ("nodes have", "they do"))
        )
    if intNotExact:
        listMessage.append(
            "%s fixed as close as the grid allows: the handles are too short to get the same proportions in every master, so Show Kinks may still mark %s."
            % (plural(intNotExact, "kink was", "kinks were"), "it" if intNotExact == 1 else "them")
        )
    if intImpossible:
        listMessage.append(
            "%s could not be fixed: two of the three points are in the same place in one of the layers."
            % plural(intImpossible, "kink")
        )
    if listSkipped:
        listMessage.append(
            "These layers have different paths, nodes or components, so they were left alone:\n\n"
            + "\n".join(str(thisLayer.name) for thisLayer in listSkipped)
        )
    if listMessage:
        Message("\n\n".join(listMessage), STR_TITLE)


executeMainScript()
