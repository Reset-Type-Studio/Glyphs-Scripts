# MenuTitle: 🪪 Set Font Info (Custom or Retail)
# -*- coding: utf-8 -*-
# Version: 1.1
# Description: Fills Font Info with the standard data, custom parameters, vertical metrics, master data and export settings (autohinting included) of your foundry for a custom font or a retail font
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

import math
import re
from datetime import date

from AppKit import (
    NSAlert, NSAttributedString, NSColor, NSFont, NSFontAttributeName, NSFontManager, NSForegroundColorAttributeName,
    NSItalicFontMask, NSLineBreakByClipping, NSMakeRect, NSMutableAttributedString, NSMutableParagraphStyle,
    NSParagraphStyleAttributeName, NSScrollView, NSTextView,
)
from GlyphsApp import Glyphs, GSMetric, Message
from vanilla import Window, TextBox, EditText, RadioGroup, TextEditor, Button, HorizontalLine, CheckBox, PopUpButton, Tabs

# ────────────────────────────────────────────────────────────────
# The data of each kind of font
#
# In the texts, (FAMILY NAME), (YEAR), (CLIENT), (DESIGNERS), (DESIGNER URL),
# (MANUFACTURER), (MANUFACTURER URL), (VENDOR ID) and (LICENSE URL) are replaced
# with what is written in the window: each one is written there once and used in
# every text that names it. Nothing here belongs to one foundry.
# None, or a field left as (none) in the window, means: remove that field from the font.
#
# Inside a text, the family name and the two URLs are not written as they are today: they go as
# the variables of Glyphs in VARIABLES, which Glyphs fills in when it exports. So if the family
# name is changed later by hand in Font Info, the texts follow it. Only the variables that work
# in Glyphs 3 and in Glyphs 4 are used; there is none for the year, the client, the designers,
# the manufacturer, the Vendor ID or the License URL, so those are written as text.
# ────────────────────────────────────────────────────────────────
UNITS_PER_EM = 1000

TEMPLATES = [
    {
        "id": "custom",
        "name": "Custom Font",
        "who": "Client",  # the label of the field under the year
        "embedding": "Installable",  # fsType: Installable, Editable, Preview & Print or Restricted
        "info": [
            ("copyrights", "Copyright (c) (YEAR) (CLIENT). All rights reserved."),
            ("designers", "(CLIENT)"),
            ("designerURL", "(DESIGNER URL)"),
            ("manufacturers", "(MANUFACTURER)"),
            ("manufacturerURL", "(MANUFACTURER URL)"),
            ("licenses", "This is a custom font and it's only for in-house use (including but not limited to all print and digital media, external communication, social media, advertisements). Any other use without (CLIENT) written consent is prohibited."),
            ("licenseURL", "(LICENSE URL)"),
            ("trademarks", "(FAMILY NAME) is a trademark of (CLIENT)."),
            ("vendorID", "(VENDOR ID)"),
            ("versionString", "Version %d.%03d"),
        ],
    },
    {
        "id": "retail",
        "name": "Retail Font",
        "who": "Designers",
        "embedding": "Installable",
        "info": [
            ("copyrights", "Copyright (c) (YEAR) (MANUFACTURER). All rights reserved."),
            ("designers", "(DESIGNERS)"),
            ("designerURL", "(DESIGNER URL)"),
            ("manufacturers", "(MANUFACTURER)"),
            ("manufacturerURL", "(MANUFACTURER URL)"),
            ("licenses", "This font software is the property of (MANUFACTURER) and its use by you is covered under the terms of an End-User License Agreement (EULA): (LICENSE URL)"),
            ("licenseURL", "(LICENSE URL)"),
            ("trademarks", "(FAMILY NAME) is a trademark of (MANUFACTURER)."),
            ("vendorID", "(VENDOR ID)"),
            ("versionString", "Version %d.%03d"),
        ],
    },
]

# Placeholder → the variable of Glyphs that takes its place inside a text
VARIABLES = {
    "(FAMILY NAME)": "{{{familyName}}}",
    "(DESIGNER URL)": "{{{designerURL}}}",
    "(MANUFACTURER URL)": "{{{manufacturerURL}}}",
}
# The fields where Glyphs fills in the variables when it exports
VARIABLE_FIELDS = ["copyrights", "trademarks", "licenses", "designers", "manufacturers"]

# How each field is called in Font Info > Font
LABELS = {
    "copyrights": "Copyright",
    "designers": "Designer",
    "designerURL": "Designer URL",
    "manufacturers": "Manufacturer",
    "manufacturerURL": "Manufacturer URL",
    "licenses": "License",
    "licenseURL": "License URL",
    "trademarks": "Trademark",
    "vendorID": "Vendor ID",
    "versionString": "Version String",
}


# ────────────────────────────────────────────────────────────────
# Reading and writing the fields of Font Info > Font
# ────────────────────────────────────────────────────────────────
def readInfo(font, key):
    """What the font has in a field: a text, None if the field is not there,
    or a list of (language, text) if it has other languages than the default."""
    info = font.propertyForName_(key)
    if info is None:
        return None
    try:
        values = info.values
    except AttributeError:  # a field with a single value, like the URLs
        return info.value
    if len(values) == 1 and values[0].languageTag == "dflt":
        return values[0].value
    return [(value.languageTag, value.value) for value in values]


def readText(font, key):
    """The same, always as text (the default language if there are several)."""
    info = font.propertyForName_(key)
    if info is None:
        return ""
    text = info.value if hasattr(info, "value") else None
    if not text and hasattr(info, "defaultValue"):
        text = info.defaultValue
    return str(text) if text else ""


def writeInfo(font, key, text):
    """Leaves the field with this text only (no other languages), or removes it if text is None."""
    info = font.propertyForName_(key)
    if info is not None:
        font.removeObjectFromProperties_(info)
    if text is not None:
        font.setProperty_value_languageTag_(key, text, None)


def versionText(font):
    return "%d.%03d" % (font.versionMajor, font.versionMinor)


def guessTemplate(font):
    """Which kind of font this file already looks like (the first one if it cannot tell)."""
    if "custom font" in readText(font, "licenses").lower():
        return 0
    manufacturer = readText(font, "manufacturers") or remembered("manufacturer")
    if readText(font, "licenseURL") or (manufacturer and manufacturer in readText(font, "copyrights")):
        return 1
    return 0


# ────────────────────────────────────────────────────────────────
# The data of the foundry, remembered from one font to the next
# (in the preferences of Glyphs, on this computer)
# ────────────────────────────────────────────────────────────────
PREFERENCES = "com.ResetTypeStudio.SetFontInfo."
NONE = "(none)"  # what the optional fields show while they have nothing


def remembered(name):
    value = Glyphs.defaults[PREFERENCES + name]
    return str(value) if value else ""


def remember(name, text):
    Glyphs.defaults[PREFERENCES + name] = text


# ────────────────────────────────────────────────────────────────
# The custom parameters of Font Info > Font
# ────────────────────────────────────────────────────────────────
# The ones that are turned on
SWITCHES = ["Has WWS Names", "Use Extension Kerning", "Enforce Compatibility Check", "Use Typo Metrics"]

# The ones with a checkbox in the window: only the checked ones are set (the glyph order has its own menu)
CHOSEN_PARAMETERS = ["fsType", "EditView Line Height", "unicodeRanges", "codePageRanges", "Family Alignment Zones", "blueScale"] + SWITCHES

# blueScale (PostScript autohinting) is only needed when an alignment zone is bigger than this:
# up to here the value Glyphs uses by itself is right
BLUE_SCALE_ZONE = 25

# The vertical metrics, in the order they are listed. All of them are calculated from the font:
# - winAscent and winDescent: the highest and the lowest point of the font, in every master
# - typoAscender and hheaAscender: the top of ASCENDER_GLYPH where it is highest (the boldest master)
# - typoDescender and hheaDescender: the lowest point of DESCENDER_GLYPH
#   (those six are rounded up to the next multiple of ROUND_TO)
# - typoLineGap and hheaLineGap: 0
# - strikeoutSize and underlineThickness: the horizontal bar of STROKE_GLYPH in the Regular
# - strikeoutPosition (the top of the line): the middle of the line is at STRIKEOUT_MIDDLE of the x-height
# - underlinePosition (the top of the line): the line ends where the descenders end, overshoot included
VERTICAL_METRICS = [
    "winAscent", "typoAscender", "hheaAscender",
    "winDescent", "typoDescender", "hheaDescender",
    "typoLineGap", "hheaLineGap",
    "strikeoutSize", "underlineThickness", "strikeoutPosition", "underlinePosition",
]
ROUND_TO = 10
ASCENDER_GLYPH = "Aacute"
DESCENDER_GLYPH = "Ccedilla"
STROKE_GLYPH = "H"
STRIKEOUT_MIDDLE = 0.55  # a little above the middle of the x-height

# What every master gets (nothing here is for manual hinting: TTFStems and TTFZones are left alone)
# - Stems: a vertical and a horizontal stem called STROKE_GLYPH, measured on that glyph in each
#   master. They are what the PostScript autohinter works with.
# - Master Icon Glyph Name: the first of MASTER_ICON_GLYPHS that the font has, for the masters without one
# - Axis Location: the coordinates of the master, for the masters without one
MASTER_ICON_GLYPHS = ["a", "A", "n", "H"]

# What every export gets (Font Info > Exports). Nothing is replaced: each thing is added to the
# exports that do not have it, except the fallback stem width, which is always measured again.
# - fileName, Update Features and Autohint (so that every export is autohinted, whatever the
#   export dialog says)
# - TTFAutohint options: these ones, plus the fallback stem width, which is the vertical stem of
#   STROKE_GLYPH in that export. An export that has its own options keeps them.
# - Axis Location: the one of the masters, carried to the place of the export
# - Style linking, by the usual rules: Bold is the bold of Regular, Italic the italic of Regular,
#   Bold Italic both, and every other italic the italic of its upright. Other links made by hand
#   stay, unless they are broken (they point to a style that is not there, or repeat another)
# - The variable font export: the family name and the file name with VARIABLE_SUFFIX, and the
#   PostScript name prefix
EXPORT_FILE_NAME = "{{{familyName}}} {{{name}}}"
TTF_AUTOHINT_OPTIONS = "--hinting-range-min=12 --hinting-range-max=48 --default-script=latn --fallback-script=latn --hinting-limit=80 --ignore-restrictions --no-info --windows-compatibility"
VARIABLE_SUFFIX = "VF"

# The tabs of the window, called as the tabs of Font Info, and the checkboxes of the last two:
# (name, title, what it does)
TAB_TITLES = ["Font", "Masters", "Exports"]
MASTER_CHOICES = [
    ("stems", "Stems", "The vertical stem and the horizontal bar of the %s, measured in each master. The autohinting works with them." % STROKE_GLYPH),
    ("icon", "Master Icon Glyph Name", "The glyph each master shows as its icon: the first of %s that the font has. Only for the masters without one." % ", ".join(MASTER_ICON_GLYPHS)),
    ("location", "Axis Location", "The place of each master in the axes of the variable font: its own coordinates. Only for the masters without one."),
]
EXPORT_CHOICES = [
    ("fileName", "fileName", "The name of the exported files: family name and style name. Only for the exports without one."),
    ("features", "Update Features", "The automatic features are built again in every export. Added where it is missing."),
    ("linking", "Style linking", "Bold and Italic, by the name of each export. Links made by hand stay, unless they are broken."),
    ("autohint", "Autohint", "Every export is autohinted, whatever the export dialog says. Added where it is missing."),
    ("ttf", "TTFAutohint options", "The standard options for the exports without them, and the fallback stem width measured in the %s of each export." % STROKE_GLYPH),
    ("location", "Axis Location", "The one of the masters, carried to the place of each export. Only for the exports without one."),
    ("variable", "Variable font names", "The family name with %s and the PostScript name prefix of the variable font export. Only where they are missing." % VARIABLE_SUFFIX),
]

# Embedding permissions: the names TEMPLATES can use ("embedding") and the fsType value of each
# (a list of OS/2 fsType bits)
EMBEDDING = {
    "Installable": [],
    "Editable": [3],
    "Preview & Print": [2],
    "Restricted": [1],
}
LEAVE = "Leave as it is"

