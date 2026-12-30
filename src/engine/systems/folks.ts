// Your parents' money, home and cars. What they really earn and save decides how the family is doing.
import { FAMILY, HAPPEN, HOMES, HOODS, carName, careerById, cityById } from '../data'
import { hash, Rng, stream } from '../rng'
import type { Folks, FolksHome, Life, Person, Wealth } from '../types'
import { clamp, fresh, inline, round, say, sum } from '../util'
import { factoryColors } from './dealers'
import { birthHood, hoodNow, hoodOf, hoodsIn, type Hood } from './hoods'
import { fillPay, startWork } from './past'
import { findWork, retire, traitOf } from './people'

const F = FAMILY.folks
const LADDER = ['poor', 'working', 'middle', 'upper', 'rich'] as const
const placesOf = (w: Wealth) => FAMILY.levels[w].places
export const parentsNow = (life: Life) => life.people.filter(p => p.alive && (p.role === 'mother' || p.role === 'father'))
/** What comes into the house in a year. A job somebody just lost is gone, and a pension is smaller. */
export const folksPay = (life: Life) => sum(parentsNow(life).map(p => p.work?.pay ?? p.pension ?? 0))
/** Where that puts them on the bands: pay and savings, moved by what the city pays, and thinner in two houses. */
const standNow = (life: Life, saved: number) => ((folksPay(life) + saved * F.draw) / cityById(life.setup.city).pay) * (life.folks?.apart ? F.apart : 1) / climbed(life)
/** Most people earn more at 45 than at 30, so the same family has to clear a higher line by then. */
function climbed(life: Life) {
  const ages = parentsNow(life).map(p => p.age)
  const born = ages.length ? sum(ages) / ages.length - life.age : 50
  return 1 + F.climb * clamp(Math.min(life.age, 50 - born), 0, 30)
}
const levelOf = (n: number) => F.bands.filter(b => n >= b).length

// ---- The day you are born ----
/** Two parents with real jobs, picked at random from everything that adds up to the family you chose. */
export function startFolks(life: Life, rng: Rng) {
  const at = LADDER.indexOf(life.wealth)
  const parents = parentsNow(life)
  const [lo, hi] = F.start[life.wealth]
  const saved = round(rng.range(lo, hi), 100)
  const [low, high] = [F.bands[at - 1] ?? 0, F.bands[at] ?? Infinity]
  let best = Infinity, picked: (Person['work'] | null)[] = []
  const stays = parents.map(p => parents.length > 1 && rng.chance(F.home[p.role as 'mother']))
  if (stays.every(Boolean)) stays[0] = false
  const pay = cityById(life.city).pay
  for (let i = 0; i < 40 && best > 0; i++) {
    // The kind of work comes first and every kind is as likely. How far along they are is what gets fitted to the family
    const wide = i > 14 ? 2 : 1
    const kinds = parents.map(p => findWork(life, LADDER[clamp(at + rng.int(-wide, at ? wide : 0), 0, 4)], p.age, traitOf(p).drive, rng).careerId)
    for (let j = 0; j < 8 && best > 0; j++) {
      const jobs = parents.map((p, n) => findWork(life, 'middle', p.age, rng.range(0, 1), rng, { [kinds[n]]: 1 }))
      const stand = (sum(jobs.map((w, n) => (stays[n] ? 0 : w.pay))) + saved * F.draw) / pay
      const miss = stand < low ? low / stand - 1 : stand >= high ? stand / high - 1 : 0
      if (miss < best) { best = miss; picked = jobs }
    }
  }
  parents.forEach((p, n) => {
    if (stays[n]) { p.atHome = { job: picked[n]!, until: p.age + rng.int(F.home.until[0], F.home.until[1]) }; p.work = null } else p.work = picked[n]
  })
  life.folks = settleFolks(life, saved, rng)
}
/** The home, the cars and the savings, for a family whose jobs are already known. fit keeps the level they are on now where it is. */
export function settleFolks(life: Life, saved: number, rng: Rng): Folks {
  // Whoever stopped before pages kept it still has a pension coming in
  for (const p of parentsNow(life)) if (p.retired !== undefined) p.pension ??= Math.round((p.past?.work.at(-1)?.end ?? 0) * F.pension)
  const at = LADDER.indexOf(life.wealth)
  const stand = standNow(life, saved)
  const [low, high] = [(F.bands[at - 1] ?? 0) * 1.04, (F.bands[at] ?? Infinity) * 0.96]
  const target = clamp(stand, low, high)
  return {
    stand: Math.round(target), fit: stand > 0 ? Math.round((target / stand) * 1000) / 1000 : 1, saved: Math.round(saved),
    home: homeIn(life, birthHood(life), rng.int(0, 2), 0), was: [],
    cars: F.cars[life.wealth].slice(0, Math.max(1, parentsNow(life).length)).map(kind => newCar(rng, kind, 0)),
  }
}
/** Savings for a family nobody ever counted, by how long the parents have worked. */
export function guessSaved(life: Life): number {
  // What a parent was left is known to the dollar, and part of it is the house
  const left = parentsNow(life).filter(p => p.estate !== undefined)
  if (left.length) return Math.round(sum(left.map(p => p.estate!)) * 0.6)
  const [lo, hi] = F.start[life.wealth]
  const years = Math.max(0, ...parentsNow(life).map(p => Math.min(p.age, 65) - 30))
  return Math.round((lo + hi) / 2 + folksPay(life) * F.save[life.wealth] * years)
}
function homeIn(life: Life, hood: Hood, i: number, from: number): FolksHome {
  const p = placesOf(life.wealth)[i]
  return { name: p.name, hood: hood.name, own: p.own, value: round(hood.home * p.size * (life.world.homes || 1), 1000), from }
}
type Kind = keyof typeof FAMILY.firstCar.cars
function newCar(rng: Rng, kind: string, from: number, not: string[] = []) {
  const list = FAMILY.firstCar.cars[kind as Kind].filter(id => !not.includes(id))
  const id = rng.pick(list.length ? list : FAMILY.firstCar.cars[kind as Kind])
  return { id, color: rng.pick(factoryColors(id, false)), from }
}

