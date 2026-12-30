import { expect, it } from 'vitest'
import { decode, encode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, png, quarters, str } from './helpers'

const bytes = (s: string) => [...s].map((c) => c.charCodeAt(0))

it('removes text from png without touching pixels', async () => {
  const { bytes: b } = await png(quarters())
  const chunk = [0, 0, 0, 11, ...bytes('tEXtGPS\0SECRET!'), 0, 0, 0, 0]
  const dirty = new Uint8Array([...b.slice(0, 33), ...chunk, ...b.slice(33), ...bytes('SECRET')])
  const [out] = await runTool('strip-metadata', [{ name: 'a.png', bytes: dirty }])
  expect(str(out.bytes)).not.toContain('SECRET')
  expect(at(await decode(out), 0, 0)).toEqual([255, 0, 0, 255])
})

it('removes jpg comments', async () => {
  const b = await encode(quarters(16, 16), 'jpg')
  const dirty = new Uint8Array([...b.slice(0, 2), 0xff, 0xfe, 0, 8, ...bytes('SECRET'), ...b.slice(2)])
  const [out] = await runTool('strip-metadata', [{ name: 'a.jpg', bytes: dirty }])
  expect(str(out.bytes)).not.toContain('SECRET')
})
