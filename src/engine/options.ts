import { type OptionDef, type OptionValues, UserError } from './types'

/** Fills in defaults and rejects values a tool was not built to handle. */
export function checkOptions(defs: OptionDef[], input: OptionValues = {}): OptionValues {
  const out: OptionValues = {}
  for (const d of defs) {
    const v = input[d.key] ?? d.default
    const fail = (why: string): never => {
      throw new UserError(`${d.label} ${why}`)
    }
    if (d.type === 'number') {
      if (typeof v !== 'number' || !Number.isFinite(v)) fail('must be a number')
      if (v < d.min || v > d.max) fail(`must be between ${d.min} and ${d.max}`)
    } else if (d.type === 'boolean') {
      if (typeof v !== 'boolean') fail('must be on or off')
    } else if (typeof v !== 'string') fail('must be text')
    else if (d.type === 'select' && !d.choices.some((c) => c.value === v)) fail('has an unknown choice')
    else if (d.type === 'color' && !/^#[0-9a-f]{6}$/i.test(v)) fail('must be a colour like #ff8800')
    else if (d.type === 'text' && d.required && !v.trim()) fail('is required')
    out[d.key] = v
  }
  return out
}

export const parseColor = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]

export const choices = (...values: string[]) => values.map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))
