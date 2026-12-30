import { PDFDocument } from 'pdf-lib'
import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import type { Bytes, FileData } from '../src/engine/types'
import { str } from './helpers'
import { makePdf, textOf } from './pdfHelpers'

async function makeForm(): Promise<FileData> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([300, 300])
  const form = doc.getForm()
  const name = form.createTextField('Name')
  name.setMaxLength(10)
  name.addToPage(page, { x: 10, y: 250, width: 200, height: 20 })
  form.createCheckBox('Agree').addToPage(page, { x: 10, y: 200, width: 15, height: 15 })
  const city = form.createDropdown('City')
  city.setOptions(['Surat', 'Rajkot'])
  city.addToPage(page, { x: 10, y: 150, width: 200, height: 20 })
  return { name: 'form.pdf', bytes: (await doc.save()) as Bytes }
}
const fill = async (answers: object, more = {}) => (await runTool('fill-form', [await makeForm()], { answers: JSON.stringify(answers), ...more }))[0]
const read = async (f: FileData) => JSON.parse(str((await runTool('form-data', [f]))[0].bytes))

it('fills every kind of field and reads it back', async () => {
  expect(await read(await fill({ Name: 'Asha', Agree: true, City: 'Surat' }))).toEqual([
    { name: 'Name', type: 'text', value: 'Asha' }, { name: 'Agree', type: 'checkbox', value: true }, { name: 'City', type: 'choice', value: 'Surat', choices: ['Surat', 'Rajkot'] },
  ])
})

it('locks answers into the page', async () => {
  const locked = await fill({ Name: 'Asha' }, { lock: true })
  expect((await textOf(locked))[0]).toContain('Asha')
  await expect(read(locked)).rejects.toThrow('no form fields')
})

it('explains answers that do not fit', async () => {
  await expect(fill({ Nme: 'x' })).rejects.toThrow('no field called "Nme"')
  await expect(fill({ City: 'Paris' })).rejects.toThrow('Surat, Rajkot')
  await expect(fill({ Agree: 'yes' })).rejects.toThrow('true or false')
  await expect(fill({ Name: 'far too long a name' })).rejects.toThrow('only 10 letters')
  await expect(fill({ Name: 'આશા' })).rejects.toThrow('Add text to PDF')
  await expect(runTool('form-data', [await makePdf(1)])).rejects.toThrow('no form fields')
})
