import { PDFDict, PDFDocument, PDFName, PDFNumber, PDFRef, PDFWriter } from 'pdf-lib'
import { rename } from '../../names'
import { savePdf } from '../../pdf'
import { qpdf } from '../../qpdf'
import { type Bytes, type Tool, UserError } from '../../types'

/** Collects the pages that are still in the file when the list of pages itself is gone. */
async function salvage(bytes: Bytes): Promise<PDFDocument | null> {
  // A half object at the end stops the reader, so leave it out.
  const end = new TextDecoder('latin1').decode(bytes).lastIndexOf('endobj') + 6
  const doc = await PDFDocument.load(bytes.subarray(0, end), { throwOnInvalidObject: false })
  const { context } = doc
  const name = PDFName.of
  const pages = context.enumerateIndirectObjects().filter((x): x is [PDFRef, PDFDict] => x[1] instanceof PDFDict && x[1].get(name('Type')) === name('Page'))
  if (!pages.length) return null
  const tree = context.obj({ Type: 'Pages', Kids: pages.map(([ref]) => ref), Count: pages.length })
  const parent = context.register(tree)
  for (const [, page] of pages) {
    // Size and fonts can be set once for a whole group of pages, so copy them down before leaving the group.
    for (const key of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) {
      let up = context.lookup(page.get(name('Parent')))
      for (let depth = 0; !page.has(name(key)) && up instanceof PDFDict && depth < 20; depth++) {
        const value = up.get(name(key))
        if (value) page.set(name(key), value)
        up = context.lookup(up.get(name('Parent')))
      }
    }
    if (!page.has(name('MediaBox'))) page.set(name('MediaBox'), context.obj([0, 0, 612, 792].map((n) => PDFNumber.of(n))))
    page.set(name('Parent'), parent)
  }
  context.trailerInfo.Root = context.register(context.obj({ Type: 'Catalog', Pages: parent }))
  return PDFDocument.load(await PDFWriter.forContext(context, 50).serializeToBuffer(), { throwOnInvalidObject: false })
}

export default {
  id: 'repair-pdf',
  name: 'Repair PDF',
  description: 'Rebuild a PDF that will not open properly.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [],
  async run([file]) {
    let bytes: Bytes
    try {
      bytes = await qpdf(file, ['--object-streams=generate'])
    } catch (e) {
      if (e instanceof UserError && /password/i.test(e.message)) throw e
      // qpdf needs the summary at the end of the file. pdf-lib can rebuild it by scanning for pages.
      let doc = await PDFDocument.load(file.bytes, { throwOnInvalidObject: false }).catch(() => null)
      const count = () => { try { return doc?.getPageCount() } catch { return 0 } }
      if (!count()) doc = await salvage(file.bytes).catch(() => null)
      if (!doc || !count()) throw new UserError(`${file.name} is too damaged to repair.`, { cause: e })
      bytes = await savePdf(doc)
    }
    return [{ name: rename(file.name, 'pdf', '-repaired'), bytes }]
  },
} satisfies Tool
