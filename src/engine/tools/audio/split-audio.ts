import { audioExt, audioFormat, loadPcm, SOUND_INPUTS } from '../../audioTool'
import { cutsOption, parseCuts, secondsOf, writePcm } from '../../media'
import { rename } from '../../names'
import { loudParts, slice } from '../../pcm'
import { type FileData, type Tool, UserError } from '../../types'

export default {
  id: 'split-audio',
  name: 'Split audio',
  description: 'Cut a long recording into equal parts, or at every pause.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'each',
  options: [
    { key: 'by', label: 'Split', type: 'select', default: 'length', choices: [{ value: 'length', label: 'Every few minutes' }, { value: 'silence', label: 'At pauses' }] },
    { key: 'minutes', label: 'Minutes per part', type: 'number', default: 10, min: 0.1, max: 600, step: 0.1, unit: 'min' },
    { key: 'gap', label: 'Pause length', type: 'number', default: 1.5, min: 0.3, max: 30, step: 0.1, unit: 's' },
    cutsOption,
    audioFormat,
  ],
  async run([file], o, { progress }) {
    const format = audioExt(file, o.format)
    const pcm = await loadPcm(file)
    const total = secondsOf(pcm)
    const size = o.minutes * 60
    const parts = o.cuts.trim() ? parseCuts(o.cuts, total).map((p) => [p.start, p.end]) : o.by === 'silence' ? loudParts(pcm, -40, o.gap) : Array.from({ length: Math.ceil(total / size) }, (_, i) => [i * size, Math.min(total, (i + 1) * size)])
    const digits = String(parts.length).length
    const out: FileData[] = []
    for (const [a, b] of parts) {
      out.push({ name: rename(file.name, format, `-${String(out.length + 1).padStart(digits, '0')}`), bytes: await writePcm(slice(pcm, a, b), format) })
      progress(out.length / parts.length)
    }
    if (!out.length) throw new UserError('No sound was found to split.')
    return out
  },
} satisfies Tool
