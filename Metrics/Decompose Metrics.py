# MenuTitle: 🔓 Decompose Metrics
# -*- coding: utf-8 -*-
# Version: 1.03
# Description: Converts metric keys/formulas into current numeric LSB, RSB, and width values.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import Glyphs
from AppKit import NSAlert, NSAlertSecondButtonReturn

PROCESS_SELECTED_GLYPHS_ONLY = True
CLEAR_GLYPH_LEVEL_KEYS = True
CLEAR_LAYER_LEVEL_KEYS = True

# Syncing one glyph can change another glyph that depends on it
# (a key that refers to it, or a component of it), so the metrics
# are synced again until nothing moves.
MAX_SYNC_PASSES = 5


def hasMetricKey(thisObject):
    """
    Returns True if the glyph or layer has any horizontal metric key.
    """
    for thisKeyName in ("leftMetricsKey", "rightMetricsKey", "widthMetricsKey"):
        try:
            if getattr(thisObject, thisKeyName, None):
                return True
        except Exception:
            pass
    return False


def clearMetricKeys(thisObject):
    """
    Clears horizontal metric keys on a glyph or layer.
    """
    changedCount = 0

    for thisKeyName in ("leftMetricsKey", "rightMetricsKey", "widthMetricsKey"):
        try:
            if getattr(thisObject, thisKeyName, None):
                setattr(thisObject, thisKeyName, None)
                changedCount += 1
        except Exception:
            pass

    return changedCount


def selectedGlyphsOrAllGlyphs(thisFont):
    """
    Returns unique selected glyphs if available; otherwise returns all glyphs.
    The second returned value is True when it is the whole font.
    """
    if PROCESS_SELECTED_GLYPHS_ONLY and thisFont.selectedLayers:
        thisGlyphs = []
        thisSeenGlyphNames = set()

        for thisLayer in thisFont.selectedLayers:
            thisGlyph = thisLayer.parent
            if thisGlyph and thisGlyph.name not in thisSeenGlyphNames:
                thisGlyphs.append(thisGlyph)
                thisSeenGlyphNames.add(thisGlyph.name)

        if thisGlyphs:
            return thisGlyphs, False

    return list(thisFont.glyphs), True


def confirmWholeFont(thisFont, thisGlyphCount):
    """
    Asks before decomposing the metrics of the whole font.
    Returns True only if the user clicks Decompose All. Escape cancels, and Return
    does nothing, so the whole font cannot be confirmed by accident.
    """
    thisAlert = NSAlert.alloc().init()
    thisAlert.setMessageText_("Decompose the metrics of the whole font?")
    thisAlert.setInformativeText_(
        "No glyphs are selected. The metric keys of %i glyph%s in “%s” will be replaced by their current values.\n\n"
        "To decompose only some glyphs, cancel and select them first." % (
            thisGlyphCount,
            "" if thisGlyphCount == 1 else "s",
            thisFont.familyName,
        )
    )
    thisAlert.addButtonWithTitle_("Cancel")
    thisAlert.addButtonWithTitle_("Decompose All")

    return thisAlert.runModal() == NSAlertSecondButtonReturn


def snapshotLayerMetrics(thisLayer):
    """
    Stores the current actual numeric metrics of a layer.
    """
    return {
        "LSB": thisLayer.LSB,
        "RSB": thisLayer.RSB,
        "width": thisLayer.width,
    }


def restoreLayerMetrics(thisLayer, thisMetrics):
    """
    Restores numeric metric values after metric keys are removed.
    """
    thisLayer.width = thisMetrics["width"]

    try:
        thisLayer.LSB = thisMetrics["LSB"]
        thisLayer.RSB = thisMetrics["RSB"]
    except Exception:
        thisLayer.width = thisMetrics["width"]


def layerRecordsForGlyph(thisGlyph):
    """
    Returns the layers of this glyph that are ruled by a metric key,
    as a list of (layer, layerHadKeys).
    """
    glyphHadKeys = hasMetricKey(thisGlyph)
    thisLayerRecords = []

    for thisLayer in thisGlyph.layers:
        layerHadKeys = hasMetricKey(thisLayer)

        if glyphHadKeys or layerHadKeys:
            thisLayerRecords.append((thisLayer, layerHadKeys))

    return thisLayerRecords


