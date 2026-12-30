import { isCatalog, marketValue, yearlyMiles } from '../catalog'
import { mateReacts, spousePay } from './people'
import { DEALING, LOANS, UPGRADES, balance, carModel, carName, cityById, dealerById, homeType, type CarModel, type DealerId, type Upgrade } from '../data'
import type { Car, Life } from '../types'
import { because, big, bump, clamp, money, regret, round, say, uid, win, tell, news } from '../util'
import { stream } from '../rng'
import { atLeast, must, whole, type Need } from '../req'
import { addLoan, autoRate, monthlyPayment, totalInterest, turnedDown } from './loans'
import { charge } from './wallet'
import { fuelPrice } from './economy'
import { findListing, issueById, markGone, sellerName } from './dealers'
import { theftOdds, where } from './rentals'
import { addressInsurance } from './hoods'

/** The parts of a listing a lender cares about. */
export interface ForSale { modelId: string; dealer: DealerId; price: number; isNew: boolean }

/** What a car is worth: loses a share each year down to a floor, moved by condition. */
export function valueAfterYear(model: CarModel, value: number, ageInYears: number, condition: number, isFirstYearNew: boolean): number {
  const drop = isFirstYearNew ? model.firstDrop : model.drop * (ageInYears > 20 ? 0.5 : 1)
  const wear = clamp((70 - condition) / 700, -0.02, 0.09)
  return Math.max(model.floor * clamp(condition / 70, 0.35, 1.1), value * (1 - drop - wear))
}

export interface CarQuote {
  price: number; tax: number; tradeValue: number; tradeOwed: number; back: number; down: number; financed: number; rate: number; monthly: number; interest: number
  shareOfIncome: number; approved: boolean; reason: string | null; warnings: string[]; insurance: number; running: number
  /** Everything the lender checks, met or not */
  needs: Need[]
}
/** A spouse signs too, so their pay counts. */
export const incomeForLender = (life: Life) => (life.career.job?.pay ?? (life.career.retired ? life.money.benefit + life.money.pension + life.money.brokerage * 0.04 + life.money.k401 * 0.04 : 0)) + spousePay(life)

export function insuranceCost(life: Life, model: CarModel, coverage: Car['coverage']): number {
  const c = balance(life).carInsurance
  const age = c.age.find(a => a.upTo === null || life.age <= a.upTo)!.mult
  const record = life.tally.accidentUntil > life.turn ? c.accident : 1
  const carPart = coverage === 'full' ? model.insure : 0.5 + model.insure * 0.5
  return c[coverage] * age * record * carPart * cityById(life.city).insurance * addressInsurance(life.city, where(life).safety)
}
export const fuelCost = (life: Life, model: CarModel) => model.fuel * (cityById(life.city).transit ? 0.8 : 1) * fuelPrice(life)
export function upkeepCost(life: Life, car: Car): number {
  const model = carModel(car.modelId)
  const older = 1 + Math.max(0, car.age - model.age) * 0.035
  return model.maintain * older * balance(life).carLife.care[car.care].cost * ('wrench' in life.memory.flags ? balance(life).carLife.wrench : 1)
}

/** What one car costs to keep for a year before anything breaks. The first car gets most of the miles. */
export function carBill(life: Life, car: Car, main: boolean) {
  const model = carModel(car.modelId)
  return { insurance: insuranceCost(life, model, car.coverage) * (main ? 1 : 0.6), fuel: fuelCost(life, model) * (main ? 1 : 0.25), upkeep: upkeepCost(life, car) }
}

