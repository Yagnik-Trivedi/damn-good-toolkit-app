import { beginText, endText, type PDFDocument, PDFHexString, PDFName, type PDFPage, type PDFRef, popGraphicsState, pushGraphicsState, setCharacterSqueeze, setFontAndSize, setTextMatrix, setTextRenderingMode, showText, TextRenderingMode } from 'pdf-lib'

// A font with one empty letter, from Tesseract (Apache-2.0). Readers insist that text has a font.
const FONT = 'AAEAAAAKAIAAAwAgT1MvMlbeyJQAAAEoAAAAYGNtYXAACgA0AAABkAAAAB5nbHlmFSJBJAAAAbgAAAAYaGVhZAt48WUAAACsAAAANmhoZWEMAgQCAAAA5AAAACRobXR4BAAAAAAAAYgAAAAIbG9jYQAMAAAAAAGwAAAABm1heHAABAAFAAABCAAAACBuYW1l8usW2gAAAdAAAABLcG9zdAABAAEAAAIcAAAAIAABAAAAAQAAsJRxEF8PPPUEBwgAAAAAAM+a/G4AAAAA1MOn8gAAAAAEAAgAAAAAEAACAAAAAAAAAAEAAAgA//8AAAQAAAAAAAQAAAEAAAAAAAAAAAAAAAAAAAACAAEAAAACAAQAAQAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAwAAAZAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAQABAAAAAAAAAAAAAAAAAAAAAAAAAAAAR09PRwBAAAAAAAAB//8AAAABAAGAAAAAAAAAAAAAAAAAAAABAAAAAAAABAAAAAAAAAIAAQAAAAAAFAADAAAAAAAUAAYACgAAAAAAAAAAAAAAAAAMAAAAAQAAAAAEAAgAAAMAADEhESEEAPwACAAAAAADACoAAAADAAAABQAWAAAAAQAAAAAABQALABYAAwABBAkABQAWAAAAVgBlAHIAcwBpAG8AbgAgADEALgAwVmVyc2lvbiAxLjAAAAEAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAA='

const fonts = new WeakMap<PDFDocument, PDFRef>()

/** Every character uses the same empty shape, but keeps its real identity for searching and copying. */
function addFont(doc: PDFDocument): PDFRef {
  const { context } = doc
  const file = context.register(context.flateStream(Uint8Array.from(atob(FONT), (c) => c.charCodeAt(0))))
  const shapes = new Uint8Array(65536 * 2).map((_, i) => i % 2) // everything points to shape 1
  const unicode = `/CIDInit /ProcSet findresource begin 12 dict begin begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def
1 begincodespacerange <0000> <FFFF> endcodespacerange
1 beginbfrange <0000> <FFFF> <0000> endbfrange
endcmap CMapName currentdict /CMap defineresource pop end end`
  const descriptor = context.obj({ Type: 'FontDescriptor', FontName: 'GlyphLessFont', Flags: 5, FontBBox: [0, 0, 500, 1000], ItalicAngle: 0, Ascent: 1000, Descent: -1, CapHeight: 1000, StemV: 80, FontFile2: file })
  const letters = context.obj({
    Type: 'Font', Subtype: 'CIDFontType2', BaseFont: 'GlyphLessFont', DW: 500, FontDescriptor: context.register(descriptor), CIDToGIDMap: context.register(context.flateStream(shapes)),
    CIDSystemInfo: { Registry: PDFHexString.of('41646F6265'), Ordering: PDFHexString.of('4964656E74697479'), Supplement: 0 },
  })
  return context.register(context.obj({
    Type: 'Font', Subtype: 'Type0', BaseFont: 'GlyphLessFont', Encoding: 'Identity-H', DescendantFonts: [context.register(letters)], ToUnicode: context.register(context.flateStream(unicode)),
  }))
}

/** Lays searchable, copyable text over a picture of the same words. x, y and angle are in the page's own directions. */
export function drawInvisible(page: PDFPage, text: string, x: number, y: number, size: number, width: number, angle: number): void {
  const { doc } = page
  if (!fonts.has(doc)) fonts.set(doc, addFont(doc))
  const key: PDFName = page.node.newFontDictionary('Hidden', fonts.get(doc)!)
  const codes = Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).padStart(4, '0')).join('')
  const a = (angle * Math.PI) / 180
  page.pushOperators(
    pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible), setFontAndSize(key, size),
    setCharacterSqueeze((100 * width) / (text.length * size * 0.5)),
    setTextMatrix(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y),
    showText(PDFHexString.of(codes)), endText(), popGraphicsState(),
  )
}
