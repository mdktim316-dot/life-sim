import { HOMES, LOANS, LOVE, MALPRACTICE, PHRASES, PURSE, TAXES, balance, carName, careerById, cityById } from '../data'
import type { Life, Loan, YearSheet } from '../types'
import { stream } from '../rng'
import { because, bump, cityCost, clamp, fresh, money, parentsOf, regret, say, sum, win, tell, news } from '../util'
import { family } from './school'
import { isAttending } from '../cond'
import { federalTax, grossUp, k401Limit, payrollTax, rothLimit, socialSecurity, cityTax, localTax } from './taxes'
import { addLoan, addStudentLoan, incomePlanYearly, isFederal, loanWord, payYear } from './loans'
import { cardLimit, sellBrokerage } from './wallet'
import { portfolioReturn } from './economy'
import { removeCar } from './cars'
import { foreclose, homesCost, sellOffHomes, theHome } from './homes'
import { childCredit, kidsBill, payOf, spouseOf } from './people'
import type { WorkYear } from './career'
import { monthlyRent, short } from './rentals'
import { nowhere } from './nest'
import { habitNext, helperOf } from './purse'
import { fillPlans, planYearly } from './kids'

/** Rent, or your share of it. A home you own is counted separately, because you may own several. */
export function rentCost(life: Life): number {
  const h = balance(life).housing
  if (['campus', 'barracks', 'own', 'couch', 'homeless'].includes(life.housing)) return 0
  if (life.housing === 'parents') return life.age < 18 ? 0 : (life.nest?.rent ?? 0) * 12
  if (life.place?.kind === life.housing) return monthlyRent(life) * 12
  // Nobody has picked a place yet, so an ordinary one
  return cityById(life.city).rent * 12 * (life.housing === 'roommates' ? h.roommatesShare : 1) * (life.love.together && !spouseOf(life) && life.housing === 'alone' ? 0.5 : 1)
}
/** Rent plus taxes, insurance, dues and upkeep on whatever you own. Mortgages are counted with your debts. */
export const housingCost = (life: Life) => rentCost(life) + homesCost(life)
/** Big money turns into habits of its own (purse.ts), so ordinary creep stops at the first part of it. */
const plain = (gross: number) => Math.min(gross, PURSE.plain)
export function livingCost(life: Life, gross: number): number {
  const l = balance(life).living[life.lifestyle]
  const home = life.housing === 'parents' ? 0.72 : life.housing === 'barracks' ? 0.6 : life.housing === 'homeless' ? 0.5 : life.housing === 'couch' ? 0.8 : 1
  const spouse = life.love.together ? spouseOf(life) : undefined
  return ((l.base * cityCost(life.city)) * home * (spouse ? 1.5 : 1) + plain(gross) * l.pct) * (spouse?.own ? LOVE.habits[spouse.own.habit].spend : 1)
}
export function healthCost(life: Life, gross: number): number {
  const h = balance(life).healthInsurance
  const job = life.career.job
  if (life.age >= h.medicareAge) return h.medicare
  if (job?.careerId.startsWith('military')) return 0
  if (job && !careerById(job.careerId).selfEmployed) return life.age < h.parentsUntil && ['middle', 'upper', 'rich'].includes(life.wealth) ? 0 : h.employer
  if (life.age < h.parentsUntil || life.edu.current) return 0
  return life.money.insured ? Math.min(h.market, gross * h.marketMaxPct) : 0
}
export const matchTerms = (life: Life) => (life.career.job ? careerById(life.career.job.careerId).match : { rate: 0, upTo: 0 })

/** Which federal repayment plan is in effect this year, and the yearly amount on it. */
export function studentBill(life: Life, gross: number): { plan: 'standard' | 'income'; yearly: number } {
  const loans = life.money.loans.filter(l => isFederal(l) && l.status === 'repay')
  const standard = sum(loans.map(l => Math.min(l.payment * 12, l.balance * (1 + l.rate))))
  const income = Math.min(incomePlanYearly(gross), sum(loans.map(l => l.balance * (1 + l.rate))))
  if (!loans.length) return { plan: 'standard', yearly: 0 }
  const plan = life.money.studentPlan
  if (plan === 'income' || (plan === 'auto' && standard > gross * 0.11 && income < standard)) return { plan: 'income', yearly: income }
  return { plan: 'standard', yearly: standard }
}
export const otherBills = (life: Life) => sum(life.money.loans.filter(l => l.status === 'repay' && !isFederal(l)).map(l => Math.min(l.payment * 12, l.balance * (1 + l.rate))))

