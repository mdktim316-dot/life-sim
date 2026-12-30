// One business, three that help each other, three that do not, and a private equity firm. Run it after changing several, crew, partners, equity or world numbers.
import { careerById } from '../src/engine/data'
import { allFirms, bossStanding, firmOf, mostOpen, safePace, viewAs } from '../src/engine/firms'
import { canBuy, raiseStanding, worthOfDeal } from '../src/engine/equity'
import { EQUITY } from '../src/engine/data'
import { perform, type Action } from '../src/engine'
import { netWorth } from '../src/engine/util'
import { grad } from '../tests/helpers'

const [count = 60, which = ''] = process.argv.slice(2)
const n = Number(count)
const at = (list: number[], q: number) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))]
const short = (x: number) => (Math.abs(x) >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : `${Math.round(x / 1000)}k`)
const PLANS: Record<string, string[]> = { one: ['coffee_shop'], related: ['coffee_shop', 'food_truck', 'restaurant'], unrelated: ['coffee_shop', 'auto_shop', 'gym'], fund: [] }

function run(list: string[], seed: number) {
  const life = grad({}, seed)
  Object.assign(life, { age: 30, turn: 30 })
  Object.assign(life.career, { expYears: 8, perf: 64, licenses: ['cpa'], exp: { food: 8, sales: 8, business: 6, trade: 8 }, hard: { food: 3, business: 3 } })
  Object.assign(life, { credit: 720 })
  life.stats.health = 75
  life.money.studentPlan = 'standard'
  life.money.cash = list.length ? careerById(list[0]).startCost! * 1.6 + 25000 : 1500000
  const act = (a: Action) => perform(life, a)
  const cards: Record<string, number> = {}
  const answer = () => {
    for (let g = 0; life.pending.length && g < 40; g++) {
      const p = life.pending[0]
      cards[p.kind] = (cards[p.kind] ?? 0) + 1
      const pick = ['firmCall', 'peExit'].includes(p.kind) ? p.options.find(o => o.id === 'no' || o.id === 'go') : undefined
      act({ t: 'choose', option: (pick ?? p.options.find(o => !o.disabled)!).id })
    }
  }
  if (list.length) { const e = act({ t: 'startCareer', careerId: list[0] }); if (e) throw new Error(e) }
  else {
    life.sold = [{ name: 'Old', careerId: 'gym', places: 9, to: '', turn: 1, price: EQUITY.own.sold }]
    life.stats.reputation = 80
    const e = act({ t: 'startFund' })
    if (e) throw new Error(e)
  }
  let years = 0
  while (!life.dead && life.age < 66 && (allFirms(life).length || life.fund)) {
    years++
    answer()
    act({ t: 'effort', value: life.stats.stress > 80 ? 'mid' : 'high' })
    act({ t: 'freeTime', value: life.stats.stress > 60 ? 'rest' : 'fitness' })
    const next = list.find(id => !allFirms(life).some(o => o.job.careerId === id))
    if (next && firmOf(life) && firmOf(life)!.places >= 3 && life.money.cash > careerById(next).startCost! * 1.5 + 30000) act({ t: 'startCareer', careerId: next, keep: true })
    for (const { job } of allFirms(life)) {
      const firm = job.firm!.id
      const see = viewAs(life, firm), f = firmOf(see)!
      act({ t: 'firmKeep', value: 'some', firm } as Action)
      if (f.boss === 'you' && f.places >= 3 && bossStanding(see, 'manager').status === 'ready') act({ t: 'firmBoss', value: 'manager', firm } as Action)
      if (f.boss === 'manager' && f.places >= 11 && bossStanding(see, 'office').status === 'ready') act({ t: 'firmBoss', value: 'office', firm } as Action)
      const k = Math.min(Math.max(mostOpen(see, 'cash'), mostOpen(see, 'loan')), safePace(f))
      if (k > 0 && life.money.cash > 25000) act({ t: 'grow', n: k, pay: mostOpen(see, 'cash') >= k * 2 ? 'cash' : 'loan', firm } as Action)
    }
    const fund = life.fund
    if (fund) {
      for (const d of [...fund.deals]) if (life.turn - d.since >= 5 || worthOfDeal(d) > d.equity * 2.5) act({ t: 'deal', act: 'sell', id: d.id })
      for (const d of (fund.offers ?? []).slice(0, EQUITY.deal.studies)) { act({ t: 'deal', act: 'study', id: d.id }); if (d.luck > -0.6 && canBuy(fund, d)) act({ t: 'deal', act: 'buy', id: d.id }) }
      if (raiseStanding(life).status === 'ready') act({ t: 'raiseFund' })
    }
    act({ t: 'age' })
  }
  answer()
  return { life, cards, years, worth: netWorth(life), firms: allFirms(life).length }
}
for (const [name, list] of Object.entries(PLANS)) {
  if (which && which !== name) continue
  const all = Array.from({ length: n }, (_, i) => run(list, i + 1))
  const years = all.reduce((a, r) => a + r.years, 0)
  const kinds = [...new Set(all.flatMap(r => Object.keys(r.cards)))]
  console.log(`${name}: net worth at the end ${[0.1, 0.5, 0.9].map(q => short(at(all.map(r => r.worth), q))).join(' / ')} (low, middle, high), ran ${(years / n).toFixed(0)} years, still own ${all.reduce((a, r) => a + r.firms, 0) / n}, died ${all.filter(r => r.life.dead).length}`)
  console.log(`  cards a year: ${kinds.map(k => `${k} ${(all.reduce((a, r) => a + (r.cards[k] ?? 0), 0) / years).toFixed(2)}`).join(', ')}`)
  if (list.length === 0) console.log(`  funds raised ${(all.reduce((a, r) => a + (r.life.fund?.n ?? 0), 0) / n).toFixed(1)}`)
}
