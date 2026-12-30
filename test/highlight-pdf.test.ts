import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at } from './helpers'
import { makePdf, textOf } from './pdfHelpers'

it('colours the area and keeps the words readable', async () => {
  const [out] = await runTool('highlight-pdf', [await makePdf(2)], { areas: '1: 0, 40, 100, 20' })
  const [image, other] = await Promise.all((await runTool('pdf-to-images', [out], { format: 'png' })).map(decode))
  expect(at(image, image.width - 5, image.height >> 1)).toEqual([255, 232, 0, 255])
  expect(image.data.some((v, i) => i % 4 === 0 && v < 60)).toBe(true)
  expect(at(other, other.width - 5, other.height >> 1)).toEqual([255, 255, 255, 255])
  expect(await textOf(out)).toEqual(['one', 'two'])
})
