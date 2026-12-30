import { Quality } from 'mediabunny'
import { SOUND_INPUTS } from '../../audioTool'
import { convertMedia } from '../../media'
import { extOf, rename } from '../../names'
import type { Tool } from '../../types'

export default {
  id: 'compress-audio',
  name: 'Compress audio',
  description: 'Make sound files smaller for sending or uploading.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'each',
  options: [
    { key: 'kbps', label: 'Quality', type: 'select', default: '64', choices: ['64', '96', '128', '192', '256', '320'].map((v) => ({ value: v, label: `${v} kbps` })) },
    { key: 'mono', label: 'Mono (half the size, good for voice)', type: 'boolean', default: false },
    { key: 'format', label: 'Save as', type: 'select', default: 'mp3', choices: ['mp3', 'm4a', 'ogg'].map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run([file], o, context) {
    const audio = { forceTranscode: true, quality: new Quality({ bitrate: Number(o.kbps) * 1000 }), ...(o.mono && { numberOfChannels: 1 }) }
    const bytes = await convertMedia(file, o.format, context, { audio })
    if (extOf(file.name) === o.format && bytes.length >= (file.blob?.size ?? file.bytes.length)) return [{ name: file.name, bytes: file.blob ? new Uint8Array(await file.blob.arrayBuffer()) : file.bytes }]
    return [{ name: rename(file.name, o.format, '-compressed'), bytes }]
  },
} satisfies Tool