export const carTerms = (price: number) => (price >= DEALING.longLoans.over ? DEALING.longLoans.terms : LOANS.auto.terms)
export function carQuote(life: Life, listing: ForSale, pay: 'cash' | 'loan', down: number, months: number, tradeInId: string | null): CarQuote {
  const model = carModel(listing.modelId)
  const dealer = dealerById(listing.dealer)
  const price = listing.price
  const rules = LOANS.autoRules
  const trade = dealer.trade ? life.garage.find(c => c.id === tradeInId) : undefined
  const tradeValue = trade ? Math.round(trade.value * balance(life).carLife.tradeShare) : 0
  const tradeOwed = trade?.loanId ? (life.money.loans.find(l => l.id === trade.loanId)?.balance ?? 0) : 0
  const tax = Math.round(price * rules.salesTax)
  const net = Math.round(price + tax - tradeValue + tradeOwed)
  const total = Math.max(0, net)
  const back = Math.max(0, -net) // your trade was worth more, so the dealer pays you
  const income = incomeForLender(life)
  const insurance = insuranceCost(life, model, 'full')
  const running = insurance + model.maintain + fuelCost(life, model)
  const warnings: string[] = []
  const base = { price, tax, tradeValue, tradeOwed: Math.round(tradeOwed), back, insurance, running }
  if (pay === 'cash') {
    const short = total > life.money.cash
    if (income > 0 && running / income > 0.1) warnings.push(`Insurance, gas and upkeep alone would run ${money(running)} a year.`)
    return { ...base, down: total, financed: 0, rate: 0, monthly: 0, interest: 0, shareOfIncome: 0, approved: !short, reason: short ? `You need ${money(total)} and have ${money(life.money.cash)}.` : null, warnings, needs: [atLeast('Cash', total, life.money.cash, 0, money)] }
  }
  const put = clamp(down, 0, Math.min(total, Math.max(0, life.money.cash)))
  const financed = Math.max(0, total - put)
  const rate = autoRate(life.credit, listing.isNew) + dealer.rateAdd
  const monthly = monthlyPayment(financed, rate, months)
  const share = income > 0 ? monthly / (income / 12) : 1
  const others = life.money.loans.filter(l => l.status === 'repay' && l.id !== trade?.loanId).reduce((a, l) => a + l.payment, 0)
  let reason: string | null = null
  if (life.age < 18) reason = 'You have to be 18 to sign for a loan. Until then it is cash.'
  else if (income <= 0) reason = 'No lender will write a loan without an income.'
  else if (life.credit < rules.minCredit) reason = `Your ${Math.round(life.credit)} credit score is too low for any lender here.`
  else if (life.credit < rules.lowCredit && put < total * rules.lowCreditDownPct) reason = `With a ${Math.round(life.credit)} score they want at least ${money(total * rules.lowCreditDownPct)} down.`
  else if (share > rules.maxPaymentToIncome) reason = `The payment is ${Math.round(share * 100)}% of your income. Lenders stop at ${Math.round(rules.maxPaymentToIncome * 100)}%.`
  else if ((others + monthly) / (income / 12) > rules.maxDebtToIncome) reason = 'Your other debt payments leave no room for this one.'
  else if (financed > price * rules.maxLoanToValue) reason = `They will not lend ${money(financed)} on a ${money(price)} car. Pay down what you owe on the old one first.`
  const all = income > 0 ? (others + monthly) / (income / 12) : 1
  const needs: Need[] = [
    ...(life.age < 18 ? [must('Age', false, String(life.age), undefined, '18')] : []),
    must('Income', income > 0, income > 0 ? `${money(income)} a year` : 'None', 'A lender wants to see a paycheck.', 'A steady one'),
    atLeast('Credit score', rules.minCredit, life.credit, 0, whole, 'Paying everything on time raises it.'),
    ...(life.credit < rules.lowCredit ? [atLeast('Down payment', Math.ceil(total * rules.lowCreditDownPct), put, 0, money, 'Weak credit means more money down.')] : []),
    ...(income > 0 ? [
      must('The payment', share <= rules.maxPaymentToIncome, `you are at ${Math.round(share * 100)}%`, 'Put more down, stretch the loan or pick a cheaper car.', `${Math.round(rules.maxPaymentToIncome * 100)}% of your income or less`),
      must('All your debts', all <= rules.maxDebtToIncome, `you are at ${Math.round(all * 100)}%`, 'Pay something else off first.', `${Math.round(rules.maxDebtToIncome * 100)}% of your income or less`),
    ] : []),
    ...(financed > price * rules.maxLoanToValue ? [must('Loan size', false, `you asked for ${money(financed)}`, 'Pay down what you owe on the old car first.', `${money(price * rules.maxLoanToValue)} or less`)] : []),
  ]
  const interest = totalInterest(financed, rate, months)
  if (share > rules.warnPaymentToIncome) warnings.push(`The payment is ${Math.round(share * 100)}% of your income before taxes. With insurance, gas and upkeep it is ${Math.round(((monthly * 12 + running) / Math.max(1, income)) * 100)}%.`)
  if (months >= 72 && financed > 5000) warnings.push(`At ${months} months you will likely owe more than it is worth for years.`)
  if (put < total * 0.1 && financed > 5000) warnings.push('With this little down, you are upside down the day you drive it home.')
  if (tradeOwed > tradeValue) warnings.push(`You still owe ${money(tradeOwed - tradeValue)} more than your trade is worth. That gets rolled into this loan.`)
  return { ...base, down: Math.round(put), financed: Math.round(financed), rate, monthly, interest, shareOfIncome: share, approved: !reason, reason, warnings, needs }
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

/** How many cars fit where you live. More than that has to go into paid storage. */
export function garageSpots(life: Life): number {
  const spots = balance(life).carLife.spots
  const base = life.housing === 'own' ? 0 : life.housing === 'parents' ? spots.parents[life.wealth] : spots[life.housing as 'alone'] ?? 2
  // Tenants keep their garage to themselves
  return base + life.homes.filter(h => h.use !== 'rent').reduce((n, h) => n + h.garage + homeType(h.typeId).drive, 0)
}
export const inStorage = (life: Life) => Math.max(0, life.garage.length - garageSpots(life))
export const newCar = (life: Life, modelId: string, patch: Partial<Car>): Car => {
  const model = carModel(modelId)
  return {
    id: uid(life, 'car'), modelId, color: 'silver', boughtAge: life.age, paid: model.price, value: model.price, miles: model.miles, condition: model.isNew ? 100 : clamp(92 - model.age * 1.6, 55, 92),
    age: model.age, care: 'full', coverage: 'full', loanId: null, history: [], spent: 0, accidents: 0, work: {}, extra: 0, ...patch,
  }
}
export const carWorth = (car: Car) => Math.round(isCatalog(car.modelId) ? marketValue(car.modelId, car.age, car.miles, car.condition, car.accidents) + car.extra : car.value)

export function buyCar(life: Life, listingId: string, pay: 'cash' | 'loan', down: number, months: number, tradeInId: string | null): string | null {
  const l = findListing(life, listingId)
  if (!l) return 'That one is already gone.'
  if (life.age < 16) return 'You need a license first. That starts at 16.'
  const trade = dealerById(l.dealer).trade ? (life.garage.find(c => c.id === tradeInId) ?? null) : null
  const spots = garageSpots(life)
  if (!trade && life.garage.length >= spots) return `You have room for ${spots === 1 ? 'one car' : `${spots} cars`} where you live. Sell one, trade one in, or get a bigger garage.`
  if (pay === 'loan' && !carTerms(l.price).includes(months)) return 'Pick one of the loan lengths they offer.'
  const q = carQuote(life, l, pay, down, months, tradeInId)
  if (!q.approved) return pay === 'cash' ? q.reason : turnedDown(life, `the ${l.name}`, q.reason!)
  const model = carModel(l.modelId)
  if (trade) {
    dropCarLoan(life, trade)
    removeCar(life, trade, q.tradeValue, 'Traded in')
  }
  life.money.cash += q.back - q.down
  const value = l.isNew ? l.fair * balance(life).carLife.newPenalty : marketValue(l.modelId, model.age, l.miles, l.real.condition, l.real.accidents) - l.real.cost
  const car = newCar(life, l.modelId, { color: l.color, paid: l.price, value: Math.round(Math.max(400, value)), miles: l.miles, condition: l.real.condition, accidents: l.real.accidents })
  if (q.financed > 0) {
    const loan = addLoan(life, 'auto', `${carName(l.modelId)} loan`, q.financed, q.rate, months, car.id)
    loan.bestCase = totalInterest(q.financed, q.rate, 36)
    car.loanId = loan.id
    life.credit = clamp(life.credit - balance(life).credit.newLoanHit, 300, 850)
  }
  life.garage.unshift(car)
  markGone(life, l.id)
  const seller = sellerName(l)
  const how = q.financed > 0 ? `${money(q.down)} down and ${money(q.monthly)} a month for ${months} months at ${(q.rate * 100).toFixed(2)}%` : q.back > 0 ? `the trade covered it, and they wrote you a check for ${money(q.back)}` : `${money(q.down)} in cash`
  car.history.push({ age: life.age, text: `Bought from ${seller} for ${money(l.price)}` })
  tell(life, 4, 'car', `You bought a ${model.name} from ${seller}: ${how}.${trade ? ` Your ${carName(trade.modelId)} went in on trade.` : ''}`)
  big(life, { kind: 'car', head: model.name, sub: how, art: model.id, color: l.color })
  mateReacts(life, `the ${carName(model.id)}`, q.price)
  if (l.real.issue) {
    const issue = issueById(l.real.issue)
    if (!l.inspected) say(life, 'bad', `Two weeks later you found out why it was for sale. ${issue.line} ${money(l.real.cost)} to fix.`)
    else say(life, 'car', `You had the ${issue.name.toLowerCase()} fixed first. ${money(l.real.cost)}.`)
    charge(life, l.real.cost)
    car.spent += l.real.cost
    car.history.push({ age: life.age, text: `${issue.name}, ${money(l.real.cost)}` })
    car.value = Math.round(car.value + l.real.cost * 0.8)
    if (!l.inspected) regret(life, `Bought the ${carName(l.modelId)} without having it checked`, Math.min(24, 6 + l.real.cost / 600))
  }
  if (!l.inspected && l.real.accidents > l.accidents) say(life, 'bad', 'A body shop spotted it before you did: this car has been wrecked and repainted, and nobody told you.')
  bump(life, 'happiness', Math.min(12, model.joy * 0.45))
  if (model.level >= 6) win(life, `Bought a ${model.name}${q.financed > 0 ? '' : ' in cash'}`, Math.min(80, model.level * 9))
  for (const goal of life.money.goals) if (goal.kind === 'carcash' && goal.status === 'open' && pay === 'cash' && l.price >= goal.target && (!goal.carId || goal.carId === l.modelId)) {
    goal.status = 'met'
    goal.metAge = life.age
    say(life, 'good', `Goal met: you paid cash for the ${carName(l.modelId)}.`)
  }
  return null
}

/** Selling the same year you bought makes buyers nervous, so it pays less. */
export const salePrice = (life: Life, car: Car) => round(car.value * (car.boughtAge === life.age && car.paid > 0 ? balance(life).carLife.flipShare : balance(life).carLife.sellShare), 50)

export const upgradeCost = (car: Car, u: Upgrade) => round(u.base + u.share * car.value, 25)
/** Null when it can be done now, otherwise why not. */
export function upgradeBlock(life: Life, car: Car, u: Upgrade): string | null {
  const done = car.work[u.id]
  if (u.below && car.condition >= u.below) return 'It is in better shape than that'
  if (done !== undefined && !u.below && (!u.every || done === life.age)) return u.every ? 'Done this year' : 'Done'
  return life.money.cash < upgradeCost(car, u) ? 'Not enough cash' : null
}
export function upgradeCar(life: Life, carId: string, id: string): string | null {
  const car = life.garage.find(c => c.id === carId)
  const u = UPGRADES.find(x => x.id === id)
  if (!car || !u) return 'That car is gone.'
  const block = upgradeBlock(life, car, u)
  if (block) return `${block}.`
  const cost = upgradeCost(car, u)
  life.money.cash -= cost
  car.spent += cost
  car.work[id] = life.age
  car.condition = clamp(car.condition + (u.condition ?? 0), 5, 100)
  car.extra += cost * (u.value ?? 0) * (u.below ? 0 : 1)
  car.value = isCatalog(car.modelId) ? carWorth(car) : Math.round(car.value * (1 + (u.condition ?? 0) / 300) + cost * (u.value ?? 0))
  car.history.push({ age: life.age, text: `${u.name}, ${money(cost)}` })
  say(life, 'car', `You paid ${money(cost)} for ${u.name.toLowerCase()} on the ${carName(car.modelId)}. ${u.detail}`)
  bump(life, 'happiness', Math.min(4, 0.6 + (u.joy ?? 0) * 1.4 + (u.below ? 3 : 0)))
  return null
}

export function giveCar(life: Life, carId: string, personId: string): string | null {
  const car = life.garage.find(c => c.id === carId)
  const person = life.people.find(p => p.id === personId && p.alive)
  if (!car || !person) return 'That is not possible anymore.'
  if (car.loanId) return 'You can\'t give away a car the bank still owns part of.'
  if (person.age < 16) return `${person.name.split(' ')[0]} is too young to drive.`
  const first = person.name.split(' ')[0]
  const lift = clamp(7 + Math.log10(Math.max(1000, car.value) / 1000) * 9 + (car.condition - 60) / 12, 4, 30)
  person.rel = clamp(person.rel + lift, 0, 100)
  life.tally.impact += Math.min(6, car.value / 8000)
  removeCar(life, car, 0, `Given to ${first}`)
  say(life, 'people', `You handed ${first} the keys to the ${carName(car.modelId)} and the title with ${person.pronoun === 'they' ? 'their' : person.pronoun === 'he' ? 'his' : 'her'} name on it. ${car.value > 30000 ? `${first} did not say anything for a full minute.` : `${first} drove it around the block twice before coming back to say thank you.`}`)
  bump(life, 'happiness', 4)
  if (car.value > 15000) win(life, `Gave ${first} a ${carName(car.modelId)}`, 18)
  return null
}

export function sellCar(life: Life, carId: string): string | null {
  const car = life.garage.find(c => c.id === carId)
  if (!car) return 'That car is gone.'
  const price = salePrice(life, car)
  const owed = car.loanId ? (life.money.loans.find(l => l.id === car.loanId)?.balance ?? 0) : 0
  if (owed - price > life.money.cash) return `You owe ${money(owed)} and it would sell for ${money(price)}. You need ${money(owed - price)} in cash to close the loan.`
  dropCarLoan(life, car)
  life.money.cash += price - owed
  removeCar(life, car, price, 'Sold')
  tell(life, 4, 'car', `You sold the ${carName(car.modelId)} for ${money(price)}. You paid ${money(car.paid)} at ${car.boughtAge}${owed > 0 ? `, and ${money(owed)} went straight to the lender` : ''}.`)
  if (owed > price) regret(life, `Sold the ${carName(car.modelId)} owing more than it was worth`, 20)
  return null
}

export function totalCar(life: Life, car: Car, how: string) {
  const deductible = balance(life).carInsurance.deductible
  const owed = dropCarLoan(life, car)
  const payout = car.coverage === 'full' ? Math.max(0, car.value - deductible) : 0
  removeCar(life, car, payout, how)
  if (payout >= owed) life.money.cash += payout - owed
  else charge(life, owed - payout)
  tell(life, 4, 'bad', car.coverage === 'full' && payout <= 0
    ? `The ${carName(car.modelId)} was worth less than your deductible, so insurance paid nothing.${owed > 0 ? ` You still owed ${money(owed)}.` : ''}`
    : car.coverage === 'full'
    ? `Insurance paid ${money(payout)} for the ${carName(car.modelId)} after your deductible.${owed > payout ? ` You still owed ${money(owed - payout)} more than that, and it came out of your pocket.` : ''}`
    : `You only carried liability, so you got nothing for the ${carName(car.modelId)}.${owed > 0 ? ` The lender still wanted ${money(owed)}.` : ''}`)
  if (car.coverage !== 'full' && car.value > 5000) regret(life, `Lost the ${carName(car.modelId)} without full coverage`, 25)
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
    const { insurance, fuel, upkeep } = carBill(life, car, share === 1)
    total += insurance + fuel + upkeep
    const known = isCatalog(car.modelId)
    car.miles += Math.round((known ? yearlyMiles(car.modelId) : cfg.milesPerYear) * share * rng.range(0.8, 1.2))
    car.age++
    car.condition = clamp(car.condition + care.condition * (0.6 + 0.4 * share), 5, 100)
    const owned = life.age - car.boughtAge
    car.extra = Math.round(car.extra * cfg.extraFade)
    car.value = known ? carWorth(car) : Math.round(valueAfterYear(model, car.value, car.age, car.condition, model.isNew && owned <= 0))
    car.spent += Math.round(upkeep)
    const risk = cfg.breakdownBase + (1 - (model.reliability + workSum(car, 'reliability')) / 100) * 0.3 + Math.max(0, 62 - car.condition) / 130 + Math.max(0, car.miles - 120000) / 900000
    if (rng.chance(clamp(risk * (0.4 + 0.6 * share), 0, 0.75))) {
      const cost = round(clamp(model.maintain * rng.range(0.8, 3.2), 250, Math.max(14000, model.maintain * 1.4)), 10)
      total += cost
      car.spent += cost
      const part = rng.pick(model.level <= 3 ? ['alternator', 'transmission', 'water pump', 'suspension', 'starter', 'head gasket'] : ['cooling system', 'electronics', 'transmission', 'suspension', 'turbo', 'clutch'])
      const fixed = model.level >= 6 && part === 'turbo' ? 'cooling system' : part
      car.history.push({ age: life.age, text: `${fixed[0].toUpperCase()}${fixed.slice(1)} repair, ${money(cost)}` })
      // Small repairs live in the car's own history. Only the ones you would remember make the story of the year
      if (cost >= cfg.notable || cost > (life.money.sheet?.salary ?? 0) * 0.04 || car.care === 'skip') {
        say(life, 'car', `The ${carName(car.modelId)} needed ${fixed} work, ${money(cost)}.${car.care === 'skip' ? ' The mechanic asked when it was last serviced.' : ''}`)
        const since = life.memory.flags.h_skip_car
        if (car.care === 'skip' && since !== undefined) because(life, `you stopped servicing it at ${life.age - (life.turn - since)}`)
      }
      if (car.condition < 25 && rng.chance(0.4)) {
        say(life, 'bad', `You sent the ${carName(car.modelId)} to the scrapyard at ${Math.round(car.miles / 1000)},000 miles.`)
        news(life, 'scrapped', { car: carName(car.modelId) }, look(car))
        const owed = dropCarLoan(life, car)
        if (owed > 0) charge(life, owed)
        removeCar(life, car, 0, 'Scrapped')
      }
    }
  }
  total += inStorage(life) * cfg.storage
  const main = life.garage[0]
  if (main) {
    const model = carModel(main.modelId)
    const odds = (life.age < 25 ? cfg.youngAccident : cfg.accident) * (1 + (55 - life.stats.discipline) / 160) * (model.hp > 380 ? 1.25 : 1) * (main.work.tires !== undefined ? 0.8 : 1)
    if (rng.chance(odds)) accident(life, main, rng.chance(0.55), rng.next())
    else if (rng.chance(cfg.theft * theftOdds(life) * (cityById(life.city).level === 'very_high' ? 1.8 : cityById(life.city).level === 'high' ? 1.4 : 1))) {
      tell(life, 4, 'bad', `Somebody stole the ${carName(main.modelId)}. The police took a report and wished you luck.`)
      if (where(life).hood && where(life).safety < 45) because(life, `you park on the street in ${where(life).hood}`)
      const at = life.log.length - 1
      totalCar(life, main, 'Stolen')
      news(life, 'stolen', { car: carName(main.modelId) }, look(main), at)
    }
  }
  return total
}

