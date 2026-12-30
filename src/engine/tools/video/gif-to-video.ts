import { decodeGif } from '../../gif'
import { renderVideo, toCanvas, VIDEO_OUTPUTS } from '../../media'
import { rename } from '../../names'
import { type Tool, UserError } from '../../types'

export default {
  id: 'gif-to-video',
  name: 'GIF to video',
  description: 'Turn a GIF into a much smaller, smoother video.',
  category: 'video',
  accept: ['gif'],
  mode: 'each',
  options: [
    { key: 'format', label: 'Save as', type: 'select', default: 'mp4', choices: VIDEO_OUTPUTS.map((f) => ({ value: f, label: f.toUpperCase() })) },
  ],
  async run([file], o) {
    const [first] = decodeGif(file.bytes)
    if (!first) throw new UserError(`${file.name} has no frames.`)
    async function* frames() {
      let start = 0
      for (const { image, delay } of decodeGif(file.bytes)) {
        yield { image: toCanvas(image), start, duration: delay / 1000 }
        start += delay / 1000
      }
    }
    return [{ name: rename(file.name, o.format), bytes: await renderVideo(o.format, first.image, frames()) }]
  },
} satisfies Tool
