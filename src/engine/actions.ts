import { LOANS, SCHOOLS, TAXES, balance, carModel, careerById, cityById, majorById } from './data'
import type { Action, Life, Opening } from './types'
import { advanceYear, clean, retire } from './advance'
import { bump, clamp, inline, invested, money, say, uid } from './util'
import { stream } from './rng'
import { collegeDegree } from './cond'
import { applySchool, canStudyMcat, enroll, finishSchool, schoolChoices } from './systems/school'
import { endJob, graduationCard, offerCard, refreshOpenings, resolveOffer, takeJob } from './systems/career'
import { resolvePartner } from './careers/accounting'
import { resolveMaster } from './careers/trade'
import { resolveRank } from './careers/medicine'
import { buyCar, sellCar } from './systems/cars'
import { bankruptcy, loanDone } from './systems/money'
import { federalTax, stateOf, stateTax } from './systems/taxes'
import { autoRate, isFederal, monthlyPayment, privateStudentRate } from './systems/loans'
import { sellBrokerage } from './systems/wallet'
import { resolveEvent } from './systems/events'

/** Applies one action to `life` in place. Returns a message when it can't be done. */
export function perform(life: Life, action: Action): string | null {
  if (life.dead) return 'This life is over.'
  const m = life.money
  if (life.pending.length && action.t !== 'choose') return 'Make the decision in front of you first.'
  switch (action.t) {
    case 'age':
      advanceYear(life)
      return null
    case 'choose':
      return choose(life, action.option)
    case 'effort':
      life.career.effort = action.value
      return null
    case 'schoolEffort': {
      const total = Object.values(action.value).reduce((a, b) => a + b, 0)
      if (total !== balance(life).school.effortPoints || Object.values(action.value).some(v => v < 0)) return 'Effort has to add up to 10.'
      life.edu.effort = { ...action.value }
      return null
    }
    case 'internTarget':
      life.edu.internTarget = action.value
      return null
    case 'premed':
      if (action.value && !life.edu.current && collegeDegree(life) && !life.edu.premed) {
        if (m.cash < 6000) return 'Science classes after graduation cost about $6,000. You need it in cash.'
        m.cash -= 6000
        say(life, 'school', 'You signed up for the science classes medical schools require. They cost $6,000.')
      }
      life.edu.premed = action.value
      if (!action.value) life.edu.studyMcat = false
      return null
    case 'studyMcat':
      if (action.value && !canStudyMcat(life)) return 'You can study for the MCAT from your junior year on, once you are on the pre-med track.'
      life.edu.studyMcat = action.value
      return null
    case 'cpaPlan':
      life.career.cpa.sections = action.sections.slice(0, 4)
      life.career.cpa.study = action.study
      return null
    case 'extraCover':
      life.career.extraCover = action.value
      if (action.value) life.memory.flags.extra_cover = life.turn
      else delete life.memory.flags.extra_cover
      return null
    case 'applySchool': {
      const option = schoolChoices(life).find(c => c.id === action.programId)
      if (!option) return 'That program is not open to you.'
      if (option.blocked) return option.blocked
      if (action.programId === 'med' && m.cash < SCHOOLS.medSchool.applyCost) return `Applications cost about ${money(SCHOOLS.medSchool.applyCost)}.`
      applySchool(life, action.programId, action.major)
      return null
    }
    case 'ged':
      if (life.edu.level !== 'none') return 'You already have a diploma.'
      if (m.cash < SCHOOLS.ged.cost) return `The tests cost ${money(SCHOOLS.ged.cost)}.`
      m.cash -= SCHOOLS.ged.cost
      if (stream(life, 'ged', life.count++).chance(clamp(0.62 + (life.stats.smarts - 45) * 0.01, 0.35, 0.96))) {
        life.edu.level = 'ged'
        say(life, 'good', 'You passed all four GED tests. It took you some nights at the library, and nobody can take it back.')
        bump(life, 'happiness', 5)
        bump(life, 'discipline', 2)
        refreshOpenings(life)
      } else say(life, 'bad', 'You missed the passing score on the math section. You can sit for it again.')
      return null
    case 'changeMajor': {
      const now = life.edu.current
      if (!now || now.level === 'master' || now.level === 'professional') return 'You are not in an undergraduate program.'
      if (now.major === action.major) return null
      const lost = now.credits >= 60 ? 30 : now.credits >= 30 ? 10 : 0
      now.credits -= lost
      now.major = action.major
      say(life, 'school', `You changed your major to ${majorById(action.major).name.toLowerCase()}.${lost ? ` ${lost} credits no longer count, so graduation moves back.` : ''}`)
      return null
    }
    case 'leaveSchool':
      if (!life.edu.current) return 'You are not in school.'
      say(life, 'choice', `You left ${life.edu.current.schoolName} without finishing.`)
      life.tally.regrets.push({ text: `Left ${life.edu.current.schoolName} without a degree`, size: 22 })
      life.edu.accepted = null
      finishSchool(life)
      refreshOpenings(life)
      return null
    case 'applyJob': {
      const o = life.career.openings.find(x => x.id === action.openingId)
      if (!o || o.status === 'rejected') return 'That opening is closed.'
      if (life.career.applied >= balance(life).work.maxApplications) return 'You have sent out all the applications you have time for this year.'
      life.career.applied++
      if (o.careerId === 'electrical_contractor') {
        takeJob(life, o)
        return null
      }
      if (stream(life, 'apply', life.count++).chance(o.odds)) offerCard(life, o)
      else {
        o.status = 'rejected'
        say(life, 'info', `${o.employer} passed on you for ${inline(o.title)}.`)
      }
      return null
    }
    case 'quitJob':
      if (!life.career.job) return 'You are not working.'
      say(life, 'choice', `You quit your job at ${life.career.job.employer}.`)
      endJob(life, 'Quit')
      refreshOpenings(life)
      return null
    case 'retire': {
      if (life.career.retired) return 'You are already retired.'
      if (life.age < 50 && invested(life) + m.cash < 750000) return 'You can retire once you are 50, or once you have at least $750,000 put away.'
      retire(life)
      say(life, 'good', `You retired at ${life.age} with ${money(invested(life) + m.cash)} saved. ${life.career.job ? 'They gave you a card everybody had signed.' : ''}`)
      life.tally.bestDeal.push({ text: `Retired at ${life.age}`, size: life.age < 55 ? 75 : 25 })
      endJob(life, 'Retired')
      life.career.retired = true
      life.career.openings = []
      for (const g of m.goals) if (g.kind === 'retire' && g.status === 'open') {
        g.status = 'met'
        g.metAge = life.age
      }
      return null
    }
    case 'lifestyle':
      life.lifestyle = action.value
      return null
    case 'housing':
      if (action.value === 'campus') return 'Campus housing comes with being a student.'
      if (action.value === 'parents') {
        if (!life.people.some(p => (p.role === 'mother' || p.role === 'father') && p.alive)) return 'That is not an option anymore.'
        if (life.age > balance(life).housing.parentsMaxAge) return 'Your parents turned your room into something else years ago.'
      }
      life.housing = action.value
      return null
    case 'freeTime':
      life.freeTime = action.value
      return null
    case 'move': {
      if (action.city === life.city) return null
      if (life.edu.current) return 'Finish or leave school before you move.'
      const cost = balance(life).housing.moveCost
      if (m.cash < cost) return `Moving costs about ${money(cost)}. You have ${money(m.cash)}.`
      const job = life.career.job
      if (job && !careerById(job.careerId).selfEmployed) endJob(life, 'Moved away')
      m.cash -= cost
      life.city = action.city
      if (life.housing === 'parents') life.housing = 'roommates'
      for (const p of life.people) if (p.alive) p.rel = clamp(p.rel - 7, 0, 100)
      say(life, 'choice', `You packed up and moved to ${cityById(action.city).name}. It cost ${money(cost)}${job ? ', and you left your job behind' : ''}.`)
      refreshOpenings(life)
      return null
    }
    case 'save':
      m.save[action.key] = clamp(action.value, 0, action.key === 'roth' ? 1 : 0.6)
      return null
    case 'mix':
      m.mix = action.value
      return null
    case 'studentPlan':
      m.studentPlan = action.value
      return null
    case 'insured':
      m.insured = action.value
      return null
    case 'prepay': {
      const loan = m.loans.find(l => l.id === action.loanId)
      if (!loan) return 'That loan is gone.'
      const pay = Math.min(action.amount, loan.balance, m.cash)
      if (pay <= 0) return 'You have no cash to put toward it.'
      m.cash -= pay
      loan.balance -= pay
      say(life, 'money', `You put an extra ${money(pay)} toward your ${loan.name.toLowerCase()}.`)
      if (loan.balance < 1) loanDone(life, loan)
      return null
    }
    case 'payCard': {
      const pay = Math.min(action.amount, m.card, m.cash)
      if (pay <= 0) return 'You have no cash to put toward it.'
      m.cash -= pay
      m.card -= pay
      say(life, 'money', `You paid ${money(pay)} on your credit card.`)
      return null
    }
    case 'refinance': {
      const loan = m.loans.find(l => l.id === action.loanId)
      if (!loan) return 'That loan is gone.'
      const rate = refinanceRate(life, loan.id)
      if (rate === null || rate >= loan.rate - 0.0025) return 'Nobody is offering a better rate right now.'
      const old = loan.rate
      loan.rate = rate
      loan.payment = monthlyPayment(loan.balance, rate, Math.max(12, loan.monthsLeft))
      if (isFederal(loan)) {
        loan.kind = 'private'
        loan.name = 'Refinanced student loans'
      }
      life.credit = clamp(life.credit - 5, 300, 850)
      say(life, 'money', `You refinanced ${money(loan.balance)} from ${(old * 100).toFixed(2)}% to ${(rate * 100).toFixed(2)}%.`)
      return null
    }
    case 'invest':
      if (action.amount > 0) {
        const n = Math.min(action.amount, m.cash)
        if (n <= 0) return 'You have no cash to invest.'
        m.cash -= n
        m.brokerage += n
        m.basis += n
      } else {
        const n = Math.min(-action.amount, m.brokerage)
        if (n <= 0) return 'There is nothing to sell.'
        const got = sellBrokerage(life, n, TAXES.capitalGains.rate)
        m.cash += got
        if (n - got > 50) say(life, 'money', `You sold ${money(n)} of investments and paid ${money(n - got)} in tax on the gains.`)
      }
      return null
    case 'withdraw401k': {
      const n = Math.min(action.amount, m.k401)
      if (n <= 0) return 'There is nothing in it.'
      const income = life.career.job?.pay ?? 0
      const state = stateOf(life.city)
      const tax = federalTax(income + n) - federalTax(income) + stateTax(income + n, state) - stateTax(income, state)
      const penalty = life.age < TAXES.retirement.penaltyFreeAge ? n * TAXES.retirement.earlyPenalty : 0
      m.k401 -= n
      m.cash += n - tax - penalty
      say(life, 'money', `You took ${money(n)} out of your 401(k). ${money(tax)} went to taxes${penalty ? ` and ${money(penalty)} to the early withdrawal penalty` : ''}.`)
      if (penalty) life.tally.regrets.push({ text: `Paid ${money(tax + penalty)} to raid the 401(k) early`, size: 25 })
      return null
    }
    case 'withdrawRoth': {
      const n = Math.min(action.amount, m.roth)
      if (n <= 0) return 'There is nothing in it.'
      const free = life.age >= TAXES.retirement.penaltyFreeAge ? n : Math.min(n, m.rothBasis)
      const penalty = (n - free) * (TAXES.retirement.earlyPenalty + 0.18)
      m.roth -= n
      m.rothBasis = Math.max(0, m.rothBasis - free)
      m.cash += n - penalty
      say(life, 'money', `You took ${money(n)} out of your Roth.${penalty > 1 ? ` ${money(penalty)} went to tax and penalties because you dipped into the gains.` : ' It was all your own contributions, so there was no tax.'}`)
      return null
    }
    case 'bankruptcy':
      if (m.bankruptAge !== null && life.age - m.bankruptAge < 8) return 'You can only file once every eight years.'
      if (m.card + m.loans.filter(l => l.kind === 'personal' || l.kind === 'medical').reduce((a, l) => a + l.balance, 0) < 5000) return 'You don\'t have the kind of debt bankruptcy clears.'
      bankruptcy(life)
      return null
    case 'addGoal':
      if (m.goals.filter(g => g.status === 'open').length >= 4) return 'Four goals at a time is plenty.'
      if (action.byAge <= life.age) return 'Pick an age that is still ahead of you.'
      if (m.goals.some(g => g.status === 'open' && g.kind === action.kind && g.target === action.target && g.carId === action.carId)) return 'You are already working on that one.'
      m.goals.push({ id: uid(life, 'g'), kind: action.kind, target: action.target, byAge: action.byAge, status: 'open', setAge: life.age, carId: action.carId, streak: 0 })
      return null
    case 'dropGoal':
      m.goals = m.goals.filter(g => g.id !== action.id)
      return null
    case 'buyCar':
      return buyCar(life, action.modelId, action.color, action.pay, action.down, action.months, action.tradeIn)
    case 'sellCar':
      return sellCar(life, action.carId)
    case 'carCare': {
      const car = life.garage.find(c => c.id === action.carId)
      if (car) car.care = action.value
      return null
    }
    case 'carCoverage': {
      const car = life.garage.find(c => c.id === action.carId)
      if (!car) return null
      if (action.value === 'liability' && car.loanId) return `The lender requires full coverage until the ${carModel(car.modelId).name} is paid off.`
      car.coverage = action.value
      return null
    }
  }
}

