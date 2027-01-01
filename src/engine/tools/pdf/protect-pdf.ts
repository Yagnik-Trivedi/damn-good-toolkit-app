import { rename } from '../../names'
import { qpdf } from '../../qpdf'
import { type Tool, UserError } from '../../types'

export default {
  id: 'protect-pdf',
  name: 'Add password',
  description: 'Lock a PDF with strong AES-256 encryption.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'password', label: 'Password', type: 'text', default: '', secret: true, required: true },
  ],
  async run([file], o) {
    if (new TextEncoder().encode(o.password).length > 127) throw new UserError('That password is too long. PDFs allow 127 letters, and fewer with emoji or other alphabets.')
    const bytes = await qpdf(file, ['--encrypt', `--user-password=${o.password}`, `--owner-password=${o.password}`, '--bits=256', '--'])
    return [{ name: rename(file.name, 'pdf', '-protected'), bytes }]
  },
} satisfies Tool
