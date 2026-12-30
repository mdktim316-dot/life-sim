import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const css = readFileSync('src/ui/styles.css', 'utf8')
const card = /\n\.veil \{([^}]*--panel[^}]*)\}/.exec(css)![1]
const color = (name: string) => new RegExp(`--${name}: (#[0-9a-f]{3,6})`).exec(card)![1].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3')
const light = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

test('every word on a pop-up can be read on the light card', () => {
  for (const word of ['ink', 'soft', 'road', 'good', 'bad']) for (const back of ['panel', 'raised', 'picked']) expect(contrast(color(word), color(back)), `${word} on ${back}`).toBeGreaterThan(4.5)
  expect(contrast(color('ink'), color('panel'))).toBeGreaterThan(12)
  expect(contrast(color('on-miss'), color('miss'))).toBeGreaterThan(4.5)
  expect(contrast(color('on-care'), color('care'))).toBeGreaterThan(4.5)
})
test('there is one strip color for each kind of pop-up', () => {
  const strips = ['gold', 'red', 'blue', 'green'].map(k => new RegExp(`\\.veil\\.${k} \\{ --strip: (#[0-9a-f]{6})`).exec(css)?.[1])
  expect(strips.every(Boolean)).toBe(true)
  expect(new Set(strips).size).toBe(4)
})
