import { degrees } from 'pdf-lib'
import { rename } from '../../names'
import { languageOption, withReader } from '../../ocr'
import { loadPdf, savePdf, view } from '../../pdf'
import { drawPage, withPages } from '../../render'
import type { Tool } from '../../types'

const DPI = 200

export default {
  id: 'searchable-pdf',
  name: 'Make scan searchable',
  description: 'Add hidden text to a scanned PDF, so you can search and copy it. The pages look the same.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    languageOption,
  ],
  async run([file], o, { progress }) {
    const doc = await loadPdf(file)
    await withPages(file, (count, page) => {
      let done = 0
      return withReader(o.language, (p) => progress((done + p) / count), async (read) => {
        for (; done < count; done++) {
          const source = await page(done)
          // Pages that already have text would end up with everything twice.
          if ((await source.getTextContent()).items.some((t) => 'str' in t && t.str.trim())) continue
          const { text, layer } = await read(await drawPage(source, DPI), DPI)
          if (!text) continue
          const target = doc.getPage(done)
          const { width, height, turn, place } = view(target)
          const [words] = await doc.embedPdf(layer)
          target.drawPage(words, { ...place(0, 0), xScale: width / words.width, yScale: height / words.height, rotate: degrees(turn) })
        }
      })
    })
    return [{ name: rename(file.name, 'pdf', '-searchable'), bytes: await savePdf(doc) }]
  },
} satisfies Tool