// ---- Every year ----
export function folksYear(life: Life) {
  const f = life.folks
  const parents = parentsNow(life)
  if (!f || !parents.length) return
  const rng = stream(life, 'folks')
  const pay = folksPay(life)
  const usual = sum(parents.map(p => (p.work ?? p.was ?? p.atHome?.job)?.pay ?? p.pension ?? 0))
  const done = parents.every(p => p.retired !== undefined)
  // Savings grow with what they earn. A year out of work and the years after work eat into them
  f.saved = Math.max(0, Math.round(f.saved * (1 + F.grow) + (done ? -f.saved * F.spend : pay * F.save[life.wealth]) - (done || pay >= usual ? 0 : (usual - pay) * F.live)))
  if (f.home.own) f.home.value = Math.round(f.home.value * (1 + life.world.homeGrowth + HOMES.market.own.basic))
  f.stand = Math.round(f.stand + (standNow(life, f.saved) * f.fit - f.stand) * F.pace)
  levels(life, f, rng, done)
  cars(life, f, rng)
}
/** One level at a time, and only once it is clearly over the line. After work ends, the family is what it is. */
function levels(life: Life, f: Folks, rng: Rng, done: boolean) {
  if (done || (f.moved !== undefined && life.turn - f.moved < F.wait)) return
  const at = LADDER.indexOf(life.wealth)
  const way = levelOf(f.stand / (1 + F.slack)) > at ? 1 : levelOf(f.stand / (1 - F.slack)) < at ? -1 : 0
  if (!way) return
  life.wealth = LADDER[at + way]
  f.moved = life.turn
  const name = FAMILY.levels[life.wealth].name.toLowerCase()
  if (life.age < 25) say(life, 'home', way < 0 ? `Things are tighter at home now. Your family is ${name}.` : `There is more room to breathe at home. Your family is ${name} now.`)
  if (rng.chance(F.moves)) moveFolks(life, way > 0 ? 'up' : 'down', rng)
}
/** A new address, in the kind of neighborhood the family can pay for now. */
export function moveFolks(life: Life, way: 'up' | 'down' | 'gift', rng: Rng) {
  const f = life.folks
  if (!f) return
  const tiers = HOODS.born[life.wealth] as string[]
  const inTown = hoodsIn(life.setup.city)
  const fits = inTown.filter(h => h.name !== f.home.hood && tiers.includes(h.tier) && (way !== 'down' || h.home <= (hoodOf(life.setup.city, f.home.hood)?.home ?? Infinity)))
  const rest = inTown.filter(h => h.name !== f.home.hood)
  const hood = rng.pick(fits.length ? fits : rest.length ? rest : inTown)
  const list = placesOf(life.wealth)
  // Trading down means the smallest place that fits this family, and never the same kind they left
  const sizes = list.map((p, i) => ({ i, size: p.size, name: p.name })).filter(p => p.name !== f.home.name).sort((a, b) => a.size - b.size)
  const next = homeIn(life, hood, way === 'down' ? sizes[0].i : rng.pick(sizes).i, life.age)
  // What the old house was worth beyond its loan goes into savings when they trade down
  if (f.home.own && !next.own) f.saved += Math.round(equityOf(life, f.home) * 0.92)
  const { value: _value, ...old } = f.home
  f.was = [...f.was, { ...old, to: life.age }].slice(-6)
  f.home = way === 'gift' ? { ...next, name: 'House on the corner', own: true, hood: old.hood } : next
  if (way === 'gift') return
  const words = { place: inline(f.home.name), hood: f.home.hood }
  const key = life.housing !== 'parents' ? 'movedAway' : way === 'up' ? 'moveUp' : 'moveDown'
  say(life, 'home', fresh(life, rng, HAPPEN.lines[key]).replace('{place}', words.place).replace('{hood}', words.hood))
}
function cars(life: Life, f: Folks, rng: Rng) {
  const kinds = F.cars[life.wealth]
  const want = Math.max(1, Math.min(kinds.length, parentsNow(life).length))
  f.cars.forEach((c, i) => {
    if (life.age - c.from < F.keep || !rng.chance(F.swap)) return
    f.cars[i] = newCar(rng, kinds[Math.min(i, kinds.length - 1)], life.age, f.cars.map(x => x.id))
    if (life.age > 3 && life.housing === 'parents') say(life, 'home', fresh(life, rng, HAPPEN.lines.car).replace('{car}', carName(f.cars[i].id)))
  })
  if (f.cars.length > want) f.cars.pop()
  else if (f.cars.length < want && rng.chance(0.5)) f.cars.push(newCar(rng, kinds[f.cars.length], life.age, f.cars.map(x => x.id)))
}
/** The second car goes first. */
export function sellCar(life: Life) { if (life.folks && life.folks.cars.length > 1) life.folks.cars.pop() }
/** The family car that is yours now. They buy another one like the family can pay for. */
export function handOver(life: Life, modelId: string) {
  const f = life.folks
  const i = f?.cars.findIndex(c => c.id === modelId) ?? -1
  if (!f || i < 0) return
  const kinds = F.cars[life.wealth]
  f.cars[i] = newCar(stream(life, 'handover'), kinds[Math.min(i, kinds.length - 1)], life.age, f.cars.map(c => c.id))
}

