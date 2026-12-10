# MenuTitle: 💫 Bracket Layers → Alternate Glyphs (Switching Shapes Method)
# -*- coding: utf-8 -*-
# Version: 1.5
# Description: Automates the creation of suffixed glyphs, their components, custom parameters, and feature code for the Alternate Glyphs method found in the Switching Shapes tutorial.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import *
import vanilla
import re
import traceback
from collections import defaultdict

# =============================
# Constants Section
# =============================

STR_DEFAULT_SUFFIX = ".switch"  # Default suffix for alternate glyphs
STR_REMOVE_GLYPHS = "Remove Glyphs"  # Parameter name for glyph removal
STR_RENAME_GLYPHS = "Rename Glyphs"  # Parameter name for glyph renaming
INT_MAIN_COLOR = 6  # Color Purple for alternates made from a glyph's own bracket layers
INT_COMPONENT_COLOR = 7  # Color Blue for alternates of glyphs that only use them as components
INT_STATIC_INSTANCE = 0  # GSInstance.type of a static (non-variable) instance
LIST_FEATURE_TAGS = ["rlig", "rvrn"]  # Features that receive the substitution code
STR_FEATURE_BEGIN = "# BEGIN Alternate Glyphs (generated from bracket layers)"
STR_FEATURE_END = "# END Alternate Glyphs"
STR_USER_DATA = "com.resettype.BracketLayersToAlternates"  # On each alternate: the glyph and the condition it was made for

# =============================
# Functions Section
# =============================

# ----- Reading bracket layers -----
# A condition is a tuple of (axisIndex, min, max), one entry per axis that has a rule.
# It is read from the layer's "axisRules" attribute, never from the layer name:
# the name carries the master name and uses the system's decimal separator.

def lookupValue(thisContainer, thisKey):
    """Read a key or index from a dictionary, list or proxy without raising."""
    try:
        return thisContainer[thisKey]
    except Exception:
        return None

def getLayerAttribute(thisLayer, strKey):
    """Read a layer attribute ('axisRules', 'coordinates'), or None if it is not set."""
    try:
        return thisLayer.attributes[strKey]
    except Exception:
        return None

def getCondition(thisLayer, listAxes):
    """Return the bracket condition of a layer, or None if it is not a bracket layer."""
    theseRules = getLayerAttribute(thisLayer, "axisRules")
    if not theseRules:
        return None

    boolByAxisId = hasattr(theseRules, "keys")
    listCondition = []
    for intAxisIndex, thisAxis in enumerate(listAxes):
        thisRule = lookupValue(theseRules, thisAxis.axisId if boolByAxisId else intAxisIndex)
        if not thisRule:
            continue
        fltMin = lookupValue(thisRule, "min")
        fltMax = lookupValue(thisRule, "max")
        if fltMin is None and fltMax is None:
            continue
        listCondition.append((
            intAxisIndex,
            None if fltMin is None else round(float(fltMin), 4),
            None if fltMax is None else round(float(fltMax), 4),
        ))

    return tuple(listCondition) if listCondition else None

def getCoordinatesKey(thisLayer):
    """Return a comparable version of the layer's intermediate (brace) coordinates, or None."""
    theseCoordinates = getLayerAttribute(thisLayer, "coordinates")
    if not theseCoordinates:
        return None
    if hasattr(theseCoordinates, "keys"):
        return tuple(sorted((str(thisKey), round(float(theseCoordinates[thisKey]), 4)) for thisKey in theseCoordinates.keys()))
    return tuple(round(float(fltValue), 4) for fltValue in theseCoordinates)

def isMasterLayer(thisLayer):
    """True for the main layer of a master."""
    return thisLayer.layerId == thisLayer.associatedMasterId

def isRelevantLayer(thisLayer, listAxes):
    """True for the layers that end up in the exported font (master, intermediate and bracket layers)."""
    return isMasterLayer(thisLayer) or getCondition(thisLayer, listAxes) is not None or getCoordinatesKey(thisLayer) is not None

# ----- Working with conditions -----

def conditionSortKey(thisCondition):
    """Sort key that copes with open ranges."""
    return tuple((
        intAxisIndex,
        float("-inf") if fltMin is None else fltMin,
        float("inf") if fltMax is None else fltMax,
    ) for intAxisIndex, fltMin, fltMax in thisCondition)

def conditionImplies(thisCondition, otherCondition):
    """True if every location inside thisCondition is also inside otherCondition."""
    dictRanges = {intAxisIndex: (fltMin, fltMax) for intAxisIndex, fltMin, fltMax in thisCondition}
    for intAxisIndex, fltOtherMin, fltOtherMax in otherCondition:
        if intAxisIndex not in dictRanges:
            return False
        fltMin, fltMax = dictRanges[intAxisIndex]
        if fltOtherMin is not None and (fltMin is None or fltMin < fltOtherMin):
            return False
        if fltOtherMax is not None and (fltMax is None or fltMax > fltOtherMax):
            return False
    return True

