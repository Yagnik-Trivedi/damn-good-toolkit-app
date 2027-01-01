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

const u24 = (n: number) => [n & 255, (n >> 8) & 255, (n >> 16) & 255]
const read24 = (b: Bytes, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16)
const chunk = (id: string, ...parts: ArrayLike<number>[]) => {
  const size = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(8 + size + (size % 2))
  out.set([...id].map((c) => c.charCodeAt(0)))
  new DataView(out.buffer).setUint32(4, size, true)
  let at = 8
  for (const p of parts) { out.set(p, at); at += p.length }
  return out
}
function* webpChunks(b: Bytes, at = 12) {
  for (const v = new DataView(b.buffer, b.byteOffset, b.length); at + 8 <= b.length; ) {
    const size = v.getUint32(at + 4, true)
    yield { id: String.fromCharCode(...b.subarray(at, at + 4)), all: b.subarray(at, at + 8 + size + (size % 2)), body: b.subarray(at + 8, at + 8 + size) }
    at += 8 + size + (size % 2)
  }
}
const PICTURE = ['ALPH', 'VP8 ', 'VP8L']
const canvas = (flags: number, width: number, height: number) => chunk('VP8X', [flags, 0, 0, 0], u24(width - 1), u24(height - 1))
const riff = (...parts: Uint8Array[]) => chunk('RIFF', [0x57, 0x45, 0x42, 0x50], ...parts)

/** Joins still WebP pictures of the same size into a moving one. */
// ponytail: stores every frame whole; leave out the parts that did not move if files turn out too large
export function joinWebp(frames: { webp: Bytes; delay: number }[], width: number, height: number): Bytes {
  return riff(
    canvas(0x12, width, height), chunk('ANIM', [0, 0, 0, 0, 0, 0]),
    ...frames.map(({ webp, delay }) => chunk('ANMF', [0, 0, 0, 0, 0, 0], u24(width - 1), u24(height - 1), u24(delay), [2], ...[...webpChunks(webp)].filter((c) => PICTURE.includes(c.id)).map((c) => c.all))),
  )
}

/** A moving WebP without its place, date and camera details. */
export const stripWebp = (bytes: Bytes): Bytes => riff(...[...webpChunks(bytes)].filter((c) => ['VP8X', 'ICCP', 'ANIM', 'ANMF'].includes(c.id)).map(({ id, all, body }) =>
  id === 'VP8X' ? chunk(id, [body[0] & ~0x0c], body.subarray(1)) : all))

/** The frames of a moving WebP, each as a still WebP with its place. Empty for a still picture. */
export function splitWebp(bytes: Bytes) {
  const all = [...webpChunks(bytes)], head = all.find((c) => c.id === 'VP8X')?.body
  if (!head) return { width: 0, height: 0, frames: [] }
  const frames = all.filter((c) => c.id === 'ANMF').map(({ body }) => {
    const width = read24(body, 6) + 1, height = read24(body, 9) + 1
    const parts = [...webpChunks(body, 16)].filter((c) => PICTURE.includes(c.id))
    return {
      webp: riff(canvas(0x10, width, height), ...parts.map((c) => c.all)), x: read24(body, 0) * 2, y: read24(body, 3) * 2, width, height,
      delay: read24(body, 12), blend: !(body[15] & 2), clear: !!(body[15] & 1),
    }
  })
  return { width: read24(head, 4) + 1, height: read24(head, 7) + 1, frames }
}
