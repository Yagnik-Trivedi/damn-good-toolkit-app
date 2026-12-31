import { expect, it } from 'vitest'
import { toolInfo } from '../src/engine/registry'
import { catalog } from '../src/ui/catalog'
import { find } from '../src/ui/find'

const tools = catalog(toolInfo)
const top = (q: string, held?: string[]) => find(q, tools, held)[0]

/** What someone might type, and the tool that should be among the first three. */
const ASKED: Record<string, string> = {
  'my photo is too big for the form, it must be under 200 kb': 'compress',
  'make this video small enough to send on whatsapp': 'compress-video',
  'turn my iphone photos into one pdf': 'images-to-pdf',
  'save every page of a pdf as a jpg': 'pdf-to-images',
  'remove the background from a product photo': 'remove-background',
  'i want to put several pdf files together': 'merge-pdf',
  'sign a contract': 'sign-pdf',
  'take the sound out of a video and save as mp3': 'extract-audio',
  'heic to jpg': 'convert',
  'blur someone\'s face in a photo': 'hide-area',
  'hide a number plate': 'hide-area',
  'remove location from my pictures': 'strip-metadata',
  'make a gif from a video clip': 'video-to-gif',
  'cut the first ten seconds of a song': 'trim-audio',
  'my recording is too quiet': 'audio-volume',
  'scan to editable text': 'image-to-text',
  'copy the words from a screenshot': 'image-to-text',
  'add a password to a pdf': 'protect-pdf',
  'i forgot to rotate the pages in my pdf': 'rotate-pages',
  'video is sideways': 'rotate-video',
  'slow motion video': 'video-speed',
  'speed up a lecture recording 1.5x': 'audio-speed',
  'resize picture to 800x600': 'resize',
  'resize image to 50%': 'resize',
  'aadhaar card photo size': 'passport-photo',
  'black out private details in a pdf': 'redact-pdf',
  'add my logo to photos': 'watermark-image',
  'add music to a video': 'add-sound',
  'put page numbers on a pdf': 'page-numbers',
  'word document to pdf': 'office-to-pdf',
  'convert website to pdf': 'web-to-pdf',
  'delete some pages from a pdf': 'delete-pages',
  'photo is crooked': 'tilt',
  'join two songs': 'join-audio',
  'remove long pauses from a podcast': 'remove-silence',
  'make a slideshow from photos': 'images-to-video',
  'make my photo black and white': 'grayscale',
  'crop video to a square for reels': 'crop-video',
  'video in 720p': 'resize-video',
  'compres pdf': 'compress-pdf',
  'shrink a pdf so i can email it': 'compress-pdf',
  'pdf is locked and i know the password': 'unlock-pdf',
  'get one picture out of a video': 'video-frame',
  'get all the frames from a movie at 10 fps': 'video-frames',
  'change mov to mp4': 'convert-video',
  'convert wav to mp3': 'convert-audio',
  'turn a logo into an svg': 'image-to-svg',
  'pull the photos out of a pdf': 'extract-images',
  'fill in an application form': 'fill-form',
  'make a photo sharper': 'sharpen',
  'enlarge a small picture without losing quality': 'upscale',
  'mirror a selfie': 'flip',
  'remove a date stamp from a photo': 'erase-mark',
  'put four pages on one sheet': 'pages-per-sheet',
  'crop a photo into a circle': 'round-corners',
  'put several pictures in a grid': 'collage',
  'get rid of white space around a picture': 'trim',
  'find the same photo twice': 'find-duplicates',
  'split a long video into 30 second parts': 'split-video',
  'play a video backwards': 'reverse-video',
  'make the video silent': 'mute-video',
  'change the artist and album of a song': 'song-details',
  'record my voice': 'record-voice',
  'download pictures from a website': 'save-link',
  'see what changed between two versions of a pdf': 'compare-pdf',
  'pdf will not open, it is damaged': 'repair-pdf',
  'write CONFIDENTIAL across a pdf': 'watermark-pdf',
  'rename lots of files at once': 'rename',
  'change icon colour': 'svg-recolor',
  'make my signature transparent': 'color-to-transparent',
  'type my name on a pdf': 'add-text',
  'highlight lines in a pdf': 'highlight-pdf',
  'pdf to excel': 'pdf-to-word',
  'rearrange pdf pages': 'organise-pdf',
  'trim a vedio': 'trim-video',
  'email says my pdf attachment is too large': 'compress-pdf',
  'take pages 3 to 5 out of a pdf': 'extract-pages',
  'brighten a dark photo': 'adjust',
  'make a ringtone from a song': 'trim-audio',
  'stick two screenshots together': 'stitch',
  'make a passport picture': 'passport-photo',
  'turn a powerpoint into a pdf': 'office-to-pdf',
  'picture is blurry, make it better': 'upscale',
  'convert png to webp': 'convert',
  'cover my address in a photo': 'hide-area',
  'make a favicon': 'favicon',
  'reduce mp3 file size': 'compress-audio',
  'combine several clips into one movie': 'join-videos',
  'time lapse from a video': 'video-speed',
  'add empty pages to a pdf': 'insert-blank',
  'put a border around a photo': 'border',
  'extract text from a pdf': 'pdf-to-text',
  'make scanned pdf searchable': 'searchable-pdf',
  'rotate a photo': 'rotate',
  'lower the volume of a video': 'video-volume',
  'split a pdf into separate files': 'split-pdf',
  'gif to mp4': 'gif-to-video',
  'convert svg to png': 'svg-to-image',
  'remove gps from a video': 'clean-video',
  'draw on a pdf with a pen': 'draw-pdf',
  'make 9 photos into a collage': 'collage',
  'photo must be exactly 600x600 pixels': 'resize',
  'change title of a pdf': 'pdf-details',
  'turn my html code into a video': 'from-html',
  'html to png': 'from-html',
  'css animation to gif': 'from-html',
  'black and white pdf to save ink': 'grayscale-pdf',
}