def conditionsOverlap(thisCondition, otherCondition):
    """True if some location satisfies both conditions."""
    dictRanges = {intAxisIndex: (fltMin, fltMax) for intAxisIndex, fltMin, fltMax in thisCondition}
    for intAxisIndex, fltOtherMin, fltOtherMax in otherCondition:
        if intAxisIndex not in dictRanges:
            continue
        fltMin, fltMax = dictRanges[intAxisIndex]
        fltLow = max(float("-inf") if fltMin is None else fltMin, float("-inf") if fltOtherMin is None else fltOtherMin)
        fltHigh = min(float("inf") if fltMax is None else fltMax, float("inf") if fltOtherMax is None else fltOtherMax)
        if fltLow >= fltHigh:
            return False
    return True

def conditionMatchesLocation(thisCondition, listLocation):
    """True if an instance at listLocation (internal axis values) uses the bracket layer.
    Same limits as Glyphs: an instance exactly on the minimum or the maximum is inside."""
    for intAxisIndex, fltMin, fltMax in thisCondition:
        if intAxisIndex >= len(listLocation):
            return False
        fltValue = listLocation[intAxisIndex]
        if fltMin is not None and fltValue < fltMin:
            return False
        if fltMax is not None and fltValue > fltMax:
            return False
    return True

def formatNumber(fltValue):
    """Write a number for feature code: no trailing zeros, always a decimal point."""
    if fltValue == int(fltValue):
        return str(int(fltValue))
    return ("%.4f" % fltValue).rstrip("0").rstrip(".")

def conditionToText(thisCondition, listAxes):
    """Write a condition the way Glyphs feature code expects it, e.g. '600 < wght, wdth < 90'."""
    listParts = []
    for intAxisIndex, fltMin, fltMax in thisCondition:
        strText = listAxes[intAxisIndex].axisTag
        if fltMin is not None:
            strText = f"{formatNumber(fltMin)} < {strText}"
        if fltMax is not None:
            strText = f"{strText} < {formatNumber(fltMax)}"
        listParts.append(strText)
    return ", ".join(listParts)

def textToCondition(strText, listAxes):
    """Read back a condition written by conditionToText. Returns None if it is something else."""
    dictAxisIndexes = {thisAxis.axisTag: intAxisIndex for intAxisIndex, thisAxis in enumerate(listAxes)}
    listCondition = []
    for strPart in strText.split(","):
        listTokens = [strToken.strip() for strToken in strPart.split("<")]
        listTagPositions = [intPosition for intPosition, strToken in enumerate(listTokens) if strToken in dictAxisIndexes]
        if len(listTagPositions) != 1 or listTagPositions[0] > 1 or not 2 <= len(listTokens) <= listTagPositions[0] + 2:
            return None
        intTagPosition = listTagPositions[0]
        try:
            fltMin = round(float(listTokens[0]), 4) if intTagPosition == 1 else None
            fltMax = round(float(listTokens[-1]), 4) if len(listTokens) > intTagPosition + 1 else None
        except ValueError:
            return None
        listCondition.append((dictAxisIndexes[listTokens[intTagPosition]], fltMin, fltMax))
    return tuple(sorted(listCondition, key=lambda thisRange: thisRange[0]))

# ----- Analysing the font -----

def collectOwnConditions(thisFont, listAxes):
    """Map each glyph that has bracket layers to the set of conditions of those layers."""
    dictOwnConditions = {}
    for thisGlyph in thisFont.glyphs:
        setConditions = set()
        for thisLayer in thisGlyph.layers:
            thisCondition = getCondition(thisLayer, listAxes)
            if thisCondition is not None:
                setConditions.add(thisCondition)
        if setConditions:
            dictOwnConditions[thisGlyph.name] = setConditions
    return dictOwnConditions

def createComponentMapping(thisFont, listAxes):
    """Map each glyph to the names of the glyphs it uses as components."""
    dictComponents = {}
    for thisGlyph in thisFont.glyphs:
        setNames = set()
        for thisLayer in thisGlyph.layers:
            if not isRelevantLayer(thisLayer, listAxes):
                continue  # Backup layers do not count
            for thisComponent in thisLayer.components:
                setNames.add(thisComponent.componentName)
        if setNames:
            dictComponents[thisGlyph.name] = setNames
    return dictComponents

def collectAllConditions(dictOwnConditions, dictComponents):
    """Add to each glyph the conditions it inherits from its components, at any nesting depth."""
    dictAllConditions = {}

    def resolveGlyph(strGlyphName, setInProgress):
        if strGlyphName in dictAllConditions:
            return dictAllConditions[strGlyphName]
        if strGlyphName in setInProgress:
            return set()  # Circular component reference
        setInProgress.add(strGlyphName)
        setConditions = set(dictOwnConditions.get(strGlyphName, ()))
        for strComponentName in dictComponents.get(strGlyphName, ()):
            setConditions |= resolveGlyph(strComponentName, setInProgress)
        setInProgress.discard(strGlyphName)
        dictAllConditions[strGlyphName] = setConditions
        return setConditions

    for strGlyphName in set(dictOwnConditions) | set(dictComponents):
        resolveGlyph(strGlyphName, set())

    return {strGlyphName: setConditions for strGlyphName, setConditions in dictAllConditions.items() if setConditions}

