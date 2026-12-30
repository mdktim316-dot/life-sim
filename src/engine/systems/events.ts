import { starOf } from './crew'
import { teamOf } from '../crew'
import { AERO, COACHING, EVENTS, NAMES, PEOPLE, PHRASES, PROS, SOCIAL, SPORTS, sportPos, balance, careerById, carModel, carName, cityById, eventById, findEvent } from '../data'
import { homeValue, liveHome, theHome } from './homes'
import type { Amount, EventChoice, Fx, GameEvent, Life, LogKind, Outcome } from '../types'
import { big, bump, clamp, fresh, inline, isMinor, lerp, money, regret, round, say, tell, uid, win, news } from '../util'
import { hash, Rng, stream } from '../rng'
import { campusYear, hasHealthCover, isAero, isResident, meets } from '../cond'
import { addLoan } from './loans'
import { charge } from './wallet'
import { LEAGUE } from './sport'
import { playing, proFx } from './pro'
import { firstName, kidsOf, mateOf, meetPerson, nextRung } from './people'
import { endJob, makeOpening, offerCard, openingStanding, promote } from './career'
import { pickTrack } from './tracks'
import { coachFx, coachWords } from '../careers/coach'
import { aeroFx, aeroKind, aeroWords } from '../careers/aero'
import { firmFx, repay } from './firm'
import { firmOf, kinIn, kindOf, placesWord } from '../firms'
import { promotionStanding } from '../standing'
import { accident, carWorth, newCar } from './cars'
import { factoryColors } from './dealers'
import { fits as couldBe, happen } from './happen'
import { schoolFor } from './child'
import { bankruptcy } from './money'
import { monthlyRent, short } from './rentals'
import { outCard } from './nest'
import { hasScene, newScene } from './social'

type Ctx = Record<string, string>

function amountOf(life: Life, a: Amount, rng: Rng, ctx: Ctx): number {
  if (typeof a === 'number') return a
  if (typeof a === 'string') {
    const m = /^(-?)(\w+)(?:\*([\d.]+))?$/.exec(a)
    if (!m || !(m[2] in ctx)) return 0
    return (m[1] ? -1 : 1) * Number(ctx[m[2]]) * (m[3] ? Number(m[3]) : 1)
  }
  if (Array.isArray(a)) return round(rng.range(a[0], a[1] ?? a[0]), Math.abs(a[0]) >= 2000 ? 100 : 10)
  const sheet = life.money.sheet
  const income = Math.max(life.career.job?.pay ?? 0, sheet ? sheet.salary + sheet.bonus + sheet.other : 0)
  const raw = (a.income ?? 0) * income + (a.cash ?? 0) * Math.max(0, life.money.cash) + (a.brokerage ?? 0) * life.money.brokerage
  return round(clamp(raw, a.min ?? 0, a.max ?? 1e9), 50)
}

