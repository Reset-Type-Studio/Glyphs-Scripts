# MenuTitle: 🔪 Auto Sharpen Rounded Corners
# -*- coding: utf-8 -*-
# Version: 1.05
# Description: Automatically detects small rounded corner curves and converts them into sharp corners.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, GSNode, CURVE, LINE, OFFCURVE
from Foundation import NSPoint
from math import sqrt, acos, degrees

EPSILON = 0.000001

# Ajustá este valor según el tamaño de tus redondeos.
# Solo convierte curvas cuyos dos extremos estén como máximo a esta distancia
# del punto sharp calculado.
MAX_DISTANCE_TO_CORNER = 40

# Filtro de ángulo para evitar curvas casi rectas o curvas demasiado abiertas.
MIN_CORNER_ANGLE = 5.0
MAX_CORNER_ANGLE = 120.0

# Evita handles raros que no apuntan hacia el punto sharp.
MIN_HANDLE_PROJECTION = -0.05
MAX_HANDLE_PROJECTION = 1.25

# Un redondeo de esquina tiene una recta al menos de un lado, y esa recta entra al arco
# en la misma dirección. Diferencia máxima de dirección, en grados, para aceptarla.
# Los arcos sin una recta así (tramos de una curva, uniones de panza y asta) no se tocan.
MAX_STRAIGHT_SIDE_ANGLE = 8.0

# Tolerancia, en unidades, para decidir si la recta vecina sigue la misma dirección
# que el redondeo (y entonces se puede prolongar hasta el punto sharp).
STRAIGHT_TOLERANCE = 1.0

# Grilla de la fuente (Font Info > Other). Se lee al correr el script;
# los puntos sharp nuevos se redondean a esta grilla. 0 = sin redondeo.
GRID_LENGTH = 0.0


def point_xy(thisPoint):
	"""
	Return the x/y coordinates of an NSPoint-like object as floats.
	"""
	return float(thisPoint.x), float(thisPoint.y)


def distance_between_points(thisPointA, thisPointB):
	"""
	Return the Euclidean distance between two points.
	"""
	thisX1, thisY1 = point_xy(thisPointA)
	thisX2, thisY2 = point_xy(thisPointB)
	return sqrt((thisX2 - thisX1) ** 2 + (thisY2 - thisY1) ** 2)


def line_intersection(thisPointA, thisPointB, thisPointC, thisPointD):
	"""
	Return the intersection of infinite lines AB and CD.
	Return None if the two lines are parallel or almost parallel.
	"""
	thisX1, thisY1 = point_xy(thisPointA)
	thisX2, thisY2 = point_xy(thisPointB)
	thisX3, thisY3 = point_xy(thisPointC)
	thisX4, thisY4 = point_xy(thisPointD)

	thisDenominator = (
		(thisX1 - thisX2) * (thisY3 - thisY4)
		- (thisY1 - thisY2) * (thisX3 - thisX4)
	)

	if abs(thisDenominator) < EPSILON:
		return None

	thisPX = (
		(thisX1 * thisY2 - thisY1 * thisX2) * (thisX3 - thisX4)
		- (thisX1 - thisX2) * (thisX3 * thisY4 - thisY3 * thisX4)
	) / thisDenominator

	thisPY = (
		(thisX1 * thisY2 - thisY1 * thisX2) * (thisY3 - thisY4)
		- (thisY1 - thisY2) * (thisX3 * thisY4 - thisY3 * thisX4)
	) / thisDenominator

	return NSPoint(thisPX, thisPY)


def snapped_to_grid(thisPoint):
	"""
	Return the point rounded to the font grid, like Glyphs does with the nodes you move by hand.
	"""
	thisX, thisY = point_xy(thisPoint)

	if GRID_LENGTH > EPSILON:
		thisX = round(thisX / GRID_LENGTH) * GRID_LENGTH
		thisY = round(thisY / GRID_LENGTH) * GRID_LENGTH

	# Adding 0.0 turns a negative zero into a plain zero.
	return NSPoint(round(thisX, 6) + 0.0, round(thisY, 6) + 0.0)


