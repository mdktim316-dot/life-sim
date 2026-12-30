import { cover, folksEstate } from './folks'
import { trackLoad } from './tracks'
import { firmLoad } from '../firms'
import { FAMILY, HAPPEN, PEOPLE, balance, careerById, cityById } from '../data'
import deaths from '../../data/deaths.json'
import type { Life, Pronoun } from '../types'
import { uid, sum, big, clamp, isMinor, lerp, parentsOf, homeDebt, relAverage, say, totalDebt, bump, money, tell, news } from '../util'
import { stream, type Rng } from '../rng'
import { effortOf } from './career'
import { garageJoy, garageLooks } from './cars'
import { homeJoy, homeLooks } from './homes'
import { hasHealthCover } from '../cond'
import { CPA } from '../data'
import { timeRoom } from './time'
import { placeMood } from './rentals'
import { closeness, kidsOf, littleOnes, mateOf, meetPerson, ownYear, roleName, firstName } from './people'
import { widowed } from './love'

/** Stress, health, happiness and the slow drift of everything else. */
export function bodyYear(life: Life) {
  const cfg = balance(life).stats
  const b = balance(life)
  const rng = stream(life, 'body')
  const s = life.stats
  const job = life.career.job
  const effort = effortOf(life)
  const def = job ? careerById(job.careerId) : null
  const level = def && job ? def.levels[job.level] : null
  const income = life.money.sheet ? Math.max(12000, life.money.sheet.salary + life.money.sheet.bonus + life.money.sheet.other) : 30000
  const minor = isMinor(life)
  const f = FAMILY.levels[life.wealth]
  const studying = life.edu.current || (life.edu.k12 && life.edu.k12.stage !== 'elementary')
  const plan = b.school.study[life.edu.study]
  // A mortgage weighs less than other debt, because there is a house behind it
  const debtWeight = clamp(((totalDebt(life) - homeDebt(life) * 0.85) / income) * 5, 0, 14) + clamp((life.money.card / income) * 40, 0, 12)

  // Stress is pulled toward what your life demands this year
  let target = 26 + debtWeight + b.living[life.lifestyle].stress
  if (level && job) target = level.stress + job.stressShift + trackLoad(life).stress + firmLoad(life).stress + (effort?.stress ?? 0) + debtWeight * 0.7 + b.living[life.lifestyle].stress - (s.discipline - 50) * 0.1 - Math.min(5, job.yearsAtLevel) * 0.8 + (life.edu.current ? 0 : b.school.jobStress[life.edu.hours])
  else if (life.edu.current) target = 36 + plan.stress + b.school.jobStress[life.edu.hours] + (life.edu.club ? 1 : 0) - (life.edu.tutor ? 2 : 0) + (life.edu.premed ? 4 : 0) + (life.edu.current.programId === 'med' ? 12 : 0) + (life.edu.studyMcat ? 4 : 0) + debtWeight * 0.3
  else if (life.age < 5) target = 6 + f.stress
  else if (life.edu.k12) target = 16 + f.stress + (studying ? 8 + plan.stress + b.school.jobStress[life.edu.hours] + (life.edu.club ? 1 : 0) - (life.edu.tutor ? 2 : 0) : 0) + (life.edu.k12.stage === 'high' ? 4 : 0)
  else if (!life.career.retired) target = (life.career.part ? 44 : 56) + b.school.jobStress[life.edu.hours] + debtWeight
  const place = placeMood(life)
  target += place.stress
  const room = timeRoom(life)
  if (life.freeTime === 'rest') target -= cfg.rest * room
  if (life.freeTime === 'fitness') target -= 4 * room
  if (life.freeTime === 'people') target -= 3 * room
  const study = CPA.study.find(x => x.id === life.career.cpa.study)
  if (study && life.career.cpa.sections.length) target += study.stress
  if (life.money.cash < 500 && !minor) target += 6
  // Small kids are a second shift, and a harder one alone
  const little = littleOnes(life)
  if (little.length) target += Math.min(9, little.filter(p => p.age < 5).length * 3 + little.length) + (life.love.together ? 0 : 4)
  target = target * cfg.stressScale + rng.normal(0, 3)
  s.stress = clamp(lerp(s.stress, clamp(target, 0, 100), cfg.stressPull), 0, 100)

  // Health
  let health = life.age < 30 ? 0.1 : life.age < 45 ? -0.25 : life.age < 60 ? -0.55 : life.age < 75 ? -0.95 : -1.6
  const strain = cfg.strain
  const load = Math.max(0, s.stress - strain.start) * strain.drain
  const comfortable = life.lifestyle === 'comfortable' || ['lavish', 'star'].includes(life.lifestyle)
  health -= comfortable && !life.money.card ? Math.max(0, load - strain.comfortRecovery) : load
  if (life.freeTime === 'fitness') health += cfg.fitness * room
  if (life.freeTime === 'rest') health += 0.5
  if (life.lifestyle === 'frugal') health -= 0.15
  if (!hasHealthCover(life)) health -= 0.5
  if (minor) health += f.health * 0.12
  health += place.health
  health += (effort?.health ?? 0) + (70 - s.health) * 0.02 + rng.normal(0, 0.8)
  bump(life, 'health', health)

  // Happiness drifts toward how life actually is
  const rel = relAverage(life)
  let joy = cfg.happyBase + (rel - 50) * 0.28 + (s.health - 65) * 0.16 - Math.max(0, s.stress - 45) * 0.42 + garageJoy(life) + homeJoy(life)
  joy += b.living[life.lifestyle].happy + (minor ? 0 : b.housing[life.housing].happy) + place.happy + (def?.joy ?? 0) + (effort?.happy ?? 0)
  if (studying) joy += plan.happy
  if (minor) joy += f.joy + 4
  if (!job && !life.edu.current && !life.career.retired && !minor) joy -= 13
  if (life.career.retired) joy += 5
  if (!life.garage.length && !cityById(life.city).transit && !life.edu.current && !minor) joy += b.transit.noCarHappy
  if (life.money.card > income * 0.15) joy -= 5
  // Some people start sunnier than others, and it never fully goes away
  joy += (life.setup.stats.happiness - 60) * 0.12
  if (life.age > 30 && life.housing === 'parents') joy -= 5
  if (life.freeTime === 'people') joy += 2
  const mate = mateOf(life)
  if (mate) joy += (life.love.together ? 2 : 1) + (mate.rel - 48) * 0.12
  const kids = kidsOf(life)
  if (kids.length) joy += 2 + (kids.reduce((a, p) => a + p.rel, 0) / kids.length - 48) * 0.09
  s.happiness = clamp(lerp(s.happiness, clamp(joy + rng.normal(0, 4), 2, 100), cfg.happyPull), 0, 100)

  // Slow movers
  if (life.freeTime === 'learning') bump(life, 'smarts', cfg.learn)
  if (life.freeTime === 'learning') bump(life, 'discipline', 0.4)
  if (life.age > 60) bump(life, 'smarts', -0.25)
  bump(life, 'looks', (life.age < 28 ? 0.1 : life.age < 50 ? -0.45 : -0.8) + (life.freeTime === 'fitness' ? 0.7 : 0))
  if (job) bump(life, 'reputation', (life.career.perf - 50) * 0.028 + (garageLooks(life) > 8 ? 0.15 : 0) + (homeLooks(life) >= 8 ? 0.15 : 0))
  s.reputation = clamp(lerp(s.reputation, 50, 0.02), 0, 100)
  if (life.career.effort === 'high') bump(life, 'discipline', 0.25)

  // Long stretches of high stress come due
  const flags = life.memory.flags
  if (s.stress >= cfg.burnout) flags.hot_years = (flags.hot_years ?? 0) + 1
  else if (flags.hot_years) flags.hot_years = Math.max(0, flags.hot_years - 1)
  if ((flags.hot_years ?? 0) >= 3) {
    flags.hot_years = 0
    bump(life, 'health', -strain.burnoutLoss)
    bump(life, 'happiness', -5)
    life.career.perf = clamp(life.career.perf - 6, 0, 100)
    // What it looks like this time is up to eventsYear, which has a different version for every time
    flags.burned = life.turn
    life.tally.regrets.push({ text: 'Ran on stress until it broke your health', size: 30 })
  }
  life.tally.impact += job ? (def!.impact * (0.6 + life.career.perf / 125)) : 0
}

