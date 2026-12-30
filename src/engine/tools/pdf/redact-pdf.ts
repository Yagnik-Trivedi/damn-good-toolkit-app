import { PDFDocument } from 'pdf-lib'
import { encode } from '../../codecs'
import { rename } from '../../names'
import { loadPdf, savePdf } from '../../pdf'
import { blank, paste } from '../../raster'
import { parseAreas } from '../../ranges'
import { drawPage, withPages } from '../../render'
import type { Tool } from '../../types'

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
