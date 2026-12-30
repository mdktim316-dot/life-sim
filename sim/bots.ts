// Bots that play whole lives from birth with a fixed plan, so balance can be measured instead of guessed.
import { newLife, perform, type Action, type Life, type Opening, type Setup, type Wealth } from '../src/engine'
import { MEET, careerById, CPA, PICKABLE, SPECIALTIES, gradProgram } from '../src/engine/data'
import { hash, Rng } from '../src/engine/rng'
import { clamp, invested, netWorth, parentsOf } from '../src/engine/util'
import { backStanding, mustLeave } from '../src/engine/systems/nest'
import { specialtyStanding } from '../src/engine/careers/medicine'
import { canSitCpa, choicePassed } from '../src/engine/careers/accounting'
import { dealWord, listings } from '../src/engine/systems/dealers'
import { homeDeal, homeListings, homeQuote } from '../src/engine/systems/homes'
import { appeal, around, readiness, weddingPrice } from '../src/engine/systems/love'
import { fertile } from '../src/engine/systems/kids'
import { kidsOf, littleOnes, mateOf } from '../src/engine/systems/people'
import { matchTerms } from '../src/engine/systems/money'
import { canStudyMcat, clubsOpen, colleges, currentPlace, gradSchools, schoolStanding, testAhead, tutorDeal } from '../src/engine/systems/school'
import { openingStanding } from '../src/engine/systems/career'
import { entryStanding, promotionStanding } from '../src/engine/standing'
import { bossStanding, firmOf, handStanding, joinStanding, kinIn, mostOpen, safePace, takeOf, valueOf } from '../src/engine/firms'
import { aeroMoves, stockOpen } from '../src/engine/careers/aero'
import { lineMoves, trackOf, trackStanding, tracksFor } from '../src/engine/systems/tracks'

/** What each bot is after: the jobs it wants in order, the major, the school after that and the business it would open. */
interface Plan { want: string[]; major?: string; study?: 'hard' | 'coast'; school?: string; shop?: string }
const PLANS = {
  accounting: { want: ['public_tax', 'public_audit', 'public_advisory', 'industry_accounting', 'corporate_finance'], major: 'accounting', study: 'hard' },
  banking: { want: ['investment_banking', 'private_equity', 'hedge_fund', 'corporate_development', 'corporate_finance'], major: 'finance', study: 'hard' },
  medicine: { want: ['medicine', 'field'], major: 'biology', study: 'hard' },
  trade: { want: ['electrician', 'electrical_contractor'], shop: 'electrical_contractor' },
  teaching: { want: ['teacher'], major: 'education' },
  retail: { want: ['retail'] },
  military: { want: ['military', 'military_officer'] },
  law: { want: ['big_law', 'law_firm', 'public_law', 'in_house'], major: 'economics', study: 'hard', school: 'law' },
  tech: { want: ['software', 'tech_management'], major: 'computer_science', study: 'hard' },
  nursing: { want: ['nursing'], major: 'nursing' },
  dental: { want: ['dentist', 'field'], major: 'biology', study: 'hard', school: 'dental' },
  pharmacy: { want: ['pharmacist', 'field'], major: 'biology', study: 'hard', school: 'pharmacy' },
  vet: { want: ['veterinarian', 'field'], major: 'biology', study: 'hard', school: 'vet' },
  pilot: { want: ['pilot'], school: 'flight' },
  police: { want: ['police'] },
  fire: { want: ['firefighter'] },
  sales: { want: ['sales'], major: 'marketing' },
  property: { want: ['real_estate'] },
  chef: { want: ['chef'], school: 'culinary' },
  engineer: { want: ['mechanical_engineer'], major: 'mechanical_engineering', study: 'hard' },
  mba: { want: ['consulting', 'corporate_finance', 'investment_banking'], major: 'finance', study: 'hard', school: 'mba' },
  restaurant: { want: ['restaurant', 'chef'], shop: 'restaurant' },
  cleaning: { want: ['cleaning', 'office', 'retail'], shop: 'cleaning' },
  carlot: { want: ['used_lot', 'sales', 'retail'], major: 'marketing', shop: 'used_lot' },
  startup: { want: ['startup', 'software', 'tech_management'], major: 'computer_science', study: 'hard', shop: 'startup' },
  aerospace: { want: ['aerospace', 'aerospace_mgmt', 'mechanical_engineer'], major: 'aerospace_engineering', study: 'hard' },
  rocketeer: { want: ['space_startup', 'aerospace', 'aerospace_mgmt', 'mechanical_engineer'], major: 'aerospace_engineering', study: 'hard', shop: 'space_startup' },
} satisfies Record<string, Plan>
export type PathId = keyof typeof PLANS
const plan = (path: PathId): Plan => PLANS[path]
export type Style = 'saver' | 'spender'
/** How they work once they have a job. Hard workers ease off only when stress gets dangerous. */
export type Drive = 'hard' | 'steady' | 'coast'
export const PATHS: PathId[] = ['accounting', 'banking', 'medicine', 'trade', 'teaching', 'retail', 'military']
/** Added later. The report plays fewer of these, savers only. */
export const MORE = (Object.keys(PLANS) as PathId[]).filter(p => !PATHS.includes(p))
export const WEALTHS: Wealth[] = ['poor', 'working', 'middle', 'upper', 'rich']
export interface BotOptions {
  /** Told about every card that stops the bot */
  see?: (age: number, kind: string, eventId?: string) => void; wealth?: Wealth; stats?: Partial<Setup['stats']>; specialty?: string; city?: string; drive?: Drive; family?: boolean | 'busy'; until?: number; seen?: string[]; onYear?: (life: Life) => void }

