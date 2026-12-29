// Bots that play whole lives with a fixed plan, so balance can be measured instead of guessed.
import { newLife, perform, type Action, type Life, type Opening, type Setup } from '../src/engine'
import { careerById, CPA, SPECIALTIES } from '../src/engine/data'
import { hash, Rng } from '../src/engine/rng'
import { clamp, invested, netWorth } from '../src/engine/util'
import { matchOdds } from '../src/engine/careers/medicine'
import { canSitCpa, choicePassed } from '../src/engine/careers/accounting'
import { matchTerms } from '../src/engine/systems/money'
import { canStudyMcat } from '../src/engine/systems/school'

export type PathId = 'accounting' | 'banking' | 'medicine' | 'trade' | 'teaching' | 'retail'
export type Style = 'saver' | 'spender'
export const PATHS: PathId[] = ['accounting', 'banking', 'medicine', 'trade', 'teaching', 'retail']

const CITY = ['chicago', 'dallas', 'atlanta', 'philadelphia', 'denver', 'columbus', 'phoenix']
export function setupFor(path: PathId, seed: number): Setup {
  const rng = new Rng(hash(`bot|${path}|${seed}`))
  const wealth = rng.weighted(['low', 'modest', 'middle', 'comfortable', 'wealthy'] as const, w => ({ low: 18, modest: 27, middle: 35, comfortable: 16, wealthy: 4 })[w])
  const pronoun = rng.pick(['she', 'he'] as const)
  const base = { first: 'Sam', last: 'Test', pronoun, wealth, city: rng.pick(CITY), cash: 2500 }
  const grad = (major: string, schoolType: string, stats: Setup['stats'], loans: number, premed = false): Setup => ({ ...base, mode: 'grad', major, schoolType, stats, loans, premed, carId: 'civic_2005' })
  switch (path) {
    case 'accounting': return grad('accounting', 'in_state', { smarts: 64, discipline: 65, looks: 50, health: 56 }, 24000)
    case 'banking': return { ...grad('finance', rng.pick(['ivy', 'private']), { smarts: 75, discipline: 70, looks: 45, health: 45 }, 26000), city: 'new_york', gpa: 3.75 }
    case 'medicine': return { ...grad('biology', 'in_state', { smarts: 80, discipline: 70, looks: 40, health: 45 }, 24000, true), gpa: 3.75 }
    case 'teaching': return grad('education', 'in_state', { smarts: 58, discipline: 60, looks: 55, health: 62 }, 24000)
    case 'trade': return { ...base, mode: 'eighteen', path: 'trade', stats: { smarts: 52, discipline: 62, looks: 55, health: 66 } }
    case 'retail': return { ...base, mode: 'eighteen', path: 'work', stats: { smarts: 50, discipline: 58, looks: 60, health: 67 } }
  }
}
const WANT: Record<PathId, string[]> = {
  accounting: ['public_tax', 'public_audit', 'industry_accounting', 'corporate_finance'], banking: ['investment_banking', 'private_equity', 'corporate_development', 'corporate_finance'],
  medicine: ['medicine', 'field'], teaching: ['teacher'], trade: ['electrician', 'electrical_contractor'], retail: ['retail'],
}
const rank = (path: PathId, id: string) => { const i = WANT[path].indexOf(id); return i < 0 ? 9 : i }