def collectEarlierAlternates(thisFont, listAxes):
    """Find the alternates made by earlier runs.
    Returns {(glyph name, condition): alternate name}, the names of the alternates this script created,
    and the (glyph name, condition) pairs whose bracket layers it erased."""
    dictEarlier = {}
    setOwnAlternates = set()
    setErased = set()

    # Alternates carry the glyph and the condition they were made for (since version 1.5)
    for thisGlyph in sorted(thisFont.glyphs, key=lambda thisGlyph: len(thisGlyph.name)):
        thisRecord = thisGlyph.userData[STR_USER_DATA]
        if not thisRecord:
            continue
        setOwnAlternates.add(thisGlyph.name)
        thisCondition = textToCondition(str(thisRecord["condition"]), listAxes)
        if thisCondition and thisFont.glyphs[thisRecord["source"]]:
            thisKey = (str(thisRecord["source"]), thisCondition)
            dictEarlier.setdefault(thisKey, thisGlyph.name)
            if thisRecord["erased"]:
                setErased.add(thisKey)

    # For alternates of earlier versions, read the feature code
    for thisFeature in thisFont.features:
        strCode = thisFeature.code or ""
        intBegin, intEnd = strCode.find(STR_FEATURE_BEGIN), strCode.find(STR_FEATURE_END)
        if thisFeature.name not in LIST_FEATURE_TAGS:
            continue
        if intBegin != -1 and intEnd > intBegin:
            strCode = strCode[intBegin:intEnd]
        elif not isCodeFromOlderVersion(strCode):
            continue
        thisCondition = None
        for strLine in strCode.splitlines():
            strLine = strLine.strip().rstrip(";")
            if strLine.startswith("condition "):
                thisCondition = textToCondition(strLine[len("condition "):], listAxes)
            elif strLine.startswith("sub ") and " by " in strLine and thisCondition:
                strGlyphName, strAlternateName = [strName.strip() for strName in strLine[len("sub "):].split(" by ", 1)]
                thisAlternate = thisFont.glyphs[strAlternateName]
                if thisAlternate and thisFont.glyphs[strGlyphName]:
                    dictEarlier.setdefault((strGlyphName, thisCondition), strAlternateName)
                    if thisAlternate.color in (INT_MAIN_COLOR, INT_COMPONENT_COLOR):
                        setOwnAlternates.add(strAlternateName)

    return dictEarlier, setOwnAlternates, setErased

def orderConditions(dictAllConditions, dictEarlierNumbers):
    """Return the conditions with the most specific ones first, and the suffix number of each.
    Conditions keep the number they got in an earlier run. Of the new ones, the condition used
    by most glyphs gets the first free number: 1 is the plain suffix, the next ones get 2, 3..."""
    dictUsage = defaultdict(int)
    for setConditions in dictAllConditions.values():
        for thisCondition in setConditions:
            dictUsage[thisCondition] += 1
    listConditions = list(dictUsage)

    dictSuffixNumber = {}
    listByUsage = sorted(listConditions, key=lambda thisCondition: (-dictUsage[thisCondition], conditionSortKey(thisCondition)))
    for thisCondition in listByUsage:
        intNumber = dictEarlierNumbers.get(thisCondition)
        if intNumber and intNumber not in dictSuffixNumber.values():
            dictSuffixNumber[thisCondition] = intNumber
    for thisCondition in listByUsage:
        if thisCondition not in dictSuffixNumber:
            dictSuffixNumber[thisCondition] = next(intNumber for intNumber in range(1, len(listConditions) + len(dictSuffixNumber) + 2) if intNumber not in dictSuffixNumber.values())

    def countImplied(thisCondition):
        return sum(1 for otherCondition in listConditions if otherCondition != thisCondition and conditionImplies(thisCondition, otherCondition))

    listOrdered = sorted(listConditions, key=lambda thisCondition: (-countImplied(thisCondition), dictSuffixNumber[thisCondition]))
    return listOrdered, dictSuffixNumber

def findOverlapWarnings(dictAllConditions, listAxes):
    """List the glyphs whose conditions overlap only partly: only one alternate can be active there."""
    listWarnings = []
    for strGlyphName in sorted(dictAllConditions):
        listConditions = sorted(dictAllConditions[strGlyphName], key=conditionSortKey)
        for intIndex, thisCondition in enumerate(listConditions):
            for otherCondition in listConditions[intIndex + 1:]:
                if conditionImplies(thisCondition, otherCondition) or conditionImplies(otherCondition, thisCondition):
                    continue
                if conditionsOverlap(thisCondition, otherCondition):
                    listWarnings.append(f"{strGlyphName}: '{conditionToText(thisCondition, listAxes)}' and '{conditionToText(otherCondition, listAxes)}' overlap partly; check where both apply.")
    return listWarnings

# ----- Creating the alternate glyphs -----

