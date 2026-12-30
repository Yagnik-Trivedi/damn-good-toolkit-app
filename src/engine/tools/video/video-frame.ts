import { CanvasSink } from 'mediabunny'
import { parseTime, VIDEO_INPUTS } from '../../media'
import { rename } from '../../names'
import { choices } from '../../options'
import { type Tool, UserError } from '../../types'
import { withVideo } from '../../videoTool'

export default {
  id: 'video-frame',
  name: 'Save one frame',
  description: 'Save the picture at an exact moment.',
  category: 'video',
  accept: VIDEO_INPUTS,
  mode: 'each',
  options: [
    { key: 'time', label: 'Time', type: 'text', default: '0', placeholder: '1:23.5' },
    { key: 'format', label: 'Save as', type: 'select', default: 'png', choices: choices('png', 'jpg', 'webp') },
  ],
  run: ([file], o) =>
    withVideo(file, async ({ track, duration }) => {
      const time = parseTime(o.time, 0)
      if (time > duration) throw new UserError(`The video is only ${duration.toFixed(1)} seconds long.`)
      const frame = await new CanvasSink(track).getCanvas(Math.max(time, await track.getFirstTimestamp()))
      if (!frame) throw new UserError('There is no picture at that time.')
      const blob = await (frame.canvas as OffscreenCanvas).convertToBlob({ type: `image/${o.format === 'jpg' ? 'jpeg' : o.format}`, quality: 0.95 })
      return [{ name: rename(file.name, o.format, '-frame'), bytes: new Uint8Array(await blob.arrayBuffer()) }]
    }),
} satisfies Tool