# The Unicode blocks of each bit of OS/2 ulUnicodeRange (OpenType 1.7): (bit, first, last)
UNICODE_RANGES = (
    (0, 0x0000, 0x007F), (1, 0x0080, 0x00FF), (2, 0x0100, 0x017F), (3, 0x0180, 0x024F), (4, 0x0250, 0x02AF),
    (4, 0x1D00, 0x1D7F), (4, 0x1D80, 0x1DBF), (5, 0x02B0, 0x02FF), (5, 0xA700, 0xA71F), (6, 0x0300, 0x036F),
    (6, 0x1DC0, 0x1DFF), (7, 0x0370, 0x03FF), (8, 0x2C80, 0x2CFF), (9, 0x0400, 0x04FF), (9, 0x0500, 0x052F),
    (9, 0x2DE0, 0x2DFF), (9, 0xA640, 0xA69F), (10, 0x0530, 0x058F), (11, 0x0590, 0x05FF), (12, 0xA500, 0xA63F),
    (13, 0x0600, 0x06FF), (13, 0x0750, 0x077F), (14, 0x07C0, 0x07FF), (15, 0x0900, 0x097F), (16, 0x0980, 0x09FF),
    (17, 0x0A00, 0x0A7F), (18, 0x0A80, 0x0AFF), (19, 0x0B00, 0x0B7F), (20, 0x0B80, 0x0BFF), (21, 0x0C00, 0x0C7F),
    (22, 0x0C80, 0x0CFF), (23, 0x0D00, 0x0D7F), (24, 0x0E00, 0x0E7F), (25, 0x0E80, 0x0EFF), (26, 0x10A0, 0x10FF),
    (26, 0x2D00, 0x2D2F), (27, 0x1B00, 0x1B7F), (28, 0x1100, 0x11FF), (29, 0x1E00, 0x1EFF), (29, 0x2C60, 0x2C7F),
    (29, 0xA720, 0xA7FF), (30, 0x1F00, 0x1FFF), (31, 0x2000, 0x206F), (31, 0x2E00, 0x2E7F), (32, 0x2070, 0x209F),
    (33, 0x20A0, 0x20CF), (34, 0x20D0, 0x20FF), (35, 0x2100, 0x214F), (36, 0x2150, 0x218F), (37, 0x2190, 0x21FF),
    (37, 0x27F0, 0x27FF), (37, 0x2900, 0x297F), (37, 0x2B00, 0x2BFF), (38, 0x2200, 0x22FF), (38, 0x2A00, 0x2AFF),
    (38, 0x27C0, 0x27EF), (38, 0x2980, 0x29FF), (39, 0x2300, 0x23FF), (40, 0x2400, 0x243F), (41, 0x2440, 0x245F),
    (42, 0x2460, 0x24FF), (43, 0x2500, 0x257F), (44, 0x2580, 0x259F), (45, 0x25A0, 0x25FF), (46, 0x2600, 0x26FF),
    (47, 0x2700, 0x27BF), (48, 0x3000, 0x303F), (49, 0x3040, 0x309F), (50, 0x30A0, 0x30FF), (50, 0x31F0, 0x31FF),
    (51, 0x3100, 0x312F), (51, 0x31A0, 0x31BF), (52, 0x3130, 0x318F), (53, 0xA840, 0xA87F), (54, 0x3200, 0x32FF),
    (55, 0x3300, 0x33FF), (56, 0xAC00, 0xD7AF), (57, 0xD800, 0xDFFF), (58, 0x10900, 0x1091F), (59, 0x4E00, 0x9FFF),
    (59, 0x2E80, 0x2EFF), (59, 0x2F00, 0x2FDF), (59, 0x2FF0, 0x2FFF), (59, 0x3400, 0x4DBF), (59, 0x20000, 0x2A6DF),
    (59, 0x3190, 0x319F), (60, 0xE000, 0xF8FF), (61, 0x31C0, 0x31EF), (61, 0xF900, 0xFAFF), (61, 0x2F800, 0x2FA1F),
    (62, 0xFB00, 0xFB4F), (63, 0xFB50, 0xFDFF), (64, 0xFE20, 0xFE2F), (65, 0xFE10, 0xFE1F), (65, 0xFE30, 0xFE4F),
    (66, 0xFE50, 0xFE6F), (67, 0xFE70, 0xFEFF), (68, 0xFF00, 0xFFEF), (69, 0xFFF0, 0xFFFF), (70, 0x0F00, 0x0FFF),
    (71, 0x0700, 0x074F), (72, 0x0780, 0x07BF), (73, 0x0D80, 0x0DFF), (74, 0x1000, 0x109F), (75, 0x1200, 0x137F),
    (75, 0x1380, 0x139F), (75, 0x2D80, 0x2DDF), (76, 0x13A0, 0x13FF), (77, 0x1400, 0x167F), (78, 0x1680, 0x169F),
    (79, 0x16A0, 0x16FF), (80, 0x1780, 0x17FF), (80, 0x19E0, 0x19FF), (81, 0x1800, 0x18AF), (82, 0x2800, 0x28FF),
    (83, 0xA000, 0xA48F), (83, 0xA490, 0xA4CF), (84, 0x1700, 0x171F), (84, 0x1720, 0x173F), (84, 0x1740, 0x175F),
    (84, 0x1760, 0x177F), (85, 0x10300, 0x1032F), (86, 0x10330, 0x1034F), (87, 0x10400, 0x1044F), (88, 0x1D000, 0x1D0FF),
    (88, 0x1D100, 0x1D1FF), (88, 0x1D200, 0x1D24F), (89, 0x1D400, 0x1D7FF), (90, 0xF0000, 0xFFFFD), (90, 0x100000, 0x10FFFD),
    (91, 0xFE00, 0xFE0F), (91, 0xE0100, 0xE01EF), (92, 0xE0000, 0xE007F), (93, 0x1900, 0x194F), (94, 0x1950, 0x197F),
    (95, 0x1980, 0x19DF), (96, 0x1A00, 0x1A1F), (97, 0x2C00, 0x2C5F), (98, 0x2D30, 0x2D7F), (99, 0x4DC0, 0x4DFF),
    (100, 0xA800, 0xA82F), (101, 0x10000, 0x1007F), (101, 0x10080, 0x100FF), (101, 0x10100, 0x1013F), (102, 0x10140, 0x1018F),
    (103, 0x10380, 0x1039F), (104, 0x103A0, 0x103DF), (105, 0x10450, 0x1047F), (106, 0x10480, 0x104AF), (107, 0x10800, 0x1083F),
    (108, 0x10A00, 0x10A5F), (109, 0x1D300, 0x1D35F), (110, 0x12000, 0x123FF), (110, 0x12400, 0x1247F), (111, 0x1D360, 0x1D37F),
    (112, 0x1B80, 0x1BBF), (113, 0x1C00, 0x1C4F), (114, 0x1C50, 0x1C7F), (115, 0xA880, 0xA8DF), (116, 0xA900, 0xA92F),
    (117, 0xA930, 0xA95F), (118, 0xAA00, 0xAA5F), (119, 0x10190, 0x101CF), (120, 0x101D0, 0x101FF), (121, 0x102A0, 0x102DF),
    (121, 0x10280, 0x1029F), (121, 0x10920, 0x1093F), (122, 0x1F030, 0x1F09F), (122, 0x1F000, 0x1F02F),
)

# OS/2 ulCodePageRange: (bit, code page, needs all of ASCII, the characters that reveal it).
# The same test FontForge, fontTools and fontmake use. ┤, ╚ and ╜ are box drawing characters.
CODE_PAGES = (
    (0, "1252", True, "Þ"),                # Latin 1: Thorn
    (1, "1250", True, "Ľ"),                # Latin 2, Eastern Europe: Lcaron
    (2, "1251", False, "Б"),               # Cyrillic: Be
    (3, "1253", False, "Ά"),               # Greek: Alphatonos
    (4, "1254", True, "İ"),                # Turkish: Idotaccent
    (5, "1255", False, "א"),               # Hebrew: alef
    (6, "1256", False, "ر"),               # Arabic: reh
    (7, "1257", True, "ŗ"),                # Baltic: rcommaaccent
    (8, "1258", True, "₫"),                # Vietnamese: dong
    (16, "874", False, "ๅ"),               # Thai
    (17, "932", False, "エ"),               # Japanese
    (18, "936", False, "ㄅ"),               # Chinese, simplified
    (19, "949", False, "ㄱ"),               # Korean Wansung
    (20, "950", False, "央"),               # Chinese, traditional
    (21, "1361", False, "곴"),              # Korean Johab
    (48, "869", False, "Ά┤½"),   # IBM Greek
    (49, "866", False, "Б╜┤"),   # MS-DOS Russian
    (50, "865", True, "Å┤√"),    # MS-DOS Nordic
    (51, "864", False, "ر√"),         # Arabic
    (52, "863", True, "é┤√"),    # MS-DOS Canadian French
    (53, "862", False, "א┤√"),   # Hebrew
    (54, "861", True, "þ┤"),          # MS-DOS Icelandic
    (55, "860", True, "õ┤√"),    # MS-DOS Portuguese
    (56, "857", True, "İ┤"),          # IBM Turkish
    (57, "855", False, "БЅ┤"),   # IBM Cyrillic
    (58, "852", True, "Ľ┤"),          # Latin 2
    (59, "775", True, "ŗ┤"),          # MS-DOS Baltic
    (60, "737", False, "Ά┤√"),   # Greek, former 437 G
    (61, "708", False, "ر┤"),         # Arabic, ASMO 708
    (62, "850", True, "╚"),                # Western Europe, Latin 1
    (63, "437", True, "╚"),                # US
)

