import type { Life } from './types'
import { carsValue, clamp, homesValue, invested, netWorth, relAverage, say, totalDebt } from './util'
import { economyYear } from './systems/economy'
import { schoolYear, takeMcat } from './systems/school'
import { childYear } from './systems/child'
import { refreshOpenings, workYear } from './systems/career'
import { cpaYear } from './careers/accounting'
import { researchYear } from './careers/medicine'
import { carsYear } from './systems/cars'
import { homesYear } from './systems/homes'
import { childMoney, creditYear, moneyYear } from './systems/money'
import { bodyYear, deathCheck, peopleYear } from './systems/body'
import { eventsYear } from './systems/events'
import { goalsYear } from './systems/goals'
import { summarize } from './systems/score'
import { TAXES, balance, careerById, cityById } from './data'

export function snapshot(life: Life) {
  const s = life.money.sheet
  const round = Math.round
  life.snapshots.push({
    age: life.age, netWorth: round(netWorth(life)), cash: round(life.money.cash), invested: round(invested(life)), debt: round(totalDebt(life)), cars: round(carsValue(life)), homes: round(homesValue(life)),
    income: s ? round(s.salary + s.bonus + s.other) : 0, happiness: round(life.stats.happiness), health: round(life.stats.health), stress: round(life.stats.stress), rel: round(relAverage(life)), phase: life.world.phase,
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
  economyYear(life)

  if (life.age <= 18 && !life.career.job && !life.edu.current && life.edu.level !== 'ged') {
    // Growing up. Your family carries the bills until you finish high school.
    childYear(life)
    childMoney(life, carsYear(life))
    clean(life)
  } else {
    const inSchool = !!life.edu.current
    takeMcat(life)
    const school = schoolYear(life)
    const stipend = researchYear(life)
    const startedNow = inSchool && !life.edu.current // graduated this year: work starts next year
    const work = startedNow && life.career.job && life.career.job.years === 0 && school.paid > 0 && life.career.job.startAge === life.age ? { salary: 0, bonus: 0, other: 0 } : workYear(life)
    work.other += stipend
    cpaYear(life)

    let carCosts = carsYear(life)
    if (!life.garage.length && !life.edu.current) carCosts += cityById(life.city).transit ? balance(life).transit.cityCost : balance(life).transit.noCarCost
    moneyYear(life, work, school, carCosts, homesYear(life))
    clean(life)
    creditYear(life)
  }

  bodyYear(life)
  peopleYear(life)
  eventsYear(life)
  if (!life.career.job) life.pending = life.pending.filter(p => p.kind !== 'partner')
  goalsYear(life)

  const cause = deathCheck(life)
  if (life.career.retired && life.age === TAXES.retirement.penaltyFreeAge && life.money.pension > 0) say(life, 'money', `Your pension started: $${Math.round(life.money.pension).toLocaleString('en-US')} a year.`)
  snapshot(life)
  clean(life)
  if (cause) {
    life.pending = []
    life.dead = summarize(life, cause)
    say(life, 'death', life.dead.obituary[0])
    return
  }
  refreshOpenings(life)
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
