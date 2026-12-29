import { LOANS, TAXES } from '../data'
import type { Life } from '../types'
import { clamp, money, say } from '../util'
import { addLoan } from './loans'

export function cardLimit(life: Life): number {
  const c = LOANS.cardRules
  const income = life.money.sheet ? life.money.sheet.salary + life.money.sheet.bonus : (life.career.job?.pay ?? 0)
  if (life.money.bankruptAge !== null && life.age - life.money.bankruptAge < 3) return 500
  return Math.round(Math.max(c.minLimit, income * c.limitPctIncome * clamp((life.credit - 450) / 250, 0.2, 1.2)) / 100) * 100
}

/** Takes money out of brokerage at a flat tax on the gain. Returns what lands in cash. */
export function sellBrokerage(life: Life, amount: number, gainsRate: number): number {
  const m = life.money
  const take = Math.min(amount, m.brokerage)
  if (take <= 0) return 0
  const gainShare = clamp(1 - m.basis / m.brokerage, 0, 1)
  m.basis -= m.basis * (take / m.brokerage)
  m.brokerage -= take
  return take * (1 - gainShare * gainsRate)
}

/** Pay a surprise bill: cash, then brokerage, then retirement money if you are old enough, then the card, then a loan. Returns how it was covered. */
export function charge(life: Life, amount: number, loanName = 'Personal loan'): string {
  if (amount <= 0) return ''
  const m = life.money
  const fromCash = Math.min(amount, Math.max(0, m.cash))
  m.cash -= fromCash
  let left = amount - fromCash
  if (left <= 1) return 'cash'
  if (m.brokerage > 0) {
    left -= sellBrokerage(life, left / 0.9, 0.15)
    if (left <= 0) {
      m.cash += -left
      return 'investments'
    }
  }
  if (life.age >= TAXES.retirement.penaltyFreeAge) {
    const roth = Math.min(m.roth, left)
    m.roth -= roth
    m.rothBasis = Math.min(m.rothBasis, m.roth)
    left -= roth
    // Roughly what is left of a 401(k) withdrawal after tax
    const k401 = Math.min(m.k401, left / 0.8)
    m.k401 -= k401
    left -= k401 * 0.8
    if (left <= 1) return 'retirement'
  }
  const room = Math.max(0, cardLimit(life) - m.card)
  const onCard = left < 1500 ? left : Math.min(room, left)
  m.card += onCard
  left -= onCard
  if (left <= 1) return 'card'
  addLoan(life, loanName.startsWith('Medical') ? 'medical' : 'personal', loanName, left, loanName.startsWith('Medical') ? 0.04 : LOANS.personal.rate, LOANS.personal.years * 12)
  say(life, 'money', `You did not have the money, so ${money(left)} became a ${loanName.toLowerCase()}.`)
  return 'loan'
}
