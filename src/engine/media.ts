import {
  ALL_FORMATS, type AudioCodec, AudioSample, AudioSampleSink, AudioSampleSource, BlobSource, BufferTarget, canEncodeAudio, CanvasSource, Conversion,
  type ConversionOptions, FlacOutputFormat, getFirstEncodableAudioCodec, getFirstEncodableVideoCodec, Input, type InputVideoTrack, MkvOutputFormat, MovOutputFormat,
  Mp3OutputFormat, Mp4OutputFormat, OggOutputFormat, Output, type OutputFormat, Quality, WavOutputFormat, WebMOutputFormat,
} from 'mediabunny'
import { resample } from './pcm'
import { type Bytes, type FileData, type Raster, type RunContext, UserError } from './types'

export const VIDEO_INPUTS = ['mp4', 'm4v', 'mov', 'webm', 'mkv', 'ts']
export const AUDIO_INPUTS = ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'weba']
export const VIDEO_OUTPUTS = ['mp4', 'webm', 'mov', 'mkv']
export const AUDIO_OUTPUTS = ['mp3', 'wav', 'm4a', 'ogg', 'flac']

const FORMATS: Record<string, () => OutputFormat> = {
  mp4: () => new Mp4OutputFormat({ fastStart: 'in-memory' }),
  mov: () => new MovOutputFormat({ fastStart: 'in-memory' }),
  webm: () => new WebMOutputFormat(),
  mkv: () => new MkvOutputFormat(),
  mp3: () => new Mp3OutputFormat(),
  wav: () => new WavOutputFormat(),
  m4a: () => new Mp4OutputFormat({ fastStart: 'in-memory' }),
  ogg: () => new OggOutputFormat(),
  flac: () => new FlacOutputFormat(),
}

/** Browsers differ in what they can write, so add the missing encoders when a format needs one. */
async function prepareEncoder(format: string) {
  if (format === 'mp3' && !(await canEncodeAudio('mp3'))) (await import('@mediabunny/mp3-encoder')).registerMp3Encoder()
  if (format === 'flac' && !(await canEncodeAudio('flac'))) (await import('@mediabunny/flac-encoder')).registerFlacEncoder()
  if (['m4a', 'mp4', 'mov'].includes(format) && !(await canEncodeAudio('aac'))) (await import('@mediabunny/aac-encoder')).registerAacEncoder()
}

export async function openMedia(file: FileData): Promise<Input> {
  const input = new Input({ source: new BlobSource(file.blob ?? new Blob([file.bytes])), formats: ALL_FORMATS })
  // Reading the tracks finds files that start well but were only partly downloaded.
  const fine = await input.canRead().then(async (ok) => ok && !!(await input.getTracks())).catch(() => false)
  if (!fine) throw new UserError(`${file.name} could not be read. It may be damaged, only partly downloaded, or an unusual type.`)
  return input
}

export async function videoTrack(input: Input, name: string): Promise<InputVideoTrack> {
  const track = await input.getPrimaryVideoTrack()
  if (!track) throw new UserError(`${name} has no video in it.`)
  if (!(await track.canDecode())) throw new UserError(`This browser cannot play the video type in ${name}. Try Chrome or Edge.`)
  return track
}

const COPY = { boundaryTolerance: 0.03 }

/** Puts new sound on a video. The picture is copied as it is when the format allows. */
export async function replaceSound(file: FileData, name: string, pcm: Pcm, { progress }: RunContext): Promise<Bytes> {
  using input = await openMedia(file)
  await prepareEncoder(name)
  pcm = fit(pcm, name)
  const format = FORMATS[name]()
  const output = new Output({ format, target: new BufferTarget() })
  const conversion = await Conversion.init({ input, output, composable: true, showWarnings: false, tracks: 'primary', copy: COPY, audio: { discard: true } })
  if (conversion.discardedTracks.some((t) => t.reason !== 'discarded_by_user')) throw new UserError(`This browser cannot turn ${file.name} into ${name.toUpperCase()}. Try another format.`)
  const audio = await audioSource(format, name, pcm, 160)
  output.addAudioTrack(audio)
  conversion.onProgress = progress
  await output.start()
  await Promise.all([conversion.execute(), addPcm(audio, pcm)])
  await output.finalize()
  return result(output)
}

const result = (output: Output<OutputFormat, BufferTarget>) => new Uint8Array(output.target.buffer!) as Bytes