/** Before eighteen the only bills with your name on them come from a car. */
export function childMoney(life: Life, carCosts: number) {
  if (carCosts <= 0) return
  const due = carCosts * (1 - family(life).kidCars * (parentsOf(life).length ? 1 : 0))
  const paid = Math.min(life.money.cash, due)
  life.money.cash -= paid
  if (due - paid < 50) return
  for (const p of parentsOf(life)) p.rel = clamp(p.rel - 2, 0, 100)
  const last = life.memory.flags.car_help
  if (last === undefined) say(life, 'money', `Insurance, gas and repairs came to ${money(due)} on your side, more than you had. Your family covered ${money(due - paid)} and brought it up at dinner.`)
  life.memory.flags.car_help = life.turn
}

/** What a year brings in and what it has to pay before you decide anything. Changes nothing, so the budget screen and the year itself use the same math. */
export function flows(life: Life, work: WorkYear, inSchool: boolean, carCosts: number, homes = { cost: 0, rent: 0 }) {
  const m = life.money
  const def = life.career.job ? careerById(life.career.job.careerId) : null
  const wages = work.salary + work.bonus
  const benefit = life.age >= TAXES.socialSecurity.claimAge ? m.benefit : 0
  const pension = life.career.retired && life.age >= 60 ? m.pension : 0
  const other = work.other + benefit + pension + homes.rent
  const div = work.div ?? 0
  const taxedOther = work.other - div + benefit * TAXES.socialSecurity.taxableShare + pension + homes.rent * HOMES.costs.rentTaxed
  // A spouse's pay lands in the same account, and you file together
  const spouse = spouseOf(life)
  const matePay = payOf(spouse)
  const filing: 'married' | 'single' = spouse ? 'married' : 'single'
  const kids = kidsBill(life)
  const gross = wages + other + matePay
  // Saving at work comes out before tax
  const k401 = wages > 0 ? Math.min(k401Limit(life.age), wages * m.save.k401) : 0
  const match = matchTerms(life)
  const fullMatch = wages * match.upTo * match.rate
  const matched = Math.min(k401, wages * match.upTo) * match.rate
  const taxable = wages + taxedOther + matePay - k401
  const fedTax = Math.max(0, federalTax(taxable, filing) - childCredit(life, gross, !!spouse)) + div * TAXES.capitalGains.rate
  const side = work.side ?? 0
  // A business on the side of a job pays its owner's payroll tax on top of what your boss takes out
  const payroll = payrollTax(wages, !!def?.selfEmployed) + payrollTax(wages + side, true) - payrollTax(wages, true) + payrollTax(matePay)
  // State and city together. ctTax is the city's part of it
  const stTax = localTax(taxable + div, life.city)
  const ctTax = cityTax(taxable + div, life.city)
  const housing = (inSchool ? 0 : rentCost(life)) + homes.cost
  // With no paycheck and little in the bank, people cut back whether they planned to or not
  const broke = !life.career.job && !life.career.retired && m.cash + m.brokerage < 25000
  const habit = habitNext(life, gross)
  // School budgets already hold a normal room and board, so only the difference is yours
  const living = (inSchool ? livingCost(life, 0) - livingCost({ ...life, lifestyle: 'normal' }, 0) : livingCost(life, gross) * (broke ? 0.62 : 1)) + habit + m.kin
  const health = healthCost(life, gross) + (life.career.extraCover && isAttending(life) ? MALPRACTICE.extraCover : 0)
  const familyCars = inSchool ? family(life).kidCars * (parentsOf(life).length ? 1 : 0) : 0
  const cars = carCosts * (1 - familyCars)
  const bill = studentBill(life, gross)
  const cardMin = m.card * LOANS.cardRules.minPayPct
  const cardInterest = m.card * LOANS.card.rate
  return { wages, benefit, pension, other, spouse, matePay, filing, kids, gross, k401, matched, matchMissed: Math.max(0, fullMatch - matched), taxable, fedTax, payroll, stTax, ctTax, housing, living, habit, health, cars, bill, cardMin, cardInterest, debtDue: bill.yearly + otherBills(life) + cardMin }
}
/** Where money goes once the bills are paid: the card, the saving you set up, and then whatever slips away. */
export function spread(life: Life, f: ReturnType<typeof flows>, available: number) {
  const m = life.money
  // Some of whatever is left always goes to things nobody planned. Less of it does with discipline.
  const l = balance(life).leak
  const leak = life.edu.current ? 0 : plain(available) * clamp(l.base - life.stats.discipline * l.perDiscipline, l.min, 1) * (helperOf(m.who).leak ?? 1)
  available -= leak
  const cardPaid = Math.min(m.card, Math.max(0, available))
  available -= cardPaid
  const rothCap = Math.min(rothLimit(life.age, f.taxable, f.filing), f.wages)
  const roth = f.wages > 0 ? Math.min(rothCap * m.save.roth, Math.max(0, available)) : 0
  available -= roth
  // The 529 plans fill before your own investing does
  const college = Math.min(planYearly(life), Math.max(0, available))
  available -= college
  // What they put away at work counts as money the two of you invested
  const theirs = f.spouse?.own ? f.matePay * LOVE.habits[f.spouse.own.habit].save : 0
  const brokerage = Math.min((f.gross - f.matePay) * m.save.brokerage + theirs, Math.max(0, available))
  return { cardPaid, rothCap, roth, college, brokerage, leak, rest: available - brokerage }
}

