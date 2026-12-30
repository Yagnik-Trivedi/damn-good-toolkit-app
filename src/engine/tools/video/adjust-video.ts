import { redrawTool } from '../../videoTool'

export default redrawTool({
  id: 'adjust-video',
  name: 'Adjust video colours',
  description: 'Change brightness, contrast, saturation, or make it black and white.',
  options: [
    { key: 'brightness', label: 'Brightness', type: 'number', default: 100, min: 0, max: 300, unit: '%' },
    { key: 'contrast', label: 'Contrast', type: 'number', default: 100, min: 0, max: 300, unit: '%' },
    { key: 'saturation', label: 'Saturation', type: 'number', default: 100, min: 0, max: 300, unit: '%' },
    { key: 'blur', label: 'Blur', type: 'number', default: 0, min: 0, max: 50, unit: 'px' },
  ],
  async *frames(sink, o, { width, height }) {
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')!
    ctx.filter = `brightness(${o.brightness}%) contrast(${o.contrast}%) saturate(${o.saturation}%) blur(${o.blur}px)`
    for await (const f of sink.canvases()) {
      ctx.drawImage(f.canvas, 0, 0, width, height)
      yield { image: canvas, start: Math.max(0, f.timestamp), duration: f.duration }
    }
  },
  sound: (pcm) => pcm,
})