def syncMetricsForLayers(theseLayers):
    """
    Syncs the metric-key values into the real layer metrics,
    and repeats until no layer changes anymore.
    """
    for thisPass in range(MAX_SYNC_PASSES):
        somethingChanged = False

        for thisLayer in theseLayers:
            thisMetricsBefore = (thisLayer.LSB, thisLayer.RSB, thisLayer.width)

            try:
                # A layer made of components keeps its old sidebearings in memory
                # after the component glyph changed. Refresh them before syncing,
                # or the sync starts from the wrong values.
                thisLayer.updateMetrics()
                thisLayer.syncMetrics()
            except Exception as error:
                if thisPass == 0:
                    print("Could not sync metrics for %s, layer %s: %s" % (
                        thisLayer.parent.name,
                        thisLayer.name,
                        error,
                    ))
                continue

            if (thisLayer.LSB, thisLayer.RSB, thisLayer.width) != thisMetricsBefore:
                somethingChanged = True

        if not somethingChanged:
            break


def clearKeysForGlyph(thisGlyph, thisLayerRecords):
    """
    Clears the metric keys of a glyph and its layers, keeping the numeric metrics.
    Returns the number of cleared keys.
    """
    thisMetricsByLayer = [
        (thisLayer, snapshotLayerMetrics(thisLayer), layerHadKeys)
        for thisLayer, layerHadKeys in thisLayerRecords
    ]

    clearedKeysCount = 0

    if CLEAR_GLYPH_LEVEL_KEYS and hasMetricKey(thisGlyph):
        clearedKeysCount += clearMetricKeys(thisGlyph)

    for thisLayer, thisMetrics, layerHadKeys in thisMetricsByLayer:
        if CLEAR_LAYER_LEVEL_KEYS and layerHadKeys:
            clearedKeysCount += clearMetricKeys(thisLayer)

        restoreLayerMetrics(thisLayer, thisMetrics)

    return clearedKeysCount


def main():
    """
    Runs the Decompose Metrics script on the active font.
    """
    thisFont = Glyphs.font

    if not thisFont:
        Message(
            title="Decompose Metrics",
            message="No font is open.",
            OKButton="OK",
        )
        return

    Glyphs.clearLog()

    processedGlyphsCount = 0
    processedLayersCount = 0
    clearedKeysCount = 0
    thisGlyphRecords = []

    thisTargetGlyphs, isWholeFont = selectedGlyphsOrAllGlyphs(thisFont)

    for thisGlyph in thisTargetGlyphs:
        thisLayerRecords = layerRecordsForGlyph(thisGlyph)

        if thisLayerRecords:
            thisGlyphRecords.append((thisGlyph, thisLayerRecords))

    if isWholeFont and thisGlyphRecords:
        if not confirmWholeFont(thisFont, len(thisGlyphRecords)):
            print("Decompose Metrics cancelled: nothing was changed.")
            return

    thisFont.disableUpdateInterface()

    try:
        for thisGlyph, thisLayerRecords in thisGlyphRecords:
            thisGlyph.beginUndo()

        try:
            # First bring every glyph up to date with its keys, then remove the keys.
            # Doing both glyph by glyph would freeze a glyph at a value its key
            # takes from another glyph that has not been synced yet.
            syncMetricsForLayers([
                thisLayer
                for thisGlyph, thisLayerRecords in thisGlyphRecords
                for thisLayer, layerHadKeys in thisLayerRecords
            ])

            for thisGlyph, thisLayerRecords in thisGlyphRecords:
                clearedKeysCount += clearKeysForGlyph(thisGlyph, thisLayerRecords)
                processedGlyphsCount += 1
                processedLayersCount += len(thisLayerRecords)

        finally:
            for thisGlyph, thisLayerRecords in thisGlyphRecords:
                thisGlyph.endUndo()

    finally:
        thisFont.enableUpdateInterface()

    print("Decompose Metrics finished.")
    print("Glyphs changed: %i" % processedGlyphsCount)
    print("Layers resolved: %i" % processedLayersCount)
    print("Metric keys cleared: %i" % clearedKeysCount)

    Glyphs.showNotification(
        "Decompose Metrics",
        "Resolved %i layers in %i glyphs." % (
            processedLayersCount,
            processedGlyphsCount,
        ),
    )


main()