/** The yearly money screen: in, taxes, living, debt, savings, what's left. */
export function moneyYear(life: Life, work: WorkYear, school: { earned: number; borrowed: number; paid: number }, carCosts: number, homes = { cost: 0, rent: 0 }) {
  const m = life.money
  const inSchool = !!life.edu.current || school.paid > 0
  life.career.earnings.push(work.salary + work.bonus + (work.side ?? 0))

  // Social Security and pension
  if (life.age === TAXES.socialSecurity.claimAge) {
    m.benefit = Math.round(socialSecurity(life.career.earnings))
    if (m.benefit > 0) tell(life, 4, 'money', `Social Security starts: ${money(m.benefit)} a year, based on your 35 best years.`)
  }
  const f = flows(life, work, inSchool, carCosts, homes)
  const { wages, other, matePay, filing, kids, gross, k401, matched, matchMissed, taxable, payroll, housing, health, cars, bill, cardMin, cardInterest, debtDue } = f
  let { fedTax, stTax, ctTax, living } = f
  if (matchMissed > 1) life.tally.matchMissed += matchMissed
  m.card += cardInterest
  life.tally.interestPaid += cardInterest

  let available = gross - k401 - fedTax - payroll - stTax - housing - living - health - cars - kids.total
  let shortage = Math.max(0, debtDue - available)
  let borrowed = school.borrowed
  const startCash = m.cash

  if (shortage > 0) {
    // Cash first, then investments, then retirement accounts if you are old enough or retired, then the card
    const fromCash = Math.min(m.cash, shortage)
    m.cash -= Math.max(0, fromCash)
    shortage -= Math.max(0, fromCash)
    available += Math.max(0, fromCash)
    if (shortage > 0 && m.brokerage > 0) {
      const got = sellBrokerage(life, shortage / 0.88, TAXES.capitalGains.rate)
      const used = Math.min(got, shortage)
      m.cash += got - used
      shortage -= used
      available += used
    }
    const free = life.age >= TAXES.retirement.penaltyFreeAge
    if (shortage > 0 && (free || life.career.retired) && m.k401 > 0) {
      const need = grossUp(shortage, taxable, life.city, free ? 0 : TAXES.retirement.earlyPenalty, filing)
      const take = Math.min(need, m.k401)
      const net = shortage * (take / need)
      m.k401 -= take
      const extraFed = federalTax(taxable + take, filing) - federalTax(taxable, filing) + (free ? 0 : take * TAXES.retirement.earlyPenalty)
      const extraState = localTax(taxable + take, life.city) - localTax(taxable, life.city)
      ctTax = cityTax(taxable + take, life.city)
      fedTax += extraFed
      stTax += extraState
      shortage -= net
      available += net
      if (!free) regret(life, 'Paid early withdrawal penalties to get by', 18)
    }
    if (shortage > 0 && (free || life.career.retired) && m.roth > 0) {
      const take = Math.min(shortage, m.roth)
      m.roth -= take
      m.rothBasis = Math.max(0, m.rothBasis - take)
      shortage -= take
      available += take
    }
    if (shortage > 1 && inSchool && life.edu.current) {
      // Student loans can stretch to cover living costs, up to a point
      const take = Math.min(shortage, 9000)
      addStudentLoan(life, 'private', take)
      shortage -= take
      available += take
      borrowed += take
      if (take > 400) say(life, 'money', `Your loans stretched to cover ${money(take)} of living costs.`)
    }
    if (shortage > 1) {
      const room = Math.max(0, cardLimit(life) - m.card)
      const take = Math.min(room, shortage)
      m.card += take
      shortage -= take
      available += take
      borrowed += take
      if (take > 500) tell(life, 4, 'money', `You ran short and put ${money(take)} on the credit card at ${(LOANS.card.rate * 100).toFixed(1)}%.`)
    }
  }

  // Out of cash, investments and credit: spending gets cut whether you like it or not
  if (shortage > 1) {
    const floor = Math.min(living, balance(life).living.frugal.base * cityCost(life.city) * 0.62)
    const cut = Math.min(shortage, living - floor)
    living -= cut
    available += cut
    shortage -= cut
    if (cut > 1500 && life.lifestyle !== 'frugal') {
      life.lifestyle = 'frugal'
      const last = life.memory.flags.cut_back
      if (last === undefined || life.turn - last > 3) say(life, 'bad', fresh(life, stream(life, 'cutback'), PHRASES.cutBack))
      life.memory.flags.cut_back = life.turn
      bump(life, 'happiness', -5)
      bump(life, 'stress', 6)
    }
  }

  // Debt payments, most important first. Whatever you can't cover is a missed payment.
  const debts = payDebts(life, bill, cardMin, Math.max(0, available))
  const paidDebt = debts.paid
  const interest = cardInterest + debts.interest
  available -= debts.paid
  if (available < -1) {
    // Rent and food still have to be covered somehow
    const old = m.loans.find(l => l.name === 'Past-due bills')
    if (old) m.loans = m.loans.filter(l => l !== old)
    addLoan(life, 'personal', 'Past-due bills', -available + (old?.balance ?? 0), LOANS.personal.rate, 60).missed = old?.missed ?? 0
    borrowed += -available
    if (inSchool) {
      if (!old) say(life, 'bad', 'Loans covered school and a place to sleep. They did not cover the bills from before, and those went unpaid.')
      bump(life, 'stress', 5)
    } else if (life.housing === 'own') {
      const behind = (life.memory.flags.house_behind ?? 0) + 1
      life.memory.flags.house_behind = behind
      const home = life.homes.find(h => h.use === 'live')!
      if (behind >= 3) {
        delete life.memory.flags.house_behind
        foreclose(life, home, true)
      } else tell(life, 4, 'bad', behind === 1 ? `You fell behind on taxes and bills for ${theHome(home.name)}. Sell something, or the county will.` : `Two years behind on ${theHome(home.name)}. The county set a date.`)
      bump(life, 'stress', 6)
    } else {
      const renting = life.housing === 'roommates' || life.housing === 'alone'
      const behind = renting ? (life.memory.flags.rent_behind ?? 0) + 1 : 0
      if (renting) life.memory.flags.rent_behind = behind
      if (behind >= 2) {
        delete life.memory.flags.rent_behind
        tell(life, 1, 'bad', `You were evicted from ${life.place ? `the ${short(life.place)} in ${life.place.hood}` : 'your apartment'}. The notice was yellow and the locksmith was on time.`)
        news(life, 'evicted')
        because(life, 'you were two years behind on rent')
        life.credit = clamp(life.credit - 45, 300, 850)
        nowhere(life, 'Everything on the sidewalk', 'Your things are on the sidewalk and it is going to rain. You have until dark to work out where you are sleeping.', 'you were two years behind on rent')
      } else if (!old || renting) tell(life, 4, 'bad', renting ? 'You fell behind on rent. The landlord will not wait another year like this one.' : 'You fell behind on bills, and collectors have your number now.')
      bump(life, 'happiness', -4)
      bump(life, 'stress', 6)
    }
  }
  if (available >= -1) for (const f of ['house_behind', 'rent_behind']) delete life.memory.flags[f]
  available = Math.max(0, available)

  // What is left: card first, then the saving you set up, then the bank
  const { cardPaid, rothCap, roth, college, brokerage, leak, rest } = spread(life, f, available)
  m.card -= cardPaid
  fillPlans(life, college)
  available = rest
  m.cash += available
  if (m.card > 0 && m.cash > 2500) {
    const pay = Math.min(m.card, m.cash - 2500)
    m.card -= pay
    m.cash -= pay
  }

  // Market returns, with new money in for half the year on average
  const r = portfolioReturn(life)
  const before = m.k401 + m.roth + m.brokerage
  m.k401 = Math.max(0, m.k401 * (1 + r) + (k401 + matched) * (1 + r / 2))
  m.roth = Math.max(0, m.roth * (1 + r) + roth * (1 + r / 2))
  m.brokerage = Math.max(0, m.brokerage * (1 + r) + brokerage * (1 + r / 2))
  m.rothBasis += roth
  m.basis += brokerage
  m.cash += Math.max(0, m.cash) * balance(life).economy.cashReturn
  const growth = m.k401 + m.roth + m.brokerage - before - k401 - matched - roth - brokerage
  if (before > 3000) {
    // The same card every year. A flat year is still a year
    const M = balance(life).milestones
    const how = r >= M.goodYear ? 'big' : r <= M.badYear ? 'slow' : 'steady'
    const pct = Math.round(Math.abs(r) * 100)
    tell(life, 4, how === 'big' ? 'good' : how === 'slow' ? 'bad' : 'money', growth >= 0 ? `Your investments grew ${pct}% and made you ${money(growth)}.` : `Your investments fell ${pct}%, a ${money(-growth)} loss on paper.`)
    news(life, { big: 'inv_big', slow: 'inv_slow', steady: 'inv_steady' }[how])
    const now = m.k401 + m.roth + m.brokerage
    life.log.at(-1)!.big!.rows = [{ label: 'Growth', amount: Math.round(growth) }, { label: 'Put in this year', amount: Math.round(k401 + matched + roth + brokerage) }, { label: 'Worth now', amount: Math.round(now), flat: true }]
  }

  life.tally.earned += wages
  m.habit = f.habit
  if (roth > 0 && rothCap > 0 && roth >= rothCap - 1) life.tally.rothYears++
  const sheet: YearSheet = {
    age: life.age, salary: Math.round(work.salary + (inSchool ? school.earned : 0)), bonus: work.bonus, other: Math.round(other), k401: Math.round(k401), match: Math.round(matched), matchMissed: Math.round(matchMissed),
    fedTax: Math.round(fedTax), payroll: Math.round(payroll), stateTax: Math.round(stTax) - Math.round(ctTax), housing: Math.round(housing), living: Math.round(living), health: Math.round(health), cars: Math.round(cars),
    school: Math.round(school.paid), debt: Math.round(paidDebt), interest: Math.round(interest), roth: Math.round(roth), brokerage: Math.round(brokerage), leak: Math.round(leak), cardPaid: Math.round(cardPaid), left: Math.round(m.cash - startCash) || 0, growth: Math.round(growth), borrowed: Math.round(borrowed), ...(ctTax >= 1 ? { cityTax: Math.round(ctTax) } : {}), ...(matePay ? { spouse: Math.round(matePay) } : {}), ...(Math.abs(kids.total) >= 1 ? { kids: Math.round(kids.total) } : {}), ...(college >= 1 ? { college: Math.round(college) } : {}),
  }
  m.sheet = sheet
  if (matchMissed > 400 && life.career.job && life.career.job.years === 2) {
    say(life, 'money', `You left ${money(matchMissed)} of free 401(k) match behind this year.`)
  }
}

