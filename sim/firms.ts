// How far businesses get when somebody spends a working life pushing one. Run it after changing firms.json or a business in jobs.json.
import { BUSINESSES, FIRMS, careerById } from '../src/engine/data'
import { bossStanding, firmOf, openStanding, paceLeft, takeOf } from '../src/engine/firms'
import { perform, type Action, type Life } from '../src/engine'
import { grad } from '../tests/helpers'

const [lives = 120, only = '', push = 'hard'] = process.argv.slice(2)
const n = Number(lives)
const at = (list: number[], q: number) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))]
const short = (x: number) => (x >= 1e9 ? `${(x / 1e9).toFixed(1)}B` : x >= 1e6 ? `${(x / 1e6).toFixed(1)}M` : `${Math.round(x / 1000)}k`)

/** Opens at 30 with the money in hand and grows it whenever the checklist says yes. */
function run(id: string, seed: number): { best: number; places: number; closed: boolean; peak: number; life: Life } {
  const life = grad({}, seed)
  const def = careerById(id)
  Object.assign(life, { age: 30, turn: 30 })
  life.money.cash = def.startCost! * 1.6 + 25000
  life.credit = 720
  life.stats.health = 75
  life.career.licenses = ['cpa', 'attorney', 'dentist', 'veterinarian', 'master_electrician']
  life.career.exp = { [def.group]: 8, sales: 8, business: 3 }
  life.career.hard = { [def.group]: 3 }
  life.career.expYears = 8
  life.career.perf = 64
  life.money.studentPlan = 'standard'
  const act = (a: Action) => perform(life, a)
  const answer = () => { let g = 0; while (life.pending.length && g++ < 30) act({ t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }) }
  const error = act({ t: 'startCareer', careerId: id })
  if (error) throw new Error(`${id}: ${error}`)
  let peak = 0
  while (!life.dead && life.age < 66 && firmOf(life)) {
    answer()
    const f = firmOf(life)
    if (!f) break
    peak = Math.max(peak, takeOf(f))
    act({ t: 'effort', value: push === 'coast' ? 'low' : push === 'steady' ? 'mid' : life.stats.stress > 86 ? 'mid' : 'high' })
    act({ t: 'firmStaff', value: push === 'hard' ? 'extra' : 'right' })
    act({ t: 'firmKeep', value: push === 'coast' ? 'home' : push === 'steady' ? 'some' : 'most' })
    act({ t: 'freeTime', value: life.stats.stress > 60 ? 'rest' : 'fitness' })
    if (push !== 'coast') {
      if (f.boss === 'you' && f.places >= 3 && bossStanding(life, 'manager').status === 'ready') act({ t: 'firmBoss', value: 'manager' })
      if (f.boss === 'manager' && (f.places >= 11 || takeOf({ ...f, boss: 'office' }) > takeOf(f) * 0.7) && bossStanding(life, 'office').status === 'ready') act({ t: 'firmBoss', value: 'office' })
      for (let k = paceLeft(life); k > 0; k--) for (const pay of ['cash', 'loan'] as const) if (paceLeft(life) >= k && openStanding(life, k, pay).status === 'ready') act({ t: 'grow', n: k, pay })
    }
    act({ t: 'age' })
  }
  const best = life.career.best
  return { best: best?.sales ?? 0, places: best?.places ?? 1, closed: life.career.history.some(h => h.why === 'Closed' && h.careerId === id), peak, life }
}
const all: number[] = []
for (const def of BUSINESSES.filter(b => !only || only === 'all' || b.id === only)) {
  const got = Array.from({ length: n }, (_, i) => run(def.id, 4000 + i))
  all.push(...got.map(g => g.best))
  const share = (top: number) => `${Math.round((got.filter(g => g.best >= top).length / n) * 100)}%`.padStart(4)
  console.log(def.id.padEnd(22), 'closed', `${Math.round((got.filter(g => g.closed).length / n) * 100)}%`.padStart(4), ' sales $1M+', share(1e6), ' $10M+', share(1e7), ' $100M+', share(1e8), ' $1B+', share(1e9),
    ' places mid/90%/most', at(got.map(g => g.places), 0.5), at(got.map(g => g.places), 0.9), at(got.map(g => g.places), 1), ' best yearly pay mid/90%/most', short(at(got.map(g => g.peak), 0.5)), short(at(got.map(g => g.peak), 0.9)), short(at(got.map(g => g.peak), 1)))
}
console.log('all', FIRMS.figures.map(f => `${short(f)}+ ${((all.filter(x => x >= f).length / all.length) * 100).toFixed(1)}%`).join('  '))
