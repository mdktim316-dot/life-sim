import { readFileSync } from 'node:fs'
import { globSync } from 'node:fs'
import { expect, test } from 'vitest'

const theme = readFileSync('src/ui/theme.css', 'utf8')
const css = readFileSync('src/ui/styles.css', 'utf8')
const block = (from: string) => { const i = theme.indexOf(from); return theme.slice(i, theme.indexOf('}', i)) }
const looks = { dark: block(':root, :root[data-look=dark]'), light: block(':root[data-look=light]') }
const names = (s: string) => [...s.matchAll(/--([\w-]+):/g)].map(m => m[1])
const lum = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

test('both looks have every color', () => { expect(names(looks.light).sort()).toEqual(names(looks.dark).sort()) })
for (const [look, vars] of Object.entries(looks)) {
  const c = (n: string) => new RegExp(`--${n}: (#[0-9a-f]{6})`).exec(vars)![1]
  test(`everything can be read in ${look}`, () => {
    for (const word of ['ink', 'mid', 'soft', 'road', 'good', 'bad']) for (const back of ['ground', 'panel', 'raised', 'night', 'picked']) expect(contrast(c(word), c(back)), `${word} on ${back}`).toBeGreaterThan(4.5)
    for (const back of ['ground', 'panel']) expect(contrast(c('ink'), c(back))).toBeGreaterThan(12)
    for (const [word, back] of [['on-sun', 'sun'], ['on-sun', 'sun-top'], ['on-owe', 'owe'], ['on-miss', 'miss'], ['on-miss', 'alarm'], ['on-care', 'care'], ['on-calm', 'calm'], ['flip', 'ink'], ['flip', 'good'], ['on-own', 'own'], ['on-update', 'update']]) expect(contrast(c(word), c(back)), `${word} on ${back}`).toBeGreaterThan(4.5)
    // What a bar, a border you tap or a strip looks like only has to be seen, not read
    for (const line of ['own', 'owe', 'strip-red', 'strip-blue', 'strip-green']) expect(contrast(c(line), c('panel')), line).toBeGreaterThan(3)
    for (const tone of ['gold', 'red', 'blue', 'green']) expect(contrast(c(`tone-${tone}`), c('panel')), tone).toBeGreaterThan(4.5)
    expect(contrast(c('edge'), c('panel'))).toBeGreaterThan(2.3)
  })
  test(`${look} is navy, never the old green`, () => {
    for (const back of ['ground', 'panel', 'raised', 'line', 'night'] as const) {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(c(back).slice(i, i + 2), 16))
      expect(g, back).toBeLessThanOrEqual(Math.max(r, b))
    }
  })
}
test('no color is written anywhere but the theme', () => {
  expect(css.match(/#[0-9a-fA-F]{3,8}\b(?![^{]*\{)|rgb\((?!var)/g) ?? []).toEqual([])
  for (const f of globSync('src/ui/**/*.{ts,tsx}')) {
    // Cars, houses and paint are drawings of real things. look.ts colors the browser's own bar
    if (/ui\/(art\/|CarArt|HomeArt|look\.ts)/.test(f)) continue
    expect(readFileSync(f, 'utf8').match(/['"]#[0-9a-fA-F]{6}['"]/g) ?? [], f).toEqual([])
  }
})
test('the page and the phone start in the same colors', () => {
  const pages = readFileSync('index.html', 'utf8') + readFileSync('src/ui/look.ts', 'utf8') + readFileSync('vite.config.ts', 'utf8')
  expect(pages).not.toContain('#0e1f1a')
  for (const look of ['dark', 'light'] as const) expect(pages.split(/--ground: (#\w{6})/.exec(looks[look])![1]).length).toBeGreaterThan(3)
})
