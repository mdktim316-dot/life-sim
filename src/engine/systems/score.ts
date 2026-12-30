import { firmTakers } from '../firms'
import { balance, careerById, carModel, carName, cityById, majorById } from '../data'
import type { Life, Person, ScorePart, Summary } from '../types'
import { clamp, inline, money, netWorth, sum } from '../util'
import { goalName } from './goals'
import { article, doing, firstName, kidsOf, spouseOf } from './people'
import { theHome } from './homes'

const list = (words: string[], gap = ', ') => (words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(gap)}${gap === ', ' ? '' : ';'} and ${words[words.length - 1]}`)
/** "a nurse manager", "who is nine" */
const after = (p: Person) => (p.work ? article(doing(p)) : p.age < 18 ? `who is ${p.age}` : p.kid?.school ? `a student at ${p.kid.school.name}` : `who is ${p.age}`)
/** Who gets what. A spouse normally takes half and the kids split the rest. The share of a child who has died goes to their own kids, and any family left stands in if there is nobody else. A child who works in your business gets it whole, and everybody splits the rest. */
export function heirsOf(life: Life): { person: Person; share: number; firm?: number }[] {
  const all = Math.max(0, Math.round(netWorth(life)))
  // Every business with a child working in it goes to that child
  const takers = firmTakers(life)
  let left = all
  const firmPart = new Map<string, number>()
  for (const t of takers) {
    const n = Math.min(left, Math.round(t.equity))
    left -= n
    firmPart.set(t.who.id, (firmPart.get(t.who.id) ?? 0) + n)
  }
  const estate = left
  const mate = spouseOf(life)
  const kids = kidsOf(life)
  const branches = [...kids.map(k => [k]), ...life.people.filter(p => p.role === 'child' && !p.alive).map(k => life.people.filter(p => p.alive && p.role === 'grandchild' && p.of === k.id)).filter(b => b.length)]
  const next = !mate && !branches.length ? life.people.filter(p => p.alive && ['mother', 'father', 'sibling'].includes(p.role)).map(p => [p]) : branches
  const spouse = mate ? next.length ? Math.round(estate * (life.spousePercent ?? 50) / 100) : estate : 0
  // Give any odd dollars to the first branches, then split within each branch.
  const part = (n: number, count: number, i: number) => Math.floor(n / count) + Number(i < n % count)
  return [
    ...(mate ? [{ person: mate, share: spouse }] : []),
    ...next.flatMap((branch, i) => branch.map((person, j) => {
      const share = part(part(estate - spouse, next.length, i), branch.length, j)
      const firm = firmPart.get(person.id)
      return firm === undefined ? { person, share } : { person, share: share + firm, firm }
    })),
  ]
}
const average = (list: number[]) => (list.length ? sum(list) / list.length : 0)

export function scoreLife(life: Life): { total: number; parts: ScorePart[] } {
  const c = balance(life).score
  const snaps = life.snapshots
  const peak = Math.max(0, ...snaps.map(s => s.netWorth))
  const last = netWorth(life)
  const wealthOf = (n: number) => clamp(Math.log(Math.max(n, 1) / c.wealthFloor) / Math.log(c.wealthTop / c.wealthFloor), 0, 1)
  const wealth = clamp(wealthOf(peak) * 0.55 + wealthOf(last) * 0.45, 0, 1)
  const happy = average(snaps.map(s => s.happiness))
  const health = average(snaps.map(s => s.health))
  const rel = average(snaps.map(s => s.rel))
  const goals = life.money.goals.filter(g => g.status !== 'open')
  const met = goals.filter(g => g.status === 'met').length
  const goalShare = goals.length ? clamp((met / goals.length) * (0.4 + Math.min(met, 4) * 0.15), 0, 1) : c.noGoals
  const impact = clamp(life.tally.impact / c.impactFull, 0, 1)
  const parts: ScorePart[] = [
    { key: 'happiness', label: 'Happiness', max: c.happiness, points: c.happiness * clamp((happy - 25) / 63, 0, 1), why: `Averaged ${Math.round(happy)} out of 100 over your life` },
    { key: 'wealth', label: 'Wealth', max: c.wealth, points: c.wealth * wealth, why: `Peaked at ${money(peak)}, ended with ${money(last)}` },
    { key: 'health', label: 'Health', max: c.health, points: c.health * (clamp(life.age / c.fullAge, 0, 1) * 0.65 + clamp((health - 25) / 55, 0, 1) * 0.35), why: `Lived to ${life.age} with average health of ${Math.round(health)}` },
    { key: 'relationships', label: 'Relationships', max: c.relationships, points: c.relationships * clamp((rel - 20) / 68, 0, 1), why: `Closeness averaged ${Math.round(rel)} out of 100` },
    { key: 'impact', label: 'Impact', max: c.impact, points: c.impact * impact, why: impact > 0.75 ? 'Many people are better off because you were here' : impact > 0.4 ? 'You left things better than you found them' : 'Few people outside your circle felt the difference' },
    { key: 'goals', label: 'Goals', max: c.goals, points: c.goals * goalShare, why: goals.length ? `Met ${met} of ${goals.length}` : 'You never set any' },
  ].map(p => ({ ...p, points: Math.round(p.points) }))
  return { total: clamp(sum(parts.map(p => p.points)), 0, 1000), parts }
}

const pro = { she: ['She', 'her', 'was'], he: ['He', 'his', 'was'], they: ['They', 'their', 'were'] } as const

/** An obituary built only from things that really happened. */
export function summarize(life: Life, cause: string): Summary {
  const { total, parts } = scoreLife(life)
  const [They, their, were] = pro[life.pronoun]
  const verb = (one: string, many: string) => (life.pronoun === 'they' ? many : one)
  const snaps = life.snapshots
  const peakSnap = snaps.reduce((a, b) => (b.netWorth > a.netWorth ? b : a), snaps[0])
  const jobs = [...life.career.history]
  if (life.career.job) jobs.push({ title: life.career.job.title, employer: life.career.job.employer, careerId: life.career.job.careerId, from: life.career.job.startAge, to: life.age, lastPay: life.career.job.pay, why: 'Still working' })
  const groups = new Map<string, number>()
  for (const j of jobs) groups.set(careerById(j.careerId).name, (groups.get(careerById(j.careerId).name) ?? 0) + (j.to - j.from))
  const main = [...groups.entries()].sort((a, b) => b[1] - a[1])[0]
  const top = [...jobs].sort((a, b) => b.lastPay - a.lastPay)[0]
  const name = `${life.first} ${life.last}`
  const major = life.edu.degrees.find(d => d.major)?.major
  const line = main && (main[0] === careerById('field').name ? (major ? majorById(major).name.toLowerCase() : 'one field') : main[0].toLowerCase())
  const degree = [...life.edu.degrees].reverse().find(d => d.level !== 'associate') ?? life.edu.degrees[0]
  const lines: string[] = []
  lines.push(`${name}, ${life.age}, died of ${cause} in ${cityById(life.city).name}.`)
  const past = life.setup.from
  if (past) lines.push(`${They} ${were} ${past.line.at(-1)!.name}'s ${past.role.startsWith('grand') ? 'grand' : ''}${{ she: 'daughter', he: 'son', they: 'child' }[life.pronoun]}.`)
  if (degree) lines.push(`${They} graduated from ${degree.schoolName}${degree.schoolType === 'med' ? ' with a medical degree' : degree.major ? ` with a degree in ${inline(majorById(degree.major).name)}` : ''} at ${degree.age}${main ? `, then spent ${main[1]} years in ${line}` : ''}.`)
  else if (main) lines.push(`${They} never finished a degree and spent ${main[1]} years in ${line}.`)
  if (top) lines.push(`${They} rose as far as ${inline(top.title)} at ${top.employer.replace(/^your own truck$/, `${their} own shop`)}, making ${money(top.lastPay)} a year at the top.`)
  const wins = [...life.tally.bestDeal].sort((a, b) => b.size - a.size)
  const regrets = [...life.tally.regrets].sort((a, b) => b.size - a.size)
  const uniq = (l: { text: string }[]) => [...new Set(l.map(x => x.text))]
  const allCars = [...life.pastCars, ...life.garage.map(c => ({ modelId: c.modelId, color: c.color, from: c.boughtAge, to: life.age, paid: c.paid, sold: c.value, why: 'Kept to the end' }))].sort((a, b) => a.from - b.from)
  const bestCar = [...allCars].sort((a, b) => carModel(b.modelId).level - carModel(a.modelId).level)[0]
  const longCar = [...allCars].sort((a, b) => b.to - b.from - (a.to - a.from))[0]
  if (bestCar && carModel(bestCar.modelId).level >= 5) lines.push(`People who knew ${life.pronoun === 'they' ? 'them' : life.pronoun === 'he' ? 'him' : 'her'} remember the ${carName(bestCar.modelId)}.`)
  else if (longCar && longCar.to - longCar.from >= 12) lines.push(`${They} drove the same ${carName(longCar.modelId)} for ${longCar.to - longCar.from} years.`)
  const allHomes = [...life.pastHomes, ...life.homes.map(h => ({ name: h.name, typeId: h.typeId, city: h.city, color: h.color, look: h.look, garage: h.garage, from: h.boughtAge, to: life.age, paid: h.paid, sold: h.value, why: 'Kept to the end', lived: h.lived }))].sort((a, b) => a.from - b.from)
  const longHome = [...allHomes].sort((a, b) => b.lived - a.lived)[0]
  if (longHome && longHome.lived >= 15) lines.push(`${They} lived in ${theHome(longHome.name)} for ${longHome.lived} years.`)
  const mate = life.people.find(p => p.role === 'spouse')
  const kids = kidsOf(life)
  const left = spouseOf(life)
  if (mate && mate.wed !== undefined) lines.push(`${They} married ${mate.name} at ${mate.wed}${mate.alive && life.age - mate.wed >= 2 ? `, and they were together ${life.age - mate.wed} years` : ''}.`)
  if (kids.length) lines.push(kids.length === 1 ? `${They} raised ${firstName(kids[0])}, ${after(kids[0])}.` : `${They} raised ${kids.length} children: ${list(kids.map(k => `${firstName(k)}, ${after(k)}`), '; ')}.`)
  const grand = life.people.filter(p => p.alive && p.role === 'grandchild').length
  const friends = life.people.filter(p => p.alive && p.rel >= 45 && !['ex', 'inlaw', 'childlaw', 'child', 'spouse', 'grandchild'].includes(p.role))
  const close = life.people.filter(p => p.rel >= 60)
  const mourn = [...(left ? [firstName(left)] : []), ...(kids.length ? [kids.length === 1 ? firstName(kids[0]) : `${kids.length} children`] : []), ...(grand ? [grand === 1 ? 'a grandchild' : `${grand} grandchildren`] : []), ...friends.slice(0, 3).map(p => p.name)]
  if (mourn.length) lines.push(`${They} ${verb('is', 'are')} survived by ${list(mourn)}.`)
  else lines.push(close.length ? `Most of the people ${verb('she', 'they').replace('she', life.pronoun)} loved had gone first.` : `The service was small.`)
  const net = netWorth(life)
  if (net > 1000000) lines.push(`${They} left an estate of ${money(net)}.`)
  else if (net < -5000) lines.push(`${They} died owing ${money(-net)} more than ${life.pronoun} owned.`)
  const happy = average(snaps.map(s => s.happiness))
  lines.push(happy >= 66 ? `By every account, ${life.pronoun} ${were} happy.` : happy >= 50 ? `It was, on balance, a good life.` : happy >= 38 ? `It was not an easy life, and ${life.pronoun} did not pretend otherwise.` : `Friends say ${life.pronoun} never seemed to find what ${life.pronoun} ${were} looking for.`)
  const metGoals = life.money.goals.filter(g => g.status === 'met').map(goalName)
  return {
    age: life.age, cause, obituary: lines, score: total, parts, peakNet: Math.round(peakSnap?.netWorth ?? 0), peakAge: peakSnap?.age ?? life.age, finalNet: Math.round(net),
    estate: Math.max(0, Math.round(net)), wins: [...new Set([...uniq(wins), ...metGoals.map(g => `Met a goal: ${g}`)])].slice(0, 6), regrets: uniq(regrets).slice(0, 5), careerPath: jobs, carsOwned: allCars, homesOwned: allHomes, topTitle: top?.title ?? 'Never held a job',
    heirs: heirsOf(life).map(h => ({ person: JSON.parse(JSON.stringify(h.person)) as Person, share: h.share, ...(h.firm === undefined ? {} : { firm: h.firm }) })),
  }
}
