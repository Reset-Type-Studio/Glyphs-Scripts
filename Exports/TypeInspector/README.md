# Reset Type Inspector (RTI)

Font quality control in the browser: the **FontSpector** engine, the **Type Network** profile and, for every
problem, a guide on how to fix it in **Glyphs 3** and **Glyphs 4**.

This folder is the tool that the Glyphs script **🔎 RST TypeInspector** (the file next to this folder) runs.
Keep the two together.

## Use

- **From Glyphs:** run *Script → Exports → RST TypeInspector*. It exports the open font, starts the
  Inspector and opens the browser with the results. Nothing else to do.
- **On its own:** double-click **`Abrir Inspector.command`** and drag the `.otf` / `.ttf` files of a
  family (or a folder, or a `.zip`) onto the page. They are checked as soon as you drop them.

Open any check to read its messages and **How to fix it**; choose Glyphs 3 or Glyphs 4 at the top.
**Download report .md** saves the problems together with the instructions.

## Language

The page opens in **English**. The **EN | ES** switch at the top right changes it to Spanish and back
without reloading; the choice is remembered. When the page is opened from Glyphs it uses the language
chosen in the script window.

In Spanish, hovering over an engine message (they are written in English) shows it translated.

## What you need

- Python 3 (the one that comes with macOS's developer tools is enough).
- An internet connection the first time: the FontSpector engine (about 14 MB) is not in this folder,
  it is downloaded into `motor/` on the first start and updated by itself afterwards.

Everything runs on your Mac. No font is uploaded anywhere.

## Files that stay on your Mac

- `motor/`: the engine downloaded from FontSpector.
- `aceptados.json`: the problems you marked as accepted, per family.

## Credits and licenses

- The engine is [FontSpector](https://github.com/fonttools/fontspector) (Apache 2.0).
- The `typenetwork/*` and `fontwerk/style_linking` checks are ported from
  [FontBakery](https://github.com/fonttools/fontbakery) 1.0.1 (Apache 2.0), because FontSpector does not
  implement them. See `LICENSE-Apache-2.0.txt`.
- The glyph drawings use [harfbuzzjs](https://github.com/harfbuzz/harfbuzzjs) (MIT).

The full documentation, in Spanish, is in [LEEME.md](LEEME.md).