const ORDER: Loan['kind'][] = ['home', 'federal', 'grad', 'auto', 'practice', 'private', 'personal', 'medical']

function payDebts(life: Life, bill: { plan: 'standard' | 'income'; yearly: number }, cardMin: number, budget: number): { paid: number; interest: number } {
  const m = life.money
  let paid = 0
  let interest = 0
  const missed: Loan[] = []
  const fedTotal = sum(m.loans.filter(l => isFederal(l) && l.status === 'repay').map(l => l.balance))
  const flags = life.memory.flags
  if (cardMin <= budget + 1) {
    m.card = Math.max(0, m.card - cardMin)
    paid += cardMin
    delete flags.card_missed
  } else if (m.card > 0) {
    flags.card_missed = (flags.card_missed ?? 0) + 1
    if (flags.card_missed >= 3) {
      writeOff(life, 'credit card', m.card)
      m.card = 0
      delete flags.card_missed
    }
  }
  for (const loan of [...m.loans].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))) {
    if (loan.status === 'school') {
      loan.balance *= 1 + loan.rate
      continue
    }
    const onIncomePlan = isFederal(loan) && bill.plan === 'income'
    const due = onIncomePlan ? (fedTotal > 0 ? (bill.yearly * loan.balance) / fedTotal : 0) : Math.min(loan.payment * 12, loan.balance * (1 + loan.rate))
    if (due > budget - paid + 2) {
      missed.push(loan)
      continue
    }
    const before = loan.balance
    const result = payYear(loan, onIncomePlan ? due / 12 : loan.payment)
    paid += result.paid
    if (onIncomePlan) {
      // On the income plan, interest your payment doesn't cover is waived
      loan.balance = Math.min(loan.balance, before)
      interest += Math.min(result.interest, result.paid)
      loan.years = (loan.years ?? 0) + 1
      if (loan.years >= LOANS.incomeBased.forgiveYears && loan.balance > 0) {
        tell(life, 4, 'good', `After ${LOANS.incomeBased.forgiveYears} years of payments, the last ${money(loan.balance)} of your ${loan.name.toLowerCase()} was forgiven.`)
        news(life, 'forgiven')
        loan.balance = 0
      }
    } else {
      interest += result.interest
      if (loan.monthsLeft <= 0 && loan.balance > 0) {
        loan.monthsLeft = 24
        loan.payment = Math.max(loan.payment, loan.balance / 20)
      }
    }
    loan.missed = 0
    if (loan.balance <= 0) loanDone(life, loan)
  }
  life.tally.interestPaid += interest
  if (missed.length || flags.card_missed) missPayments(life, missed)
  return { paid, interest }
}

