// What the interface adds to the engine's tools: order, icons, headings, search words and workspaces.
import type { OptionDef, ToolInfo } from '../engine/types'

export interface UiTool extends ToolInfo {
  /** The engine tool that does the work, when it is not the one with this id. */
  engine?: string
  /** Has a page of its own, because it starts from a link or code instead of files. */
  link?: 'page' | 'media' | 'code'
}

export interface Meta {
  /** Heading on Home. */
  group: string
  icon: string
  /** Shown large on Home, in this order. */
  top?: number
  /** Words on the button. {n} becomes "3 images". */
  run?: string
  work?: 'area' | 'compare' | 'pages' | 'canvas' | 'form' | 'timeline' | 'record'
  /** Options the workspace fills in, so the form leaves them out. */
  hide?: string[]
  /** What the first use downloads, for tools without an AI model of a known size. */
  helper?: string
  /** Extra search words. */
  find?: string
}

/** Tools appear in this order. */
export const META: Record<string, Meta> = {
  'convert': { group: 'Everyday', icon: 'convert', work: 'compare', top: 2, find: 'change format heic to jpg png webp avif iphone photo' },
  'compress': { group: 'Everyday', icon: 'compress', top: 1, work: 'compare', find: 'make smaller reduce size shrink kb mb under limit form upload optimise light' },
  'resize': { group: 'Everyday', icon: 'resize', work: 'compare', top: 3, find: 'dimensions pixels width height scale bigger smaller' },
  'crop': { group: 'Everyday', icon: 'crop', top: 4, work: 'area', find: 'cut trim part ratio' },
  'crop-ratio': { group: 'Everyday', icon: 'star', work: 'compare', find: 'square 16:9 story instagram ratio' },
  'rotate': { group: 'Everyday', icon: 'rotate', work: 'compare', find: 'turn sideways upright 90' },
  'flip': { group: 'Everyday', icon: 'flip', work: 'compare', find: 'mirror selfie reverse' },
  'tilt': { group: 'Everyday', icon: 'tilt', work: 'compare', find: 'crooked horizon angle' },
  'strip-metadata': { group: 'Clean up', icon: 'pinoff', run: 'Clean {n}', find: 'remove location gps exif metadata privacy camera date' },
  'hide-area': { group: 'Clean up', icon: 'hide', work: 'area', run: 'Hide area in {n}', find: 'blur face censor number plate pixelate cover' },
  'trim': { group: 'Clean up', icon: 'trim', work: 'compare', find: 'white border whitespace margin' },
  'color-to-transparent': { group: 'Clean up', icon: 'drop', work: 'compare', find: 'transparent white background see through color' },
  'fill-background': { group: 'Clean up', icon: 'fill', work: 'compare', run: 'Fill {n}', find: 'white background png' },
  'erase-mark': { group: 'Clean up', icon: 'roller', work: 'area', run: 'Clean {n}', find: 'watermark logo date stamp object erase remove' },
  'remove-background': { group: 'Clean up', icon: 'person', top: 5, run: 'Cut out {n}', find: 'cut out bg eraser transparent ai' },
  'upscale': { group: 'Clean up', icon: 'upscale', find: 'enlarge enhance bigger blurry quality ai' },
  'adjust': { group: 'Look', icon: 'sliders', work: 'compare', find: 'brightness contrast saturation dark light colour' },
  'grayscale': { group: 'Look', icon: 'half', work: 'compare', find: 'grayscale greyscale mono' },
  'threshold': { group: 'Look', icon: 'thresh', work: 'compare', find: 'scan bitmap signature' },
  'sepia': { group: 'Look', icon: 'polaroid', work: 'compare', find: 'old vintage brown' },
  'invert': { group: 'Look', icon: 'invert', work: 'compare', find: 'negative' },
  'duotone': { group: 'Look', icon: 'duo', work: 'compare', find: 'gradient map spotify' },
  'posterize': { group: 'Look', icon: 'steps', work: 'compare' },
  'vignette': { group: 'Look', icon: 'vignette', work: 'compare', find: 'dark corners' },
  'blur': { group: 'Look', icon: 'blur', work: 'compare', find: 'soft out of focus' },
  'sharpen': { group: 'Look', icon: 'sharp', work: 'compare', find: 'clear crisp' },
  'opacity': { group: 'Look', icon: 'opacity', work: 'compare', find: 'transparent fade' },
  'border': { group: 'Frame', icon: 'border', work: 'compare', run: 'Add border to {n}', find: 'frame outline' },
  'round-corners': { group: 'Frame', icon: 'round', work: 'compare', find: 'radius circle profile picture' },
  'fit-square': { group: 'Frame', icon: 'square', work: 'compare', run: 'Square up {n}', find: 'instagram padding no crop' },
  'watermark-image': { group: 'Frame', icon: 'stamp', work: 'compare', run: 'Watermark {n}', find: 'logo copyright name text on photo' },
  'collage': { group: 'Combine', icon: 'collage', work: 'compare', run: 'Make collage from {n}', find: 'grid photos together' },
  'stitch': { group: 'Combine', icon: 'join', work: 'compare', run: 'Join {n}', find: 'merge combine stitch side by side long screenshot' },
  'gif-maker': { group: 'Combine', icon: 'film', work: 'compare', run: 'Make GIF from {n}', find: 'animation animated' },
  'gif-frames': { group: 'Combine', icon: 'frames', run: 'Split {n} into pictures', find: 'frames extract' },
  'passport-photo': { group: 'Handy', icon: 'passport', work: 'compare', run: 'Make passport photos', find: 'id visa size 35x45 aadhaar pan photo' },
  'favicon': { group: 'Handy', icon: 'browser', run: 'Make icon sets', find: 'favicon ico apple touch app icon developer' },
  'palette': { group: 'Handy', icon: 'swatches', run: 'Find colours in {n}', find: 'hex colour picker color' },
  'find-duplicates': { group: 'Handy', icon: 'copies', run: 'Check {n} for copies', find: 'same twice clean' },
  'rename': { group: 'Handy', icon: 'rename', run: 'Rename {n}', find: 'number batch names' },
  'from-html': { group: 'Handy', icon: 'code', find: 'html css code to png jpg pdf gif video mp4 screenshot animation developer' },
  'save-link': { group: 'Handy', icon: 'globe', find: 'download url website link video photo' },
  'image-to-text': { group: 'Handy', icon: 'ocr', run: 'Read text in {n}', helper: 'the word list for your language', find: 'ocr copy text scan read words' },
  'svg-to-image': { group: 'Convert', icon: 'vector', work: 'compare', top: 1, run: 'Convert {n}', find: 'svg to png jpg webp export' },
  'image-to-svg': { group: 'Convert', icon: 'nib', work: 'compare', top: 2, run: 'Trace {n}', find: 'vector trace logo vectorize png to svg' },
  'svg-to-code': { group: 'Convert', icon: 'code', run: 'Get code for {n}', find: 'jsx react css data uri base64 developer' },
  'svg-minify': { group: 'Improve', icon: 'compress', top: 3, find: 'svgo minify optimise clean' },
  'svg-clean': { group: 'Improve', icon: 'shield', run: 'Clean {n}', find: 'sanitize script security' },
  'svg-recolor': { group: 'Improve', icon: 'roller', work: 'compare', top: 4, run: 'Recolour {n}', find: 'change color fill icon' },
  'svg-resize': { group: 'Improve', icon: 'resize', find: 'viewbox width' },
  'images-to-pdf': { group: 'Convert', icon: 'photopage', top: 3, run: 'Make PDF from {n}', find: 'jpg to pdf png to pdf photo notes scan pictures' },
  'pdf-to-images': { group: 'Convert', icon: 'pagephoto', run: 'Turn {n} into pictures', find: 'pdf to jpg png' },
  'extract-images': { group: 'Convert', icon: 'photo', run: 'Pull pictures from {n}', find: 'photos inside' },
  'pdf-to-text': { group: 'Convert', icon: 'text', run: 'Get text from {n}', find: 'copy words txt' },
  'text-to-pdf': { group: 'Convert', icon: 'text', run: 'Make PDFs', find: 'txt markdown' },
  'office-to-pdf': { group: 'Convert', icon: 'office', run: 'Upload and convert', find: 'docx xlsx pptx doc word to pdf excel powerpoint' },
  'pdf-to-word': { group: 'Convert', icon: 'office', run: 'Convert {n}', find: 'docx editable doc' },
  'web-to-pdf': { group: 'Convert', icon: 'globe', find: 'url html website' },
  'merge-pdf': { group: 'Organise', icon: 'merge', top: 1, run: 'Merge {n}', find: 'combine join together one pdf' },
  'split-pdf': { group: 'Organise', icon: 'split', work: 'pages', run: 'Split PDF', hide: ['by', 'ranges'], find: 'separate cut divide' },
  'organise-pdf': { group: 'Organise', icon: 'pages', top: 4, work: 'pages', run: 'Save PDF', hide: ['order', 'turns'], find: 'reorder rearrange order rotate delete pages organize' },
  'extract-pages': { group: 'Organise', icon: 'extract', work: 'pages', run: 'Extract selected pages', hide: ['pages'], find: 'take out some pages' },
  'delete-pages': { group: 'Organise', icon: 'pagex', work: 'pages', run: 'Save PDF', hide: ['pages'], find: 'remove page' },
  'rotate-pages': { group: 'Organise', icon: 'rotate', work: 'pages', run: 'Save PDF', hide: ['angle', 'pages'], find: 'turn sideways' },
  'insert-blank': { group: 'Organise', icon: 'pageplus', work: 'pages', run: 'Save PDF', hide: ['pages'], find: 'blank empty add page' },
  'pages-per-sheet': { group: 'Organise', icon: 'nup', work: 'compare', run: 'Arrange {n}', find: '2 up 4 up print save paper booklet' },
  'reverse-pdf': { group: 'Organise', icon: 'reverse', run: 'Reverse {n}', find: 'backwards last page first' },
  'interleave-pdf': { group: 'Organise', icon: 'layers', run: 'Combine {n}', find: 'duplex front back scanner double sided' },
  'page-numbers': { group: 'Edit', icon: 'pagenum', work: 'compare', run: 'Number {n}' },
  'header-footer': { group: 'Edit', icon: 'header', work: 'compare', run: 'Add to {n}' },
  'watermark-pdf': { group: 'Edit', icon: 'stamp', work: 'compare', run: 'Watermark {n}', find: 'stamp draft confidential' },
  'crop-pdf': { group: 'Edit', icon: 'crop', work: 'compare', find: 'margin white space' },
  'page-size': { group: 'Edit', icon: 'resize', work: 'compare', run: 'Change {n}', find: 'a4 letter legal' },
  'add-text': { group: 'Edit', icon: 'type', work: 'canvas', run: 'Save PDF', hide: ['text', 'x', 'y', 'size', 'pages'], find: 'type write insert picture edit pdf' },
  'highlight-pdf': { group: 'Edit', icon: 'marker', work: 'canvas', run: 'Save PDF', hide: ['areas'], find: 'annotate pen draw mark' },
  'draw-pdf': { group: 'Edit', icon: 'nib', work: 'canvas', run: 'Save PDF', hide: ['strokes'], find: 'pen freehand write annotate' },
  'fill-form': { group: 'Edit', icon: 'form', work: 'form', run: 'Save PDF', hide: ['answers'], find: 'fill application fields' },
  'form-data': { group: 'Edit', icon: 'extract', run: 'Get answers from {n}', find: 'export fields' },
  'sign-pdf': { group: 'Edit', icon: 'sign', top: 5, work: 'canvas', run: 'Save signed PDF', hide: ['pages', 'x', 'y', 'width'], find: 'signature autograph e-sign esign' },
  'protect-pdf': { group: 'Protect', icon: 'lock', run: 'Lock {n}', find: 'protect encrypt secure lock' },
  'unlock-pdf': { group: 'Protect', icon: 'unlock', run: 'Unlock {n}', find: 'unlock decrypt open locked' },
  'redact-pdf': { group: 'Protect', icon: 'redact', work: 'canvas', run: 'Black out and save', hide: ['areas'], find: 'black out censor hide private' },
  'pdf-details': { group: 'Protect', icon: 'info', run: 'Update {n}', find: 'metadata author title properties' },
  'compress-pdf': { group: 'Improve', icon: 'compress', work: 'compare', top: 2, find: 'make smaller reduce size shrink mb kb email limit under' },
  'repair-pdf': { group: 'Improve', icon: 'wrench', run: 'Repair {n}', find: 'broken corrupt fix damaged' },
  'flatten-pdf': { group: 'Improve', icon: 'layers', run: 'Flatten {n}' },
  'grayscale-pdf': { group: 'Improve', icon: 'half', work: 'compare', find: 'grayscale ink' },
  'searchable-pdf': { group: 'Improve', icon: 'ocr', run: 'Make {n} searchable', helper: 'the word list for your language', find: 'ocr scan text select' },
  'compare-pdf': { group: 'Improve', icon: 'compare', run: 'Compare {n}', find: 'difference changes versions' },
  'convert-video': { group: 'Everyday', icon: 'convert', top: 5, find: 'mov to mp4 webm mkv avi format change' },
  'compress-video': { group: 'Everyday', icon: 'compress', top: 1, find: 'make smaller reduce size shrink mb whatsapp email send' },
  'trim-video': { group: 'Everyday', icon: 'trim', top: 2, work: 'timeline', find: 'cut shorten clip start end' },
  'resize-video': { group: 'Everyday', icon: 'resize', find: '720p 1080p 4k dimensions' },
  'crop-video': { group: 'Everyday', icon: 'crop', work: 'area', find: 'square vertical reel shape' },
  'rotate-video': { group: 'Everyday', icon: 'rotate', run: 'Turn {n}', find: 'sideways mirror flip' },
  'video-frames': { group: 'Pictures', icon: 'frames', top: 3, work: 'timeline', run: 'Get pictures from {n}', find: 'screenshots stills extract images jpg png video to images' },
  'video-to-gif': { group: 'Pictures', icon: 'film', work: 'timeline', run: 'Make GIF from {n}', find: 'mp4 to gif animated' },
  'gif-to-video': { group: 'Pictures', icon: 'clip', run: 'Convert {n}', find: 'gif to mp4' },
  'images-to-video': { group: 'Pictures', icon: 'copies', run: 'Make video from {n}', find: 'slideshow photos to video jpg to mp4' },
  'video-frame': { group: 'Pictures', icon: 'photo', work: 'timeline', run: 'Save this frame', find: 'screenshot thumbnail still' },
  'extract-audio': { group: 'Sound', icon: 'note', top: 4, run: 'Extract audio from {n}', find: 'video to mp3 mp4 to mp3 sound music rip' },
  'mute-video': { group: 'Sound', icon: 'mute', run: 'Mute {n}', find: 'silent no audio' },
  'add-sound': { group: 'Sound', icon: 'swapnote', run: 'Add sound', find: 'music voice over background song' },
  'video-volume': { group: 'Sound', icon: 'volume', run: 'Change {n}', find: 'louder quiet boost' },
  'video-speed': { group: 'Change', icon: 'speed', run: 'Change {n}', find: 'fast slow motion timelapse time lapse' },
  'reverse-video': { group: 'Change', icon: 'reverse', find: 'backwards rewind' },
  'join-videos': { group: 'Change', icon: 'join', run: 'Join {n}', find: 'merge combine clips together' },
  'split-video': { group: 'Change', icon: 'split', work: 'timeline', run: 'Split {n}', find: 'cut parts whatsapp status 30 seconds' },
  'watermark-video': { group: 'Change', icon: 'stamp', run: 'Watermark {n}', find: 'logo name text' },
  'erase-video-mark': { group: 'Change', icon: 'roller', work: 'area', run: 'Clean {n}', find: 'remove logo date stamp erase' },
  'adjust-video': { group: 'Change', icon: 'sliders', work: 'compare', find: 'brightness contrast dark' },
  'video-fps': { group: 'Change', icon: 'steps', run: 'Change {n}', find: 'fps 30 60' },
  'clean-video': { group: 'Change', icon: 'pinoff', run: 'Clean {n}', find: 'remove location gps metadata privacy' },
  'convert-audio': { group: 'Everyday', icon: 'convert', top: 2, find: 'to mp3 wav m4a ogg flac format' },
  'compress-audio': { group: 'Everyday', icon: 'compress', top: 4, find: 'make smaller reduce size shrink bitrate' },
  'trim-audio': { group: 'Everyday', icon: 'trim', top: 1, work: 'timeline', find: 'cut shorten ringtone clip mp3 cutter' },
  'join-audio': { group: 'Everyday', icon: 'join', top: 3, run: 'Join {n}', find: 'merge combine songs together' },
  'split-audio': { group: 'Everyday', icon: 'split', work: 'timeline', run: 'Split {n}', find: 'cut parts chapters' },
  'audio-volume': { group: 'Change', icon: 'volume', run: 'Change {n}', find: 'louder quiet boost gain' },
  'normalize-audio': { group: 'Change', icon: 'wave', run: 'Even out {n}', find: 'normalise normalize podcast level' },
  'fade-audio': { group: 'Change', icon: 'fadeio', run: 'Fade {n}' },
  'audio-speed': { group: 'Change', icon: 'speed', run: 'Change {n}', find: 'faster slower tempo' },
  'reverse-audio': { group: 'Change', icon: 'reverse', find: 'backwards' },
  'audio-channels': { group: 'Change', icon: 'duo', run: 'Change {n}', find: 'channels left right' },
  'remove-silence': { group: 'Change', icon: 'mute', run: 'Clean {n}', find: 'pauses gaps podcast' },
  'record-voice': { group: 'Extra', icon: 'mic', work: 'record', run: 'Save {n}', find: 'microphone recorder voice memo note' },
  'waveform-image': { group: 'Extra', icon: 'wave', run: 'Draw {n}', find: 'soundwave picture' },
  'song-details': { group: 'Extra', icon: 'rename', run: 'Update {n}', find: 'id3 tags title artist album cover metadata' },
}

