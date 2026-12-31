import { decode, encode, IMAGE_INPUTS, movie, sameFormat } from './codecs'
import { encodeGif } from './gif'
import { rename } from './names'
import type { OptionDef, OptionValues, Raster, RunContext, Tool } from './types'

const OUTPUT: OptionDef[] = [
  {
    key: 'format', label: 'Save as', type: 'select', default: 'same',
    choices: [{ value: 'same', label: 'Same as original' }, ...['jpg', 'png', 'webp', 'avif'].map((f) => ({ value: f, label: f.toUpperCase() }))],
  },
  { key: 'quality', label: 'Quality', type: 'number', default: 90, min: 1, max: 100 },
]

interface Spec {
  id: string
  name: string
  description: string
  options?: OptionDef[]
  /** Used when the result needs transparency that JPG and BMP cannot store. */
  needsAlpha?: boolean | ((options: OptionValues) => boolean)
  download?: number
  apply(image: Raster, options: OptionValues, context: RunContext): Raster | Promise<Raster>
}

/** Wraps a pixel operation with decoding, saving and the standard output options. */
export const imageTool = ({ id, name, description, options = [], needsAlpha, download, apply }: Spec): Tool => ({
  id, name, description, category: 'image', accept: IMAGE_INPUTS, mode: 'each', ...(download && { download }),
  options: [...options, ...OUTPUT],
  async run([file], o, context) {
    let format = o.format === 'same' ? sameFormat(file.bytes) : o.format
    if ((typeof needsAlpha === 'function' ? needsAlpha(o) : needsAlpha) && ['jpg', 'bmp'].includes(format)) format = 'png'
    const frames = format === 'gif' ? movie(file.bytes) : null
    if (frames) {
      for (const [i, f] of frames.entries()) {
        f.image = await apply(f.image, o, { ...context, progress: (p) => context.progress((i + p) / frames.length) })
        context.progress((i + 1) / frames.length)
      }
      return [{ name: rename(file.name, 'gif', `-${id}`), bytes: encodeGif(frames) }]
    }
    const result = await apply(await decode(file), o, context)
    return [{ name: rename(file.name, format, `-${id}`), bytes: await encode(result, format, o.quality) }]
  },
})
