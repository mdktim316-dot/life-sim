import { CARS, CITIES, MAJORS, PEOPLE, balance, carModel, majorById, schoolType } from './data'
import type { Life, Person, Pronoun, Setup, Wealth } from './types'
import { hash, Rng } from './rng'
import { clamp, say, uid } from './util'
import { applySchool, defaultIntern, schoolNameFor } from './systems/school'
import { graduationCard, refreshOpenings } from './systems/career'
import { addStudentLoan, startRepayment } from './systems/loans'
import { LOANS } from './data'
import { snapshot } from './advance'

export const SAVE_VERSION = 1

export function randomSetup(mode: Setup['mode'], seed: number): Setup {
  const rng = new Rng(hash(`setup|${seed}|${mode}`))
  const b = balance({ difficulty: 'normal' }).start
  const pronoun = rng.weighted(['she', 'he', 'they'] as Pronoun[], p => (p === 'they' ? 0.12 : 1))
  const wealth = rng.weighted(Object.keys(b.wealthOdds) as Wealth[], w => b.wealthOdds[w])
  // Spend the same point budget a player gets, unevenly
  const keys = ['smarts', 'discipline', 'looks', 'health'] as const
  const cuts = keys.map(() => 0.5 + rng.next())
  const total = cuts.reduce((a, c) => a + c, 0)
  const stats = Object.fromEntries(keys.map((k, i) => [k, Math.round(clamp(b.statBase + (b.statBudget * cuts[i]) / total, b.statMin, b.statMax))])) as Setup['stats']
  // Rounding can land a point or two off the budget, so settle up on the biggest or smallest stat
  for (let left = b.statBudget - keys.reduce((a, k) => a + stats[k] - b.statBase, 0); left !== 0; left -= Math.sign(left)) {
    const by = [...keys].sort((x, y) => stats[x] - stats[y])
    stats[left > 0 ? by[0] : by[3]] += Math.sign(left)
  }
  const major = rng.pick(MAJORS).id
  const strong = stats.smarts * 0.65 + stats.discipline * 0.35
  const schoolType = strong > 66 && rng.chance(0.14) ? 'ivy' : rng.weighted(['in_state', 'out_state', 'private'], s => (s === 'in_state' ? 6 : s === 'private' ? 2.5 : 1.5))
  const path = rng.weighted(['college', 'work', 'trade', 'dropout'] as const, p => ({ college: 6, work: 2, trade: 2, dropout: 0.5 })[p])
  return {
    mode, first: rng.pick(PEOPLE.first[pronoun]), last: rng.pick(PEOPLE.last), pronoun, city: rng.pick(CITIES).id, wealth, stats, major, path,
    apply: strong > 68 ? ['ivy', 'in_state', 'community'] : ['in_state', 'community'], schoolType,
    cash: Math.round(rng.range(500, 6000) / 100) * 100, loans: wealth === 'wealthy' ? 0 : Math.round((rng.range(12000, 34000) * (wealth === 'comfortable' ? 0.5 : 1)) / 500) * 500,
    carId: rng.chance(0.55) ? 'civic_2005' : null, premed: false,
  }
}

export const statsLeft = (setup: Setup) => {
  const b = balance({ difficulty: 'normal' }).start
  const { smarts, discipline, looks, health } = setup.stats
  return b.statBudget - (smarts + discipline + looks + health - 4 * b.statBase)
}

/** The GPA a new grad starts with if they don't set one. */
export function expectedGpa(setup: Setup): number {
  const hard = majorById(setup.major ?? 'economics').hard
  return Math.round(clamp(1.1 + setup.stats.smarts * 0.0165 + setup.stats.discipline * 0.0085 + 0.72 - hard + 0.05, 2, 4) * 100) / 100
}