def angle_at_corner(thisCornerPoint, thisPointA, thisPointB):
	"""
	Return the angle between corner-to-A and corner-to-B in degrees.
	"""
	thisCX, thisCY = point_xy(thisCornerPoint)
	thisAX, thisAY = point_xy(thisPointA)
	thisBX, thisBY = point_xy(thisPointB)

	thisVectorAX = thisAX - thisCX
	thisVectorAY = thisAY - thisCY
	thisVectorBX = thisBX - thisCX
	thisVectorBY = thisBY - thisCY

	thisLengthA = sqrt(thisVectorAX ** 2 + thisVectorAY ** 2)
	thisLengthB = sqrt(thisVectorBX ** 2 + thisVectorBY ** 2)

	if thisLengthA < EPSILON or thisLengthB < EPSILON:
		return None

	thisDot = thisVectorAX * thisVectorBX + thisVectorAY * thisVectorBY
	thisCos = max(-1.0, min(1.0, thisDot / (thisLengthA * thisLengthB)))

	return degrees(acos(thisCos))


def angle_between_directions(thisPointA, thisPointB, thisPointC, thisPointD):
	"""
	Return the angle in degrees between the direction A-to-B and the direction C-to-D.
	Return None if one of them has no length.
	"""
	thisAX, thisAY = point_xy(thisPointA)
	thisBX, thisBY = point_xy(thisPointB)
	thisCX, thisCY = point_xy(thisPointC)
	thisDX, thisDY = point_xy(thisPointD)

	thisVectorOneX = thisBX - thisAX
	thisVectorOneY = thisBY - thisAY
	thisVectorTwoX = thisDX - thisCX
	thisVectorTwoY = thisDY - thisCY

	thisLengthOne = sqrt(thisVectorOneX ** 2 + thisVectorOneY ** 2)
	thisLengthTwo = sqrt(thisVectorTwoX ** 2 + thisVectorTwoY ** 2)

	if thisLengthOne < EPSILON or thisLengthTwo < EPSILON:
		return None

	thisDot = thisVectorOneX * thisVectorTwoX + thisVectorOneY * thisVectorTwoY
	thisCos = max(-1.0, min(1.0, thisDot / (thisLengthOne * thisLengthTwo)))

	return degrees(acos(thisCos))


def projection_ratio(thisStartPoint, thisEndPoint, thisHandlePoint):
	"""
	Return where the handle projects on the start-to-end vector.
	0 means start point, 1 means end point.
	"""
	thisSX, thisSY = point_xy(thisStartPoint)
	thisEX, thisEY = point_xy(thisEndPoint)
	thisHX, thisHY = point_xy(thisHandlePoint)

	thisVX = thisEX - thisSX
	thisVY = thisEY - thisSY
	thisLengthSquared = thisVX ** 2 + thisVY ** 2

	if thisLengthSquared < EPSILON:
		return None

	return ((thisHX - thisSX) * thisVX + (thisHY - thisSY) * thisVY) / thisLengthSquared


def continues_straight(thisOuterPoint, thisNodePoint, thisCornerPoint):
	"""
	Return True if outer point, node and corner lie on one straight line,
	with the node between the other two.
	In that case the straight segment outer-to-node can simply be extended up to the corner.
	"""
	thisOX, thisOY = point_xy(thisOuterPoint)
	thisNX, thisNY = point_xy(thisNodePoint)
	thisCX, thisCY = point_xy(thisCornerPoint)

	thisLineX = thisCX - thisOX
	thisLineY = thisCY - thisOY
	thisLineLength = sqrt(thisLineX ** 2 + thisLineY ** 2)

	if thisLineLength < EPSILON:
		return False

	# Too short to tell its direction:
	if sqrt((thisNX - thisOX) ** 2 + (thisNY - thisOY) ** 2) < STRAIGHT_TOLERANCE:
		return False

	# The node must not lie behind the outer point or beyond the corner:
	if (thisNX - thisOX) * (thisCX - thisNX) + (thisNY - thisOY) * (thisCY - thisNY) <= 0:
		return False

	thisOffset = abs(thisLineX * (thisNY - thisOY) - thisLineY * (thisNX - thisOX)) / thisLineLength
	return thisOffset <= STRAIGHT_TOLERANCE


