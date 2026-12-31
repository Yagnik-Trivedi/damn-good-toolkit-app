// Says what a tool did, in everyday words, and how long is left.
type Values = Record<string, any>
type Say = string | ((o: Values) => string)

const turned = (o: Values) => (Number(o.angle) === 180 ? 'It is now upside down from how it was.' : `It is turned a quarter to the ${Number(o.angle) === 270 ? 'left' : 'right'}.`)
const louder = (o: Values) => (o.volume > 100 ? 'It plays louder now.' : o.volume < 100 ? 'It plays quieter now.' : 'The loudness is the same.')
const faster = (o: Values) => (o.speed > 1 ? 'It plays faster, so it ends sooner.' : o.speed < 1 ? 'It plays slower, so it lasts longer.' : 'The speed is the same.')

export const DID: Record<string, Say> = {
  // Images
  'convert': 'It is the same picture in another kind of file.',
  'compress': 'It looks almost the same, but takes less space. Good for email, WhatsApp and forms.',
  'resize': 'It is the same picture at another size.',
  'crop': 'Only the part inside your box is left. The rest is gone.',
  'crop-ratio': 'The edges were cut so it fits the shape you chose.',
  'rotate': turned,
  'flip': (o) => (o.direction === 'vertical' ? 'Top and bottom have swapped places.' : 'It is mirrored. Left is now right.'),
  'tilt': 'It was tilted to sit straight. The empty corners were filled.',
  'trim': 'The empty border around it is gone.',
  'strip-metadata': 'The place, date and camera details hidden inside are gone. The picture looks the same.',
  'hide-area': 'The part you covered is wiped out for good. Nobody can uncover it.',
  'erase-mark': 'The mark is painted over with the colours around it.',
  'remove-background': (o) => (o.background === 'color' ? 'The background is now one plain colour.' : 'The background is gone, so you can place it on anything.'),
  'color-to-transparent': 'The colour you chose is now see-through.',
  'fill-background': 'See-through parts now have a solid colour behind them.',
  'upscale': 'It has more pixels, so it stays sharper when printed or zoomed.',
  'sharpen': 'Edges look crisper.',
  'blur': 'Everything looks softer.',
  'adjust': 'The light and colours were changed.',
  'grayscale': 'All colour is gone. It is black, white and grey.',
  'sepia': 'It has the warm brown look of an old photo.',
  'invert': 'Every colour became its opposite, like a film negative.',
  'duotone': 'It now uses only the two colours you chose.',
  'posterize': 'It has fewer colours, like a printed poster.',
  'threshold': 'Every spot is now pure black or pure white.',
  'opacity': 'It is partly see-through now.',
  'vignette': 'The corners are darker, so the middle stands out.',
  'border': 'It has a frame around it.',
  'round-corners': 'The corners are round now.',
  'fit-square': 'It is square now. Nothing was cut off.',
  'watermark-image': 'Your text is now part of the picture.',
  'passport-photo': 'It has the size and shape for a passport photo.',
  'collage': 'All your pictures are together in one picture.',
  'stitch': 'Your pictures are joined into one long picture.',
  'gif-maker': 'Your pictures now play one after another.',
  'gif-frames': 'Each moment of the GIF is now a picture of its own.',
  'favicon': 'You have every icon size a website needs.',
  'palette': 'You have a list of its main colours.',
  'find-duplicates': 'One of each photo is kept. A list shows what was left out.',
  'rename': 'Only the names are new. The pictures are untouched.',
  'image-to-text': 'The words in the picture are now text you can copy and edit.',
  // SVG
  'image-to-svg': 'It is made of shapes now, so it stays sharp at any size.',
  'svg-to-image': 'The drawing is now a normal picture that opens anywhere.',
  'svg-minify': 'It looks the same. Only the wasted space in the file is gone.',
  'svg-clean': 'Anything that could run or call the internet was taken out.',
  'svg-recolor': 'The drawing has a new colour.',
  'svg-resize': 'The drawing has a new size and is just as sharp.',
  'svg-to-code': 'You have code to paste into a website.',
  // PDF
  'merge-pdf': 'Your files are one PDF now, in your order.',
  'split-pdf': 'Your PDF is now in separate parts.',
  'compress-pdf': 'Photos inside are smaller. The words are as sharp as before.',
  'extract-pages': 'It holds only the pages you picked.',
  'delete-pages': 'The pages you picked are gone.',
  'organise-pdf': 'The pages are in your new order.',
  'rotate-pages': turned,
  'reverse-pdf': 'The last page is first now.',
  'interleave-pdf': 'Fronts and backs are in reading order.',
  'insert-blank': 'Empty pages were added where you asked.',
  'page-numbers': 'Every page shows its number.',
  'header-footer': 'Your text is at the top or bottom of each page.',
  'watermark-pdf': 'Your text runs across the pages.',
  'add-text': 'Your text is on the page.',
  'draw-pdf': 'Your drawing is part of the page.',
  'highlight-pdf': 'The parts you marked stand out.',
  'sign-pdf': 'Your signature is on the page.',
  'fill-form': (o) => (o.lock ? 'Your answers are in, and can no longer be changed.' : 'Your answers are in the form.'),
  'form-data': 'The answers from the form are in a list.',
  'flatten-pdf': 'Form answers and notes are now part of the page and cannot be changed.',
  'redact-pdf': 'The words under your black boxes are really gone, not just covered.',
  'protect-pdf': 'It asks for your password before it opens. Keep the password safe, because nobody can recover it.',
  'unlock-pdf': 'It opens without a password now.',
  'repair-pdf': 'It was put back together so it opens properly.',
  'grayscale-pdf': 'The pages are black, white and grey now.',
  'crop-pdf': 'The margins of the pages are smaller.',
  'page-size': 'Every page now has the same paper size.',
  'pages-per-sheet': 'Several pages share one sheet, which saves paper.',
  'pdf-details': 'The title and author in the file are new. The pages are untouched.',
  'compare-pdf': 'Red was removed. Green is new.',
  'pdf-to-images': 'Every page is now a picture.',
  'pdf-to-text': 'All the words are now plain text.',
  'pdf-to-word': 'You can change the words in Word. Pictures and tables stay behind.',
  'extract-images': 'The pictures inside are now files of their own.',
  'searchable-pdf': 'It looks the same, but you can search and copy the words.',
  'images-to-pdf': 'Your pictures are pages of one PDF.',
  'text-to-pdf': 'Your text is on neat pages, ready to print.',
  'office-to-pdf': 'It looks the same on every device now.',
  // Video
  'compress-video': 'It looks almost the same, but takes less space and is quicker to send.',
  'convert-video': 'It is the same video in another kind of file.',
  'trim-video': 'Only the part you picked is left.',
  'crop-video': 'Only the part inside your box is left.',
  'resize-video': 'It is the same video at another size.',
  'rotate-video': 'The picture is turned.',
  'video-speed': faster,
  'video-fps': 'It shows a different number of pictures each second.',
  'video-volume': (o) => `${louder(o)} The picture is untouched.`,
  'mute-video': 'The sound is gone. The picture is untouched.',
  'add-sound': (o) => (o.keep ? 'Your sound plays together with the old one.' : 'Your sound replaced the old one.'),
  'extract-audio': 'You have only the sound, without the picture.',
  'reverse-video': 'It plays backwards.',
  'join-videos': 'Your clips play as one video.',
  'split-video': 'Your video is now in separate parts.',
  'adjust-video': 'The light and colours were changed.',
  'clean-video': 'The place, date and phone details hidden inside are gone.',
  'erase-video-mark': 'The mark is painted over with the colours around it.',
  'watermark-video': 'Your text shows on the whole video.',
  'video-to-gif': 'It is a GIF now, so it plays by itself and has no sound.',
  'video-frame': 'You have one moment of the video as a picture.',
  'video-frames': 'You have moments of the video as pictures.',
  'images-to-video': 'Your pictures play one after another as a video.',
  'gif-to-video': 'It is a real video now, so it takes less space and plays anywhere.',
  // Audio
  'compress-audio': 'It sounds almost the same, but takes less space.',
  'convert-audio': 'It is the same sound in another kind of file.',
  'trim-audio': 'Only the part you picked is left.',
  'split-audio': 'It is now in separate parts.',
  'join-audio': 'Your sounds play one after another.',
  'audio-speed': faster,
  'audio-volume': louder,
  'normalize-audio': 'It has an even, comfortable loudness now.',
  'fade-audio': 'It starts and ends gently.',
  'remove-silence': 'The long pauses are gone.',
  'audio-channels': (o) => (o.to === 'mono' ? 'Both ears hear the same sound.' : 'Both sides have sound.'),
  'reverse-audio': 'It plays backwards.',
  'song-details': 'Music apps show the new details. The sound is untouched.',
  'record-voice': 'Your recording is saved in the kind of file you chose.',
  'waveform-image': 'You have a picture of the sound.',
}

