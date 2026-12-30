import { loadPcm, SOUND_INPUTS } from '../../audioTool'
import { encode } from '../../codecs'
import { rename } from '../../names'
import { parseColor } from '../../options'
import { peak, setChannels } from '../../pcm'
import { blank, paste } from '../../raster'
import type { Tool } from '../../types'

export default {
  id: 'waveform-image',
  name: 'Waveform image',
  description: 'Draw the sound as a picture for covers and posts.',
  category: 'audio',
  accept: SOUND_INPUTS,
  mode: 'each',
  options: [
    { key: 'width', label: 'Width', type: 'number', default: 1600, min: 100, max: 8000, unit: 'px' },
    { key: 'height', label: 'Height', type: 'number', default: 400, min: 50, max: 4000, unit: 'px' },
    { key: 'color', label: 'Colour', type: 'color', default: '#ff5a36' },
  ],
  async run([file], o) {
    const pcm = setChannels(await loadPcm(file), 1)
    const samples = pcm.channels[0]
    const top = peak(pcm) || 1
    const image = blank(o.width, o.height)
    const color = [...parseColor(o.color), 255]
    const [bar, gap] = [4, 2]
    const bars = Math.floor(o.width / (bar + gap))
    for (let b = 0; b < bars; b++) {
      let max = 0
      for (let i = Math.floor((b * samples.length) / bars); i < ((b + 1) * samples.length) / bars; i++) max = Math.max(max, Math.abs(samples[i] ?? 0))
      const h = Math.max(2, Math.round((max / top) * o.height))
      paste(image, blank(bar, h, color), b * (bar + gap), (o.height - h) >> 1)
    }
    return [{ name: rename(file.name, 'png', '-waveform'), bytes: await encode(image, 'png') }]
  },
} satisfies Tool
