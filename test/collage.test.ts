import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { near, paint, png } from './helpers'

it('fills a grid row by row', async () => {
  const colors = [[255, 0, 0], [0, 255, 0], [0, 0, 255]]
  const files = await Promise.all(colors.map((c, i) => png(paint(30 + i * 9, 40, () => c))))
  const r = await decode((await runTool('collage', files, { cell: 20, gap: 2, format: 'png' }))[0])
  expect([r.width, r.height]).toEqual([46, 46])
  expect([near(r, 10, 10), near(r, 30, 10), near(r, 10, 30), near(r, 30, 30)].map((c) => c.slice(0, 3))).toEqual([...colors, [255, 255, 255]])
})
