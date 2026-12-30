import { decode, encode, IMAGE_INPUTS, sameFormat } from '../../codecs'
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

export default {
  id: 'strip-metadata',
  name: 'Remove hidden photo data',
  description: 'Delete location, camera details, dates and other hidden information.',
  category: 'image',
  accept: IMAGE_INPUTS.filter((f) => f !== 'svg'),
  mode: 'each',
  options: [],
  async run([file]) {
    // PNG is lossless, so its data can be cut out directly. Everything else is redrawn from pixels only,
    // which also applies the rotation that is stored in the removed data.
    const format = sameFormat(file.bytes)
    const bytes = detect(file.bytes) === 'png' ? stripPng(file.bytes) : await encode(await decode(file), format, 95)
    return [{ name: rename(file.name, format, '-clean'), bytes }]
  },
} satisfies Tool