def node_at_index(thisNodes, thisIndex, thisClosed):
	"""
	Return a node and its real index.
	For closed paths, indices wrap around. For open paths, out-of-range returns None.
	"""
	thisNodeCount = len(thisNodes)

	if thisNodeCount == 0:
		return None, None

	if thisClosed:
		thisRealIndex = thisIndex % thisNodeCount
		return thisNodes[thisRealIndex], thisRealIndex

	if 0 <= thisIndex < thisNodeCount:
		return thisNodes[thisIndex], thisIndex

	return None, None


def curve_looks_like_rounded_corner(
	thisStartNode,
	thisHandleOneNode,
	thisHandleTwoNode,
	thisEndNode,
	thisCornerPoint,
):
	"""
	Return True if a cubic curve looks like a rounded corner.
	"""
	thisStartDistance = distance_between_points(thisStartNode.position, thisCornerPoint)
	thisEndDistance = distance_between_points(thisEndNode.position, thisCornerPoint)

	if thisStartDistance > MAX_DISTANCE_TO_CORNER:
		return False

	if thisEndDistance > MAX_DISTANCE_TO_CORNER:
		return False

	thisAngle = angle_at_corner(
		thisCornerPoint,
		thisStartNode.position,
		thisEndNode.position,
	)

	if thisAngle is None:
		return False

	if thisAngle < MIN_CORNER_ANGLE or thisAngle > MAX_CORNER_ANGLE:
		return False

	thisHandleOneProjection = projection_ratio(
		thisStartNode.position,
		thisCornerPoint,
		thisHandleOneNode.position,
	)

	thisHandleTwoProjection = projection_ratio(
		thisEndNode.position,
		thisCornerPoint,
		thisHandleTwoNode.position,
	)

	if thisHandleOneProjection is None or thisHandleTwoProjection is None:
		return False

	if not MIN_HANDLE_PROJECTION <= thisHandleOneProjection <= MAX_HANDLE_PROJECTION:
		return False

	if not MIN_HANDLE_PROJECTION <= thisHandleTwoProjection <= MAX_HANDLE_PROJECTION:
		return False

	return True


def automatic_rounded_corner_tasks(thisPath):
	"""
	Find all automatically detected rounded corner curve segments in a path.
	"""
	thisTasks = []
	thisNodes = thisPath.nodes
	thisNodeCount = len(thisNodes)

	if thisNodeCount < 4:
		return thisTasks

	for thisIndex in range(thisNodeCount):
		if not thisPath.closed and thisIndex + 3 >= thisNodeCount:
			continue

		thisStartNode, thisStartIndex = node_at_index(thisNodes, thisIndex, thisPath.closed)
		thisHandleOneNode, thisHandleOneIndex = node_at_index(thisNodes, thisIndex + 1, thisPath.closed)
		thisHandleTwoNode, thisHandleTwoIndex = node_at_index(thisNodes, thisIndex + 2, thisPath.closed)
		thisEndNode, thisEndIndex = node_at_index(thisNodes, thisIndex + 3, thisPath.closed)

		if thisStartNode is None or thisHandleOneNode is None:
			continue

		if thisHandleTwoNode is None or thisEndNode is None:
			continue

		if len({thisStartIndex, thisHandleOneIndex, thisHandleTwoIndex, thisEndIndex}) != 4:
			continue

		if thisStartNode.type == OFFCURVE:
			continue

		if thisHandleOneNode.type != OFFCURVE:
			continue

		if thisHandleTwoNode.type != OFFCURVE:
			continue

		if thisEndNode.type != CURVE:
			continue

		thisCornerPoint = line_intersection(
			thisStartNode.position,
			thisHandleOneNode.position,
			thisEndNode.position,
			thisHandleTwoNode.position,
		)

		if thisCornerPoint is None:
			continue

		thisCornerPoint = snapped_to_grid(thisCornerPoint)

		if not curve_looks_like_rounded_corner(
			thisStartNode,
			thisHandleOneNode,
			thisHandleTwoNode,
			thisEndNode,
			thisCornerPoint,
		):
			continue

		thisTasks.append(
			{
				"cornerPoint": thisCornerPoint,
				"startIndex": thisStartIndex,
				"handleOneIndex": thisHandleOneIndex,
				"handleTwoIndex": thisHandleTwoIndex,
				"endIndex": thisEndIndex,
			}
		)

	return thisTasks


