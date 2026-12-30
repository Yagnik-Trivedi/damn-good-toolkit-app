import { AUDIO_OUTPUTS, convertMedia, VIDEO_INPUTS } from '../../media'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'extract-audio',
  name: 'Extract audio',
  description: 'Save the sound of a video as a music file.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'format', label: 'Save as', type: 'select', default: 'mp3', choices: AUDIO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run([file], o, context) {
    return [{ name: rename(file.name, o.format), bytes: await convertMedia(file, o.format, context) }]
  },
} satisfies Tool
