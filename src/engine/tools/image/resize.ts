import { resize } from '../../codecs'
import { imageTool } from '../../imageTool'

export default imageTool({
  id: 'resize',
  name: 'Resize image',
  description: 'Change size by pixels, percentage or longest side.',
  options: [
    { key: 'by', label: 'Resize by', type: 'select', default: 'longest', choices: [{ value: 'longest', label: 'Longest side' }, { value: 'percent', label: 'Percentage' }, { value: 'exact', label: 'Exact width and height' }] },
    { key: 'longest', label: 'Longest side', type: 'number', default: 1920, min: 1, max: 20000, unit: 'px' },
    { key: 'percent', label: 'Percentage', type: 'number', default: 50, min: 1, max: 400, unit: '%' },
    { key: 'width', label: 'Width (0 = automatic)', type: 'number', default: 0, min: 0, max: 20000, unit: 'px' },
    { key: 'height', label: 'Height (0 = automatic)', type: 'number', default: 0, min: 0, max: 20000, unit: 'px' },
    { key: 'enlarge', label: 'Allow enlarging', type: 'boolean', default: false },
  ],
  apply(image, o) {
    const { width: w, height: h } = image
    if (o.by === 'exact' && (o.width || o.height)) return resize(image, o.width || (w * o.height) / h, o.height || (h * o.width) / w)
    if (o.by === 'exact') return image
    let k = o.by === 'percent' ? o.percent / 100 : o.longest / Math.max(w, h)
    if (o.by === 'longest' && !o.enlarge) k = Math.min(k, 1)
    return resize(image, w * k, h * k)
  },
})
