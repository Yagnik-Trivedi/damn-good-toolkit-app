import { loadModel } from '../../ai'
import { decode, encode, encodeCanvas, encodeMovie, movie, MOVING, resize, sameFormat } from '../../codecs'
import { imageTool } from '../../imageTool'
import { rename } from '../../names'
import { flatten, solid } from '../../raster'
import { type OptionValues, type Raster, type Tool, UserError } from '../../types'
import { crisp, enlarge, tileCount, WrongPicture } from '../../upscale'

/** How many tiles "Best for each picture" spends on a whole batch: under half a minute on most devices. */
const budget = () => (self.crossOriginIsolated ? 80 : 40)
/** The largest picture the device can hold. Browsers stop at 16384 x 16384. */
const room = () => (/Android|iPhone|iPad/.test(navigator.userAgent) ? 100e6 : ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 ? 130e6 : 16384 ** 2)

const ai = imageTool({
  id: 'upscale',
  name: 'Upscale image',
  description: 'Make small pictures larger and sharper, on your own device.',
  download: 5,
  options: [
    { key: 'scale', label: 'Size', type: 'select', default: '2', choices: [{ value: '2', label: '2 times' }, { value: '4', label: '4 times' }] },
    { key: 'method', label: 'Method', type: 'select', default: 'auto', choices: [{ value: 'auto', label: 'Best for each picture' }, { value: 'quick', label: 'Quick' }, { value: 'ai', label: 'AI detail, slower' }] },
  ],
  async apply(image, o, { progress }) {
    const model = await loadModel('upscale-c6a9717.onnx', (p) => progress(p * 0.05), 4)
    const total = tileCount(image.width, image.height)
    let done = 0
    const out = await enlarge(flatten(image), o.scale === '4' ? 4 : 2, model, () => progress(0.05 + (0.95 * ++done) / total))
    // The model only knows solid colours, so transparency is enlarged the ordinary way.
    if (!solid(image)) {
      const plain = await resize(image, out.width, out.height)
      for (let i = 3; i < out.data.length; i += 4) out.data[i] = plain.data[i]
    }
    return out
  },
})

/** The browser enlarges the picture. Seconds instead of minutes, and it can handle very large photos. */
async function quick(image: Raster, o: OptionValues, format: string) {
  const { width, height } = image
  const scale = Math.min(Number(o.scale), Math.sqrt(room() / (width * height)), 65_000 / Math.max(width, height))
  if (scale < 1.1) throw new UserError(`This picture is already ${width} x ${height}. That is as large as this device can make.`)
  crisp(image)
  const small = new OffscreenCanvas(width, height)
  small.getContext('2d')!.putImageData(new ImageData(image.data, width, height), 0, 0)
  const canvas = new OffscreenCanvas(Math.floor(width * scale), Math.floor(height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new UserError('This device does not have enough memory for a picture this large.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, canvas.width, canvas.height)
  small.width = small.height = 1 // gives the memory back now
  const bytes = ['jpg', 'png', 'webp'].includes(format)
    ? await encodeCanvas(canvas, format, o.quality).catch((e) => { throw new UserError('This device does not have enough memory for a picture this large. Try 2 times, or JPG.', { cause: e }) })
    : await encode(ctx.getImageData(0, 0, canvas.width, canvas.height) as Raster, format, o.quality)
  return { bytes, scale }
}

export default {
  ...ai,
  async run([file], o, context) {
    const format = o.format === 'same' ? sameFormat(file.bytes) : o.format
    const frames = MOVING.includes(format) ? await movie(file.bytes) : null
    const image = frames ? frames[0].image : await decode(file)
    const count = frames?.length ?? 1
    const tiles = tileCount(image.width, image.height) * count
    const many = context.batch ?? 1
    let failed = false
    if (image.width * image.height * count * Number(o.scale) ** 2 > room() && frames) throw new UserError('This moving picture is too long to make larger on this device.')
    if (o.method === 'ai' || (format === 'gif' && !frames) || (o.method === 'auto' && tiles * many <= budget())) {
      if (image.width * image.height * Number(o.scale) ** 2 > Math.min(room(), 200e6)) throw new UserError(`${image.width} x ${image.height} is too large for the AI method. Choose "Quick".`)
      try {
        return (await ai.run([file], o, context)).map((f) => ({ ...f, note: 'AI made the edges crisper.' }))
      } catch (e) {
        if (!(e instanceof WrongPicture) || (format === 'gif' && !frames)) throw e
        failed = true
      }
    }
    if (frames) {
      for (const [i, f] of frames.entries()) {
        f.image = await resize(f.image, f.image.width * Number(o.scale), f.image.height * Number(o.scale))
        context.progress(((i + 1) / count) * 0.5)
      }
      return [{ name: rename(file.name, format, '-upscale'), bytes: await encodeMovie(frames, format, o.quality, (p) => context.progress(0.5 + p / 2)), note: 'We used the quick method, because the picture moves.' }]
    }
    const { bytes, scale } = await quick(image, o, format)
    const note = [
      failed ? 'The AI does not work properly on this device, so we used the quick method.' : o.method === 'auto' && `We used the quick method, because AI would take too long on ${many > 1 ? 'this many pictures' : 'a picture this large'}. You can choose AI in Options.`,
      scale < Number(o.scale) && `It is ${scale.toFixed(1)} times larger, not ${o.scale}, because that is the most this device can hold.`,
    ].filter(Boolean).join(' ')
    return [{ name: rename(file.name, format, '-upscale'), bytes, ...(note && { note }) }]
  },
} satisfies Tool