/** Names and numbers that stay the same for the life of a story. */
function makeCtx(life: Life, event: GameEvent, rng: Rng, carried: Ctx = {}): Ctx {
  // Only somebody it could really happen to. A parent with no job can't lose one
  const want = event.when.person ?? {}
  const alive = (roles: string[]) => {
    const list = life.people.filter(p => p.alive && roles.includes(p.role))
    const spot = roles.includes('mother') ? want.parent : roles.includes('friend') ? want.friend : roles.includes('sibling') ? want.sibling : undefined
    const fit = spot ? list.filter(p => couldBe(p, spot)) : list
    return fit.length ? fit : list
  }
  const friends = alive(['friend']).sort((a, b) => b.rel - a.rel)
  // A story about getting old is about the older one. Anything else goes to whoever you are closest to
  const parents = alive(['mother', 'father']).sort((a, b) => (event.when.parentAge ? b.age - a.age : b.rel - a.rel))
  const siblings = alive(['sibling'])
  const car = life.garage[0]
  const house = (event.when.landlord ? life.homes.find(h => h.use === 'rent') : liveHome(life)) ?? life.homes[0]
  const fictional = rng.pick(NAMES.fictional)
  const mate = mateOf(life)
  const range = event.when.kidAge
  const kids = (event.when.kin ? kinIn(life) : kidsOf(life)).filter(p => !range || (p.age >= range[0] && (range[1] === null || p.age <= range[1]))).filter(p => !event.when.grandkids || (p.little?.length ?? 0) > 0)
  const kid = kids.length ? rng.pick(kids) : undefined
  // Somebody you have not met yet, and a car nobody has moved in years. Both stay the same for the whole life
  const set = new Rng(hash(`${life.seed}|stranger`))
  const taken = new Set(life.people.map(p => firstName(p)).concat(life.first))
  const foundPronoun = set.pick(['she', 'he'] as const)
  const foundFirst = set.pick(PEOPLE.first[foundPronoun].filter(n => !taken.has(n)))
  const outsider = rng.pick([...PEOPLE.first.she, ...PEOPLE.first.he].filter(n => !taken.has(n) && n !== foundFirst))
  const man = rng.pick(PEOPLE.parents.he.filter(n => !taken.has(n)))
  const oldCar = event.cars ? set.pick(event.cars) : ''
  const firm = firmOf(life)
  const mates = firm ? [] : life.contacts.filter(c => c.now && c.how !== 'boss' && c.how !== 'above').sort((a, b) => b.rel - a.rel)
  const star = firm ? starOf(life, firm) : undefined
  const ctx: Ctx = {
    ...(firm ? { firm: firm.name, place: kindOf(firm.careerId).place, places: placesWord(firm), staff: `${teamOf(firm)} people` } : {}),
    ...(life.sport.team ? { coach: `Coach ${life.sport.team.coach.split(' ').at(-1)}`, team: life.sport.team.name, sport: SPORTS.sports[life.sport.team.sport].word, position: sportPos(life.sport.team.sport, life.sport.team.pos).name.toLowerCase(), teammate: set.pick(PEOPLE.first[life.pronoun === 'she' ? 'she' : 'he'].filter(n => !taken.has(n) && n !== foundFirst)) } : {}),
    ...proCtx(life, set, taken),
    ...(event.topic === 'coach' ? coachWords(life, taken) : {}),
    ...(isAeroEvent(event) ? aeroWords(life, rng) : {}),
    partner: mate ? firstName(mate) : 'your ex', kid: kid ? firstName(kid) : 'your kid', kidId: kid?.id ?? '', kidPay: String(kid?.work?.pay ?? 0), partnerPay: String(mate?.work?.pay ?? 0),
    partnerId: mate?.id ?? '', friendId: friends[0]?.id ?? '', parentId: parents[0]?.id ?? '', siblingId: siblings[0]?.id ?? '', foundId: '', parentNext: parents[0] && nextRung(parents[0]) !== null ? inline(careerById(parents[0].work!.careerId).levels[nextRung(parents[0])!].title) : 'head of the group',
    friend: friends[0]?.name.split(' ')[0] ?? 'an old friend', parent: parents[0] ? `your ${parents[0].role}` : 'your aunt', parentRole: parents[0]?.role ?? 'aunt', parentName: parents[0]?.name.split(' ')[0] ?? '',
    boss: life.career.job?.boss ?? 'your manager', bossFirst: life.career.job?.boss.split(' ')[0] ?? 'your manager', employer: life.career.job?.employer ?? 'work', city: cityById(life.city).name,
    school: life.edu.current?.schoolName ?? life.edu.k12?.name ?? 'school', sibling: siblings[0]?.name.split(' ')[0] ?? 'your cousin', roomie: life.people.find(p => p.alive && p.id === life.edu.mate)?.name.split(' ')[0] ?? 'your roommate', car: car ? carName(car.modelId) : 'car', home: house ? theHome(house.name).slice(4) : 'house', homeId: house?.id ?? '', fictional, client: rng.pick(NAMES.fictional.filter(n => n !== fictional)), fictionalHospital: rng.pick(NAMES.fictionalHospitals),
    coworker: rng.pick([...PEOPLE.first.she, ...PEOPLE.first.he].filter(n => !taken.has(n) && n !== outsider)), ...(star ? { coworker: firstName(star), staffId: star.id } : mates.length ? { coworker: firstName(mates[life.turn % mates.length]), coworkerId: mates[life.turn % mates.length].id } : {}), title: life.career.job ? inline(life.career.job.title) : '', hood: life.place?.hood || 'the neighborhood', rent: String(Math.round(monthlyRent(life))), who: outsider, man, neighbor: neighborOf(life, 'next').name, upstairs: neighborOf(life, 'upstairs').name,
    found: foundFirst, foundName: `${foundFirst} ${set.pick(PEOPLE.last)}`, foundPronoun, ...(oldCar ? { oldCarId: oldCar, oldCar: carName(oldCar), oldCarValue: String(Math.round(carModel(oldCar).price)) } : {}), ...carried,
  }
  for (const [key, amount] of Object.entries(event.amounts ?? {})) if (!(key in carried)) ctx[key] = String(amountOf(life, amount, rng, ctx))
  return ctx
}
const isAeroEvent = (e: GameEvent) => e.topic === 'aero' || !!e.when.aero || e.id.startsWith('aero_') || !!e.when.track?.some(t => t.startsWith('aero_'))
/** Words for pro events: the team, the league, your spot, the coach and the teammate you know best. */
function proCtx(life: Life, set: Rng, taken: Set<string>): Ctx {
  const pro = life.sport.pro
  if (!pro) return {}
  const team = pro.team || [...life.sport.seasons].reverse().find(s => s.at === 'pro')?.team || LEAGUE[pro.league]
  const known = life.contacts.find(c => c.now && c.seat === 'Head coach')
  const coach = new Rng(hash(`procoach|${life.seed}|${team}`))
  const mates = PEOPLE.first[pro.league === 'wnba' ? 'she' : 'he'].filter(n => !taken.has(n))
  return { team, league: LEAGUE[pro.league], sport: SPORTS.sports[pro.sport].word, position: sportPos(pro.sport, pro.pos).name.toLowerCase(), coach: `Coach ${known?.name.split(' ').at(-1) ?? coach.pick(PEOPLE.last)}`, teammate: new Rng(hash(`mate|${life.seed}|${team}`)).pick(mates), rookie: set.pick(mates), kinPay: String(Math.round(life.money.kin)), habitCost: String(Math.round(life.money.habit)) }
}
/** The same person lives next door for as long as you live there. */
function neighborOf(life: Life, who: 'next' | 'upstairs') {
  const rng = new Rng(hash(`${life.seed}|${who}|${life.place?.id ?? liveHome(life)?.id ?? life.city}`))
  const taken = new Set(life.people.map(p => firstName(p)).concat(life.first))
  const pronoun = who === 'upstairs' ? 'she' : rng.pick(['she', 'he'] as const)
  // The one upstairs is old enough to have a name from another time
  const names = who === 'upstairs' ? PEOPLE.parents.she : PEOPLE.first[pronoun]
  return { name: rng.pick(names.filter(n => !taken.has(n))), pronoun, last: rng.pick(PEOPLE.last), age: who === 'upstairs' ? rng.int(66, 80) : rng.int(24, 58) }
}
export const fill = (text: string, ctx: Ctx) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => (key in ctx ? (/^-?\d+(\.\d+)?$/.test(ctx[key]) ? money(Number(ctx[key])) : ctx[key]) : key)).replace(/s's\b/g, 's\'').replace(/(^|[.!?]\s+|\."\s+)(your|an) /g, (_, a: string, b: string) => `${a}${b[0].toUpperCase()}${b.slice(1)} `)

/** Money out of your pocket, and where it came from if that was not the bank */
function hand(life: Life, n: number) {
  const how = charge(life, n)
  if (how === 'card') say(life, 'money', `You did not have ${money(n)} in the bank, so part of it went on the card.`)
  if (how === 'investments') say(life, 'money', 'You sold investments to cover a bill.')
  if (how === 'retirement') say(life, 'money', 'You took money out of your retirement savings to cover a bill.')
}

export function applyFx(life: Life, fx: Fx, rng: Rng, ctx: Ctx) {
  for (const [key, by] of Object.entries(fx.stats ?? {})) bump(life, key as keyof Life['stats'], by as number)
  if (fx.cash !== undefined) {
    const n = amountOf(life, fx.cash, rng, ctx)
    if (n >= 0) life.money.cash += n
    else hand(life, -n)
  }
  if (fx.medical !== undefined) {
    const bill = Math.abs(amountOf(life, fx.medical, rng, ctx))
    const cap = balance(life).healthInsurance.outOfPocketMax
    const covered = hasHealthCover(life)
    const pay = covered ? Math.min(cap, 400 + bill * 0.2) : bill
    say(life, 'money', covered ? `The bill was ${money(bill)}, and insurance left you with ${money(pay)} of it.` : `You had no insurance, so all ${money(bill)} was yours to pay.`)
    if (!covered && bill > 8000) regret(life, 'Went without health insurance the year you needed it', 35)
    charge(life, pay, 'Medical debt')
  }
  if (fx.loan !== undefined) {
    const n = amountOf(life, fx.loan, rng, ctx)
    life.money.cash += n
    addLoan(life, 'personal', 'Personal loan', n, 0.119, 60)
  }
  if (fx.toBrokerage !== undefined) {
    const n = amountOf(life, fx.toBrokerage, rng, ctx)
    life.money.brokerage += n
    life.money.basis += n
  }
  for (const [who, by] of Object.entries(fx.rel ?? {})) {
    const list = life.people.filter(p => p.alive && (who === 'all' || (who === 'friend' ? p.role === 'friend' : who === 'sibling' ? p.role === 'sibling' : who === 'partner' ? ['partner', 'fiance', 'spouse'].includes(p.role) : who === 'kid' ? p.id === ctx.kidId : who === 'found' ? p.name === ctx.foundName : who === 'kids' ? p.role === 'child' : who === 'ex' ? p.role === 'ex' : who === 'inlaws' ? p.role === 'inlaw' : p.role === 'mother' || p.role === 'father')))
    const targets = who === 'roomie' ? life.people.filter(p => p.alive && firstName(p) === ctx.roomie) : who === 'friend' ? list.filter(p => firstName(p) === ctx.friend).slice(0, 1) : list
    for (const p of targets) p.rel = clamp(p.rel + (by as number), 0, 100)
  }
  if (fx.kid) {
    const kid = life.people.find(p => p.id === ctx.kidId)?.kid
    if (kid) for (const [k, by] of Object.entries(fx.kid)) kid.stats[k as keyof typeof kid.stats] = clamp(kid.stats[k as keyof typeof kid.stats] + (by as number), 0, 100)
  }
  for (const f of fx.flag ?? []) life.memory.flags[f] = life.turn
  for (const f of fx.unflag ?? []) delete life.memory.flags[f]
  life.tally.impact += fx.impact ?? 0
  life.career.perf = clamp(life.career.perf + (fx.perf ?? 0), 0, 100)
  life.edu.network = clamp(life.edu.network + (fx.network ?? 0), 0, 100)
  life.credit = clamp(life.credit + (fx.credit ?? 0), 300, 850)
  if (fx.pop && life.edu.pop > 0) life.edu.pop = clamp(life.edu.pop + fx.pop, 1, 100)
  if (fx.club && hasScene(life)) life.edu.club = fx.club
  if (fx.prof && campusYear(life)) life.edu.prof = clamp(life.edu.prof + fx.prof, 0, 100)
  const pro = life.sport.pro
  const sport = life.sport.team?.sport ?? (pro && pro.at !== 'done' ? pro.sport : undefined)
  if (fx.pro && pro) proFx(life, fx.pro)
  if (fx.skill && sport) life.sport.skill[sport] = clamp((life.sport.skill[sport] ?? 0) + fx.skill, 0, 99)
  if (fx.fit) life.sport.fit = clamp(life.sport.fit + fx.fit, 0, 100)
  if (fx.scout && life.sport.rating > 0) life.sport.rating = clamp(life.sport.rating + fx.scout, 0, 100)
  if (fx.payPct && life.career.job) {
    repay(life, life.career.job.pay * (1 + fx.payPct))
    life.career.peakPay = Math.max(life.career.peakPay, life.career.job.pay)
  }
  if (fx.brokeragePct && life.money.brokerage > 0) life.money.brokerage = Math.max(0, life.money.brokerage * (1 + fx.brokeragePct))
  if (fx.endFriend) life.people = life.people.filter(p => !(p.role === 'friend' && p.name.startsWith(ctx.friend)))
  const car = life.garage[0]
  if (car) {
    if (fx.carCondition) car.condition = clamp(car.condition + fx.carCondition, 5, 100)
    if (fx.carNote) car.history.push({ age: life.age, text: fill(fx.carNote, ctx) })
    if (fx.accident) accident(life, car, true, rng.range(0.2, 0.95), '')
  }
  const home = life.homes.find(h => h.id === ctx.homeId) ?? liveHome(life) ?? life.homes[0]
  if (home && (fx.homeCondition || fx.homeValuePct)) {
    home.condition = clamp(home.condition + (fx.homeCondition ?? 0), 3, 100)
    home.core *= 1 + (fx.homeValuePct ?? 0)
    if (home.market) home.market *= 1 + (fx.homeValuePct ?? 0)
    home.value = homeValue(home)
  }
  if (fx.promote && life.career.job && !careerById(life.career.job.careerId).selfEmployed && !promotionStanding(life)?.seat) promote(life)
  if (fx.firm && life.career.job?.firm) firmFx(life, fx.firm, fx.firm.fund === undefined ? 0 : amountOf(life, fx.firm.fund, rng, ctx))
  if (fx.losejob) endJob(life, fx.losejob)
  if (fx.mix) life.money.mix = fx.mix
  if (fx.newSchool && life.edu.k12) {
    const name = schoolFor(life, life.edu.k12.stage, life.edu.k12.name)
    life.edu.k12.name = name
    say(life, 'school', `Your new school is ${name}.`)
    if (life.edu.k12.stage !== 'elementary') newScene(life)
  }
  if (fx.newFriend) meetSomeone(life, rng)
  if (fx.found) meetPerson(life, 'sibling', ctx.foundPronoun as 'she' | 'he', ctx.foundName, life.age + 4, 58)
  if (fx.car && ctx.oldCarId) {
    const c = newCar(life, ctx.oldCarId, { color: stream(life, 'giftcolor').pick(factoryColors(ctx.oldCarId, false)), paid: 0, condition: fx.car.condition, care: 'full', history: [{ age: life.age, text: fill(fx.car.note, ctx) }] })
    c.value = carWorth(c)
    life.garage.push(c)
    big(life, { kind: 'car', head: ctx.oldCar, sub: 'Running again', art: c.modelId, color: c.color })
  }
  if (life.place) {
    const p = life.place
    if (fx.rentPct) p.rent = Math.round((p.rent * (1 + fx.rentPct)) / 5) * 5
    if (fx.placeCondition) p.condition = clamp(p.condition + fx.placeCondition, 5, 98)
    if (fx.placeSafety) p.safety = clamp(p.safety + fx.placeSafety, 5, 98)
    if (fx.out) outCard(life, 'Somewhere else by the first', `You have to be out of the ${short(p)} in ${p.hood} by the first of the month. The boxes are free behind the grocery store.`)
  }
  if (fx.neighbor) {
    const n = neighborOf(life, fx.neighbor)
    const first = fx.neighbor === 'next' ? ctx.neighbor : ctx.upstairs
    if (!life.people.some(p => firstName(p) === first)) meetPerson(life, 'friend', n.pronoun, `${first} ${n.last}`, n.age, 56)
  }
  if (fx.baby) babyAtHome(life, rng)
  if (fx.who) happen(life, fx.who, ctx, rng, a => amountOf(life, a, rng, ctx))
  if (fx.offer) someoneKnewSomeone(life)
  if (fx.track) pickTrack(life, fx.track, true)
  if (fx.aero) aeroFx(life, fx.aero, rng)
  if (fx.coach) coachFx(life, fx.coach)
  if (fx.poach) poached(life, fx.poach, rng)
  if (fx.bankruptcy) bankruptcy(life)
  const books = life.edu.current ?? life.edu.k12
  if (fx.gpa && books) books.gpaSum = clamp(books.gpaSum + fx.gpa * Math.max(1, books.gpaYears), 0, 4 * Math.max(1, books.gpaYears))
  if (fx.trouble) life.tally.trouble = Math.max(0, life.tally.trouble + fx.trouble)
  if (fx.win) win(life, fill(fx.win, ctx), 40)
  if (fx.regret) regret(life, fill(fx.regret, ctx), 40)
}

function babyAtHome(life: Life, rng: Rng) {
  const pronoun = rng.pick(['she', 'he'] as const)
  const used = new Set(life.people.map(p => p.name.split(' ')[0]).concat(life.first))
  const first = rng.pick(PEOPLE.first[pronoun].filter(n => !used.has(n)))
  meetPerson(life, 'sibling', pronoun, `${first} ${life.last}`, 0, 55)
  say(life, 'people', `You have a little ${pronoun === 'she' ? 'sister' : 'brother'}, ${first}.`)
}

/** What an event did to you, in a few short words, worked out from before and after. */
function measure(life: Life) {
  const books = life.edu.current ?? life.edu.k12
  const rel = (roles: string[]) => { const l = life.people.filter(p => p.alive && roles.includes(p.role)); return l.length ? l.reduce((a, p) => a + p.rel, 0) / l.length : 0 }
  const s = life.stats
  return {
    money: life.money.cash + life.money.brokerage + life.money.k401 + life.money.roth - life.money.card - life.money.loans.reduce((a, l) => a + l.balance, 0),
    pay: life.career.job?.pay ?? 0, perf: life.career.job ? life.career.perf : 0, gpa: books && (life.edu.current || life.edu.k12?.stage !== 'elementary') && books.gpaYears ? books.gpaSum / books.gpaYears : 0,
    partner: rel(['partner', 'fiance', 'spouse']), kids: rel(['child']), parents: rel(['mother', 'father']), sibling: rel(['sibling']), friends: rel(['friend']), health: s.health, smarts: s.smarts, looks: s.looks, happiness: s.happiness, stress: s.stress, discipline: s.discipline, reputation: s.reputation, credit: life.credit, network: life.edu.network, people: life.people.length,
    pop: life.edu.pop, prof: life.edu.prof, skill: life.sport.team ? (life.sport.skill[life.sport.team.sport] ?? 0) : life.sport.pro && life.sport.pro.at !== 'done' ? (life.sport.skill[life.sport.pro.sport] ?? 0) : 0, judge: life.career.aero?.judge ?? 0, program: life.career.aero?.program?.health ?? 0, fans: life.sport.pro?.fans ?? 0, chem: life.sport.pro?.at === 'team' ? life.sport.pro.chem : 0, wear: life.sport.pro?.wear ?? 0, family: life.money.kin, habit: life.money.habit, scouts: life.edu.k12 ? life.sport.rating : 0, home: life.homes[0]?.condition ?? 0, car: life.garage[0]?.condition ?? 0, rent: life.place?.rent ?? 0,
  }
}
const SHOW: [keyof ReturnType<typeof measure>, string, number][] = [['pay', 'Pay', 100], ['rent', 'Rent', 5], ['perf', 'Performance', 1], ['gpa', 'GPA', 0.02], ['health', 'Health', 1], ['pop', 'Popularity', 1], ['prof', 'Professors', 1], ['judge', 'Judgment', 1], ['program', 'The program', 1], ['skill', 'Skill', 0.5], ['fans', 'Fans', 1], ['chem', 'Chemistry', 1], ['wear', 'Wear', 1], ['family', 'Family help', 500], ['habit', 'Good life', 500], ['scouts', 'Scouts', 1], ['smarts', 'Smarts', 1], ['looks', 'Looks', 1], ['partner', 'Your relationship', 1], ['kids', 'Kids', 1], ['parents', 'Parents', 1], ['sibling', 'Sibling', 1], ['friends', 'Friends', 1], ['happiness', 'Happiness', 1], ['stress', 'Stress', 1], ['reputation', 'Reputation', 1], ['network', 'Network', 1], ['discipline', 'Discipline', 1], ['credit', 'Credit', 1], ['car', 'Car', 1], ['home', 'Home', 1]]
function changes(a: ReturnType<typeof measure>, b: ReturnType<typeof measure>): string[] {
  const out: string[] = []
  const cash = Math.round(b.money - a.money)
  if (Math.abs(cash) >= 5) out.push(`${cash < 0 ? '-' : '+'}${money(Math.abs(cash))}`)
  for (const [key, label, min] of SHOW) {
    const by = b[key] - a[key]
    // Averages jump when somebody joins or leaves the group. That is not the same as getting closer
    if (['friends', 'sibling', 'partner', 'kids'].includes(key) && a.people !== b.people) continue
    if (Math.abs(by) < min - 1e-9 || (['pay', 'perf', 'rent', 'judge', 'program'].includes(key) && (!a[key] || !b[key]))) continue
    out.push(`${label} ${by < 0 ? '-' : '+'}${key === 'pay' || key === 'rent' ? money(Math.abs(by)) : key === 'gpa' ? Math.abs(by).toFixed(2) : Math.round(Math.abs(by))}`)
  }
  return out.slice(0, 5)
}

/** Friends come and go. This is how new ones arrive. */
export function meetSomeone(life: Life, rng: Rng) {
  if (life.people.filter(p => p.role === 'friend' && p.alive).length >= 5) return
  const used = new Set(life.people.map(p => p.name.split(' ')[0]).concat(life.first))
  const pronoun = rng.pick(['she', 'he'] as const)
  const first = rng.pick(PEOPLE.first[pronoun].filter(n => !used.has(n)))
  meetPerson(life, 'friend', pronoun, `${first} ${rng.pick(PEOPLE.last)}`, life.age < 23 ? Math.max(0, life.age + rng.int(-1, 1)) : Math.max(18, life.age + rng.int(-5, 6)), rng.int(46, 60))
  say(life, 'people', `You have a new friend, ${first}.`)
}

/** Networking works: the best opening you could plausibly get turns into an offer. */
function someoneKnewSomeone(life: Life) {
  const pay = life.career.job?.pay ?? 0
  const best = life.career.openings.filter(o => o.status === 'open' && openingStanding(life, o).status !== 'no').sort((a, b) => b.pay - a.pay)[0]
  if (best && best.pay > pay) offerCard(life, best)
}

/** Another employer wants you for the same work, for more. */
function poached(life: Life, more: number, rng: Rng) {
  const job = life.career.job
  if (!job || life.pending.some(p => p.kind === 'offer')) return
  const def = careerById(job.careerId)
  // At an aerospace company the new title, the new city and the new pay table all come with it
  if (isAero(job.careerId)) {
    const o = makeOpening(life, def, job.level, rng, null, rng.chance(0.6) ? aeroKind(life)! : undefined)
    return offerCard(life, { ...o, pay: round(Math.max(o.pay, job.pay * (1 + more)), 250) })
  }
  const o = makeOpening(life, def, job.level, rng, job.specialty ?? null)
  for (let i = 0; i < 6 && o.employer === job.employer; i++) o.employer = makeOpening(life, def, job.level, rng, job.specialty ?? null).employer
  if (o.employer === job.employer) return
  offerCard(life, { ...o, title: job.title, city: life.city, pay: round(job.pay * (1 + more), 250) })
}

function pickOutcome(life: Life, outcomes: Outcome[], boost: EventChoice['boost'], rng: Rng): Outcome {
  if (outcomes.length === 1) return outcomes[0]
  let shift = 0
  for (const [key, per] of Object.entries(boost ?? {})) shift += (life.stats[key as keyof Life['stats']] - 50) * (per as number)
  const first = clamp((outcomes[0].p ?? 1 / outcomes.length) + shift, 0.03, 0.97)
  if (rng.chance(first)) return outcomes[0]
  return rng.weighted(outcomes.slice(1), o => o.p ?? 1)
}

const toneKind: Record<string, LogKind> = { good: 'good', bad: 'bad', mixed: 'info' }
function runOutcome(life: Life, event: GameEvent, o: Outcome, ctx: Ctx, rng: Rng, pick = '', price = 0) {
  say(life, o.kind ?? (pick ? 'choice' : toneKind[event.tone]), fill(o.text, ctx), fill(event.title, ctx), pick)
  const entry = life.log[life.log.length - 1]
  const why = causeOf(life, event, ctx)
  if (why) entry.why = why
  if (event.news) entry.rank = event.news
  const before = measure(life)
  const cash = life.money.cash
  // The price on the button is what you pay. An outcome with its own cash says the whole amount itself, and 0 means it never left your hands
  if (price && o.fx?.cash === undefined) hand(life, price)
  if (o.fx) applyFx(life, o.fx, rng, ctx)
  // Going through something together changes how somebody at work sees you
  const mate = ctx.coworkerId ? life.contacts.find(c => c.id === ctx.coworkerId) : undefined
  if (mate && JSON.stringify(event).includes('{coworker}')) mate.rel = clamp(mate.rel + ((o.fx?.stats?.happiness ?? 0) + (o.fx?.stats?.reputation ?? 0) + (o.fx?.impact ?? 0) < 0 ? -4 : 5), 0, 100)
  if (o.proceeds && life.money.cash > cash) {
    const total = Math.round(life.money.cash - cash)
    let left = total
    const parts = Object.entries(o.proceeds)
    entry.proceeds = parts.map(([label, share], i) => {
      const amount = i === parts.length - 1 ? left : Math.round(total * share)
      left -= amount
      return { label, amount }
    })
  }
  const fx = changes(before, measure(life))
  if (fx.length) entry.fx = fx
  // Green when everything about it went your way, red when nothing did
  if (pick && fx.length && !o.kind) {
    const good = fx.filter(f => (/^(Stress|Rent|-)/.test(f) ? / -\d/.test(f) : /\+/.test(f))).length
    if (good === fx.length) entry.kind = 'good'
    if (good === 0) entry.kind = 'bad'
  }
  if (o.follow) life.memory.scheduled.push({ event: o.follow.event, turn: life.turn + rng.int(o.follow.in[0], o.follow.in[1]), ctx: { ...ctx, then: String(life.age) } })
}
/** "you stopped servicing the car at 31". Nothing to say when the choice was never made. */
function causeOf(life: Life, event: GameEvent, ctx: Ctx): string | undefined {
  if (!event.cause) return
  const at = event.cause.flag ? life.memory.flags[event.cause.flag] : undefined
  const then = at !== undefined ? String(life.age - (life.turn - at)) : ctx.then
  if (then === undefined && event.cause.text.includes('{then}')) return
  return fill(event.cause.text.replaceAll('{then}', then ?? ''), ctx)
}

export function fire(life: Life, event: GameEvent, carried: Ctx = {}) {
  const rng = new Rng(hash(`${life.seed}|${life.turn}|event|${event.id}`))
  const ctx = makeCtx(life, event, rng, carried)
  life.memory.seen[event.id] = life.turn
  if (event.start) happen(life, event.start, ctx, rng, a => amountOf(life, a, rng, ctx))
  if (!event.choices) return runOutcome(life, event, pickOutcome(life, event.outcomes ?? [], undefined, rng), ctx, rng)
  const options = event.choices.map((c, i) => {
    const cost = c.cost !== undefined ? Math.abs(amountOf(life, c.cost, rng, ctx)) : 0
    const broke = cost > 0 && cost > life.money.cash + Math.max(0, life.money.brokerage * 0.85)
    const blocked = c.when && !meets(life, c.when)
    if (cost) ctx[`cost${i}`] = String(cost)
    return { id: String(i), label: fill(c.label, ctx), detail: c.detail ? fill(c.detail, ctx) : cost ? money(cost) : undefined, ...(broke ? { disabled: `You need ${money(cost)}` } : blocked ? { disabled: 'Not open to you' } : {}) }
  })
  const why = causeOf(life, event, ctx)
  life.pending.push({ id: uid(life, 'p'), kind: 'event', eventId: event.id, title: fill(event.title, ctx), text: fill(event.text, ctx), options, ctx, ...(why ? { why } : {}) })
}

export function resolveEvent(life: Life, eventId: string, option: string, ctx: Ctx) {
  const event = findEvent(eventId)
  const choice = event?.choices?.[Number(option)]
  // An old save can hold a card that has been cut or turned into a log line since
  if (!event || !choice) return
  const rng = new Rng(hash(`${life.seed}|${life.turn}|resolve|${event.id}|${option}`))
  const outcome = pickOutcome(life, choice.outcomes, choice.boost, rng)
  const price = choice.cost === undefined ? 0 : Number(ctx[`cost${option}`] ?? Math.abs(amountOf(life, choice.cost, rng, ctx)))
  runOutcome(life, event, outcome, ctx, rng, fill(choice.label, ctx), price)
}

/** A story about someone stops when they are gone, or when you are not together anymore. */
function stillAround(life: Life, event: GameEvent, ctx: Ctx): boolean {
  const text = JSON.stringify(event)
  const about = (word: string) => text.includes(`{${word}}`)
  if (about('parent') && ctx.parentRole && life.people.some(p => p.role === ctx.parentRole && !p.alive)) return false
  if (about('partner') && ctx.partner && (mateOf(life) ? firstName(mateOf(life)!) : 'your ex') !== ctx.partner) return false
  if (about('kid') && ctx.kidId && !life.people.some(p => p.id === ctx.kidId && p.alive)) return false
  for (const word of ['friend', 'sibling', 'found']) if (about(word) && ctx[word] && life.people.some(p => p.role === (word === 'found' ? 'sibling' : word) && !p.alive && firstName(p) === ctx[word])) return false
  return true
}

/** Two of the long stories belong to each life, ones the last life did not have if possible. */
function storiesFor(life: Life): string[] {
  const seen = life.setup.eventsSeen ?? []
  const starts = EVENTS.filter(e => e.story?.part === 1 && !e.topic)
  return starts.map(e => ({ id: e.id, at: (seen.includes(e.id) ? 1 : 0) + (hash(`${life.seed}|${e.id}`) % 1000) / 1000 })).sort((a, b) => a.at - b.at).slice(0, balance(life).events.stories).map(x => x.id)
}

/** Events with a boss in them make no sense to somebody who works for themselves. */
const BOSSY = new Set(EVENTS.filter(e => /\{boss(First)?\}|your boss\b/.test(JSON.stringify(e))).map(e => e.id))
const ownBoss = (life: Life) => !!life.career.job && (!!life.career.job.own || !!careerById(life.career.job.careerId).selfEmployed)
/** A resident is never talked out of the training by a card. Anything that could cost the job waits until it is done. */
const COSTS_JOB = new Set(EVENTS.filter(e => /"losejob"/.test(JSON.stringify(e))).map(e => e.id))
/** Office life means nothing to somebody who plays for a living: reviews, coworkers, raises and offers. */
const OFFICE = new Set(EVENTS.filter(e => !e.when.play && !e.when.team && (/\{(boss|bossFirst|coworker|employer|title)\}|"(payPct|perf|promote|poach|offer|losejob|track)"/.test(JSON.stringify(e)) || e.when.employed || e.when.effort || e.when.group || e.when.career)).map(e => e.id))
const fits = (life: Life, e: GameEvent) => !(OFFICE.has(e.id) && playing(life)) && !(BOSSY.has(e.id) && ownBoss(life)) && !(COSTS_JOB.has(e.id) && (isResident(life) || life.career.job?.own))
/** Something you read in an earlier life steps back: a lot if it was the last one, less if it was long ago. */
const unread = (before: Map<string, number>, id: string) => { const at = before.get(id); return at === undefined ? 1 : lerp(0.4, 0.03, at) }
/** Three years of running hot always end in a decision, and never the same one twice. */
function burnedOut(life: Life, before: Map<string, number>, rng: Rng) {
  const open = EVENTS.filter(e => e.topic === 'stress' && !e.scheduled && fits(life, e) && life.memory.seen[e.id] === undefined && meets(life, { ...e.when, stats: undefined, habit: undefined }))
  if (!open.length) {
    tell(life, 1, 'bad', fresh(life, rng, PHRASES.burnedOut))
    return news(life, 'burnedOut')
  }
  fire(life, rng.weighted(open, e => e.weight * unread(before, e.id)))
  const card = life.pending[life.pending.length - 1]
  if (card && !card.why) card.why = 'you ran hot for three years, and your health and your work both slipped'
}

/** Some things only ever happen in a share of lives, and which ones is settled at birth. */
const inThisLife = (life: Life, e: GameEvent) => e.lives === undefined || (hash(`${life.seed}|lives|${e.id}`) % 1000) / 1000 < e.lives
/** One more thing that only happens at school. Kept apart, so homecoming never crowds out the rest of growing up. */
const MOMENT = 'school'
function schoolMoment(life: Life, before: Map<string, number>): boolean {
  if (!hasScene(life)) return false
  const rng = stream(life, 'moment')
  if (!rng.chance(life.edu.k12 ? SOCIAL.moments.k12 : SOCIAL.moments.college)) return false
  const open = EVENTS.filter(e => e.topic === MOMENT && !e.scheduled && inThisLife(life, e) && life.memory.seen[e.id] === undefined && meets(life, e.when))
  if (!open.length) return false
  fire(life, rng.weighted(open, e => e.weight * unread(before, e.id)))
  return true
}

/** Being on a team brings its own: bus rides, visits, coaches. When one comes, school waits its turn. */
const TEAM = 'team'
function teamMoment(life: Life, before: Map<string, number>): boolean {
  if (!life.sport.team) return false
  const rng = stream(life, 'teammoment')
  if (!rng.chance(SPORTS.moments.odds)) return false
  const open = EVENTS.filter(e => e.topic === TEAM && !e.scheduled && inThisLife(life, e) && life.memory.seen[e.id] === undefined && meets(life, e.when))
  if (!open.length) return false
  fire(life, rng.weighted(open, e => e.weight * unread(before, e.id)))
  return true
}
/** What goes with playing for a living, and what is left when it stops. Drawn on its own, like school. */
const PRO = 'pro'
function proMoment(life: Life, before: Map<string, number>): boolean {
  const pro = life.sport.pro
  if (!pro || life.pending.some(p => p.kind === 'market' || p.kind === 'afterball' || p.kind === 'draft')) return false
  const rng = stream(life, 'promoment')
  if (!rng.chance(pro.at === 'done' ? PROS.moments.after : PROS.moments.play)) return false
  const open = EVENTS.filter(e => e.topic === PRO && !e.scheduled && inThisLife(life, e) && life.memory.seen[e.id] === undefined && meets(life, e.when))
  if (!open.length) return false
  fire(life, rng.weighted(open, e => e.weight * unread(before, e.id)))
  return true
}

/** A coach has a room full of people who want something. */
function coachMoment(life: Life, before: Map<string, number>): boolean {
  if (life.career.job?.careerId !== 'coaching' || life.pending.some(p => p.kind === 'coach')) return false
  const rng = stream(life, 'coachmoment')
  if (!rng.chance(COACHING.moments)) return false
  const open = EVENTS.filter(e => e.topic === 'coach' && !e.scheduled && inThisLife(life, e) && life.memory.seen[e.id] === undefined && meets(life, e.when))
  if (!open.length) return false
  fire(life, rng.weighted(open, e => e.weight * unread(before, e.id)))
  return true
}
/** The problems, reviews and first flights of an aerospace job. The year before a review or a launch is usually about it. */
const FLIGHT = 'aero'
function aeroMoment(life: Life, before: Map<string, number>): boolean {
  const { job, aero } = life.career
  if (!job || !aero || !job.pool.startsWith('aero_') || life.pending.some(p => p.kind === 'aero')) return false
  const rng = stream(life, 'aeromoment')
  if (!rng.chance(AERO.moments.odds)) return false
  const space = job.careerId === 'astronaut'
  // Somebody three levels up hears about the bracket. They do not draw it
  const upstairs = job.careerId === 'aerospace_mgmt' && job.level >= 4
  const open = EVENTS.filter(e => e.topic === FLIGHT && !e.scheduled && inThisLife(life, e) && life.memory.seen[e.id] === undefined && (!space || e.when.aero?.path === 'space') && !(upstairs && e.when.track) && meets(life, e.when))
  if (!open.length) return false
  const gate = open.filter(e => e.when.aero?.gate)
  fire(life, rng.weighted(gate.length && rng.chance(AERO.moments.gate) ? gate : open, e => e.weight * unread(before, e.id)))
  return true
}

/** Drawn on their own, so the rest of life never has to compete with them */
const APART = new Set([MOMENT, TEAM, PRO, FLIGHT, 'coach'])

/** What a list of [from this age, share] says for an age. */
const atAge = (steps: number[][], age: number) => steps.reduce((v, [from, share]) => (age >= from ? share : v), 0)

/**
 * Old choices come back first. Then maybe one new decision: often from 13 to 30, less from 30, rarely from 50.
 * Small things are drawn apart, as a line in the log that never stops the year.
 */
export function eventsYear(life: Life) {
  const cfg = balance(life).events
  const due = life.memory.scheduled.filter(s => s.turn <= life.turn)
  life.memory.scheduled = life.memory.scheduled.filter(s => s.turn > life.turn)
  for (const item of due) {
    const event = findEvent(item.event)
    if (!event) continue
    if (COSTS_JOB.has(event.id) && isResident(life)) { life.memory.scheduled.push({ ...item, turn: life.turn + 1 }); continue }
    // A card that comes back while you are little waits until you are old enough to answer it
    if (life.age <= cfg.kid.until && event.choices) { life.memory.scheduled.push({ ...item, turn: life.turn + cfg.kid.until + 1 - life.age }); continue }
    const around = stillAround(life, event, item.ctx)
    if (!around && event.gone) fire(life, eventById(event.gone), item.ctx)
    if (!around || !meets(life, event.when)) continue
    fire(life, event, item.ctx)
  }
  const rng = stream(life, 'events')
  const stories = storiesFor(life)
  const before = new Map((life.setup.eventsSeen ?? []).map((id, i, all) => [id, (i + 1) / all.length]))
  // The same kind of trouble waits a while before it comes back in a new form
  const busy = new Set(EVENTS.filter(e => e.topic && life.turn - (life.memory.seen[e.id] ?? -99) < ((cfg.gap as Record<string, number>)[e.topic] ?? cfg.gap.other)).map(e => e.topic!))
  if (life.memory.flags.burned === life.turn) burnedOut(life, before, rng)
  const weight = (e: GameEvent) => e.weight * (e.tone === 'bad' ? cfg.badWeight : e.tone === 'good' ? cfg.goodWeight : 1) * (e.when.group || e.story || e.when.trend || e.when.partner || e.when.kids || e.when.kidAge || e.when.career || e.when.program || e.when.club ? 2.2 : 1) * (e.when.track ? cfg.track : 1) * (isMinor(life) && e.when.wealth ? cfg.homeWeight : 1) * unread(before, e.id) * (e.cause && !e.story ? cfg.cause : 1)
  const draw = (cards: boolean) => {
    const open = EVENTS.filter(e => {
      if (e.scheduled || !!e.choices !== cards || APART.has(e.topic ?? '') || (e.story && !stories.includes(e.id))) return false
      // Not every life gets the same bad luck, or the same good luck
      if (!inThisLife(life, e)) return false
      // Grown-up events never reach a kid unless they say so
      if (life.age < 18 && !(e.when.age && e.when.age[0] < 18)) return false
      if (cards && life.age <= cfg.kid.until && !e.shapes) return false
      // Not looking for anybody means nobody is put in front of you
      if (life.love.off && e.when.partner?.includes('none')) return false
      if (life.memory.seen[e.id] !== undefined || (e.topic && busy.has(e.topic)) || !fits(life, e)) return false
      return meets(life, e.when)
    })
    if (open.length) fire(life, rng.weighted(open, weight))
  }
  if (rng.chance(atAge(cfg.lines, life.age))) draw(false)
  // Being little goes by fast: two or three cards in all, and only the kind that shape a life
  if (life.age <= cfg.kid.until) {
    const plan = new Rng(hash(`${life.seed}|little`))
    const ages = cfg.kid.cards.map(([from, to]) => plan.int(from, to)).filter((_, i) => i < 2 || plan.chance(cfg.kid.third))
    const had = Object.keys(life.memory.seen).filter(id => findEvent(id)?.choices).length
    if (ages.filter(a => a <= life.age).length > had && !life.pending.length) draw(true)
    return
  }
  // Without a home there is always something to decide
  const pace = Math.max(atAge(cfg.pace, life.age), life.housing === 'homeless' ? cfg.noHome : 0)
  for (let i = 0; i < cfg.maxPerYear && life.pending.length < cfg.maxPerYear; i++) {
    if (!rng.chance(pace * (life.pending.length ? cfg.again : 1))) break
    if (i > 0 || !(teamMoment(life, before) || schoolMoment(life, before) || proMoment(life, before) || aeroMoment(life, before) || coachMoment(life, before))) draw(true)
  }
}
