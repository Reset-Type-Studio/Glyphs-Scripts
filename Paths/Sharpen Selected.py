# MenuTitle: 🎯 Sharpen Selected Rounded Corners
# -*- coding: utf-8 -*-
# Version: 1.1
# Description: Converts the selected rounded corners into sharp corners. Selecting two nodes or handles of a rounded corner is enough.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs, GSNode, CURVE, LINE, OFFCURVE
from Foundation import NSPoint
from math import sqrt

EPSILON = 0.000001

# Más flexible para la selección:
# 2 = basta con seleccionar dos elementos del redondeo: nodos/handles.
# 4 = exige seleccionar los 2 nodos y los 2 handles del redondeo.
MIN_SELECTED_NODES_IN_ROUNDED_CORNER = 2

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


def rounded_corner_is_selected(thisStartNode, thisHandleOneNode, thisHandleTwoNode, thisEndNode):
	"""
	Return True if enough nodes of the rounded corner are selected.
	"""
	thisSelectedCount = 0

	for thisNode in (
		thisStartNode,
		thisHandleOneNode,
		thisHandleTwoNode,
		thisEndNode,
	):
		if thisNode.selected:
			thisSelectedCount += 1

	return thisSelectedCount >= MIN_SELECTED_NODES_IN_ROUNDED_CORNER


def handles_point_to_corner(thisStartNode, thisHandleOneNode, thisHandleTwoNode, thisEndNode, thisCornerPoint):
	"""
	Return True if both handles point towards the corner point.
	In an S-shaped curve the two tangent lines cross behind a handle,
	so that crossing point is not a corner.
	"""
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

	return thisHandleOneProjection > 0 and thisHandleTwoProjection > 0


def selected_rounded_corner_tasks(thisPath):
	"""
	Find selected rounded corner curve segments in a path.

	The accepted cubic pattern is:
	on-curve node, off-curve handle, off-curve handle, curve node.

	The sharp point is calculated from the intersection of the two tangent lines:
	start node → first handle
	end node → second handle

	Return the list of tasks and the number of selected curves that were skipped
	because their handles do not meet in a corner.
	"""
	thisTasks = []
	thisSkippedCount = 0
	thisNodes = thisPath.nodes
	thisNodeCount = len(thisNodes)

	if thisNodeCount < 4:
		return thisTasks, thisSkippedCount

	for thisIndex in range(thisNodeCount):
		if not thisPath.closed and thisIndex + 3 >= thisNodeCount:
			continue

		thisStartNode, thisStartIndex = node_at_index(thisNodes, thisIndex, thisPath.closed)
		thisHandleOneNode, thisHandleOneIndex = node_at_index(thisNodes, thisIndex + 1, thisPath.closed)
		thisHandleTwoNode, thisHandleTwoIndex = node_at_index(thisNodes, thisIndex + 2, thisPath.closed)
		thisEndNode, thisEndIndex = node_at_index(thisNodes, thisIndex + 3, thisPath.closed)

		if None in (
			thisStartNode,
			thisHandleOneNode,
			thisHandleTwoNode,
			thisEndNode,
		):
			continue

		thisCornerIndexes = {
			thisStartIndex,
			thisHandleOneIndex,
			thisHandleTwoIndex,
			thisEndIndex,
		}

		if len(thisCornerIndexes) != 4:
			continue

		if thisStartNode.type == OFFCURVE:
			continue

		if thisHandleOneNode.type != OFFCURVE:
			continue

		if thisHandleTwoNode.type != OFFCURVE:
			continue

		if thisEndNode.type != CURVE:
			continue

		if not rounded_corner_is_selected(
			thisStartNode,
			thisHandleOneNode,
			thisHandleTwoNode,
			thisEndNode,
		):
			continue

		thisCornerPoint = line_intersection(
			thisStartNode.position,
			thisHandleOneNode.position,
			thisEndNode.position,
			thisHandleTwoNode.position,
		)

		if thisCornerPoint is None:
			thisSkippedCount += 1
			continue

		thisCornerPoint = snapped_to_grid(thisCornerPoint)

		if not handles_point_to_corner(
			thisStartNode,
			thisHandleOneNode,
			thisHandleTwoNode,
			thisEndNode,
			thisCornerPoint,
		):
			thisSkippedCount += 1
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

	return thisTasks, thisSkippedCount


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


def sharpen_layer(thisLayer):
	"""
	Sharpen all selected rounded corners in one layer.
	Return the number of sharpened corners and the number of selected curves
	that were skipped because their handles do not meet in a corner.
	"""
	thisPathTasks = []
	thisProcessedCount = 0
	thisSkippedCount = 0

	for thisPath in thisLayer.paths:
		thisTasks, thisPathSkippedCount = selected_rounded_corner_tasks(thisPath)
		thisSkippedCount += thisPathSkippedCount
		if thisTasks:
			thisPathTasks.append((thisPath, thisTasks))

	if not thisPathTasks:
		return 0, thisSkippedCount

	thisLayer.beginChanges()
	try:
		thisLayer.clearSelection()

		for thisPath, thisTasks in thisPathTasks:
			thisProcessedCount += apply_sharpening_tasks(thisPath, thisTasks)

	finally:
		thisLayer.endChanges()

	return thisProcessedCount, thisSkippedCount


thisFont = Glyphs.font

if thisFont is None:
	Glyphs.showNotification(
		"Sharpen Selected Rounded Corners",
		"No font is open.",
	)

else:
	thisTotalProcessed = 0
	thisTotalSkipped = 0
	thisLayers = list(thisFont.selectedLayers)
	GRID_LENGTH = float(thisFont.gridLength or 0.0)

	thisFont.disableUpdateInterface()
	try:
		for thisLayer in thisLayers:
			thisProcessedCount, thisSkippedCount = sharpen_layer(thisLayer)
			thisTotalProcessed += thisProcessedCount
			thisTotalSkipped += thisSkippedCount

	finally:
		thisFont.enableUpdateInterface()

	Glyphs.redraw()

	print("Sharpen Selected Rounded Corners: %i corner(s) sharpened." % thisTotalProcessed)

	thisMessage = "Sharpened %i rounded corner%s." % (
		thisTotalProcessed,
		"" if thisTotalProcessed == 1 else "s",
	)

	if thisTotalSkipped:
		thisSkippedNote = "Skipped %i selected curve%s whose handles do not meet in a corner." % (
			thisTotalSkipped,
			"" if thisTotalSkipped == 1 else "s",
		)
		print(thisSkippedNote)
		thisMessage += " " + thisSkippedNote

	Glyphs.showNotification(
		"Sharpen Selected Rounded Corners",
		thisMessage,
	)
