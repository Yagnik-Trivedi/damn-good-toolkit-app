import { degrees, type PDFPage } from 'pdf-lib'
import { view } from './pdf'

/** Draws a whole source page, as the reader sees it, centred inside a box on another page. */
export async function placePage(target: PDFPage, source: PDFPage, x: number, y: number, width: number, height: number) {
  if (!source.node.Contents()) return // blank page, nothing to draw
  const v = view(source)
  const box = source.getCropBox()
  const embedded = await target.doc.embedPage(source, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height })
  const k = Math.min(width / v.width, height / v.height)
  const [w, h] = [v.width * k, v.height * k]
  const [left, bottom] = [x + (width - w) / 2, y + (height - h) / 2]
  // Turning happens around the bottom-left corner, so start from the corner that ends up in place.
  const corner = { 0: [left, bottom], 90: [left, bottom + h], 180: [left + w, bottom + h], 270: [left + w, bottom] }[v.turn] ?? [left, bottom]
  target.drawPage(embedded, { x: corner[0], y: corner[1], xScale: k, yScale: k, rotate: degrees(-v.turn) })
}