export function newLife(setup: Setup, seed: number, difficulty = 'normal'): Life {
  const rng = new Rng(hash(`birth|${seed}`))
  const b = balance({ difficulty })
  const age = setup.mode === 'grad' ? 22 : 18
  const life: Life = {
    saveVersion: SAVE_VERSION, id: `${seed.toString(36)}-${age}`, seed, difficulty, setup: structuredClone(setup), turn: 0, startAge: age, age, city: setup.city, wealth: setup.wealth,
    first: setup.first, last: setup.last, pronoun: setup.pronoun,
    stats: { health: setup.stats.health + 14, happiness: 62, smarts: setup.stats.smarts, looks: setup.stats.looks, discipline: setup.stats.discipline, reputation: 50, stress: 32 },
    credit: b.credit.start, housing: 'parents', lifestyle: 'normal', freeTime: 'people',
    edu: {
      level: setup.path === 'dropout' && setup.mode === 'eighteen' ? 'none' : 'hs', current: null, degrees: [], credits: 0, effort: { grades: 4, work: 2, network: 2, social: 2 }, internships: [],
      internTarget: defaultIntern(setup.major ?? null), network: { low: 6, modest: 10, middle: 16, comfortable: 26, wealthy: 42 }[setup.wealth], premed: false, mcat: null, studyMcat: false, accepted: null, tried: {}, boards: null, specialty: null,
    },
    career: {
      job: null, history: [], exp: {}, expYears: 0, licenses: [], effort: 'mid', perf: 52, openings: [], applied: 0, cpa: { passed: {}, sections: [], study: 'none', attempts: 0 },
      extraCover: false, retired: false, retiredAge: null, unemployedYears: 0, peakPay: 0, masterTries: 0, passedOver: 0, earnings: [],
    },
    money: {
      cash: b.start.cashAt18[setup.wealth], brokerage: 0, basis: 0, k401: 0, roth: 0, rothBasis: 0, firmCapital: 0, card: 0, loans: [], mix: 'growth', save: { k401: 0.06, roth: 0, brokerage: 0 },
      studentPlan: 'auto', insured: true, goals: [], sheet: null, bankruptAge: null, benefit: 0, pension: 0,
    },
    garage: [], pastCars: [], people: [], world: { phase: 'normal', phaseYears: 1, stock: 0.07, bond: 0.02, prevStock: 0.07, recessions: 0 },
    memory: { flags: {}, seen: {}, scheduled: [] }, pending: [], log: [], snapshots: [],
    tally: { impact: 0, interestPaid: 0, matchMissed: 0, accidentUntil: 0, earned: 0, startNet: 0, bestDeal: [], regrets: [], missedPayments: 0, rothYears: 0 },
    dead: null, count: 0, history: [],
  }
  life.people = family(life, rng)
  if (setup.mode === 'grad') startGrad(life, setup, rng)
  else startEighteen(life, setup)
  life.tally.startNet = Math.round(life.money.cash)
  if (!life.career.openings.length) refreshOpenings(life)
  snapshot(life)
  return life
}

function family(life: Life, rng: Rng): Person[] {
  const out: Person[] = []
  const person = (role: Person['role'], pronoun: Pronoun, first: string, last: string, age: number, rel: number) => out.push({ id: uid(life, 'per'), role, name: `${first} ${last}`, pronoun, age, rel: Math.round(rel), alive: true })
  person('mother', 'she', rng.pick(PEOPLE.parents.she), life.last, life.age + rng.int(22, 38), rng.range(48, 82))
  if (rng.chance(0.82)) person('father', 'he', rng.pick(PEOPLE.parents.he), life.last, life.age + rng.int(23, 42), rng.range(38, 78))
  if (rng.chance(0.62)) {
    const p = rng.pick(['she', 'he'] as const)
    person('sibling', p, rng.pick(PEOPLE.first[p].filter(n => n !== life.first)), life.last, Math.max(9, life.age + rng.int(-6, 7)), rng.range(40, 74))
  }
  const used = new Set(out.map(p => p.name.split(' ')[0]).concat(life.first))
  for (let i = 0; i < 2; i++) {
    const p = rng.weighted(['she', 'he', 'they'] as Pronoun[], x => (x === 'they' ? 0.15 : 1))
    const first = rng.pick(PEOPLE.first[p].filter(n => !used.has(n)))
    used.add(first)
    person('friend', p, first, rng.pick(PEOPLE.last), life.age + rng.int(-1, 2), rng.range(56, 80))
  }
  return out
}

