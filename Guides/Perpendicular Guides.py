# MenuTitle: 📐 Perpendicular Guides
# -*- coding: utf-8 -*-
# Version: 1.7
# Description: Adds perpendicular guides to selected segments and nodes, and center guides to selected components.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from math import atan2, degrees, hypot
from GlyphsApp import Glyphs, Message, OFFCURVE, QCURVE

try:
    from GlyphsApp import GSGuide
except ImportError:  # Older name of the class
    from GlyphsApp import GSGuideLine as GSGuide

# =============================
# Constants Section
# =============================

STR_TITLE = "Perpendicular Guides"
INT_POSITION_DECIMALS = 1  # Decimals kept in the guide position
INT_ANGLE_DECIMALS = 2  # Decimals kept in the guide angle
FLT_POSITION_TOLERANCE = 0.1  # Two guides closer than this are the same guide
FLT_ANGLE_TOLERANCE = 0.01
FLT_EPSILON = 0.001  # Shorter than this is no direction at all

# =============================
# Functions Section
# =============================

# ----- Geometry -----
# A point is an (x, y) tuple. A tangent is a (dx, dy) direction, or None if there is none.

def getPoint(thisNode):
    """Position of a node as an (x, y) tuple."""
    return (float(thisNode.position.x), float(thisNode.position.y))

def getDirection(pointFrom, pointTo):
    """Direction between two points, or None if they are in the same place."""
    fltDx, fltDy = pointTo[0] - pointFrom[0], pointTo[1] - pointFrom[1]
    return (fltDx, fltDy) if hypot(fltDx, fltDy) > FLT_EPSILON else None

def getMiddle(pointA, pointB):
    """Point halfway between two points."""
    return ((pointA[0] + pointB[0]) / 2, (pointA[1] + pointB[1]) / 2)

def evaluateSegment(listPoints, boolQuadratic=False):
    """Middle point of a segment and the tangent of the path there.
    listPoints holds the start node, the handles (if any) and the end node."""
    pointStart, pointEnd = listPoints[0], listPoints[-1]
    listHandles = listPoints[1:-1]

    if not listHandles:
        # Straight line
        pointMiddle = getMiddle(pointStart, pointEnd)
        tangent = getDirection(pointStart, pointEnd)

    elif len(listHandles) == 2 and not boolQuadratic:
        # Cubic curve at t = 0.5
        pointA, pointB = listHandles
        pointMiddle = (
            (pointStart[0] + 3 * pointA[0] + 3 * pointB[0] + pointEnd[0]) / 8,
            (pointStart[1] + 3 * pointA[1] + 3 * pointB[1] + pointEnd[1]) / 8,
        )
        tangent = getDirection((pointStart[0] + pointA[0], pointStart[1] + pointA[1]), (pointB[0] + pointEnd[0], pointB[1] + pointEnd[1]))

    else:
        # Quadratic (TrueType) curve: between two handles in a row there is an implied node
        listQuads = []
        pointFrom = pointStart
        for intIndex, pointHandle in enumerate(listHandles):
            pointTo = pointEnd if intIndex == len(listHandles) - 1 else getMiddle(pointHandle, listHandles[intIndex + 1])
            listQuads.append((pointFrom, pointHandle, pointTo))
            pointFrom = pointTo
        intHalf = len(listQuads) // 2
        if len(listQuads) % 2:
            # The middle piece at t = 0.5
            pointA, pointB, pointC = listQuads[intHalf]
            pointMiddle = ((pointA[0] + 2 * pointB[0] + pointC[0]) / 4, (pointA[1] + 2 * pointB[1] + pointC[1]) / 4)
            tangent = getDirection(pointA, pointC)
        else:
            # The implied node between the two middle pieces
            pointMiddle = listQuads[intHalf][0]
            tangent = getDirection(listHandles[intHalf - 1], listHandles[intHalf])

    if tangent is None:
        tangent = getDirection(pointStart, pointEnd)  # Collapsed handles: use the line between the nodes
    return pointMiddle, tangent

def findNeighbour(listNodes, intIndex, intStep, boolClosed):
    """Closest point before (intStep -1) or after (intStep 1) a node that is not on top of it."""
    pointNode = getPoint(listNodes[intIndex])
    intCount = len(listNodes)
    for intDistance in range(1, intCount):
        intOther = intIndex + intStep * intDistance
        if boolClosed:
            intOther %= intCount
        elif intOther < 0 or intOther >= intCount:
            return None  # End of an open path
        pointOther = getPoint(listNodes[intOther])
        if getDirection(pointNode, pointOther) is not None:
            return pointOther
    return None

