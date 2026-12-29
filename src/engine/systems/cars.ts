import { LOANS, NAMES, balance, carModel, cityById, type CarModel } from '../data'
import type { Car, Life } from '../types'
import { bump, clamp, money, regret, round, say, uid, win } from '../util'
import { stream } from '../rng'
import { addLoan, autoRate, monthlyPayment, totalInterest } from './loans'
import { charge } from './wallet'

/** What a car is worth: loses a share each year down to a floor, moved by condition. */
export function valueAfterYear(model: CarModel, value: number, ageInYears: number, condition: number, isFirstYearNew: boolean): number {
  const drop = isFirstYearNew ? model.firstDrop : model.drop * (ageInYears > 20 ? 0.5 : 1)
  const wear = clamp((70 - condition) / 700, -0.02, 0.09)
  return Math.max(model.floor * clamp(condition / 70, 0.35, 1.1), value * (1 - drop - wear))
}

export interface CarQuote {
  price: number; tax: number; tradeValue: number; tradeOwed: number; back: number; down: number; financed: number; rate: number; monthly: number; interest: number
  shareOfIncome: number; approved: boolean; reason: string | null; warnings: string[]; insurance: number; running: number
}
export const incomeForLender = (life: Life) => life.career.job?.pay ?? (life.career.retired ? life.money.benefit + life.money.pension + life.money.brokerage * 0.04 + life.money.k401 * 0.04 : 0)

export function insuranceCost(life: Life, model: CarModel, coverage: Car['coverage']): number {
  const c = balance(life).carInsurance
  const age = c.age.find(a => a.upTo === null || life.age <= a.upTo)!.mult
  const record = life.tally.accidentUntil > life.turn ? c.accident : 1
  const carPart = coverage === 'full' ? model.insure : 0.5 + model.insure * 0.5
  return c[coverage] * age * record * carPart * cityById(life.city).insurance
}
export const fuelCost = (life: Life, model: CarModel) => model.fuel * (cityById(life.city).transit ? 0.8 : 1)
export function upkeepCost(life: Life, car: Car): number {
  const model = carModel(car.modelId)
  const older = 1 + Math.max(0, car.age - model.age) * 0.035
  return model.maintain * older * balance(life).carLife.care[car.care].cost
}

