import { loadPcm } from '../../audioTool'
import { AUDIO_INPUTS, readPcm, replaceSound, VIDEO_INPUTS } from '../../media'
import { extOf, rename } from '../../names'
import { gain, resample, setChannels } from '../../pcm'
import { type Tool, UserError } from '../../types'
import { videoExt, videoFormat, withVideo } from '../../videoTool'

export default {
  id: 'add-sound',
  name: 'Add or replace sound',
  description: 'Put music or a voice-over on a video.',
  category: 'video',
  accept: [...VIDEO_INPUTS, ...AUDIO_INPUTS],
  mode: 'all',
  options: [
    { key: 'keep', label: 'Keep the original sound underneath', type: 'boolean', default: false },
    { key: 'volume', label: 'New sound volume', type: 'number', default: 100, min: 0, max: 300, unit: '%' },
    { key: 'loop', label: 'Repeat to fill the video', type: 'boolean', default: true },
    videoFormat,
  ],
  async run(files, o, context) {
    const video = files.find((f) => VIDEO_INPUTS.includes(extOf(f.name)))
    const music = files.find((f) => AUDIO_INPUTS.includes(extOf(f.name)))
    if (files.length !== 2 || !video || !music) throw new UserError('Choose one video and one sound file.')
    const sound = gain(await loadPcm(music), o.volume / 100)
    return withVideo(video, async ({ input, duration }) => {
      const old = o.keep ? await readPcm(input) : null
      const under = old?.channels[0]?.length ? resample(setChannels(old, 2), sound.sampleRate) : null
      const top = setChannels(sound, 2)
      const channels = top.channels.map((c, n) => Float32Array.from({ length: Math.round(duration * sound.sampleRate) }, (_, i) => {
        const v = (o.loop ? c[i % c.length] : c[i] ?? 0) + (under?.channels[n][i] ?? 0)
        return Math.max(-1, Math.min(1, v))
      }))
      const format = videoExt(video, o.format)
      return [{ name: rename(video.name, format, '-sound'), bytes: await replaceSound(video, format, { channels, sampleRate: sound.sampleRate }, context) }]
    })
  },
} satisfies Tool
