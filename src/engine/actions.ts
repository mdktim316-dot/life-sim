import { decideCare } from './systems/careTalk'
import { dealAct, raiseFund, resolveDeal, resolveExit, startFund } from './systems/equity'
import { partnerIn, partnerOut, putIn, resolveOwner } from './systems/partners'
import { decideRetire } from './systems/retireTalk'
import { HEIRS, LOANS, PART_TIME, SCHOOLS, SPORTS, TAXES, balance, carName, careerById, cityById, clubById, gradProgram, majorById } from './data'
import { withFirm } from './firms'
import { keepPasts } from './systems/past'
import type { Action, Life, Opening, Job } from './types'
import { advanceYear, clean, retire } from './advance'
import { bump, clamp, inline, invested, money, say, uid, tell } from './util'
import { stream } from './rng'
import { collegeDegree } from './cond'
import { missingLine } from './req'
import { applyTo, canChooseStudy, canStudyMcat, clubsOpen, findSchool, finishSchool, gedStanding, pickMajor, schoolStanding, startAt, takeSat, testAhead } from './systems/school'
import { leaveHighSchool, resolveFirstCar, startCareer } from './systems/child'
import { callRecruiter, partStanding, setPart, startNow } from './systems/hiring'
import { askPromotion, askRaise, companyCard, contractLeft, endJob, graduationCard, offerCard, openingStanding, refreshOpenings, answerLeap, resolveBossOffer, resolveInterview, resolveOffer, resolveStar, sitDown, takeJob } from './systems/career'
import { setIntern } from './systems/intern'
import { bigJob, type Sitting } from './systems/interview'
import { contactAct, meetCrew, recruit } from './systems/contacts'
import { resolveStaff, setHands, staffAct } from './systems/crew'
import { askBids, bringIn, drawOut, handOver, hireBoss, openPlaces, hireCpa, moveMoney, setCover, setForm, setKeep, setMain, setStaff, settleFirms, pushBid, resolveCall, setHabit, takeBid } from './systems/firm'
import { resolvePartner } from './careers/accounting'
import { resolveMaster } from './careers/trade'
import { pickTrack, switchLine } from './systems/tracks'
import { resolveRank } from './careers/medicine'
import { buyCar, giveCar, sellCar, upgradeCar } from './systems/cars'
import { haggle, inspect } from './systems/dealers'
import { buyHome, fixHome, giveHome, haggleHome, inspectHome, leaveTown, refiHome, renovate, sellHome, setUse } from './systems/homes'
import { resolveCoach, setCoach } from './careers/coach'
import { aeroChoose, aeroMove } from './careers/aero'
import { bankruptcy, loanDone } from './systems/money'
import { askCouch, goHome, resolveNest, sleep } from './systems/nest'
import { fixPlace, rent, rentAny } from './systems/rentals'
import { budget } from './systems/budget'
import { goalName } from './systems/goals'
import { federalTax, localTax } from './systems/taxes'
import { autoRate, isFederal, loanWord, monthlyPayment, privateStudentRate } from './systems/loans'
import { sellBrokerage } from './systems/wallet'
import { resolveEvent } from './systems/events'
import { doActivity, doWith } from './systems/activities'
import { clubStanding, setCrowd } from './systems/social'
import { drill, quitTeam, sign, tryOut, yearsOfBall } from './systems/sport'
import { active, askTrade, enterDraft, hangUp, playing, resolveAfter, resolveMarket, setAgent, setFocus, type DraftNight } from './systems/pro'
import { cutBack, setHelper, setLifestyle, stopKin } from './systems/purse'
import { askOut, askPrenup, breakUp, divorce, goOut, matchmaker, moveInWith, propose, resolveLove, setDating, setHopes, wed } from './systems/love'
import { resolveFirm, resolveKeepsake } from './heir'
import { adopt, clinic, fundKid, raiseKid, resolveBaby, resolveCollege } from './systems/kids'
import { firstName, mateOf, spouseOf, spousePay } from './systems/people'

