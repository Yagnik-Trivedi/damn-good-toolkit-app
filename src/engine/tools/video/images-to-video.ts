import { decode, IMAGE_INPUTS } from '../../codecs'
import { renderVideo, toCanvas, VIDEO_OUTPUTS } from '../../media'
import type { Tool } from '../../types'

export default {
  id: 'images-to-video',
  name: 'Images to video',
  description: 'Turn photos into a slideshow video.',
  category: 'video',
  accept: IMAGE_INPUTS,
  mode: 'all',
  options: [
    { key: 'seconds', label: 'Time per image', type: 'number', default: 2, min: 0.04, max: 60, step: 0.01, unit: 's' },
    { key: 'shape', label: 'Shape', type: 'select', default: 'first', choices: [{ value: 'first', label: 'Same as first image' }, { value: '1920x1080', label: 'Wide (16:9)' }, { value: '1080x1920', label: 'Story (9:16)' }, { value: '1080x1080', label: 'Square' }] },
    { key: 'format', label: 'Save as', type: 'select', default: 'mp4', choices: VIDEO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run(files, o, { progress }) {
    const first = await decode(files[0])
    const k = Math.min(1, 1920 / Math.max(first.width, first.height))
    const [width, height] = o.shape === 'first' ? [first.width * k, first.height * k] : o.shape.split('x').map(Number)
    async function* frames() {
      for (const [i, file] of files.entries()) {
        const image = i ? await decode(file) : first
        yield { image: toCanvas(image), start: i * o.seconds, duration: o.seconds }
        progress((i + 1) / files.length)
      }
    }
    return [{ name: `slideshow.${o.format}`, bytes: await renderVideo(o.format, { width, height }, frames()) }]
  },
} satisfies Tool
