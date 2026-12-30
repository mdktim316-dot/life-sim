import { keptValue, stakeInFund } from './equity'
import { AERO, NEWS, cityById } from './data'
import { allFirms, valueOf } from './firms'
import type { Rng } from './rng'
import type { Big, Life, LogKind, StatKey } from './types'

export const clamp = (n: number, lo: number, hi: number) => (Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const round = (n: number, to = 1) => Math.round(n / to) * to
export const logistic = (x: number) => 1 / (1 + Math.exp(-x))
export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`

export function say(life: Life, kind: LogKind, text: string, title?: string, pick?: string) {
  // "Crow & Co." at the end of a sentence already brings its own period
  life.log.push({ age: life.age, kind, text: text.replace(/([^.])\.\.(?!\.)/g, '$1.'), ...(title ? { title } : {}), ...(pick ? { pick } : {}) })
}
/** Picks a line this life has not read yet. When every one has been used, the one from longest ago comes back. Blanks like {name} count as the same line. */
export function fresh(life: Life, rng: Rng, lines: string[]): string {
  if (lines.length < 2) return lines[0]
  const last = lines.map(l => {
    const parts = l.split(/\{\w+\}/).map(p => p.trim()).filter(p => p.length > 3)
    for (let i = life.log.length - 1; i >= 0; i--) if (parts.every(p => life.log[i].text.includes(p))) return i
    return -1
  })
  const oldest = Math.min(...last)
  return rng.pick(lines.filter((_, i) => last[i] === oldest))
}
/** Something worth reading before the rest of the year: 1 life changes, 2 work, 3 pay, 4 big money. Everything else is 5. */
export function tell(life: Life, rank: 1 | 2 | 3 | 4, kind: LogKind, text: string) {
  say(life, kind, text)
  life.log[life.log.length - 1].rank = rank
}
/** Ties the line just written to the old choice behind it. */
export function because(life: Life, why: string) { life.log[life.log.length - 1].why = why }
/** Marks the line just written as a big moment. */
export function big(life: Life, b: Big) { life.log[life.log.length - 1].big = b }
/** Stops the year on a line in the log: what happened, in a card that waits for a tap. Without `at` it is the line just written. */
export function news(life: Life, id: string, words: Record<string, string> = {}, art: Pick<Big, 'art' | 'color'> = {}, at = life.log.length - 1) {
  const head = NEWS.items[id].title.replace(/\{(\w+)\}/g, (_, k: string) => words[k])
  const more = life.log.length - 1 - at
  life.log[at].big = { kind: 'news', id, head: head[0].toUpperCase() + head.slice(1), ...art, ...(more ? { more } : {}) }
}
const KEEP = /^(IT|HR|OB-GYN|VP|CPA|UX|ICU|English|M&A|SALT|SEC|SWAT|K-9|II|III|IV|V|I|GS-\d+|FV-[A-Z]|SES|NASA|GNC|Edison)$/
/** Fills in a line of text. A word that starts a sentence in the line gets its capital, and names inside it are left alone. */
export const fillIn = (t: string, w: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string, at: number) => { const x = w[k] ?? k; return at === 0 || /[.!?] $/.test(t.slice(0, at)) ? x.replace(/^[a-z]/, c => c.toUpperCase()) : x })
/** Job titles mid-sentence: lowercase, except the parts that are always capitals. */
export const inline = (title: string) => title.split(' ').map(w => (KEEP.test(w.replace(/,$/, '')) ? w : w.toLowerCase())).join(' ')
/** "an 84", "a 91" */
export const anNumber = (n: number) => `${/^(8|11$|18$)/.test(String(n)) ? 'an' : 'a'} ${n}`
export const withArticle = (title: string) => `${/^([aeio]|under|un[^i])/i.test(title) && !/^(one)/i.test(title) ? 'an' : 'a'} ${inline(title)}`

export function bump(life: Life, key: StatKey, by: number) { life.stats[key] = clamp(life.stats[key] + by, 0, 100) }

export const cityCost = (id: string) => cityById(id).cost
export const cityPay = (id: string) => cityById(id).pay
/** Still growing up: school, allowance and somebody else paying the rent. */
export const isMinor = (life: Life) => life.age < 18
export const parentsOf = (life: Life) => life.people.filter(p => (p.role === 'mother' || p.role === 'father') && p.alive)

/** A three point pay band: 0 is low, 0.5 is mid, 1 is high. */
export function band(pay: readonly number[], t: number): number {
  const p = clamp(t, 0, 1)
  return p < 0.5 ? lerp(pay[0], pay[1], p * 2) : lerp(pay[1], pay[2], (p - 0.5) * 2)
}
export function bandPosition(pay: readonly number[], amount: number): number {
  if (amount <= pay[1]) return clamp((amount - pay[0]) / Math.max(1, pay[1] - pay[0]), 0, 1) * 0.5
  return 0.5 + clamp((amount - pay[1]) / Math.max(1, pay[2] - pay[1]), 0, 1) * 0.5
}
export const uid = (life: Life, prefix: string) => `${prefix}${++life.count}`
export const invested = (life: Life) => life.money.brokerage + life.money.k401 + life.money.roth + life.money.firmCapital
export const totalDebt = (life: Life) => life.money.card + sum(life.money.loans.map(l => l.balance))
export const carsValue = (life: Life) => sum(life.garage.map(c => c.value))
export const homesValue = (life: Life) => sum(life.homes.map(h => h.value))
export const homeDebt = (life: Life) => sum(life.money.loans.filter(l => l.kind === 'home').map(l => l.balance))
/** What your own business would sell for today. */
/** Everything you own of every business, and what the parent company holds. */
export const firmValue = (life: Life) => allFirms(life).reduce((n, o) => n + valueOf(o.job.firm!, o.perf), life.holding?.cash ?? 0)
/** Stock you could sell tomorrow. Shares in a company nobody trades are only paper, so they don't count. */
export const stockValue = (life: Life) => sum((life.career.aero?.stock ?? []).filter(s => AERO.employers.find(e => e.name === s.employer)?.stock?.open).map(s => s.value))
export const netWorth = (life: Life) => life.money.cash + invested(life) + carsValue(life) + homesValue(life) + firmValue(life) + stakeInFund(life) + keptValue(life) + stockValue(life) - totalDebt(life)
export const relAverage = (life: Life) => {
  // The people you live with count for more than the ones you see at Thanksgiving, and an ex does not count at all
  const alive = life.people.filter(p => p.alive && p.role !== 'ex')
  const weight = (p: Life['people'][number]) => (p.role === 'spouse' ? 2.5 : p.role === 'partner' || p.role === 'fiance' ? 2 : p.role === 'child' ? 1.5 : p.role === 'inlaw' || p.role === 'childlaw' || p.role === 'grandchild' ? 0.4 : 1)
  return alive.length ? sum(alive.map(p => p.rel * weight(p))) / sum(alive.map(weight)) : 30
}
export function regret(life: Life, text: string, size: number) { life.tally.regrets.push({ text, size }) }
export function win(life: Life, text: string, size: number) { life.tally.bestDeal.push({ text, size }) }
export const eduRank: Record<string, number> = { none: 0, certificate: 0, ged: 1, hs: 1, some: 2, associate: 3, bachelor: 4, master: 5, professional: 6 }
