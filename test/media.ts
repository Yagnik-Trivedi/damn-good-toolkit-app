// Video checks for test/browser.html. Video needs a real browser, so these cannot run in Node.
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny'
import { run } from '../src/engine/client'

type Check = (name: string, fn: () => Promise<unknown>) => Promise<void>

const go = async (tool: string, files: File[], options = {}) => {
  const [r] = await run(tool, files, options)
  if (r.error) throw `${r.error} ${r.detail}`
  return r.output.map((f) => new File([f.bytes], f.name))
}

async function inspect(file: File) {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  const [v, a] = [await input.getPrimaryVideoTrack(), await input.getPrimaryAudioTrack()]
  return { seconds: await input.computeDuration(), width: await v?.getDisplayWidth(), height: await v?.getDisplayHeight(), sound: !!a }
}

const near = (a: number, b: number, by = 0.2) => Math.abs(a - b) <= by
function must(ok: unknown, saw: unknown) {
  if (!ok) throw new Error(`saw ${JSON.stringify(saw)}`)
  return true
}

/** Average colour in the middle of an image file. */
async function color(file: File) {
  const b = await createImageBitmap(file)
  const ctx = new OffscreenCanvas(1, 1).getContext('2d')!
  ctx.drawImage(b, b.width / 2 - 2, b.height / 2 - 2, 4, 4, 0, 0, 1, 1)
  const [r, g, bl] = ctx.getImageData(0, 0, 1, 1).data
  return r > 150 && g < 100 ? 'red' : bl > 150 && r < 100 ? 'blue' : `${r},${g},${bl}`
}

function wav(seconds: number) {
  const rate = 48_000
  const v = new DataView(new ArrayBuffer(44 + seconds * rate * 2))
  ;[0x52494646, 36 + seconds * rate * 2, 0x57415645, 0x666d7420, 16, 0x10001, rate, rate * 2, 0x100002, 0x64617461, seconds * rate * 2].forEach((n, i) => v.setUint32(i * 4, n, ![0, 2, 3, 9].includes(i)))
  for (let i = 0; i < seconds * rate; i++) v.setInt16(44 + i * 2, 12_000 * Math.sin(i / 17), true)
  return new File([v], 'tone.wav')
}

const card = async (fill: string) => {
  const c = new OffscreenCanvas(320, 180)
  const ctx = c.getContext('2d')!
  ctx.fillStyle = fill
  ctx.fillRect(0, 0, 320, 180)
  return new File([await c.convertToBlob()], `${fill}.png`)
}

