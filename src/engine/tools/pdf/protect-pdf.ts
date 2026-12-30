import { rename } from '../../names'
import { qpdf } from '../../qpdf'
import type { Tool } from '../../types'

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
    const bytes = await qpdf(file, ['--encrypt', o.password, o.password, '256', '--'])
    return [{ name: rename(file.name, 'pdf', '-protected'), bytes }]
  },
} satisfies Tool
