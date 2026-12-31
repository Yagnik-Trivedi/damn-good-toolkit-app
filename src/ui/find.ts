// Finds tools from a few words or a whole sentence, on the device. No AI model: words are weighed by how rare they are.
import { META, type UiTool } from './catalog'

export interface Hit {
  tool: UiTool
  /** The tool's name, plus what was understood: "Compress image under 200 KB". */
  label: string
  /** Option values taken from the description. */
  values?: Record<string, unknown>
}

const list = (words: string) => words.split(' ')
/** Every listed word points to its key. No prototype, so typing "constructor" finds nothing. */
const lookup = (o: Record<string, string>): Record<string, string> => Object.assign(Object.create(null), ...Object.entries(o).flatMap(([to, from]) => list(from).map((w) => ({ [w]: to }))))
const STOP = new Set(list('a an the my our your his her their this that these those it its them of in on at is are be was am i me we you he she they to from for and or so but with by as into than then file files how do does did can could would should will want wants need needs like please help get got have has had there which what when where make makes making made put let just some any several every each all only very really too much about using use without tool way thing something someone turn change up out under below less over if not no dont cannot cant wont'))

/** What people say, in the words the tools use. */
const SAME = lookup({
  smaller: 'big large huge heavy heavier lighter shrink reduce decrease tiny minimize minimise small',
  bigger: 'enlarge larger increase', join: 'merge combine together attach glue', delete: 'erase rid discard drop', cut: 'chop snip',
  photo: 'pic pics pix picture pictures selfie', video: 'vedio vidio movie film', background: 'bg backdrop', password: 'passcode pin',
  sideways: 'tilted', blurry: 'unclear pixelated lowres', quiet: 'low', extract: 'pull grab', sound: 'noise', location: 'gps geotag', signature: 'autograph',
  colour: 'color colors coloured', people: 'person', hide: 'conceal', words: 'word' })

/** Hindi and Gujarati. ponytail: a short list of common words, to be checked and extended by a fluent speaker */
const INDIC = lookup({
  photo: 'फोटो फ़ोटो तस्वीर तस्वीरें चित्र ફોટો ફોટા તસવીર ચિત્ર', video: 'वीडियो विडियो વીડિયો વિડિયો', song: 'गाना गाने ગીત ગીતો', audio: 'ऑडियो ઑડિયો ઓડિયો', pdf: 'पीडीएफ પીડીએફ', word: 'वर्ड વર્ડ',
  smaller: 'छोटा छोटी छोटे कम નાનું નાની નાનો નાના ઓછું ઘટાડો', bigger: 'बड़ा बड़ी बड़े મોટું મોટી મોટો', join: 'जोड़ना जोड़ें जोड़ो जोड़ જોડો જોડવું જોડવા ભેગા', delete: 'हटाना हटाएं हटाएँ हटाओ દૂર કાઢો કાઢવું કાઢી હટાવો',
  cut: 'काटना काटें काटो કાપો કાપવું', split: 'अलग बांटना અલગ', background: 'बैकग्राउंड पृष्ठभूमि બેકગ્રાઉન્ડ', password: 'पासवर्ड પાસવર્ડ', sign: 'हस्ताक्षर साइन સહી', page: 'पेज पन्ना पन्ने પેજ પાનું પાના પાનાં',
  convert: 'बदलना बदलें बदलो બદલો બદલવું', rotate: 'घुमाना घुमाएं घुमाएँ घुमाओ ફેરવો ફેરવવું', sound: 'आवाज़ आवाज અવાજ', text: 'टेक्स्ट ટેક્સ્ટ લખાણ', louder: 'तेज़ तेज મોટેથી', colour: 'रंग રંગ', blur: 'धुंधला ઝાંખું', record: 'रिकॉर्ड રેકોર્ડ',
  '': 'को का की के में से है करना करें करो कर मेरा मेरी मेरे एक और ને ના ની નું નો માં થી છે કરો કરવું કરવી મારો મારી મારું એક અને' })
/** Before its verb, these languages put the format wanted: "फोटो को pdf में बदलें". */
const toEnglish = (q: string) => (/बदल|બદલ/.test(q) ? q.replace(/([\p{L}\p{M}\p{N}]+)\s+(?:में|માં)(?=\s|$)/gu, ' to $1 ') : q).replace(/[\p{L}\p{M}]+/gu, (w) => INDIC[w] ?? w)

