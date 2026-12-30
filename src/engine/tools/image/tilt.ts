import { imageTool } from '../../imageTool'
import { parseColor } from '../../options'
import { blank } from '../../raster'

export default imageTool({
  id: 'tilt',
  name: 'Straighten or tilt',
  description: 'Rotate by any small angle to level a photo.',
  options: [
    { key: 'angle', label: 'Angle', type: 'number', default: 0, min: -45, max: 45, step: 0.1, unit: '°' },
    { key: 'color', label: 'Background', type: 'color', default: '#ffffff' },
  ],
  apply(image, o) {
    if (!o.angle) return image
    const { width: w, height: h, data } = image
    const cos = Math.cos((o.angle * Math.PI) / 180)
    const sin = Math.sin((o.angle * Math.PI) / 180)
    const out = blank(Math.ceil(w * cos + h * Math.abs(sin)), Math.ceil(h * cos + w * Math.abs(sin)), [...parseColor(o.color), 255])
    for (let y = 0; y < out.height; y++)
      for (let x = 0; x < out.width; x++) {
        const dx = x + 0.5 - out.width / 2
        const dy = y + 0.5 - out.height / 2
        const sx = dx * cos + dy * sin + w / 2 - 0.5
        const sy = dy * cos - dx * sin + h / 2 - 0.5
        const x0 = Math.floor(sx)
        const y0 = Math.floor(sy)
        const d = (y * out.width + x) * 4
        const back = [out.data[d], out.data[d + 1], out.data[d + 2]]
        const sum = [0, 0, 0]
        // Blend the four nearest source pixels, using the background outside the image.
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const weight = (i ? sx - x0 : 1 - sx + x0) * (j ? sy - y0 : 1 - sy + y0)
            const inside = x0 + i >= 0 && x0 + i < w && y0 + j >= 0 && y0 + j < h
            const s = ((y0 + j) * w + x0 + i) * 4
            const a = inside ? data[s + 3] / 255 : 0
            for (let c = 0; c < 3; c++) sum[c] += weight * (a * (data[s + c] || 0) + (1 - a) * back[c])
          }
        out.data.set(sum, d)
      }
    return out
  },
})
