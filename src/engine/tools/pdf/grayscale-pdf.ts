import { PDFDocument } from 'pdf-lib'
import { encode } from '../../codecs'
import { rename } from '../../names'
import { savePdf } from '../../pdf'
import { luma, mapColors } from '../../raster'
import { drawPage, withPages } from '../../render'
import type { Tool } from '../../types'

export default {
  id: 'grayscale-pdf',
  name: 'Black and white PDF',
  description: 'Remove all colour to save ink. Pages become pictures, so their text can no longer be selected.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'dpi', label: 'Sharpness', type: 'select', default: '200', choices: [{ value: '120', label: 'Small file' }, { value: '200', label: 'Good' }, { value: '300', label: 'Print' }] },
  ],
  async run([file], o, { progress }) {
    const out = await PDFDocument.create()
    await withPages(file, async (count, page) => {
      for (let i = 0; i < count; i++) {
        const source = await page(i)
        const { width, height } = source.getViewport({ scale: 1 })
        const grey = mapColors(await drawPage(source, Number(o.dpi)), (r, g, b) => {
          const v = luma(r, g, b)
          return [v, v, v]
        })
        out.addPage([width, height]).drawImage(await out.embedJpg(await encode(grey, 'jpg', 80)), { x: 0, y: 0, width, height })
        progress((i + 1) / count)
      }
    })
    return [{ name: rename(file.name, 'pdf', '-grey'), bytes: await savePdf(out) }]
  },
} satisfies Tool