/** Words that say what kind of file it is. */
const KIND = lookup({
  image: 'image images photo photos pic pics picture pictures selfie screenshot screenshots jpg jpeg jpegs jpgs png pngs webp avif heic heif bmp tiff ico',
  svg: 'svg svgs vector', pdf: 'pdf pdfs', gif: 'gif gifs', video: 'video videos vedio movie clip clips mp4 mov webm mkv reel film', text: 'text txt words',
  html: 'html htm css', audio: 'audio song songs music mp3 wav m4a ogg flac aac recording recordings podcast voice', office: 'word doc docx excel xls xlsx powerpoint ppt pptx slides spreadsheet presentation',
  web: 'website webpage url link site' })

/** From one kind to another. */
const PATHS: Record<string, string> = {
  'image>pdf': 'images-to-pdf', 'office>pdf': 'office-to-pdf', 'web>pdf': 'web-to-pdf', 'text>pdf': 'text-to-pdf', 'pdf>image': 'pdf-to-images', 'pdf>office': 'pdf-to-word', 'pdf>text': 'pdf-to-text',
  'image>image': 'convert', 'svg>image': 'svg-to-image', 'video>image': 'video-frames', 'gif>image': 'gif-frames', 'image>svg': 'image-to-svg', 'image>text': 'image-to-text',
  'image>gif': 'gif-maker', 'video>gif': 'video-to-gif', 'gif>video': 'gif-to-video', 'image>video': 'images-to-video', 'video>video': 'convert-video', 'audio>audio': 'convert-audio', 'video>audio': 'extract-audio',
  'html>image': 'from-html', 'html>pdf': 'from-html', 'html>gif': 'from-html', 'html>video': 'from-html',
}

const stem = (w: string) => {
  const s = w.replace(/(?:ing|ed|er|en|es|s|e)$/, '')
  return s.length < 3 ? w : s.replace(/([^aeiouls])\1$/, '$1')
}
const split = (text: string) => text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)

/** One letter wrong, missing, extra or swapped. */
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}

/** The words of every tool: 1 for its name and search words, less for its description. */
const indexes = new WeakMap<UiTool[], { words: Map<string, number>[]; rare: Map<string, number> }>()
function indexOf(tools: UiTool[]) {
  let index = indexes.get(tools)
  if (!index) {
    const words = tools.map((tool) => {
      const m = new Map<string, number>()
      const add = (text: string, weight: number) => split(text).filter((w) => !STOP.has(w)).forEach((w) => { const s = stem(SAME[w] ?? w); m.set(s, Math.max(m.get(s) ?? 0, weight)) })
      add(tool.name, 1); add(META[tool.id]?.find ?? '', 0.9); add(`${tool.description} ${tool.category}`, 0.45)
      return m
    })
    const count = new Map<string, number>()
    for (const m of words) for (const w of m.keys()) count.set(w, (count.get(w) ?? 0) + 1)
    index = { words, rare: new Map([...count].map(([w, n]) => [w, Math.log(1 + tools.length / n)])) }
    indexes.set(tools, index)
  }
  return index
}

/** Numbers and formats in the description that this tool has an option for. */
function understood(tool: UiTool, q: string, format?: string): Pick<Hit, 'label' | 'values'> {
  const values: Record<string, unknown> = {}, said: string[] = []
  const set = (key: string, value: unknown, words: string) => {
    const o = tool.options.find((x) => x.key === key)
    if (o?.type === 'number' ? (value as number) >= o.min && (value as number) <= o.max : o?.type === 'select' && o.choices.some((c) => c.value === value)) { values[key] = value; if (words) said.push(words); return true }
    return false
  }
  if (format && set('as', KIND[format], `to ${format.toUpperCase()}`)) { set('format', format, ''); set('video', format, '') }
  else if (format) set('format', format, `to ${format.toUpperCase()}`)
  const size = q.match(/(\d+(?:\.\d+)?)\s*(kb|mb)\b/), goal = tool.options.find((o) => o.key === 'target'), unit = goal?.type === 'number' ? goal.unit : undefined
  if (size && (unit === 'KB' || unit === 'MB')) {
    const kb = +size[1] * (size[2] === 'mb' ? 1000 : 1)
    set('target', unit === 'KB' ? kb : Math.max(0.5, Math.floor(kb / 500) / 2), `under ${size[1]} ${size[2].toUpperCase()}`)
  }
  const box = q.match(/(\d{2,5})\s*(?:x|×|by)\s*(\d{2,5})/), px = q.match(/(\d{2,5})\s*(?:px|pixels?)\b/), percent = q.match(/(\d{1,3})\s*(?:%|percent)/)
  if (tool.id === 'resize') {
    if (box) { if (set('width', +box[1], '') && set('height', +box[2], `to ${box[1]} × ${box[2]}`)) set('by', 'exact', '') }
    else if (px) { if (set('longest', +px[1], `to ${px[1]} px`)) set('by', 'longest', '') }
    else if (percent) { if (set('percent', +percent[1], `to ${percent[1]}%`)) set('by', 'percent', '') }
  }
  const speed = q.match(/(\d+(?:\.\d+)?)\s*(?:x|times)\b/), fps = q.match(/(\d+)\s*(?:fps|frames per second)/), tall = q.match(/\b(\d{3,4})p\b/)
  if (speed) set('speed', +speed[1], `${speed[1]}x`)
  if (fps) set('fps', +fps[1], `${fps[1]} per second`)
  if (tall) set('height', tall[1], `${tall[1]}p`)
  return { label: [tool.name, ...said].join(' '), values: Object.keys(values).length ? values : undefined }
}

