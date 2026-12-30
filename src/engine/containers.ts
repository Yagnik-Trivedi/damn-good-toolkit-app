import { flatten } from './raster'
import type { Bytes, Raster } from './types'

/** 24-bit BMP. */
export function encodeBmp(src: Raster): Bytes {
  const { width, height, data } = flatten(src)
  const stride = Math.ceil((width * 3) / 4) * 4
  const out = new Uint8Array(54 + stride * height)
  const v = new DataView(out.buffer)
  out.set([0x42, 0x4d])
  v.setUint32(2, out.length, true)
  v.setUint32(10, 54, true)
  v.setUint32(14, 40, true)
  v.setInt32(18, width, true)
  v.setInt32(22, height, true)
  v.setUint16(26, 1, true)
  v.setUint16(28, 24, true)
  v.setUint32(34, stride * height, true)
  for (let y = 0; y < height; y++) {
    let o = 54 + (height - 1 - y) * stride // rows are stored bottom-up
    for (let i = y * width * 4; i < (y + 1) * width * 4; i += 4) {
      out[o++] = data[i + 2]
      out[o++] = data[i + 1]
      out[o++] = data[i]
    }
  }
  return out
}

/** ICO holding PNG images, which every current browser and Windows version reads. */
export function encodeIco(images: { size: number; png: Bytes }[]): Bytes {
  let offset = 6 + images.length * 16
  const out = new Uint8Array(offset + images.reduce((n, i) => n + i.png.length, 0))
  const v = new DataView(out.buffer)
  v.setUint16(2, 1, true)
  v.setUint16(4, images.length, true)
  images.forEach(({ size, png }, i) => {
    const e = 6 + i * 16
    out[e] = out[e + 1] = size % 256 // 256 is stored as 0
    v.setUint16(e + 4, 1, true)
    v.setUint16(e + 6, 32, true)
    v.setUint32(e + 8, png.length, true)
    v.setUint32(e + 12, offset, true)
    out.set(png, offset)
    offset += png.length
  })
  return out
}