def createAlternateGlyph(thisFont, thisSourceGlyph, strNewGlyphName, listApplicable, dictPlan, listAxes, intColor):
    """Duplicate a glyph as its alternate for one condition.
    listApplicable holds that condition followed by the wider conditions it falls inside."""
    thisNewGlyph = thisSourceGlyph.copy()
    thisNewGlyph.name = strNewGlyphName
    thisNewGlyph.color = intColor
    thisFont.glyphs.append(thisNewGlyph)

    # Step 1: Choose, for each master (or intermediate location), the bracket layer to use
    dictChosen = {}
    listLayerIdsToRemove = []
    for thisLayer in list(thisNewGlyph.layers):
        thisCondition = getCondition(thisLayer, listAxes)
        if thisCondition is None:
            continue
        if thisCondition not in listApplicable:
            listLayerIdsToRemove.append(thisLayer.layerId)
            continue
        intRank = listApplicable.index(thisCondition)
        thisKey = (thisLayer.associatedMasterId, getCoordinatesKey(thisLayer))
        if thisKey in dictChosen and dictChosen[thisKey][0] <= intRank:
            listLayerIdsToRemove.append(thisLayer.layerId)
            continue
        if thisKey in dictChosen:
            listLayerIdsToRemove.append(dictChosen[thisKey][1].layerId)
        dictChosen[thisKey] = (intRank, thisLayer)

    # Step 2: Turn the chosen bracket layers into regular layers
    for (strMasterId, coordinatesKey), (intRank, thisLayer) in dictChosen.items():
        if coordinatesKey is None:
            # The whole bracket layer (paths, anchors, width, hints…) becomes the master layer
            thisNewLayer = thisLayer.copy()
            del thisNewLayer.attributes["axisRules"]
            thisNewGlyph.layers[strMasterId] = thisNewLayer
            listLayerIdsToRemove.append(thisLayer.layerId)
        else:
            # Intermediate layer with a condition: it stays, without the condition,
            # and replaces the plain intermediate layer at the same location
            for otherLayer in list(thisNewGlyph.layers):
                if otherLayer.layerId == thisLayer.layerId or otherLayer.associatedMasterId != strMasterId:
                    continue
                if getCondition(otherLayer, listAxes) is None and getCoordinatesKey(otherLayer) == coordinatesKey:
                    listLayerIdsToRemove.append(otherLayer.layerId)
            del thisLayer.attributes["axisRules"]

    for strLayerId in set(listLayerIdsToRemove):
        del thisNewGlyph.layers[strLayerId]

    # Step 3: Point the components to the alternates that are active under this condition
    for thisLayer in thisNewGlyph.layers:
        for thisComponent in thisLayer.components:
            strComponentName = thisComponent.componentName
            for thisCondition in listApplicable:
                if (strComponentName, thisCondition) in dictPlan:
                    thisComponent.componentName = dictPlan[(strComponentName, thisCondition)]
                    break

    return thisNewGlyph

def eraseBracketLayers(thisFont, listGlyphNames, listAxes):
    """Erase bracket layers from the provided glyphs."""
    for strGlyphName in listGlyphNames:
        thisGlyph = thisFont.glyphs[strGlyphName]
        if not thisGlyph:
            continue
        for thisLayer in list(thisGlyph.layers):
            if getCondition(thisLayer, listAxes) is not None:
                del thisGlyph.layers[thisLayer.layerId]

# ----- Custom parameters -----

def addCustomParametersToInstances(thisFont, dictPlan, listOrdered, listSuffixes):
    """Add 'Rename Glyphs' to the static instances that sit inside a condition, and 'Remove Glyphs' to all of them.
    Returns a list of (instance name, number of glyphs switched)."""
    listRemoveValues = [f"*{strSuffix}" for strSuffix in listSuffixes]
    setManagedPairs = {f"{strGlyphName}={strAlternateName}" for (strGlyphName, thisCondition), strAlternateName in dictPlan.items()}

    # Glyphs that can be switched: both the original and the alternate are exported
    dictAlternatesByGlyph = defaultdict(dict)
    for (strGlyphName, thisCondition), strAlternateName in dictPlan.items():
        thisGlyph = thisFont.glyphs[strGlyphName]
        thisAlternate = thisFont.glyphs[strAlternateName]
        if thisGlyph and thisAlternate and thisGlyph.export and thisAlternate.export:
            dictAlternatesByGlyph[strGlyphName][thisCondition] = strAlternateName

    listSummary = []
    for thisInstance in thisFont.instances:
        if thisInstance.type != INT_STATIC_INSTANCE:
            continue  # The variable font switches through the feature code
        listLocation = [float(fltValue) for fltValue in thisInstance.axes]

        # For each glyph, the most specific condition that the instance satisfies wins
        listPairs = []
        for strGlyphName in sorted(dictAlternatesByGlyph):
            for thisCondition in listOrdered:
                if thisCondition in dictAlternatesByGlyph[strGlyphName] and conditionMatchesLocation(thisCondition, listLocation):
                    listPairs.append(f"{strGlyphName}={dictAlternatesByGlyph[strGlyphName][thisCondition]}")
                    break

        # Rename Glyphs: keep entries the user added, replace the ones this script manages
        listExisting = [str(strEntry) for strEntry in (thisInstance.customParameters[STR_RENAME_GLYPHS] or [])]
        listRenameValues = [strEntry for strEntry in listExisting if strEntry not in setManagedPairs] + listPairs
        if listRenameValues:
            thisInstance.customParameters[STR_RENAME_GLYPHS] = listRenameValues
        elif listExisting:
            del thisInstance.customParameters[STR_RENAME_GLYPHS]

        # Remove Glyphs: add the alternates to whatever is already there
        listExisting = [str(strEntry) for strEntry in (thisInstance.customParameters[STR_REMOVE_GLYPHS] or [])]
        thisInstance.customParameters[STR_REMOVE_GLYPHS] = listExisting + [strValue for strValue in listRemoveValues if strValue not in listExisting]

        listSummary.append((thisInstance.name, len(listPairs)))

    return listSummary

