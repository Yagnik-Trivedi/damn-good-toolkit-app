import { PDFDocument } from 'pdf-lib'
import { encode } from '../../codecs'
import { rename } from '../../names'
import { loadPdf, savePdf } from '../../pdf'
import { blank, paste } from '../../raster'
import { drawPage, withPages } from '../../render'
import { type Tool, UserError } from '../../types'

type Box = [x: number, y: number, width: number, height: number]

/** "1: 10, 20, 30, 5; 1: 50, 50, 10, 10" -> boxes by page. Numbers are percentages from the top left. */
function parseAreas(text: string, count: number): Map<number, Box[]> {
  const areas = new Map<number, Box[]>()
  for (const part of text.split(';').filter((s) => s.trim())) {
    const n = part.split(/[:,]/).map((s) => (s.trim() ? Number(s) : NaN))
    if (n.length !== 5 || !n.every((v) => v >= 0) || !n[3] || !n[4]) throw new UserError(`"${part.trim()}" should be page: left, top, width, height`)
    if (!Number.isInteger(n[0]) || n[0] < 1 || n[0] > count) throw new UserError(`Page ${n[0]} does not exist. This file has ${count} pages.`)
    areas.set(n[0] - 1, [...(areas.get(n[0] - 1) ?? []), n.slice(1) as Box])
  }
  if (!areas.size) throw new UserError('Mark at least one area to black out.')
  return areas
}

export default {
  id: 'redact-pdf',
  name: 'Redact PDF',
  description: 'Black out private parts for good. Changed pages become pictures, so nothing hidden can be copied back out.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [{ key: 'areas', label: 'Areas (page: left, top, width, height in %)', type: 'text', default: '', placeholder: '1: 10, 20, 30, 5; 2: 0, 0, 50, 10', required: true }],
  async run([file], o, { progress }) {
    const source = await loadPdf(file)
    const areas = parseAreas(o.areas, source.getPageCount())
    // A new file, so old versions, details and attachments are not carried along.
    const out = await PDFDocument.create()
    await withPages(file, async (count, page) => {
      for (let i = 0; i < count; i++) {
        const boxes = areas.get(i)
        if (!boxes) {
          out.addPage((await out.copyPages(source, [i]))[0])
          continue
        }
        const view = (await page(i)).getViewport({ scale: 1 })
        const image = await drawPage(await page(i), 200)
        for (const [x, y, w, h] of boxes) {
          const [left, top] = [Math.floor((image.width * x) / 100), Math.floor((image.height * y) / 100)]
          const [right, bottom] = [Math.ceil((image.width * (x + w)) / 100), Math.ceil((image.height * (y + h)) / 100)]
          paste(image, blank(right - left, bottom - top, [0, 0, 0, 255]), left, top)
        }
        const picture = await out.embedJpg(await encode(image, 'jpg', 88))
        out.addPage([view.width, view.height]).drawImage(picture, { x: 0, y: 0, width: view.width, height: view.height })
        progress((i + 1) / count)
      }
    })
    return [{ name: rename(file.name, 'pdf', '-redacted'), bytes: await savePdf(out) }]
  },
} satisfies Tool
