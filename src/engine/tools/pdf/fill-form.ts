import { readField, writeField } from '../../forms'
import { pdfTool } from '../../pdf'
import { UserError } from '../../types'

function parseAnswers(text: string): Record<string, unknown> {
  try {
    const value = JSON.parse(text)
    if (value && typeof value === 'object' && !Array.isArray(value)) return value
  } catch {
    // reported below
  }
  throw new UserError('The answers could not be read. They should look like {"Name": "Asha", "Agree": true}')
}

export default pdfTool({
  id: 'fill-form',
  name: 'Fill in a form',
  description: 'Fill in a PDF form, and lock the answers if you like.',
  options: [
    // The interface builds this from the fields that "form-data" lists.
    { key: 'answers', label: 'Answers', type: 'text', default: '', placeholder: '{"Name": "Asha", "Agree": true}', required: true },
    { key: 'lock', label: 'Lock the answers', type: 'boolean', default: false },
  ],
  apply(doc, o) {
    const form = doc.getForm()
    const fields = new Map(form.getFields().map((f) => [f.getName(), f]))
    if (![...fields.values()].some(readField)) throw new UserError('This PDF has no form fields. Use "Add text to PDF" to write on it.')
    for (const [name, value] of Object.entries(parseAnswers(o.answers))) {
      const field = fields.get(name)
      if (!field) throw new UserError(`This form has no field called "${name}".`)
      writeField(field, value)
    }
    try {
      form.updateFieldAppearances()
    } catch (e) {
      // ponytail: form fields only take Western European letters; "Add text to PDF" handles every script
      throw new UserError('Form fields only accept English and most European letters for now. Use "Add text to PDF" for other scripts.', { cause: e })
    }
    if (o.lock) form.flatten()
  },
})
