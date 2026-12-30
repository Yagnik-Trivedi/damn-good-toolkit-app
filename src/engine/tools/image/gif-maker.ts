import { decode, IMAGE_INPUTS, resize } from '../../codecs'
import { encodeGif, type GifFrame } from '../../gif'
import { blank, paste } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'gif-maker',
  name: 'Images to GIF',
  description: 'Turn a set of images into an animated GIF.',
  category: 'image',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    { key: 'delay', label: 'Time per image', type: 'number', default: 500, min: 20, max: 10_000, unit: 'ms' },
    { key: 'width', label: 'Largest width', type: 'number', default: 640, min: 16, max: 2000, unit: 'px' },
    { key: 'loop', label: 'Repeat forever', type: 'boolean', default: true },
  ],
  async run(files, o) {
    const frames: GifFrame[] = []
    let [width, height] = [0, 0]
    for (const file of files) {
      const image = await decode(file)
      // The first image sets the size. Others are fitted inside it.
      if (!width) {
        width = Math.min(o.width, image.width)
        height = Math.max(1, Math.round((image.height * width) / image.width))
      }
      const k = Math.min(width / image.width, height / image.height)
      const fit = await resize(image, image.width * k, image.height * k)
      const frame = blank(width, height, [255, 255, 255, 255])
      frames.push({ image: paste(frame, fit, (width - fit.width) >> 1, (height - fit.height) >> 1), delay: o.delay })
    }
    return [{ name: 'animation.gif', bytes: encodeGif(frames, o.loop) }]
  },
} satisfies Tool
