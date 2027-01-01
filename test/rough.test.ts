// Bugs found by feeding every tool broken files and extreme settings.
import { deflateSync } from 'node:zlib'
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib'
import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { resample } from '../src/engine/pcm'
import { runTool } from '../src/engine/run'
import type { Bytes } from '../src/engine/types'
import { at, paint, png, quarters, text } from './helpers'

const pdf = async () => { const d = await PDFDocument.create(); d.addPage([200, 200]); return { name: 'a.pdf', bytes: (await d.save()) as Bytes } }

it.each(['-1', '--', '@x', '--password=a', '"q\\', 'नमस्ते 😀', 'x'.repeat(127)])('locks and unlocks with the password %s', async (password) => {
  const [locked] = await runTool('protect-pdf', [await pdf()], { password })
  await expect(runTool('unlock-pdf', [locked], { password: 'no' })).rejects.toThrow('Wrong password')
  const [open] = await runTool('unlock-pdf', [locked], { password })
  expect((await PDFDocument.load(open.bytes)).getPageCount()).toBe(1)
})
it('refuses a password that would not fit', async () => expect(runTool('protect-pdf', [await pdf()], { password: '😀'.repeat(40) })).rejects.toThrow('too long'))

it('keeps names short enough to save, with their numbers', async () => {
  const files = [await png(quarters()), await png(quarters())]
  const names = (await runTool('rename', files, { pattern: 'नमस्ते'.repeat(90) + '-{n}' })).map((f) => f.name)
  for (const n of names) expect(new TextEncoder().encode(n).length).toBeLessThan(255)
  expect(names.map((n) => n.slice(-6))).toEqual(['-1.png', '-2.png'])
})

it('draws an SVG that claims to be gigantic', async () => {
  const r = await decode(text('a.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="900000" height="90000"><rect width="900000" height="90000" fill="red"/></svg>'))
  expect([r.width, r.height, at(r, 100, 100)]).toEqual([4096, 410, [255, 0, 0, 255]])
})

it('extracts PDF pictures stored the way PNG stores them, or not compressed', async () => {
  const image = paint(9, 7, (x, y) => [x * 20, y * 30, (x * y * 7) % 256]), step = 3, row = 27
  const px = Uint8Array.from(image.data.filter((_, i) => i % 4 < 3)), rows: number[] = []
  for (let y = 0; y < 7; y++) {
    rows.push(y % 5) // every kind of row once
    for (let x = 0; x < row; x++) {
      const i = y * row + x, a = x >= step ? px[i - step] : 0, b = y ? px[i - row] : 0, c = x >= step && y ? px[i - row - step] : 0
      const p = a + b - c, paeth = [a, b, c].sort((m, n) => Math.abs(p - m) - Math.abs(p - n) || [a, b, c].indexOf(m) - [a, b, c].indexOf(n))[0]
      rows.push((px[i] - [0, a, b, (a + b) >> 1, paeth][y % 5]) & 255)
    }
  }
  const d = await PDFDocument.create(), page = d.addPage([100, 100])
  const dict = d.context.obj({ Type: 'XObject', Subtype: 'Image', Width: 9, Height: 7, BitsPerComponent: 8, ColorSpace: 'DeviceRGB', Filter: 'FlateDecode', DecodeParms: { Predictor: 15, Colors: 3, Columns: 9 } })
  page.node.setXObject(PDFName.of('A'), d.context.register(PDFRawStream.of(dict, deflateSync(Uint8Array.from(rows)))))
  const bare = d.context.obj({ Type: 'XObject', Subtype: 'Image', Width: 9, Height: 7, BitsPerComponent: 8, ColorSpace: 'DeviceRGB' })
  page.node.setXObject(PDFName.of('B'), d.context.register(PDFRawStream.of(bare, px)))
  const made = await runTool('extract-images', [{ name: 'a.pdf', bytes: (await d.save()) as Bytes }])
  expect(made.length).toBe(2)
  for (const out of made) expect((await decode(out)).data).toEqual(image.data)
})

it('slows very fine sound down to a rate every format takes', () => {
  const r = resample({ sampleRate: 96_000, channels: [new Float32Array(960).fill(0.5)] }, 48_000)
  expect([r.sampleRate, r.channels[0].length, r.channels[0][479]]).toEqual([48_000, 480, 0.5])
})
