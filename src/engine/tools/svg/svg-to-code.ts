import { optimize } from 'svgo/browser'
import { stemOf } from '../../names'
import { readSvg, toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

const camel = (s: string) => s.replace(/[-:](\w)/g, (_, c) => c.toUpperCase())
const styleObject = (css: string) =>
  css.split(/;(?![^(]*\))/).filter((p) => p.trim()).map((p) => {
    const [, key, value] = /^\s*([^:]+?)\s*:\s*(.*?)\s*$/s.exec(p) ?? []
    return key ? `${key.startsWith('--') ? JSON.stringify(key) : camel(key)}: ${JSON.stringify(value)}` : ''
  }).filter(Boolean).join(', ')

function toReact(svg: string, name: string): string {
  const jsx = svg.replace(/\s([\w:-]+)="([^"]*)"/g, (_, key: string, value: string) => {
    if (key === 'class') return ` className="${value}"`
    if (key === 'style') return ` style={{ ${styleObject(value)} }}`
    return ` ${/^(data|aria)-/.test(key) ? key : camel(key)}="${value}"`
  }).replace(/<style>(.*?)<\/style>/gs, (_, css) => `<style>{${JSON.stringify(css)}}</style>`)
  return `export default function ${name}(props) {\n  return (\n    ${jsx.replace(/<svg\b(.*?)(\/?)>/s, '<svg$1 {...props}$2>')}\n  )\n}\n`
}

const toCss = (svg: string, name: string) =>
  `.${name} {\n  background-image: url("data:image/svg+xml,${svg.replaceAll('"', "'").replace(/[%#<>\s]/g, (c) => (c === ' ' ? c : encodeURIComponent(c)))}");\n}\n`

export default {
  id: 'svg-to-code',
  name: 'SVG to code',
  description: 'Turn an SVG into a React component or a CSS background.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [{ key: 'target', label: 'Create', type: 'select', default: 'react', choices: [{ value: 'react', label: 'React component' }, { value: 'css', label: 'CSS background' }] }],
  async run([file], o) {
    let svg: string
    try {
      svg = optimize(readSvg(file), { multipass: true }).data
    } catch (e) {
      if (e instanceof UserError) throw e
      throw new UserError(`${file.name} is not valid SVG.`, { cause: e })
    }
    const words = stemOf(file.name).split(/[^a-z0-9]+/i).filter(Boolean)
    if (o.target === 'css') {
      const name = `icon-${words.join('-').toLowerCase() || 'image'}`
      return [{ name: `${name}.css`, bytes: toBytes(toCss(svg, name)) }]
    }
    const pascal = words.map((w) => w[0].toUpperCase() + w.slice(1)).join('')
    const name = /^[A-Z]/.test(pascal) ? pascal : `Icon${pascal}`
    return [{ name: `${name}.jsx`, bytes: toBytes(toReact(svg, name)) }]
  },
} satisfies Tool
