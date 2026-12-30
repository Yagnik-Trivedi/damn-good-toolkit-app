import type { PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { makeDocx, type Paragraph, type Run } from '../../docx'
import { rename } from '../../names'
import { withPages } from '../../render'
import { type Tool, UserError } from '../../types'

interface Line {
  runs: Run[]
  y: number
  right: number
  size: number
}

/** ponytail: keeps words, sizes, bold and paragraphs; tables, columns and pictures would need real layout analysis */
async function readParagraphs(page: PDFPageProxy): Promise<Paragraph[]> {
  await page.getOperatorList() // loads the fonts, whose names say what is bold
  const { items } = await page.getTextContent()
  const lines: Line[] = []
  for (const t of items) {
    if (!('str' in t) || !t.str) continue
    const size = Math.round(Math.hypot(t.transform[2], t.transform[3]) * 2) / 2
    const y = t.transform[5]
    const font: string = page.commonObjs.has(t.fontName) ? (page.commonObjs.get(t.fontName)?.name ?? '') : ''
    const run = { text: t.str, bold: /bold|black|heavy/i.test(font), italic: /italic|oblique/i.test(font), size }
    let line = lines.at(-1)
    // Small raised or lowered text, such as footnote numbers, still belongs to its line.
    if (!line || Math.abs(line.y - y) > Math.max(line.size, size) * 0.5) lines.push((line = { runs: [], y, right: 0, size }))
    const last = line.runs.at(-1)
    if (last && (!t.str.trim() || (last.bold === run.bold && last.italic === run.italic && last.size === size))) last.text += t.str
    else line.runs.push(run)
    line.right = Math.max(line.right, t.transform[4] + t.width)
    line.size = Math.max(line.size, size)
  }
  const edge = Math.max(0, ...lines.map((l) => l.right))
  const paragraphs: Paragraph[] = []
  lines.forEach((line, i) => {
    const before = lines[i - 1]
    // A line carries on from the last one if that was full, the same size, and just above.
    const joins = before && before.right > edge * 0.85 && before.size === line.size && before.y - line.y > 0 && before.y - line.y < line.size * 1.9
    if (!joins) return void paragraphs.push({ runs: line.runs })
    const runs = paragraphs.at(-1)!.runs
    const end = runs.at(-1)!
    if (/[a-z]-$/.test(end.text) && /^[a-z]/.test(line.runs[0].text)) end.text = end.text.slice(0, -1)
    else if (!/\s$/.test(end.text)) end.text += ' '
    runs.push(...line.runs)
  })
  return paragraphs.filter((p) => p.runs.some((r) => r.text.trim()))
}

export default {
  id: 'pdf-to-word',
  name: 'PDF to Word',
  description: 'Turn the text of a PDF into a Word file you can edit. Pictures and tables are not kept.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [{ key: 'pages', label: 'Start each page on a new page', type: 'boolean', default: true }],
  run: ([file], o, { progress }) =>
    withPages(file, async (count, page) => {
      const all: Paragraph[] = []
      for (let i = 0; i < count; i++) {
        const found = await readParagraphs(await page(i))
        if (o.pages && all.length && found.length) found[0].pageBreak = true
        all.push(...found)
        progress((i + 1) / count)
      }
      if (!all.length) throw new UserError(`${file.name} has no text in it. It is probably a scan, so use "Make scan searchable" first.`)
      return [{ name: rename(file.name, 'docx'), bytes: await makeDocx(all) }]
    }, { fontNames: true }),
} satisfies Tool
