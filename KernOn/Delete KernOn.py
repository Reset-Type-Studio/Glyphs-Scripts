# MenuTitle: 🧨 Delete KernOn / KernOff
# -*- coding: utf-8 -*-
# Version: 1.3
# Description: This script clears all kerning pairs (LTR, RTL and vertical) and resets kerning groups in Glyphs.
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

# Get the current font
thisFont = Glyphs.font

if not thisFont:
    Message("Please open a font first.", "No font open")
else:
    # Step 1: Clear kerning groups for each glyph
    for thisGlyph in thisFont.glyphs:
        thisGlyph.leftKerningGroup = None
        thisGlyph.rightKerningGroup = None
        thisGlyph.topKerningGroup = None
        thisGlyph.bottomKerningGroup = None

    # Step 2: Clear all kerning pairs of all masters
    thisFont.kerning = {}  # Left to right
    thisFont.kerningRTL = {}  # Right to left
    thisFont.kerningVertical = {}

    # Notify that the process is complete
    Glyphs.showNotification(
        "Kern On Reset",
        "All kerning pairs and groups have been deleted."
    )

    print("--- All kerning pairs and groups have been deleted.")
