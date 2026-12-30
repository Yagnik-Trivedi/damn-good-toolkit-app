import type { Bytes } from './types'

const text = (b: Bytes, from: number, to: number) => String.fromCharCode(...b.subarray(from, to))

/** Identifies a file by its content, because extensions are often wrong. */
export function detect(b: Bytes): string {
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg'
  if (text(b, 1, 4) === 'PNG') return 'png'
  if (text(b, 0, 3) === 'GIF') return 'gif'
  if (text(b, 0, 4) === 'RIFF' && text(b, 8, 12) === 'WEBP') return 'webp'
  if (text(b, 0, 2) === 'BM') return 'bmp'
  if (['II*\0', 'MM\0*'].includes(text(b, 0, 4))) return 'tiff'
  if (text(b, 0, 4) === '\0\0\x01\0') return 'ico'
  if (text(b, 4, 8) === 'ftyp') return /avi[fs]/.test(text(b, 8, 32)) ? 'avif' : 'heic'
  const head = new TextDecoder().decode(b.subarray(0, 1024))
  if (head.includes('%PDF-')) return 'pdf'
  if (/<svg[\s>]/i.test(new TextDecoder().decode(b.subarray(0, 65536)))) return 'svg'
  return ''
}
