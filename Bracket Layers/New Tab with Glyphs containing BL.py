# MenuTitle: 🖥️ New Tab with Glyphs containing Bracket Layers
# -*- coding: utf-8 -*-
# Version: 1.5
# Description: Opens a new tab with glyphs containing bracket layers, followed by glyphs using these as components.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import *
from collections import deque, defaultdict


def checkBracketLayers(thisGlyph):
    """Check if a glyph has any bracket layers, by their axis rules: any backup layer can have brackets in its name."""
    return any(thisLayer.attributes["axisRules"] for thisLayer in thisGlyph.layers)


def collectBracketLayerGlyphs(thisFont):
    """Return a set of glyph names that contain bracket layers."""
    return {thisGlyph.name for thisGlyph in thisFont.glyphs if checkBracketLayers(thisGlyph)}


def createComponentMapping(thisFont):
    """Create a mapping of glyphs to the glyphs that use them as components."""
    dictGlyphToComponents = defaultdict(set)
    
    for thisGlyph in thisFont.glyphs:
        for thisLayer in thisGlyph.layers:
            for thisComponent in thisLayer.components:
                if thisComponent.componentName:
                    dictGlyphToComponents[thisComponent.componentName].add(thisGlyph.name)
    
    return dictGlyphToComponents


def identifyAffectedGlyphs(setGlyphNames, dictGlyphToComponents):
    """Find all glyphs that use any of the given glyphs as components using a queue."""
    setAffectedGlyphs = set()
    dequeQueue = deque(setGlyphNames)
    
    while dequeQueue:
        strCurrentGlyph = dequeQueue.popleft()
        for strDependentGlyph in dictGlyphToComponents.get(strCurrentGlyph, []):
            if strDependentGlyph not in setAffectedGlyphs:
                setAffectedGlyphs.add(strDependentGlyph)
                dequeQueue.append(strDependentGlyph)  # Add newly found components to be processed
    
    return setAffectedGlyphs


def openBracketLayerGlyphs():
    """Opens a new tab in Glyphs with bracket-layered glyphs and their components."""
    thisFont = Glyphs.font
    if not thisFont:
        Message("Please open a font first.", "No font open")
        return

    # Find bracket-layered glyphs and build the component dependency map
    setBracketGlyphs = collectBracketLayerGlyphs(thisFont)
    dictGlyphToComponents = createComponentMapping(thisFont)

    # Find all components that reference bracket-layered glyphs (including nested)
    setComponentGlyphs = identifyAffectedGlyphs(setBracketGlyphs, dictGlyphToComponents) - setBracketGlyphs

    # Open a new tab if there are glyphs to show
    if not setBracketGlyphs:
        Message("None of the glyphs in this font has bracket layers.", "No bracket layers found")
        return

    strTabText = "Glyphs:\n/" + "/".join(sorted(setBracketGlyphs))
    if setComponentGlyphs:
        strTabText += "\n\nComponents:\n/" + "/".join(sorted(setComponentGlyphs))
    thisFont.newTab(strTabText)


# Main Execution
if __name__ == "__main__":
    openBracketLayerGlyphs()
