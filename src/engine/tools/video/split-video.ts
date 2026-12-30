import { convertMedia, VIDEO_INPUTS } from '../../media'
import { rename } from '../../names'
import type { FileData, Tool } from '../../types'
import { videoExt, videoFormat, withVideo } from '../../videoTool'

export default {
  id: 'split-video',
  name: 'Split video',
  description: 'Cut a long video into equal parts, such as 30-second status clips.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'seconds', label: 'Seconds per part', type: 'number', default: 30, min: 1, max: 36000, unit: 's' },
    videoFormat,
  ],
  async run([file], o, { progress }) {
    const format = videoExt(file, o.format)
    const { duration } = await withVideo(file, async (v) => v)
    const count = Math.max(1, Math.ceil(duration / o.seconds - 0.01))
    const out: FileData[] = []
    for (let i = 0; i < count; i++) {
      const trim = { start: i * o.seconds, end: Math.min(duration, (i + 1) * o.seconds) }
      const bytes = await convertMedia(file, format, { progress: (p) => progress((i + p) / count) }, { trim })
      out.push({ name: rename(file.name, format, `-${String(i + 1).padStart(String(count).length, '0')}`), bytes })
    }
    return out
  },
} satisfies Tool