export function peopleYear(life: Life) {
  const room = timeRoom(life)
  const cfg = balance(life).stats
  const rng = stream(life, 'people')
  const effort = effortOf(life)
  const study = life.career.cpa.sections.length ? (CPA.study.find(x => x.id === life.career.cpa.study)?.rel ?? 0) : 0
  const minor = isMinor(life)
  const h = balance(life).housing[life.housing].rel + placeMood(life).rel + (minor ? 1.5 : 0)
  for (const p of life.people) {
    if (!p.alive) continue
    p.age++
    const pull = (52 - p.rel) * 0.08
    p.rel = clamp(p.rel - cfg.relDecay + pull + (life.freeTime === 'people' ? Math.max(1.6, cfg.relPeople * room) : 1.6) + (effort?.rel ?? 0) * 0.6 + study * 0.4 + h * 0.5 + closeness(life, p, effort?.rel ?? 0) + (life.edu.current || life.edu.k12 ? (life.edu.study === 'slack' ? 2.4 : life.edu.study === 'hard' ? 0.6 : 1.6) : 0) + rng.normal(0, 2.4), 0, 100)
    if (rng.chance(deathRate(life, p.age, p.pronoun) * (p.role === 'friend' ? 0.8 : 1) * (minor ? 0.55 : 1) * (p.age < 18 ? 0.35 : 1) * (p.frail ? HAPPEN.frail : 1))) personDies(life, p)
    else if (p.role !== 'child') ownYear(life, p, rng)
  }
  // A new baby in the house
  const mother = life.people.find(p => p.role === 'mother' && p.alive)
  if (mother && life.age >= 1 && life.age <= 9 && mother.age <= 42 && life.people.filter(p => p.role === 'sibling').length < 2 && rng.chance(balance(life).start.babyOdds)) {
    const p = rng.pick(['she', 'he'] as const)
    const first = rng.pick(PEOPLE.first[p].filter(n => n !== life.first && !life.people.some(x => x.name.startsWith(`${n} `))))
    meetPerson(life, 'sibling', p, `${first} ${life.last}`, 0, rng.int(52, 70))
    tell(life, 1, 'people', `Your parents brought home a baby ${p === 'she' ? 'girl' : 'boy'}, ${first}. The house got louder and you got a job: helping.`)
    if (life.age > balance(life).events.kid.until) big(life, { kind: 'birth', head: first, sub: `Your new ${p === 'she' ? 'sister' : 'brother'}` })
  }
  const friends = life.people.filter(p => p.role === 'friend' && p.alive)
  const lost = friends.find(p => p.rel < 8)
  if (lost) {
    life.people = life.people.filter(p => p !== lost)
    say(life, 'people', `You and ${lost.name} have not spoken in over a year. Nobody decided it. It just happened.`)
  }
}