def evaluateNode(listNodes, intIndex, boolClosed):
    """Tangent of the path at a node. At a corner it is the average of both sides."""
    pointNode = getPoint(listNodes[intIndex])
    pointBefore = findNeighbour(listNodes, intIndex, -1, boolClosed)
    pointAfter = findNeighbour(listNodes, intIndex, 1, boolClosed)

    listUnitDirections = []
    for pointFrom, pointTo in ((pointBefore, pointNode), (pointNode, pointAfter)):
        if pointFrom is None or pointTo is None:
            continue
        fltDx, fltDy = pointTo[0] - pointFrom[0], pointTo[1] - pointFrom[1]
        fltLength = hypot(fltDx, fltDy)
        listUnitDirections.append((fltDx / fltLength, fltDy / fltLength))

    if not listUnitDirections:
        return None
    fltDx = sum(direction[0] for direction in listUnitDirections)
    fltDy = sum(direction[1] for direction in listUnitDirections)
    if hypot(fltDx, fltDy) <= FLT_EPSILON:
        return listUnitDirections[0]  # The path turns back on itself
    return (fltDx, fltDy)

# ----- Reading the selection -----

def collectSegments(listNodes, boolClosed):
    """List the segments of a path. Each one is the list of node indexes from its start node to its end node."""
    intCount = len(listNodes)
    listSegments = []
    if intCount < 2:
        return listSegments
    for intIndex, thisNode in enumerate(listNodes):
        if thisNode.type == OFFCURVE:
            continue
        if not boolClosed and intIndex == 0:
            continue  # The first node of an open path ends no segment
        listIndexes = [intIndex]
        for intDistance in range(1, intCount + 1):
            intOther = (intIndex - intDistance) % intCount
            listIndexes.insert(0, intOther)
            if listNodes[intOther].type != OFFCURVE:
                break
        listSegments.append(listIndexes)
    return listSegments

def collectPathGuides(thisPath):
    """Find what is selected in a path.
    Returns the (point, tangent) of each selected segment and the node indexes selected on their own."""
    listNodes = list(thisPath.nodes)
    boolClosed = bool(thisPath.closed)
    listSegmentResults = []
    setNodesInSegments = set()

    for listIndexes in collectSegments(listNodes, boolClosed):
        intStart, intEnd = listIndexes[0], listIndexes[-1]
        boolStart, boolEnd = listNodes[intStart].selected, listNodes[intEnd].selected
        boolHandles = any(listNodes[intHandle].selected for intHandle in listIndexes[1:-1])
        # A segment is selected with both of its nodes, or with just its handles
        if (boolStart and boolEnd) or (boolHandles and not boolStart and not boolEnd):
            boolQuadratic = listNodes[intEnd].type == QCURVE
            listSegmentResults.append(evaluateSegment([getPoint(listNodes[intNode]) for intNode in listIndexes], boolQuadratic))
            if boolStart and boolEnd:
                setNodesInSegments.update((intStart, intEnd))

    listLooseIndexes = [
        intIndex for intIndex, thisNode in enumerate(listNodes)
        if thisNode.selected and thisNode.type != OFFCURVE and intIndex not in setNodesInSegments
    ]
    return listNodes, boolClosed, listSegmentResults, listLooseIndexes

def getItalicAngle(thisLayer):
    """Italic angle of the master the layer belongs to (0 if upright)."""
    try:
        return float(thisLayer.master.italicAngle or 0)
    except Exception:
        return 0.0