export function setupFor(path: PathId, seed: number, o: BotOptions = {}): Setup {
  const rng = new Rng(hash(`bot|${path}|${seed}`))
  const wealth = o.wealth ?? rng.weighted(WEALTHS, w => ({ poor: 18, working: 27, middle: 34, upper: 16, rich: 5 })[w])
  const roll = () => Math.round(clamp(rng.normal(58, 17), 10, 100))
  return { first: 'Sam', last: 'Test', pronoun: rng.pick(['she', 'he'] as const), wealth, city: o.city ?? rng.pick(PICKABLE).id, stats: { happiness: roll(), health: roll(), smarts: roll(), looks: roll(), ...o.stats } }
}
const rank = (path: PathId, id: string) => { const i = plan(path).want.indexOf(id); return i < 0 ? 9 : i }

export function playLife(path: PathId, style: Style, seed: number, o: BotOptions = {}): Life {
  const life = newLife({ ...setupFor(path, seed, o), ...(o.seen ? { eventsSeen: o.seen } : {}) }, seed)
  const rng = new Rng(hash(`choices|${seed}|${style}`))
  const act = (a: Action) => {
    const error = perform(life, a)
    if (!error) life.history.push(a)
    return error
  }
  const saver = style === 'saver'
  const { major, school, shop } = plan(path)
  const college = !!major
  const program = school ? gradProgram(school)! : null
  /** A school you go to straight from high school, like nursing or flight school */
  const early = program?.after === 'diploma'
  const flies = path === 'aerospace' || path === 'rocketeer'
  /** The sort of aerospace employer this one is after */
  const likes = (o: Opening) => (flies && o.pool === `aero_${['defense', 'commercial', 'space', 'gov', 'startup'][seed % 5]}` ? 0 : 1)

  const answer = () => {
    let guard = 0
    while (life.pending.length && guard++ < 30) {
      const card = life.pending[0]
      o.see?.(life.age, card.kind, card.eventId)
      const open = card.options.filter(x => !x.disabled)
      if (!open.length) throw new Error(`No way out of: ${card.title} ${JSON.stringify(card.options)}`)
      let pick = rng.pick(open).id
      const seat = (list: typeof open) => {
        // Bankers want the best name, everyone else wants the smallest bill
        const schools = list.filter(x => /^(enroll|apply|seat):/.test(x.id) && !x.id.includes('community|'))
        if (path !== 'banking') return schools.find(x => x.id.includes('in_state|')) ?? schools[0]
        return ['ivy', 'private', 'out_state', 'in_state'].map(t => schools.find(x => x.id.includes(`${t}|`))).find(Boolean)
      }
      if (card.kind === 'offer') {
        const offer = card.data!.opening as Opening
        const better = !life.career.job ? rank(path, offer.careerId) < 9 || !life.career.openings.some(x => rank(path, x.careerId) < 9 && openingStanding(life, x).status === 'ready') : rank(path, offer.careerId) < rank(path, life.career.job.careerId) || (offer.pay > life.career.job.pay * 1.05 && rank(path, offer.careerId) < 9)
        pick = better ? 'yes' : 'no'
      } else if (card.kind === 'path') {
        pick = early && open.some(x => x.id.includes(`${school}|`)) ? open.find(x => x.id.includes(`${school}|`))!.id : college ? (seat(open)?.id ?? open.find(x => x.id.includes('community|'))?.id ?? 'work') : path === 'trade' ? (open.find(x => x.id === 'trade')?.id ?? 'work') : path === 'military' ? (open.find(x => x.id === 'military')?.id ?? 'work') : 'work'
      } else if (card.kind === 'major') pick = major ?? 'economics'
      else if (card.kind === 'firstcar') pick = open[0].id
      else if (card.kind === 'graduate') {
        const offers = card.data!.offers as Opening[]
        const best = offers.map((x, i) => ({ i, r: rank(path, x.careerId) + likes(x) / 2 })).sort((a, b) => a.r - b.r)[0]
        const more = life.edu.level === 'associate' && college ? seat(open) : path === 'medicine' ? open.find(x => x.id.includes('med|')) : school ? open.find(x => x.id.includes(`${school}|`)) : undefined
        const type = best && `type:${offers[best.i].careerId}:${offers[best.i].pool}`
        pick = more ? more.id : !best ? 'none' : open.some(x => x.id === `job${best.i}`) ? `job${best.i}` : open.some(x => x.id === type) ? type! : open[0].id
      } else if (card.kind === 'rank') {
        const good = SPECIALTIES.filter(s => specialtyStanding(life, s.id).odds > 0.6).sort((a, b) => b.pay - a.pay)[0]
        pick = open.some(x => x.id === 'research') ? (o.specialty ? 'research' : 'soap:family') : (o.specialty ?? good?.id ?? 'family')
      } else if (card.kind === 'meet') pick = (open.find(x => MEET.scenes.find(s => s.id === card.data!.scene)?.choices[Number(x.id)]?.as === (o.family ? 'ask' : 'pass')) ?? open[open.length - 1]).id
      else if (card.kind === 'interview') pick = rng.chance(0.3 + life.stats.smarts / 200) ? 'yes' : rng.pick(open).id
      else if (card.kind === 'bossOffer') pick = 'take'
      else if (card.kind === 'star') pick = 'go'
      else if (card.kind === 'commit') pick = open.find(x => x.id === 'yes' || x.id === 'marry')!.id
      else if (card.kind === 'warn') pick = open[0].id
      else if (card.kind === 'nest') pick = (open.find(x => /^(us|rent:|pay|leave)/.test(x.id)) ?? open.find(x => x.id.startsWith('couch:')) ?? open[0]).id
      else if (card.kind === 'kids') pick = 'yes'
      else if (card.kind === 'split') pick = 'mediate'
      else if (card.kind === 'track') pick = rng.pick(open).id
      else if (card.kind === 'college') pick = life.money.cash > 60000 ? 'all' : (open.find(x => x.id === 'half') ?? open[0]).id
      else if (card.kind === 'partner') pick = 'loan'
      else if (card.kind === 'master') pick = 'yes'
      const error = act({ t: 'choose', option: pick })
      if (error) throw new Error(`${card.kind} ${pick}: ${error}`)
    }
    if (guard >= 30) throw new Error('Decisions never ran out')
  }

  /** Everything a student does each year: effort, clubs, a job, tests and applications. */
  const study = () => {
    const { edu } = life
    act({ t: 'study', value: plan(path).study === 'hard' || edu.current?.programId === school ? 'hard' : (path === 'teaching' || early) && life.age % 2 ? 'hard' : 'coast' })
    if (college && !edu.tutor && (tutorDeal(life).cost === 0 || life.money.cash > 4000)) act({ t: 'tutor', value: true })
    const wish = edu.k12 ? ['debate', 'volunteer'] : path === 'medicine' ? ['research'] : flies ? ['rocket_team', 'dbf', 'wind_tunnel'] : ['career', 'debate']
    if (!edu.club) { const club = clubsOpen(life).find(c => wish.includes(c.id)); if (club) act({ t: 'club', value: club.id }) }
    if (life.age >= 15 && edu.hours === 'none') act({ t: 'hours', value: currentPlace(life) === 'med' ? 'none' : 'few' })
    if (edu.k12 && life.age >= 16 && college) act({ t: 'sat' })
    if (edu.k12 && life.age === 17 && college) for (const c of colleges(life)) if (schoolStanding(life, c).status !== 'no') act({ t: 'applyCollege', id: c.id })
    if (edu.current?.level === 'bachelor') {
      if (path === 'medicine') act({ t: 'premed', value: true })
      act({ t: 'internTarget', value: path === 'banking' ? 'banking' : path === 'accounting' ? 'accounting' : path === 'teaching' ? 'teaching' : flies ? 'aerospace' : 'field' })
    }
  }
  /** Keep at it until a medical school says yes. */
  const chaseMedicine = () => {
    const { edu } = life
    if (path !== 'medicine' || life.career.licenses.includes('physician') || edu.current?.programId === 'med' || edu.k12) return
    if (edu.degrees.some(d => d.schoolType === 'med')) return
    const schools = gradSchools(life).filter(c => c.programId === 'med').sort((a, b) => a.gpa - b.gpa)
    if (!edu.current && !edu.degrees.some(d => d.level === 'bachelor')) return
    if (!edu.current && !edu.premed) act({ t: 'premed', value: true })
    if ((edu.mcat ?? 0) < schools[0].mcat && canStudyMcat(life)) act({ t: 'studyMcat', value: true })
    if (!edu.current && (edu.degrees.find(d => d.level === 'bachelor')?.gpa ?? 4) < schools[0].gpa) act({ t: 'moreClasses' })
    for (const c of schools) if (!edu.offers.length && schoolStanding(life, c).status !== 'no') act({ t: 'applyCollege', id: c.id })
    if (!edu.current && edu.offers.length) act({ t: 'enroll', id: edu.offers[0].id })
    answer()
  }

  /** The same for law, dental, nursing, flight and the rest: say it, take the test, apply until somebody says yes. */
  const chaseSchool = () => {
    const { edu } = life
    if (!program || life.age < 17 || edu.degrees.some(d => d.schoolType === school) || edu.current?.programId === school) return
    if (edu.path !== school) act({ t: 'path', value: school! })
    const next = testAhead(life)
    if (next && (edu.tests[next.test!]?.best ?? 0) < next.needs.test! + 6) act({ t: 'studyTest', value: next.test! })
    const mine = gradSchools(life).filter(c => c.programId === school).sort((a, b) => a.gpa - b.gpa || a.cost - b.cost)
    if (!early && !edu.current && (edu.degrees.find(d => d.level === 'bachelor')?.gpa ?? 4) < mine[0].gpa) act({ t: 'moreClasses' })
    for (const c of mine) if (!edu.offers.some(o => o.programId === school) && schoolStanding(life, c).status !== 'no') act({ t: 'applyCollege', id: c.id })
    const seat = edu.offers.find(o => o.programId === school)
    if (!edu.current && !edu.k12 && seat && !(life.career.job && life.age > 45)) act({ t: 'enroll', id: seat.id })
    answer()
  }

  /** Pick a specialty when one opens up, change it now and then, and keep an eye on the other side of the firm. */
  const specialize = () => {
    if (!life.career.job || life.career.training) return
    const now = trackOf(life)
    if (now && !rng.chance(0.05)) return
    const open = tracksFor(life).filter(t => t.id !== now?.id && !t.fellow && trackStanding(life, t).status === 'ready')
    if (open.length && rng.chance(now ? 1 : 0.4)) act({ t: 'track', id: rng.pick(open).id })
    const line = lineMoves(life).find(l => l.standing.status === 'ready' && !l.down)
    if (line && rng.chance(0.05)) act({ t: 'line', careerId: line.careerId })
    answer()
  }

  /** Date, marry and raise two kids, with a call or a dinner for everyone in the house each year. */
  const home = () => {
    if (!o.family || life.age < 18) return
    if (life.age < 24) return
    let mate = mateOf(life)
    if (!mate) {
      if (life.age > 60) return
      for (const p of around(life).filter(x => x.own!.kids !== 'no' && appeal(life, x).status !== 'no').sort((a, b) => appeal(life, b).odds - appeal(life, a).odds)) if (!mateOf(life)) act({ t: 'askOut', who: p.id })
      mate = mateOf(life)
      if (!mate) return
    }
    if (!life.love.together && readiness(life, mate, 'moveIn').status === 'yes') act({ t: 'moveIn' })
    if (mate.role === 'partner' && readiness(life, mate, 'propose').status === 'yes') act({ t: 'propose', ring: life.money.cash > 25000 ? 'band' : 'none' })
    if (mate.role === 'fiance') for (const id of ['hall', 'yard', 'court']) if (mateOf(life)?.role === 'fiance' && (id === 'court' || life.money.cash > weddingPrice(life, id).you * 1.6)) act({ t: 'wed', wedding: id })
    if (life.love.together && life.age >= 26) {
      act({ t: 'hopes', value: kidsOf(life).length < 2 ? 'yes' : 'no' })
      if (kidsOf(life).length < 2 && life.age < 45 && fertile(life, mate) < 0.1) act({ t: 'adopt', kind: 'foster' })
    }
    if (o.family !== 'busy') for (const id of ['time', 'call', 'homework']) for (const p of [mateOf(life), ...littleOnes(life)]) if (p) act({ t: 'with', id, who: p.id })
    for (const p of littleOnes(life)) if (saver && life.money.cash > 30000) act({ t: 'fund', who: p.id, amount: 4000 })
  }

  /** Aerospace: the clearance again, a master's at night, test pilot school, the astronaut office, and selling stock now and then. */
  const fly = () => {
    if (!life.career.aero) return
    for (const m of aeroMoves(life)) if (m.standing.status === 'ready' && !['lead', 'bench'].includes(m.id) && rng.chance(m.id === 'night' ? 0.15 : 0.7)) { act({ t: 'aero', id: m.id }); answer() }
    for (const s of life.career.aero?.stock ?? []) if (stockOpen(s) && s.value > 40000 && rng.chance(0.3)) { act({ t: 'aero', id: `sell:${s.employer}` }); break }
  }
  const job = () => life.career.job
  answer()
  while (!life.dead && life.age < (o.until ?? 121)) {
    const m = life.money
    if (life.edu.k12 || life.edu.current) study()
    chaseMedicine()
    chaseSchool()
    specialize()
    fly()
    // Dropped behind on the diploma, or still looking for a way into college
    if (life.edu.level === 'none' && life.age >= 18) act({ t: 'ged' })
    if (college && life.age >= 19 && life.age < 24 && !life.edu.current && !life.edu.k12 && !life.edu.degrees.length && life.edu.level !== 'none') { act({ t: 'enroll', id: colleges(life)[0].id }); answer() }
    home()
    if (saver) {
      act({ t: 'lifestyle', value: life.age < 25 ? 'frugal' : (job()?.pay ?? 0) > 150000 ? 'comfortable' : 'normal' })
      act({ t: 'save', key: 'k401', value: Math.max(matchTerms(life).upTo, 0.08) })
      act({ t: 'save', key: 'roth', value: 0.5 })
      if (life.age % 5 === 0 && m.cash > 80000) act({ t: 'invest', amount: m.cash - 50000 })
      for (const l of m.loans) if (l.rate > 0.075 && m.cash > 15000) { act({ t: 'prepay', loanId: l.id, amount: m.cash - 12000 }); break }
    } else {
      const pay = job()?.pay ?? 0
      act({ t: 'lifestyle', value: life.age > 26 && pay > 160000 ? 'lavish' : pay > 62000 ? 'comfortable' : 'normal' })
      act({ t: 'save', key: 'k401', value: life.age > 45 ? 0.05 : 0.02 })
      act({ t: 'save', key: 'roth', value: 0 })
      act({ t: 'save', key: 'brokerage', value: 0 })
      if (life.age > 25 && pay > 50000 && life.housing !== 'own') act({ t: 'housing', value: 'alone' })
    }
    if (life.housing === 'homeless' || life.housing === 'couch') act({ t: 'housing', value: life.age < 40 && parentsOf(life).length && backStanding(life).status === 'ready' ? 'parents' : 'roommates' })
    // Told to be out by a date, everyone but the dreamers starts looking
    else if (life.housing === 'parents' && ((life.age > 23 && job()) || mustLeave(life))) act({ t: 'housing', value: 'roommates' })
    if (saver && life.age > 28 && life.housing !== 'own') act({ t: 'housing', value: 'alone' })
    act({ t: 'freeTime', value: life.stats.stress > 66 ? 'rest' : life.age % 3 === 0 ? 'fitness' : 'people' })
    act({ t: 'effort', value: o.drive === 'coast' ? 'low' : o.drive === 'steady' || life.stats.stress > 84 || life.age >= 55 ? 'mid' : 'high' })
    if (promotionStanding(life)?.standing.status === 'ready') { act({ t: 'askPromotion' }); answer() }
    else if (life.age % 2) act({ t: 'askRaise' })

    // Work
    if (!job() && !life.edu.current && !life.career.retired) {
      const list = [...life.career.openings].sort((a, b) => rank(path, a.careerId) - rank(path, b.careerId) || likes(a) - likes(b) || b.pay - a.pay)
      for (const x of [...list.filter(x => openingStanding(life, x).status === 'ready').slice(0, 1), ...list.slice(0, 2)]) {
        if (job()) break
        act({ t: 'applyJob', openingId: x.id })
        answer()
      }
    } else if (job() && path === 'accounting' && job()!.careerId === 'industry_accounting' && life.age < 25) {
      const o = life.career.openings.find(x => x.careerId.startsWith('public'))
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    } else if (job() && life.career.passedOver > 1) {
      const o = life.career.openings.find(x => rank(path, x.careerId) < 9 && x.pay > job()!.pay * 1.08)
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    }
    else if (job() && rank(path, job()!.careerId) === 9 && life.age < 60) {
      // Took whatever was open after a layoff: keep trying to get back
      const o = life.career.openings.filter(x => rank(path, x.careerId) < 9 && (x.pay > job()!.pay || life.age < 45) && openingStanding(life, x).status !== 'no').sort((a, b) => b.pay - a.pay)[0]
      if (o) { act({ t: 'applyJob', openingId: o.id }); answer() }
    }
    // Savers would rather take the penalty than default on everything
    if (saver && m.cash < 2000 && m.k401 > 20000 && (m.card > 5000 || m.loans.some(l => l.missed > 0))) act({ t: 'withdraw401k', amount: Math.min(m.k401, 1.4 * (m.card + 4000)) })
    // Out on their own once they qualify and have a cushion. Half of the electricians never try
    if (shop && !(path === 'trade' && (seed % 2 || life.age < 32)) && life.age < 58 && !life.career.retired && job()?.careerId !== shop) {
      const def = careerById(shop)
      if (entryStanding(life, def, 0).status === 'ready' && m.cash > def.startCost! * 1.4 + 6000) { act({ t: 'startCareer', careerId: shop }); answer() }
    }
    // The business: hard workers save for the next place, the rest open one when it is easy
    const firm = firmOf(life)
    if (firm) {
      const drive = o.drive ?? 'hard'
      act({ t: 'firmStaff', value: drive === 'hard' ? 'extra' : 'right' })
      act({ t: 'firmKeep', value: drive === 'coast' || m.cash < 15000 ? 'home' : drive === 'hard' ? 'most' : 'some' })
      if (drive !== 'coast') {
        if (firm.boss === 'you' && firm.places >= 3 && bossStanding(life, 'manager').status === 'ready') act({ t: 'firmBoss', value: 'manager' })
        if (firm.boss === 'manager' && firm.places >= 11 && bossStanding(life, 'office').status === 'ready') act({ t: 'firmBoss', value: 'office' })
        for (const h of drive === 'hard' ? ['honest', 'fix', 'team'] : ['honest']) act({ t: 'firmHabit', id: h, on: true })
        // They keep a cushion, so they only spend what is past it, and never open more than they can look after
        const most = Math.max(mostOpen(life, 'cash'), mostOpen(life, 'loan'))
        const n = Math.min(most, safePace(firm))
        if (n > 0 && m.cash > 15000) act({ t: 'grow', n, pay: mostOpen(life, 'cash') >= n * 2 ? 'cash' : 'loan' })
      }
      for (const p of life.people) if (p.alive && p.role === 'child' && p.age >= 22 && !p.kid?.firm && !kinIn(life).length && joinStanding(life, p).status === 'ready') act({ t: 'bringIn', who: p.id })
      const next = kinIn(life)[0]
      if (next && life.age >= 64 && handStanding(life, next).status === 'ready') { act({ t: 'handOver', who: next.id }); answer() }
    }
    if (path === 'accounting' && canSitCpa(life)) {
      const left = CPA.sections.filter(s => !(s.id in life.career.cpa.passed) && (s.core || (!choicePassed(life) && s.id === 'TCP'))).map(s => s.id)
      act({ t: 'cpaPlan', sections: left.slice(0, 2), study: 'all_in' })
    }

    // Cars
    const pay = job()?.pay ?? 0
    const car = life.garage[0]
    const buy = (id: string, pay: 'cash' | 'loan', down: number, months: number, tradeIn: string | null) => { const had = life.garage[0]?.id; return act({ t: 'buyCar', listing: id, pay, down, months, tradeIn }) === null && life.garage[0]?.id !== had }
    if (life.age < 18) { /* the family's car, or none */ } else if (saver) {
      if (!car || (car.condition < 35 && m.cash > 25000)) {
        const cap = m.cash > 14500 ? Math.min(22000, m.cash * 0.6) : m.cash > 4500 ? m.cash * 0.7 : 0
        const best = [...listings(life, 'budget'), ...listings(life, 'private')].filter(l => l.condition >= 55 && dealWord(l).tone !== 'bad').sort((x, y) => dealWord(y).off / y.price - dealWord(x).off / x.price)
        const pick = best.find(l => l.price * 1.07 < cap)
        if (pick) {
          act({ t: 'inspect', listing: pick.id })
          act({ t: 'haggle', listing: pick.id, ask: 'polite' })
          buy(pick.id, 'cash', 0, 0, car?.id ?? null)
        } else if (!car && pay > 25000) for (const l of listings(life, 'budget').sort((x, y) => x.price - y.price).slice(0, 3)) if (buy(l.id, 'loan', 0, 48, null)) break
      }
    } else if (pay > 0 && (!car || life.age - car.boughtAge >= 6)) {
      const all = (['autohaus', 'luxury', 'new', 'budget'] as const).flatMap(d => listings(life, d)).sort((x, y) => y.price - x.price)
      for (const l of all) if (l.price < pay * 3 && buy(l.id, 'loan', Math.max(0, m.cash * 0.4), 72, car?.id ?? null)) break
    }

    // Homes: savers put 20% down on something they can carry, spenders buy as much as the bank allows
    if (life.age >= 27 && life.age < 62 && job() && !life.homes.length && life.housing !== 'barracks' && m.cash > 9000) {
      const agents = saver ? (['starter', 'city', 'family'] as const) : (['luxury', 'family', 'city', 'starter'] as const)
      const all = agents.flatMap(a => homeListings(life, a)).filter(l => l.typeId !== 'mobile' && l.typeId !== 'studio').sort((a, b) => (saver ? homeDeal(b).off / b.price - homeDeal(a).off / a.price : b.price - a.price))
      for (const l of all) {
        const down = saver ? l.price * 0.2 : Math.max(l.price * 0.035, m.cash * 0.6)
        const q = homeQuote(life, l, 'loan', down, 30, 'live')
        if (!q.approved || (saver && (q.total * 12 > pay * 0.28 || m.cash - q.upfront < 8000))) continue
        if (saver) act({ t: 'inspect', listing: l.id })
        if (act({ t: 'buyHome', listing: l.id, pay: 'loan', down, years: 30, use: 'live' }) === null && life.homes.length) break
      }
    }
    for (const h of life.homes) if (h.issue && m.cash > h.issueCost + 3000) act({ t: 'fixHome', homeId: h.id })
    if (life.homes[0] && saver && m.cash > 90000 && life.age % 4 === 0) act({ t: 'renovate', homeId: life.homes[0].id, work: 'kitchen_small' })

    // Goals and leaving work
    if (life.age === 25) act({ t: 'addGoal', kind: 'networth', target: saver ? 1000000 : 250000, byAge: 60 })
    if (life.age === 30) act({ t: 'addGoal', kind: 'debtfree', target: 0, byAge: 45 })
    const spend = m.sheet ? m.sheet.living + m.sheet.housing + m.sheet.cars : 50000
    if (!life.career.retired && !life.edu.current && ((saver && life.age >= 57 && invested(life) + m.cash > spend * 27) || life.age >= (saver ? 67 : 69))) act({ t: 'retire' })
    
    const error = act({ t: 'age' })
    if (error) throw new Error(error)
    answer()
    check(life)
    o.onYear?.(life)
  }
  if (!life.dead && !o.until) throw new Error('This life never ended')
  return life
}