export function loanDone(life: Life, loan: Loan) {
  const m = life.money
  m.loans = m.loans.filter(l => l !== loan)
  if (loan.kind === 'home') {
    const home = life.homes.find(h => h.loanId === loan.id)
    if (home) home.loanId = null
    tell(life, 4, 'good', `You paid off the mortgage on ${home ? theHome(home.name) : 'the house'}. No bank has a claim on it anymore. It cost ${money(loan.interestPaid)} in interest.`)
    news(life, 'paidOff', { home: home ? theHome(home.name) : 'the house' })
    win(life, `Paid off ${home ? theHome(home.name) : 'a mortgage'}`, 48)
    bump(life, 'happiness', 8)
    bump(life, 'stress', -6)
  } else if (loan.kind === 'auto') {
    const car = life.garage.find(c => c.loanId === loan.id)
    if (car) car.loanId = null
    tell(life, 4, 'good', `You paid off the ${loan.name.replace(' loan', '')}. That ${loan.months}-month loan cost you ${money(loan.interestPaid)} in interest${loan.months > 36 && loan.bestCase && loan.interestPaid > loan.bestCase * 1.25 ? `. A 36-month loan would have cost about ${money(loan.bestCase)}` : ''}.`)
  } else if (isFederal(loan) || loan.kind === 'private') {
    tell(life, 4, 'good', `You paid off your ${loan.name.toLowerCase()}. ${money(loan.interestPaid)} of what you paid was interest.`)
    win(life, `Paid off ${money(loan.original)} in student loans`, loan.original > 100000 ? 60 : 35)
    bump(life, 'happiness', 4)
  } else tell(life, 4, 'good', `You paid off the ${loanWord(loan)}. It cost ${money(loan.interestPaid)} in interest.`)
}