def split_corners_and_round_shapes(thisPath, thisTasks):
	"""
	Separate real rounded corners from the arcs of a round shape.

	Two detected arcs that share a node, or that are joined by a negligible straight,
	form a dot, a round stroke ending or a similar round shape. Those are not corners
	and must be left alone.

	Return two lists: corner tasks and round shape tasks.
	"""
	thisNodes = thisPath.nodes
	thisCornerTasks = []
	thisRoundShapeTasks = []

	thisTaskByStartIndex = {}
	thisTaskByEndIndex = {}
	for thisTask in thisTasks:
		thisTaskByStartIndex[thisTask["startIndex"]] = thisTask
		thisTaskByEndIndex[thisTask["endIndex"]] = thisTask

	for thisTask in thisTasks:
		thisStartIndex = thisTask["startIndex"]
		thisEndIndex = thisTask["endIndex"]
		thisTouchesAnotherArc = False

		if thisStartIndex in thisTaskByEndIndex or thisEndIndex in thisTaskByStartIndex:
			thisTouchesAnotherArc = True

		else:
			thisPreviousNode, thisPreviousIndex = node_at_index(thisNodes, thisStartIndex - 1, thisPath.closed)
			thisNextNode, thisNextIndex = node_at_index(thisNodes, thisEndIndex + 1, thisPath.closed)

			if thisPreviousNode is not None and thisTaskByEndIndex.get(thisPreviousIndex) not in (None, thisTask):
				if distance_between_points(thisPreviousNode.position, thisNodes[thisStartIndex].position) < STRAIGHT_TOLERANCE:
					thisTouchesAnotherArc = True

			if thisNextNode is not None and thisTaskByStartIndex.get(thisNextIndex) not in (None, thisTask):
				if distance_between_points(thisNextNode.position, thisNodes[thisEndIndex].position) < STRAIGHT_TOLERANCE:
					thisTouchesAnotherArc = True

		if thisTouchesAnotherArc:
			thisRoundShapeTasks.append(thisTask)
		else:
			thisCornerTasks.append(thisTask)

	return thisCornerTasks, thisRoundShapeTasks


def arc_has_straight_side(thisPath, thisTask):
	"""
	Return True if, on at least one side, a straight line runs into the arc
	in the direction of the arc.

	That is what a rounded corner looks like. An arc between two curves is a piece
	of a curve, and an arc that leaves a straight line at an angle is the start of
	a bowl or a similar shape. Neither is a corner.
	"""
	thisNodes = thisPath.nodes
	thisStartNode = thisNodes[thisTask["startIndex"]]
	thisHandleOneNode = thisNodes[thisTask["handleOneIndex"]]
	thisHandleTwoNode = thisNodes[thisTask["handleTwoIndex"]]
	thisEndNode = thisNodes[thisTask["endIndex"]]

	thisPreviousNode, thisPreviousIndex = node_at_index(thisNodes, thisTask["startIndex"] - 1, thisPath.closed)

	if thisStartNode.type == LINE and thisPreviousNode is not None and thisPreviousNode.type != OFFCURVE:
		thisAngle = angle_between_directions(
			thisPreviousNode.position,
			thisStartNode.position,
			thisStartNode.position,
			thisHandleOneNode.position,
		)
		if thisAngle is not None and thisAngle <= MAX_STRAIGHT_SIDE_ANGLE:
			return True

	thisNextNode, thisNextIndex = node_at_index(thisNodes, thisTask["endIndex"] + 1, thisPath.closed)

	if thisNextNode is not None and thisNextNode.type == LINE:
		thisAngle = angle_between_directions(
			thisHandleTwoNode.position,
			thisEndNode.position,
			thisEndNode.position,
			thisNextNode.position,
		)
		if thisAngle is not None and thisAngle <= MAX_STRAIGHT_SIDE_ANGLE:
			return True

	return False


