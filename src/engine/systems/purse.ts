// The good life, the people you help and whoever looks after the money. One set of rules for every career. purse.json holds the numbers.
import { NAMES, PURSE, SPORTS, balance } from '../data'
import type { Life, Lifestyle, Money } from '../types'
import { hash, Rng, stream } from '../rng'
import { atLeast, judge, type Standing } from '../req'
import { bump, clamp, fresh, invested, money, netWorth, news, regret, round, say, sum, tell } from '../util'

const P = PURSE
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')
export type Helper = Money['who']
export const helperOf = (id: Helper) => P.helpers.list.find(h => h.id === id)!
export const noPurse = () => ({ habit: 0, kin: 0, who: 'none' as Helper, held: 0, lent: null, fee: 0 })

// ---- How you live ----
/** What came in last year, or what the job pays if that is more. */
export function incomeOf(life: Life): number {
  const s = life.money.sheet
  return Math.max(life.career.job?.pay ?? 0, s ? s.salary + s.bonus + s.other + (s.spouse ?? 0) : 0)
}
/** The top level takes real money. Either one of these is enough. */
export function starStanding(life: Life): Standing {
  const [income, net] = [incomeOf(life), netWorth(life)]
  const rich = net >= P.star.net
  return judge([rich ? atLeast('Net worth', P.star.net, net, 0, money) : atLeast('Income', P.star.income, income, 0, money, `Or a net worth of ${money(P.star.net)}.`)])
}
export const canLive = (life: Life, value: Lifestyle) => value !== 'star' || life.lifestyle === 'star' || starStanding(life).status === 'ready'
export function setLifestyle(life: Life, value: Lifestyle): string | null {
  if (!canLive(life, value)) return `Living like a star takes an income of ${money(P.star.income)} or a net worth of ${money(P.star.net)}.`
  life.lifestyle = value
  return null
}
/** What the good life is heading for with this much coming in. Up to `plain` a raise only moves ordinary living costs. */
export function habitGoal(life: Life, gross: number, value: Lifestyle = life.lifestyle): number {
  if (life.edu.current) return 0
  if (value === 'star') return Math.max(P.star.floor, gross * P.star.share, (life.money.cash + life.money.brokerage) * P.star.worth)
  return Math.max(0, gross - P.plain) * balance(life).living[value].pct
}
/** The good life goes up fast and comes down slow. */
export function habitNext(life: Life, gross: number, value: Lifestyle = life.lifestyle): number {
  const was = life.money.habit
  const goal = habitGoal(life, gross, value)
  const next = goal > was ? was + (goal - was) * P.up : Math.max(goal, was * (1 - P.drop))
  return next < 2500 ? 0 : round(next, 100)
}
/** Sell the extra house and the boat. It hurts once. */
export function cutBack(life: Life): string | null {
  const m = life.money
  if (m.habit < 5000) return 'There is nothing big left to cut.'
  if (life.memory.flags.cut_star === life.turn) return 'You already cut back this year.'
  life.memory.flags.cut_star = life.turn
  const was = m.habit
  m.habit = round(was * (1 - P.cut), 100)
  if (['star', 'lavish'].includes(life.lifestyle)) life.lifestyle = 'normal'
  bump(life, 'happiness', P.cutHappy)
  bump(life, 'discipline', 2)
  say(life, 'good', `You sold the second house and most of the cars. The good life costs ${money(m.habit)} a year now, down from ${money(was)}.`)
  return null
}
export function stopKin(life: Life): string | null {
  const m = life.money
  if (m.kin < 1) return 'You are not supporting anybody right now.'
  say(life, 'choice', `You told the family the ${money(m.kin)} a year was ending. It got quiet.`)
  m.kin = 0
  for (const p of life.people) if (p.alive && ['mother', 'father', 'sibling'].includes(p.role)) p.rel = clamp(p.rel + P.no, 0, 100)
  bump(life, 'happiness', -3)
  return null
}
/** Years your cash and investments would cover the good life if the pay stopped today. */
export const runway = (life: Life) => (life.money.cash + life.money.brokerage) / (life.money.habit + life.money.kin + 60000)

