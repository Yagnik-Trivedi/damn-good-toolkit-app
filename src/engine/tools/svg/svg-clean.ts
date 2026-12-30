import { optimize } from 'svgo/browser'
import { rename } from '../../names'
import { readSvg, toBytes } from '../../svg'
import { type Tool, UserError } from '../../types'

const UNSAFE = new Set(['script', 'foreignobject', 'iframe', 'object', 'embed', 'handler', 'listener'])
const local = (name: string) => name.toLowerCase().replace(/^.*:/, '')
/** Only links inside the file and embedded pictures are safe to keep. */
const isSafeUrl = (v: string) => /^\s*(#|data:image\/(png|jpe?g|gif|webp);)/i.test(v)
const cleanCss = (css: string) =>
  css.replace(/@import[^;]*;?/gi, '').replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi, (all, _q, url) => (isSafeUrl(url) ? all : 'none'))

export default {
  id: 'svg-clean',
  name: 'Make SVG safe',
  description: 'Remove scripts, click handlers and outside links from an SVG you did not make.',
  category: 'svg',
  accept: ['svg'],
  mode: 'each',
  options: [],
  async run([file]) {
    const plugin = {
      name: 'clean',
      fn: () => ({
        doctype: { enter: (node: any, parent: any) => void (parent.children = parent.children.filter((c: any) => c !== node)) },
        element: {
          enter(node: any, parent: any) {
            const animatesLink = /^(set|animate)/.test(local(node.name)) && /href$|^on/i.test(node.attributes.attributeName ?? '')
            if (UNSAFE.has(local(node.name)) || animatesLink) {
              parent.children = parent.children.filter((c: any) => c !== node)
              return
            }
            for (const [key, value] of Object.entries<string>(node.attributes)) {
              const name = local(key)
              if (name.startsWith('on') || (['href', 'src'].includes(name) && !isSafeUrl(value))) delete node.attributes[key]
              else if (/url\(/i.test(value)) node.attributes[key] = cleanCss(value)
            }
            if (local(node.name) === 'style') for (const c of node.children) if ('value' in c) c.value = cleanCss(c.value)
          },
        },
      }),
    }
    try {
      const { data } = optimize(readSvg(file), { plugins: [plugin as never] })
      return [{ name: rename(file.name, 'svg', '-safe'), bytes: toBytes(data) }]
    } catch (e) {
      if (e instanceof UserError) throw e
      throw new UserError(`${file.name} is not valid SVG.`, { cause: e })
    }
  },
} satisfies Tool