# ----- Feature code -----

def buildFeatureCode(thisFont, dictPlan, listOrdered, listAxes):
    """Create the substitution code. Returns the code and the glyphs left out because they are not exported."""
    listLines = [STR_FEATURE_BEGIN, "#ifdef VARIABLE"]
    setLeftOut = set()

    # The most specific conditions go first, so that they win where two of them apply
    for thisCondition in listOrdered:
        listSubstitutions = []
        for (strGlyphName, planCondition), strAlternateName in dictPlan.items():
            if planCondition != thisCondition:
                continue
            thisGlyph = thisFont.glyphs[strGlyphName]
            thisAlternate = thisFont.glyphs[strAlternateName]
            if not thisGlyph or not thisAlternate:
                continue
            if not thisGlyph.export or not thisAlternate.export:
                setLeftOut.add(strGlyphName)  # Glyphs that are not exported cannot appear in feature code
                continue
            listSubstitutions.append(f"sub {strGlyphName} by {strAlternateName};")
        if not listSubstitutions:
            continue
        listLines.append(f"condition {conditionToText(thisCondition, listAxes)};")
        listLines.extend(sorted(listSubstitutions))
        listLines.append("")

    listLines.extend(["#endif", STR_FEATURE_END])
    return "\n".join(listLines), sorted(setLeftOut)

def isCodeFromOlderVersion(strCode):
    """True if the whole feature was written by an earlier version of this script (no markers)."""
    listLines = [strLine.strip() for strLine in strCode.strip().splitlines() if strLine.strip()]
    if len(listLines) < 2 or listLines[0] != "#ifdef VARIABLE" or listLines[-1] != "#endif":
        return False
    return all(strLine.startswith(("condition ", "sub ")) for strLine in listLines[1:-1])

def addOrUpdateFeature(thisFont, strFeatureTag, strFeatureCode):
    """Add the code to the feature with the given tag, keeping any other code the feature already has."""
    thisFeature = None
    for otherFeature in thisFont.features:
        if otherFeature.name == strFeatureTag:
            thisFeature = otherFeature
            break

    if thisFeature is None:
        thisFont.features.append(GSFeature(strFeatureTag, strFeatureCode))
        return

    strExistingCode = thisFeature.code or ""
    intBegin = strExistingCode.find(STR_FEATURE_BEGIN)
    intEnd = strExistingCode.find(STR_FEATURE_END)
    if intBegin != -1 and intEnd > intBegin:
        strNewCode = strExistingCode[:intBegin] + strFeatureCode + strExistingCode[intEnd + len(STR_FEATURE_END):]
    elif not strExistingCode.strip() or isCodeFromOlderVersion(strExistingCode):
        strNewCode = strFeatureCode
    else:
        strNewCode = strExistingCode.rstrip() + "\n\n" + strFeatureCode

    if thisFeature.automatic:
        thisFeature.automatic = False  # Otherwise Glyphs would overwrite the code on the next update
    thisFeature.code = strNewCode

# ----- Results -----

def createNewTabWithSwitchGlyphs(thisFont, listCreatedMain, listCreatedComponents):
    """Open a new tab in Glyphs with the new glyphs organized into Non-Component and Component sections."""
    strNonComponentHeader = "Created Glyphs:\n" + " ".join(f"/{strName}" for strName in sorted(listCreatedMain))
    strComponentHeader = "Components:\n" + " ".join(f"/{strName}" for strName in sorted(listCreatedComponents))
    strTabContent = f"{strNonComponentHeader}\n\n{strComponentHeader}"

    thisFont.newTab(strTabContent)

