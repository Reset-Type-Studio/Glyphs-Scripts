# MenuTitle: 🪪 Set Font Info (Custom or Retail)
# -*- coding: utf-8 -*-
# Version: 1.0
# Description: Fills Font Info with the standard data, custom parameters, vertical metrics, master data and export settings (autohinting included) of your foundry for a custom font or a retail font
# Author: Fernando Díaz (Reset Type Studio) with help from AI.
# Copyright © 2025–2026 Fernando Díaz & Reset Type Studio. All rights reserved.
# Free to use. Not to be modified or sold. See LICENSE.txt.

import math
import re
from datetime import date

from GlyphsApp import Glyphs, GSMetric, Message
from vanilla import Window, TextBox, EditText, RadioGroup, TextEditor, Button, HorizontalLine, CheckBox, PopUpButton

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
# The window
# ────────────────────────────────────────────────────────────────
class SetFontInfoWindow:
    def __init__(self):
        self.font = Glyphs.font
        if not self.font:
            Message("Please open a font first.", "No font open")
            return
        font = self.font

        self.kind = guessTemplate(font)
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

        left, labelWidth, fieldLeft, right = 15, 125, 145, 500  # the fields end at `right`; the preview is beyond
        self.w = Window((1010, 790), "Set Font Info", minSize=(860, 790))

        y = 16
        self.w.kindLabel = TextBox((left, y + 1, labelWidth, 20), "Font:")
        self.w.kind = RadioGroup((fieldLeft, y, 260, 22), [template["name"] for template in TEMPLATES], isVertical=False, callback=self.kindChanged)
        self.w.kind.set(self.kind)
        y += 36

        fieldWidth = right - fieldLeft
        self.w.familyLabel = TextBox((left, y + 2, labelWidth, 20), "Family name:")
        self.w.family = EditText((fieldLeft, y, fieldWidth, 22), font.familyName or "", callback=self.updatePreview)
        y += 30

        self.w.yearLabel = TextBox((left, y + 2, labelWidth, 20), "Year:")
        self.w.year = EditText((fieldLeft, y, 80, 22), year, callback=self.updatePreview)
        self.w.versionLabel = TextBox((fieldLeft + 110, y + 2, 60, 20), "Version:")
        self.w.version = EditText((fieldLeft + 170, y, 80, 22), versionText(font), callback=self.updatePreview)
        y += 30

        self.w.whoLabel = TextBox((left, y + 2, labelWidth, 20), "")
        self.w.who = EditText((fieldLeft, y, fieldWidth, 22), self.whoTexts[self.kind], callback=self.updatePreview)
        y += 38

        # The data of the foundry: what the font has or, in a font without it, what was used last time
        self.w.foundryLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        self.w.foundryLabel = TextBox((left, y, right - left, 16), "Your foundry. Remembered for the next fonts. (none) is not added to the font.", sizeStyle="small")
        y += 24

        self.w.designerURLLabel = TextBox((left, y + 2, labelWidth, 20), "Designer URL:")
        self.w.designerURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "designerURL") or self.rememberedFor(self.kind, "designerURL"), callback=self.updatePreview)
        y += 30

        self.w.manufacturerLabel = TextBox((left, y + 2, labelWidth, 20), "Manufacturer:")
        self.w.manufacturer = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "manufacturers") or remembered("manufacturer"), callback=self.updatePreview)
        y += 30

        self.w.manufacturerURLLabel = TextBox((left, y + 2, labelWidth, 20), "Manufacturer URL:")
        self.w.manufacturerURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "manufacturerURL") or remembered("manufacturerURL"), callback=self.updatePreview)
        y += 30

        self.w.vendorIDLabel = TextBox((left, y + 2, labelWidth, 20), "Vendor ID:")
        self.w.vendorID = EditText((fieldLeft, y, 80, 22), readText(font, "vendorID") or remembered("vendorID"), callback=self.updatePreview)
        self.w.vendorIDNote = TextBox((fieldLeft + 92, y + 4, fieldWidth - 92, 16), "4 characters, registered with Microsoft.", sizeStyle="small")
        y += 30

        self.w.licenseURLLabel = TextBox((left, y + 2, labelWidth, 20), "License URL:")
        self.w.licenseURL = EditText((fieldLeft, y, fieldWidth, 22), readText(font, "licenseURL") or self.rememberedFor(self.kind, "licenseURL"), callback=self.updatePreview)
        y += 38

        # The custom parameters: each one is set only if it is checked
        self.w.parametersLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        self.w.glyphOrderLabel = TextBox((left, y + 2, labelWidth, 20), "Glyph order:")
        self.w.glyphOrder = PopUpButton((fieldLeft, y, 130, 22), [LEAVE] + [name for name, names in NESTED_SETS], callback=self.updatePreview)
        self.w.glyphOrder.set(0 if setIndex is None else setIndex + 1)
        self.extraBoxes = []
        x = fieldLeft + 142
        for index, (name, names) in enumerate(EXTRA_SETS):
            box = CheckBox((x, y + 1, 105, 20), name, value=extras[index], callback=self.updatePreview)
            setattr(self.w, "extraSet%d" % index, box)
            self.extraBoxes.append(box)
            x += 108
        y += 32

        self.parameterBoxes = {}
        rows = (len(CHOSEN_PARAMETERS) + 1) // 2  # two columns
        for index, name in enumerate(CHOSEN_PARAMETERS):
            column, row = divmod(index, rows)
            box = CheckBox((left + column * 245, y + row * 22, 240, 20), name, value=remembered("parameter." + name) != "no", callback=self.updatePreview)
            setattr(self.w, "parameter%d" % index, box)
            self.parameterBoxes[name] = box
        if not self.zones:
            self.parameterBoxes["Family Alignment Zones"].enable(False)
        if self.blueScale is None:  # the zones are small enough: nothing to set
            self.parameterBoxes["blueScale"].enable(False)
        y += rows * 22 + 10

        # The vertical metrics, and what was measured in the font to get them
        self.w.metricsLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        self.w.metrics = CheckBox((left, y, right - left, 20), "Set the vertical metrics", value=remembered("verticalMetrics") != "no", callback=self.updatePreview)
        if not self.verticalMetrics:
            self.w.metrics.enable(False)
        y += 26
        self.w.metricsReport = TextBox((left, y, right - left, 90), "\n".join(metricsReport), sizeStyle="small")
        y += 94

        # What every master gets
        self.w.mastersLine = HorizontalLine((left, y, right - left, 1))
        y += 10
        boxes = left + 75
        self.w.mastersLabel = TextBox((left, y + 1, 70, 20), "Masters:")
        self.w.masterStems = CheckBox((boxes, y, 70, 20), "Stems", value=remembered("master.stems") != "no", callback=self.updatePreview)
        self.w.masterIcon = CheckBox((boxes + 75, y, 190, 20), "Master Icon Glyph Name", value=remembered("master.icon") != "no", callback=self.updatePreview)
        self.w.masterLocation = CheckBox((boxes + 270, y, 125, 20), "Axis Location", value=remembered("master.location") != "no", callback=self.updatePreview)
        y += 24

        # What every export gets
        self.w.exportsLabel = TextBox((left, y + 1, 70, 20), "Exports:")
        self.exportBoxes = {}
        for name, title, x, row, width in (
            ("fileName", "fileName", 0, 0, 90),
            ("features", "Update Features", 92, 0, 130),
            ("linking", "Style linking", 224, 0, 110),
            ("autohint", "Autohint", 336, 0, 85),
            ("ttf", "TTFAutohint options", 0, 1, 150),
            ("location", "Axis Location", 152, 1, 105),
            ("variable", "Variable font names", 259, 1, 150),
        ):
            box = CheckBox((boxes + x, y + row * 22, width, 20), title, value=remembered("export." + name) != "no", callback=self.updatePreview)
            setattr(self.w, "export_" + name, box)
            self.exportBoxes[name] = box

        self.w.previewLabel = TextBox((right + 25, 16, -15, 20), "This is what Font Info will have:")
        self.w.preview = TextEditor((right + 25, 40, -15, -55), "", readOnly=True)

        self.w.note = TextBox((left, -42, -290, 30), "", sizeStyle="small")
        self.w.cancelButton = Button((-275, -38, 110, 22), "Cancel", callback=self.close)
        self.w.applyButton = Button((-145, -38, 130, 22), "Set Font Info", callback=self.apply)
        self.w.setDefaultButton(self.w.applyButton)

        # The fields that may stay without a value say so, in gray, until something is written
        for field in (self.w.designerURL, self.w.manufacturerURL, self.w.vendorID):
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
        self.w.whoLabel.set(TEMPLATES[self.kind]["who"] + ":")
        self.w.licenseURL.getNSTextField().setPlaceholderString_("" if self.needs("(LICENSE URL)") else NONE)

    def kindChanged(self, sender):
        new = sender.get()
        if new == self.kind:
            return
        old = self.kind
        self.whoTexts[old] = self.w.who.get()
        # The designer and license URLs follow the kind of font, unless they were written by hand
        for name, field in (("designerURL", self.w.designerURL), ("licenseURL", self.w.licenseURL)):
            if self.fields()[name] in ("", self.rememberedFor(old, name)):
                field.set(self.rememberedFor(new, name))
        self.kind = new
        self.w.who.set(self.whoTexts[new])
        self.showKind()
        self.updatePreview(None)

    def fields(self):
        def optional(field):
            # "(none)" written by hand is the same as leaving the field as it comes
            text = field.get().strip()
            return "" if text.lower() == NONE else text

        return {
            "family": self.w.family.get().strip(),
            "year": self.w.year.get().strip(),
            "version": self.w.version.get().strip(),
            "who": self.w.who.get().strip(),
            "designerURL": optional(self.w.designerURL),
            "manufacturer": self.w.manufacturer.get().strip(),
            "manufacturerURL": optional(self.w.manufacturerURL),
            "vendorID": optional(self.w.vendorID),
            "licenseURL": optional(self.w.licenseURL),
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

        setIndex = self.w.glyphOrder.get() - 1  # the first item is "Leave as it is"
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
        return self.verticalMetrics if self.w.metrics.get() else []

    def masterLines(self):
        """What the masters will have, as the preview tells it: a block of text for each master.
        Only what is checked in the window."""
        stemsOn, iconOn, locationOn = self.w.masterStems.get(), self.w.masterIcon.get(), self.w.masterLocation.get()
        blocks = []
        for item in self.mastersPlan:
            lines = []
            if stemsOn:
                told = []
                for horizontal, measured, now in item["stems"]:
                    arrow = u"↕" if horizontal else u"↔"
                    if measured is None:
                        if now is not None:
                            told.append("%s %s %s (kept: no %s to measure)" % (STROKE_GLYPH, arrow, now, STROKE_GLYPH))
                    elif now is not None and now != measured:
                        told.append("%s %s %s — the font has %s" % (STROKE_GLYPH, arrow, measured, now))
                    else:
                        told.append("%s %s %s" % (STROKE_GLYPH, arrow, measured))
                if told:
                    lines.append("Stems: " + ", ".join(told))
            add, now = item["icon"]
            if iconOn and (add or now):
                lines.append("Master Icon Glyph Name: %s" % (now or add))
            locations, incomplete = item["location"]
            if locationOn and locations:
                lines.append("Axis Location: " + ", ".join("%s %s" % location for location in locations))
            if lines:
                blocks.append("\n".join([item["name"]] + lines))
        return blocks

    def variableNames(self, fields):
        """The names of the variable font export for the family written in the window:
        (family name, file name, PostScript name prefix)."""
        family = (fields["family"] + " " + VARIABLE_SUFFIX).strip()
        return family, family, re.sub(r"[^A-Za-z0-9]", "", family)

    def exportLines(self, fields):
        """What the exports will have, as the preview tells it: a block of text for each export.
        Only what is checked in the window."""
        on = dict((name, box.get()) for name, box in self.exportBoxes.items())
        blocks = []
        for item in self.exportsPlan:
            lines = []
            if item["variable"]:
                family, fileName, prefix = self.variableNames(fields)
                if on["variable"]:
                    lines.append("Family name: %s" % (item["family"] or family))
                    lines.append("Variable PostScript Name Prefix: %s" % (item["prefix"] or prefix))
                if on["fileName"]:
                    lines.append("fileName: %s" % (item["fileName"] or fileName))
                if lines:
                    blocks.append("\n".join(["%s (variable font)" % item["name"]] + lines))
                continue
            if on["fileName"]:
                lines.append("fileName: %s" % (item["fileName"] or EXPORT_FILE_NAME))
            switches = [title for name, title in (("features", "Update Features"), ("autohint", "Autohint")) if on[name]]
            if switches:
                lines.append(", ".join(switches) + ": on")
            wanted, now = item["ttf"]
            if on["ttf"] and wanted:
                stem = re.search(r"--fallback-stem-width=(\S+)", wanted)
                told = "the ones of the export" if now else "the standard ones"
                if stem:
                    told += ", fallback stem width %s" % stem.group(1)
                    before = re.search(r"--fallback-stem-width=(\S+)", now or "")
                    if before and before.group(1) != stem.group(1):
                        told += " — the font has %s" % before.group(1)
                lines.append("TTFAutohint options: " + told)
            locations, incomplete = item["location"]
            if on["location"] and locations:
                lines.append("Axis Location: " + ", ".join("%s %s" % location for location in locations))
            link, now = item["link"]
            if on["linking"] and link:
                tell = lambda bold, italic, style: " and ".join(word for word, yes in (("Bold", bold), ("Italic", italic)) if yes) + " of " + style
                if link == NO_LINK:
                    lines.append("Style linking: none — the font has %s, which is not right" % tell(*now))
                else:
                    lines.append("Style linking: " + tell(*link))
            if lines:
                blocks.append("\n".join([item["name"]] + lines))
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

    def updatePreview(self, sender):
        fields = self.fields()
        lines = [
            "Family Name: " + (fields["family"] or "—"),
            "Version: " + (fields["version"] or "—"),
        ]
        for key, text in self.info(fields):
            if text is not None:  # what the font will not have is not listed
                lines.append("%s: %s" % (LABELS[key], text))

        def off(name):
            return " — switched off in the font: it will be switched on" if switchedOff(self.font, name) else ""

        parameters = self.parameters()
        if parameters:
            lines.append("CUSTOM PARAMETERS")
            lines += ["%s: %s%s" % (name, told, off(name)) for name, value, told in parameters]
        metrics = self.metrics()
        if metrics:
            lines.append("VERTICAL METRICS")
            for name, value in metrics:
                line = "%s: %s" % (name, value)
                now = plain(self.font.customParameters[name])
                if now is not None and now != value:
                    line += " — the font has %s" % now
                lines.append(line + off(name))
            if self.metricsInMasters():
                lines.append("The masters have vertical metrics of their own: they will be removed, so that the ones of the font count.")
        masters = self.masterLines()
        if masters:
            lines.append("MASTERS")
            lines += masters
        exports = self.exportLines(fields)
        if exports:
            lines.append("EXPORTS")
            lines += exports
        self.w.preview.set("\n\n".join(lines))

        for box in self.extraBoxes:
            box.enable(self.w.glyphOrder.get() > 0)

        missing = self.missing(fields)
        self.w.note.set("Missing: " + ", ".join(missing) + "." if missing else "")
        self.w.applyButton.enable(not missing)

    # ── Buttons ────────────────────────────────────────────────
    def close(self, sender):
        self.w.close()

    def apply(self, sender):
        font = self.font
        if font not in Glyphs.fonts:
            Message("The font this window was opened for is no longer open. Run the script again.", "Font Info not set")
            self.w.close()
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
            if self.w.masterStems.get():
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
            if self.w.masterIcon.get() and add:
                master.customParameters["Master Icon Glyph Name"] = add
                iconsAdded.append(item["name"])
            locations, incomplete = item["location"]
            if self.w.masterLocation.get() and locations and incomplete:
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
        remember("verticalMetrics", "yes" if self.w.metrics.get() else "no")
        remember("master.stems", "yes" if self.w.masterStems.get() else "no")
        remember("master.icon", "yes" if self.w.masterIcon.get() else "no")
        remember("master.location", "yes" if self.w.masterLocation.get() else "no")
        for name, box in self.exportBoxes.items():
            remember("export." + name, "yes" if box.get() else "no")

        self.w.close()

        kind = TEMPLATES[self.kind]["name"].lower()
        report = []
        if changed:
            report.append("Set as a %s. Changed: %s." % (kind, ", ".join(changed)))
        if changedParameters:
            report.append("Custom parameters set: %s." % ", ".join(changedParameters))
        if changedMetrics:
            report.append("Vertical metrics set: %s." % ", ".join(changedMetrics))
        if removedFromMasters:
            report.append("Vertical metrics removed from the masters, so that the ones of the font count: %s." % ", ".join(removedFromMasters))
        if stemsSet:
            report.append("Stems set in the masters: %s." % ", ".join(stemsSet))
        if iconsAdded:
            report.append("Master Icon Glyph Name added to: %s." % ", ".join(iconsAdded))
        if locationsAdded:
            report.append("Axis Location added to: %s." % ", ".join(locationsAdded))
        if exportsChanged:
            told = []
            for what in sorted(exportsChanged):
                names = exportsChanged[what]
                told.append("%s: %s" % (what, ", ".join(names) if len(names) <= 3 else "%d exports" % len(names)))
            report.append("In the exports. " + ". ".join(told) + ".")
        if not report:
            report.append("The font already had all the data of a %s. Nothing was changed." % kind)
        if font.upm != UNITS_PER_EM:
            report.append(
                "Units per Em is %s, not %s. It was left as it is: changing the number alone does not scale the glyphs. To change it, scale the font with the button next to Units per Em in Font Info > Font."
                % (font.upm, UNITS_PER_EM)
            )
        Message("\n\n".join(report), "Font Info set" if changed or changedParameters or changedMetrics or removedFromMasters or stemsSet or iconsAdded or locationsAdded or exportsChanged else "Font Info was already right")


SetFontInfoWindow()
