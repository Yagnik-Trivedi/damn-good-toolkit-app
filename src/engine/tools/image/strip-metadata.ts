import { decode, encode, IMAGE_INPUTS, moves, sameFormat } from '../../codecs'
import { stripWebp } from '../../containers'
import { detect } from '../../detect'
import { rename } from '../../names'
import type { Bytes, Tool } from '../../types'

const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    out.set(p, o)
    o += p.length
  }
  return out
}

/** Drops everything in a PNG that does not affect how it looks. */
function stripPng(b: Bytes): Bytes {
  const keep = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'acTL', 'fcTL', 'fdAT'])
  const view = new DataView(b.buffer, b.byteOffset)
  const parts = [b.subarray(0, 8)]
  for (let i = 8; i + 12 <= b.length; ) {
    const end = i + 12 + view.getUint32(i)
    const type = String.fromCharCode(...b.subarray(i + 4, i + 8))
    if (keep.has(type)) parts.push(b.subarray(i, end))
    if (type === 'IEND') break // anything appended after the image is dropped too
    i = end
  }
  return join(parts)
}

/** Drops comments and notes from programs in a GIF, and keeps the pictures and their timing. */
function stripGif(b: Bytes): Bytes {
  const table = (flags: number) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0)
  /** The position after a chain of blocks that each start with their length. */
  const skip = (i: number) => { while (i < b.length && b[i]) i += b[i] + 1; return i + 1 }
  let i = 13 + table(b[10])
  const parts = [b.subarray(0, i)]
  while (i < b.length && b[i] !== 0x3b) {
    const start = i
    if (b[i] === 0x2c) i = skip(i + 11 + table(b[i + 9]))
    else if (b[i] === 0x21) i = skip(i + 2)
    else break
    const loops = b[start + 1] === 0xff && String.fromCharCode(...b.subarray(start + 3, start + 14)) === 'NETSCAPE2.0'
    if (b[start] === 0x2c || b[start + 1] === 0xf9 || loops) parts.push(b.subarray(start, i))
  }
  return join([...parts, new Uint8Array([0x3b])])
}

export default {
  id: 'strip-metadata',
  name: 'Remove hidden photo data',
  description: 'Delete location, camera details, dates and other hidden information.',
  category: 'image',
  accept: IMAGE_INPUTS.filter((f) => f !== 'svg'),
  mode: 'each',
  options: [],
  async run([file]) {
    // PNG, GIF and moving pictures are stored in separate parts, so their data can be cut out directly. Everything else is redrawn from pixels only,
    // which also applies the rotation that is stored in the removed data.
    const format = sameFormat(file.bytes)
    const cut = { png: stripPng, gif: stripGif, ...(moves(file.bytes) && { webp: stripWebp }) }[detect(file.bytes) as string]
    const bytes = cut ? cut(file.bytes) : await encode(await decode(file), format, 95)
    return [{ name: rename(file.name, format, '-clean'), bytes }]
  },
} satisfies Tool
