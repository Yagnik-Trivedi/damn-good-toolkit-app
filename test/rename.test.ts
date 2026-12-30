import { expect, it } from 'vitest'
import { runTool } from '../src/engine/run'
import { text } from './helpers'

const files = [text('a.jpg', '1'), text('b.PNG', '2')]
const names = async (o: object) => (await runTool('rename', files, o)).map((f) => f.name)

it('numbers, reuses names, and makes safe unique names', async () => {
  expect(await names({ pattern: 'trip-{n}', start: 9 })).toEqual(['trip-09.jpg', 'trip-10.png'])
  expect(await names({ pattern: '{name}/x' })).toEqual(['a_x.jpg', 'b_x.png'])
  await expect(names({ pattern: ' ' })).rejects.toThrow('required')
})