export async function mediaChecks(check: Check) {
  // Two seconds of red, then two of blue, with a steady tone.
  let clip!: File
  await check('make a video with sound', async () => {
    const [silent] = await go('images-to-video', [await card('red'), await card('blue')])
    ;[clip] = await go('add-sound', [silent, wav(1)])
    const i = await inspect(clip)
    return must(near(i.seconds, 4) && i.width === 320 && i.height === 180 && i.sound, i)
  })
  const shape = (name: string, tool: string, options: object, ok: (i: Awaited<ReturnType<typeof inspect>>) => boolean, files = [clip]) =>
    check(name, async () => {
      const i = await inspect((await go(tool, files, options))[0])
      return must(ok(i), i)
    })
  const list = [
    ...['webm', 'mov', 'mkv', 'mp4'].map((format) => () => shape(`convert to ${format}`, 'convert-video', { format }, (i) => near(i.seconds, 4) && i.sound)),
    ...['mp3', 'wav', 'm4a', 'ogg', 'flac'].map((format) => () => shape(`extract ${format}`, 'extract-audio', { format }, (i) => near(i.seconds, 4) && i.sound && !i.width)),
    () => shape('trim', 'trim-video', { start: '1', end: '0:03' }, (i) => near(i.seconds, 2)),
    () => check('trim starts exactly where asked', async () => {
      const [part] = await go('trim-video', [clip], { start: '2.5' })
      const i = await inspect(part)
      return must(near(i.seconds, 1.5) && (await color((await go('video-frame', [part]))[0])) === 'blue', i)
    }),
    () => shape('resize', 'resize-video', { height: '360' }, (i) => i.width === 640 && i.height === 360),
    () => shape('crop', 'crop-video', { x: 50, width: 50 }, (i) => i.width === 160 && i.height === 180),
    () => shape('rotate', 'rotate-video', {}, (i) => i.width === 180 && i.height === 320),
    () => shape('mute', 'mute-video', {}, (i) => !i.sound && near(i.seconds, 4)),
    () => shape('frame rate', 'video-fps', { fps: 12 }, (i) => near(i.seconds, 4)),
    () => shape('remove hidden data', 'clean-video', {}, (i) => near(i.seconds, 4) && i.sound),
    () => shape('double speed', 'video-speed', { speed: 2 }, (i) => near(i.seconds, 2) && i.sound),
    () => shape('volume', 'video-volume', {}, (i) => near(i.seconds, 4) && i.sound),
    () => shape('colours', 'adjust-video', { saturation: 0 }, (i) => near(i.seconds, 4) && i.sound),
    () => shape('watermark', 'watermark-video', { text: '@me' }, (i) => near(i.seconds, 4) && i.sound),
    () => check('erase a mark', async () => {
      const [marked] = await go('watermark-video', [clip], { text: 'XXXX', position: 'center', size: 30, color: '#00ff00', opacity: 100 })
      const [clean] = await go('erase-video-mark', [marked], { x: 10, y: 20, width: 80, height: 60 })
      const saw = await color((await go('video-frame', [clean], { time: '1' }))[0])
      return must(saw === 'red' && (await inspect(clean)).sound, saw)
    }),
    () => shape('join', 'join-videos', {}, (i) => near(i.seconds, 8, 0.4) && i.sound, [clip, clip]),
    () => shape('compress', 'compress-video', { height: '360' }, (i) => near(i.seconds, 4)),
    () => shape('compress audio', 'compress-audio', { mono: true }, (i) => near(i.seconds, 4) && !i.width),
    () => check('compress to a target size', async () => {
      const [f] = await go('compress-video', [clip], { target: 0.5 })
      return must(f.size <= 500_000, f.size)
    }),
    () => check('split', async () => must((await go('split-video', [clip], { seconds: 2 })).length === 2, 'wrong count')),
    () => check('frames by rate', async () => {
      const files = await go('video-frames', [clip], { fps: 2 })
      const colors = await Promise.all(files.map(color))
      return must(colors.join() === 'red,red,red,red,blue,blue,blue,blue', colors)
    }),
    () => check('fixed number of frames', async () => must((await go('video-frames', [clip], { rate: 'count', count: 7, width: 100 })).length === 7, 'wrong count')),
    () => check('one frame', async () => must((await color((await go('video-frame', [clip], { time: '3' }))[0])) === 'blue', 'wrong colour')),
    () => check('reverse', async () => {
      const [back] = await go('reverse-video', [clip])
      const colors = await Promise.all((await go('video-frames', [back], { fps: 1 })).map(color))
      return must(colors.join() === 'blue,blue,red,red', colors)
    }),
    () => check('video to gif to video', async () => {
      const [gif] = await go('video-to-gif', [clip], { fps: 5, width: 100 })
      const i = await inspect((await go('gif-to-video', [gif]))[0])
      return must(near(i.seconds, 4) && i.width === 100, i)
    }),
    () => check('progress is reported', async () => {
      let seen = 0
      await run('watermark-video', [clip], { text: 'x' }, { onProgress: () => seen++ })
      return must(seen > 0, seen)
    }),
    () => check('a video without sound is explained', async () => {
      const [r] = await run('extract-audio', await go('mute-video', [clip]), {})
      return must(/no sound/.test(r.error!), r.error)
    }),
  ]
  // Four at a time, like the app itself.
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (list.length) await list.shift()!()
  }))
}
