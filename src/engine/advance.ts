import { allYears, closeBooks, kinMoney, sidesYear } from './systems/firm'
import { equityYear } from './systems/equity'
import { partnersYear } from './systems/partners'
import { folksYear } from './systems/folks'
import { contactsYear, reachOut, soldYear } from './systems/contacts'
import { crewYear } from './systems/crew'
import { careTalk } from './systems/careTalk'
import { retireTalk } from './systems/retireTalk'
import { fitYear, fixTeam } from './systems/sport'
import { afterYear, fixPro } from './systems/pro'
import { helperYear } from './systems/purse'
import type { Life } from './types'
import { big, carsValue, clamp, money, homesValue, invested, netWorth, relAverage, totalDebt, tell } from './util'
import { economyYear } from './systems/economy'
import { schoolYear, takeMcat, takeTest } from './systems/school'
import { childYear } from './systems/child'
import { refreshOpenings, workYear } from './systems/career'
import { cpaYear } from './careers/accounting'
import { examsYear } from './careers/license'
import { researchYear } from './careers/medicine'
import { hallYear } from './careers/coach'
import { aeroYear } from './careers/aero'
import { carsYear } from './systems/cars'
import { homesYear } from './systems/homes'
import { hoodYear } from './systems/hoods'
import { where } from './systems/rentals'
import { childMoney, creditYear, moneyYear } from './systems/money'
import { stressWarning, bodyYear, deathCheck, peopleYear } from './systems/body'
import { eventsYear } from './systems/events'
import { kidsYear } from './systems/kids'
import { loveYear } from './systems/love'
import { goalsYear } from './systems/goals'
import { partOffer, partYear } from './systems/hiring'
import { nestYear } from './systems/nest'
import { offerTracks } from './systems/tracks'
import { trustYear } from './heir'
import { fixPlace } from './systems/rentals'
import { meets } from './cond'
import { summarize } from './systems/score'
import { HABITS, TAXES, balance, careerById, cityById } from './data'

export function snapshot(life: Life) {
  const s = life.money.sheet
  const round = Math.round
  life.snapshots.push({
    age: life.age, netWorth: round(netWorth(life)), cash: round(life.money.cash), invested: round(invested(life)), debt: round(totalDebt(life)), cars: round(carsValue(life)), homes: round(homesValue(life)),
    income: s ? round(s.salary + s.bonus + s.other + (s.spouse ?? 0)) : 0, happiness: round(life.stats.happiness), health: round(life.stats.health), stress: round(life.stats.stress), rel: round(relAverage(life)), phase: life.world.phase,
  })
}

/**
 * One year, always in the same order:
 * economy, school and career, money, assets and debts, you, events, death check and goals.
 * Changes `life` in place. Use `step` from index.ts for the pure version.
 */
export function advanceYear(life: Life) {
  life.turn++
  life.age++
  habitsYear(life)
  economyYear(life)
  trustYear(life)

  if (life.age <= 18 && !life.career.job && !life.edu.current && life.edu.level !== 'ged') {
    // Growing up. Your family carries the bills until you finish high school.
    childYear(life)
    childMoney(life, carsYear(life))
    clean(life)
  } else {
    const inSchool = !!life.edu.current
    takeMcat(life)
    takeTest(life)
    const side = partYear(life)
    const school = schoolYear(life)
    const stipend = researchYear(life)
    const startedNow = inSchool && !life.edu.current // graduated this year: work starts next year
    const work = startedNow && life.career.job && life.career.job.years === 0 && school.paid > 0 && life.career.job.startAge === life.age ? { salary: 0, bonus: 0, other: 0 } : workYear(life)
    const own = sidesYear(life)
    work.side = own.salary
    work.div = (work.div ?? 0) + own.div
    work.other += own.salary + own.other + stipend + (inSchool ? 0 : side) + kinMoney(life) + life.sport.nil
    cpaYear(life)
    examsYear(life)
    aeroYear(life)
    hallYear(life)

    let carCosts = carsYear(life)
    if (!life.garage.length && !life.edu.current) carCosts += cityById(life.city).transit ? balance(life).transit.cityCost : balance(life).transit.noCarCost
    moneyYear(life, work, school, carCosts, homesYear(life))
    closeBooks(life)
    allYears(life)
    helperYear(life, work.salary + work.bonus + work.other)
    afterYear(life)
    clean(life)
    creditYear(life)
  }

  hoodYear(life, where(life))
  fitYear(life)
  bodyYear(life)
  peopleYear(life)
  folksYear(life)
  contactsYear(life)
  crewYear(life)
  partnersYear(life)
  equityYear(life)
  soldYear(life)
  kidsYear(life)
  loveYear(life)
  nestYear(life)
  offerTracks(life)
  careTalk(life)
  retireTalk(life)
  partOffer(life)
  eventsYear(life)
  reachOut(life)
  if (!life.career.job) life.pending = life.pending.filter(p => p.kind !== 'partner')
  goalsYear(life)

  const cause = deathCheck(life, stressWarning(life))
  if (life.career.retired && life.age === TAXES.retirement.penaltyFreeAge && life.money.pension > 0) tell(life, 4, 'money', `Your pension started: $${Math.round(life.money.pension).toLocaleString('en-US')} a year.`)
  snapshot(life)
  clean(life)
  if (!cause) milestone(life)
  if (cause) {
    life.pending = []
    life.dead = summarize(life, cause)
    tell(life, 1, 'death', life.dead.obituary[0])
    return
  }
  refreshOpenings(life)
}

/** The first time your net worth rolls past a round number. */
function milestone(life: Life) {
  const [now, last] = [life.snapshots.at(-1)!, life.snapshots.at(-2)]
  if (life.age < 18 || !last) return
  const passed = balance(life).milestones.net.filter(n => now.netWorth >= n && !(`net_${n}` in life.memory.flags))
  for (const n of passed) life.memory.flags[`net_${n}`] = life.turn
  const top = passed.at(-1)
  if (!top || last.netWorth >= top) return
  tell(life, 4, 'good', `Your net worth passed ${money(top)}. A year ago it was ${money(last.netWorth)}.`)
  big(life, { kind: 'milestone', head: money(top), sub: 'Net worth', from: Math.max(0, last.netWorth), to: now.netWorth })
}

/** Keeps every number finite and in range, whatever happened above. */
export function clean(life: Life) {
  for (const key of Object.keys(life.stats) as (keyof Life['stats'])[]) life.stats[key] = clamp(life.stats[key], 0, 100)
  life.credit = clamp(life.credit, 300, 850)
  const m = life.money
  for (const key of ['cash', 'brokerage', 'basis', 'k401', 'roth', 'rothBasis', 'card', 'firmCapital'] as const) if (!Number.isFinite(m[key])) m[key] = 0
  if (m.cash < 0) {
    m.card += -m.cash
    m.cash = 0
  }
  m.basis = Math.min(m.basis, m.brokerage)
  if (!life.dead) {
    fixPlace(life)
    fixTeam(life)
    fixPro(life)
  }
}
/** Remembers when you started doing something, for as long as you keep it up. */
function habitsYear(life: Life) {
  const flags = life.memory.flags
  for (const h of HABITS) if (!meets(life, h.when)) delete flags[`h_${h.id}`]; else flags[`h_${h.id}`] ??= life.turn - 1
}

export function retire(life: Life) {
  const { career } = life
  const job = career.job
  if (job) {
    const def = careerById(job.careerId)
    const years = career.exp[def.group] ?? 0
    if (def.pension && years >= (def.pensionYears ?? 10)) life.money.pension = Math.round(job.pay * def.pension * years)
  }
  career.retiredAge = life.age
}
