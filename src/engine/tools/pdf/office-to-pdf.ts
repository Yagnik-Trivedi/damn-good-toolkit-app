import { rename } from '../../names'
import { callServer } from '../../server'
import { type Tool, UserError } from '../../types'

export default {
  id: 'office-to-pdf',
  name: 'Office to PDF',
  description: 'Turn Word, Excel, PowerPoint and OpenDocument files into PDF.',
  category: 'pdf',
  server: true,
  accept: ['doc', 'docx', 'odt', 'rtf', 'xls', 'xlsx', 'ods', 'csv', 'ppt', 'pptx', 'odp'],
  mode: 'each',
  options: [],
  async run([file]) {
    if (file.bytes.length > 50_000_000) throw new UserError(`${file.name} is larger than 50 MB, which is the most our converter takes.`)
    const response = await callServer(`office?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file.bytes })
    return [{ name: rename(file.name, 'pdf'), bytes: new Uint8Array(await response.arrayBuffer()) }]
  },
} satisfies Tool