export function carQuote(life: Life, modelId: string, pay: 'cash' | 'loan', down: number, months: number, tradeInId: string | null): CarQuote {
  const model = carModel(modelId)
  const rules = LOANS.autoRules
  const trade = life.garage.find(c => c.id === tradeInId)
  const tradeValue = trade ? Math.round(trade.value * balance(life).carLife.tradeShare) : 0
  const tradeOwed = trade?.loanId ? (life.money.loans.find(l => l.id === trade.loanId)?.balance ?? 0) : 0
  const tax = Math.round(model.price * rules.salesTax)
  const net = Math.round(model.price + tax - tradeValue + tradeOwed)
  const total = Math.max(0, net)
  const back = Math.max(0, -net) // your trade was worth more, so the dealer pays you
  const income = incomeForLender(life)
  const insurance = insuranceCost(life, model, 'full')
  const running = insurance + model.maintain + fuelCost(life, model)
  const warnings: string[] = []
  const base = { price: model.price, tax, tradeValue, tradeOwed: Math.round(tradeOwed), back, insurance, running }
  if (pay === 'cash') {
    const short = total > life.money.cash
    if (!short && life.money.cash - total + back < 3000) warnings.push('This leaves you with almost nothing in the bank.')
    if (income > 0 && running / income > 0.1) warnings.push(`Insurance, gas and upkeep alone would run ${money(running)} a year.`)
    return { ...base, down: total, financed: 0, rate: 0, monthly: 0, interest: 0, shareOfIncome: 0, approved: !short, reason: short ? `You need ${money(total)} and have ${money(life.money.cash)}.` : null, warnings }
  }
  const put = clamp(down, 0, Math.min(total, Math.max(0, life.money.cash)))
  const financed = Math.max(0, total - put)
  const rate = autoRate(life.credit, model.isNew)
  const monthly = monthlyPayment(financed, rate, months)
  const share = income > 0 ? monthly / (income / 12) : 1
  const others = life.money.loans.filter(l => l.status === 'repay' && l.id !== trade?.loanId).reduce((a, l) => a + l.payment, 0)
  let reason: string | null = null
  if (income <= 0) reason = 'No lender will write a loan without an income.'
  else if (life.credit < rules.minCredit) reason = `Your ${Math.round(life.credit)} credit score is too low for any lender here.`
  else if (life.credit < rules.lowCredit && put < total * rules.lowCreditDownPct) reason = `With a ${Math.round(life.credit)} score they want at least ${money(total * rules.lowCreditDownPct)} down.`
  else if (share > rules.maxPaymentToIncome) reason = `The payment is ${Math.round(share * 100)}% of your income. Lenders stop at ${Math.round(rules.maxPaymentToIncome * 100)}%.`
  else if ((others + monthly) / (income / 12) > rules.maxDebtToIncome) reason = 'Your other debt payments leave no room for this one.'
  else if (financed > model.price * rules.maxLoanToValue) reason = `They will not lend ${money(financed)} on a ${money(model.price)} car. Pay down what you owe on the old one first.`
  const interest = totalInterest(financed, rate, months)
  if (share > rules.warnPaymentToIncome) warnings.push(`The payment is ${Math.round(share * 100)}% of your income before taxes. With insurance, gas and upkeep it is ${Math.round(((monthly * 12 + running) / Math.max(1, income)) * 100)}%.`)
  if (months >= 72) warnings.push(`At ${months} months you will likely owe more than it is worth for years.`)
  if (put < total * 0.1 && financed > 5000) warnings.push('With this little down, you are upside down the day you drive it home.')
  if (tradeOwed > tradeValue) warnings.push(`You still owe ${money(tradeOwed - tradeValue)} more than your trade is worth. That gets rolled into this loan.`)
  return { ...base, down: Math.round(put), financed: Math.round(financed), rate, monthly, interest, shareOfIncome: share, approved: !reason, reason, warnings }
}

function dropCarLoan(life: Life, car: Car): number {
  const loan = life.money.loans.find(l => l.id === car.loanId)
  if (!loan) return 0
  life.money.loans = life.money.loans.filter(l => l !== loan)
  return loan.balance
}
export function removeCar(life: Life, car: Car, sold: number, why: string) {
  life.garage = life.garage.filter(c => c !== car)
  life.pastCars.push({ modelId: car.modelId, color: car.color, from: car.boughtAge, to: life.age, paid: car.paid, sold: Math.round(sold), why })
}

export function buyCar(life: Life, modelId: string, color: string, pay: 'cash' | 'loan', down: number, months: number, tradeInId: string | null): string | null {
  const trade = life.garage.find(c => c.id === tradeInId) ?? null
  if (!trade && life.garage.length >= balance(life).carLife.maxCars) return 'You have nowhere to park another car. Sell one or trade it in.'
  const q = carQuote(life, modelId, pay, down, months, tradeInId)
  if (!q.approved) return q.reason
  const model = carModel(modelId)
  if (trade) {
    dropCarLoan(life, trade)
    removeCar(life, trade, q.tradeValue, 'Traded in')
  }
  life.money.cash += q.back - q.down
  const car: Car = {
    id: uid(life, 'car'), modelId, color, boughtAge: life.age, paid: model.price, value: model.price, miles: model.miles, condition: model.isNew ? 100 : clamp(92 - model.age * 1.6, 55, 92),
    age: model.age, care: 'full', coverage: 'full', loanId: null, history: [], spent: 0,
  }
  if (q.financed > 0) {
    const best = totalInterest(q.financed, q.rate, 36)
    const loan = addLoan(life, 'auto', `${model.name} loan`, q.financed, q.rate, months, car.id)
    loan.bestCase = best
    car.loanId = loan.id
    life.credit = clamp(life.credit - balance(life).credit.newLoanHit, 300, 850)
  }
  life.garage.unshift(car)
  const dealer = stream(life, 'dealer', life.count).pick(NAMES.dealers)
  const how = q.financed > 0 ? `${money(q.down)} down and ${money(q.monthly)} a month for ${months} months at ${(q.rate * 100).toFixed(2)}%` : q.back > 0 ? `the trade covered it, and they wrote you a check for ${money(q.back)}` : `${money(q.down)} in cash`
  car.history.push({ age: life.age, text: `Bought from ${dealer} for ${money(model.price)}` })
  say(life, 'car', `You bought a ${model.name} from ${dealer}: ${how}.${trade ? ` Your ${carModel(trade.modelId).name} went in on trade.` : ''}`)
  bump(life, 'happiness', model.joy * 0.45)
  if (model.level >= 6) win(life, `Bought a ${model.name}${q.financed > 0 ? '' : ' in cash'}`, model.level * 9)
  for (const goal of life.money.goals) if (goal.kind === 'carcash' && goal.carId === modelId && goal.status === 'open' && q.financed <= 0) {
    goal.status = 'met'
    goal.metAge = life.age
    say(life, 'good', `Goal met: you paid cash for the ${model.name}.`)
  }
  return null
}