def collectGuides(thisLayer):
    """Work out the guides for the current selection. Returns a list of (point, angle) and whether anything was selected."""
    listResults = []  # (point, tangent) pairs: the guide goes through the point, across the tangent
    listLooseNodes = []  # (nodes of the path, closed, index) of nodes selected on their own
    boolSegments = False

    for thisPath in thisLayer.paths:
        listNodes, boolClosed, listSegmentResults, listLooseIndexes = collectPathGuides(thisPath)
        if listSegmentResults:
            boolSegments = True
            listResults.extend(listSegmentResults)
        listLooseNodes.extend((listNodes, boolClosed, intIndex) for intIndex in listLooseIndexes)

    if len(listLooseNodes) == 2 and not boolSegments:
        # Just two nodes that are not neighbours: the guide crosses the line between them, at its middle
        pointA = getPoint(listLooseNodes[0][0][listLooseNodes[0][2]])
        pointB = getPoint(listLooseNodes[1][0][listLooseNodes[1][2]])
        listResults.append((getMiddle(pointA, pointB), getDirection(pointA, pointB)))
    else:
        # Nodes on their own: the guide crosses the path at the node
        for listNodes, boolClosed, intIndex in listLooseNodes:
            listResults.append((getPoint(listNodes[intIndex]), evaluateNode(listNodes, intIndex, boolClosed)))

    listGuides = [
        (point, degrees(atan2(tangent[1], tangent[0])) + 90)
        for point, tangent in listResults if tangent is not None
    ]

    # Selected components: a horizontal and a vertical guide through the center.
    # In an italic master the vertical one leans with the italic angle.
    listComponents = [thisComponent for thisComponent in thisLayer.components if thisComponent.selected]
    fltVerticalAngle = 90 - getItalicAngle(thisLayer)
    for thisComponent in listComponents:
        thisBounds = thisComponent.bounds
        pointCenter = (
            thisBounds.origin.x + thisBounds.size.width / 2,
            thisBounds.origin.y + thisBounds.size.height / 2,
        )
        listGuides.append((pointCenter, 0))
        listGuides.append((pointCenter, fltVerticalAngle))

    boolSomethingSelected = bool(listResults or listComponents)
    return listGuides, boolSomethingSelected

# ----- Adding the guides -----

def cleanAngle(fltAngle):
    """Angle between 0° and 180°: a guide has no front or back."""
    fltAngle = round(fltAngle % 180, INT_ANGLE_DECIMALS)
    return 0.0 if fltAngle >= 180 else fltAngle

def guideExists(thisLayer, point, fltAngle):
    """True if the layer already has a guide at that position and angle."""
    for thisGuide in thisLayer.guides:
        if abs(thisGuide.position.x - point[0]) > FLT_POSITION_TOLERANCE or abs(thisGuide.position.y - point[1]) > FLT_POSITION_TOLERANCE:
            continue
        fltDifference = abs(cleanAngle(thisGuide.angle) - fltAngle)
        if min(fltDifference, 180 - fltDifference) <= FLT_ANGLE_TOLERANCE:
            return True
    return False

def addGuide(thisLayer, point, fltAngle):
    """Add a guide to the layer. Returns False if the same guide was already there."""
    point = (round(point[0], INT_POSITION_DECIMALS), round(point[1], INT_POSITION_DECIMALS))
    fltAngle = cleanAngle(fltAngle)
    if guideExists(thisLayer, point, fltAngle):
        return False
    thisGuide = GSGuide()
    thisGuide.position = point
    thisGuide.angle = fltAngle
    thisLayer.guides.append(thisGuide)
    return True

# =============================
# Main Execution
# =============================

def executeMainScript():
    """Add the guides for the current selection of the current layer."""
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font and try again.", STR_TITLE)
        return

    listLayers = thisFont.selectedLayers
    if not listLayers:
        Message("Open a glyph in Edit view and select nodes or components.", STR_TITLE)
        return
    thisLayer = listLayers[0]

    listGuides, boolSomethingSelected = collectGuides(thisLayer)
    if not boolSomethingSelected:
        Message("Select a segment, one or more nodes, or components.", STR_TITLE)
        return
    if not listGuides:
        Message("The selected nodes are on top of each other: there is no direction to cross.", STR_TITLE)
        return

    # One undo step for all the guides
    thisGlyph = thisLayer.parent
    intAdded = 0
    thisGlyph.beginUndo()
    try:
        for point, fltAngle in listGuides:
            if addGuide(thisLayer, point, fltAngle):
                intAdded += 1
    finally:
        thisGlyph.endUndo()

    if intAdded == 0:
        Message("These guides are already in the layer.", STR_TITLE)
        return
    print(f"{STR_TITLE}: added {intAdded} {'guide' if intAdded == 1 else 'guides'} to {thisGlyph.name} ({thisLayer.name}).")

executeMainScript()
