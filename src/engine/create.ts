import { FAMILY, PEOPLE, PICKABLE, balance, firstNames } from './data'
import { guessSaved, parentsNow, settleFolks, startFolks } from './systems/folks'
import { keepPasts } from './systems/past'
import type { Life, Love, Person, Pronoun, Setup, Wealth } from './types'
import { hash, Rng } from './rng'
import { clamp, say, uid } from './util'
import { birthStory } from './systems/child'
import { settle } from './systems/people'
import { snapshot } from './advance'
import { pickUp } from './heir'
import { newAthlete } from './systems/sport'
import { noPurse } from './systems/purse'

export const SAVE_VERSION = 40

export const noLove = (): Love => ({ hopes: 'no', together: false, prenup: false, start: 0, brought: 0, asked: { turn: 0, ids: [] }, matched: -1, weddings: 0, adopt: null, alimony: null })

export const setupFields = ['name', 'pronoun', 'city', 'wealth', 'happiness', 'health', 'smarts', 'looks'] as const
export type SetupField = (typeof setupFields)[number]
/** Rolls one part of the start screen. The same seed always rolls the same thing. */
export function rollField(setup: Setup, field: SetupField, seed: number): Setup {
  const rng = new Rng(hash(`${field}|${seed}`))
  const odds = FAMILY.randomOdds
  switch (field) {
    case 'name': return { ...setup, first: rng.pick(firstNames(setup.pronoun)), last: rng.pick(PEOPLE.last) }
    case 'pronoun': return { ...setup, pronoun: rng.pick(['she', 'he'] as Pronoun[]) }
    case 'city': return { ...setup, city: rng.pick(PICKABLE).id }
    case 'wealth': return { ...setup, wealth: rng.weighted(Object.keys(odds) as Wealth[], w => odds[w]) }
    default: return { ...setup, stats: { ...setup.stats, [field]: Math.round(clamp(rng.normal(56, 19), 5, 100)) } }
  }
}
/** The Random Life button. */
export function randomSetup(seed: number): Setup {
  let setup: Setup = { first: '', last: '', pronoun: 'she', city: PICKABLE[0].id, wealth: 'middle', stats: { happiness: 50, health: 50, smarts: 50, looks: 50 } }
  for (const field of ['pronoun', 'name', 'city', 'wealth', 'happiness', 'health', 'smarts', 'looks'] as const) setup = rollField(setup, field, seed)
  return setup
}

/** Every life starts at birth, except one that picks up a child of the last. */
export function newLife(setup: Setup, seed: number, difficulty = 'normal'): Life {
  const rng = new Rng(hash(`birth|${seed}`))
  const b = balance({ difficulty })
  const f = FAMILY.levels[setup.wealth]
  const s = setup.stats
  const life: Life = {
    spousePercent: 50, saveVersion: SAVE_VERSION, id: `${seed.toString(36)}-0`, seed, difficulty, setup: structuredClone(setup), turn: 0, startAge: 0, age: 0, city: setup.city, wealth: setup.wealth,
    first: setup.first, last: setup.last, pronoun: setup.pronoun,
    stats: { health: clamp(s.health, 0, 100), happiness: clamp(s.happiness, 0, 100), smarts: clamp(s.smarts, 0, 100), looks: clamp(s.looks, 0, 100), discipline: rng.int(b.start.discipline[0], b.start.discipline[1]), reputation: 50, stress: 8 },
    credit: b.credit.start, housing: 'parents', lifestyle: 'normal', freeTime: 'people',
    edu: {
      level: 'none', k12: null, current: null, degrees: [], credits: 0, study: 'coast', tutor: false, club: null, hours: 'none', clubYears: 0, research: 0, hsGpa: null, sat: null, satTries: 0,
      internships: [], internTarget: 'field', network: f.network, premed: false, mcat: null, mcatTries: 0, studyMcat: false, path: null, tests: {}, studyTest: null, offers: [], tried: {}, boards: null, specialty: null,
      pop: 0, crowd: null, mate: null, prof: 0,
    },
    career: {
      job: null, history: [], exp: {}, expYears: 0, hard: {}, track: null, trackYears: {}, training: null, licenses: [], tries: {}, effort: 'mid', perf: 52, openings: [], applied: 0, cpa: { passed: {}, sections: [], study: 'none', attempts: 0, prep: {} },
      extraCover: false, retired: false, retiredAge: null, unemployedYears: 0, peakPay: 0, masterTries: 0, passedOver: 0, earnings: [], part: null, aero: null, coach: null,
    },
    money: {
      cash: 0, brokerage: 0, basis: 0, k401: 0, roth: 0, rothBasis: 0, firmCapital: 0, card: 0, loans: [], mix: 'growth', save: { k401: 0.06, roth: 0, brokerage: 0 },
      studentPlan: 'auto', insured: true, goals: [], sheet: null, bankruptAge: null, benefit: 0, pension: 0, ...noPurse(),
    },
    garage: [], pastCars: [], homes: [], pastHomes: [], lot: { turn: 0, inspected: [], haggled: {}, gone: [] }, place: null, nest: null, people: [], firms: [], contacts: [], love: noLove(), world: { phase: 'normal', phaseYears: 1, stock: 0.07, bond: 0.02, prevStock: 0.07, recessions: 0, homes: 1, homeGrowth: 0, trend: null, rest: 0, past: [] },
    memory: { flags: {}, seen: {}, scheduled: [] }, pending: [], log: [], snapshots: [], sport: newAthlete(),
    tally: { impact: 0, interestPaid: 0, matchMissed: 0, accidentUntil: 0, earned: 0, startNet: 0, bestDeal: [], regrets: [], missedPayments: 0, rothYears: 0, trouble: 0 },
    dead: null, count: 0, history: [], picks: [],
  }
  if (setup.from) {
    pickUp(life, setup.from)
    keepPasts(life)
    if (parentsNow(life).length) life.folks = settleFolks(life, guessSaved(life), new Rng(hash(`${seed}|folks`)))
    snapshot(life)
    return life
  }
  life.people = parents(life, rng).map(p => settle(life, p))
  startFolks(life, new Rng(hash(`${seed}|folks`)))
  keepPasts(life)
  say(life, 'info', birthStory(life))
  snapshot(life)
  return life
}

function parents(life: Life, rng: Rng): Person[] {
  const out: Person[] = []
  const [lo, hi] = FAMILY.levels[life.wealth].parentRel
  const add = (role: Person['role'], pronoun: Pronoun, first: string, age: number, rel: number) => out.push({ id: uid(life, 'per'), role, name: `${first} ${life.last}`, pronoun, age, rel: Math.round(rel), alive: true, trait: '' })
  const mother = rng.int(20, 38)
  add('mother', 'she', rng.pick(PEOPLE.parents.she), mother, rng.range(lo + 6, hi))
  if (rng.chance(0.82)) add('father', 'he', rng.pick(PEOPLE.parents.he), Math.max(20, mother + rng.int(-3, 8)), rng.range(lo, hi - 4))
  if (mother >= 24 && rng.chance(balance(life).start.siblingOdds)) {
    const p = rng.pick(['she', 'he'] as const)
    add('sibling', p, rng.pick(PEOPLE.first[p].filter(n => n !== life.first)), rng.int(1, Math.min(9, mother - 19)), rng.range(40, 74))
  }
  return out
}