# >>> GLYPH SETS: the glyph sets of Reset Type Studio, written by a tool from its .glyphs files. Do not edit by hand.
# (name, True if the set includes the one before it, the glyph names in order)
GLYPH_SETS = [
    ("Basic", True, """
.notdef space mediumspace-math emquad emspace enquad enspace figurespace fourperemspace hairspace narrownbspace
punctuationspace sixperemspace nbspace thinspace threeperemspace zerowidthspace dotaccentcomb hyphen endash emdash
underscore period comma colon semicolon exclam question ellipsis periodcentered bullet slash backslash bar brokenbar
parenleft parenright bracketleft bracketright braceleft braceright quotesingle quotedbl quoteleft quoteright
quotedblleft quotedblright A B C D E F G H I J K L M N O P Q R S T U V W X Y Z a b c d e f g h i j k l m n o p q r s t
u v w x y z paragraph section ampersand at copyright registered dagger daggerdbl trademark asterisk idotless jdotless
zero one two three four five six seven eight nine fi fl
"""),
    ("Extended", True, """
.notdef space mediumspace-math emquad emspace enquad enspace figurespace fourperemspace hairspace narrownbspace
punctuationspace sixperemspace nbspace thinspace threeperemspace zerowidthspace dieresiscomb dotaccentcomb gravecomb
acutecomb hungarumlautcomb circumflexcomb caroncomb brevecomb ringcomb tildecomb macroncomb commaaccentcomb
cedillacomb ogonekcomb commaturnedabovecomb caroncomb.alt dotbelowcomb Saltillo saltillo acute grave circumflex caron
tilde dotaccent dieresis macron breve ring hungarumlaut cedilla ogonek asciicircum asciitilde hyphen endash emdash
underscore period comma colon semicolon exclam exclamdown question questiondown ellipsis periodcentered bullet slash
backslash bar brokenbar parenleft parenright bracketleft bracketright braceleft braceright quotesingle quotedbl
quoteleft quoteright quotedblleft quotedblright quotesinglbase quotedblbase guilsinglleft guilsinglright guillemetleft
guillemetright colon.case semicolon.case exclamdown.case questiondown.case periodcentered.case bullet.case hyphen.case
endash.case emdash.case slash.case backslash.case parenleft.case parenright.case braceleft.case braceright.case
bracketleft.case bracketright.case guilsinglleft.case guilsinglright.case guillemetleft.case guillemetright.case
at.case A B C D E F G H I J K L M N O P Q R S T U V W X Y Z a b c d e f g h i j k l m n o p q r s t u v w x y z
paragraph section ampersand at copyright registered dagger daggerdbl trademark asterisk Agrave Aacute Acircumflex
Atilde Adieresis Amacron Abreve Aring Aringacute Aogonek Adotbelow AE AEacute Cacute Ccircumflex Ccaron Cdotaccent
Ccedilla Dcaron Dcroat Eth Egrave Eacute Ecircumflex Ecaron Edieresis Etilde Emacron Edotaccent Eogonek Ebreve
Edotbelow Schwa Gcircumflex Gbreve Gmacron Gdotaccent Gcommaaccent Gcaron Gtilde Hcircumflex Hbar Igrave Iacute
Icircumflex Itilde Idieresis Imacron Idotaccent Iogonek Ibreve Idotbelow Jacute Jcircumflex Kcommaaccent Lacute Lcaron
Lcommaaccent Lslash Ldot Nacute Ncaron Ntilde Ncommaaccent Ograve Oacute Ocircumflex Otilde Odieresis Omacron
Ohungarumlaut Oslash Oslashacute Obreve Odotbelow Oogonek OE Racute Rcaron Rcommaaccent Sacute Scircumflex Scaron
Scedilla Scommaaccent Germandbls Tcaron Tcommaaccent Tcedilla Thorn Ugrave Uacute Ucircumflex Utilde Udieresis Umacron
Ubreve Uring Uhungarumlaut Uogonek Udotbelow Wacute Wcircumflex Wdieresis Wgrave Yacute Ycircumflex Ydieresis Ygrave
Ytilde Ymacron Zacute Zcaron Zdotaccent IJ IJacute agrave aacute acircumflex atilde adieresis amacron abreve aring
aringacute aogonek adotbelow ae aeacute cacute ccircumflex ccaron cdotaccent ccedilla dcaron dcroat eth egrave eacute
ecircumflex ecaron edieresis etilde emacron edotaccent eogonek ebreve edotbelow schwa gcircumflex gbreve gmacron
gdotaccent gcommaaccent gcaron gtilde hcircumflex hbar idotless igrave iacute icircumflex itilde idieresis imacron
iogonek iogonek.dotless idotaccent ibreve idotbelow jdotless jacute jcircumflex kcommaaccent lacute lcaron
lcommaaccent lslash ldot nacute ncaron ntilde ncommaaccent ograve oacute ocircumflex otilde odieresis omacron
ohungarumlaut oslash oslashacute obreve odotbelow oogonek oe racute rcaron rcommaaccent sacute scircumflex scaron
scedilla scommaaccent germandbls tcaron tcommaaccent tcedilla thorn ugrave uacute ucircumflex utilde udieresis umacron
ubreve uring uhungarumlaut uogonek udotbelow wacute wcircumflex wdieresis wgrave yacute ycircumflex ydieresis ygrave
ytilde ymacron zacute zcaron zdotaccent ij ijacute zero.zero zero one two three four five six seven eight nine plus
minus plusminus equal notequal multiply less greater lessequal greaterequal divide logicalnot currency numbersign
dollar sterling yen cent euro florin guarani infinity degree ordmasculine ordfeminine onehalf onethird onequarter
twothirds threequarters percent zerosuperior onesuperior twosuperior threesuperior foursuperior fivesuperior
sixsuperior sevensuperior eightsuperior ninesuperior zeroinferior oneinferior twoinferior threeinferior fourinferior
fiveinferior sixinferior seveninferior eightinferior nineinferior zero.numr one.numr two.numr three.numr four.numr
five.numr six.numr seven.numr eight.numr nine.numr zero.dnom one.dnom two.dnom three.dnom four.dnom five.dnom six.dnom
seven.dnom eight.dnom nine.dnom fraction whiteCircle blackCircle zero.blackCircled one.blackCircled two.blackCircled
three.blackCircled four.blackCircled five.blackCircled six.blackCircled seven.blackCircled eight.blackCircled
nine.blackCircled zero.circled one.circled two.circled three.circled four.circled five.circled six.circled
seven.circled eight.circled nine.circled fi fl upArrow rightArrow downArrow leftArrow leftRightArrow upDownArrow
northWestArrow northEastArrow southWestArrow southEastArrow dottedCircle
"""),
    ("Full", True, """
.notdef space mediumspace-math emquad emspace enquad enspace figurespace fourperemspace hairspace narrownbspace
punctuationspace sixperemspace nbspace thinspace threeperemspace zerowidthspace dieresiscomb dotaccentcomb gravecomb
acutecomb hungarumlautcomb circumflexcomb caroncomb brevecomb ringcomb tildecomb macroncomb commaaccentcomb
cedillacomb ogonekcomb commaturnedabovecomb caroncomb.alt dotbelowcomb Saltillo saltillo acute grave circumflex caron
tilde dotaccent dieresis macron breve ring hungarumlaut cedilla ogonek dotbelow asciicircum asciitilde hyphen endash
emdash underscore period comma colon semicolon exclam exclamdown question questiondown ellipsis periodcentered bullet
slash backslash bar brokenbar parenleft parenright bracketleft bracketright braceleft braceright quotesingle quotedbl
quoteleft quoteright quotedblleft quotedblright quotesinglbase quotedblbase guilsinglleft guilsinglright guillemetleft
guillemetright colon.case semicolon.case exclamdown.case questiondown.case periodcentered.case bullet.case hyphen.case
endash.case emdash.case slash.case backslash.case parenleft.case parenright.case braceleft.case braceright.case
bracketleft.case bracketright.case guilsinglleft.case guilsinglright.case guillemetleft.case guillemetright.case
at.case A B C D E F G H I J K L M N O P Q R S T U V W X Y Z a b c d e f g h i j k l m n o p q r s t u v w x y z
paragraph section ampersand at copyright registered dagger daggerdbl trademark asterisk Agrave Aacute Acircumflex
Atilde Adieresis Amacron Abreve Aring Aringacute Aogonek Adotbelow AE AEacute Cacute Ccircumflex Ccaron Cdotaccent
Ccedilla Dcaron Dcroat Eth Egrave Eacute Ecircumflex Ecaron Edieresis Etilde Emacron Edotaccent Eogonek Ebreve
Edotbelow Schwa Gcircumflex Gbreve Gmacron Gdotaccent Gcommaaccent Gcaron Gtilde Hcircumflex Hbar Igrave Iacute
Icircumflex Itilde Idieresis Imacron Idotaccent Iogonek Ibreve Idotbelow Jacute Jcircumflex Kcommaaccent Lacute Lcaron
Lcommaaccent Lslash Ldot Nacute Ncaron Ntilde Ncommaaccent Ograve Oacute Ocircumflex Otilde Odieresis Omacron
Ohungarumlaut Oslash Oslashacute Obreve Odotbelow Oogonek OE Racute Rcaron Rcommaaccent Sacute Scircumflex Scaron
Scedilla Scommaaccent Germandbls Tcaron Tcommaaccent Tcedilla Thorn Ugrave Uacute Ucircumflex Utilde Udieresis Umacron
Ubreve Uring Uhungarumlaut Uogonek Udotbelow Wacute Wcircumflex Wdieresis Wgrave Yacute Ycircumflex Ydieresis Ygrave
Ytilde Ymacron Zacute Zcaron Zdotaccent IJ IJacute agrave aacute acircumflex atilde adieresis amacron abreve aring
aringacute aogonek adotbelow ae aeacute cacute ccircumflex ccaron cdotaccent ccedilla dcaron dcroat eth egrave eacute
ecircumflex ecaron edieresis etilde emacron edotaccent eogonek ebreve edotbelow schwa gcircumflex gbreve gmacron
gdotaccent gcommaaccent gcaron gtilde hcircumflex hbar idotless igrave iacute icircumflex itilde idieresis imacron
iogonek iogonek.dotless idotaccent ibreve idotbelow jdotless jacute jcircumflex kcommaaccent lacute lcaron
lcommaaccent lslash ldot nacute ncaron ntilde ncommaaccent ograve oacute ocircumflex otilde odieresis omacron
ohungarumlaut oslash oslashacute obreve odotbelow oogonek oe racute rcaron rcommaaccent sacute scircumflex scaron
scedilla scommaaccent germandbls tcaron tcommaaccent tcedilla thorn ugrave uacute ucircumflex utilde udieresis umacron
ubreve uring uhungarumlaut uogonek udotbelow wacute wcircumflex wdieresis wgrave yacute ycircumflex ydieresis ygrave
ytilde ymacron zacute zcaron zdotaccent ij ijacute zero.zero zero one two three four five six seven eight nine plus
minus plusminus equal notequal approxequal multiply less greater lessequal greaterequal divide logicalnot currency
numbersign dollar sterling yen cent euro florin bitcoin colonsign franc guarani hryvnia liraTurkish peso ruble
rupeeIndian infinity degree ordmasculine ordfeminine onehalf onethird onequarter twothirds threequarters percent
zerosuperior onesuperior twosuperior threesuperior foursuperior fivesuperior sixsuperior sevensuperior eightsuperior
ninesuperior zeroinferior oneinferior twoinferior threeinferior fourinferior fiveinferior sixinferior seveninferior
eightinferior nineinferior zero.numr one.numr two.numr three.numr four.numr five.numr six.numr seven.numr eight.numr
nine.numr zero.dnom one.dnom two.dnom three.dnom four.dnom five.dnom six.dnom seven.dnom eight.dnom nine.dnom fraction
whiteCircle blackCircle zero.blackCircled one.blackCircled two.blackCircled three.blackCircled four.blackCircled
five.blackCircled six.blackCircled seven.blackCircled eight.blackCircled nine.blackCircled zero.circled one.circled
two.circled three.circled four.circled five.circled six.circled seven.circled eight.circled nine.circled fi fl upArrow
rightArrow downArrow leftArrow leftRightArrow upDownArrow northWestArrow northEastArrow southWestArrow southEastArrow
dottedCircle Nhookleft Eng Tbar Lcommaaccent.loclMAH Ncommaaccent.loclMAH ordfeminine.lf ordmasculine.lf
ordfeminine.tf ordmasculine.tf kgreenlandic nhookleft eng tbar lcommaaccent.loclMAH ncommaaccent.loclMAH
ordfeminine.osf ordmasculine.osf ordfeminine.tosf ordmasculine.tosf mu.tf pi.tf mu pi mu.osf pi.osf mu.tosf pi.tosf
zero.lf one.lf two.lf three.lf four.lf five.lf six.lf seven.lf eight.lf nine.lf zero.osf one.osf two.osf three.osf
four.osf five.osf six.osf seven.osf eight.osf nine.osf zero.tf one.tf two.tf three.tf four.tf five.tf six.tf seven.tf
eight.tf nine.tf zero.tosf one.tosf two.tosf three.tosf four.tosf five.tosf six.tosf seven.tosf eight.tosf nine.tosf
zero.osf.zero zero.tosf.zero onehalf.lf onethird.lf twothirds.lf onequarter.lf threequarters.lf onehalf.osf
onethird.osf twothirds.osf onequarter.osf threequarters.osf asterism numbersign.osf numbersign.tf numbersign.tosf
florin.lf florin.osf florin.tf florin.tosf estimated numero degree.lf degree.osf numero.osf degree.tf degree.tosf
cent.lf currency.lf dollar.lf euro.lf sterling.lf yen.lf bitcoin.osf cent.osf colonsign.osf currency.osf dollar.osf
euro.osf franc.osf guarani.osf hryvnia.osf liraTurkish.osf peso.osf ruble.osf rupeeIndian.osf sterling.osf yen.osf
bitcoin.tf cent.tf colonsign.tf currency.tf dollar.tf euro.tf franc.tf guarani.tf hryvnia.tf liraTurkish.tf peso.tf
ruble.tf rupeeIndian.tf sterling.tf yen.tf bitcoin.tosf cent.tosf colonsign.tosf currency.tosf dollar.tosf euro.tosf
franc.tosf guarani.tosf hryvnia.tosf liraTurkish.tosf peso.tosf ruble.tosf rupeeIndian.tosf sterling.tosf yen.tosf
integral product summation radical partialdiff perthousand plus.lf minus.lf multiply.lf divide.lf equal.lf notequal.lf
greater.lf less.lf greaterequal.lf lessequal.lf plusminus.lf approxequal.lf logicalnot.lf infinity.lf percent.lf
plus.osf minus.osf multiply.osf divide.osf equal.osf notequal.osf greater.osf less.osf greaterequal.osf lessequal.osf
plusminus.osf approxequal.osf logicalnot.osf infinity.osf integral.osf product.osf summation.osf radical.osf
partialdiff.osf percent.osf perthousand.osf plus.tf minus.tf multiply.tf divide.tf equal.tf notequal.tf greater.tf
less.tf greaterequal.tf lessequal.tf plusminus.tf approxequal.tf logicalnot.tf infinity.tf integral.tf product.tf
summation.tf radical.tf partialdiff.tf plus.tosf minus.tosf multiply.tosf divide.tosf equal.tosf notequal.tosf
greater.tosf less.tosf greaterequal.tosf lessequal.tosf plusminus.tosf approxequal.tosf logicalnot.tosf infinity.tosf
integral.tosf product.tosf summation.tosf radical.tosf partialdiff.tosf lozenge lozenge.osf lozenge.tf lozenge.tosf
commaaccentcomb.loclMAH
"""),
    ("Vietnamese", False, """
Abreveacute Abrevedotbelow Abrevegrave Abrevehookabove Abrevetilde Acircumflexacute Acircumflexdotbelow
Acircumflexgrave Acircumflexhookabove Acircumflextilde Ahookabove Ecircumflexacute Ecircumflexdotbelow
Ecircumflexgrave Ecircumflexhookabove Ecircumflextilde Ehookabove Ihookabove Ocircumflexacute Ocircumflexdotbelow
Ocircumflexgrave Ocircumflexhookabove Ocircumflextilde Ohookabove Ohorn Ohornacute Ohorndotbelow Ohorngrave
Ohornhookabove Ohorntilde Uhookabove Uhorn Uhornacute Uhorndotbelow Uhorngrave Uhornhookabove Uhorntilde Ydotbelow
Yhookabove abreveacute abrevedotbelow abrevegrave abrevehookabove abrevetilde acircumflexacute acircumflexdotbelow
acircumflexgrave acircumflexhookabove acircumflextilde ahookabove ecircumflexacute ecircumflexdotbelow
ecircumflexgrave ecircumflexhookabove ecircumflextilde ehookabove ihookabove ocircumflexacute ocircumflexdotbelow
ocircumflexgrave ocircumflexhookabove ocircumflextilde ohookabove ohorn ohornacute ohorndotbelow ohorngrave
ohornhookabove ohorntilde uhookabove uhorn uhornacute uhorndotbelow uhorngrave uhornhookabove uhorntilde ydotbelow
yhookabove hookabovecomb horncomb brevecomb_acutecomb brevecomb_gravecomb brevecomb_hookabovecomb brevecomb_tildecomb
circumflexcomb_acutecomb circumflexcomb_gravecomb circumflexcomb_hookabovecomb circumflexcomb_tildecomb
"""),
    ("Cyrillic", False, """
A-cy Be-cy Ve-cy Ge-cy Gje-cy Geupturn-cy De-cy Ie-cy Iegrave-cy Io-cy Zhe-cy Ze-cy Ii-cy Iishort-cy Iigrave-cy Ka-cy
Kje-cy El-cy Em-cy En-cy O-cy Pe-cy Er-cy Es-cy Te-cy U-cy Ushort-cy Ef-cy Ha-cy Tse-cy Che-cy Sha-cy Shcha-cy Dzhe-cy
Softsign-cy Yeru-cy Hardsign-cy Lje-cy Nje-cy Dze-cy E-cy Ereversed-cy I-cy Yi-cy Je-cy Tshe-cy Yu-cy Ya-cy Dje-cy
Zhebreve-cy Abreve-cy Adieresis-cy Iebreve-cy Schwadieresis-cy Zhedieresis-cy Zedieresis-cy Imacron-cy Idieresis-cy
Odieresis-cy Edieresis-cy Umacron-cy Udieresis-cy Uhungarumlaut-cy Chedieresis-cy Yerudieresis-cy De-cy.loclBGR
El-cy.loclBGR Ef-cy.loclBGR a-cy be-cy ve-cy ge-cy gje-cy geupturn-cy de-cy ie-cy iegrave-cy io-cy zhe-cy ze-cy ii-cy
iishort-cy iigrave-cy ka-cy kje-cy el-cy em-cy en-cy o-cy pe-cy er-cy es-cy te-cy u-cy ushort-cy ef-cy ha-cy tse-cy
che-cy sha-cy shcha-cy dzhe-cy softsign-cy yeru-cy hardsign-cy lje-cy nje-cy dze-cy e-cy ereversed-cy i-cy yi-cy je-cy
tshe-cy yu-cy ya-cy dje-cy zhebreve-cy abreve-cy adieresis-cy iebreve-cy schwadieresis-cy zhedieresis-cy zedieresis-cy
imacron-cy idieresis-cy odieresis-cy edieresis-cy umacron-cy udieresis-cy uhungarumlaut-cy chedieresis-cy
yerudieresis-cy ve-cy.loclBGR ge-cy.loclBGR de-cy.loclBGR zhe-cy.loclBGR ze-cy.loclBGR ii-cy.loclBGR
iishort-cy.loclBGR ka-cy.loclBGR el-cy.loclBGR pe-cy.loclBGR te-cy.loclBGR tse-cy.loclBGR sha-cy.loclBGR
shcha-cy.loclBGR softsign-cy.loclBGR hardsign-cy.loclBGR yu-cy.loclBGR be-cy.loclSRB brevecomb-cy
"""),
]
# <<< GLYPH SETS

