// Turns what was marked on screen (pages, times, boxes, lines, answers) into engine steps.
import type { OptionValues } from '../engine/types'

export interface PageMark { file: File | null; page: number; rotate: number; selected?: boolean; splitAfter?: boolean }
export interface RangeMark { file: File; start: number; end: number; length: number; cuts: number[]; at: number }
/** Positions are percentages of the page, from its top left. */
export interface ItemMark {
  file: File; page: number; type: 'picture' | 'text' | 'highlight' | 'redact' | 'stroke'
  /** Not set for strokes. */
  x: number; y: number; width: number; height: number
  picture?: File; text?: string; size?: number; points?: [number, number][]
}
export interface Marks {
  pages?: PageMark[]
  /** Pages in each file before any were removed. */
  counts?: Map<File, number>
  ranges?: RangeMark[]
  items?: ItemMark[]
  answers?: { file: File; answers: Record<string, unknown> }[]
}
/** add: a second file for this step, such as a signature. */
export interface PlanStep { tool: string; options: OptionValues; add?: File }

const num = (n: number) => String(+n.toFixed(2))

/** Steps for one job, each working on the result of the one before. Empty means nothing was marked. */
export function plan(id: string, files: File[], values: OptionValues, marks: Marks): PlanStep[] {
  if (marks.pages) return planPages(id, files, values, marks.pages, marks.counts!)
  if (marks.items) return planItems(marks.items.filter((i) => i.file === files[0]), values)
  if (marks.answers) {
    const mine = marks.answers.find((a) => a.file === files[0])
    return mine ? [{ tool: id, options: { ...values, answers: JSON.stringify(mine.answers) } }] : []
  }
  const r = marks.ranges?.find((x) => x.file === files[0])
  // A file that was never opened on screen has no length yet. It uses the times that are typed in.
  if (!r?.length) return [{ tool: id, options: values }]
  return [{
    tool: id,
    options: { ...values, start: num(r.start), end: r.end >= r.length - 0.01 ? '' : num(r.end), time: num(r.at), ...(r.cuts.length && { cuts: r.cuts.map(num).join(', ') }) },
  }]
}

function planPages(id: string, files: File[], values: OptionValues, all: PageMark[], counts: Map<File, number>): PlanStep[] {
  // A blank page belongs to the file of the page before it.
  let owner = all.find((p) => p.file)?.file ?? null
  let mine = all.filter((p) => files.includes((owner = p.file ?? owner)!))
  if (id === 'extract-pages') mine = mine.filter((p) => p.selected)
  if (id === 'delete-pages') mine = mine.filter((p) => !p.selected)
  if (!mine.some((p) => p.file)) return []

  const steps: PlanStep[] = files.length > 1 ? [{ tool: 'merge-pdf', options: {} }] : []
  const before = new Map<File, number>()
  let total = 0
  for (const f of files) {
    before.set(f, total)
    total += counts.get(f)!
  }
  const number = (p: PageMark) => before.get(p.file!)! + p.page
  const order = mine.map((p) => (p.file ? number(p) : 'blank'))
  const turns = mine.filter((p) => p.file && p.rotate).map((p) => `${number(p)}:${p.rotate}`)
  const changed = turns.length || order.length !== total || order.some((n, i) => n !== i + 1)
  if (changed || id !== 'split-pdf') steps.push({ tool: 'organise-pdf', options: { order: order.join(', '), turns: turns.join(', ') } })
  if (id === 'split-pdf') {
    const ends = mine.flatMap((p, i) => (p.splitAfter && i < mine.length - 1 ? [i + 1] : []))
    const ranges = [...ends, mine.length].map((end, i) => `${(ends[i - 1] ?? 0) + 1}-${end}`).join(', ')
    steps.push({ tool: id, options: ends.length ? { by: 'ranges', ranges } : { by: 'every', every: values.every } })
  }
  return steps
}

function planItems(items: ItemMark[], values: OptionValues): PlanStep[] {
  const areas = (type: string) => items.filter((i) => i.type === type).map((i) => `${i.page}: ${[i.x, i.y, i.width, i.height].map(num).join(', ')}`).join('; ')
  const strokes = items.filter((i) => i.type === 'stroke').map((i) => `${i.page}: ${i.points!.map((p) => p.map(num).join(' ')).join(', ')}`).join('; ')
  const steps: PlanStep[] = []
  if (areas('redact')) steps.push({ tool: 'redact-pdf', options: { areas: areas('redact') } })
  if (areas('highlight')) steps.push({ tool: 'highlight-pdf', options: { ...values, areas: areas('highlight') } })
  if (strokes) steps.push({ tool: 'draw-pdf', options: { ...values, strokes } })
  for (const { type, page, x, y, width, picture, text, size } of items.filter((i) => i.type === 'picture' || i.type === 'text')) {
    const place = { pages: String(page), x: +num(x), y: +num(y) }
    if (type === 'picture') steps.push({ tool: 'sign-pdf', add: picture, options: { ...place, width: +num(width) } })
    // The highlighter's yellow would be unreadable as text, so only "Add text" passes its colour on.
    if (type === 'text') steps.push({ tool: 'add-text', options: { ...place, text, size: Math.min(200, Math.max(4, size!)), color: 'text' in values ? values.color : '#1a1815' } })
  }
  return steps
}