/** Streams a file through optional changes into a new format. Parts that need no change are copied without quality loss. */
export async function convertMedia(file: FileData, format: string, { progress }: RunContext, options: Omit<ConversionOptions, 'input' | 'output'> = {}): Promise<Bytes> {
  using input = await openMedia(file)
  await prepareEncoder(format)
  // ponytail: the result is held in memory, so about 2 GB is the limit; stream to disk if people need more
  const output = new Output({ format: FORMATS[format](), target: new BufferTarget() })
  const audioOnly = AUDIO_OUTPUTS.includes(format)
  const sound = audioOnly && (await input.getPrimaryAudioTrack())
  if (audioOnly && !(sound && (await sound.computeDuration()))) throw new UserError(`${file.name} has no sound in it.`)
  // Cuts are exact. Otherwise a cut could start seconds early and keep footage the user meant to remove.
  const conversion = await Conversion.init({ showWarnings: false, tracks: 'primary', copy: COPY, ...options, ...(audioOnly && { video: { discard: true } }), input, output })
  const lost = conversion.discardedTracks.filter((t) => t.reason !== 'discarded_by_user')
  if (!conversion.isValid || lost.length) throw new UserError(`This browser cannot turn ${file.name} into ${format.toUpperCase()}. Try another format.`, { cause: lost.map((t) => t.reason) })
  conversion.onProgress = progress
  await conversion.execute()
  return result(output)
}

/** Uncompressed sound: one array of samples per channel. */
export interface Pcm {
  channels: Float32Array<ArrayBuffer>[]
  sampleRate: number
}

export const secondsOf = (pcm: Pcm) => (pcm.channels[0]?.length ?? 0) / pcm.sampleRate

// ponytail: whole track in memory, about 1.3 GB per stereo hour; process in chunks if people edit very long recordings
export async function readPcm(input: Input, start = 0, end = Infinity): Promise<Pcm | null> {
  const track = await input.getPrimaryAudioTrack()
  if (!track) return null
  if (!(await track.canDecode())) throw new UserError('This browser cannot read this type of sound.')
  const rate = await track.getSampleRate()
  const count = await track.getNumberOfChannels()
  const length = Math.max(0, Math.round((Math.min(end, await track.computeDuration()) - start) * rate))
  const channels = Array.from({ length: count }, () => new Float32Array(length))
  for await (const sample of new AudioSampleSink(track).samples(start, end)) {
    // Placing by time keeps sound in sync when a track starts late or has gaps.
    const at = Math.round((sample.timestamp - start) * rate)
    const plane = new Float32Array(sample.numberOfFrames)
    for (let c = 0; c < count; c++) {
      sample.copyTo(plane, { planeIndex: c, format: 'f32-planar' })
      const from = Math.max(0, -at)
      const to = Math.min(plane.length, length - at)
      if (to > from) channels[c].set(plane.subarray(from, to), at + from)
    }
    sample.close()
  }
  return { channels, sampleRate: rate }
}

/** Most sound formats stop at 48,000 samples a second. */
const fit = (pcm: Pcm, name: string) => (pcm.sampleRate > 48_000 && !['wav', 'flac'].includes(name) ? resample(pcm, 48_000) : pcm)

async function addPcm(source: AudioSampleSource, { channels, sampleRate }: Pcm) {
  const block = sampleRate // one second at a time
  for (let i = 0; i < channels[0].length; i += block) {
    const size = Math.min(block, channels[0].length - i)
    const data = new Float32Array(size * channels.length)
    channels.forEach((c, n) => data.set(c.subarray(i, i + size), n * size))
    const sample = new AudioSample({ data, format: 'f32-planar', numberOfChannels: channels.length, sampleRate, timestamp: i / sampleRate })
    await source.add(sample)
    sample.close()
  }
  source.close()
}

async function audioSource(format: OutputFormat, name: string, pcm: Pcm, kbps: number): Promise<AudioSampleSource> {
  const numberOfChannels = pcm.channels.length
  const { sampleRate } = pcm
  const wanted: AudioCodec[] = name === 'wav' ? ['pcm-s16'] : format.getSupportedAudioCodecs().filter((c) => !c.startsWith('pcm'))
  const codec = name === 'wav' ? 'pcm-s16' : await getFirstEncodableAudioCodec(wanted, { numberOfChannels, sampleRate })
  if (!codec) throw new UserError(`This browser cannot save sound as ${name.toUpperCase()}. Try WAV.`)
  return new AudioSampleSource({ codec, ...(/^(pcm|flac)/.test(codec) ? {} : { quality: new Quality({ bitrate: kbps * 1000 }) }) })
}

