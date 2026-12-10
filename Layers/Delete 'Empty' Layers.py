# MenuTitle: 🕳️ Delete '(empty)' Layers
# -*- coding: utf-8 -*-
# Version: 1.3
# Description: Deletes '(empty)' layers that might brake other scripts
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

from GlyphsApp import *
from vanilla import Window, TextBox


def deleteEmptyLayers(thisFont):
    """Delete the layers without a name and return how many there were."""
    deletedLayersCount = 0
    for thisGlyph in thisFont.glyphs:
        for thisLayer in list(thisGlyph.layers):
            if thisLayer.name is None and not thisLayer.isMasterLayer and not thisLayer.isSpecialLayer:
                del thisGlyph.layers[thisLayer.layerId]
                deletedLayersCount += 1
    return deletedLayersCount


# Display result in floating window
class DeleteEmptyLayersReport:
    def __init__(self, deletedLayersCount):
        self.w = Window((300, 60), "Delete Empty Layers", minSize=(300, 60), maxSize=(500, 100))
        self.w.resultText = TextBox((15, 15, -15, 20), f"Deleted {deletedLayersCount} 'Empty' layers.")
        self.w.open()


if Glyphs.font:
    DeleteEmptyLayersReport(deleteEmptyLayers(Glyphs.font))
else:
    Message("Please open a font first.", "No font open")
