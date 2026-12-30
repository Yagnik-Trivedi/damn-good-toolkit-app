import { encode } from '../../codecs'
import { rename } from '../../names'
import { choices } from '../../options'
import { pagesOption } from '../../pdf'
import { parsePages } from '../../ranges'
import { drawPage, withPages } from '../../render'
import type { FileData, Tool } from '../../types'

export default {
  id: 'pdf-to-images',
  name: 'PDF to images',
  description: 'Save each page as a JPG, PNG or WebP picture.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'format', label: 'Save as', type: 'select', default: 'jpg', choices: choices('jpg', 'png', 'webp') },
    { key: 'dpi', label: 'Sharpness', type: 'select', default: '150', choices: [{ value: '96', label: 'Screen (96 dpi)' }, { value: '150', label: 'Good (150 dpi)' }, { value: '300', label: 'Print (300 dpi)' }] },
    pagesOption(),
  ],
  run: ([file], o, { progress }) =>
    withPages(file, async (count, page) => {
      const pages = parsePages(o.pages, count)
      const digits = String(count).length
      const out: FileData[] = []
      for (const i of pages) {
        const image = await drawPage(await page(i), Number(o.dpi))
        out.push({ name: rename(file.name, o.format, `-${String(i + 1).padStart(digits, '0')}`), bytes: await encode(image, o.format, 88) })
        progress(out.length / pages.length)
      }
      return out
    }),
} satisfies Tool