// ---- What they leave ----
/** The part of the house that is paid off. */
export const equityOf = (life: Life, h: FolksHome) => (h.own ? h.value * clamp((life.age - h.from + (h.from ? 3 : 6)) / F.down, 0, 1) : 0)
/** Savings and the house, after the last years took their part. */
export function folksEstate(life: Life, rng: Rng): number {
  const f = life.folks!
  return (f.saved + equityOf(life, f.home)) * rng.range(F.end[0], F.end[1])
}
/** Life insurance, when somebody dies with a job. */
export function cover(life: Life, p: Person) { if (life.folks && p.work) life.folks.saved += Math.round(p.work.pay * F.cover) }
/** The neighborhood you live in while you live with them. */
export const folksHood = (life: Life): Hood => { const h = life.folks && hoodOf(life.setup.city, life.folks.home.hood); return hoodNow(life, life.setup.city, h || birthHood(life)) }

/** Groups that hold very different work, so only the same job counts. */
const LOOSE = ['business', 'field', 'sports', 'playing']
/** Whether a parent works in the same field, or used to. */
export function parentIn(life: Life, careerId: string): Person | undefined {
  const groupOf = (id: string) => careerById(id).group
  const group = groupOf(careerId)
  return parentsNow(life).find(p => p.rel >= HAPPEN.help.rel && [p.work?.careerId, p.was?.careerId, p.atHome?.job.careerId, ...(p.past?.work.map(s => s.careerId) ?? [])].some(id => id && (id === careerId || (groupOf(id) === group && !LOOSE.includes(group)))))
}

// ---- Old saves ----
/** Parents who were stuck between jobs get one, or retire, and everybody gets the raises and the history they were missing. */
export function catchUpFolks(life: Life) {
  for (const p of life.people) if (p.alive) fillPay(life, p)
  for (const p of parentsNow(life)) {
    const rng = new Rng(hash(`${life.seed}|catchup|${p.id}`))
    const last = p.past?.work.at(-1)
    const recent = last && last.to !== null && p.age - last.to < 1 && !!p.was
    if (p.work && !p.atHome) {
      // Years of raises nobody ever gave them, up to what the job tops out at
      const def = careerById(p.work.careerId)
      const top = def.levels[p.work.level]
      const years = Math.min(20, p.age - (last && last.to === null ? last.steps.at(-1)!.age : p.age - 4))
      if (!top.special && !p.work.title) p.work.pay = Math.max(p.work.pay, Math.min(round(top.pay[2] * (1 + (cityById(life.city).pay - 1) * def.cityAdjust), 100), round(p.work.pay * Math.pow(1.012, years), 100)))
      if (last && last.to === null) last.end = p.work.pay
    } else if (!p.work && !p.atHome && p.retired === undefined) {
      if (p.age >= 64 || (p.age >= 60 && !p.was)) {
        retire(p)
        p.retired = last?.to ?? Math.min(p.age, 62)
        p.pension = round((last?.end ?? 0) * F.pension, 100)
      } else if (recent) p.out = p.age
      else {
        const from = p.was ?? (last ? { careerId: last.careerId, level: Math.max(0, careerById(last.careerId).levels.findIndex(l => l.title === last.steps.at(-1)!.title)), pay: last.end ?? 0 } : null)
        startWork(life, p, from && from.pay ? { ...from, pay: round(from.pay * rng.range(0.9, 1.05), 100) } : findWork(life, life.wealth, p.age, traitOf(p).drive, rng), rng, HAPPEN.why.laidoff)
      }
    }
  }
  if (parentsNow(life).length) life.folks = settleFolks(life, guessSaved(life), new Rng(hash(`${life.seed}|folks`)))
}
