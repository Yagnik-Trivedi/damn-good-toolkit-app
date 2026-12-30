import { AUDIO_INPUTS, AUDIO_OUTPUTS, openMedia, type Pcm, readPcm, VIDEO_INPUTS, writePcm } from './media'
import { extOf, rename } from './names'
import { type FileData, type OptionDef, type OptionValues, type Tool, UserError } from './types'

/** Audio tools also accept videos and use their sound. */
export const SOUND_INPUTS = [...AUDIO_INPUTS, ...VIDEO_INPUTS]

export const audioFormat: OptionDef = {
  key: 'format', label: 'Save as', type: 'select', default: 'same',
  choices: [{ value: 'same', label: 'Same as original' }, ...AUDIO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() }))],
}

export function audioExt(file: FileData, choice: string): string {
  if (choice !== 'same') return choice
  const ext = extOf(file.name)
  return AUDIO_OUTPUTS.includes(ext) ? ext : ['aac', 'mp4', 'mov', 'm4v'].includes(ext) ? 'm4a' : ['oga', 'opus', 'weba', 'webm'].includes(ext) ? 'ogg' : 'mp3'
}

export async function loadPcm(file: FileData): Promise<Pcm> {
  using input = await openMedia(file)
  const pcm = await readPcm(input)
  if (!pcm?.channels[0]?.length) throw new UserError(`${file.name} has no sound in it.`)
  return pcm
}

interface Spec {
  id: string
  name: string
  description: string
  options?: OptionDef[]
  apply(pcm: Pcm, options: OptionValues): Pcm
}

/** Wraps a change to uncompressed sound with reading, saving and the format choice. */
export const audioTool = ({ id, name, description, options = [], apply }: Spec): Tool => ({
  id, name, description, category: 'audio', accept: SOUND_INPUTS, mode: 'each', options: [...options, audioFormat],
  async run([file], o) {
    const format = audioExt(file, o.format)
    return [{ name: rename(file.name, format, `-${id.replace(/-?audio-?/, '')}`), bytes: await writePcm(apply(await loadPcm(file), o), format) }]
  },
})
