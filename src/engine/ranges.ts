import { UserError } from './types'

/** "1-3, 5, 8-" -> one array of zero-based pages per comma-separated group. Blank means all pages. */
export function parseGroups(text: string, count: number): number[][] {
  if (!text.trim()) return [Array.from({ length: count }, (_, i) => i)]
  return text.split(',').map((part) => {
    const m = /^\s*(\d+)?\s*(-)?\s*(\d+)?\s*$/.exec(part)
    if (!m || (!m[1] && !m[3])) throw new UserError(`"${part.trim()}" is not a page range. Try something like 1-3, 5, 8-`)
    const from = m[1] ? Number(m[1]) : 1
    const to = m[2] ? (m[3] ? Number(m[3]) : count) : from
    for (const n of [from, to]) if (n < 1 || n > count) throw new UserError(`Page ${n} does not exist. This file has ${count} pages.`)
    const step = from <= to ? 1 : -1
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => from + i * step - 1)
  })
}

export const parsePages = (text: string, count: number) => parseGroups(text, count).flat()
