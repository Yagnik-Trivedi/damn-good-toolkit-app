import { PDFDocument } from 'pdf-lib'
import { encode } from '../../codecs'
import { savePdf } from '../../pdf'
import { blank, luma, paste } from '../../raster'
import { drawPage, withPages } from '../../render'
import { toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

const DPI = 110

export default {
  id: 'compare-pdf',
  name: 'Compare two PDFs',
  description: 'See exactly what changed. Removed parts turn red and new parts turn green.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'all',
  options: [],
  async run(files, _o, { progress }) {
    if (files.length !== 2) throw new UserError('Choose exactly two PDFs: the old one first, then the new one.')
    const out = await PDFDocument.create()
    const lines: string[] = []
    await withPages(files[0], (oldCount, oldPage) =>
      withPages(files[1], async (newCount, newPage) => {
        const total = Math.max(oldCount, newCount)
        for (let i = 0; i < total; i++) {
          const before = i < oldCount ? await drawPage(await oldPage(i), DPI) : null
          const after = i < newCount ? await drawPage(await newPage(i), DPI) : null
          const width = Math.max(before?.width ?? 0, after?.width ?? 0)
          const height = Math.max(before?.height ?? 0, after?.height ?? 0)
          const [a, b] = [before, after].map((r) => (r ? paste(blank(width, height, [255, 255, 255, 255]), r, 0, 0) : blank(width, height, [255, 255, 255, 255])))
          let changed = 0
          for (let p = 0; p < a.data.length; p += 4) {
            const [x, y] = [luma(a.data[p], a.data[p + 1], a.data[p + 2]), luma(b.data[p], b.data[p + 1], b.data[p + 2])]
            const differs = [0, 1, 2].some((c) => Math.abs(a.data[p + c] - b.data[p + c]) > 48)
            if (differs) changed++
            // Unchanged content fades back so the changes stand out.
            const color = !differs ? Array(3).fill(160 + y * 0.37) : x < y ? [215, 30, 50] : [0, 145, 70]
            b.data.set(color, p)
          }
          const note = !before ? 'only in the new file' : !after ? 'only in the old file' : changed ? 'changed' : 'the same'
          lines.push(`Page ${i + 1}: ${note}`)
          if (note !== 'the same') {
            const size: [number, number] = [(width * 72) / DPI, (height * 72) / DPI]
            out.addPage(size).drawImage(await out.embedJpg(await encode(b, 'jpg', 85)), { x: 0, y: 0, width: size[0], height: size[1] })
          }
          progress((i + 1) / total)
        }
      }),
    )
    const report = { name: 'comparison.txt', bytes: toBytes(`${files[0].name} compared with ${files[1].name}\n\n${lines.join('\n')}\n`) }
    return out.getPageCount() ? [{ name: 'differences.pdf', bytes: await savePdf(out) }, report] : [report]
  },
} satisfies Tool