function writeOff(life: Life, name: string, amount: number) {
  tell(life, 4, 'bad', `After three years of missed payments, the lender gave up on your ${name.toLowerCase()} and wrote off ${money(amount)}. It will sit on your credit report for years.`)
  life.credit = clamp(life.credit - 60, 300, 850)
  regret(life, `Walked away from ${money(amount)} of debt`, 28)
}

function missPayments(life: Life, missed: Loan[]) {
  const m = life.money
  const flags = life.memory.flags
  life.credit = clamp(life.credit - balance(life).credit.missHit, 300, 850)
  life.tally.missedPayments++
  let named = false
  for (const loan of missed) {
    loan.missed++
    if (loan.missed <= 3) loan.balance *= 1 + loan.rate
    const home = loan.kind === 'home' ? life.homes.find(h => h.loanId === loan.id) : undefined
    if (home) {
      named = true
      if (loan.missed >= HOMES.costs.missesToLose) foreclose(life, home)
      else {
        tell(life, 4, 'bad', `You missed payments on ${theHome(home.name)}. The bank's letter used the word foreclosure. Miss another year and they take it. You could still sell it or refinance first.`)
        news(life, 'homeAtRisk', { home: theHome(home.name) })
      }
      continue
    }
    const car = loan.kind === 'auto' ? life.garage.find(c => c.loanId === loan.id) : undefined
    if (car) {
      const auction = car.value * 0.6
      m.loans = m.loans.filter(l => l !== loan)
      removeCar(life, car, auction, 'Repossessed')
      const left = Math.max(0, loan.balance - auction)
      if (left > 0) addLoan(life, 'personal', 'Repossession balance', left, LOANS.personal.rate, 60)
      tell(life, 4, 'bad', `You missed payments and the bank took the car. It went to auction for ${money(auction)}${left > 0 ? `, and you still owe ${money(left)}` : ''}.`)
      news(life, 'repossessed', { car: carName(car.modelId) }, { art: car.modelId, color: car.color })
      regret(life, 'Had a car repossessed', 40)
      named = true
    } else if (loan.missed >= 3 && (loan.kind === 'personal' || loan.kind === 'medical' || loan.kind === 'practice')) {
      m.loans = m.loans.filter(l => l !== loan)
      writeOff(life, loan.name, loan.balance)
      named = true
    }
  }
  if (!named && flags.missed_last !== life.turn - 1) tell(life, 4, 'bad', fresh(life, stream(life, 'missed'), PHRASES.missedPayments))
  flags.missed_last = life.turn
  bump(life, 'stress', 8)
}