def apply_sharpening_tasks(thisPath, thisTasks):
	"""
	Apply sharpening tasks to one path.
	Return the number of corners successfully sharpened.

	Each arc is replaced by its sharp corner point. Where the neighbouring segment is a
	straight line running in the same direction, that line is simply extended up to the
	corner. Anywhere else (a curve, a line in another direction, another arc) the on-curve
	node stays where it is, so the neighbouring segments keep their shape.
	"""
	thisNodes = list(thisPath.nodes)
	thisNodeCount = len(thisNodes)
	thisClosed = thisPath.closed

	thisTaskByStartIndex = {}
	thisTaskByEndIndex = {}
	for thisTask in thisTasks:
		thisTaskByStartIndex[thisTask["startIndex"]] = thisTask
		thisTaskByEndIndex[thisTask["endIndex"]] = thisTask

	thisIndexesToDelete = set()
	thisIndexesToMove = {}
	thisCornersToInsertAfterIndex = {}
	thisIndexesToMakeLine = set()

	for thisTask in thisTasks:
		thisStartIndex = thisTask["startIndex"]
		thisEndIndex = thisTask["endIndex"]
		thisCornerPoint = thisTask["cornerPoint"]
		thisStartNode = thisNodes[thisStartIndex]
		thisEndNode = thisNodes[thisEndIndex]

		thisIndexesToDelete.add(thisTask["handleOneIndex"])
		thisIndexesToDelete.add(thisTask["handleTwoIndex"])

		# Start side
		thisPreviousTask = thisTaskByEndIndex.get(thisStartIndex)
		thisPreviousNode, thisPreviousIndex = node_at_index(thisNodes, thisStartIndex - 1, thisClosed)

		if thisPreviousTask is not None:
			# This node is shared with the previous arc. It is only needed
			# if the two sharp corners are not in line with it.
			if continues_straight(thisPreviousTask["cornerPoint"], thisStartNode.position, thisCornerPoint):
				thisIndexesToDelete.add(thisStartIndex)
			thisCornersToInsertAfterIndex[thisStartIndex] = thisCornerPoint

		elif (
			thisStartNode.type == LINE
			and thisPreviousNode is not None
			and thisPreviousNode.type != OFFCURVE
			and continues_straight(thisPreviousNode.position, thisStartNode.position, thisCornerPoint)
		):
			thisIndexesToMove[thisStartIndex] = thisCornerPoint

		else:
			thisCornersToInsertAfterIndex[thisStartIndex] = thisCornerPoint

		# End side
		thisNextNode, thisNextIndex = node_at_index(thisNodes, thisEndIndex + 1, thisClosed)

		if thisEndIndex in thisTaskByStartIndex:
			# Shared with the next arc, which takes care of it.
			thisIndexesToMakeLine.add(thisEndIndex)

		elif (
			thisNextNode is not None
			and thisNextNode.type == LINE
			and continues_straight(thisNextNode.position, thisEndNode.position, thisCornerPoint)
		):
			thisIndexesToDelete.add(thisEndIndex)

		else:
			thisIndexesToMakeLine.add(thisEndIndex)

	# Work from the last node to the first one, so the indexes that are still pending stay valid.
	thisCornerNodes = []

	for thisIndex in range(thisNodeCount - 1, -1, -1):
		thisNode = thisNodes[thisIndex]

		if thisIndex in thisCornersToInsertAfterIndex:
			thisNewNode = GSNode()
			thisNewNode.type = LINE
			thisNewNode.smooth = False
			thisNewNode.position = thisCornersToInsertAfterIndex[thisIndex]
			thisPath.nodes.insert(thisIndex + 1, thisNewNode)
			thisCornerNodes.append(thisNewNode)

		if thisIndex in thisIndexesToDelete:
			del thisPath.nodes[thisIndex]

		elif thisIndex in thisIndexesToMove:
			thisNode.position = thisIndexesToMove[thisIndex]
			thisNode.smooth = False
			thisCornerNodes.append(thisNode)

		elif thisIndex in thisIndexesToMakeLine:
			thisNode.type = LINE

	for thisCornerNode in thisCornerNodes:
		thisCornerNode.selected = True

	return len(thisTasks)


