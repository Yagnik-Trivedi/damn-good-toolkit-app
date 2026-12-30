import { loadPcm, SOUND_INPUTS } from '../../audioTool'
import { AUDIO_OUTPUTS, type Pcm, writePcm } from '../../media'
import { join } from '../../pcm'
import type { Tool } from '../../types'

export default {
  id: 'join-audio',
  name: 'Join audio',
  description: 'Put recordings or songs one after another.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'all',
  options: [
    { key: 'gap', label: 'Pause between', type: 'number', default: 0, min: 0, max: 30, step: 0.1, unit: 's' },
    { key: 'format', label: 'Save as', type: 'select', default: 'mp3', choices: AUDIO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run(files, o, { progress }) {
    const parts: Pcm[] = []
    for (const file of files) {
      parts.push(await loadPcm(file))
      progress((parts.length / files.length) * 0.8)
    }
    return [{ name: `joined.${o.format}`, bytes: await writePcm(join(parts, o.gap), o.format) }]
  },
} satisfies Tool