const UNDER = 'You are under contract. Stop playing first.'
/** Applies one action to `life` in place. Returns a message when it can't be done. */
export function perform(life: Life, action: Action): string | null {
  if (life.dead) return 'This life is over.'
  const from = life.log.length
  const was = life.career.job && { ...life.career.job }
  const card = action.t === 'choose' ? life.pending[0] : undefined
  const picked = card && { age: life.age, title: card.title, choice: card.options.find(o => o.id === (action as { option: string }).option)?.label ?? (action as { option: string }).option }
  const waiting = life.pending.map(c => c.id)
  // A button on the page of one business only touches that one
  const at = 'firm' in action && action.t !== 'firmMain' ? action.firm : undefined
  const had = life.firms.length
  const error = at ? withFirm(life, at, () => run(life, action)) : run(life, action)
  // The board shows what fits your own job, not the business you just sold
  if (at && life.firms.length < had) {
    const { applied } = life.career
    refreshOpenings(life)
    life.career.applied = applied
  }
  if (error) return error
  // A question that comes from what you just did goes ahead of the ones that were already waiting
  if (waiting.length && action.t !== 'age') life.pending = [...life.pending.filter(c => !waiting.includes(c.id)), ...life.pending.filter(c => waiting.includes(c.id))]
  if (picked) life.picks = [...life.picks, picked].slice(-3)
  // Whatever just happened, where you live and the place you rent have to agree
  if (!life.dead) fixPlace(life)
  settleFirms(life)
  if (!life.dead) meetCrew(life)
  keepPasts(life)
  payLine(life, was)
  // Everything the year brings is sorted by how big it is. Anything you do or decide after that stays in the order you did it
  const yearly = action.t === 'age'
  for (const e of life.log.slice(from)) if (!yearly) delete e.rank; else e.rank ??= 5
  return null
}
/** Every raise and every cut gets its own line, whatever caused it. */
function payLine(life: Life, was: Job | null) {
  const job = life.career.job
  if (!job || !was || life.dead || job.own || careerById(job.careerId).anywhere || careerById(job.careerId).selfEmployed || careerById(was.careerId).selfEmployed) return
  const change = job.pay / was.pay - 1
  if (Math.round(job.pay) === Math.round(was.pay) || Math.abs(change) < 0.0005) return
  const size = Math.abs(change)
  const pct = size < 0.0095 ? `${(size * 100).toFixed(1)}%` : `${Math.round(size * 100)}%`
  const moved = job.employer !== was.employer || job.careerId !== was.careerId
  const line = moved ? (change > 1 ? `The new job pays ${(1 + change).toFixed(1)} times as much.` : `The new job pays ${pct} ${change > 0 ? 'more' : 'less'}.`) : change > 0 ? `You got ${/^(8|11|18)/.test(pct) ? 'an' : 'a'} ${pct} raise.` : `Your pay was cut ${pct}.`
  tell(life, 3, change > 0 ? 'good' : 'bad', `${line} Your salary went from ${money(was.pay)} to ${money(job.pay)}.`)
}
function run(life: Life, action: Action): string | null {
  const m = life.money
  if (life.pending.length && action.t === 'age') return 'Make the decision in front of you first.'
  switch (action.t) {
    case 'age':
      advanceYear(life)
      return null
    case 'choose':
      return choose(life, action.option)
    case 'effort':
      life.career.effort = action.value
      return null
    case 'study':
      if (!canChooseStudy(life)) return 'That choice starts in middle school.'
      life.edu.study = action.value
      return null
    case 'tutor':
      if (action.value && !canChooseStudy(life)) return 'That choice starts in middle school.'
      life.edu.tutor = action.value
      return null
    case 'club':
      if (action.value && !clubsOpen(life).some(c => c.id === action.value)) return 'That is not offered at your school.'
      if (action.value && action.value !== life.edu.club) {
        const s = clubStanding(life, clubById(action.value))
        if (s.status !== 'ready') return `${clubById(action.value).name} said not yet. ${missingLine(s)}.`
      }
      life.edu.club = action.value
      if (action.value) say(life, 'choice', `You joined: ${clubById(action.value).name.toLowerCase()}.`)
      return null
    case 'crowd':
      return setCrowd(life, action.value)
    case 'tryout':
      return tryOut(life, action.sport, action.pos)
    case 'drill':
      return drill(life, action.sport)
    case 'teamWork':
      if (active(life)) life.career.effort = action.value === 'hard' ? 'high' : action.value === 'coast' ? 'low' : 'mid'
      else if (!life.sport.team) return 'You are not on a team.'
      life.sport.work = action.value
      return null
    case 'teamExtra': {
      if (!life.sport.team) return 'You are not on a team.'
      const rest = life.sport.extras.filter(x => x !== action.id)
      life.sport.extras = action.on && SPORTS.extras.some(e => e.id === action.id) ? [...rest, action.id] : rest
      return null
    }
    case 'quitTeam':
      return quitTeam(life)
    case 'sign':
      return sign(life, action.school)
    case 'stayOn':
      if (life.sport.team?.at !== 'college') return 'That is for college players.'
      if (action.value && yearsOfBall(life) < 2) return 'This is the last season the rules give you.'
      life.sport.stay = action.value
      return null
    case 'enterDraft': return enterDraft(life)
    case 'proFocus': return setFocus(life, action.id, action.on)
    case 'playHurt':
      if (!active(life)) return 'That is for pro athletes.'
      life.sport.pro!.tough = action.value
      return null
    case 'winter':
      if (!active(life) || life.sport.pro!.league !== 'wnba') return 'That is for WNBA players.'
      life.sport.pro!.winter = action.value
      return null
    case 'agent': return setAgent(life, action.id)
    case 'adviser': return setHelper(life, action.id)
    case 'cutBack': return cutBack(life)
    case 'stopKin': return stopKin(life)
    case 'askTrade': return askTrade(life)
    case 'hangUp':
      if (!active(life)) return 'You are not playing.'
      hangUp(life)
      return null
    case 'hours':
      if (playing(life) && action.value !== 'none') return UNDER
      if (action.value !== 'none' && life.age < 14) return 'You can work part time from 14.'
      // Older saves and quick picks don't name a job, so take the best paid one you can get
      return setPart(life, life.career.part ?? [...PART_TIME].sort((a, b) => b.rate - a.rate).find(p => partStanding(life, p).status === 'ready')?.id ?? null, action.value)
    case 'partJob':
      if (playing(life) && action.hours !== 'none') return UNDER
      return setPart(life, action.id, action.hours)
    case 'startCareer':
      if (playing(life)) return UNDER
      return startNow(life, action.careerId, action.keep, action.holding, action)
    case 'recruiter':
      if (playing(life)) return UNDER
      return callRecruiter(life, action.want)
    case 'do':
      return doActivity(life, action.id)
    case 'with':
      return doWith(life, action.id, action.who)
    case 'askOut': return askOut(life, action.who)
    case 'matchmaker': return matchmaker(life)
    case 'goOut': return goOut(life, action.place)
    case 'dating': return setDating(life, action.on)
    case 'moveIn': return moveInWith(life)
    case 'propose': return propose(life, action.ring)
    case 'prenup': return askPrenup(life)
    case 'wed': return wed(life, action.wedding)
    case 'breakUp': return breakUp(life)
    case 'divorce': return divorce(life, action.way, action.custody)
    case 'hopes': return setHopes(life, action.value)
    case 'clinic': return clinic(life, action.kind)
    case 'adopt': return adopt(life, action.kind)
    case 'raise': return raiseKid(life, action.who, action.value)
    case 'fund': return fundKid(life, action.who, action.amount, action.every)
    case 'sat':
      return takeSat(life)
    case 'internTarget':
      return setIntern(life, action.value)
    case 'premed':
      if (action.value && life.age < 14) return 'You can choose this from 14.'
      if (action.value && !life.edu.current && collegeDegree(life) && !life.edu.premed) {
        if (m.cash < 6000) return 'Science classes after graduation cost about $6,000. You need it in cash.'
        m.cash -= 6000
        say(life, 'school', 'You signed up for the science classes medical schools require. They cost $6,000.')
      }
      if (action.value && !life.edu.premed) say(life, 'choice', life.edu.k12 ? 'You told your parents you want to be a doctor, and you meant it.' : 'You decided to become a doctor.')
      if (!action.value && life.edu.premed) say(life, 'choice', 'You decided medicine was not for you.')
      life.edu.premed = action.value
      if (!action.value) life.edu.studyMcat = false
      return null
    case 'path': {
      const p = action.value ? gradProgram(action.value) : undefined
      if (action.value && !p?.goal) return 'That is not a path you can choose here.'
      if (p && life.age < 14) return 'You can choose this from 14.'
      if (p && life.edu.degrees.some(d => d.schoolType === p.id)) return 'You already have this degree.'
      if (p && life.edu.path !== p.id) say(life, 'choice', `You decided to become ${p.goal}.`)
      if (!p && life.edu.path) say(life, 'choice', `You gave up on becoming ${gradProgram(life.edu.path)?.goal ?? 'that'}.`)
      life.edu.path = p ? p.id : null
      life.edu.studyTest = null
      return null
    }
    case 'studyTest':
      if (action.value && testAhead(life)?.test !== action.value) return 'You can study for it from your junior year on.'
      life.edu.studyTest = action.value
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
    case 'applyCollege':
      return applyTo(life, action.id)
    case 'enroll':
      if (playing(life)) return UNDER
      return beginSchool(life, action.id)
    case 'moreClasses': {
      const degree = collegeDegree(life)
      if (!degree || life.edu.current) return 'This is for after your degree.'
      if (life.memory.flags.more_classes === life.turn) return 'One round of classes a year.'
      if (degree.gpa >= 3.95) return 'Your GPA has nowhere left to go.'
      if (m.cash < 6000) return `A year of night classes costs about $6,000. You have ${money(m.cash)}.`
      m.cash -= 6000
      life.memory.flags.more_classes = life.turn
      degree.gpa = Math.round((degree.gpa + (3.95 - degree.gpa) * 0.4) * 100) / 100
      bump(life, 'stress', 5)
      say(life, 'school', `You took a year of night classes and earned A's. Schools now count your GPA as ${degree.gpa.toFixed(2)}.`)
      return null
    }
    case 'ged': {
      if (life.edu.level !== 'none' || life.edu.k12) return life.edu.k12 ? 'You are still in high school.' : 'You already have a diploma.'
      const standing = gedStanding(life)
      if (standing.status === 'no') return missingLine(standing)
      if (m.cash < SCHOOLS.ged.cost) return `The tests cost ${money(SCHOOLS.ged.cost)}.`
      m.cash -= SCHOOLS.ged.cost
      if (stream(life, 'ged', life.count++).chance(standing.odds)) {
        life.edu.level = 'ged'
        say(life, 'good', 'You passed all four GED tests. It took you some nights at the library, and nobody can take it back.')
        bump(life, 'happiness', 5)
        bump(life, 'discipline', 2)
        refreshOpenings(life)
      } else {
        life.memory.flags.ged_tries = (life.memory.flags.ged_tries ?? 0) + 1
        say(life, 'bad', 'You missed the passing score on the math section by a little. You can sit for it again.')
      }
      return null
    }
    case 'changeMajor': {
      const now = life.edu.current
      if (!now || gradProgram(now.programId)) return 'You are not in an undergraduate program.'
      if (now.major === action.major) return null
      const lost = now.credits >= 60 ? 30 : now.credits >= 30 ? 10 : 0
      now.credits -= lost
      now.major = action.major
      say(life, 'school', `You changed your major to ${majorById(action.major).name.toLowerCase()}.${lost ? ` ${lost} credits no longer count, so graduation moves back.` : ''}`)
      return null
    }
    case 'leaveSchool':
      if (life.edu.k12) {
        if (life.age < 16) return 'You have to stay in school until you are 16.'
        leaveHighSchool(life)
        return null
      }
      if (!life.edu.current) return 'You are not in school.'
      say(life, 'choice', `You left ${life.edu.current.schoolName} without finishing.`)
      life.tally.regrets.push({ text: `Left ${life.edu.current.schoolName} without a degree`, size: 22 })
      life.edu.offers = []
      finishSchool(life)
      refreshOpenings(life)
      return null
    case 'applyJob': {
      const o = life.career.openings.find(x => x.id === action.openingId)
      if (!o || o.status === 'rejected') return 'That opening is closed.'
      if (!o.via && life.career.applied >= balance(life).work.maxApplications) return 'You have sent out all the applications you have time for this year.'
      if (contractLeft(life)) return contractLine(life)
      if (playing(life)) return UNDER
      const standing = openingStanding(life, o)
      if (standing.status === 'no') return `${missingLine(standing)}.`
      if (!o.via) life.career.applied++
      if (careerById(o.careerId).selfEmployed) {
        takeJob(life, o)
        return null
      }
      if (bigJob(life, o)) {
        sitDown(life, { for: 'job', careerId: o.careerId, title: inline(o.title), who: o.employer, opening: { ...o } })
        return null
      }
      if (standing.status === 'ready' || stream(life, 'apply', life.count++).chance(standing.odds)) offerCard(life, o)
      else {
        o.status = 'rejected'
        say(life, 'info', `${o.employer} went with someone else for ${inline(o.title)}. You were just short: ${missingLine(standing)}.`)
      }
      return null
    }
    case 'askRaise':
      if (playing(life)) return 'Your contract says what you make.'
      return askRaise(life)
    case 'track':
      if (playing(life)) return UNDER
      return pickTrack(life, action.id)
    case 'coach':
      return setCoach(life, action.what, action.id)
    case 'aero':
      return aeroMove(life, action.id)
    case 'line':
      if (playing(life)) return UNDER
      return switchLine(life, action.careerId)
    case 'askPromotion':
      if (playing(life)) return 'Your skill decides your role. Nobody can hand it to you.'
      return askPromotion(life)
    case 'grow': return openPlaces(life, action.n, action.pay)
    case 'firmBoss': return hireBoss(life, action.value)
    case 'firmStaff': return setStaff(life, action.value)
    case 'firmKeep': return setKeep(life, action.value)
    case 'firmDraw': return drawOut(life, action.amount)
    case 'firmHabit': return setHabit(life, action.id, action.on)
    case 'firmBids': return askBids(life)
    case 'firmPush': return pushBid(life, action.id)
    case 'firmSell': return takeBid(life, action.id)
    case 'bringIn': return bringIn(life, action.who)
    case 'handOver': return handOver(life, action.who)
    case 'firmForm': return setForm(life, { form: action.form, ...(action.asS ? { asS: true as const } : {}) }, action.partner, action.share)
    case 'firmCover': return setCover(life, action.value)
    case 'hireCpa': return hireCpa(life, action.careerId)
    case 'contact': return contactAct(life, action.act, action.who)
    case 'deal': return dealAct(life, action.act, action.id, action.value)
    case 'startFund': return playing(life) ? UNDER : startFund(life, action.name)
    case 'raiseFund': return raiseFund(life)
    case 'partnerIn': return partnerIn(life, action.who, action.share, action.runs, action.out)
    case 'partnerOut': return partnerOut(life, action.who)
    case 'putIn': return putIn(life, action.how, action.amount)
    case 'recruit': return recruit(life, action.who, action.as)
    case 'staffer': return staffAct(life, action.act, action.who)
    case 'firmHands': return setHands(life, action.on)
    case 'firmMain': return setMain(life, action.firm)
    case 'firmMove': return moveMoney(life, action.from, action.to, action.amount)
    case 'quitJob':
      if (!life.career.job) return 'You are not working.'
      if (contractLeft(life)) return contractLine(life)
      if (playing(life)) {
        hangUp(life)
        return null
      }
      // Closing your own firm writes its own line
      if (!life.career.job.own) tell(life, 2, 'choice', life.career.job.firm ? `You put ${life.career.job.employer} up for sale.` : `You quit your job at ${life.career.job.employer}.`)
      endJob(life, life.career.job.firm ? 'Sold it' : life.career.job.own ? 'Closed' : 'Quit')
      refreshOpenings(life)
      return null
    case 'retire': {
      if (life.career.retired) return 'You are already retired.'
      if (life.age < 50 && invested(life) + m.cash < 750000) return 'You can retire once you are 50, or once you have at least $750,000 put away.'
      if (active(life)) hangUp(life, 'Retired', false, false)
      retire(life)
      tell(life, 1, 'good', `You retired at ${life.age} with ${money(invested(life) + m.cash)} saved.${life.career.job ? life.career.job.firm ? life.career.job.firm.boss === 'you' ? ' You turned the lights off yourself, and sold it.' : '' : ' They gave you a card everybody had signed.' : ''}`)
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
      return setLifestyle(life, action.value)
    case 'housing':
      if (life.age < 18) return 'You live with your family until you are 18.'
      if (life.housing === 'barracks') return 'Your housing comes with the uniform.'
      if (!['parents', 'roommates', 'alone'].includes(action.value)) return 'That is not something you can pick here.'
      if (action.value === life.housing) return null
      if (action.value === 'parents') return goHome(life)
      // No place in mind, so the best one of that kind you can get
      return rentAny(life, action.value as 'alone')
    case 'rent': return rent(life, action.id)
    case 'couch': return askCouch(life, action.who)
    case 'sleep': return sleep(life, action.at)
    case 'freeTime':
      life.freeTime = action.value
      return null
    case 'move': {
      if (action.city === life.city) return null
      if (life.age < 18) return 'You can move out of town once you are 18.'
      if (life.edu.current) return 'Finish or leave school before you move.'
      if (life.career.job && careerById(life.career.job.careerId).contract) return 'The military decides where you live while you serve.'
      const cost = balance(life).housing.moveCost
      if (m.cash < cost) return `Moving costs about ${money(cost)}. You have ${money(m.cash)}.`
      const job = life.career.job
      if (job && !careerById(job.careerId).selfEmployed && !careerById(job.careerId).anywhere) endJob(life, 'Moved away')
      m.cash -= cost
      life.city = action.city
      leaveTown(life)
      for (const p of life.people) if (p.alive && p.role !== 'child') p.rel = clamp(p.rel - 7, 0, 100)
      const mate = mateOf(life)
      if (mate && !life.love.together) mate.rel = clamp(mate.rel - 16, 0, 100)
      tell(life, 2, 'choice', `You packed up and moved to ${cityById(action.city).name}${mate ? life.love.together ? `, and ${firstName(mate)} came with you` : `. ${firstName(mate)} stayed, and you call every night` : ''}. It cost ${money(cost)}${job ? ', and you left your job behind' : ''}.`)
      refreshOpenings(life)
      return null
    }
    case 'save': {
      const was = m.save[action.key]
      const now = clamp(action.value, 0, action.key === 'roth' ? 1 : 0.6)
      m.save[action.key] = now
      if (action.key === 'brokerage' && Math.abs(now - was) > 0.0005) say(life, 'money', now > 0 ? `You set up ${money(budget(life).base * now)} a year to go straight into investments.` : 'You stopped investing every year.')
      return null
    }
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
      say(life, 'money', `You put an extra ${money(pay)} toward your ${loanWord(loan)}.`)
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
    case 'will':
      if (!HEIRS.will.includes(action.percent)) return 'Pick a share from the list.'
      life.spousePercent = action.percent
      say(life, 'money', HEIRS.changed.replace('{percent}', String(action.percent)))
      return null
    case 'invest':
      if (action.amount > 0) {
        const n = Math.min(action.amount, m.cash)
        if (n <= 0) return 'You have no cash to invest.'
        m.cash -= n
        m.brokerage += n
        m.basis += n
        say(life, 'money', `You invested ${money(n)}.`)
      } else {
        const n = Math.min(-action.amount, m.brokerage)
        if (n <= 0) return 'There is nothing to sell.'
        const got = sellBrokerage(life, n, TAXES.capitalGains.rate)
        m.cash += got
        say(life, 'money', `You sold ${money(n)} of investments${n - got > 50 ? ` and paid ${money(n - got)} in tax on the gains` : ''}.`)
      }
      return null
    case 'withdraw401k': {
      const n = Math.min(action.amount, m.k401)
      if (n <= 0) return 'There is nothing in it.'
      const income = (life.career.job?.pay ?? 0) + spousePay(life)
      const filing = spouseOf(life) ? 'married' : 'single'
      const tax = federalTax(income + n, filing) - federalTax(income, filing) + localTax(income + n, life.city) - localTax(income, life.city)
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
      m.goals.push({ id: uid(life, 'g'), kind: action.kind, target: action.target, byAge: action.byAge, status: 'open', setAge: life.age, ...(action.carId ? { carId: action.carId } : {}), streak: 0 })
      say(life, 'choice', `You set a goal: ${goalName(m.goals.at(-1)!)}.`)
      return null
    case 'dropGoal':
      m.goals = m.goals.filter(g => g.id !== action.id)
      return null
    case 'buyCar':
      return buyCar(life, action.listing, action.pay, action.down, action.months, action.tradeIn)
    case 'inspect':
      return action.listing.startsWith('h:') ? inspectHome(life, action.listing) : inspect(life, action.listing)
    case 'haggle':
      return action.listing.startsWith('h:') ? haggleHome(life, action.listing, action.ask) : haggle(life, action.listing, action.ask)
    case 'buyHome':
      return buyHome(life, action.listing, action.pay, action.down, action.years, action.use)
    case 'homeUse':
      return setUse(life, action.homeId, action.value)
    case 'homeCare': {
      const home = life.homes.find(h => h.id === action.homeId)
      if (home) home.care = action.value
      return null
    }
    case 'renovate':
      return renovate(life, action.homeId, action.work)
    case 'fixHome':
      return fixHome(life, action.homeId)
    case 'refiHome':
      return refiHome(life, action.homeId, action.years, action.cashOut)
    case 'sellHome':
      return sellHome(life, action.homeId)
    case 'giveHome':
      return giveHome(life, action.homeId, action.personId)
    case 'upgradeCar':
      return upgradeCar(life, action.carId, action.upgrade)
    case 'giveCar':
      return giveCar(life, action.carId, action.personId)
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
      if (action.value === 'liability' && car.loanId) return `The lender requires full coverage until the ${carName(car.modelId)} is paid off.`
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
  // A baby can have any name you type
  if (card.kind === 'baby' && !card.options.some(o => o.id === option)) {
    const name = option.replace(/[^\p{L}' -]/gu, '').trim().slice(0, 18)
    if (!name) return 'Type a name first.'
    life.pending.shift()
    resolveBaby(life, name[0].toUpperCase() + name.slice(1), card.data ?? {})
    return null
  }
  const found = card.options.find(o => o.id === option)
  if (!found) return 'That is not one of the options.'
  if (found.disabled) return found.disabled
  life.pending.shift()
  const data = (card.data ?? {}) as Record<string, never>
  switch (card.kind) {
    case 'strain':
      if (option === 'ease') life.career.effort = 'mid'
      if (option !== 'keep') life.freeTime = option === 'fitness' ? 'fitness' : 'rest'
      say(life, 'choice', option === 'ease' ? 'I cut back at work and set aside time to rest.' : option === 'rest' ? 'I started using my free time to rest.' : option === 'fitness' ? 'I made time for exercise.' : 'I knew the risk and kept my routine.')
      break
    case 'careTalk':
      decideCare(life, option, data)
      break
    case 'interview':
      resolveInterview(life, option, card.data as unknown as Sitting)
      break
    case 'bossOffer':
      resolveBossOffer(life, option)
      break
    case 'leap':
      answerLeap(life, option, String((card.data as { who?: string })?.who))
      break
    case 'star':
      resolveStar(life, option)
      break
    case 'retireTalk':
      decideRetire(life, option, data)
      break
    case 'event':
      resolveEvent(life, card.eventId!, option, card.ctx ?? {})
      break
    case 'offer':
      resolveOffer(life, option, data.opening as Opening)
      break
    case 'school': // only in saves from before version 2
      say(life, 'choice', 'You set the letter aside. Schools are listed under Career now.')
      break
    case 'path':
      return choosePath(life, option)
    case 'major':
      pickMajor(life, option)
      break
    case 'firstcar':
      resolveFirstCar(life, option, (data.gifts ?? {}) as Record<string, { modelId: string; cash: number }>)
      break
    case 'keepsake':
      resolveKeepsake(life, option, data)
      break
    case 'firm':
      resolveFirm(life, option)
      break
    case 'staff':
      resolveStaff(life, option, data)
      break
    case 'deal':
      resolveDeal(life, option)
      break
    case 'peExit':
      resolveExit(life, option, data)
      break
    case 'owner':
      resolveOwner(life, option, data)
      break
    case 'firmCall':
      resolveCall(life, option, data)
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
    case 'nest':
      resolveNest(life, option, data)
      break
    case 'draft':
      resolveMarket(life, option, data.night as unknown as DraftNight)
      break
    case 'market':
      resolveMarket(life, option)
      break
    case 'afterball':
      resolveAfter(life, option)
      break
    case 'coach':
      resolveCoach(life, option, data.offers as unknown as Opening[])
      break
    case 'aero':
      return aeroChoose(life, data.what as string, option)
    case 'track': {
      if (option === 'none') {
        say(life, 'choice', 'You stayed general for now.')
        break
      }
      const error = pickTrack(life, option)
      if (error) say(life, 'info', error)
      break
    }
    case 'meet':
    case 'commit':
    case 'warn':
    case 'kids':
    case 'split':
      resolveLove(life, card.kind, option, data)
      break
    case 'baby':
      resolveBaby(life, option, data)
      break
    case 'college':
      resolveCollege(life, option, data)
      break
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

const contractLine = (life: Life) => {
  const left = contractLeft(life)
  return `You signed a four-year contract. ${left} year${left === 1 ? '' : 's'} to go.`
}
/** Start at a school, stepping out of a full-time job if it can't run alongside. */
function beginSchool(life: Life, id: string): string | null {
  const before = life.career.job
  const error = startAt(life, id)
  if (error) return error
  if (before && life.edu.current?.level !== 'associate') endJob(life, 'Back to school')
  if (life.edu.current?.level !== 'associate') life.career.openings = []
  return null
}
/** Meeting a school's bar on the day you have to choose is as good as having applied. */
function takeSeat(life: Life, id: string): string | null {
  const school = findSchool(life, id)
  if (school && school.programId !== 'community' && !life.edu.offers.some(o => o.id === id) && schoolStanding(life, school).status === 'ready') life.edu.offers.push({ id, programId: school.programId, schoolName: school.name, turn: life.turn })
  return beginSchool(life, id)
}
function choosePath(life: Life, option: string): string | null {
  if (option.startsWith('sign:')) return sign(life, option.slice(5))
  if (option.startsWith('enroll:')) return takeSeat(life, option.slice(7))
  if (option === 'trade' || option === 'military') takeJob(life, startCareer(life, option === 'trade' ? 'electrician' : 'military'))
  else if (option === 'work') graduationCard(life)
  else say(life, 'choice', 'You took a year. Your parents gave you chores and a deadline.')
  return null
}
function graduateChoice(life: Life, option: string, offers: Opening[]): string | null {
  if (option.startsWith('job')) takeJob(life, offers[Number(option.slice(3))])
  else if (option.startsWith('type:')) companyCard(life, option.slice(5), offers)
  else if (option === 'back') graduationCard(life)
  else if (option.startsWith('seat:')) return beginSchool(life, option.slice(5))
  else if (option.startsWith('apply:')) {
    const error = applyTo(life, option.slice(6))
    if (error) say(life, 'info', error)
    return error ? null : beginSchool(life, option.slice(6))
  } else say(life, 'choice', 'You decided to look around first.')
  return null
}