export function sellCar(life: Life, carId: string): string | null {
  const car = life.garage.find(c => c.id === carId)
  if (!car) return 'That car is gone.'
  const price = round(car.value * balance(life).carLife.sellShare, 50)
  const owed = car.loanId ? (life.money.loans.find(l => l.id === car.loanId)?.balance ?? 0) : 0
  if (owed - price > life.money.cash) return `You owe ${money(owed)} and it would sell for ${money(price)}. You need ${money(owed - price)} in cash to close the loan.`
  dropCarLoan(life, car)
  life.money.cash += price - owed
  removeCar(life, car, price, 'Sold')
  const model = carModel(car.modelId)
  say(life, 'car', `You sold the ${model.name} for ${money(price)}. You paid ${money(car.paid)} at ${car.boughtAge}${owed > 0 ? `, and ${money(owed)} went straight to the lender` : ''}.`)
  if (owed > price) regret(life, `Sold the ${model.name} owing more than it was worth`, 20)
  return null
}

export function totalCar(life: Life, car: Car, how: string) {
  const model = carModel(car.modelId)
  const deductible = balance(life).carInsurance.deductible
  const owed = dropCarLoan(life, car)
  const payout = car.coverage === 'full' ? Math.max(0, car.value - deductible) : 0
  removeCar(life, car, payout, how)
  if (payout >= owed) life.money.cash += payout - owed
  else charge(life, owed - payout)
  say(life, 'bad', car.coverage === 'full'
    ? `Insurance paid ${money(payout)} for the ${model.name} after your deductible.${owed > payout ? ` You still owed ${money(owed - payout)} more than that, and it came out of your pocket.` : ''}`
    : `You only carried liability, so you got nothing for the ${model.name}.${owed > 0 ? ` The lender still wanted ${money(owed)}.` : ''}`)
  if (car.coverage !== 'full' && car.value > 5000) regret(life, `Lost the ${model.name} without full coverage`, 25)
}

