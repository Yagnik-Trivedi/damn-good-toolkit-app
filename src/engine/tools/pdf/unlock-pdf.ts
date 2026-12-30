import { rename } from '../../names'
import { qpdf } from '../../qpdf'
import type { Tool } from '../../types'

export default {
  id: 'unlock-pdf',
  name: 'Remove password',
  description: 'Save an unlocked copy of a PDF when you know its password.',
  category: 'pdf',
  accept: ['pdf'],
  mode: 'each',
  options: [
    { key: 'password', label: 'Password', type: 'text', default: '', secret: true },
  ],
  async run([file], o) {
    const bytes = await qpdf(file, [`--password=${o.password}`, '--decrypt'])
    return [{ name: rename(file.name, 'pdf', '-unlocked'), bytes }]
  },
} satisfies Tool
