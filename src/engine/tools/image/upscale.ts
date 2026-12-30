import { loadModel } from '../../ai'
import { resize } from '../../codecs'
import { imageTool } from '../../imageTool'
import { flatten } from '../../raster'
import { UserError } from '../../types'
import { double, tileCount } from '../../upscale'

// ponytail: about 1 to 3 seconds per tile on a processor, so this caps the wait; running on the graphics card would raise it
const MAX_TILES = 420

export default imageTool({
  id: 'upscale',
  name: 'Upscale image',
  description: 'Make small pictures larger and sharper, on your own device.',
  download: 8,
  options: [{ key: 'scale', label: 'Size', type: 'select', default: '2', choices: [{ value: '2', label: '2 times' }, { value: '4', label: '4 times' }] }],
  async apply(image, o, { progress }) {
    const { width, height } = image
    const total = tileCount(width, height) + (o.scale === '4' ? tileCount(width * 2, height * 2) : 0)
    if (total > MAX_TILES)
      throw new UserError(`${width} x ${height} is too large to upscale ${o.scale} times. ${o.scale === '4' ? 'Try 2 times, or a smaller picture.' : 'Try a smaller picture.'}`)
    const model = await loadModel('upscale-92a21ac.onnx', (p) => progress(p * 0.1))
    let done = 0
    const tick = () => progress(0.1 + (0.9 * ++done) / total)
    let out = await double(flatten(image), model, tick)
    if (o.scale === '4') out = await double(out, model, tick)
    // The model only knows solid colours, so transparency is enlarged the ordinary way.
    if (image.data.some((v, i) => i % 4 === 3 && v < 255)) {
      const plain = await resize(image, out.width, out.height)
      for (let i = 3; i < out.data.length; i += 4) out.data[i] = plain.data[i]
    }
    return out
  },
})
