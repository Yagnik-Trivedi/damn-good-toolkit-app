import { AudioSample } from 'mediabunny'
import { gain } from '../../pcm'
import { videoTool } from '../../videoTool'

/** Changes one short piece of sound. The picture is copied as it is. */
function louder(sample: AudioSample, factor: number): AudioSample {
  const { numberOfFrames: size, numberOfChannels, sampleRate, timestamp } = sample
  const channels = Array.from({ length: numberOfChannels }, (_, planeIndex) => {
    const plane = new Float32Array(size)
    sample.copyTo(plane, { planeIndex, format: 'f32-planar' })
    return plane
  })
  const data = new Float32Array(size * numberOfChannels)
  gain({ channels, sampleRate }, factor).channels.forEach((c, n) => data.set(c, n * size))
  return new AudioSample({ data, format: 'f32-planar', numberOfChannels, sampleRate, timestamp })
}

export default videoTool({
  id: 'video-volume',
  name: 'Change video volume',
  description: 'Make a video louder or quieter.',
  options: [
    { key: 'volume', label: 'Volume', type: 'number', default: 150, min: 0, max: 500, unit: '%' },
  ],
  plan: (o) => ({ audio: { process: (sample) => louder(sample, o.volume / 100) } }),
})