export function playLife(path: PathId, style: Style, seed: number, onYear?: (life: Life) => void): Life {
  const life = newLife(setupFor(path, seed), seed)
  const rng = new Rng(hash(`choices|${seed}|${style}`))
  const act = (a: Action) => perform(life, a)
  const saver = style === 'saver'

  const answer = () => {
    let guard = 0
    while (life.pending.length && guard++ < 30) {
      const card = life.pending[0]
      const open = card.options.filter(o => !o.disabled)
      if (!open.length) throw new Error(`No way out of: ${card.title} ${JSON.stringify(card.options)}`)
      let pick = rng.pick(open).id
      if (card.kind === 'offer') {
        const o = card.data!.opening as Opening
        const better = !life.career.job || (rank(path, o.careerId) < rank(path, life.career.job.careerId)) || o.pay > life.career.job.pay * 1.05
        pick = better ? 'yes' : 'no'
      } else if (card.kind === 'graduate') {
        const offers = card.data!.offers as Opening[]
        const best = offers.map((o, i) => ({ i, r: rank(path, o.careerId) })).sort((a, b) => a.r - b.r)[0]
        pick = path === 'medicine' && open.some(o => o.id === 'med') ? 'med' : open.some(o => o.id === 'accepted') ? 'accepted' : best ? `job${best.i}` : 'none'
      } else if (card.kind === 'school') pick = 'yes'
      else if (card.kind === 'rank') {
        const good = SPECIALTIES.filter(s => matchOdds(life, s.id) > 0.6).sort((a, b) => b.pay - a.pay)[0]
        pick = open.some(o => o.id === 'research') ? rng.pick(['soap:family', 'soap:pediatrics']) : (good?.id ?? 'family')
      } else if (card.kind === 'partner') pick = 'loan'
      else if (card.kind === 'master') pick = 'yes'
      const error = act({ t: 'choose', option: pick })
      if (error) throw new Error(`${card.kind} ${pick}: ${error}`)
    }
    if (guard >= 30) throw new Error('Decisions never ran out')
  }

  const job = () => life.career.job
  answer()
  while (!life.dead && life.age < 121) {
    const m = life.money
    if (saver) {
      act({ t: 'lifestyle', value: life.age < 25 ? 'frugal' : (job()?.pay ?? 0) > 150000 ? 'comfortable' : 'normal' })
      act({ t: 'save', key: 'k401', value: Math.max(matchTerms(life).upTo, 0.08) })
      act({ t: 'save', key: 'roth', value: 0.5 })
      if (life.age % 5 === 0 && m.cash > 80000) act({ t: 'invest', amount: m.cash - 50000 })
      for (const l of m.loans) if (l.rate > 0.075 && m.cash > 15000) { act({ t: 'prepay', loanId: l.id, amount: m.cash - 12000 }); break }
    } else {
      const pay = job()?.pay ?? 0
      act({ t: 'lifestyle', value: life.age > 26 && pay > 160000 ? 'lavish' : pay > 62000 ? 'comfortable' : 'normal' })
      act({ t: 'save', key: 'k401', value: life.age > 45 ? 0.05 : 0.02 })
      act({ t: 'save', key: 'roth', value: 0 })
      act({ t: 'save', key: 'brokerage', value: 0 })
      if (life.age > 25 && pay > 50000) act({ t: 'housing', value: 'alone' })
    }
    if (life.housing === 'parents' && life.age > 23) act({ t: 'housing', value: 'roommates' })
    if (saver && life.age > 28) act({ t: 'housing', value: 'alone' })
    act({ t: 'freeTime', value: life.stats.stress > 66 ? 'rest' : life.age % 3 === 0 ? 'fitness' : 'people' })
    act({ t: 'effort', value: path === 'banking' ? 'mid' : life.age < 35 ? 'high' : 'mid' })

    // Work
    if (!job() && !life.edu.current && !life.career.retired) {
      const list = [...life.career.openings].sort((a, b) => rank(path, a.careerId) - rank(path, b.careerId) || b.odds - a.odds)
      for (const o of list.slice(0, 2).concat(list.filter(x => x.odds > 0.5).slice(0, 1))) {
        if (job()) break
        act({ t: 'applyJob', openingId: o.id })
        answer()
      }
    } else if (job() && path === 'accounting' && job()!.careerId === 'industry_accounting' && life.age < 25) {
      const o = life.career.openings.find(x => x.careerId.startsWith('public'))
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    } else if (job() && life.career.passedOver > 1) {
      const o = life.career.openings.find(x => rank(path, x.careerId) < 9 && x.pay > job()!.pay * 1.08)
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    }
    else if (job() && rank(path, job()!.careerId) === 9 && life.age < 60) {
      // Took whatever was open after a layoff: keep trying to get back
      const o = life.career.openings.filter(x => rank(path, x.careerId) < 9 && x.pay > job()!.pay).sort((a, b) => b.odds - a.odds)[0]
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    }
    // Savers would rather take the penalty than default on everything
    if (saver && m.cash < 2000 && m.k401 > 20000 && (m.card > 5000 || m.loans.some(l => l.missed > 0))) act({ t: 'withdraw401k', amount: Math.min(m.k401, 1.4 * (m.card + 4000)) })
    // Half of the electricians try their own shop once they have the license and a cushion
    if (path === 'trade' && seed % 2 === 0 && life.age >= 32 && m.cash > 60000 && job()?.careerId === 'electrician') {
      const o = life.career.openings.find(x => x.careerId === 'electrical_contractor')
      if (o) act({ t: 'applyJob', openingId: o.id })
    }
    if (path === 'accounting' && canSitCpa(life)) {
      const left = CPA.sections.filter(s => !(s.id in life.career.cpa.passed) && (s.core || (!choicePassed(life) && s.id === 'TCP'))).map(s => s.id)
      act({ t: 'cpaPlan', sections: left.slice(0, 2), study: 'steady' })
    }
    if (path === 'medicine' && !life.career.licenses.includes('physician') && !life.edu.current && job()?.careerId !== 'medicine' && life.age < 28) {
      if (canStudyMcat(life) && (life.edu.mcat ?? 0) < 508) act({ t: 'studyMcat', value: true })
      act({ t: 'applySchool', programId: 'med', major: null })
      answer()
    }

    // Cars
    const pay = job()?.pay ?? 0
    const car = life.garage[0]
    if (saver) {
      if (!car && m.cash > 14500) act({ t: 'buyCar', modelId: 'corolla_2012', color: 'silver', pay: 'cash', down: 0, months: 0, tradeIn: null })
      else if (!car && pay > 25000) act({ t: 'buyCar', modelId: 'civic_2005', color: 'blue', pay: m.cash > 4500 ? 'cash' : 'loan', down: 0, months: 36, tradeIn: null })
      else if (car && car.condition < 35 && m.cash > 25000) act({ t: 'buyCar', modelId: 'corolla_2012', color: 'white', pay: 'cash', down: 0, months: 0, tradeIn: car.id })
    } else if (pay > 0 && (!car || life.age - car.boughtAge >= 6)) {
      const order = ['z06_2027', 'c8_2021', 'c43_2023', 'bmw3_2020', 'grand_cherokee_2016', 'corolla_2012', 'civic_2005']
      for (const id of order) if (!act({ t: 'buyCar', modelId: id, color: 'black', pay: 'loan', down: Math.max(0, m.cash * 0.4), months: 72, tradeIn: car?.id ?? null })) break
    }

    // Goals and leaving work
    if (life.age === 25 || life.age === 23) act({ t: 'addGoal', kind: 'networth', target: saver ? 1000000 : 250000, byAge: 60 })
    if (life.age === 30) act({ t: 'addGoal', kind: 'debtfree', target: 0, byAge: 45 })
    const spend = m.sheet ? m.sheet.living + m.sheet.housing + m.sheet.cars : 50000
    if (!life.career.retired && !life.edu.current && ((saver && life.age >= 57 && invested(life) + m.cash > spend * 27) || life.age >= (saver ? 67 : 69))) act({ t: 'retire' })
    
    const error = act({ t: 'age' })
    if (error) throw new Error(error)
    answer()
    check(life)
    onYear?.(life)
  }
  if (!life.dead) throw new Error('This life never ended')
  return life
}

