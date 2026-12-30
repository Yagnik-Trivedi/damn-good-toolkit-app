import { PDFDocument } from 'pdf-lib'
import { rename } from '../../names'
import type { Tool } from '../../types'
import { PAGE_SIZES, pageSizeChoices, savePdf } from '../../pdf'
import { textPen } from '../../pdfText'

function wrap(line: string, max: number, width: (s: string) => number): string[] {
  const out = ['']
  for (const word of line.split(/(?<= )/)) {
    if (width(out[out.length - 1] + word.trimEnd()) <= max) {
      out[out.length - 1] += word
      continue
    }
    if (out[out.length - 1]) out.push('')
    // A single word wider than the page has to be cut.
    for (const char of word) {
      if (width(out[out.length - 1] + char) > max && char !== ' ') out.push('')
      out[out.length - 1] += char
    }
  }
  return out
}

export default {
  id: 'text-to-pdf',
  name: 'Text to PDF',
  description: 'Turn a plain text file into a neat PDF.',
  category: 'pdf',
  accept: ['txt', 'md', 'csv', 'log'],
  mode: 'each',
  options: [
    { key: 'size', label: 'Paper', type: 'select', default: 'a4', choices: pageSizeChoices },
    { key: 'font', label: 'Text size', type: 'number', default: 11, min: 6, max: 36, unit: 'pt' },
  ],
  async run([file], o) {
    const text = new TextDecoder().decode(file.bytes).replaceAll('\t', '    ')
    const doc = await PDFDocument.create()
    const pen = await textPen(doc, text)
    const [w, h] = PAGE_SIZES[o.size]
    const margin = 56
    const width = (s: string) => pen.width(s, o.font)
    const lines = text.split(/\r?\n/).flatMap((line) => wrap(line, w - 2 * margin, width))
    const perPage = Math.floor((h - 2 * margin) / (o.font * 1.4))
    for (let i = 0; i < lines.length; i += perPage) {
      const page = doc.addPage([w, h])
      for (const [n, line] of lines.slice(i, i + perPage).entries()) if (line) await pen.draw(page, line, margin, h - margin - o.font - n * o.font * 1.4, { size: o.font })
    }
    return [{ name: rename(file.name, 'pdf'), bytes: await savePdf(doc) }]
  },
} satisfies Tool