NESTED_SETS = [(name, names.split()) for name, nested, names in GLYPH_SETS if nested]  # each one includes the one before
EXTRA_SETS = [(name, names.split()) for name, nested, names in GLYPH_SETS if not nested]  # added after any of those


def plain(value):
    """A custom parameter value as plain Python, to compare what the font has with what it would get."""
    if value is None or isinstance(value, str):
        return None if value is None else str(value)
    if hasattr(value, "position") and hasattr(value, "size"):  # an alignment zone
        return {"pos": plain(value.position), "size": plain(value.size)}
    if isinstance(value, (bool, int, float)):
        return int(value) if float(value) == int(value) else float(value)
    if hasattr(value, "keys"):
        return dict((str(key), plain(value[key])) for key in value.keys())
    try:
        return [plain(item) for item in value]
    except TypeError:
        return value


def setParameter(font, name, value):
    """Gives the font this custom parameter, switched on. True if something had to change.
    A parameter that is switched off in Font Info reads as if it were not there, and it stays
    off when it gets a new value: that is why it is looked for by name and switched on here."""
    changed = False
    found = [parameter for parameter in font.customParameters if parameter.name == name]
    if not found or plain(found[0].value) != plain(value):
        font.customParameters[name] = value
        changed = True
        found = [parameter for parameter in font.customParameters if parameter.name == name]
    if found and not found[0].active:
        found[0].active = True
        changed = True
    return changed


def switchedOff(font, name):
    """Whether the font has this custom parameter, but switched off."""
    found = [parameter for parameter in font.customParameters if parameter.name == name]
    return bool(found) and not found[0].active


def removeParameter(owner, name):
    """Takes this custom parameter away from the font, master or export, switched on or off."""
    for parameter in [parameter for parameter in owner.customParameters if parameter.name == name]:
        owner.removeObjectFromCustomParameters_(parameter)


def fontUnicodes(font):
    """The Unicode values (as numbers) of the glyphs that are exported."""
    unicodes = set()
    for glyph in font.glyphs:
        if glyph.export and glyph.unicodes:
            for code in glyph.unicodes:
                unicodes.add(int(code, 16))
    return unicodes


def unicodeRanges(unicodes):
    """The bits of the Unicode blocks the font has at least one character of."""
    bits = set(bit for bit, first, last in UNICODE_RANGES if any(first <= code <= last for code in unicodes))
    if any(code > 0xFFFF for code in unicodes):
        bits.add(57)  # "Non-Plane 0": there are characters beyond the basic plane
    return sorted(bits)


def codePageRanges(unicodes):
    """The code pages the font supports, as Glyphs writes them (their numbers, as text)."""
    hasASCII = all(code in unicodes for code in range(0x20, 0x7E))
    pages = [page for bit, page, needsASCII, characters in CODE_PAGES
             if (hasASCII or not needsASCII) and all(ord(character) in unicodes for character in characters)]
    return pages or ["1252"]  # without any, Latin 1: the font would not be listed in Microsoft Word


REGULAR_NAMES = ("Regular", "Italic", "Regular Italic")


def regularOf(font):
    """The Regular of this file, to measure it: (its metrics, a function that gives its layer of
    a glyph name, how it is told). It is the instance called Regular (or Italic), or the static
    instance closest to weight 400 and normal width, or a master if the file has no instances."""
    instances = [instance for instance in font.instances if instance.type == 0]  # 0 = static
    instances = [instance for instance in instances if instance.active] or instances
    if instances:
        def distance(instance):
            return (
                instance.name not in REGULAR_NAMES,
                abs((instance.weightClass or 400) - 400),
                abs((instance.widthClass or 5) - 5),
            )
        instance = min(instances, key=distance)
        try:
            interpolated = instance.interpolatedFontProxy  # interpolates only what is asked for
        except AttributeError:
            interpolated = instance.interpolatedFont
        if interpolated and len(interpolated.masters):
            def layerOf(name):
                glyph = interpolated.glyphs[name]
                return glyph.layers[0] if glyph and len(glyph.layers) else None
            return interpolated.masters[0], layerOf, "the instance " + str(instance.name)
    if not len(font.masters):
        return None, None, ""
    master = font.masters[0]
    for candidate in font.masters:
        if candidate.name in REGULAR_NAMES:
            master = candidate
            break

    def layerOf(name):
        glyph = font.glyphs[name]
        return glyph.layers[master.id] if glyph else None
    return master, layerOf, "the master " + str(master.name)


def familyAlignmentZones(regular):
    """The alignment zones of the Regular (see regularOf) and where they come from."""
    master, layerOf, told = regular
    if master is None:
        return [], ""
    return zoneList(master.alignmentZones), told


def roundUp(value):
    """To the next multiple of ROUND_TO, away from zero: 893 is 900 and -243 is -250."""
    steps = math.ceil(abs(value) / float(ROUND_TO) - 0.000001)
    return int(steps * ROUND_TO) * (-1 if value < 0 else 1)


def isExported(layer):
    """Master layers, and the brace and bracket layers: the ones that end up in the fonts."""
    if layer.layerId == layer.associatedMasterId:
        return True
    try:
        attributes = layer.attributes
        return bool(attributes) and ("coordinates" in attributes or "axisRules" in attributes)
    except Exception:
        return False


def stemThickness(layer):
    """The thickness of the left vertical stem of a glyph like H, cut across at a quarter of its
    height (below the bar, above the serifs)."""
    bounds = layer.bounds
    if not bounds.size.width or not bounds.size.height:
        return None
    y = bounds.origin.y + bounds.size.height / 4.0
    points = layer.intersectionsBetweenPoints((bounds.origin.x - 100, y), (bounds.origin.x + bounds.size.width + 100, y), components=True)
    places = [point.x for point in points][1:-1]  # the first and the last are the ends of the cut
    if len(places) < 2 or len(places) % 2:
        return None
    return abs(places[1] - places[0])


def barThickness(layer):
    """The thickness of the horizontal bar of a glyph like H, cut through the middle of its width."""
    bounds = layer.bounds
    if not bounds.size.width or not bounds.size.height:
        return None
    x = bounds.origin.x + bounds.size.width / 2.0
    points = layer.intersectionsBetweenPoints((x, bounds.origin.y - 100), (x, bounds.origin.y + bounds.size.height + 100), components=True)
    heights = [point.y for point in points][1:-1]  # the first and the last are the ends of the cut
    if len(heights) != 2:
        return None
    return abs(heights[1] - heights[0])


def number(value):
    """A measure as it is told: 906 or -429.8"""
    value = round(float(value), 1)
    return str(int(value)) if value == int(value) else str(value)