export async function writePcm(pcm: Pcm, name: string, kbps = 192): Promise<Bytes> {
  if (!pcm.channels[0]?.length) throw new UserError('Nothing would be left of this sound.')
  pcm = fit(pcm, name)
  await prepareEncoder(name)
  const format = FORMATS[name]()
  const output = new Output({ format, target: new BufferTarget() })
  const source = await audioSource(format, name, pcm, kbps)
  output.addAudioTrack(source)
  await output.start()
  await addPcm(source, pcm)
  await output.finalize()
  return result(output)
}

export function toCanvas({ width, height, data }: Raster): OffscreenCanvas {
  const canvas = new OffscreenCanvas(width, height)
  canvas.getContext('2d')!.putImageData(new ImageData(data, width, height), 0, 0)
  return canvas
}

export interface VideoFrame {
  image: CanvasImageSource
  start: number
  duration: number
}

/** Builds a new video from drawn frames and optional sound. */
export async function renderVideo(name: string, size: { width: number; height: number }, frames: AsyncIterable<VideoFrame>, pcm?: Pcm | null): Promise<Bytes> {
  if (pcm) pcm = fit(pcm, name)
  // Most video encoders only accept even sizes.
  const width = Math.max(2, Math.round(size.width / 2) * 2)
  const height = Math.max(2, Math.round(size.height / 2) * 2)
  await prepareEncoder(name)
  const format = FORMATS[name]()
  const codec = await getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(), { width, height })
  if (!codec) throw new UserError(`This browser cannot make a ${width} x ${height} ${name.toUpperCase()} video.`)
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { alpha: false })!
  const output = new Output({ format, target: new BufferTarget() })
  const video = new CanvasSource(canvas, { codec, quality: new Quality('high') })
  output.addVideoTrack(video)
  const audio = pcm?.channels[0]?.length ? await audioSource(format, name, pcm, 160) : null
  if (audio) output.addAudioTrack(audio)
  await output.start()
  const draw = async () => {
    for await (const f of frames) {
      ctx.fillRect(0, 0, width, height)
      const w = (f.image as OffscreenCanvas).width
      const h = (f.image as OffscreenCanvas).height
      const k = Math.min(width / w, height / h)
      ctx.drawImage(f.image, (width - w * k) / 2, (height - h * k) / 2, w * k, h * k)
      await video.add(f.start, f.duration)
    }
    video.close()
  }
  await Promise.all([draw(), audio && addPcm(audio, pcm!)])
  await output.finalize()
  return result(output)
}

/** "1:02:03.5", "2:03" or "3.5" -> seconds */
export function parseTime(text: string, fallback: number): number {
  if (!text.trim()) return fallback
  if (!/^\s*(\d+:){0,2}\d+(\.\d+)?\s*$/.test(text)) throw new UserError(`"${text.slice(0, 40)}" is not a time. Use seconds or minutes:seconds, like 12.5 or 1:30`)
  return text.split(':').reduce((total, part) => total * 60 + Number(part), 0)
}

export function parseSpan(o: { start: string; end: string }, duration = Infinity): { start: number; end: number } {
  const start = parseTime(o.start, 0)
  const end = Math.min(duration, parseTime(o.end, duration))
  if (start >= duration) throw new UserError('The start is after the end of the file.')
  if (end <= start) throw new UserError('The end must be after the start.')
  return { start, end }
}

/** "0:30, 1:15" -> the parts between those times. */
export function parseCuts(text: string, duration: number): { start: number; end: number }[] {
  const times = text.split(',').filter((t) => t.trim()).map((t) => parseTime(t, 0)).sort((a, b) => a - b)
  for (const t of times) if (t <= 0 || t >= duration) throw new UserError(`${t} seconds is not inside this file, which is ${duration.toFixed(1)} seconds long.`)
  const edges = [0, ...new Set(times), duration]
  return edges.slice(1).map((end, i) => ({ start: edges[i], end }))
}

export const cutsOption = { key: 'cuts', label: 'Or cut at these times', type: 'text' as const, default: '', placeholder: '0:30, 1:15' }

export const timeOptions = [
  { key: 'start', label: 'Start', type: 'text' as const, default: '', placeholder: '0:00' },
  { key: 'end', label: 'End', type: 'text' as const, default: '', placeholder: 'End of file' },
]