it('finds the tool from a description', () => {
  const missed = Object.entries(ASKED).filter(([q, id]) => !find(q, tools).slice(0, 3).some((h) => h.tool.id === id)).map(([q]) => q)
  expect(missed).toEqual([])
  const first = Object.entries(ASKED).filter(([q, id]) => top(q)?.tool.id === id).length
  expect(first / Object.keys(ASKED).length).toBeGreaterThan(0.9)
})

it('fills in what the description says', () => {
  expect(top('photo under 200 kb')).toMatchObject({ label: 'Compress image under 200 KB', values: { target: 200 } })
  expect(top('video under 16mb')).toMatchObject({ tool: { id: 'compress-video' }, values: { target: 16 } })
  expect(top('heic to jpeg')).toMatchObject({ tool: { id: 'convert' }, values: { format: 'jpg' } })
  expect(top('resize image to 800x600').values).toEqual({ by: 'exact', width: 800, height: 600 })
  expect(top('resize photo to 50%').values).toEqual({ by: 'percent', percent: 50 })
  expect(top('speed up a video 4x').values).toEqual({ speed: 4 })
  expect(top('resize photo to 900%').values).toBeUndefined() // more than the tool allows
})

it('understands common Hindi and Gujarati words', () => {
  const asked = {
    'फोटो छोटा करें': 'compress', 'वीडियो को छोटा करो': 'compress-video', 'फोटो को pdf में बदलें': 'images-to-pdf', 'pdf जोड़ें': 'merge-pdf', 'pdf में पासवर्ड': 'protect-pdf', 'बैकग्राउंड हटाएं': 'remove-background',
    'ફોટો નાનો કરો': 'compress', 'વીડિયો નાનો કરો': 'compress-video', 'ફોટાને pdf માં બદલો': 'images-to-pdf', 'pdf જોડો': 'merge-pdf', 'બેકગ્રાઉન્ડ કાઢો': 'remove-background', 'ગીત કાપો': 'trim-audio', 'pdf સહી': 'sign-pdf',
  }
  expect(Object.keys(asked).filter((q) => !find(q, tools).slice(0, 3).some((x) => x.tool.id === asked[q as keyof typeof asked]))).toEqual([])
})

it('uses the files already added, and finds nothing in nonsense', () => {
  expect(top('make smaller', ['video']).tool.id).toBe('compress-video')
  expect(top('make smaller', ['pdf']).tool.id).toBe('compress-pdf')
  expect(top('convert to mp3', ['video']).tool.id).toBe('extract-audio')
  for (const q of ['', '   ', '???', 'the', 'qqqqzzzz', 'constructor']) expect(find(q, tools)).toEqual([])
})