export const did = (id: string, o: Values) => { const say = DID[id]; return typeof say === 'function' ? say(o) : say }

export interface Look { width?: number; height?: number; seconds?: number; pages?: number; bytes: number; ext: string }

const times = (n: number) => `${n >= 9.5 ? Math.round(n) : Number(n.toFixed(1))}`
const length = (s: number) => (s < 60 ? `${Number(s.toFixed(s < 10 ? 1 : 0))} seconds` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`)

/** What can be seen by comparing one file with its result. */
export function facts(was: Look, now: Look): string[] {
  const out: string[] = []
  const less = was.bytes / now.bytes
  if (less >= 1.5) out.push(`The file is ${times(less)} times smaller, so it is quicker to send.`)
  else if (less > 1.03) out.push(`The file is a little smaller.`)
  else if (less < 0.67) out.push(`The file is ${times(1 / less)} times larger than before.`)
  if (was.width && was.height && now.width && now.height && (was.width !== now.width || was.height !== now.height)) {
    const across = now.width / was.width, down = now.height / was.height, sizes = `Before ${was.width} × ${was.height} dots, now ${now.width} × ${now.height}.`
    if (Math.abs(across / down - 1) > 0.02) out.push(`It has a new shape. ${sizes}`)
    else out.push(across > 1 ? `It is ${times(across)} times as wide and as tall. ${sizes}` : `It is ${Math.round(across * 100)}% as wide and as tall. ${sizes}`)
  }
  if (was.seconds && now.seconds && Math.abs(was.seconds - now.seconds) > 0.3) out.push(`It ${now.seconds < was.seconds ? 'is shorter' : 'is longer'}. Before ${length(was.seconds)}, now ${length(now.seconds)}.`)
  if (was.pages && now.pages && was.pages !== now.pages) out.push(`It had ${was.pages} ${was.pages === 1 ? 'page' : 'pages'}. Now it has ${now.pages}.`)
  const plain = (e: string) => ({ jpeg: 'JPG', tif: 'TIFF', tiff: 'TIFF', htm: 'HTML', oga: 'OGG', m4v: 'MP4' })[e] ?? e.toUpperCase()
  if (plain(was.ext) !== plain(now.ext)) out.push(`It was ${/^[AEFHILMNORSX8]/.test(plain(was.ext)) ? 'an' : 'a'} ${plain(was.ext)} file. Now it is ${/^[AEFHILMNORSX8]/.test(plain(now.ext)) ? 'an' : 'a'} ${plain(now.ext)} file.`)
  return out
}

/** Time left, from the time spent and the share that is done. */
export function timeLeft(ms: number, part: number): string {
  if (ms < 1500) return ''
  if (part < 0.02) return ms < 5000 ? 'Getting ready' : `${Math.round(ms / 1000)} seconds so far`
  const s = (ms * (1 - part)) / part / 1000
  if (s < 4) return 'Almost done'
  if (s < 55) return `About ${Math.ceil(s / 5) * 5} seconds left`
  if (s < 100) return 'About a minute left'
  if (s < 5400) return `About ${Math.round(s / 60)} minutes left`
  return `About ${Math.round(s / 3600)} ${Math.round(s / 3600) === 1 ? 'hour' : 'hours'} left`
}

const BUSY: Record<string, string[]> = {
  image: ['Looking at every single dot in your picture.', 'A phone photo holds about 12 million dots. We are visiting all of them.', 'Colours stay colours. We are keeping an eye on them.'],
  svg: ['Counting curves and corners.', 'Drawings like this stay sharp on a stamp or on a billboard.'],
  pdf: ['Turning pages, very quickly.', 'PDF was invented in 1993. We are being gentle with it.', 'Checking that every page is where it should be.'],
  video: ['Every second of video is about 30 pictures. We go through them one by one.', 'Rolling. Please keep your popcorn ready.', 'Your phone and laptop have a chip made for this. We are using it.'],
  audio: ['Listening to all of it, faster than you could.', 'One second of music is about 44,000 tiny measurements.', 'Keeping the beat.'],
}
/** Something new to read every few seconds. All of it is true. */
export const chatter = (family: string, app: boolean, server = false) => {
  const own = BUSY[family] ?? BUSY.image
  const all = ['There is no queue. You are first in line.', app ? 'You can use other apps. This carries on.' : 'You can open another tab. This carries on.', server ? 'Your file is deleted as soon as this is done.' : 'Your file has not left this device.', 'No account, no watermark, no waiting list.']
  return own.flatMap((x, i) => [x, all[i]]).concat(all.slice(own.length))
}