export function refinanceRate(life: Life, loanId: string): number | null {
  const loan = life.money.loans.find(l => l.id === loanId)
  if (!loan || loan.status !== 'repay' || !life.career.job) return null
  if (loan.kind === 'auto') return autoRate(life.credit, false)
  if (['federal', 'grad', 'private'].includes(loan.kind)) return privateStudentRate(life.credit) - (life.career.job.pay > 120000 ? 0.012 : 0)
  if (loan.kind === 'personal') return life.credit > 720 ? LOANS.personal.rate - 0.02 : null
  return null
}

function choose(life: Life, option: string): string | null {
  const card = life.pending[0]
  if (!card) return 'There is nothing to decide.'
  const found = card.options.find(o => o.id === option)
  if (!found) return 'That is not one of the options.'
  if (found.disabled) return found.disabled
  life.pending.shift()
  const data = (card.data ?? {}) as Record<string, never>
  switch (card.kind) {
    case 'event':
      resolveEvent(life, card.eventId!, option, card.ctx ?? {})
      break
    case 'offer':
      resolveOffer(life, option, data.opening as Opening)
      if (!life.career.job && life.setup.path === 'trade' && life.turn === 0 && option === 'no') graduationCard(life)
      break
    case 'school':
      if (option === 'yes') {
        const programId = data.programId as string
        if (life.career.job && programId !== 'community') endJob(life, 'Back to school')
        enroll(life, programId, data.major as string | null, data.schoolName as string)
        life.career.openings = []
      } else say(life, 'choice', `You turned down ${data.schoolName as string}.`)
      break
    case 'graduate':
      return graduateChoice(life, option, data.offers as unknown as Opening[])
    case 'rank':
      resolveRank(life, option)
      break
    case 'attending': {
      const offers = data.offers as unknown as Opening[]
      takeJob(life, offers[Number(option)])
      break
    }
    case 'partner':
      resolvePartner(life, option, data.cost as number)
      break
    case 'master':
      resolveMaster(life, option)
      break
  }
  clean(life)
  return null
}

function graduateChoice(life: Life, option: string, offers: Opening[]): string | null {
  if (option.startsWith('job')) {
    life.edu.accepted = null
    takeJob(life, offers[Number(option.slice(3))])
  } else if (option === 'accepted') {
    const seat = life.edu.accepted!
    enroll(life, seat.programId, null, seat.schoolName)
  } else if (option === 'med' || option === 'macc') {
    if (option === 'med' && life.money.cash < SCHOOLS.medSchool.applyCost) {
      life.money.card += SCHOOLS.medSchool.applyCost
      life.money.cash += SCHOOLS.medSchool.applyCost
    }
    if (!applySchool(life, option, null)) graduationCard(life)
    else if (life.pending.length && life.pending[0].kind === 'school') life.pending[0].options[1] = { id: 'no', label: 'Turn it down and look for work' }
  } else if (option === 'transfer') {
    const major = life.edu.degrees[0]?.major ?? 'economics'
    if (!applySchool(life, 'in_state', major)) applySchool(life, 'private', major)
  } else say(life, 'choice', 'You decided to keep looking.')
  return null
}
