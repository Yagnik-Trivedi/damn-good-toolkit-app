import { CanvasSink, type ConversionOptions } from 'mediabunny'
import { convertMedia, openMedia, type Pcm, readPcm, renderVideo, VIDEO_INPUTS, VIDEO_OUTPUTS, type VideoFrame, videoTrack } from './media'
import { extOf, rename } from './names'
import type { FileData, OptionDef, OptionValues, Tool } from './types'

export const videoFormat: OptionDef = {
  key: 'format', label: 'Save as', type: 'select', default: 'same',
  choices: [{ value: 'same', label: 'Same as original' }, ...VIDEO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() }))],
}

export function videoExt(file: FileData, choice: string): string {
  if (choice !== 'same') return choice
  return VIDEO_OUTPUTS.includes(extOf(file.name)) ? extOf(file.name) : 'mp4'
}

export interface Size {
  width: number
  height: number
  /** Length of the picture. Sound often runs a fraction longer. */
  duration: number
}

/** Runs work with the open video, then closes it. */
export async function withVideo<T>(file: FileData, work: (v: Size & { input: Awaited<ReturnType<typeof openMedia>>; track: Awaited<ReturnType<typeof videoTrack>> }) => Promise<T>): Promise<T> {
  using input = await openMedia(file)
  const track = await videoTrack(input, file.name)
  // The await matters: without it the file closes before the work is done.
  return await work({ input, track, width: await track.getDisplayWidth(), height: await track.getDisplayHeight(), duration: await track.computeDuration() })
}

interface Spec {
  id: string
  name: string
  description: string
  options?: OptionDef[]
  /** Settings for the streaming converter. */
  plan(options: OptionValues, size: Size): Omit<ConversionOptions, 'input' | 'output'>
}

/** Wraps a change the streaming converter can make by itself. Fast, and works on long videos. */
export const videoTool = ({ id, name, description, options = [], plan }: Spec): Tool => ({
  id, name, description, category: 'video', accept: VIDEO_INPUTS, mode: 'each', options: [...options, videoFormat],
  async run([file], o, context) {
    const format = videoExt(file, o.format)
    const settings = await withVideo(file, async (v) => plan(o, v))
    return [{ name: rename(file.name, format, `-${id.replace(/-?video-?/, '')}`), bytes: await convertMedia(file, format, context, settings) }]
  },
})

/** Wraps a change that redraws every frame on a new timeline. */
export const redrawTool = ({ id, name, description, options = [], frames, sound }: Omit<Spec, 'plan'> & {
  frames(sink: CanvasSink, options: OptionValues, size: Size): AsyncIterable<VideoFrame>
  sound(pcm: Pcm, options: OptionValues): Pcm | null
}): Tool => ({
  id, name, description, category: 'video', accept: VIDEO_INPUTS, mode: 'each', options: [...options, videoFormat],
  run: ([file], o, { progress }) =>
    withVideo(file, async ({ input, track, ...size }) => {
      const format = videoExt(file, o.format)
      const pcm = await readPcm(input)
      async function* counted() {
        let shown = 0
        for await (const f of frames(new CanvasSink(track, { poolSize: 2 }), o, size)) {
          yield f
          progress((shown += f.duration) / size.duration)
        }
      }
      const bytes = await renderVideo(format, size, counted(), pcm?.channels[0]?.length ? sound(pcm, o) : null)
      return [{ name: rename(file.name, format, `-${id.replace(/-?video-?/, '')}`), bytes }]
    }),
})
