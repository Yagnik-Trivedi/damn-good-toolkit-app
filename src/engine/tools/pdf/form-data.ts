import { readField } from '../../forms'
import { rename } from '../../names'
import { loadPdf } from '../../pdf'
import { toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

export default {
  id: 'form-data',
  name: 'Get form answers',
  description: 'List every field in a PDF form with its current answer.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [],
  async run([file]) {
    const fields = (await loadPdf(file)).getForm().getFields().map(readField).filter((f) => f !== null)
    if (!fields.length) throw new UserError(`${file.name} has no form fields. Use "Add text to PDF" to write on it.`)
    return [{ name: rename(file.name, 'json', '-form'), bytes: toBytes(JSON.stringify(fields, null, 2) + '\n') }]
  },
} satisfies Tool
