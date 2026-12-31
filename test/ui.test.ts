import { expect, it } from 'vitest'
import { toolInfo } from '../src/engine/registry'
import { runTool } from '../src/engine/run'
import type { FileData } from '../src/engine/types'
import { catalog, META, WHEN } from '../src/ui/catalog'
import { pageBreaks } from '../src/ui/html'
import { type ItemMark, type Marks, type PageMark, plan } from '../src/ui/plan'
import { paint, png } from './helpers'
import { makePdf, open, pageWidths, textOf } from './pdfHelpers'

/** Follows a plan the way the page does, without workers. */
async function follow(id: string, inputs: FileData[], marks: (files: File[]) => Marks, values = {}) {
  const files = inputs.map((f) => new File([f.bytes], f.name))
  let current = inputs
  for (const { tool, options, add } of plan(id, files, values, marks(files)))
    current = await runTool(tool, [...current, ...(add ? [{ name: add.name, bytes: new Uint8Array(await add.arrayBuffer()) }] : [])], options)
  return current
}
const page = (file: File | null, page: number, more: Partial<PageMark> = {}): PageMark => ({ file, page, rotate: 0, ...more })

it('knows every tool, and every option it hides or links', () => {
  const tools = catalog(toolInfo)
  expect(tools.map((t) => t.id).sort()).toEqual(Object.keys(META).sort())
  const keys = (id: string) => tools.find((t) => t.id === id)!.options.map((o) => o.key)
  for (const [id, m] of Object.entries(META)) expect(keys(id)).toEqual(expect.arrayContaining(m.hide ?? []))
  for (const [id, w] of Object.entries(WHEN)) expect(keys(id)).toEqual(expect.arrayContaining([...Object.keys(w), ...Object.values(w).map(([k]) => k)]))
})

it('breaks a tall page between lines, and always gets to the end', () => {
  expect(pageBreaks(250, 100, [])).toEqual([0, 100, 200, 250])
  expect(pageBreaks(250, 100, [[90, 110], [80, 95]])).toEqual([0, 80, 180, 250]) // both lines move to the next page
  expect(pageBreaks(250, 100, [[0, 250]])).toEqual([0, 100, 200, 250]) // taller than a page
  expect(pageBreaks(100, 100, [])).toEqual([0, 100])
})

it('mixes, turns, removes and adds pages across files', async () => {
  const [out] = await follow('organise-pdf', [await makePdf(2), await makePdf(3)], ([a, b]) => ({
    counts: new Map([[a, 2], [b, 3]]), pages: [page(b, 3, { rotate: 90 }), page(null, 0), page(a, 1), page(b, 1)],
  }))
  expect(await pageWidths(out)).toEqual([103, 200, 101, 101]) // the blank matches the turned page before it
  expect((await open(out)).getPage(0).getRotation().angle).toBe(90)
})

it('keeps or removes the picked pages, and never treats "none" as "all"', async () => {
  const marks = ([a]: File[]) => ({ counts: new Map([[a, 3]]), pages: [page(a, 1), page(a, 2, { selected: true }), page(a, 3)] })
  expect(await pageWidths((await follow('extract-pages', [await makePdf(3)], marks))[0])).toEqual([102])
  expect(await pageWidths((await follow('delete-pages', [await makePdf(3)], marks))[0])).toEqual([101, 103])
  const file = new File([], 'a.pdf')
  expect(plan('extract-pages', [file], {}, { counts: new Map([[file, 1]]), pages: [page(file, 1)] })).toEqual([])
})

it('splits where it was cut, after moving pages', async () => {
  const out = await follow('split-pdf', [await makePdf(3)], ([a]) => ({ counts: new Map([[a, 3]]), pages: [page(a, 3, { splitAfter: true }), page(a, 1), page(a, 2)] }), { every: 1 })
  expect(await Promise.all(out.map(pageWidths))).toEqual([[103], [101, 102]])
})

it('puts a signature and words on the right pages', async () => {
  const sign = await png(paint(20, 10, () => [0, 0, 200]), 'sign.png')
  const box = { x: 10, y: 20, width: 50, height: 10 }
  const [out] = await follow('sign-pdf', [await makePdf(2)], ([file]) => ({
    items: [{ file, page: 2, type: 'text', text: 'Signed today', size: 9, ...box }, { file, page: 1, type: 'picture', picture: new File([sign.bytes], sign.name), ...box }] as ItemMark[],
  }))
  expect(await textOf(out)).toEqual(['one', expect.stringContaining('Signed today')])
  expect((await open(out)).getPage(0).node.Resources()!.toString()).toContain('Image')
})

it('draws pen lines, which have points and no position', async () => {
  const out = await follow('draw-pdf', [await makePdf(1)], ([file]) => ({ items: [{ file, page: 1, type: 'stroke', points: [[10, 10], [50, 60]] } as ItemMark] }), { color: '#ff0000', width: 2, opacity: 100 })
  expect(out).toHaveLength(1)
})

it('gives each file its own times, and typed times to files that were not opened', () => {
  const [a, b] = [new File([], 'a.mp4'), new File([], 'b.mp4')]
  const marks = { ranges: [{ file: a, start: 1, end: 9.999, length: 10, cuts: [2.5, 4], at: 1 }, { file: b, start: 0, end: 0, length: 0, cuts: [], at: 0 }] }
  expect(plan('trim-video', [a], { start: '3', end: '4' }, marks)[0].options).toMatchObject({ start: '1', end: '', cuts: '2.5, 4' })
  expect(plan('trim-video', [b], { start: '3', end: '4' }, marks)[0].options).toEqual({ start: '3', end: '4' })
})
