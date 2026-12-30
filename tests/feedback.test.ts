import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newLife, perform, type Life } from '../src/engine'
import { pack, packAll, toPast, unpack, unpackAll } from '../src/save/format'
import { sayAction, sayError, sayPage } from '../src/ui/broken'
import { deviceName, report } from '../src/ui/report'
import { playLife } from '../sim/bots'
import { babySetup } from './helpers'

const where = { version: '0.6.40', device: 'iPhone, iOS 26.1, Safari', screen: '390 by 664', installed: true }
/** A hardworking life, stopped the first time something is true */
function at(test: (l: Life) => boolean): Life {
  const end = playLife('accounting', 'saver', 4, { drive: 'hard' })
  const life = newLife(end.setup, end.seed)
  for (const a of end.history) { if (perform(life, a)) break; if (test(life)) return life }
  throw new Error('never happened')
}

describe('a feedback report', () => {
  it('has the note, the version, the device, the age, the job, ten log lines and three choices', () => {
    const l = at(x => x.age === 33 && !!x.career.job && x.picks.length === 3 && !x.pending.length)
    const text = report('  The raise card looked wrong. ', l, where)
    expect(text.split('\n')[2]).toBe('The raise card looked wrong.')
    expect(text).toContain('Version: 0.6.40')
    expect(text).toContain('Device: iPhone, iOS 26.1, Safari, 390 by 664, on the home screen')
    expect(text).toContain('Age: 33')
    expect(text).toContain(`at ${l.career.job!.employer}`)
    const lines = text.split('\n')
    const from = lines.indexOf('Last things that happened:')
    const to = lines.indexOf('Last choices:')
    expect(to - from - 2).toBe(10)
    expect(lines.slice(to + 1)).toHaveLength(3)
    expect(lines.at(-1)).toMatch(/^\d+: .+\. I picked ".+"$/)
    expect(text).not.toMatch(/undefined|\[object|\{\w+\}/)
    expect(text.length).toBeLessThan(4000)
  })
  it('works before there is a life, for a baby, and after the end', () => {
    expect(report('', null, where)).toContain('No life open')
    expect(report('', null, where)).toContain('(no note)')
    expect(report('hi', newLife(babySetup(), 3), where)).toMatch(/Age: 0\nJob: No job yet/)
    const end = playLife('teaching', 'saver', 3)
    expect(report('hi', end, where)).toContain('this life is over')
  })
  it('remembers the last three cards you answered, whatever kind they were', () => {
    const l = at(x => x.picks.length === 3)
    const next = l.pending[0]
    expect(l.picks.every(p => p.title && p.choice && p.age <= l.age)).toBe(true)
    if (next) {
      const o = next.options.find(x => !x.disabled)!
      expect(perform(l, { t: 'choose', option: o.id })).toBeNull()
      expect(l.picks).toHaveLength(3)
      expect(l.picks.at(-1)).toMatchObject({ title: next.title, choice: o.label })
    }
  })
  it('opens for every old save too', () => {
    for (const f of readdirSync(new URL('./fixtures', import.meta.url)).filter(x => /^save-v\d+\.json$/.test(x))) {
      const l = unpack(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'))
      expect(Array.isArray(l.picks), f).toBe(true)
      expect(report('x', l, where), f).toContain('Last choices:')
    }
  })
  it('names the phone or laptop in a few words', () => {
    expect(deviceName('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1')).toBe('iPhone, iOS 26.1, Safari')
    expect(deviceName('Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36')).toBe('Pixel 10, Android 16, Chrome')
    expect(deviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0')).toBe('Windows, Edge')
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15'
    expect(deviceName(mac)).toBe('Mac, Safari')
    expect(deviceName(mac, true)).toBe('iPad, Safari')
  })
  it('never sends anything by itself', () => {
    const code = ['report.ts', 'broken.ts', 'Feedback.tsx', 'Crash.tsx'].map(f => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8')).join('\n')
    expect(code).not.toMatch(/fetch\(|XMLHttp|sendBeacon|mailto:|https?:/)
  })
})

describe('a crash report', () => {
  const crash = { page: sayPage('play', [{ id: 'work' }, { id: 'ladder', arg: 'astronaut' }], null), action: sayAction({ t: 'choose', option: 'see' }), error: sayError(new TypeError('x is undefined')), again: false }
  it('names the page, the last action and the error, with no note needed', () => {
    const text = report('', newLife(babySetup(), 3), where, crash)
    expect(text).toContain('Page: main screen > work > ladder astronaut')
    expect(text).toContain('Last action: choose (option see)')
    expect(text).toMatch(/Error: TypeError: x is undefined\nAt: feedback\.test\.ts:\d+:\d+/)
    expect(text).toContain('Last choices:')
  })
  it('still writes a report when the life is what broke', () => {
    const l = newLife(babySetup(), 3) as any
    l.log = null; l.career = null; l.picks = null
    const text = report('help', l, where, crash)
    expect(text).toContain('help')
    expect(text).toContain('Job: could not be read')
    expect(text).toContain('Log: could not be read')
    expect(text).toContain('Error: TypeError')
  })
  it('leaves the address of the site out', () => {
    const e = new Error('no')
    e.stack = 'Error: no\n    at a (https://somewhere.example/life-sim/assets/index-B9.js:3:286511)\nb@https://somewhere.example/life-sim/assets/index-B9.js:1:2'
    expect(sayError(e)).toBe('Error: no\nAt: index-B9.js:3:286511, index-B9.js:1:2')
    expect(sayError('odd')).toBe('odd')
  })
})

describe('every save in one file', () => {
  const life = newLife(babySetup(), 5)
  const over = toPast(playLife('teaching', 'saver', 3))
  it('comes back whole, and a file with one life still opens', () => {
    const all = unpackAll(packAll(life, [over]))
    expect(all.life).toEqual(life)
    expect(all.past).toEqual([over])
    expect(unpackAll(packAll(null, [over])).life).toBeNull()
    expect(unpackAll(pack(life))).toEqual({ life, past: [], damaged: [] })
    // An older game reads the life in progress from the same file
    expect(unpack(packAll(life, [over]))).toEqual(life)
  })
  it('skips a finished life that is missing parts, and refuses a file with nothing in it', () => {
    expect(unpackAll(packAll(life, [over, { id: 'x' } as any])).past).toHaveLength(1)
    expect(() => unpackAll(packAll(null, []))).toThrow('not a saved life')
    expect(() => unpackAll('{}')).toThrow('not a saved life')
  })
})