def verticalMetrics(font, regular):
    """The vertical metrics of the font (see VERTICAL_METRICS) and what was measured to get
    them: a list of (name, value) and the lines of the report. No metrics if nothing is drawn."""
    master, layerOf, regularTold = regular
    masterNames = dict((fontMaster.id, str(fontMaster.name)) for fontMaster in font.masters)
    highest = lowest = top = bottom = None  # each one: (height, glyph name, master name, is a mark)
    for glyph in font.glyphs:
        if not glyph.export:
            continue
        try:
            layers = list(glyph.layers)
        except Exception:  # a glyph with layers that belong to no master: only the ones of the masters
            layers = [glyph.layers[fontMaster.id] for fontMaster in font.masters]
        name = str(glyph.name)
        mark = glyph.category == "Mark" or (glyph.unicode or "").startswith("03") and "0300" <= glyph.unicode <= "036F"
        for layer in layers:
            if layer is None or not isExported(layer):
                continue
            bounds = layer.bounds
            if not bounds.size.width and not bounds.size.height:
                continue
            low = bounds.origin.y
            high = low + bounds.size.height
            masterName = masterNames.get(layer.associatedMasterId, "")
            # At the same height, a letter tells more than the accent it is made with
            if highest is None or high > highest[0] or (high == highest[0] and highest[3] and not mark):
                highest = (high, name, masterName, mark)
            if lowest is None or low < lowest[0] or (low == lowest[0] and lowest[3] and not mark):
                lowest = (low, name, masterName, mark)
            if name == ASCENDER_GLYPH and (top is None or high > top[0]):
                top = (high, name, masterName, mark)
            if name == DESCENDER_GLYPH and (bottom is None or low < bottom[0]):
                bottom = (low, name, masterName, mark)
    if highest is None:
        return [], ["Nothing is drawn in this font: there is nothing to measure."]

    report = [
        "Highest point: %s (%s, %s)" % (number(highest[0]), highest[1], highest[2]),
        "Lowest point: %s (%s, %s)" % (number(lowest[0]), lowest[1], lowest[2]),
    ]
    if top:
        report.append("Top of %s: %s (%s)" % (ASCENDER_GLYPH, number(top[0]), top[2]))
    else:
        report.append("Top of %s: not in the font, the highest point is used" % ASCENDER_GLYPH)
    if bottom:
        report.append("Bottom of %s: %s (%s)" % (DESCENDER_GLYPH, number(bottom[0]), bottom[2]))
    else:
        report.append("Bottom of %s: not in the font, the lowest point is used" % DESCENDER_GLYPH)
    top = top or highest
    bottom = bottom or lowest
    values = {
        "winAscent": max(0, roundUp(highest[0])),
        "typoAscender": roundUp(top[0]),
        "hheaAscender": roundUp(top[0]),
        "winDescent": max(0, -roundUp(lowest[0])),  # winDescent is written as a positive number
        "typoDescender": roundUp(bottom[0]),
        "hheaDescender": roundUp(bottom[0]),
        "typoLineGap": 0,
        "hheaLineGap": 0,
    }

    # The lines: as thick as the horizontals of the Regular
    thickness = measured = None
    if layerOf:
        layer = layerOf(STROKE_GLYPH)
        if layer is not None:
            thickness = barThickness(layer)
            measured = "Bar of %s" % STROKE_GLYPH
        if not thickness:
            layer = layerOf("hyphen")
            if layer is not None and layer.bounds.size.height:
                thickness = layer.bounds.size.height
                measured = "Hyphen (no bar of %s to measure)" % STROKE_GLYPH
    if thickness:
        report.append("%s: %s (%s)" % (measured, number(thickness), regularTold))
        thickness = max(1, int(round(thickness)))
        overshoot = 0
        for zone in master.alignmentZones or []:
            if zone.position == master.descender:
                overshoot = abs(zone.size)
        report.append("x-height %s, descender %s, overshoot %s (%s)" % (number(master.xHeight), number(master.descender), number(overshoot), regularTold))
        values["strikeoutSize"] = thickness
        values["underlineThickness"] = thickness
        # Both positions are the top of the line
        values["strikeoutPosition"] = int(round(master.xHeight * STRIKEOUT_MIDDLE + thickness / 2.0))
        values["underlinePosition"] = int(round(master.descender - overshoot + thickness))
    else:
        report.append("No %s or hyphen to measure: the strikeout and the underline are not set" % STROKE_GLYPH)
    return [(name, values[name]) for name in VERTICAL_METRICS if name in values], report


def zoneList(zones):
    """Alignment zones as the custom parameter takes them, without repeated ones."""
    result = []
    for zone in zones or []:
        zone = plain(zone)
        if zone not in result:
            result.append(zone)
    return result


def glyphOrder(base, extras):
    """The glyph names of a nested set (by index) followed by the chosen extra sets (a list of on/off)."""
    names = list(NESTED_SETS[base][1])
    for (name, extraNames), chosen in zip(EXTRA_SETS, extras):
        if chosen:
            names += extraNames
    return names


def guessGlyphOrder(font):
    """Which set this font already follows: (index of the nested set, or None to leave the
    glyph order as it is; the extra sets, on or off)."""
    fontNames = set(glyph.name for glyph in font.glyphs)
    extras = [any(name in fontNames for name in names) for title, names in EXTRA_SETS]
    current = plain(font.customParameters["glyphOrder"])
    if current is None:
        # No glyph order yet: the smallest set that has all the glyphs of the font that are in the biggest one
        known = fontNames & set(NESTED_SETS[-1][1])
        for index, (title, names) in enumerate(NESTED_SETS):
            if known <= set(names):
                return index, extras
    for index in range(len(NESTED_SETS)):
        for combination in range(2 ** len(EXTRA_SETS)):
            chosen = [bool(combination >> position & 1) for position in range(len(EXTRA_SETS))]
            if current == glyphOrder(index, chosen):
                return index, chosen
    return None, extras  # an order of its own: not touched unless a set is chosen


def hasParameter(owner, name):
    """Whether the font or master has this custom parameter, switched on or off."""
    return any(parameter.name == name for parameter in owner.customParameters)


def fontStem(font, horizontal):
    """The stem of the font called STROKE_GLYPH with this direction, or None."""
    for index in range(font.countOfStems()):  # Glyphs 3 cannot loop over the stems of a font without stems
        stem = font.objectInStemsAtIndex_(index)
        if stem.name == STROKE_GLYPH and bool(stem.horizontal) == horizontal:
            return stem
    return None


def isGlyphs4():
    try:
        return float(Glyphs.versionNumber) >= 4
    except Exception:
        return False


def ownAxisLocation(font, master):
    """The Axis Location a master or an export has: {axis name: value}, only for the axes it has
    one for. In Glyphs 3 it is a custom parameter; in Glyphs 4 it is a value of the master or
    export itself (it is still saved as that custom parameter)."""
    locations = {}
    if isGlyphs4():
        for axis in font.axes:
            try:
                # the external value is kept next to the internal one; None if the master has none
                value = master.pyobjc_instanceMethods.axesValues()[axis.id].overshootValue()
            except Exception:
                value = master.axisExternalValueValueForId_(axis.id)
            if value is not None:
                locations[str(axis.name)] = plain(value)
        return locations
    for parameter in master.customParameters:
        if parameter.name == "Axis Location" and parameter.active:
            for item in parameter.value or []:
                locations[str(item["Axis"])] = plain(item["Location"])
            break
    return locations


def setAxisLocation(font, master, locations):
    """Gives the master this Axis Location: a list of (axis name, value) for every axis."""
    if isGlyphs4():
        values = dict(locations)
        for axis in font.axes:
            master.setAxisExternalValueValue_forId_(values[str(axis.name)], axis.id)
    else:
        setParameter(master, "Axis Location", [{"Axis": name, "Location": value} for name, value in locations])


def removeAxisLocation(font, master):
    """Leaves the master or export without an Axis Location."""
    if isGlyphs4():
        values = master.pyobjc_instanceMethods.axesValues()
        for axis in font.axes:
            value = values.objectForKey_(axis.id) if values is not None else None
            if value is not None:
                value.pyobjc_instanceMethods.setOvershootValue_(None)
    removeParameter(master, "Axis Location")


def mastersPlan(font):
    """What each master has and what it would get: a list with, for each master, its stems
    [(the stem is horizontal, measured value or None, value it has now or None)], the icon glyph
    (the one to add or None, the one it has or None) and the Axis Location ([(axis, value)],
    whether something is missing in the master)."""
    icon = None
    for name in MASTER_ICON_GLYPHS:
        if font.glyphs[name]:
            icon = name
            break
    glyph = font.glyphs[STROKE_GLYPH]
    plan = []
    for master in font.masters:
        layer = glyph.layers[master.id] if glyph else None
        stems = []
        for horizontal, measure in ((False, stemThickness), (True, barThickness)):
            measured = measure(layer) if layer is not None else None
            stem = fontStem(font, horizontal)
            now = plain(master.valueValueForStemId_(stem.id)) if stem is not None else None
            stems.append((horizontal, int(round(measured)) if measured else None, now))

        hasIcon = hasParameter(master, "Master Icon Glyph Name")
        nowIcon = master.customParameters["Master Icon Glyph Name"]

        own = ownAxisLocation(font, master)
        locations = []
        for axis, coordinate in zip(font.axes, master.axes):
            name = str(axis.name)
            locations.append((name, own[name] if name in own else plain(coordinate)))
        incomplete = any(str(axis.name) not in own for axis in font.axes)

        plan.append({
            "master": master,
            "name": str(master.name),
            "stems": stems,
            "icon": (None if hasIcon else icon, str(nowIcon) if nowIcon else None),
            "location": (locations, incomplete),
        })
    return plan


def carried(pairs, value):
    """Where a coordinate lands when it follows the (coordinate, location) pairs of the masters:
    between two masters it goes in proportion, and beyond the last one it keeps that slope.
    Whole numbers, unless the axis is a short one (slant, for example)."""
    pairs = sorted(set(pairs))
    if not pairs:
        return value
    for coordinate, location in pairs:
        if coordinate == value:
            return location
    if len(pairs) == 1 or pairs[0][0] == pairs[-1][0]:
        return plain(value + pairs[0][1] - pairs[0][0])
    first = 0
    while first < len(pairs) - 2 and value > pairs[first + 1][0]:
        first += 1
    (a, locationA), (b, locationB) = pairs[first], pairs[first + 1]
    if a == b:
        return locationA
    location = locationA + (value - a) * (locationB - locationA) / float(b - a)
    short = abs(pairs[-1][1] - pairs[0][1]) < 50
    return plain(round(location, 1) if short else round(location))


NO_LINK = (False, False, "Regular")  # an export that is neither the bold nor the italic of another


def styleLink(name, names):
    """How an export is linked by its name: (is the bold, is the italic, of which style), or None
    if its name has neither Bold nor Italic as a word."""
    words = name.split()
    bold, italic = "Bold" in words, "Italic" in words
    if not bold and not italic:
        return None
    rest = " ".join(word for word in words if word not in ("Bold", "Italic")) or "Regular"
    if bold:
        # Bold Condensed is the bold of Regular Condensed, if there is one; if not, of Condensed
        regular = " ".join("Regular" if word == "Bold" else word for word in words if word != "Italic")
        if regular in names:
            rest = regular
    return bold, italic, rest


def exportsPlan(font, masters):
    """What each export has and what it would get. `masters` is the plan of the masters: the Axis
    Location of the exports follows theirs."""
    pairs = [[] for axis in font.axes]
    for item in masters:
        locations, incomplete = item["location"]
        for index, coordinate in enumerate(list(item["master"].axes)[:len(locations)]):
            pairs[index].append((plain(coordinate), locations[index][1]))
    names = [str(instance.name) for instance in font.instances if instance.type == 0]

    plan = []
    for instance in font.instances:
        item = {"instance": instance, "name": str(instance.name), "variable": instance.type != 0}
        item["fileName"] = str(instance.customParameters["fileName"]) if hasParameter(instance, "fileName") else None
        if item["variable"]:
            prefix = instance.propertyForName_("variationsPostScriptNamePrefix")
            item["family"] = str(instance.familyName) if instance.propertyForName_("familyNames") is not None and instance.familyName else None
            item["prefix"] = str(prefix.value) if prefix is not None and prefix.value else None
            plan.append(item)
            continue

        item["features"] = hasParameter(instance, "Update Features")
        item["autohint"] = hasParameter(instance, "Autohint")

        stem = None
        try:
            interpolated = instance.interpolatedFontProxy
        except AttributeError:
            interpolated = instance.interpolatedFont
        glyph = interpolated.glyphs[STROKE_GLYPH] if interpolated else None
        if glyph and len(glyph.layers):
            stem = stemThickness(glyph.layers[0])
        options = instance.customParameters["TTFAutohint options"]
        options = str(options) if options else None
        wanted = options
        if stem:
            stem = "--fallback-stem-width=%d" % round(stem)
            if options is None:
                wanted = TTF_AUTOHINT_OPTIONS + " " + stem
            elif "--fallback-stem-width=" in options:
                wanted = re.sub(r"--fallback-stem-width=\S+", stem, options)
            else:
                wanted = options + " " + stem
        item["ttf"] = (wanted, options)

        own = ownAxisLocation(font, instance)
        locations = []
        for index, (axis, coordinate) in enumerate(zip(font.axes, instance.axes)):
            name = str(axis.name)
            locations.append((name, own[name] if name in own else carried(pairs[index], plain(coordinate))))
        # Glyphs 4 does not keep the Axis Location of an export when it is the same as its
        # coordinates (it is what it uses anyway), so there it is not missing
        coordinates = [plain(coordinate) for coordinate in instance.axes]
        item["location"] = (locations, any(name not in own and not (isGlyphs4() and value == coordinates[index]) for index, (name, value) in enumerate(locations)))

        link = styleLink(item["name"], names)
        now = (bool(instance.isBold), bool(instance.isItalic), str(instance.linkStyle or "Regular"))
        item["link"] = (link, now)
        plan.append(item)

    # A link made by hand stays (a Heavy that is the bold of Medium), unless it is broken: it
    # points to a style that is not an export, or it is the same link an export has by its name.
    # Two fonts would end up with the same name, so that one is taken away.
    byName = [item["link"][0] for item in plan if not item["variable"] and item["link"][0]]
    for item in plan:
        if item["variable"] or item["link"][0]:
            continue
        now = item["link"][1]
        if (now[0] or now[1]) and (now[2] not in names or now in byName):
            item["link"] = (NO_LINK, now)
    return plan


