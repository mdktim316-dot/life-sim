import { TAXES, cityById } from '../data'

type Status = 'single' | 'married'

export function federalTax(income: number, status: Status = 'single'): number {
  const taxable = Math.max(0, income - TAXES.federal.standardDeduction[status])
  let tax = 0
  let floor = 0
  for (const bracket of TAXES.federal[status]) {
    const top = bracket.upTo ?? Infinity
    if (taxable <= floor) break
    tax += (Math.min(taxable, top) - floor) * bracket.rate
    floor = top
  }
  return tax
}

export function payrollTax(wages: number, selfEmployed = false): number {
  const p = TAXES.payroll
  const share = selfEmployed ? 2 : 1
  const socialSecurity = Math.min(wages, p.wageBase) * p.socialSecurityRate * share
  const medicare = wages * p.medicareRate * share + Math.max(0, wages - p.extraMedicareOver) * p.extraMedicareRate
  return socialSecurity + medicare
}

export function stateTax(income: number, state: string): number {
  const rule = TAXES.states[state as keyof typeof TAXES.states]
  if (!rule) return 0
  const { exempt, highOver } = TAXES.stateRules
  const taxable = Math.max(0, income - exempt)
  return Math.min(taxable, highOver) * rule.rate + Math.max(0, taxable - highOver) * rule.high
}
export const stateOf = (cityId: string) => cityById(cityId).state
/** A few cities tax income too, on top of the state. */
export function cityTax(income: number, cityId: string): number {
  const rule = (TAXES.cities as Record<string, { rate: number; exempt: number }>)[cityId]
  return rule ? Math.max(0, income - rule.exempt) * rule.rate : 0
}
/** State and city together. */
export const localTax = (income: number, cityId: string) => stateTax(income, stateOf(cityId)) + cityTax(income, cityId)

export function k401Limit(age: number): number {
  const r = TAXES.retirement
  return r.k401Limit + (age >= r.catchUpAge ? r.k401CatchUp : 0)
}
export function rothLimit(age: number, income: number, status: Status = 'single'): number {
  const r = TAXES.retirement
  const full = r.iraLimit + (age >= r.catchUpAge ? r.iraCatchUp : 0)
  const [lo, hi] = status === 'single' ? r.rothPhaseOutSingle : r.rothPhaseOutMarried
  if (income <= lo) return full
  if (income >= hi) return 0
  return Math.round((full * (hi - income)) / (hi - lo) / 10) * 10
}

/** Yearly Social Security benefit from a list of yearly wages. */
export function socialSecurity(earnings: number[]): number {
  const s = TAXES.socialSecurity
  const top = [...earnings].map(e => Math.min(e, TAXES.payroll.wageBase)).sort((a, b) => b - a).slice(0, s.topYears)
  if (earnings.length < 10) return 0
  const monthly = top.reduce((a, b) => a + b, 0) / s.topYears / 12
  const [b1, b2] = s.bendPoints
  const pia = Math.min(monthly, b1) * s.rates[0] + Math.max(0, Math.min(monthly, b2) - b1) * s.rates[1] + Math.max(0, monthly - b2) * s.rates[2]
  return pia * 12
}

/** How much to withdraw before tax so that `need` is left after tax and any penalty. */
export function grossUp(need: number, otherIncome: number, city: string, penalty: number, status: Status = 'single'): number {
  const base = federalTax(otherIncome, status) + localTax(otherIncome, city)
  const net = (w: number) => w - (federalTax(otherIncome + w, status) + localTax(otherIncome + w, city) - base) - w * penalty
  let lo = need
  let hi = need * 2.5 + 1000
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2
    if (net(mid) < need) lo = mid
    else hi = mid
  }
  return hi
}