// ---- Who looks after it ----
export function helperStanding(life: Life): Standing {
  const have = life.money.cash + invested(life)
  return judge([atLeast('Cash and investments', P.helpers.min, have, 0, money, 'Nobody takes a smaller account.')])
}
export function setHelper(life: Life, id: Helper): string | null {
  const m = life.money
  if (m.who === id) return null
  if (!P.helpers.list.some(h => h.id === id)) return 'That is not one of the options.'
  if (id !== 'none' && m.who === 'none' && helperStanding(life).status !== 'ready') return `They take clients with ${money(P.helpers.min)} or more in cash and investments.`
  if (id === 'friend' && 'fund_gone' in life.memory.flags) return 'His number is disconnected.'
  if (m.who === 'friend' && m.held > 0) {
    // Asking for it back early gets most of it, and costs you the friend
    const back = round(m.held * 0.7)
    m.cash += back
    say(life, 'money', `You asked for your money back. ${money(back)} of the ${money(m.held)} on the statement showed up, four months late.`)
    m.held = 0
    m.lent = null
  }
  m.who = id
  m.fee = 0
  return null
}
/** After the bills: whoever you hired moves the money and takes theirs, and one of them ends badly. came is everything you were paid this year. */
export function helperYear(life: Life, came: number) {
  const m = life.money
  const h = helperOf(m.who)
  const spare = Math.max(0, m.cash - P.helpers.cushion)
  const move = Math.min(spare, came * 0.5 * (h.take ?? 0) + spare * (h.idle ?? 0))
  m.fee = 0
  if (m.who === 'planner' || m.who === 'seller') {
    const load = move * (h.load ?? 0)
    m.cash -= move
    m.brokerage += move - load
    m.basis += move - load
    // The planner sends a bill. The other one never mentions it
    const fee = (m.brokerage + (m.who === 'planner' ? Math.max(0, m.cash - P.helpers.cushion) : 0)) * h.fee!
    const cash = m.who === 'planner' ? Math.min(m.cash, fee) : 0
    m.cash -= cash
    const rest = Math.min(m.brokerage, fee - cash)
    if (m.brokerage > 0) m.basis *= 1 - rest / m.brokerage
    m.brokerage -= rest
    m.fee = round(fee + load)
  }
  if (m.who === 'friend') {
    m.cash -= move
    m.held = round((m.held + move) * (1 + h.shows!))
    m.lent ??= life.turn
    const last = new Rng(hash(`fund|${life.seed}|${m.lent}`)).int(h.years![0], h.years![1])
    if (life.turn - m.lent >= last && m.held > 0) {
      const { held } = m
      Object.assign(m, { held: 0, lent: null, who: 'none' })
      life.memory.flags.fund_gone = life.turn
      const firm = new Rng(hash(`fundname|${life.seed}`)).pick(NAMES.fictional)
      tell(life, 1, 'bad', `${put(P.lines.fund, { money: money(held) })} It ran through an account at ${firm}, and the account was empty.`)
      news(life, 'fundGone', { amount: money(held) })
      regret(life, `Lost ${money(held)} to a fund with no license behind it`, 80)
      bump(life, 'happiness', -14)
      bump(life, 'stress', 14)
    } else if (move > 1000) say(life, 'money', put(fresh(life, stream(life, 'fund'), P.lines.friend), { money: money(m.held) }))
  }
  brokeCheck(life)
}
/** Nothing left, a year that ran short and the good life still going: this is what going broke looks like. */
function brokeCheck(life: Life) {
  const m = life.money
  const pro = life.sport.pro
  if (m.habit < 15000 || m.cash + m.brokerage > m.habit * 0.1 || (m.sheet && m.sheet.left > 0 && !m.sheet.borrowed)) return
  m.habit = round(m.habit * 0.3, 100)
  m.kin = round(m.kin * 0.3, 100)
  if (['star', 'lavish'].includes(life.lifestyle)) life.lifestyle = 'normal'
  const words = { money: money(m.habit) }
  const flag = pro ? 'pro_broke' : 'went_broke'
  if (flag in life.memory.flags) return tell(life, 3, 'bad', put(fresh(life, stream(life, 'broke'), P.lines.brokeAgain), words))
  tell(life, 1, 'bad', put(P.lines.broke, words))
  life.memory.flags[flag] = life.turn
  news(life, 'proBroke')
  regret(life, pro ? `Went broke after earning ${money(pro.earned)} playing ${SPORTS.sports[pro.sport].word}` : `Went broke after earning ${money(sum(life.career.earnings))}`, 90)
  bump(life, 'happiness', -16)
  bump(life, 'stress', 16)
  bump(life, 'reputation', -4)
}
/** What an event does to the purse. kin is a share of this year's pay, every year from here. */
export function purseFx(life: Life, fx: { kin?: number; habit?: number; who?: Helper; held?: number }) {
  const m = life.money
  if (fx.kin) m.kin = fx.kin < 0 ? round(m.kin * Math.max(0, 1 + fx.kin), 100) : round(m.kin + Math.max(life.career.job?.pay ?? 0, m.kin) * fx.kin, 100)
  if (fx.habit) m.habit = Math.max(0, round(m.habit * (1 + fx.habit), 100))
  if (fx.held && m.held > 0) {
    m.cash += m.held * fx.held
    m.held = round(m.held * (1 - fx.held))
  }
  if (fx.who) {
    m.who = fx.who
    if (fx.who !== 'friend') Object.assign(m, { held: 0, lent: null })
  }
}