def blueScaleFor(font):
    """The blueScale the font needs for its biggest alignment zone, and that zone; (None, zone)
    if the zones are small enough for the value Glyphs uses by itself. From the PostScript
    autohinting tutorial of Glyphs: a zone of that size can only be flattened up to
    (0.49 + 240 / size) / 72 * 300 pixels per em, and blueScale is (PPM * 72 / 300 - 0.49) / 240."""
    biggest = 0
    for master in font.masters:
        for zone in master.alignmentZones or []:
            biggest = max(biggest, abs(zone.size))
    if biggest <= BLUE_SCALE_ZONE:
        return None, plain(biggest)
    ppm = math.floor((0.49 + 240.0 / biggest) / 72.0 * 300.0)
    return round((ppm * 72.0 / 300.0 - 0.49) / 240.0, 5), plain(biggest)


# ────────────────────────────────────────────────────────────────
# Starting again
# ────────────────────────────────────────────────────────────────
RESET_QUESTION = (
    "This takes away from the font everything this script sets, so that you can start again:\n\n"
    u"• Font: copyright, designer, manufacturer, license and trademark, their URLs, the Vendor ID and the version string; "
    "the glyph order, the custom parameters of the Font tab and the vertical metrics (in the masters too).\n"
    u"• Masters: Master Icon Glyph Name and Axis Location.\n"
    u"• Exports: fileName, Update Features, Autohint, TTFAutohint options, Axis Location and style linking; "
    "in the variable font, its family name and its PostScript name prefix.\n\n"
    "The family name, the version, the units per em, the stems and every other parameter stay as they are.\n\n"
    "The font is not saved: to get everything back, close it without saving."
)


def resetFontInfo(font):
    """Takes away from the font everything this script sets (the list is in RESET_QUESTION),
    whoever put it there. The stems stay: they are measurements that manual hints may use, and
    the script corrects them anyway."""
    for key in LABELS:
        writeInfo(font, key, None)
    for name in ["glyphOrder"] + CHOSEN_PARAMETERS + VERTICAL_METRICS:
        removeParameter(font, name)
    for master in font.masters:
        for name in VERTICAL_METRICS + ["Master Icon Glyph Name"]:
            removeParameter(master, name)
        removeAxisLocation(font, master)
    for instance in font.instances:
        for name in ("fileName", "Update Features", "Autohint", "TTFAutohint options"):
            removeParameter(instance, name)
        if instance.type != 0:  # the variable font export
            for key in ("familyNames", "variationsPostScriptNamePrefix"):
                writeInfo(instance, key, None)
            continue
        removeAxisLocation(font, instance)
        instance.isBold, instance.isItalic, instance.linkStyle = False, False, ""


def confirm(title, text, button):
    """Asks before doing something that Undo does not take back. Return presses Cancel."""
    alert = NSAlert.alloc().init()
    alert.setMessageText_(title)
    alert.setInformativeText_(text)
    alert.addButtonWithTitle_("Cancel")
    alert.addButtonWithTitle_(button)
    return alert.runModal() == 1001  # the second button


# ────────────────────────────────────────────────────────────────
# Texts with styles: the preview of the window and the report at the end
# ────────────────────────────────────────────────────────────────
RULE = u"─" * 120  # the line between two sections; what does not fit in the width is cut off
REPORT_WIDTH, REPORT_HEIGHT = 480, 460  # the report: beyond that height it scrolls


def note(text):
    """A piece of a line that is a remark about the value (in italics, gray)."""
    return (text, "note")


class StyledText:
    """A text in sections (a rule and a heading), with titles and lines of «label: value».
    It can be had as plain text or with its styles: headings and labels in bold, notes in italics."""

    def __init__(self):
        self.pieces = []  # (text, style)
        self.marks = {}  # a name for a section: the piece it starts at
        self.fresh = True  # nothing yet under the last heading

    def section(self, heading, mark=None):
        if self.pieces:
            self.pieces += [("\n", "text"), (RULE + "\n", "rule")]
        if mark is not None:
            self.marks[mark] = len(self.pieces)
        self.pieces += [(heading + "\n", "heading"), ("\n", "gap")]
        self.fresh = True

    def title(self, text):
        """The name of what the next lines are about. A blank line sets it apart from the lines before."""
        if not self.fresh:
            self.pieces.append(("\n", "text"))
        self.pieces.append((text + "\n", "title"))
        self.fresh = False

    def line(self, label, *pieces):
        """«label: value». Each piece of the value is a text or a note()."""
        self.pieces.append((label + ": ", "label"))
        self.pieces += [piece if isinstance(piece, tuple) else (piece, "text") for piece in pieces]
        self.pieces.append(("\n", "text"))
        self.fresh = False

    def sentence(self, text, style="text"):
        self.pieces.append((text + "\n", style))
        self.fresh = False

    def plain(self, ruleLength=24):
        return "".join(RULE[:ruleLength] + "\n" if style == "rule" else text for text, style in self.pieces).strip()

    def styled(self):
        """The text with its styles, and where each marked section starts in it."""
        regular, bold = NSFont.systemFontOfSize_(12), NSFont.boldSystemFontOfSize_(12)
        italic = NSFontManager.sharedFontManager().convertFont_toHaveTrait_(regular, NSItalicFontMask)
        black, gray = NSColor.labelColor(), NSColor.secondaryLabelColor()
        paragraph = NSMutableParagraphStyle.alloc().init()
        paragraph.setParagraphSpacing_(3)
        cut = NSMutableParagraphStyle.alloc().init()
        cut.setLineBreakMode_(NSLineBreakByClipping)
        styles = {
            "text": (regular, black, paragraph),
            "label": (bold, black, paragraph),
            "title": (NSFont.boldSystemFontOfSize_(13), black, paragraph),
            "heading": (NSFont.boldSystemFontOfSize_(11), gray, paragraph),
            "note": (italic, gray, paragraph),
            "rule": (NSFont.systemFontOfSize_(9), NSColor.tertiaryLabelColor(), cut),
            "gap": (NSFont.systemFontOfSize_(4), black, paragraph),  # the blank line under a heading, lower than a line of text
        }
        result = NSMutableAttributedString.alloc().init()
        marks = {}
        starts = dict((piece, mark) for mark, piece in self.marks.items())
        for index, (text, style) in enumerate(self.pieces):
            if index in starts:
                marks[starts[index]] = result.length()
            font, color, paragraphStyle = styles[style]
            attributes = {NSFontAttributeName: font, NSForegroundColorAttributeName: color, NSParagraphStyleAttributeName: paragraphStyle}
            result.appendAttributedString_(NSAttributedString.alloc().initWithString_attributes_(text, attributes))
        return result, marks


def reportDialog(title, text):
    """A dialog with a StyledText in it, with its styles."""
    view = NSTextView.alloc().initWithFrame_(NSMakeRect(0, 0, REPORT_WIDTH, 10))
    view.setEditable_(False)
    view.setDrawsBackground_(False)
    view.textStorage().setAttributedString_(text.styled()[0])
    view.layoutManager().ensureLayoutForTextContainer_(view.textContainer())
    height = view.layoutManager().usedRectForTextContainer_(view.textContainer()).size.height + 6
    view.setFrameSize_((REPORT_WIDTH, height))
    accessory = view
    if height > REPORT_HEIGHT:
        accessory = NSScrollView.alloc().initWithFrame_(NSMakeRect(0, 0, REPORT_WIDTH + 16, REPORT_HEIGHT))
        accessory.setHasVerticalScroller_(True)
        accessory.setDrawsBackground_(False)
        accessory.setDocumentView_(view)
    alert = NSAlert.alloc().init()
    alert.setMessageText_(title)
    alert.setAccessoryView_(accessory)
    return alert


def showReport(title, text):
    """Shows the report at the end. If the dialog with styles cannot be made, as plain text."""
    try:
        dialog = reportDialog(title, text)
    except Exception:
        Message(text.plain(), title)
        return
    dialog.runModal()


