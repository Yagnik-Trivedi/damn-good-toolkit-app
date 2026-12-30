import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { makePdf, open, textOf } from './pdfHelpers'

it('keeps the typed value and removes the field', async () => {
  const doc = await open(await makePdf(1))
  const field = doc.getForm().createTextField('name')
  field.setText('Asha')
  field.addToPage(doc.getPage(0), { x: 5, y: 5, width: 80, height: 20 })
  const [out] = await runTool('flatten-pdf', [{ name: 'a.pdf', bytes: (await doc.save()) as never }])
  expect((await open(out)).getForm().getFields()).toHaveLength(0)
  expect((await textOf(out))[0]).toContain('Asha')
})