function startEighteen(life: Life, setup: Setup) {
  say(life, 'info', `You are ${life.first} ${life.last}, 18, from ${cityName(life.city)}. ${{ low: 'Money was always tight at home.', modest: 'Your family got by, with nothing left over.', middle: 'You grew up comfortable enough, one repair bill at a time.', comfortable: 'Your parents did well and paid for most things.', wealthy: 'You grew up with money, and everyone around you knew it.' }[life.wealth]}`)
  if (setup.path === 'dropout') {
    say(life, 'school', 'You left high school without a diploma. A lot of doors just got heavier, but none of them locked.')
    refreshOpenings(life)
    graduationCard(life)
  } else if (setup.path === 'work' || setup.path === 'trade') {
    say(life, 'school', 'You graduated from high school in June and skipped the college tours.')
    refreshOpenings(life)
    if (setup.path === 'trade') {
      const spot = life.career.openings.find(o => o.careerId === 'electrician')
      if (spot) {
        spot.odds = Math.max(spot.odds, 0.9)
        life.pending.push({
          id: uid(life, 'p'), kind: 'offer', title: 'An apprenticeship opened up', text: `${spot.employer} has a seat for a first-year apprentice electrician. ${'$'}${spot.pay.toLocaleString('en-US')} to start, a raise every year, and classes two nights a week. No tuition.`,
          options: [{ id: 'yes', label: 'Take the apprenticeship' }, { id: 'no', label: 'Look at other work' }], data: { opening: { ...spot } },
        })
        return
      }
    }
    graduationCard(life)
  } else {
    say(life, 'school', 'You graduated from high school in June with a folder full of applications.')
    const plan = setup.apply?.length ? setup.apply : ['in_state', 'community']
    for (const id of plan) if (applySchool(life, id, setup.major ?? 'economics', true)) return
    applySchool(life, 'community', setup.major ?? 'economics', true)
  }
}

function startGrad(life: Life, setup: Setup, rng: Rng) {
  const major = setup.major ?? 'economics'
  const type = setup.schoolType ?? 'in_state'
  const school = schoolNameFor(life, type, rng)
  const gpa = clamp(Math.round((setup.gpa ?? expectedGpa(setup) + rng.normal(0, 0.12)) * 100) / 100, 2, 4)
  life.edu.level = 'bachelor'
  life.edu.credits = 120
  life.edu.degrees.push({ level: 'bachelor', schoolName: school, schoolType: type, major, gpa, age: 22 })
  life.edu.network = clamp(life.edu.network + schoolType(type).tuning.network + 14 + (setup.stats.discipline - 50) * 0.3, 0, 100)
  if (rng.chance(clamp(0.5 + (gpa - 3) * 0.5, 0.15, 0.9))) life.edu.internships.push(defaultIntern(major))
  const elite = schoolType(type).tuning.elite
  if (gpa >= 3.6 && ['finance', 'economics', 'accounting', 'computer_science'].includes(major) && rng.chance(0.06 + elite * 0.32)) life.edu.internships.push('banking')
  life.housing = 'roommates'
  life.money.cash = setup.cash ?? 2500
  life.credit = 675
  if (setup.loans) {
    const federal = Math.min(setup.loans, LOANS.student.undergradTotal)
    addStudentLoan(life, 'federal', federal)
    addStudentLoan(life, 'private', setup.loans - federal)
    startRepayment(life)
  }
  if (setup.carId) {
    const model = carModel(setup.carId)
    life.garage.push({ id: uid(life, 'car'), modelId: model.id, color: CARS.indexOf(model) % 2 ? 'silver' : 'blue', boughtAge: 22, paid: model.price, value: model.price, miles: model.miles, condition: 66, age: model.age, care: 'full', coverage: 'full', loanId: null, history: [{ age: 22, text: 'Yours when the story starts' }], spent: 0 })
  }
  say(life, 'info', `You are ${life.first} ${life.last}, 22. You just graduated from ${school} with a degree in ${majorById(major).name.toLowerCase()} and a ${gpa.toFixed(2)} GPA.${setup.loans ? ` You owe $${setup.loans.toLocaleString('en-US')} for it.` : ''}`)
  if (setup.premed) {
    life.edu.premed = true
    life.edu.mcat = Math.round(clamp(rng.normal(488 + (setup.stats.smarts - 40) * 0.36 + (setup.stats.discipline - 40) * 0.14 + (gpa - 3) * 5, 4), 472, 528))
    say(life, 'school', `You took the pre-med classes and sat for the MCAT: ${life.edu.mcat}.`)
  }
  graduationCard(life)
}
const cityName = (id: string) => CITIES.find(c => c.id === id)!.name