function personDies(life: Life, p: Life['people'][number]) {
  if (p.role === 'mother' || p.role === 'father') cover(life, p)
  p.alive = false
  p.gone = life.age
  const role = roleName(p).toLowerCase().replace(/^engaged to you$/, 'partner')
  if (['spouse', 'fiance', 'partner'].includes(p.role)) widowed(life, p)
  for (const k of kidsOf(life)) if (k.kid?.other === p.id) k.kid.custody = 'full'
  if (p.role === 'childlaw') {
    const kid = life.people.find(x => x.id === p.of)
    if (kid?.mate === p.name) delete kid.mate
  }
  if (p.role === 'grandchild' || p.role === 'inlaw' || p.role === 'childlaw') {
    tell(life, 1, 'bad', `Your ${role} ${p.name} died at ${p.age}.`)
    news(life, 'died', { name: `Your ${role}` })
    bump(life, 'happiness', p.role === 'grandchild' ? -18 : p.role === 'childlaw' ? -8 : -3)
    return
  }
  if (['spouse', 'fiance', 'partner'].includes(p.role)) tell(life, 1, 'bad', p.rel >= 45 ? `Your ${role} ${p.name} died at ${p.age}. You still set out two cups in the morning.` : `Your ${role} ${p.name} died at ${p.age}. There were things we had both put off saying.`)
  else if (p.role === 'child') tell(life, 1, 'bad', `Your ${role} ${p.name} died at ${p.age}. There is no order in which that is supposed to happen.`)
  else tell(life, 1, 'bad', p.rel >= 60
    ? `Your ${role} ${p.name} died at ${p.age}. You talked most weeks, and the house was full at the service.`
    : p.rel >= 35 ? `Your ${role} ${p.name} died at ${p.age}. You had meant to call more often.`
    : `Your ${role} ${p.name} died at ${p.age}. You had not really talked in years, and now you would not.`)
  // A friend you had lost touch with is a line in the log. Everyone else stops the year
  if (p.rel >= 35 || !['friend', 'ex'].includes(p.role)) news(life, 'died', { name: ['friend', 'ex'].includes(p.role) ? firstName(p) : `Your ${role}` })
  bump(life, 'happiness', p.role === 'friend' ? -8 : p.role === 'ex' ? -4 : p.role === 'child' ? -26 : -13)
  if (isMinor(life) && (p.role === 'mother' || p.role === 'father') && !parentsOf(life).length) tell(life, 1, 'people', 'Your aunt came for the funeral and stayed. You finished growing up at her table.')
  if (p.rel < 35 && p.role !== 'friend' && p.role !== 'ex') life.tally.regrets.push({ text: `Never made things right with your ${role}`, size: 38 })
  const parents = life.people.filter(x => x.role === 'mother' || x.role === 'father')
  if (['mother', 'father', 'sibling'].includes(p.role) && parents.length && parents.every(x => !x.alive) && !('inherited' in life.memory.flags)) {
    life.memory.flags.inherited = life.turn
    const rng = stream(life, 'estate')
    const heirs = 1 + life.people.filter(x => x.role === 'sibling' && x.alive).length
    // A parent whose own share is known leaves about that. Everyone else leaves their savings and the house
    const kept = parents.filter(x => x.estate !== undefined)
    const estate = Math.round((kept.length ? sum(kept.map(x => x.estate!)) * rng.range(0.55, 1.05) : life.folks ? folksEstate(life, rng) : FAMILY.levels[life.wealth].inheritance * rng.range(0.4, 1.7)) / 500) * 500
    const share = splitEstate(estate, 0, heirs)[0]
    if (share > 0) {
      if (isMinor(life)) life.money.trust = (life.money.trust ?? 0) + share
      else life.money.cash += share
      tell(life, 4, 'money', `Your parents' estate was settled. ${heirs > 1 ? `Split ${heirs} ways, your` : 'Your'} share came to ${money(share)}${isMinor(life) ? ', in trust until 18' : ''}.`)
      news(life, 'estate', { amount: money(share) })
    }
  }
}
/** Assets pay debts first. What remains is split evenly, to the dollar. */
export function splitEstate(assets: number, debts: number, heirs: number): number[] {
  const net = Math.max(0, Math.floor(assets - debts))
  if (heirs <= 0) return []
  const each = Math.floor(net / heirs)
  return Array.from({ length: heirs }, (_, i) => each + (i < net - each * heirs ? 1 : 0))
}

