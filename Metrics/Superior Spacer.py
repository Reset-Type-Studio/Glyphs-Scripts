# MenuTitle: 🔼 Space Superiors, Inferiors, Numerators and Denominators
# -*- coding: utf-8 -*-
# Version: 1.02
# Description: Sets the metrics keys of the selected superior, inferior, numerator and denominator glyphs from their base glyph with math.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs

SCRIPT_NAME = "Space Superiors, Inferiors, Numerators and Denominators"

FACTOR = "0.7"
METRIC_TEMPLATE = "={base}*{factor}"

# What makes a glyph a superior, inferior, numerator or denominator:
# either the name ends like this (onesuperior, oneinferior)
# or one of its dot suffixes is this (one.numr, one.dnom, one.sups.case).
SMALL_FIGURE_SUFFIXES = (
    "superior",
    "inferior",
    "numerator",
    "denominator",
    "numr",
    "dnom",
    "sups",
    "subs",
    "sinf",
)

# Syncing one glyph can change another selected glyph that depends on it
# (a component of it, or a key that refers to it), so the metrics are synced
# again until nothing moves.
MAX_SYNC_PASSES = 5


def selectedGlyphsForFont(thisFont):
    """
    Return the glyphs selected in the view that is in front:
    the Font View selection, or the selected layers in the current Edit tab.
    Duplicates are removed while preserving selection order.
    """
    selectedGlyphs = []
    selectedGlyphNames = set()

    for thisLayer in list(thisFont.selectedLayers or []):
        thisGlyph = thisLayer.parent
        if thisGlyph and thisGlyph.name not in selectedGlyphNames:
            selectedGlyphs.append(thisGlyph)
            selectedGlyphNames.add(thisGlyph.name)

    return selectedGlyphs


def baseNameForGlyphName(thisGlyphName):
    """
    Derive the base glyph name of a superior, inferior, numerator or denominator.
    Returns None for any other glyph.

    Examples:
    one.numr -> one
    two.dnom -> two
    three.sups.case -> three
    onesuperior -> one
    oneinferior -> one
    asuperior.ss01 -> a
    a.ss01 -> None
    """
    thisNameParts = thisGlyphName.split(".")
    thisRootName = thisNameParts[0]

    for thisSuffix in SMALL_FIGURE_SUFFIXES:
        if thisRootName.endswith(thisSuffix) and len(thisRootName) > len(thisSuffix):
            return thisRootName[: -len(thisSuffix)]

    if thisRootName:
        for thisNamePart in thisNameParts[1:]:
            if thisNamePart in SMALL_FIGURE_SUFFIXES:
                return thisRootName

    return None


def alignedComponentNameForGlyph(thisGlyph):
    """
    If all master layers of this glyph are auto-aligned components, return the name of the
    first component. Glyphs then takes the spacing from that component and ignores metrics keys.
    Otherwise return None.
    """
    thisComponentName = None

    for thisLayer in thisGlyph.layers:
        if not thisLayer.isMasterLayer:
            continue

        if not thisLayer.components or not thisLayer.isAligned:
            return None

        if thisComponentName is None:
            thisComponentName = thisLayer.components[0].componentName

    return thisComponentName


def syncMetricsForGlyphs(theseGlyphs):
    """
    Ask Glyphs to recalculate the metrics on all layers of these glyphs,
    and repeat until no layer changes anymore.
    """
    for thisPass in range(MAX_SYNC_PASSES):
        somethingChanged = False

        for thisGlyph in theseGlyphs:
            for thisLayer in thisGlyph.layers:
                thisMetricsBefore = (thisLayer.LSB, thisLayer.RSB, thisLayer.width)

                try:
                    # A layer made of components keeps its old sidebearings in memory
                    # after the component glyph changed. Refresh them before syncing,
                    # or the sync starts from the wrong values.
                    thisLayer.updateMetrics()
                    thisLayer.syncMetrics()
                except Exception as thisError:
                    print("Could not update metrics for %s / %s: %s" % (thisGlyph.name, thisLayer.name, thisError))
                    continue

                if (thisLayer.LSB, thisLayer.RSB, thisLayer.width) != thisMetricsBefore:
                    somethingChanged = True

        if not somethingChanged:
            break