def showFinalReport(dictReport):
    """Display the final report in a Vanilla window."""
    listLines = [
        "INITIAL SEARCH:",
        f"Glyphs with Bracket Layers: {dictReport['intBracketGlyphs']}",
        f"Glyphs using them as components: {dictReport['intComponentGlyphs']}",
        "",
        "CONDITIONS FOUND:",
    ]
    for strSuffix, strConditionText, intGlyphCount in dictReport["listConditions"]:
        listLines.append(f"· {strSuffix}  ←  {strConditionText}  ({intGlyphCount} {'glyph' if intGlyphCount == 1 else 'glyphs'})")

    listLines += [
        "",
        "CREATED GLYPHS:",
        f"· Alternates from bracket layers: {len(dictReport['listCreatedMain'])}",
        f"· Alternates from components: {len(dictReport['listCreatedComponents'])}",
        f"· Total created = {len(dictReport['listCreatedMain']) + len(dictReport['listCreatedComponents'])}",
    ]
    if dictReport["listSkipped"]:
        listLines.append(f"· Already in the font, left untouched: {', '.join(dictReport['listSkipped'])}")

    listLines += ["", "OTHER ACTIONS:"]
    if dictReport["boolAddFeatures"]:
        listLines.append(f"· Added the substitution code to {' & '.join(LIST_FEATURE_TAGS)}")
        if dictReport["listLeftOut"]:
            listLines.append(f"  Not exported, left out of the code: {', '.join(dictReport['listLeftOut'])}")
    if dictReport["boolAddCustomParams"]:
        listLines.append(f"· Added '{STR_REMOVE_GLYPHS}' ({', '.join('*' + strSuffix for strSuffix in dictReport['listSuffixes'])}) to the static instances")
        listLines.append(f"· Added '{STR_RENAME_GLYPHS}' to the static instances inside a condition:")
        for strInstanceName, intSwitched in dictReport["listInstanceSummary"]:
            listLines.append(f"    {strInstanceName}: {str(intSwitched) + (' glyph switched' if intSwitched == 1 else ' glyphs switched') if intSwitched else 'no switch'}")
    if dictReport["listKept"]:
        listLines.append(f"· Kept from earlier runs, their bracket layers are already erased: {', '.join(dictReport['listKept'])}")
    if dictReport["boolEraseBrackets"]:
        listLines.append("· Erased existing bracket layers")
        if dictReport["listNotErased"]:
            listLines.append(f"  Not erased in {', '.join(dictReport['listNotErased'])}: a glyph with the name of the alternate was already in the font and this script did not make it")
    else:
        listLines.append("· Bracket layers kept: Glyphs still exports its own alternates from them, erase them before the final export")

    if dictReport["listWarnings"]:
        listLines += ["", "WARNINGS:"] + [f"· {strWarning}" for strWarning in dictReport["listWarnings"]]

    strReportText = "\n".join(listLines)

    class FinalReportWindow:
        """Display a Vanilla UI window showing the final report."""
        def __init__(self):
            self.uiWindow = vanilla.Window((600, 500), "Final Report", minSize=(600, 500))
            self.uiWindow.txtReport = vanilla.TextEditor((10, 10, -10, -40), strReportText, readOnly=True)
            self.uiWindow.btnClose = vanilla.Button((-100, -30, -10, 20), "Close", callback=self.closeWindow)
            self.uiWindow.open()

        def closeWindow(self, sender):
            """Close the report window."""
            self.uiWindow.close()

    FinalReportWindow()

# =============================
# Main Execution
# =============================

def cleanSuffix(strSuffix):
    """Make sure the suffix is usable in a glyph name and starts with a period."""
    strSuffix = re.sub(r"[^A-Za-z0-9._]", "", strSuffix or "").strip(".")
    return f".{strSuffix}" if strSuffix else STR_DEFAULT_SUFFIX

def numberedSuffix(strSuffix, intNumber):
    """Suffix for the nth condition: '.switch', '.switch2', '.switch3'… ('.ss01', '.ss01_2'… if it ends in a digit)."""
    if intNumber == 1:
        return strSuffix
    return f"{strSuffix}_{intNumber}" if strSuffix[-1].isdigit() else f"{strSuffix}{intNumber}"

def suffixNumber(strAlternateSuffix, strSuffix):
    """Reverse of numberedSuffix: the number of a suffix, or None if it is not based on strSuffix."""
    for intNumber in range(1, 100):
        if numberedSuffix(strSuffix, intNumber) == strAlternateSuffix:
            return intNumber
    return None

