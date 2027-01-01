import { unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { decode, encode } from '../src/engine/codecs'
import { detect } from '../src/engine/detect'
import { decodeGif, encodeGif } from '../src/engine/gif'
import { uniqueNames } from '../src/engine/names'
import { checkOptions } from '../src/engine/options'
import { parseGroups, parsePages } from '../src/engine/ranges'
import { tools } from '../src/engine/registry'
import type { Bytes } from '../src/engine/types'
import { zipFiles } from '../src/engine/zip'
import { at, paint, quarters, text } from './helpers'

describe('formats', () => {
  for (const f of ['jpg', 'png', 'webp', 'avif', 'gif', 'tiff'])
    it(`round-trips ${f}`, async () => {
      const bytes = await encode(quarters(64, 32), f, 95)
      expect(detect(bytes)).toBe(f)
      const back = await decode({ name: `a.${f}`, bytes })
      expect([back.width, back.height]).toEqual([64, 32])
      at(back, 8, 24).forEach((v, i) => expect(Math.abs(v - [0, 0, 255, 255][i])).toBeLessThan(24))
    })
  it('writes bmp and ico', async () => {
    const bmp = await encode(quarters(5, 3), 'bmp')
    expect([detect(bmp), bmp.length]).toEqual(['bmp', 54 + 16 * 3])
    expect(detect(await encode(quarters(), 'ico'))).toBe('ico')
  })
  it('puts transparency on white for jpg', async () => {
    const back = await decode({ name: 'a.jpg', bytes: await encode(paint(8, 8, () => [0, 0, 0, 0]), 'jpg') })
    expect(at(back, 4, 4)).toEqual([255, 255, 255, 255])
  })
  it('applies phone rotation', async () => {
    const jpg = await encode(quarters(64, 32), 'jpg', 95)
    const exif = [0xff, 0xe1, 0, 34, 69, 120, 105, 102, 0, 0, 77, 77, 0, 42, 0, 0, 0, 8, 0, 1, 1, 18, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0]
    const back = await decode({ name: 'a.jpg', bytes: new Uint8Array([...jpg.slice(0, 2), ...exif, ...jpg.slice(2)]) })
    expect([back.width, back.height]).toEqual([32, 64])
    expect(at(back, 4, 4)[2]).toBeGreaterThan(200) // blue moves from bottom-left to top-left
  })
  it('explains unreadable files', async () => {
    const cut = (await encode(quarters(), 'png')).slice(0, 40) as Bytes
    await expect(decode({ name: 'x.png', bytes: cut })).rejects.toThrow('x.png could not be read')
    await expect(decode(text('x.png', 'hello'))).rejects.toThrow('not a picture we can read')
  })
  it('keeps gif frames, delays and transparency', () => {
    const frames = [...decodeGif(encodeGif([{ image: quarters(), delay: 50 }, { image: paint(8, 4, () => [0, 0, 0, 0]), delay: 200 }]))]
    expect(frames.map((f) => f.delay)).toEqual([50, 200])
    expect(at(frames[1].image, 0, 0)[3]).toBe(0)
  })
})

describe('page ranges', () => {
  it('reads ranges, open ends and reverse order', () => {
    expect(parsePages('1-3, 5, 8-', 9)).toEqual([0, 1, 2, 4, 7, 8])
    expect(parsePages('3-1', 3)).toEqual([2, 1, 0])
    expect(parseGroups('', 2)).toEqual([[0, 1]])
  })
  it('rejects nonsense', () => {
    for (const bad of ['x', '0', '5', '1,,2', '-']) expect(() => parsePages(bad, 4)).toThrow()
  })
})

it('makes names unique without case clashes', () => {
  expect(uniqueNames(['a.png', 'A.png', 'a.png'])).toEqual(['a.png', 'A (2).png', 'a (3).png'])
})

it('checks options', () => {
  const defs = [{ key: 'n', label: 'Size', type: 'number', default: 5, min: 1, max: 9 }] as const
  expect(checkOptions([...defs])).toEqual({ n: 5 })
  for (const n of [0, 10, NaN, '5']) expect(() => checkOptions([...defs], { n })).toThrow('Size')
})

it('zips files that share a name', async () => {
  const zip = unzipSync(await zipFiles([text('a.txt', '1'), text('a.txt', '2')]))
  expect(Object.keys(zip)).toEqual(['a.txt', 'a (2).txt'])
})

it('has unique tool ids whose defaults are valid', () => {
  expect(new Set(tools.map((t) => t.id)).size).toBe(tools.length)
  for (const t of tools) checkOptions(t.options.filter((o) => !(o.type === 'text' && o.required)))
})