const look = (car: Car) => ({ art: car.modelId, color: car.color })
export function accident(life: Life, car: Car, atFault: boolean, severity: number, story?: string) {
  const cfg = balance(life).carInsurance
  if (atFault) life.tally.accidentUntil = life.turn + cfg.accidentYears + 1
  const line = story ?? (atFault ? `You looked down for a second and hit the car in front of you.` : 'Someone ran a red light and hit you.')
  if (severity > 0.8) {
    tell(life, 4, 'bad', `${line} The ${carName(car.modelId)} was totaled.${story === undefined ? ' You walked away sore and shaking.' : ''}`.trim())
    bump(life, 'health', -4)
    const at = life.log.length - 1
    totalCar(life, car, 'Totaled')
    news(life, 'totaled', { car: carName(car.modelId) }, look(car), at)
  } else {
    const damage = round(clamp(car.value * (0.08 + severity * 0.35), 600, 40000), 50)
    const cost = !atFault ? 0 : car.coverage === 'full' ? Math.min(damage, cfg.deductible) : damage
    charge(life, cost)
    car.condition = clamp(car.condition - 6 - severity * 12, 10, 100)
    car.accidents++
    car.value = isCatalog(car.modelId) ? carWorth(car) : Math.round(car.value * (0.95 - severity * 0.06))
    car.history.push({ age: life.age, text: `${atFault ? 'At-fault crash' : 'Hit by another driver'}, ${money(damage)} in damage` })
    say(life, 'bad', `${line} ${money(damage)} in damage to the ${carName(car.modelId)}. ${!atFault ? 'Their insurance paid.' : car.coverage === 'full' ? `Insurance covered all but ${money(cost)}, and your rate jumps for three years.` : `With liability only, all of it was yours, and your rate jumps for three years.`}`.trim())
    news(life, 'crash', {}, look(car))
  }
  bump(life, 'stress', 4)
}
function workSum(car: Car, key: 'joy' | 'looks' | 'reliability') {
  return Object.keys(car.work).reduce((a, id) => a + (UPGRADES.find(u => u.id === id)?.[key] ?? 0), 0)
}

export const garageJoy = (life: Life) => {
  let best = 0
  for (const car of life.garage) {
    const model = carModel(car.modelId)
    const fade = Math.pow(balance(life).carLife.joyFade, Math.max(0, life.age - car.boughtAge) * 0.5)
    best = Math.max(best, (model.joy + workSum(car, 'joy')) * (0.45 + 0.55 * fade) * clamp(car.condition / 75, 0.5, 1.05))
  }
  return best
}
export const garageLooks = (life: Life) => Math.max(0, ...life.garage.map(c => carModel(c.modelId).looks + workSum(c, 'looks')))