def executeMainScript(strSuffix, boolAddFeatures, boolAddCustomParams, boolEraseBrackets, boolOpenInNewTab):
    """Main function to execute the entire process of alternate glyph generation."""
    thisFont = Glyphs.font  # Ensure the font is accessed in the function scope
    if not thisFont:
        Message("Please open a font and try again.", "No font is open")
        return

    strSuffix = cleanSuffix(strSuffix)
    listAxes = list(thisFont.axes)

    # Step 1: Collect glyphs with bracket layers and the glyphs that use them as components
    dictOwnConditions = collectOwnConditions(thisFont, listAxes)
    if not dictOwnConditions:
        Message("None of the glyphs in this font has bracket layers.", "No bracket layers found")
        return
    dictComponents = createComponentMapping(thisFont, listAxes)
    dictAllConditions = collectAllConditions(dictOwnConditions, dictComponents)

    # Alternates made by an earlier run are not sources
    reAlternateName = re.compile(re.escape(strSuffix) + r"(_?\d+)?$")
    dictAllConditions = {strGlyphName: setConditions for strGlyphName, setConditions in dictAllConditions.items() if not reAlternateName.search(strGlyphName)}

    # Alternates of glyphs whose bracket layers were erased in an earlier run still have to be switched
    # (but not those of a bracket layer that now has another condition)
    dictEarlier, setOwnAlternates, setErased = collectEarlierAlternates(thisFont, listAxes)
    dictKept = {}
    for thisKey, strAlternateName in dictEarlier.items():
        strGlyphName, thisCondition = thisKey
        if strGlyphName not in dictAllConditions or (thisKey in setErased and thisCondition not in dictAllConditions[strGlyphName]):
            dictKept[thisKey] = strAlternateName
    dictPlannedConditions = defaultdict(set, {strGlyphName: set(setConditions) for strGlyphName, setConditions in dictAllConditions.items()})
    for strGlyphName, thisCondition in dictKept:
        dictPlannedConditions[strGlyphName].add(thisCondition)

    # Step 2: Decide the name of each alternate (one per glyph and condition)
    dictEarlierNumbers = {}
    dictEarlierNames = {}
    for (strGlyphName, thisCondition), strAlternateName in dictEarlier.items():
        intNumber = suffixNumber(strAlternateName[len(strGlyphName):], strSuffix) if strAlternateName.startswith(strGlyphName) else None
        if intNumber:
            dictEarlierNumbers.setdefault(thisCondition, intNumber)
            dictEarlierNames[(strGlyphName, thisCondition)] = strAlternateName
    listOrdered, dictSuffixNumber = orderConditions(dictPlannedConditions, dictEarlierNumbers)
    dictSuffixes = {thisCondition: numberedSuffix(strSuffix, intNumber) for thisCondition, intNumber in dictSuffixNumber.items()}
    dictPlan = dict(dictKept)
    for strGlyphName, setConditions in dictAllConditions.items():
        # The alternates the glyph already has keep their names
        setTaken = {strAlternateName for thisKey, strAlternateName in dictKept.items() if thisKey[0] == strGlyphName}
        dictNames = {thisCondition: dictEarlierNames[(strGlyphName, thisCondition)] for thisCondition in setConditions if (strGlyphName, thisCondition) in dictEarlierNames}
        for thisCondition in sorted(setConditions - set(dictNames), key=dictSuffixNumber.get):
            intNumber = dictSuffixNumber[thisCondition]
            while strGlyphName + numberedSuffix(strSuffix, intNumber) in setTaken | set(dictNames.values()):
                intNumber += 1
            dictNames[thisCondition] = strGlyphName + numberedSuffix(strSuffix, intNumber)
        for thisCondition, strAlternateName in dictNames.items():
            dictPlan[(strGlyphName, thisCondition)] = strAlternateName
    listSuffixes = [dictSuffixes[thisCondition] for thisCondition in sorted(dictSuffixes, key=dictSuffixNumber.get)]
    for (strGlyphName, thisCondition), strAlternateName in dictPlan.items():
        if not any(strAlternateName.endswith(strUsedSuffix) for strUsedSuffix in listSuffixes):
            listSuffixes.append(strAlternateName[len(strGlyphName):] if strAlternateName.startswith(strGlyphName + ".") else strAlternateName)

    listCreatedMain, listCreatedComponents, listSkipped = [], [], []
    listLeftOut, listInstanceSummary, listNotErased = [], [], []

    thisFont.disableUpdateInterface()
    try:
        # Step 3: Create the alternate glyphs
        for strGlyphName in [thisGlyph.name for thisGlyph in thisFont.glyphs]:
            if strGlyphName not in dictAllConditions:
                continue
            thisSourceGlyph = thisFont.glyphs[strGlyphName]
            for thisCondition in listOrdered:
                if thisCondition not in dictAllConditions[strGlyphName]:
                    continue
                strNewGlyphName = dictPlan[(strGlyphName, thisCondition)]
                dictRecord = {"source": strGlyphName, "condition": conditionToText(thisCondition, listAxes), "erased": 0}
                if thisFont.glyphs[strNewGlyphName]:
                    listSkipped.append(strNewGlyphName)
                    if strNewGlyphName in setOwnAlternates:
                        thisFont.glyphs[strNewGlyphName].userData[STR_USER_DATA] = dictRecord
                    continue
                boolOwn = strGlyphName in dictOwnConditions
                listApplicable = [otherCondition for otherCondition in listOrdered if otherCondition == thisCondition or conditionImplies(thisCondition, otherCondition)]
                listApplicable.sort(key=lambda otherCondition: otherCondition != thisCondition)  # The condition itself first
                thisNewGlyph = createAlternateGlyph(thisFont, thisSourceGlyph, strNewGlyphName, listApplicable, dictPlan, listAxes, INT_MAIN_COLOR if boolOwn else INT_COMPONENT_COLOR)
                thisNewGlyph.userData[STR_USER_DATA] = dictRecord
                setOwnAlternates.add(strNewGlyphName)
                (listCreatedMain if boolOwn else listCreatedComponents).append(strNewGlyphName)

        # Step 4: Generate feature code if required
        if boolAddFeatures:
            strFeatureCode, listLeftOut = buildFeatureCode(thisFont, dictPlan, listOrdered, listAxes)
            for strFeatureTag in LIST_FEATURE_TAGS:
                addOrUpdateFeature(thisFont, strFeatureTag, strFeatureCode)

        # Step 5: Add custom parameters to instances if enabled
        if boolAddCustomParams:
            listInstanceSummary = addCustomParametersToInstances(thisFont, dictPlan, listOrdered, listSuffixes)

        # Step 6: Erase bracket layers from original glyphs if enabled, but only where this script made the alternates:
        # if there was another glyph with that name, the bracket layers are the only copy of the drawing
        if boolEraseBrackets:
            listToErase = []
            for strGlyphName in dictOwnConditions:
                if strGlyphName not in dictAllConditions:
                    continue
                boolSafe = all(dictPlan[(strGlyphName, thisCondition)] in setOwnAlternates for thisCondition in dictOwnConditions[strGlyphName])
                (listToErase if boolSafe else listNotErased).append(strGlyphName)
            eraseBracketLayers(thisFont, listToErase, listAxes)

            # Note it on the alternates, so that the next run keeps switching them
            dictRemaining = collectAllConditions(collectOwnConditions(thisFont, listAxes), dictComponents)
            for (strGlyphName, thisCondition), strAlternateName in dictPlan.items():
                if strAlternateName in setOwnAlternates and thisCondition not in dictRemaining.get(strGlyphName, ()):
                    thisFont.glyphs[strAlternateName].userData[STR_USER_DATA] = {"source": strGlyphName, "condition": conditionToText(thisCondition, listAxes), "erased": 1}
    finally:
        thisFont.enableUpdateInterface()

    # Step 7: Open new tab with generated glyphs if enabled
    if boolOpenInNewTab and (listCreatedMain or listCreatedComponents):
        createNewTabWithSwitchGlyphs(thisFont, listCreatedMain, listCreatedComponents)

    # Step 8: Show final report
    showFinalReport({
        "intBracketGlyphs": len([strGlyphName for strGlyphName in dictOwnConditions if strGlyphName in dictAllConditions]),
        "intComponentGlyphs": len([strGlyphName for strGlyphName in dictAllConditions if strGlyphName not in dictOwnConditions]),
        "listConditions": [
            (dictSuffixes[thisCondition], conditionToText(thisCondition, listAxes), sum(1 for setConditions in dictPlannedConditions.values() if thisCondition in setConditions))
            for thisCondition in sorted(dictSuffixes, key=lambda thisCondition: dictSuffixNumber[thisCondition])
        ],
        "listCreatedMain": listCreatedMain,
        "listCreatedComponents": listCreatedComponents,
        "listSkipped": listSkipped,
        "listKept": sorted(set(dictKept.values())),
        "listNotErased": listNotErased,
        "listSuffixes": listSuffixes,
        "listLeftOut": listLeftOut,
        "listInstanceSummary": listInstanceSummary,
        "listWarnings": findOverlapWarnings(dictAllConditions, listAxes),
        "boolEraseBrackets": boolEraseBrackets,
        "boolAddCustomParams": boolAddCustomParams,
        "boolAddFeatures": boolAddFeatures,
    })

