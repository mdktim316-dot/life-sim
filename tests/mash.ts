import { mates } from '../src/engine/partners'
import { peopleAt } from '../src/engine/crew'
import { tracksFor } from '../src/engine/systems/tracks'
import { rentals } from '../src/engine/systems/rentals'
import { expect } from 'vitest'
import { BUSINESSES, ACTIVITIES, AGENTS, CAREERS, CROWDS, DEALERS, GRAD_PROGRAMS, HOMES, LOVE, MAJORS, PART_TIME, PROS, SPORTS, UPGRADES } from '../src/engine/data'
import { homeListings } from '../src/engine/systems/homes'
import { around } from '../src/engine/systems/love'
import { listings } from '../src/engine/systems/dealers'
import { newLife, perform, randomSetup, type Action, type Life } from '../src/engine'
import { colleges, gradSchools } from '../src/engine/systems/school'
import { allFirms } from '../src/engine/firms'
import { hash, Rng } from '../src/engine/rng'
import { aeroMoves } from '../src/engine/careers/aero'
import { canDraft } from '../src/engine/systems/pro'
import { offers } from '../src/engine/systems/sport'
import { check } from '../sim/bots'

/** Trying out, training, quitting and signing, whether or not it makes sense */
function ball(life: Life, rng: Rng): Action[] {
  // Nobody over 25 can do any of it, and the buttons would only crowd out houses and cars
  if (life.age > 25) return []
  const sport = rng.pick(['football', 'basketball'] as const)
  const calls = offers(life)
  return [
    { t: 'tryout', sport, pos: rng.pick(SPORTS.sports[sport].positions).id }, { t: 'drill', sport }, { t: 'teamWork', value: rng.pick(['coast', 'practice', 'hard']) }, { t: 'teamExtra', id: rng.pick(SPORTS.extras).id, on: rng.chance(0.7) },
    ...(calls.length ? [{ t: 'sign' as const, school: rng.pick(calls).school.name }] : []), { t: 'stayOn', value: rng.chance(0.5) }, ...(rng.chance(0.05) ? [{ t: 'quitTeam' as const }] : []),
  ]
}
/** One of everything an aerospace engineer can press, and a summer job in it for a student */
function flight(life: Life, rng: Rng): Action[] {
  const a = life.career.aero
  return [
    ...(life.career.job?.careerId === 'coaching' ? [{ t: 'coach' as const, what: rng.pick(['scheme', 'staff', 'roster', 'star', 'call'] as const), id: rng.pick(['fit', 'air', 'best', 'young', 'stars', 'grow', 'around']) }] : []),
    { t: 'internTarget', value: rng.pick(['field', 'aerospace', 'coop', 'banking', 'teaching']) },
    ...(a ? [{ t: 'aero' as const, id: rng.pick([...aeroMoves(life).map(m => m.id), 'bench', 'clear', ...a.stock.map(x => `sell:${x.employer}`)]) }] : []),
  ]
}
/** One of everything a pro can press */
function star(rng: Rng): Action[] {
  const v = rng.chance(0.5)
  return [
    { t: 'proFocus', id: rng.pick(PROS.focus.list).id, on: v }, { t: 'playHurt', value: v }, { t: 'winter', value: v }, { t: 'agent', id: rng.pick(['self', 'small', 'big']) },
    { t: 'adviser', id: rng.pick(['none', 'planner', 'seller', 'friend']) }, { t: 'teamWork', value: rng.pick(['coast', 'practice', 'hard']) }, rng.pick([{ t: 'askTrade' }, { t: 'cutBack' }, { t: 'stopKin' }, { t: 'enterDraft' }] as Action[]), ...(rng.chance(0.03) ? [{ t: 'hangUp' as const }] : []),
  ]
}
/** Every kind of thing a player can tap this year, sensible or not. The first list is most of it, the second is people, paths and errands. */
export function moves(life: Life, rng: Rng, all = true): Action[] {
  const o = life.career.openings
  const lot = listings(life, rng.pick(DEALERS).id)
  const street = homeListings(life, rng.pick(AGENTS).id)
  const wild: Action[] = [
    { t: 'effort', value: rng.pick(['low', 'mid', 'high']) }, { t: 'lifestyle', value: rng.pick(['frugal', 'normal', 'comfortable', 'lavish', 'star']) }, { t: 'housing', value: rng.pick(['parents', 'roommates', 'alone']) },
    { t: 'freeTime', value: rng.pick(['people', 'fitness', 'learning', 'rest']) }, { t: 'move', city: rng.pick(['denver', 'toledo', 'new_york']) }, { t: 'save', key: rng.pick(['k401', 'roth', 'brokerage']), value: rng.next() }, { t: 'mix', value: rng.pick(['growth', 'balanced', 'cautious']) },
    { t: 'invest', amount: rng.range(-50000, 50000) }, { t: 'withdraw401k', amount: rng.range(0, 30000) }, { t: 'withdrawRoth', amount: rng.range(0, 30000) }, { t: 'premed', value: true }, { t: 'studyMcat', value: true }, { t: 'cpaPlan', sections: ['FAR', 'REG', 'TCP'], study: rng.pick(['light', 'steady', 'all_in']) },
    { t: 'applyCollege', id: rng.pick([...colleges(life), ...gradSchools(life)]).id }, { t: 'enroll', id: rng.pick(colleges(life)).id }, { t: 'study', value: rng.pick(['hard', 'coast', 'slack']) }, { t: 'tutor', value: rng.chance(0.5) }, { t: 'club', value: rng.pick(['robotics', 'career', 'research', 'greek', 'council', null]) }, { t: 'crowd', value: rng.pick(CROWDS).id }, ...ball(life, rng), { t: 'hours', value: rng.pick(['none', 'few', 'lots']) }, { t: 'sat' }, { t: 'askRaise' }, { t: 'askPromotion' }, { t: 'track', id: rng.pick([...tracksFor(life).map(t => t.id), null]) }, { t: 'line', careerId: rng.pick(['public_tax', 'public_audit', 'public_advisory']) }, { t: 'moreClasses' }, { t: 'ged' }, { t: 'leaveSchool' }, { t: 'quitJob' }, { t: 'bankruptcy' }, { t: 'retire' }, { t: 'extraCover', value: rng.chance(0.5) }, { t: 'insured', value: rng.chance(0.5) },
    { t: 'buyCar', listing: rng.pick(lot).id, pay: rng.pick(['cash', 'loan']), down: rng.range(0, 20000), months: rng.pick([24, 48, 72, 84]), tradeIn: rng.pick([life.garage[0]?.id ?? null, null]) }, { t: 'inspect', listing: rng.pick(lot).id }, { t: 'haggle', listing: rng.pick(lot).id, ask: rng.pick(['polite', 'firm', 'low']) },
    { t: 'addGoal', kind: rng.pick(['networth', 'debtfree', 'maxroth', 'retire', 'cash', 'salary']), target: 100000, byAge: life.age + 8 }, { t: 'studentPlan', value: rng.pick(['auto', 'standard', 'income']) },
  ]
  if (street.length) wild.push({ t: 'buyHome', listing: rng.pick(street).id, pay: rng.pick(['cash', 'loan']), down: rng.range(0, 60000), years: rng.pick([15, 30]), use: rng.pick(['live', 'rent', 'empty']) }, { t: 'inspect', listing: rng.pick(street).id }, { t: 'haggle', listing: rng.pick(street).id, ask: rng.pick(['polite', 'firm', 'low']) })
  if (life.homes.length) {
    const homeId = rng.pick(life.homes).id
    wild.push({ t: 'homeUse', homeId, value: rng.pick(['live', 'rent', 'empty']) }, { t: 'homeCare', homeId, value: rng.pick(['full', 'basic', 'skip']) }, { t: 'renovate', homeId, work: rng.pick(HOMES.renovations).id }, { t: 'fixHome', homeId }, { t: 'refiHome', homeId, years: 30, cashOut: rng.range(0, 80000) }, { t: 'sellHome', homeId }, { t: 'giveHome', homeId, personId: rng.pick(life.people)?.id ?? 'x' })
  }
  if (life.age >= 18) {
    const flats = rentals(life)
    if (flats.length) wild.push({ t: 'rent', id: rng.pick(flats).id }, { t: 'sleep', at: rng.pick(['car', 'shelter']) }, { t: 'couch', who: rng.pick(life.people)?.id ?? 'x' })
  }
  if (o.length) wild.push({ t: 'applyJob', openingId: rng.pick(o).id }, { t: 'applyJob', openingId: rng.pick(o).id })
  if (life.garage.length) wild.push({ t: 'sellCar', carId: life.garage[0].id }, { t: 'carCare', carId: life.garage[0].id, value: 'skip' }, { t: 'carCoverage', carId: life.garage[0].id, value: 'liability' }, { t: 'upgradeCar', carId: life.garage[0].id, upgrade: rng.pick(UPGRADES).id }, { t: 'giveCar', carId: life.garage[0].id, personId: rng.pick(life.people)?.id ?? 'x' })
  if (life.money.loans.length) wild.push({ t: 'prepay', loanId: life.money.loans[0].id, amount: 5000 }, { t: 'refinance', loanId: life.money.loans[0].id })
  if (!all) return wild
  const who = rng.pick(life.people)
  const near = [life.people.find(p => p.role === 'partner' || p.role === 'fiance' || p.role === 'spouse'), life.people.find(p => p.role === 'child')].filter(p => !!p)
  wild.push(
    { t: 'do', id: rng.pick(ACTIVITIES.list).id }, { t: 'do', id: rng.pick(ACTIVITIES.list).id }, { t: 'with', id: rng.pick(ACTIVITIES.people).id, who: who?.id ?? 'x' }, { t: 'partJob', id: rng.pick([...PART_TIME.map(p => p.id), null]), hours: rng.pick(['few', 'lots']) },
    { t: 'startCareer', careerId: rng.pick(CAREERS).id }, { t: 'recruiter', want: rng.pick(['pay', 'step', 'hours', 'city']) }, { t: 'path', value: rng.pick([...GRAD_PROGRAMS.filter(p => p.goal).map(p => p.id), null]) }, { t: 'studyTest', value: rng.pick(['lsat', 'gmat', null]) }, { t: 'changeMajor', major: rng.pick(MAJORS).id }, { t: 'internTarget', value: 'field' },
    { t: 'matchmaker' }, ...around(life).map(p => ({ t: 'askOut' as const, who: p.id })), { t: 'hopes', value: rng.pick(['yes', 'open', 'no']) }, { t: 'payCard', amount: rng.range(100, 4000) }, { t: 'premed', value: false },
  )
  if (life.contacts.length) wild.push({ t: 'contact', act: rng.pick(['lunch', 'refer', 'leads']), who: rng.pick(life.contacts).id })
  if (life.age > 30) wild.push({ t: 'startFund' }, { t: 'raiseFund' })
  if (life.fund) wild.push(...(['study', 'buy', 'plan', 'lead', 'sell'] as const).map(act => ({ t: 'deal', act, id: rng.pick([...life.fund!.deals, ...(life.fund!.offers ?? [])].map(d => d.id).concat('x')), value: rng.pick(['cut', 'grow', life.contacts[0]?.id ?? '']) }) as Action))
  if (life.career.job?.firm) wild.push({ t: 'firmForm', form: rng.pick(['gp', 'lp', 'llc', 's', 'c']), partner: rng.pick(life.people)?.id, share: 0.6 }, { t: 'firmForm', form: 'llc', asS: true }, { t: 'putIn', how: rng.pick(['fix', 'name', 'loan', 'save']), amount: rng.pick([-5, 500, 40000, 1e9]) }, { t: 'partnerIn', who: rng.pick(mates(life, life.career.job.firm).map(m => m.id).concat('x')), share: rng.pick([0.1, 0.3, 2]), runs: rng.pick(['you', 'both']), out: rng.pick(['fair', 'slow', 'shake']) }, { t: 'partnerOut', who: rng.pick((life.career.job.firm.owners ?? []).map(o => o.id).concat('x')) }, { t: 'firmCover', value: rng.pick(['none', 'basic', 'full']) }, { t: 'hireCpa' }, { t: 'firmHands', on: rng.chance(0.5) }, ...(life.contacts.length ? [{ t: 'recruit' as const, who: rng.pick(life.contacts).id, as: rng.pick(['staff', 'partner'] as const) }] : []), { t: 'staffer', act: rng.pick(['raise', 'promote', 'move', 'talk', 'letgo']), who: (life.career.job.firm.crew?.length && rng.chance(0.6) ? rng.pick(life.career.job.firm.crew) : peopleAt(life, life.career.job.firm, 0)[0]).id }, { t: 'grow', n: rng.int(1, 3), pay: rng.pick(['cash', 'loan']) }, { t: 'grow', n: 1, pay: 'loan' }, { t: 'firmBoss', value: rng.pick(['you', 'manager', 'office']) }, { t: 'firmStaff', value: rng.pick(['lean', 'right', 'extra']) }, { t: 'firmKeep', value: rng.pick(['home', 'some', 'most']) }, { t: 'firmDraw', amount: rng.range(0, 90000) }, ...life.people.filter(p => p.role === 'child').flatMap(p => [{ t: 'bringIn' as const, who: p.id }, { t: 'handOver' as const, who: p.id }]))
  if (life.age >= 25) wild.push({ t: 'startCareer', careerId: rng.pick(BUSINESSES).id, keep: true, holding: 'Mash Holdings', form: rng.pick(['gp', 'lp', 'llc', 's', 'c']), partner: rng.pick(life.people)?.id, share: 0.5 })
  if (life.firms.length) {
    const firm = rng.pick(allFirms(life)).job.firm!.id
    const spots = ['me', 'holding', ...allFirms(life).map(o => o.job.firm!.id)]
    wild.push({ t: 'grow', n: 1, pay: 'loan', firm }, { t: 'firmBoss', value: rng.pick(['you', 'manager', 'office']), firm }, { t: 'firmKeep', value: rng.pick(['home', 'some', 'most']), firm }, { t: 'firmMain', firm }, { t: 'firmMove', from: rng.pick(spots), to: rng.pick(spots), amount: rng.range(1, 60000) }, { t: 'firmMove', from: rng.pick(spots), to: rng.pick(spots), amount: rng.range(1, 60000) }, { t: 'firmBids', firm }, { t: 'quitJob', firm })
  }
  if (near.length) wild.push({ t: 'moveIn' }, { t: 'moveIn' }, { t: 'propose', ring: 'none' }, { t: 'propose', ring: 'band' }, { t: 'prenup' }, { t: 'wed', wedding: rng.pick(LOVE.weddings).id }, { t: 'clinic', kind: rng.pick(['round', 'surrogate']) }, { t: 'adopt', kind: rng.pick(['foster', 'private']) }, { t: 'breakUp' }, { t: 'divorce', way: rng.pick(LOVE.divorce.ways).id, custody: 'half' }, ...near.map(p => ({ t: 'with' as const, id: 'time', who: p.id })))
  for (const p of life.people) if (p.role === 'child') wild.push({ t: 'raise', who: p.id, value: rng.pick(['easy', 'steady', 'push']) }, { t: 'fund', who: p.id, amount: rng.range(100, 3000) }, { t: 'fund', who: p.id, amount: rng.range(0, 9000), every: true })
  if (life.career.aero || life.edu.current) wild.push(...flight(life, rng))
  if (life.sport.pro) wild.push(...star(rng), ...star(rng), ...star(rng), ...star(rng))
  else if (canDraft(life)) wild.push({ t: 'enterDraft' }, { t: 'enterDraft' })
  if (life.money.goals.length) wild.push({ t: 'dropGoal', id: life.money.goals[0].id })
  return wild
}

/** Presses buttons at random, the way a bored person on a train would. */
export function mash(seed: number, windfall = 0): Life {
  const rng = new Rng(hash(`mash|${seed}`))
  let life = newLife(randomSetup(seed), seed)
  const act = (a: Action) => {
    if (!perform(life, a)) life.history.push(a)
  }
  while (!life.dead && life.age < 121) {
    if (windfall && life.age === 25) life.money.cash += windfall
    let guard = 0
    while (life.pending.length) {
      const open = life.pending[0].options.filter(o => !o.disabled)
      expect(open.length, life.pending[0].title).toBeGreaterThan(0)
      act({ t: 'choose', option: rng.pick(open).id })
      expect(guard++).toBeLessThan(40)
    }
    const wild = moves(life, rng, life.age % 5 === 0)
    for (let i = 0; i < 2; i++) {
      act(rng.pick(wild))
      // A pop-up can lead to a page while other questions wait, so things get done with some still open
      while (life.pending.length && rng.chance(0.75)) act({ t: 'choose', option: rng.pick(life.pending[0].options.filter(x => !x.disabled)).id })
    }
    act({ t: 'age' })
    check(life)
  }
  return life
}
