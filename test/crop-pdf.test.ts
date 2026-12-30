import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open } from './pdfHelpers'

it('crops the side the reader sees, even on a rotated page', async () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const box = async (o: object, input: any) => (await open((await runTool('crop-pdf', input, { ...none, ...o }))[0])).getPage(0).getCropBox()
  const file = [await makePdf(1)] // 101 x 200
  expect(await box({ top: 10 }, file)).toEqual({ x: 0, y: 0, width: 101, height: 180 })
  const turned = await runTool('rotate-pages', file, { angle: '90' })
  expect(await box({ left: 10 }, turned)).toEqual({ x: 0, y: 20, width: 101, height: 180 })
})