class SuffixInputWindow:
    """Vanilla UI window for user input options."""
    def __init__(self):
        self.uiWindow = vanilla.Window((300, 240), "Set Alternate Glyphs Options", minSize=(300, 240))

        # UI Elements
        self.uiWindow.txtLabel = vanilla.TextBox((15, 15, -15, 20), "Enter the desired suffix for alternate glyphs:")
        self.uiWindow.inputField = vanilla.EditText((15, 40, -15, 20), STR_DEFAULT_SUFFIX)
        self.uiWindow.chkCustomParams = vanilla.CheckBox((15, 70, -15, 20), "Add custom parameters to instances", value=True)
        self.uiWindow.chkFeatures = vanilla.CheckBox((15, 100, -15, 20), "Add feature code", value=True)
        self.uiWindow.chkOpenTab = vanilla.CheckBox((15, 130, -15, 20), "Open in a new tab", value=True)
        self.uiWindow.chkErase = vanilla.CheckBox((15, 160, -15, 20), "Erase existing bracket layers", value=False)
        self.uiWindow.btnGenerate = vanilla.Button((15, 200, -15, 20), "Generate Alternate Glyphs", callback=self.generateOutput)

        self.uiWindow.open()

    def generateOutput(self, sender):
        """Extract input values and execute the process."""
        strSuffix = self.uiWindow.inputField.get()
        boolEraseBrackets = self.uiWindow.chkErase.get()
        boolAddCustomParams = self.uiWindow.chkCustomParams.get()
        boolAddFeatures = self.uiWindow.chkFeatures.get()
        boolOpenInNewTab = self.uiWindow.chkOpenTab.get()
        self.uiWindow.close()

        try:
            executeMainScript(strSuffix, boolAddFeatures, boolAddCustomParams, boolEraseBrackets, boolOpenInNewTab)
        except Exception:
            # Show the error instead of failing silently
            print(traceback.format_exc())
            Glyphs.showMacroWindow()
            Message("Something went wrong. The details are in the Macro window.", "Bracket Layers → Alternate Glyphs")

# Run the UI Window
SuffixInputWindow()
