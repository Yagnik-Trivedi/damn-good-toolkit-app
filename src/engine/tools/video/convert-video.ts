import { convertMedia, VIDEO_INPUTS, VIDEO_OUTPUTS } from '../../media'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'convert-video',
  name: 'Convert video',
  description: 'Change videos to MP4, WebM, MOV or MKV.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'format', label: 'Convert to', type: 'select', default: 'mp4', choices: VIDEO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run([file], o, context) {
    return [{ name: rename(file.name, o.format), bytes: await convertMedia(file, o.format, context) }]
  },
} satisfies Tool
