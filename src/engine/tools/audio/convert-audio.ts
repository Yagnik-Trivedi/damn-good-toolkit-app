import { Quality } from 'mediabunny'
import { SOUND_INPUTS } from '../../audioTool'
import { AUDIO_OUTPUTS, convertMedia } from '../../media'
import { rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'convert-audio',
  name: 'Convert audio',
  description: 'Change sound files to MP3, WAV, M4A, OGG or FLAC.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'each',
  options: [
    { key: 'format', label: 'Convert to', type: 'select', default: 'mp3', choices: AUDIO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
    { key: 'kbps', label: 'Quality', type: 'select', default: '192', choices: ['64', '96', '128', '192', '256', '320'].map((v) => ({ value: v, label: `${v} kbps` })) },
  ],
  async run([file], o, context) {
    const options = { audio: { ...(!['wav', 'flac'].includes(o.format) && { quality: new Quality({ bitrate: Number(o.kbps) * 1000 }) }) } }
    return [{ name: rename(file.name, o.format), bytes: await convertMedia(file, o.format, context, options) }]
  },
} satisfies Tool