/** Things that must be true every single year. */
export function check(life: Life) {
  const bad = (what: string) => { throw new Error(`${what} at ${life.age}, seed ${life.seed}`) }
  for (const [k, v] of Object.entries(life.stats)) if (!(v >= 0 && v <= 100)) bad(`${k} is ${v}`)
  for (const k of ['cash', 'brokerage', 'k401', 'roth', 'card'] as const) if (!Number.isFinite(life.money[k]) || life.money[k] < -0.01) bad(`${k} is ${life.money[k]}`)
  for (const l of life.money.loans) if (!Number.isFinite(l.balance) || l.balance < 0) bad(`${l.name} is ${l.balance}`)
  for (const c of life.garage) {
    if (!(c.value >= 0)) bad(`${c.modelId} is worth ${c.value}`)
    if (c.loanId && !life.money.loans.some(l => l.id === c.loanId)) bad(`${c.modelId} points at a loan that is gone`)
  }
  for (const h of life.homes) {
    if (!(h.value > 0)) bad(`${h.name} is worth ${h.value}`)
    if (h.loanId && !life.money.loans.some(l => l.id === h.loanId)) bad(`${h.name} points at a loan that is gone`)
  }
  for (const l of life.money.loans) if (l.kind === 'home' && !life.homes.some(h => h.loanId === l.id)) bad(`${l.name} has no home`)
  if ((life.housing === 'own') !== (life.homes.filter(h => h.use === 'live').length === 1)) bad(`housing is ${life.housing} with ${life.homes.filter(h => h.use === 'live').length} homes lived in`)
  if (!Number.isFinite(netWorth(life))) bad('net worth is not a number')
  if (life.career.job && !(life.career.job.pay > 0)) bad(`pay is ${life.career.job.pay}`)
  // Your pay, title and level always come from the business itself
  const { job } = life.career
  if (job && !!careerById(job.careerId).selfEmployed !== !!job.firm) bad(`${job.careerId} and the business do not match`)
  for (const f of [job?.firm, ...life.people.map(p => p.kid?.firm?.owns)]) if (f) {
    if (!(Number.isInteger(f.places) && f.places >= 1) || !(f.fund >= 0) || !(f.base > 0) || !(f.rep >= 0 && f.rep <= 100) || !Number.isFinite(valueOf(f, 60))) bad(`${f.name} is ${JSON.stringify(f)}`)
    if (/[{}]|undefined/.test(f.name)) bad(`a business is called ${f.name}`)
  }
  if (job?.firm && job.pay !== takeOf(job.firm)) bad(`${job.employer} pays ${job.pay}, not ${takeOf(job.firm)}`)
  const last = life.log[life.log.length - 1]
  if (last && /undefined|NaN|\[object|\{\w+\}/.test(last.text)) bad(`log says: ${last.text}`)
}
export const at = (life: Life, age: number) => life.snapshots.find(s => s.age === age)
export const careerName = (id: string) => careerById(id).name
export const median = (list: number[]) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(clamp(s.length / 2, 0, s.length - 1))] : 0 }
export const quantile = (list: number[], q: number) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[Math.floor(clamp(s.length * q, 0, s.length - 1))] : 0 }