def sharpen_layer_automatically(thisLayer):
	"""
	Automatically sharpen all detected rounded corners in one layer.
	Return three numbers: the sharpened corners, the arcs left alone because they
	belong to a round shape, and the arcs left alone because no straight line runs
	into them.
	"""
	thisPathTasks = []
	thisProcessedCount = 0
	thisRoundShapeCount = 0
	thisCurveArcCount = 0

	for thisPath in thisLayer.paths:
		thisTasks = automatic_rounded_corner_tasks(thisPath)
		thisCornerTasks, thisRoundShapeTasks = split_corners_and_round_shapes(thisPath, thisTasks)
		thisRoundShapeCount += len(thisRoundShapeTasks)

		thisStraightSidedTasks = [
			thisTask for thisTask in thisCornerTasks
			if arc_has_straight_side(thisPath, thisTask)
		]
		thisCurveArcCount += len(thisCornerTasks) - len(thisStraightSidedTasks)

		if thisStraightSidedTasks:
			thisPathTasks.append((thisPath, thisStraightSidedTasks))

	if not thisPathTasks:
		return 0, thisRoundShapeCount, thisCurveArcCount

	thisLayer.beginChanges()
	try:
		thisLayer.clearSelection()

		for thisPath, thisTasks in thisPathTasks:
			thisProcessedCount += apply_sharpening_tasks(thisPath, thisTasks)

	finally:
		thisLayer.endChanges()

	return thisProcessedCount, thisRoundShapeCount, thisCurveArcCount


thisFont = Glyphs.font

if thisFont is None:
	Glyphs.showNotification(
		"Auto Sharpen Rounded Corners",
		"No font is open.",
	)

else:
	thisTotalProcessed = 0
	thisTotalRoundShapeArcs = 0
	thisTotalCurveArcs = 0
	thisLayers = list(thisFont.selectedLayers)
	GRID_LENGTH = float(thisFont.gridLength or 0.0)

	thisFont.disableUpdateInterface()
	try:
		for thisLayer in thisLayers:
			thisProcessedCount, thisRoundShapeCount, thisCurveArcCount = sharpen_layer_automatically(thisLayer)
			thisTotalProcessed += thisProcessedCount
			thisTotalRoundShapeArcs += thisRoundShapeCount
			thisTotalCurveArcs += thisCurveArcCount

	finally:
		thisFont.enableUpdateInterface()

	Glyphs.redraw()

	print("Auto Sharpen Rounded Corners: %i corner(s) sharpened." % thisTotalProcessed)

	thisMessage = "Sharpened %i rounded corner%s." % (
		thisTotalProcessed,
		"" if thisTotalProcessed == 1 else "s",
	)

	if thisTotalRoundShapeArcs:
		thisRoundShapeNote = "Left alone %i small arc%s of round shapes (dots, round stroke endings)." % (
			thisTotalRoundShapeArcs,
			"" if thisTotalRoundShapeArcs == 1 else "s",
		)
		print(thisRoundShapeNote)
		thisMessage += " " + thisRoundShapeNote

	if thisTotalCurveArcs:
		thisCurveArcNote = "Left alone %i small arc%s with no straight line running into %s." % (
			thisTotalCurveArcs,
			"" if thisTotalCurveArcs == 1 else "s",
			"it" if thisTotalCurveArcs == 1 else "them",
		)
		print(thisCurveArcNote)
		thisMessage += " " + thisCurveArcNote

	Glyphs.showNotification(
		"Auto Sharpen Rounded Corners",
		thisMessage,
	)
