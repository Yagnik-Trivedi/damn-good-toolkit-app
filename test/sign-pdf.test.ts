import { expect, it } from 'vitest'
import { decode } from '../src/engine/codecs'
import { runTool } from '../src/engine/run'
import { at, paint, png } from './helpers'
import { makePdf, textOf } from './pdfHelpers'

it('lands where the reader sees it, even on rotated pages', async () => {
  const mark = await png(paint(20, 10, () => [255, 0, 0]))
  for (const angle of ['', '90', '180', '270']) {
    const pdf = angle ? (await runTool('rotate-pages', [await makePdf(1)], { angle }))[0] : await makePdf(1)
    const [out] = await runTool('sign-pdf', [mark, pdf], { x: 50, y: 10, width: 40 })
    const image = await decode((await runTool('pdf-to-images', [out], { format: 'png' }))[0])
    const look = (x: number, y: number) => at(image, Math.round((image.width * x) / 100), Math.round((image.height * y) / 100))
    expect([angle, look(70, 13)]).toEqual([angle, [255, 0, 0, 255]])
    expect(look(30, 13)).toEqual([255, 255, 255, 255])
    expect(await textOf(out)).toEqual(['one'])
  }
  await expect(runTool('sign-pdf', [mark])).rejects.toThrow('one PDF and one image')
})
