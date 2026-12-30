import { IMAGE_INPUTS } from '../../codecs'
import { extOf, stemOf, uniqueNames } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'rename',
  name: 'Bulk rename',
  description: 'Rename many files at once. Use {n} for a number and {name} for the old name.',
  category: 'image',
  accept: [...IMAGE_INPUTS, 'pdf'],
  mode: 'all',
  options: [
    { key: 'pattern', label: 'New name', type: 'text', default: 'photo-{n}', placeholder: 'holiday-{n}', required: true },
    { key: 'start', label: 'Start at', type: 'number', default: 1, min: 0, max: 1_000_000 },
  ],
  async run(files, o) {
    const digits = String(o.start + files.length - 1).length
    const names = files.map((f, i) => {
      const stem = o.pattern.replace(/\{(n|name)\}/g, (_: string, k: string) => (k === 'n' ? String(o.start + i).padStart(digits, '0') : stemOf(f.name)))
      return `${stem.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')}.${extOf(f.name)}`
    })
    return uniqueNames(names).map((name, i) => ({ name, bytes: files[i].bytes }))
  },
} satisfies Tool
