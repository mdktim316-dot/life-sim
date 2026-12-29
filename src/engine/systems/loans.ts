import { LOANS } from '../data'
import type { Life, Loan, LoanKind } from '../types'
import { say, sum, uid } from '../util'

export function monthlyPayment(principal: number, rate: number, months: number): number {
  if (principal <= 0 || months <= 0) return 0
  const r = rate / 12
  return r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months))
}
export const totalInterest = (principal: number, rate: number, months: number) => monthlyPayment(principal, rate, months) * months - principal

/** Runs up to twelve monthly payments and returns what was paid and how much of it was interest. */
export function payYear(loan: Loan, monthly = loan.payment): { paid: number; interest: number } {
  let paid = 0
  let interest = 0
  for (let m = 0; m < 12 && loan.balance > 0.5; m++) {
    const charge = (loan.balance * loan.rate) / 12
    const pay = Math.min(monthly, loan.balance + charge)
    loan.balance += charge - pay
    paid += pay
    interest += charge
    loan.monthsLeft = Math.max(0, loan.monthsLeft - 1)
  }
  if (loan.balance <= 0.5) loan.balance = 0
  loan.interestPaid += interest
  return { paid, interest }
}

export const tierRate = <T extends { min: number }>(tiers: T[], credit: number): T => tiers.find(t => credit >= t.min) ?? tiers[tiers.length - 1]
export const autoRate = (credit: number, isNew: boolean) => tierRate(LOANS.auto.tiers, credit)[isNew ? 'new' : 'used']
export const privateStudentRate = (credit: number) => tierRate(LOANS.privateStudent.tiers, credit).rate

const STUDENT: LoanKind[] = ['federal', 'grad', 'private']
export const isStudent = (loan: Loan) => STUDENT.includes(loan.kind)
export const isFederal = (loan: Loan) => loan.kind === 'federal' || loan.kind === 'grad'
export const studentBalance = (life: Life) => sum(life.money.loans.filter(isStudent).map(l => l.balance))
export const federalBalance = (life: Life) => sum(life.money.loans.filter(isFederal).map(l => l.balance))

export function addStudentLoan(life: Life, kind: 'federal' | 'grad' | 'private', amount: number) {
  if (amount <= 0) return
  const existing = life.money.loans.find(l => l.kind === kind && l.status === 'school')
  if (existing) {
    existing.balance += amount
    existing.original += amount
    return
  }
  const rate = kind === 'federal' ? LOANS.student.undergradRate : kind === 'grad' ? LOANS.student.gradRate : privateStudentRate(life.credit)
  const name = kind === 'federal' ? 'Federal student loans' : kind === 'grad' ? 'Federal graduate loans' : 'Private student loans'
  life.money.loans.push({
    id: uid(life, 'loan'), kind, name, original: amount, balance: amount, rate, months: 0, monthsLeft: 0, payment: 0,
    interestPaid: 0, status: 'school', missed: 0, years: 0,
  })
}

export function tieredYears(balance: number): number {
  return LOANS.tieredStandard.tiers.find(t => t.under === null || balance < t.under)!.years
}
/** Payments begin after school. Private lenders wait out a residency, though the interest keeps running. */
export function startRepayment(life: Life) {
  const years = tieredYears(federalBalance(life))
  const resident = life.career.job?.careerId === 'medicine' && life.career.job.level === 0
  for (const loan of life.money.loans.filter(l => isStudent(l) && l.status === 'school' && !(resident && l.kind === 'private'))) {
    loan.status = 'repay'
    loan.months = (loan.kind === 'private' ? LOANS.privateStudent.years : years) * 12
    loan.monthsLeft = loan.months
    loan.payment = monthlyPayment(loan.balance, loan.rate, loan.months)
  }
}
/** The new income-based plan: 1% to 10% of income, rising one point per $10,000. */
export function incomePlanYearly(income: number): number {
  const p = LOANS.incomeBased
  if (income <= p.startIncome) return p.minYearly
  const rate = Math.min(p.maxRate, Math.floor(income / p.stepIncome) * p.stepRate)
  return Math.max(p.minYearly, income * rate)
}
export function addLoan(life: Life, kind: LoanKind, name: string, amount: number, rate: number, months: number, carId?: string): Loan {
  const loan: Loan = {
    id: uid(life, 'loan'), kind, name, original: amount, balance: amount, rate, months, monthsLeft: months,
    payment: monthlyPayment(amount, rate, months), interestPaid: 0, status: 'repay', missed: 0, ...(carId ? { carId } : {}),
  }
  life.money.loans.push(loan)
  return loan
}
/** "your partner buy-in loan", "your Toyota Corolla loan". Car names keep their capitals. */
export const loanWord = (l: Loan) => (l.kind === 'auto' || l.kind === 'home' ? l.name : l.name[0].toLowerCase() + l.name.slice(1))

/** The lender said no. It costs you nothing but the afternoon, and the log says why. */
export function turnedDown(life: Life, what: string, reason: string): null {
  const text = `The lender turned you down for ${what}. ${reason}`
  if (life.log.at(-1)?.text !== text) say(life, 'bad', text)
  return null
}
