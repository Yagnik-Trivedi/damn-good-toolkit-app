import { type Bytes, UserError } from './types'
import { toBytes } from './svg'
import { zipFiles } from './zip'

export interface Run {
  text: string
  bold: boolean
  italic: boolean
  size: number
}
export interface Paragraph {
  runs: Run[]
  pageBreak?: boolean
}

const escape = (s: string) => s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
const TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'

/** Writes the smallest valid Word file. */
export function makeDocx(paragraphs: Paragraph[]): Promise<Bytes> {
  if (!paragraphs.length) throw new UserError('There is no text to save.')
  const body = paragraphs.map(({ runs, pageBreak }) => {
    const inner = runs.map(({ text, bold, italic, size }) => {
      const half = Math.max(2, Math.round(size * 2))
      const look = `${bold ? '<w:b/><w:bCs/>' : ''}${italic ? '<w:i/><w:iCs/>' : ''}<w:sz w:val="${half}"/><w:szCs w:val="${half}"/>`
      return `<w:r><w:rPr>${look}</w:rPr><w:t xml:space="preserve">${escape(text)}</w:t></w:r>`
    })
    return `<w:p><w:pPr>${pageBreak ? '<w:pageBreakBefore/>' : ''}<w:spacing w:after="120"/></w:pPr>${inner.join('')}</w:p>`
  })
  const file = (name: string, xml: string) => ({ name, bytes: toBytes(HEAD + xml) })
  return zipFiles([
    file('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${TYPE}"/></Types>`),
    file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    file('word/document.xml', `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body.join('')}</w:body></w:document>`),
  ])
}
