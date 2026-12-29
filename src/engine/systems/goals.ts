import { HOMES, LOANS, balance, carModel } from '../data'
import type { Goal, GoalKind, Life } from '../types'
import { bump, clamp, invested, money, netWorth, say, totalDebt, win, tell, news } from '../util'
import { rothLimit } from './taxes'

export const GOAL_KINDS: { kind: GoalKind; label: string; hint: string; money: boolean }[] = [
  { kind: 'networth', label: 'Reach a net worth', hint: 'Everything you own minus everything you owe', money: true },
  { kind: 'maxroth', label: 'Max the Roth every year', hint: 'Every year until the age you pick', money: false },
  { kind: 'cash', label: 'Build a cash cushion', hint: 'Money in the bank, not invested', money: true },
  { kind: 'debtfree', label: 'Be debt free', hint: 'Every loan and card at zero', money: false },
  { kind: 'carcash', label: 'Buy a car in cash', hint: 'No loan, all yours', money: true },
  { kind: 'home', label: 'Own a home', hint: 'Worth at least this much', money: true },
  { kind: 'salary', label: 'Reach a salary', hint: 'Base pay at one job', money: true },
  { kind: 'retire', label: 'Retire early', hint: 'Stop working by the age you pick', money: false },
]
export function goalName(g: Goal): string {
  switch (g.kind) {
    case 'networth': return `${money(g.target)} net worth by ${g.byAge}`
    case 'maxroth': return `Max the Roth every year until ${g.byAge}`
    case 'cash': return `${money(g.target)} in cash by ${g.byAge}`
    case 'debtfree': return `Debt free by ${g.byAge}`
    case 'carcash': return g.carId ? `Buy a ${carModel(g.carId).name} in cash by ${g.byAge}` : `Pay cash for a ${money(g.target)} car by ${g.byAge}`
    case 'home': return `Own a ${money(g.target)} home by ${g.byAge}`
    case 'salary': return `${money(g.target)} salary by ${g.byAge}`
    case 'retire': return `Retire by ${g.byAge}`
  }
}
const meet = (life: Life, g: Goal) => {
  g.status = 'met'
  g.metAge = life.age
  tell(life, 4, 'good', `You met a goal: ${goalName(g)}.`)
  news(life, 'goal')
  win(life, `Met a goal: ${goalName(g)}`, 45)
  bump(life, 'happiness', 6)
}
export function goalsYear(life: Life) {
  for (const g of life.money.goals) {
    if (g.status !== 'open') continue
    const late = life.age >= g.byAge
    if (g.kind === 'maxroth') {
      const sheet = life.money.sheet
      const wages = sheet ? sheet.salary + sheet.bonus : 0
      const cap = Math.min(rothLimit(life.age, wages), wages)
      if (life.age > g.setAge && cap > 0 && (sheet?.roth ?? 0) < cap - 5 && !life.edu.current) {
        g.status = 'missed'
        say(life, 'info', `You did not max the Roth this year, so that goal is over. You kept it up for ${g.streak ?? 0} year${g.streak === 1 ? '' : 's'}.`)
      } else {
        if ((sheet?.roth ?? 0) > 0) g.streak = (g.streak ?? 0) + 1
        if (late) (g.streak ?? 0) > 0 ? meet(life, g) : (g.status = 'missed')
      }
      continue
    }
    const done = g.kind === 'networth' ? netWorth(life) >= g.target
      : g.kind === 'cash' ? life.money.cash >= g.target
      : g.kind === 'debtfree' ? totalDebt(life) < 1
      : g.kind === 'home' ? life.homes.some(h => h.value >= g.target)
      : g.kind === 'salary' ? (life.career.job?.pay ?? 0) >= g.target
      : g.kind === 'retire' ? life.career.retired : false
    if (done && life.age > g.setAge) meet(life, g)
    else if (late) {
      g.status = 'missed'
      say(life, 'info', `You turned ${life.age} without reaching a goal: ${goalName(g)}.`)
    }
  }
}