export function bankruptcy(life: Life) {
  const m = life.money
  sellOffHomes(life)
  const wiped = m.card + sum(m.loans.filter(l => !['federal', 'grad', 'private', 'auto', 'home'].includes(l.kind)).map(l => l.balance))
  m.card = 0
  m.loans = m.loans.filter(l => ['federal', 'grad', 'private', 'auto', 'home'].includes(l.kind))
  m.cash = Math.min(m.cash, 5000)
  m.brokerage = 0
  m.basis = 0
  m.bankruptAge = life.age
  life.credit = balance(life).credit.bankruptcy
  tell(life, 4, 'bad', `You filed for bankruptcy. ${money(wiped)} in debt was wiped out, along with most of what you had saved outside retirement. Student loans don't go away. It stays on your record for years.`)
  regret(life, 'Filed for bankruptcy', 60)
  bump(life, 'happiness', -8)
  bump(life, 'stress', -8)
  bump(life, 'reputation', -6)
}

export function creditYear(life: Life) {
  const c = balance(life).credit
  const m = life.money
  const years = clamp(life.age - 18, 0, 25)
  const usage = m.card / Math.max(500, cardLimit(life))
  const bankrupt = m.bankruptAge !== null && life.age - m.bankruptAge < c.bankruptcyYears
  const target = 672 + years * 5.2 + (m.loans.some(l => l.status === 'repay') ? 12 : 0) - clamp(usage, 0, 1.2) * 130 - (bankrupt ? 120 : 0) + (life.stats.discipline - 50) * 0.5
  const speed = target > life.credit ? c.pull * c.recoverScale : c.pull * 1.3
  life.credit = clamp(life.credit + (target - life.credit) * speed, 300, 850)
}
