import type { Bytes } from './types'

/** The rotation a camera stored in a JPEG: 1 is upright, 2-8 need turning or flipping. */
export function jpegOrientation(b: Bytes): number {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength)
  for (let i = 2; i + 4 < b.length && b[i] === 0xff && b[i + 1] !== 0xda; i += 2 + v.getUint16(i + 2)) {
    if (b[i + 1] !== 0xe1 || i + 18 > b.length || v.getUint32(i + 4) !== 0x45786966) continue
    const tiff = i + 10
    const little = v.getUint16(tiff) === 0x4949
    const dir = tiff + v.getUint32(tiff + 4, little)
    if (dir + 2 > b.length) return 1
    const count = v.getUint16(dir, little)
    for (let e = dir + 2; e < dir + 2 + count * 12 && e + 12 <= b.length; e += 12) if (v.getUint16(e, little) === 0x0112) return v.getUint16(e + 8, little)
  }
  return 1
}