/** Best match first. `held` are the kinds of the files already added. */
export function find(query: string, tools: UiTool[], held: string[] = []): Hit[] {
  const q = toEnglish(query.toLowerCase().normalize('NFC')).replace(/\s+/g, ' ').trim(), raw = split(q)
  const ids: string[] = []
  let format: string | undefined

  // "photos to pdf", "save this pdf as jpg", "convert to mp3", "a gif from a video"
  const target = q.match(/\b(text|words|audio|music)\s+(?:from|out of)\b/)?.[1] ?? q.match(/\b(?:make|create|build)\s+(?:an?\s+)?(\w+)\s+(?:from|out of|with)\b/)?.slice(1).find((w) => KIND[w]) ?? [...q.matchAll(/(?:\b(?:to|into|as|2)|>)\s*(?:(?:an?|the|one|single|separate|animated)\s+)*(\w+)/g)].map((m) => m[1]).findLast((w) => KIND[w])
  if (target && !/\b(add|insert|write|attach|stick)\b/.test(q)) {
    const to = KIND[target], sources = raw.filter((w) => w !== target && KIND[w]).map((w) => KIND[w]), kinds = sources.length ? sources : held
    format = ({ jpeg: 'jpg' } as Record<string, string>)[target] ?? target
    ids.push(...(kinds.length ? kinds.map((k) => k === to && /\b(one|single)\b/.test(q) ? '' : PATHS[`${k}>${to}`]) : Object.keys(PATHS).filter((p) => p.endsWith(`>${to}`)).map((p) => PATHS[p])).filter(Boolean).slice(0, 4))
  }

  const { words, rare } = indexOf(tools)
  const kinds = new Set(raw.map((w) => KIND[w])), named = tools.some((t) => kinds.has(t.category)), meant = [/\d\s*(kb|mb)\b/.test(q) && 'smaller', /\d\s*(px|pixels?)\b|\d{2}\s*[x×]\s*\d{2}|\b\d{3,4}p\b/.test(q) && 'resize'].filter((w) => w !== false)
  const asked = [...new Set(raw.filter((w) => !STOP.has(w) && !/^\d+(kb|mb|px|x|p)?$|^(kb|mb|px)$/.test(w)).map((w) => SAME[w] ?? w).concat(meant).map(stem))]
  const kindWords = new Set(raw.filter((w) => KIND[w]).map((w) => stem(SAME[w] ?? w)))
  const terms = asked.map((w) => {
    // What to do says more than what to do it to, which already counts through the category.
    if (rare.has(w)) return new Map([[w, kindWords.has(w) && asked.length > 1 ? 0.35 : 1]])
    const known = [...rare.keys()], begins = w.length > 1 ? known.filter((k) => k.startsWith(w)) : []
    return new Map((begins.length ? begins : w.length > 3 ? known.filter((k) => k.length > 3 && near(w, k)) : []).map((k) => [k, 0.8]))
  })
  const scored = tools.map((tool, i) => {
    let score = 0
    for (const term of terms) score += Math.max(0, ...[...term].map(([w, sure]) => sure * (words[i].get(w) ?? 0) * rare.get(w)!))
    if (score) score = score * (named ? (kinds.has(tool.category) ? 1.4 : 0.6) : held.includes(tool.category) ? 1.4 : 1) + (META[tool.id]?.top ? 0.4 : 0) + (tool.category === 'image' ? 0.1 : 0)
    return { id: tool.id, score }
  }).sort((a, b) => b.score - a.score)
  const least = Math.max(0.9, scored[0].score * 0.3)
  ids.push(...scored.filter((x) => x.score > least).map((x) => x.id))
  return [...new Set(ids)].slice(0, 10).map((id) => { const tool = tools.find((t) => t.id === id)!; return { tool, ...understood(tool, q, format) } })
}
