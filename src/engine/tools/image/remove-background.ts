import { loadModel } from '../../ai'
import { resize } from '../../codecs'
import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { blank, flatten } from '../../raster'
import { UserError } from '../../types'

const SIZE = 1024

export default imageTool({
  id: 'remove-background',
  name: 'Remove background',
  description: 'Cut out people, animals and products, on your own device.',
  download: 44,
  options: [
    { key: 'background', label: 'New background', type: 'select', default: 'none', choices: [{ value: 'none', label: 'Transparent' }, { value: 'color', label: 'Colour' }] },
    { key: 'color', label: 'Colour', type: 'color', default: '#ffffff' },
  ],
  needsAlpha: (o) => o.background === 'none',
  async apply(image, o, { progress }) {
    const model = await loadModel('background-034e2d8.onnx', (p) => progress(p * 0.8))
    const { data } = await resize(flatten(image), SIZE, SIZE)
    const input = new Float32Array(3 * SIZE * SIZE)
    for (let i = 0; i < SIZE * SIZE; i++) for (let c = 0; c < 3; c++) input[c * SIZE * SIZE + i] = data[i * 4 + c] / 255
    const found = await model(input, SIZE)
    if (!found.some((v) => v > 0.5)) throw new UserError('No clear subject was found in this picture.')

    const small = blank(SIZE, SIZE, [0, 0, 0, 255])
    for (let i = 0; i < found.length; i++) small.data[i * 4] = found[i] * 255
    const mask = await resize(small, image.width, image.height)
    const out = { ...image, data: image.data.slice() }
    for (let i = 0; i < out.data.length; i += 4) out.data[i + 3] = (out.data[i + 3] * mask.data[i]) / 255
    return o.background === 'color' ? flatten(out, parseColor(o.color)) : out
  },
})
