import { degrees, type PDFDocument, type PDFImage, type PDFPage, rgb, StandardFonts } from 'pdf-lib'
import { encode } from './codecs'
import { parseColor } from './options'
import { view } from './pdf'
import { plain } from './raster'

export interface TextStyle {
  size: number
  color?: string
  opacity?: number
  angle?: number
}

export interface Pen {
  width(text: string, size: number): number
  /** Draws text so it reads upright even on rotated pages. (x, y) is the start of the baseline from the visible bottom-left. */
  draw(page: PDFPage, text: string, x: number, y: number, style: TextStyle): Promise<void>
}

/**
 * Picks a way to write text. Western European text uses a font every PDF reader has, so it stays selectable.
 * Other scripts, such as Gujarati, Hindi, Arabic or Chinese, are drawn sharply by the device's own fonts.
 * ponytail: that second kind is a picture, so it cannot be searched or copied; embedding shaped fonts would fix that
 */
export async function textPen(doc: PDFDocument, sample: string, bold = false): Promise<Pen> {
  const font = await doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica)
  try {
    font.encodeText(sample.replace(/\s/g, ' '))
    return {
      width: (text, size) => font.widthOfTextAtSize(text, size),
      async draw(page, text, x, y, { size, color = '#000000', opacity = 1, angle = 0 }) {
        const { place, turn } = view(page)
        const [r, g, b] = parseColor(color).map((v) => v / 255)
        page.drawText(text, { ...place(x, y), font, size, opacity, color: rgb(r, g, b), rotate: degrees(turn + angle) })
      },
    }
  } catch {
    return canvasPen(doc, bold)
  }
}

function canvasPen(doc: PDFDocument, bold: boolean): Pen {
  const fontAt = (px: number) => `${bold ? 700 : 400} ${px}px system-ui, "Nirmala UI", "Noto Sans", sans-serif`
  const ruler = new OffscreenCanvas(1, 1).getContext('2d')!
  ruler.font = fontAt(100)
  const width = (text: string, size: number) => (ruler.measureText(text).width * size) / 100
  // The same words on 500 pages are stored once.
  const cache = new Map<string, Promise<PDFImage>>()

  return {
    width,
    async draw(page, text, x, y, { size, color = '#000000', opacity = 1, angle = 0 }) {
      if (!text.trim()) return
      const scale = Math.max(1, Math.min(300 / 72, 4000 / Math.max(1, width(text, size)))) // 300 dpi unless huge
      const px = size * scale
      const pad = px * 0.6 // room for vowel signs above and below the line
      const [w, h] = [Math.ceil(width(text, px) + 2 * pad), Math.ceil(px + 2 * pad)]
      const key = JSON.stringify([text, size, color])
      if (!cache.has(key)) {
        const canvas = new OffscreenCanvas(w, h)
        const ctx = canvas.getContext('2d')!
        ctx.font = fontAt(px)
        ctx.fillStyle = color
        ctx.fillText(text, pad, h - pad)
        cache.set(key, encode(plain(ctx.getImageData(0, 0, w, h)), 'png').then((png) => doc.embedPng(png)))
      }
      const image = await cache.get(key)!
      const { place, turn } = view(page)
      // The picture starts below and left of the baseline, so step back along the direction of the text.
      const back = pad / scale
      const a = (angle * Math.PI) / 180
      const at = place(x - back * Math.cos(a) + back * Math.sin(a), y - back * Math.sin(a) - back * Math.cos(a))
      page.drawImage(image, { ...at, width: w / scale, height: h / scale, opacity, rotate: degrees(turn + angle) })
    },
  }
}