# ────────────────────────────────────────────────────────────────
# The window
# ────────────────────────────────────────────────────────────────
class SetFontInfoWindow:
    def __init__(self, kind=None):
        self.font = Glyphs.font
        if not self.font:
            Message("Please open a font first.", "No font open")
            return
        font = self.font

        self.kind = guessTemplate(font) if kind is None else kind  # after a reset, the kind that was chosen
        # The field under the year is the client in a custom font and the designers in a
        # retail font: each kind keeps its own text while the window is open.
        self.whoTexts = ["" for template in TEMPLATES]
        self.whoTexts[self.kind] = readText(font, "designers")

        year = re.search(r"(19|20)\d\d", readText(font, "copyrights"))
        year = year.group(0) if year else str(date.today().year)

        # What is calculated from the font, once
        unicodes = fontUnicodes(font)
        self.unicodeRanges = unicodeRanges(unicodes)
        self.codePageRanges = codePageRanges(unicodes)
        regular = regularOf(font)
        self.zones, self.zonesFrom = familyAlignmentZones(regular)
        self.verticalMetrics, metricsReport = verticalMetrics(font, regular)
        self.mastersPlan = mastersPlan(font)
        self.exportsPlan = exportsPlan(font, self.mastersPlan)
        self.blueScale, self.biggestZone = blueScaleFor(font)
        setIndex, extras = guessGlyphOrder(font)

        self.w = Window((1010, 760), "Set Font Info", minSize=(900, 760))

        # On the left, one tab for each tab of Font Info; on the right, what Font Info will have
        tabsLeft, tabsWidth = 10, 525
        self.w.tabs = Tabs((tabsLeft, 10, tabsWidth, -52), TAB_TITLES, callback=self.showSection)
        self.fontTab, self.mastersTab, self.exportsTab = [self.w.tabs[index] for index in range(len(TAB_TITLES))]
        left, labelWidth, fieldLeft, right = 10, 125, 140, tabsWidth - 30  # inside a tab

        # ── Font ──
        tab = self.fontTab
        y = 14
        tab.kindLabel = TextBox((left, y + 1, labelWidth, 20), "Font:")
        tab.kind = RadioGroup((fieldLeft, y, 260, 22), [template["name"] for template in TEMPLATES], isVertical=False, callback=self.kindChanged)
        tab.kind.set(self.kind)
        y += 36

        fieldWidth = right - fieldLeft
        tab.familyLabel = TextBox((left, y + 2, labelWidth, 20), "Family name:")
        tab.family = EditText((fieldLeft, y, fieldWidth, 22), font.familyName or "", callback=self.updatePreview)
        y += 30

        tab.yearLabel = TextBox((left, y + 2, labelWidth, 20), "Year:")
        tab.year = EditText((fieldLeft, y, 80, 22), year, callback=self.updatePreview)
        tab.versionLabel = TextBox((fieldLeft + 110, y + 2, 60, 20), "Version:")
        tab.version = EditText((fieldLeft + 170, y, 80, 22), versionText(font), callback=self.updatePreview)
        y += 30

        tab.whoLabel = TextBox((left, y + 2, labelWidth, 20), "")
        tab.who = EditText((fieldLeft, y, fieldWidth, 22), self.whoTexts[self.kind], callback=self.updatePreview)
        y += 38

        # The data of the foundry: what the font has or, in a font without it, what was used last time
        tab.foundryLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        tab.foundryLabel = TextBox((left, y, right - left, 16), "Your foundry. Remembered for the next fonts. (none) is not added to the font.", sizeStyle="small")
        y += 24

        tab.designerURLLabel = TextBox((left, y + 2, labelWidth, 20), "Designer URL:")
        tab.designerURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "designerURL") or self.rememberedFor(self.kind, "designerURL"), callback=self.updatePreview)
        y += 30

        tab.manufacturerLabel = TextBox((left, y + 2, labelWidth, 20), "Manufacturer:")
        tab.manufacturer = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "manufacturers") or remembered("manufacturer"), callback=self.updatePreview)
        y += 30

        tab.manufacturerURLLabel = TextBox((left, y + 2, labelWidth, 20), "Manufacturer URL:")
        tab.manufacturerURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "manufacturerURL") or remembered("manufacturerURL"), callback=self.updatePreview)
        y += 30

        tab.vendorIDLabel = TextBox((left, y + 2, labelWidth, 20), "Vendor ID:")
        tab.vendorID = EditText((fieldLeft, y, 80, 22), readText(font, "vendorID") or remembered("vendorID"), callback=self.updatePreview)
        tab.vendorIDNote = TextBox((fieldLeft + 92, y + 4, fieldWidth - 92, 16), "4 characters, registered with Microsoft.", sizeStyle="small")
        y += 30

        tab.licenseURLLabel = TextBox((left, y + 2, labelWidth, 20), "License URL:")
        tab.licenseURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "licenseURL") or self.rememberedFor(self.kind, "licenseURL"), callback=self.updatePreview)
        y += 38

        # The custom parameters: each one is set only if it is checked
        tab.parametersLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        tab.glyphOrderLabel = TextBox((left, y + 2, labelWidth, 20), "Glyph order:")
        tab.glyphOrder = PopUpButton((fieldLeft, y, 130, 22), [LEAVE] + [name for name, names in NESTED_SETS], callback=self.updatePreview)
        tab.glyphOrder.set(0 if setIndex is None else setIndex + 1)
        self.extraBoxes = []
        x = fieldLeft + 142
        for index, (name, names) in enumerate(EXTRA_SETS):
            box = CheckBox((x, y + 1, 105, 20), name, value=extras[index], callback=self.updatePreview)
            setattr(tab, "extraSet%d" % index, box)
            self.extraBoxes.append(box)
            x += 108
        y += 32

        self.parameterBoxes = {}
        rows = (len(CHOSEN_PARAMETERS) + 1) // 2  # two columns
        for index, name in enumerate(CHOSEN_PARAMETERS):
            column, row = divmod(index, rows)
            box = CheckBox((left + column * 245, y + row * 22, 240, 20), name, value=remembered("parameter." + name) != "no", callback=self.updatePreview)
            setattr(tab, "parameter%d" % index, box)
            self.parameterBoxes[name] = box
        if not self.zones:
            self.parameterBoxes["Family Alignment Zones"].enable(False)
        if self.blueScale is None:  # the zones are small enough: nothing to set
            self.parameterBoxes["blueScale"].enable(False)
        y += rows * 22 + 10

        # The vertical metrics, and what was measured in the font to get them
        tab.metricsLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        tab.metrics = CheckBox((left, y, right - left, 20), "Set the vertical metrics", value=remembered("verticalMetrics") != "no", callback=self.updatePreview)
        if not self.verticalMetrics:
            tab.metrics.enable(False)
        y += 26
        tab.metricsReport = TextBox((left, y, right - left, 90), "\n".join(metricsReport), sizeStyle="small")

        # ── Masters and Exports: a checkbox for each thing, with what it does ──
        def choices(tab, intro, choices, prefix, preference):
            boxes = {}
            tab.intro = TextBox((left, 14, right - left, 16), intro, sizeStyle="small")
            y = 42
            for name, title, explanation in choices:
                box = CheckBox((left, y, right - left, 20), title, value=remembered(preference + name) != "no", callback=self.updatePreview)
                setattr(tab, prefix + name, box)
                setattr(tab, prefix + name + "Note", TextBox((left + 20, y + 21, right - left - 20, 30), explanation, sizeStyle="small"))
                boxes[name] = box
                y += 58
            return boxes

        self.masterBoxes = choices(self.mastersTab, "What every master gets. Nothing here is for manual hinting.", MASTER_CHOICES, "master_", "master.")
        self.exportBoxes = choices(self.exportsTab, "What every export gets. What an export already has is not replaced.", EXPORT_CHOICES, "export_", "export.")

        previewLeft = tabsLeft + tabsWidth + 15
        self.w.previewLabel = TextBox((previewLeft, 14, -15, 20), "This is what Font Info will have:")
        self.w.preview = TextEditor((previewLeft, 38, -15, -52), "", readOnly=True)

        self.w.resetButton = Button((15, -38, 140, 22), u"Reset Font Info…", callback=self.reset)
        self.w.note = TextBox((170, -42, -290, 30), "", sizeStyle="small")
        self.w.cancelButton = Button((-275, -38, 110, 22), "Cancel", callback=self.close)
        self.w.applyButton = Button((-145, -38, 130, 22), "Set Font Info", callback=self.apply)
        self.w.setDefaultButton(self.w.applyButton)

        # The fields that may stay without a value say so, in gray, until something is written
        for field in (tab.designerURL, tab.manufacturerURL, tab.vendorID):
            field.getNSTextField().setPlaceholderString_(NONE)

        self.showKind()
        self.updatePreview(None)
        self.w.open()
        self.w.makeKey()

    # ── What is written in the window ──────────────────────────
    def rememberedFor(self, kind, name):
        # A custom font and a retail font usually have different designer and license URLs
        return remembered(name + "." + TEMPLATES[kind]["id"])

    def needs(self, placeholder):
        """Whether the chosen kind of font names this placeholder inside a longer text
        (the license that points to the License URL): then it cannot be left as (none)."""
        return any(text and placeholder in text and text != placeholder for key, text in TEMPLATES[self.kind]["info"])

    def showKind(self):
        self.fontTab.whoLabel.set(TEMPLATES[self.kind]["who"] + ":")
        self.fontTab.licenseURL.getNSTextField().setPlaceholderString_("" if self.needs("(LICENSE URL)") else NONE)

    def kindChanged(self, sender):
        new = sender.get()
        if new == self.kind:
            return
        old = self.kind
        self.whoTexts[old] = self.fontTab.who.get()
        # The designer and license URLs follow the kind of font, unless they were written by hand
        for name, field in (("designerURL", self.fontTab.designerURL), ("licenseURL", self.fontTab.licenseURL)):
            if self.fields()[name] in ("", self.rememberedFor(old, name)):
                field.set(self.rememberedFor(new, name))
        self.kind = new
        self.fontTab.who.set(self.whoTexts[new])
        self.showKind()
        self.updatePreview(None)

    def fields(self):
        def optional(field):
            # "(none)" written by hand is the same as leaving the field as it comes
            text = field.get().strip()
            return "" if text.lower() == NONE else text

        return {
            "family": self.fontTab.family.get().strip(),
            "year": self.fontTab.year.get().strip(),
            "version": self.fontTab.version.get().strip(),
            "who": self.fontTab.who.get().strip(),
            "designerURL": optional(self.fontTab.designerURL),
            "manufacturer": self.fontTab.manufacturer.get().strip(),
            "manufacturerURL": optional(self.fontTab.manufacturerURL),
            "vendorID": optional(self.fontTab.vendorID),
            "licenseURL": optional(self.fontTab.licenseURL),
        }

    def info(self, fields):
        """The (field, text) list of the chosen kind of font, with the window's texts in place."""
        replacements = {
            "(FAMILY NAME)": fields["family"],
            "(YEAR)": fields["year"],
            "(CLIENT)": fields["who"],
            "(DESIGNERS)": fields["who"],
            "(DESIGNER URL)": fields["designerURL"],
            "(MANUFACTURER)": fields["manufacturer"],
            "(MANUFACTURER URL)": fields["manufacturerURL"],
            "(VENDOR ID)": fields["vendorID"],
            "(LICENSE URL)": fields["licenseURL"],
        }
        # In the texts Glyphs fills in when it exports, the variable goes instead of the text.
        # Only for something the font has: a variable of a field that is not there breaks the
        # export in Glyphs 4, and Glyphs 3 writes a 0 in its place.
        variables = dict(replacements)
        variables.update((placeholder, variable) for placeholder, variable in VARIABLES.items() if replacements[placeholder])
        # One pass, so a "(YEAR)" typed in the window is not replaced again
        placeholders = re.compile("|".join(re.escape(placeholder) for placeholder in replacements))
        result = []
        for key, text in TEMPLATES[self.kind]["info"]:
            if text is not None:
                values = variables if key in VARIABLE_FIELDS else replacements
                text = placeholders.sub(lambda match: values[match.group(0)], text)
            result.append((key, text or None))  # a field left as (none) in the window is removed
        return result

    def parameters(self):
        """The custom parameters the font will get: (name, value, how the preview tells it).
        Only the ones that are checked in the window."""
        result = []

        setIndex = self.fontTab.glyphOrder.get() - 1  # the first item is "Leave as it is"
        if setIndex >= 0:
            extras = [bool(box.get()) for box in self.extraBoxes]
            names = glyphOrder(setIndex, extras)
            title = " + ".join([NESTED_SETS[setIndex][0]] + [name for (name, extraNames), chosen in zip(EXTRA_SETS, extras) if chosen])
            result.append(("glyphOrder", names, "%s (%d glyphs)" % (title, len(names))))

        embedding = TEMPLATES[self.kind]["embedding"]
        possible = {
            "fsType": (EMBEDDING[embedding], embedding),
            "EditView Line Height": (int(self.font.upm), str(int(self.font.upm))),
            "unicodeRanges": (self.unicodeRanges, ", ".join(str(bit) for bit in self.unicodeRanges)),
            "codePageRanges": (self.codePageRanges, ", ".join(self.codePageRanges)),
        }
        if self.zones:
            zones = ", ".join("%s (%s)" % (zone["pos"], zone["size"]) for zone in self.zones)
            possible["Family Alignment Zones"] = (self.zones, "%s, from %s" % (zones, self.zonesFrom))
        if self.blueScale is not None:
            possible["blueScale"] = (self.blueScale, "%s (the biggest alignment zone is %s)" % (self.blueScale, self.biggestZone))
        for name in SWITCHES:
            possible[name] = (True, "on")
        for name in CHOSEN_PARAMETERS:
            if name in possible and self.parameterBoxes[name].get():
                result.append((name,) + possible[name])
        return result

    def metrics(self):
        """The vertical metrics the font will get: (name, value). Nothing if the checkbox is off."""
        return self.verticalMetrics if self.fontTab.metrics.get() else []

    def masterBlocks(self):
        """What the masters will have, as the preview tells it: (name of the master, lines) for
        each master, each line as (label, the pieces of its text). Only what is checked."""
        on = dict((name, box.get()) for name, box in self.masterBoxes.items())
        blocks = []
        for item in self.mastersPlan:
            lines = []
            if on["stems"]:
                told = []
                for horizontal, measured, now in item["stems"]:
                    arrow = u"↕" if horizontal else u"↔"
                    if measured is None:
                        if now is None:
                            continue
                        pieces = ["%s %s %s" % (STROKE_GLYPH, arrow, now), note(" (kept: no %s to measure)" % STROKE_GLYPH)]
                    elif now is not None and now != measured:
                        pieces = ["%s %s %s" % (STROKE_GLYPH, arrow, measured), note(u" — the font has %s" % now)]
                    else:
                        pieces = ["%s %s %s" % (STROKE_GLYPH, arrow, measured)]
                    told += ([", "] if told else []) + pieces
                if told:
                    lines.append(("Stems", told))
            add, now = item["icon"]
            if on["icon"] and (add or now):
                lines.append(("Master Icon Glyph Name", [now or add]))
            locations, incomplete = item["location"]
            if on["location"] and locations:
                lines.append(("Axis Location", [", ".join("%s %s" % location for location in locations)]))
            if lines:
                blocks.append((item["name"], lines))
        return blocks

    def variableNames(self, fields):
        """The names of the variable font export for the family written in the window:
        (family name, file name, PostScript name prefix)."""
        family = (fields["family"] + " " + VARIABLE_SUFFIX).strip()
        return family, family, re.sub(r"[^A-Za-z0-9]", "", family)

    def exportBlocks(self, fields):
        """What the exports will have, as the preview tells it: (name of the export, lines) for
        each export, each line as (label, the pieces of its text). Only what is checked."""
        on = dict((name, box.get()) for name, box in self.exportBoxes.items())
        blocks = []
        for item in self.exportsPlan:
            lines = []
            if item["variable"]:
                family, fileName, prefix = self.variableNames(fields)
                if on["variable"]:
                    lines.append(("Family name", [item["family"] or family]))
                    lines.append(("Variable PostScript Name Prefix", [item["prefix"] or prefix]))
                if on["fileName"]:
                    lines.append(("fileName", [item["fileName"] or fileName]))
                if lines:
                    blocks.append(("%s (variable font)" % item["name"], lines))
                continue
            if on["fileName"]:
                lines.append(("fileName", [item["fileName"] or EXPORT_FILE_NAME]))
            switches = [title for name, title in (("features", "Update Features"), ("autohint", "Autohint")) if on[name]]
            if switches:
                lines.append((", ".join(switches), ["on"]))
            wanted, now = item["ttf"]
            if on["ttf"] and wanted:
                stem = re.search(r"--fallback-stem-width=(\S+)", wanted)
                told = ["the ones of the export" if now else "the standard ones"]
                if stem:
                    told[0] += ", fallback stem width %s" % stem.group(1)
                    before = re.search(r"--fallback-stem-width=(\S+)", now or "")
                    if before and before.group(1) != stem.group(1):
                        told.append(note(u" — the font has %s" % before.group(1)))
                lines.append(("TTFAutohint options", told))
            locations, incomplete = item["location"]
            if on["location"] and locations:
                lines.append(("Axis Location", [", ".join("%s %s" % location for location in locations)]))
            link, now = item["link"]
            if on["linking"] and link:
                tell = lambda bold, italic, style: " and ".join(word for word, yes in (("Bold", bold), ("Italic", italic)) if yes) + " of " + style
                if link == NO_LINK:
                    lines.append(("Style linking", ["none", note(u" — the font has %s, which is not right" % tell(*now))]))
                else:
                    lines.append(("Style linking", [tell(*link)]))
            if lines:
                blocks.append((item["name"], lines))
        return blocks

    def metricsInMasters(self):
        """The vertical metrics that some master has as a parameter of its own: those would
        count instead of the ones of the font."""
        names = [name for name, value in self.metrics()]
        return [name for name in names if any(master.customParameters[name] is not None for master in self.font.masters)]

    def missing(self, fields):
        """What still has to be written, or corrected, before the data can be applied."""
        missing = []
        if not fields["family"]:
            missing.append("the family name")
        if not fields["year"]:
            missing.append("the year")
        if not re.match(r"^\d+\.\d{3}$", fields["version"]):
            missing.append("the version as 1.000 (three digits after the point)")
        if not fields["who"]:
            missing.append("the " + TEMPLATES[self.kind]["who"].lower())
        if not fields["manufacturer"]:
            missing.append("the manufacturer")
        if self.needs("(LICENSE URL)") and not fields["licenseURL"]:
            missing.append("the license URL")
        vendorID = fields["vendorID"]
        if len(vendorID) > 4 or any(not 32 <= ord(character) < 127 for character in vendorID):
            missing.append("a Vendor ID of 4 characters at most, without accents")
        return missing

    def previewText(self, fields):
        """What Font Info will have, in the order of the tabs."""
        text = StyledText()
        text.section(TAB_TITLES[0].upper(), mark=0)
        text.line("Family Name", fields["family"] or u"—")
        text.line("Version", fields["version"] or u"—")
        for key, value in self.info(fields):
            if value is not None:  # what the font will not have is not listed
                text.line(LABELS[key], value)

        def off(name):
            return [note(u" — switched off in the font: it will be switched on")] if switchedOff(self.font, name) else []

        parameters = self.parameters()
        if parameters:
            text.section("CUSTOM PARAMETERS")
            for name, value, told in parameters:
                text.line(name, told, *off(name))
        metrics = self.metrics()
        if metrics:
            text.section("VERTICAL METRICS")
            for name, value in metrics:
                pieces = [str(value)]
                now = plain(self.font.customParameters[name])
                if now is not None and now != value:
                    pieces.append(note(u" — the font has %s" % now))
                text.line(name, *(pieces + off(name)))
            if self.metricsInMasters():
                text.sentence("The masters have vertical metrics of their own: they will be removed, so that the ones of the font count.", "note")
        for index, blocks in ((1, self.masterBlocks()), (2, self.exportBlocks(fields))):
            if blocks:
                text.section(TAB_TITLES[index].upper(), mark=index)
                for title, lines in blocks:
                    text.title(title)
                    for label, pieces in lines:
                        text.line(label, *pieces)
        return text

    def updatePreview(self, sender):
        fields = self.fields()
        styled, self.previewMarks = self.previewText(fields).styled()
        self.w.preview.getNSTextView().textStorage().setAttributedString_(styled)
        self.showSection(None)

        for box in self.extraBoxes:
            box.enable(self.fontTab.glyphOrder.get() > 0)

        missing = self.missing(fields)
        self.w.note.set("Missing: " + ", ".join(missing) + "." if missing else "")
        self.w.applyButton.enable(not missing)

    def showSection(self, sender):
        """The preview shows everything, and starts at what the open tab sets."""
        view = self.w.preview.getNSTextView()
        start = self.previewMarks.get(self.w.tabs.get(), 0)
        layout, container = view.layoutManager(), view.textContainer()
        layout.ensureLayoutForTextContainer_(container)
        top = 0
        if start:
            glyph = layout.glyphIndexForCharacterAtIndex_(start)
            top = layout.lineFragmentRectForGlyphAtIndex_effectiveRange_(glyph, None)[0].origin.y
        view.scrollPoint_((0, top))

    # ── Buttons ────────────────────────────────────────────────
    def close(self, sender):
        self.w.close()

    def fontIsOpen(self):
        if self.font in Glyphs.fonts:
            return True
        Message("The font this window was opened for is no longer open. Run the script again.", "Font Info not set")
        self.w.close()
        return False

    def reset(self, sender):
        """Leaves Font Info without anything this script sets and opens the window again,
        as for a font that never had it."""
        if not self.fontIsOpen() or not confirm("Reset Font Info?", RESET_QUESTION, "Reset"):
            return
        resetFontInfo(self.font)
        self.w.close()
        SetFontInfoWindow(kind=self.kind)

    def apply(self, sender):
        font = self.font
        if not self.fontIsOpen():
            return

        fields = self.fields()
        if self.missing(fields):
            return

        changed = []
        if font.familyName != fields["family"]:
            font.familyName = fields["family"]
            changed.append("Family Name")

        if versionText(font) != fields["version"]:
            major, minor = fields["version"].split(".")
            font.versionMajor = int(major)
            font.versionMinor = int(minor)
            changed.append("Version")

        for key, text in self.info(fields):
            if readInfo(font, key) != text:
                writeInfo(font, key, text)
                changed.append(LABELS[key] + (" (removed)" if text is None else ""))

        changedParameters = []
        for name, value, told in self.parameters():
            if setParameter(font, name, value):
                changedParameters.append(name)

        changedMetrics = []
        removedFromMasters = self.metricsInMasters()
        for name, value in self.metrics():
            if setParameter(font, name, value):
                changedMetrics.append(name)
            for master in font.masters:
                if master.customParameters[name] is not None:
                    del master.customParameters[name]

        # The masters
        stemsSet, iconsAdded, locationsAdded = [], [], []
        for item in self.mastersPlan:
            master = item["master"]
            if self.masterBoxes["stems"].get():
                for horizontal, measured, now in item["stems"]:
                    if measured is None or measured == now:
                        continue
                    stem = fontStem(font, horizontal)
                    if stem is None:
                        stem = GSMetric()
                        stem.name = STROKE_GLYPH
                        stem.horizontal = horizontal
                        font.addStem_(stem)
                        stem = fontStem(font, horizontal)
                    master.setStemValueValue_forId_(measured, stem.id)
                    if item["name"] not in stemsSet:
                        stemsSet.append(item["name"])
            add, now = item["icon"]
            if self.masterBoxes["icon"].get() and add:
                master.customParameters["Master Icon Glyph Name"] = add
                iconsAdded.append(item["name"])
            locations, incomplete = item["location"]
            if self.masterBoxes["location"].get() and locations and incomplete:
                setAxisLocation(font, master, locations)
                locationsAdded.append(item["name"])

        # The exports
        exportsChanged = {}  # what was done: the names of the exports it was done to

        def done(what, item):
            exportsChanged.setdefault(what, []).append(item["name"])

        on = dict((name, box.get()) for name, box in self.exportBoxes.items())
        for item in self.exportsPlan:
            instance = item["instance"]
            if item["variable"]:
                family, fileName, prefix = self.variableNames(fields)
                if on["variable"] and not item["family"]:
                    instance.setProperty_value_languageTag_("familyNames", family, None)
                    done("Family name added", item)
                if on["variable"] and not item["prefix"]:
                    instance.setProperty_value_languageTag_("variationsPostScriptNamePrefix", prefix, None)
                    done("Variable PostScript Name Prefix added", item)
                if on["fileName"] and item["fileName"] is None:
                    instance.customParameters["fileName"] = fileName
                    done("fileName added", item)
                continue
            if on["fileName"] and item["fileName"] is None:
                instance.customParameters["fileName"] = EXPORT_FILE_NAME
                done("fileName added", item)
            if on["features"] and not item["features"]:
                instance.customParameters["Update Features"] = True
                done("Update Features added", item)
            if on["autohint"] and not item["autohint"]:
                instance.customParameters["Autohint"] = True
                done("Autohint added", item)
            wanted, now = item["ttf"]
            if on["ttf"] and wanted and wanted != now:
                instance.customParameters["TTFAutohint options"] = wanted
                done("TTFAutohint options set", item)
            locations, incomplete = item["location"]
            if on["location"] and locations and incomplete:
                setAxisLocation(font, instance, locations)
                done("Axis Location added", item)
            link, now = item["link"]
            if on["linking"] and link and link != now:
                instance.isBold, instance.isItalic = link[0], link[1]
                instance.linkStyle = "" if link == NO_LINK else link[2]
                done("Style linking removed" if link == NO_LINK else "Style linking set", item)

        # The data of the foundry and the choices, for the next font
        remember("designerURL." + TEMPLATES[self.kind]["id"], fields["designerURL"])
        remember("licenseURL." + TEMPLATES[self.kind]["id"], fields["licenseURL"])
        remember("manufacturer", fields["manufacturer"])
        remember("manufacturerURL", fields["manufacturerURL"])
        remember("vendorID", fields["vendorID"])
        for name, box in self.parameterBoxes.items():
            remember("parameter." + name, "yes" if box.get() else "no")
        remember("verticalMetrics", "yes" if self.fontTab.metrics.get() else "no")
        for preference, boxes in (("master.", self.masterBoxes), ("export.", self.exportBoxes)):
            for name, box in boxes.items():
                remember(preference + name, "yes" if box.get() else "no")

        self.w.close()

        kind = TEMPLATES[self.kind]["name"].lower()
        report = StyledText()
        if changed or changedParameters or changedMetrics or removedFromMasters:
            report.section(TAB_TITLES[0].upper())
            if changed:
                report.sentence("Set as a %s." % kind)
                report.line("Changed", ", ".join(changed))
            if changedParameters:
                report.line("Custom parameters set", ", ".join(changedParameters))
            if changedMetrics:
                report.line("Vertical metrics set", ", ".join(changedMetrics))
            if removedFromMasters:
                report.line("Vertical metrics removed from the masters", ", ".join(removedFromMasters), note(u" — so that the ones of the font count"))
        if stemsSet or iconsAdded or locationsAdded:
            report.section(TAB_TITLES[1].upper())
            for what, names in (("Stems set", stemsSet), ("Master Icon Glyph Name added", iconsAdded), ("Axis Location added", locationsAdded)):
                if names:
                    report.line(what, ", ".join(names))
        if exportsChanged:
            report.section(TAB_TITLES[2].upper())
            for what in sorted(exportsChanged):
                names = exportsChanged[what]
                report.line(what, ", ".join(names) if len(names) <= 3 else "%d exports" % len(names))
        somethingChanged = bool(report.pieces)
        if not somethingChanged:
            report.sentence("The font already had all the data of a %s. Nothing was changed." % kind)
        if font.upm != UNITS_PER_EM:
            report.section("UNITS PER EM")
            report.sentence(
                "Units per Em is %s, not %s. It was left as it is: changing the number alone does not scale the glyphs. To change it, scale the font with the button next to Units per Em in Font Info > Font."
                % (font.upm, UNITS_PER_EM),
                "note",
            )
        showReport("Font Info set" if somethingChanged else "Font Info was already right", report)


SetFontInfoWindow()
