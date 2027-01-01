import { UserError } from './types'

/** "1-3, 5, 8-" -> one array of zero-based pages per comma-separated group. Blank means all pages. */
export function parseGroups(text: string, count: number): number[][] {
  if (!text.trim()) return [Array.from({ length: count }, (_, i) => i)]
  return text.split(',').map((part) => {
    const m = /^\s*(\d+)?\s*(-)?\s*(\d+)?\s*$/.exec(part)
    if (!m || (!m[1] && !m[3])) throw new UserError(`"${part.trim().slice(0, 40)}" is not a page range. Try something like 1-3, 5, 8-`)
    const from = m[1] ? Number(m[1]) : 1
    const to = m[2] ? (m[3] ? Number(m[3]) : count) : from
    for (const n of [from, to]) if (n < 1 || n > count) throw new UserError(`Page ${n} does not exist. This file has ${count} pages.`)
    const step = from <= to ? 1 : -1
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step - 1)
  })
}

export const parsePages = (text: string, count: number) => parseGroups(text, count).flat()

export type Box = [x: number, y: number, width: number, height: number]

/** "1: 10, 20, 30, 5; 1: 50, 50, 10, 10" -> boxes by page. Numbers are percentages from the top left. */
export function parseAreas(text: string, count: number): Map<number, Box[]> {
  const areas = new Map<number, Box[]>()
  for (const part of text.split(';').filter((s) => s.trim())) {
    const n = part.split(/[:,]/).map((s) => (s.trim() ? Number(s) : NaN))
    if (n.length !== 5 || !n.every((v) => v >= 0) || !n[3] || !n[4]) throw new UserError(`"${part.trim().slice(0, 40)}" should be page: left, top, width, height`)
    if (!Number.isInteger(n[0]) || n[0] < 1 || n[0] > count) throw new UserError(`Page ${n[0]} does not exist. This file has ${count} pages.`)
    areas.set(n[0] - 1, [...(areas.get(n[0] - 1) ?? []), n.slice(1) as Box])
  }
  if (!areas.size) throw new UserError('Mark at least one area on the page.')
  return areas
}

export interface Stroke {
  page: number
  points: [x: number, y: number][]
}

/** "1: 10 20, 30 40; 2: 5 5, 6 6" -> pen strokes. Numbers are percentages from the top left. */
export function parseStrokes(text: string, count: number): Stroke[] {
  const strokes = text.split(/[;\n]/).filter((s) => s.trim()).map((part) => {
    const [, page, rest] = /^\s*(\d+)\s*:(.+)$/.exec(part) ?? []
    const points = (rest ?? '').split(',').map((p) => p.trim().split(/\s+/).map(Number) as [number, number])
    if (!points.every((p) => p.length === 2 && p.every(Number.isFinite))) throw new UserError(`"${part.trim().slice(0, 40)}" should be page: left top, left top`)
    if (Number(page) < 1 || Number(page) > count) throw new UserError(`Page ${page} does not exist. This file has ${count} pages.`)
    return { page: Number(page) - 1, points }
  })
  if (!strokes.length) throw new UserError('Draw at least one line.')
  return strokes
}
