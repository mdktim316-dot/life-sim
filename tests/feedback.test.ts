import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newLife, perform, type Life } from '../src/engine'
import { unpack } from '../src/save/format'
import { deviceName, report } from '../src/ui/feedback'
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
    const code = ['feedback.ts', 'Feedback.tsx'].map(f => readFileSync(new URL(`../src/ui/${f}`, import.meta.url), 'utf8')).join('\n')
    expect(code).not.toMatch(/fetch\(|XMLHttp|sendBeacon|mailto:|https?:/)
  })
})