/** Options that only matter when another option has a certain value: [other option, value, or value]. */
export const WHEN: Record<string, Record<string, [string, ...unknown[]]>> = {
  'from-html': { format: ['as', 'image'], video: ['as', 'video'], whole: ['as', 'image', 'pdf'], scale: ['as', 'image', 'pdf'], wait: ['as', 'image', 'pdf'], seconds: ['as', 'gif', 'video'], fps: ['as', 'gif', 'video'] },
  border: { color: ['style', 'plain', 'double', 'rounded', 'instant', 'shadow'], line: ['style', 'double'] },
  resize: { longest: ['by', 'longest'], percent: ['by', 'percent'], width: ['by', 'exact'], height: ['by', 'exact'] },
  'remove-background': { color: ['background', 'color'] },
  'erase-mark': { color: ['only', 'color'], tolerance: ['only', 'color'] },
  'erase-video-mark': { color: ['only', 'color'], tolerance: ['only', 'color'] },
  'svg-recolor': { color: ['current', false] },
  'video-frames': { fps: ['rate', 'fps'], count: ['rate', 'count'] },
  'split-audio': { minutes: ['by', 'length'], gap: ['by', 'silence'] },
}

/** The engine's tools, plus those that exist only in the interface. */
export function catalog(engine: ToolInfo[]): UiTool[] {
  const audio = engine.find((t) => t.id === 'convert-audio')!
  const tools: UiTool[] = [
    ...engine,
    { ...audio, id: 'record-voice', engine: 'convert-audio', name: 'Record voice', description: 'Record with your microphone and save the file.' },
    { id: 'from-html', link: 'code', name: 'HTML to image, PDF, GIF or video', description: 'Paste HTML code and save how it looks, or how it moves.', category: 'image', accept: [], mode: 'each', options: [
      { key: 'as', label: 'Make', type: 'select', default: 'image', choices: [{ value: 'image', label: 'Image' }, { value: 'pdf', label: 'PDF' }, { value: 'gif', label: 'GIF' }, { value: 'video', label: 'Video' }] },
      { key: 'format', label: 'Save as', type: 'select', default: 'png', choices: ['png', 'jpg', 'webp'].map((f) => ({ value: f, label: f.toUpperCase() })) },
      { key: 'video', label: 'Save as', type: 'select', default: 'mp4', choices: ['mp4', 'webm'].map((f) => ({ value: f, label: f.toUpperCase() })) },
      { key: 'width', label: 'Screen width', type: 'number', default: 1280, min: 16, max: 1920, unit: 'px' },
      { key: 'height', label: 'Screen height', type: 'number', default: 720, min: 16, max: 1920, unit: 'px' },
      { key: 'whole', label: 'Whole page, not only the first screen', type: 'boolean', default: true },
      { key: 'scale', label: 'Sharpness', type: 'number', default: 2, min: 1, max: 4, step: 0.5, unit: 'x' },
      { key: 'wait', label: 'Let it play first', type: 'number', default: 1, min: 0, max: 30, step: 0.1, unit: 's' },
      { key: 'seconds', label: 'Length', type: 'number', default: 3, min: 0.1, max: 60, step: 0.1, unit: 's' },
      { key: 'fps', label: 'Pictures per second', type: 'number', default: 15, min: 1, max: 25 },
    ] },
    { id: 'save-link', link: 'media', server: true, name: 'Save from a link', description: 'Get the photos, videos, sounds and PDFs that a web page shares openly.', category: 'image', accept: [], mode: 'each', options: [] },
    { id: 'web-to-pdf', link: 'page', server: true, name: 'Web page to PDF', description: 'Paste a link and save the page as a PDF.', category: 'pdf', accept: [], mode: 'each', options: [] },
  ]
  // These show the PDF and take the picture or the other pages on screen, so they work differently from the engine.
  const changes: Record<string, Partial<UiTool>> = {
    'sign-pdf': { mode: 'each', accept: ['pdf'], name: 'Sign PDF', description: 'Draw, type or upload your signature and place it.' },
    'organise-pdf': { mode: 'all', description: 'Reorder, turn and delete pages by looking at them.' },
    'add-text': { name: 'Add text or image', description: 'Place words or a picture anywhere on a page.' },
  }
  const place = Object.keys(META)
  return tools.map((t) => ({ ...t, ...changes[t.id] })).sort((a, b) => place.indexOf(a.id) - place.indexOf(b.id))
}

export const shownOptions = (tool: UiTool): OptionDef[] => tool.options.filter((o) => !META[tool.id]?.hide?.includes(o.key))