def refreshAlignedGlyphs(theseGlyphs):
    """
    Auto-aligned glyphs take their spacing from their component.
    Make Glyphs recalculate them now, so they match the glyphs that were just respaced.
    """
    for thisPass in range(2):
        for thisGlyph in theseGlyphs:
            for thisLayer in thisGlyph.layers:
                if thisLayer.components and thisLayer.isAligned:
                    try:
                        thisLayer.alignComponents()
                        thisLayer.updateMetrics()
                    except Exception as thisError:
                        print("Could not realign %s / %s: %s" % (thisGlyph.name, thisLayer.name, thisError))


def existingBaseNameForGlyph(thisFont, thisGlyph):
    """
    Return the name of the base glyph this glyph should be spaced from.
    Returns None, after printing the reason, if the glyph has to be skipped.
    """
    thisBaseName = baseNameForGlyphName(thisGlyph.name)

    if not thisBaseName:
        print("Skipped %s: not a superior, inferior, numerator or denominator." % thisGlyph.name)
        return None

    if thisBaseName == thisGlyph.name:
        print("Skipped %s: base name would be identical to selected glyph." % thisGlyph.name)
        return None

    if not thisFont.glyphs[thisBaseName]:
        print("Skipped %s: base glyph %s does not exist in this font." % (thisGlyph.name, thisBaseName))
        return None

    return thisBaseName


def main():
    """
    Set metric keys for the selected superior, inferior, numerator and denominator glyphs.
    """
    thisFont = Glyphs.font

    if not thisFont:
        Glyphs.showNotification(SCRIPT_NAME, "No font is open.")
        return

    selectedGlyphs = selectedGlyphsForFont(thisFont)

    if not selectedGlyphs:
        Glyphs.showNotification(SCRIPT_NAME, "Select one or more glyphs first.")
        return

    Glyphs.clearLog()
    print(SCRIPT_NAME)
    print("Factor: %s\n" % FACTOR)

    changedGlyphs = []
    alignedGlyphs = []

    for thisGlyph in selectedGlyphs:
        thisBaseName = existingBaseNameForGlyph(thisFont, thisGlyph)

        if not thisBaseName:
            continue

        thisComponentName = alignedComponentNameForGlyph(thisGlyph)

        if thisComponentName:
            # Glyphs ignores metrics keys here: the spacing comes from the component.
            print("%s: follows %s (auto-aligned component)" % (thisGlyph.name, thisComponentName))
            alignedGlyphs.append(thisGlyph)
            continue

        changedGlyphs.append((thisGlyph, METRIC_TEMPLATE.format(base=thisBaseName, factor=FACTOR)))

    thisFont.disableUpdateInterface()

    for thisGlyph, thisMetricKey in changedGlyphs:
        thisGlyph.beginUndo()

    try:
        for thisGlyph, thisMetricKey in changedGlyphs:
            thisGlyph.leftMetricsKey = thisMetricKey
            thisGlyph.rightMetricsKey = thisMetricKey
            print("%s: LSB %s, RSB %s" % (thisGlyph.name, thisMetricKey, thisMetricKey))

        syncMetricsForGlyphs([thisGlyph for thisGlyph, thisMetricKey in changedGlyphs])
        refreshAlignedGlyphs(alignedGlyphs)

    finally:
        for thisGlyph, thisMetricKey in changedGlyphs:
            thisGlyph.endUndo()

        thisFont.enableUpdateInterface()

    thisSummary = "Updated %i of %i selected glyphs." % (len(changedGlyphs), len(selectedGlyphs))

    if alignedGlyphs:
        if len(alignedGlyphs) == 1:
            thisSummary += " 1 auto-aligned glyph follows its component."
        else:
            thisSummary += " %i auto-aligned glyphs follow their components." % len(alignedGlyphs)

    Glyphs.showNotification(SCRIPT_NAME, thisSummary)

    print("\nDone. %s" % thisSummary)


main()
