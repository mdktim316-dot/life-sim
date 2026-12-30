// Checks the links between people, work and homes over 150 lives. Run: npx tsx sim/links.ts 150 people & npx tsx sim/links.ts 150 homes
import { MORE, PATHS, median, playLife, quantile, type Drive } from './bots'
import { newLife, randomSetup } from '../src/engine'
import { CITIES, careerById } from '../src/engine/data'
import { economyYear } from '../src/engine/systems/economy'
import { homeValue, homesYear } from '../src/engine/systems/homes'
import { doing } from '../src/engine/systems/people'

const N = Number(process.argv[2] ?? 150)
const part = process.argv[3]
const all = [...PATHS, ...MORE]
let years = 0, low = 0, noBoss = 0, parents = 0, startNone = 0, long = 0, idle = 0, parentYears = 0, worked = 0, noRaise = 0
for (let i = 0; i < (part === 'homes' ? 0 : N); i++) {
  const run = new Map<string, number>(), worst = new Map<string, number>(), first = new Map<string, number>(), up = new Set<string>()
  let born = true
  playLife(all[i % all.length], i % 2 ? 'spender' : 'saver', i * 7919 + 5, {
    drive: (['hard', 'steady', 'coast'] as Drive[])[i % 3],
    onYear: l => {
      const job = l.career.job
      if (job && !job.firm && !job.own && !careerById(job.careerId).selfEmployed) {
        years++
        const boss = l.contacts.find(c => c.now && c.how === 'boss')
        if (!boss) noBoss++
        else if (boss.careerId === job.careerId && boss.level <= job.level && boss.title !== 'Executive' && !boss.seat) low++
      }
      for (const p of l.people) if (p.role === 'mother' || p.role === 'father') {
        if (!p.alive) continue
        const out = doing(p) === 'Between jobs'
        if (born) { parents++; if (out) startNone++ }
        if (p.age < 62) { parentYears++; if (out) idle++ }
        run.set(p.id, out ? (run.get(p.id) ?? 0) + 1 : 0)
        worst.set(p.id, Math.max(worst.get(p.id) ?? 0, run.get(p.id)!))
        if (l.age <= 18 && p.work) {
          if (!first.has(p.id)) first.set(p.id, p.work.pay)
          else if (p.work.pay > first.get(p.id)! * 1.02) up.add(p.id)
        }
      }
      born = false
    },
  })
  for (const n of worst.values()) if (n >= 6) long++
  worked += first.size
  noRaise += first.size - up.size
}
const pct = (n: number, of: number) => `${((n / Math.max(1, of)) * 100).toFixed(1)}%`
if (part !== 'homes') {
console.log(`${N} lives`)
console.log(`Direct boss at or below you: ${pct(low, years)} of ${years} working years. No boss at all: ${pct(noBoss, years)}`)
console.log(`Parents between jobs: ${pct(startNone, parents)} in the first year, ${pct(idle, parentYears)} of years before 62, ${long} of ${parents} for six years or more in a row`)
console.log(`Working parents with no raise by 18: ${noRaise} of ${worked}, ${pct(noRaise, worked)}`)

}
// One average house, kept up, bought at 30 in cities all over
const growth: Record<number, number[]> = { 10: [], 20: [], 30: [] }
const market: number[] = []
const towns = CITIES.filter(c => c.home)
for (let i = 0; i < (part === 'people' ? 0 : N * 4); i++) {
  const l = newLife(randomSetup(i + 1), i + 1)
  l.city = towns[i % towns.length].id
  l.age = 29
  for (let y = 0; y < 30; y++) { l.turn++; economyYear(l) }
  const was = l.world.homes
  l.homes = [{ id: 'h', typeId: 'colonial', name: 'Test house', hood: '', city: l.city, color: '#fff', look: [0, 0, 0, 0, 0], beds: 3, baths: 2, size: 1800, age: 12, garage: 2, condition: 80, core: 400000, extra: 0, value: 400000, issue: null, issueCost: 0, boughtAge: 30, paid: 400000, put: 0, lived: 0, loanId: null, care: 'full', use: 'live', work: {}, history: [] }]
  l.housing = 'own'
  const paid = (l.homes[0].value = homeValue(l.homes[0]))
  for (let y = 1; y <= 30; y++) {
    l.turn++; l.age++
    economyYear(l); homesYear(l)
    if (growth[y]) growth[y].push(Math.pow(l.homes[0].value / paid, 1 / y) - 1)
  }
  market.push(Math.pow(l.world.homes / was, 1 / 30) - 1)
}
const p = (n: number) => `${(n * 100).toFixed(2)}%`
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
if (market.length) for (const y of [10, 20, 30]) console.log(`Home growth over ${y} years: ${p(mean(growth[y]))} a year on average, from ${p(quantile(growth[y], 0.1))} to ${p(quantile(growth[y], 0.9))} for the middle eight in ten, median ${p(median(growth[y]))}. Lost money: ${pct(growth[y].filter(g => g < 0).length, growth[y].length)}`)
if (market.length) console.log(`The market itself: ${p(mean(market))} a year`)