/** A year of driving. Returns running costs for the year. */
export function carsYear(life: Life): number {
  const cfg = balance(life).carLife
  const rng = stream(life, 'cars')
  let total = 0
  for (const car of [...life.garage]) {
    const model = carModel(car.modelId)
    const share = car === life.garage[0] ? 1 : 0.25
    const care = cfg.care[car.care]
    const upkeep = upkeepCost(life, car)
    total += insuranceCost(life, model, car.coverage) * (share === 1 ? 1 : 0.6) + fuelCost(life, model) * share + upkeep
    car.miles += Math.round(cfg.milesPerYear * share * rng.range(0.8, 1.2))
    car.age++
    car.condition = clamp(car.condition + care.condition * (0.6 + 0.4 * share), 5, 100)
    const owned = life.age - car.boughtAge
    car.value = Math.round(valueAfterYear(model, car.value, car.age, car.condition, model.isNew && owned <= 0))
    car.spent += Math.round(upkeep)
    const risk = cfg.breakdownBase + (1 - model.reliability / 100) * 0.3 + Math.max(0, 62 - car.condition) / 130 + Math.max(0, car.miles - 120000) / 900000
    if (rng.chance(clamp(risk * (0.4 + 0.6 * share), 0, 0.75))) {
      const cost = round(clamp(model.maintain * rng.range(0.8, 3.2), 250, 14000), 10)
      total += cost
      car.spent += cost
      const part = rng.pick(model.level <= 3 ? ['alternator', 'transmission', 'water pump', 'suspension', 'starter', 'head gasket'] : ['cooling system', 'electronics', 'transmission', 'suspension', 'turbo', 'clutch'])
      const fixed = model.level >= 6 && part === 'turbo' ? 'cooling system' : part
      car.history.push({ age: life.age, text: `${fixed[0].toUpperCase()}${fixed.slice(1)} repair, ${money(cost)}` })
      say(life, 'car', `The ${model.name} needed ${fixed} work. ${money(cost)}${car.care === 'skip' ? ', and the mechanic asked when it was last serviced' : ''}.`)
      if (car.condition < 25 && rng.chance(0.4)) {
        say(life, 'bad', `It was not worth fixing again. The ${model.name} went to the scrapyard at ${Math.round(car.miles / 1000)},000 miles.`)
        const owed = dropCarLoan(life, car)
        if (owed > 0) charge(life, owed)
        removeCar(life, car, 0, 'Scrapped')
      }
    }
  }
  const main = life.garage[0]
  if (main) {
    const model = carModel(main.modelId)
    const odds = (life.age < 25 ? cfg.youngAccident : cfg.accident) * (1 + (55 - life.stats.discipline) / 160) * (model.hp > 380 ? 1.25 : 1)
    if (rng.chance(odds)) accident(life, main, rng.chance(0.55), rng.next())
    else if (rng.chance(cfg.theft * (cityById(life.city).level === 'very_high' ? 1.8 : cityById(life.city).level === 'high' ? 1.4 : 1))) {
      say(life, 'bad', `You walked out one morning and the ${model.name} was not there. The police took a report and wished you luck.`)
      totalCar(life, main, 'Stolen')
    }
  }
  return total
}

export function accident(life: Life, car: Car, atFault: boolean, severity: number, story?: string) {
  const model = carModel(car.modelId)
  const cfg = balance(life).carInsurance
  if (atFault) life.tally.accidentUntil = life.turn + cfg.accidentYears + 1
  const line = story ?? (atFault ? `You looked down for a second and hit the car in front of you. It was your fault.` : 'Someone ran a red light and hit you.')
  if (severity > 0.8) {
    say(life, 'bad', `${line} The ${model.name} was totaled.${story === undefined ? ' You walked away sore and shaking.' : ''}`.trim())
    bump(life, 'health', -4)
    totalCar(life, car, 'Totaled')
  } else {
    const damage = round(clamp(car.value * (0.08 + severity * 0.35), 600, 40000), 50)
    const cost = !atFault ? 0 : car.coverage === 'full' ? Math.min(damage, cfg.deductible) : damage
    charge(life, cost)
    car.condition = clamp(car.condition - 6 - severity * 12, 10, 100)
    car.value = Math.round(car.value * (0.95 - severity * 0.06))
    car.history.push({ age: life.age, text: `${atFault ? 'At-fault crash' : 'Hit by another driver'}, ${money(damage)} in damage` })
    say(life, 'bad', `${line} ${money(damage)} in damage to the ${model.name}. ${!atFault ? 'Their insurance paid.' : car.coverage === 'full' ? `Insurance covered all but ${money(cost)}, and your rate jumps for three years.` : `With liability only, all of it was yours, and your rate jumps for three years.`}`.trim())
  }
  bump(life, 'stress', 4)
}

export const garageJoy = (life: Life) => {
  let best = 0
  for (const car of life.garage) {
    const model = carModel(car.modelId)
    const fade = Math.pow(balance(life).carLife.joyFade, Math.max(0, life.age - car.boughtAge) * 0.5)
    best = Math.max(best, model.joy * (0.45 + 0.55 * fade) * clamp(car.condition / 75, 0.5, 1.05))
  }
  return best
}
export const garageLooks = (life: Life) => Math.max(0, ...life.garage.map(c => carModel(c.modelId).looks))