export function deathRate(life: Pick<Life, 'difficulty'>, age: number, pronoun: Pronoun): number {
  const d = balance(life).death
  const read = (table: number[][]) => {
    if (age <= table[0][0]) return table[0][1]
    for (let i = 1; i < table.length; i++) if (age <= table[i][0]) {
      const [a0, q0] = table[i - 1]
      const [a1, q1] = table[i]
      return Math.exp(lerp(Math.log(q0), Math.log(q1), (age - a0) / (a1 - a0)))
    }
    return 0.8
  }
  if (pronoun === 'she') return read(d.she)
  if (pronoun === 'he') return read(d.he)
  return (read(d.she) + read(d.he)) / 2
}

// Warn once at each threshold. Only sustained recovery starts another episode.
export function stressWarning(life: Life) {
  const { health, stress } = life.stats
  const { strain } = balance(life).stats
  const flags = life.memory.flags
  if (health >= strain.reset) delete flags.strainWarning
  if (life.age < 18 || health > strain.warning || stress <= strain.start) return
  const stage = health <= strain.critical ? 2 : 1
  if ((flags.strainWarning ?? 0) >= stage) return
  flags.strainWarning = stage
  const canEase = life.career.job && life.career.effort === 'high'
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'strain', title: stage === 2 ? 'My health is critical' : 'The pace is catching up with me',
    text: `Health ${Math.round(health)}/100 · Stress ${Math.round(stress)}/100. Stress is wearing me down. If I keep this up, I could die early.`,
    options: [
      ...(canEase ? [{ id: 'ease', label: 'Cut back at work and rest', detail: 'Switch to regular effort. Extra pay could drop.' }] : []),
      life.freeTime !== 'rest' ? { id: 'rest', label: 'Use my free time to rest' } : { id: 'fitness', label: 'Make time for exercise' },
      { id: 'keep', label: 'Keep my routine' },
    ],
  })
  return true
}

/** Returns a cause of death, or null if you live another year. */
export function deathCheck(life: Life, warned = false): string | null {
  const rules = balance(life).deathRules
  const rng = stream(life, 'death')
  if (life.age < rules.minAge) return null
  const base = deathRate(life, life.age, life.pronoun)
  const normalHealth = rules.healthCenter - Math.max(0, life.age - 25) * rules.healthPerYear
  let mult = Math.exp((normalHealth - life.stats.health) / rules.healthSpread)
  if (life.age < 40) mult = Math.min(mult, rules.youngCap) * rules.youngScale
  // Give the player a turn to respond before applying excess health risk.
  if (warned) mult = Math.min(1, mult)
  if (!rng.chance(clamp(base * mult, 0, 0.97))) return null
  return cause(life, rng)
}
function cause(life: Life, rng: Rng): string {
  const weak = life.stats.health < 32 && life.age >= 38
  if (weak && rng.chance(0.6)) return rng.pick(deaths.weak)
  return rng.pick(life.age < 40 ? deaths.young : life.age < 62 ? deaths.middle : life.age < 84 ? deaths.old : deaths.veryOld)
}