/** Things that must be true every single year. */
export function check(life: Life) {
  const bad = (what: string) => { throw new Error(`${what} at ${life.age}, seed ${life.seed}`) }
  for (const [k, v] of Object.entries(life.stats)) if (!(v >= 0 && v <= 100)) bad(`${k} is ${v}`)
  for (const k of ['cash', 'brokerage', 'k401', 'roth', 'card'] as const) if (!Number.isFinite(life.money[k]) || life.money[k] < -0.01) bad(`${k} is ${life.money[k]}`)
  for (const l of life.money.loans) if (!Number.isFinite(l.balance) || l.balance < 0) bad(`${l.name} is ${l.balance}`)
  for (const c of life.garage) if (!(c.value >= 0)) bad(`${c.modelId} is worth ${c.value}`)
  if (!Number.isFinite(netWorth(life))) bad('net worth is not a number')
  if (life.career.job && !(life.career.job.pay > 0)) bad(`pay is ${life.career.job.pay}`)
  const last = life.log[life.log.length - 1]
  if (last && /undefined|NaN|\[object|\{\w+\}/.test(last.text)) bad(`log says: ${last.text}`)
}
export const at = (life: Life, age: number) => life.snapshots.find(s => s.age === age)
export const careerName = (id: string) => careerById(id).name
export const median = (list: number[]) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(clamp(s.length / 2, 0, s.length - 1))] : 0 }
export const quantile = (list: number[], q: number) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(clamp(s.length * q, 0, s.length - 1))] : 0 }