/** An honest estimate using this year's saving and average returns, not a promise. */
export function goalOutlook(life: Life, g: Goal): { progress: number; word: string; detail: string } {
  const years = Math.max(0, g.byAge - life.age)
  const eco = balance(life).economy.mix[life.money.mix]
  const r = eco * 0.068 + (1 - eco) * 0.02
  const s = life.money.sheet
  const saving = s ? s.k401 + s.match + s.roth + s.brokerage + s.left + s.cardPaid + Math.max(0, s.debt - s.interest) : 0
  const future = (now: number, inv: number) => now + inv * (Math.pow(1 + r, years) - 1) + saving * (r > 0 ? (Math.pow(1 + r, years) - 1) / r : years)
  const word = (x: number) => (x >= 1.08 ? 'On track' : x >= 0.9 ? 'Close' : x >= 0.55 ? 'Behind' : 'Far behind')
  if (g.status === 'met') return { progress: 1, word: 'Met', detail: `At ${g.metAge}` }
  if (g.status === 'missed') return { progress: 0, word: 'Missed', detail: '' }
  // No full year of saving yet, so any forecast would be made up
  if (!s && g.kind !== 'debtfree' && g.kind !== 'salary') return { progress: 0, word: 'Too early', detail: 'Check back after your first year' }
  if (g.kind === 'networth') {
    const projected = future(netWorth(life), invested(life))
    return { progress: clamp(netWorth(life) / g.target, 0, 1), word: word(projected / g.target), detail: `At this pace, about ${money(Math.round(projected / 1000) * 1000)} by ${g.byAge}` }
  }
  if (g.kind === 'cash') {
    const projected = life.money.cash + (s?.left ?? 0) * years
    return { progress: clamp(life.money.cash / g.target, 0, 1), word: word(projected / g.target), detail: `You have ${money(life.money.cash)}` }
  }
  if (g.kind === 'debtfree') {
    const debt = totalDebt(life)
    const pace = s ? Math.max(1, s.debt - s.interest) : 1
    return { progress: debt < 1 ? 1 : clamp(1 - debt / Math.max(debt, 40000), 0, 0.98), word: word((pace * Math.max(1, years)) / Math.max(1, debt)), detail: `${money(debt)} to go` }
  }
  if (g.kind === 'carcash') {
    const price = (g.carId ? carModel(g.carId).price : g.target) * (1 + LOANS.autoRules.salesTax)
    const projected = life.money.cash + (s?.left ?? 0) * years
    return { progress: clamp(life.money.cash / price, 0, 1), word: word(projected / price), detail: `${money(price)} with tax. You have ${money(life.money.cash)}` }
  }
  if (g.kind === 'home') {
    const need = g.target * (0.2 + HOMES.costs.closing)
    const projected = life.money.cash + life.money.brokerage + (s?.left ?? 0) * years
    return { progress: clamp((life.money.cash + life.money.brokerage) / need, 0, 0.99), word: word(projected / need), detail: `20% down and closing is about ${money(need)}. You have ${money(life.money.cash)}` }
  }
  if (g.kind === 'salary') {
    const pay = life.career.job?.pay ?? 0
    return { progress: clamp(pay / g.target, 0, 1), word: word((pay * Math.pow(1.035, years)) / g.target), detail: `You make ${money(pay)}` }
  }
  if (g.kind === 'retire') {
    const spend = s ? s.living + s.housing + s.cars + 5000 : 45000
    const need = spend * 25
    const projected = future(invested(life) + life.money.cash, invested(life))
    return { progress: clamp((invested(life) + life.money.cash) / need, 0, 1), word: word(projected / need), detail: `Living like this takes about ${money(Math.round(need / 10000) * 10000)}` }
  }
  return { progress: clamp((life.age - g.setAge) / Math.max(1, g.byAge - g.setAge), 0, 1), word: life.money.save.roth >= 0.99 ? 'On track' : 'Behind', detail: life.money.save.roth >= 0.99 ? `${g.streak ?? 0} years in a row` : 'Your Roth is not set to the full limit' }
}
