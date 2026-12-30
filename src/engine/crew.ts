// The people inside a business you own. Ordinary staff come from the seed, so a business of 300 places saves almost nothing.
// Only the ones you hired yourself, promoted, talked to or raised live in the save. Nothing here changes a life.
import { careerById, STAFF, PEOPLE, LOVE } from './data'
import { bossCost, kinPay, kindOf, salesOf, splitOf, staffing } from './firms'
import { atLeast, judge, must, whole, type Standing } from './req'
import { hash, Rng } from './rng'
import type { Contact, Firm, Life, Member, Person } from './types'
import { clamp, round } from './util'

const W = STAFF.way
const O = STAFF.office
export const kindStaff = (careerId: string) => STAFF.kinds[careerId]
export const rungsOf = (f: Pick<Firm, 'careerId'>) => kindStaff(f.careerId).rungs
export const topRung = (f: Pick<Firm, 'careerId'>) => rungsOf(f).length - 1
const cap = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
/** What a rung is called. A tax associate and an audit associate stand on the same one. */
export function rungTitle(f: Pick<Firm, 'careerId'>, r: number, field?: string): string {
  const fields = kindStaff(f.careerId).fields
  const t = rungsOf(f)[r].t
  return t.includes('ield}') ? cap(t.replace('{field}', field ?? fields![0]).replace('{Field}', cap(field ?? fields![0]))) : t
}
/** What that rung pays in the rest of the game, before it is fitted to what this business can pay. */
export const marketPay = (f: Pick<Firm, 'careerId'>, r: number) => { const x = rungsOf(f)[r]; return x.c ? careerById(x.c[0]).levels[x.c[1]].pay[1] : x.pay! }

/** How many people are on each rung at one place, first job first. */
export function placeRungs(f: Firm, i: number): number[] {
  const rungs = rungsOf(f)
  const total = Math.max(1, Math.round(kindOf(f.careerId).staff * f.places * staffing(f).people))
  const here = Math.floor(((i + 1) * total) / f.places) - Math.floor((i * total) / f.places)
  // You run the first one yourself until somebody else does
  const n = rungs.map((r, k) => (k === 0 || (k === rungs.length - 1 && f.boss === 'you' && i === 0) ? 0 : Math.floor((i + 1) * r.per + 1e-9) - Math.floor(i * r.per + 1e-9)))
  let sum = n.reduce((a, b) => a + b, 0)
  while (sum > here) { const most = n.indexOf(Math.max(...n)); n[most]--; sum-- }
  n[0] = here - sum
  return n
}
export interface Seat { title: string; pay: number }
/** The head office: who the money for running it pays for. */
export function officeSeats(f: Firm): Seat[] {
  if (f.boss === 'you') return []
  const budget = bossCost(f)
  const tier = f.boss === 'manager' ? 0 : Math.max(1, O.from.filter(n => budget >= n).length - 1)
  const seats = O.seats[tier].map(([title, pay]) => ({ title, pay }))
  const G = O.regional
  if (tier > 0 && f.places >= G.from) for (let i = 0, n = Math.min(Math.floor(f.places / G.each), Math.floor((budget * G.share) / G.pay)); i < n; i++) seats.push({ title: G.t, pay: G.pay })
  const k = budget / seats.reduce((n, s) => n + s.pay, 0)
  return seats.map(s => ({ title: s.title, pay: round(s.pay * k, 500) }))
}
export const teamOf = (f: Firm) => Math.max(1, Math.round(kindOf(f.careerId).staff * f.places * staffing(f).people)) + (f.boss === 'you' ? 0 : officeSeats(f).length) + (f.crew ?? []).filter(m => m.seat.startsWith('d.')).length

export interface Rung { r: number; n: number; pay: number; hours: number }
/** Everybody's normal pay by rung, fitted so that it adds up to the wages in the books. */
export function payTable(f: Firm): Rung[] {
  const rungs = rungsOf(f)
  const count = rungs.map(() => 0)
  for (let i = 0; i < f.places; i++) placeRungs(f, i).forEach((n, r) => { count[r] += n })
  const wages = Math.max(0, splitOf(f).wages - (f.crewFx?.extra ?? 0))
  const real = rungs.map((_, r) => marketPay(f, r))
  const low = count[0] * real[0]
  const up = count.reduce((n, c, r) => n + (r ? c * real[r] : 0), 0)
  const full = wages / Math.max(1, low + up)
  if (full >= 1 || !low) return rungs.map((_, r) => ({ r, n: count[r], pay: real[r] * full, hours: 40 }))
  // Not enough for full weeks, so the first jobs are part time and everybody else gives a little
  const upK = clamp((wages - low * W.slack) / Math.max(1, up), 0.2, Math.max(full, 0.9))
  const left = up ? (wages - up * upK) / low : full
  return rungs.map((_, r) => ({ r, n: count[r], pay: real[r] * (r ? upK : left), hours: r ? 40 : clamp(Math.round(left * 40), 6, 40) }))
}

// ---- Who they are ----
const seatKey = (p: number, r: number, s: number) => `${p}.${r}.${s}`
export const spot = (m: Pick<Member, 'seat'>) => { const [a, b, c] = m.seat.split('.'); return a === 'hq' || a === 'd' ? { place: -1, rung: Number(b), slot: 0, desk: a === 'd' } : { place: Number(a), rung: Number(b), slot: Number(c), desk: false } }
export const atOffice = (m: Pick<Member, 'seat'>) => spot(m).place < 0
/** The same somebody every time you look, until they move on and the seat goes to somebody new. */
export function madeUp(life: Life, f: Firm, seat: string): Member {
  const h = new Rng(hash(`${life.seed}|${f.id}|${seat}`))
  const stay = h.int(W.stay[0], W.stay[1])
  const off = h.int(0, stay - 1)
  const { place, rung } = spot({ seat })
  // Nobody has been at a place for longer than it has been open
  const age = Math.max(0, f.years + off)
  const turned = f.turned?.[seat]
  const epoch = turned ? `x${turned.n}` : String(Math.floor(age / stay))
  const years = turned ? f.years - turned.at : Math.min(age % stay, f.years)
  const rng = new Rng(hash(`${life.seed}|${f.id}|${seat}|${epoch}`))
  const pronoun = rng.pick(['she', 'he'] as const)
  const level = place < 0 ? topRung(f) + 1 : rung
  const mood = f.staff === 'lean' ? W.lean : f.staff === 'extra' ? W.extra : 0
  const perf = clamp(Math.round(rng.normal(W.perf[0] + mood + level * 1.5, W.perf[1])), 22, 97)
  const field = kindStaff(f.careerId).fields
  return {
    id: `g:${seat}:${epoch}`, name: `${rng.pick(PEOPLE.first[pronoun])} ${rng.pick(PEOPLE.last)}`, pronoun, seat, years, age: Math.min(66, W.age[0] + level * W.age[1] + years + rng.int(0, 12)),
    perf, pot: clamp(Math.round(perf + rng.range(-4, 22)), 20, 99), happy: clamp(Math.round(rng.normal(60 + mood, 14)), 12, 96), trait: rng.pick(LOVE.traits).id,
    over: Math.round((1 + rng.range(-0.06, 0.06)) * 1000) / 1000, from: 'hired', ...(field && place >= 0 ? { field: rng.pick(field) } : {}),
  }
}
const kinHere = (life: Life, f: Firm) => life.people.filter(p => p.alive && p.role === 'child' && p.kid?.firm && !p.kid.firm.owns && p.kid.firm.at === f.name)
/** The rung somebody in the family starts on: what they studied and how long they have worked decide it. */
export function kinRung(f: Firm, p: Person): number {
  const years = p.past?.work.reduce((n, s) => n + (s.to ?? p.age) - s.from, 0) ?? Math.max(0, p.age - 22)
  const same = p.past?.work.some(s => s.careerId === f.careerId || rungsOf(f).some(r => r.c?.[0] === s.careerId))
  const points = (p.kid?.college && !p.kid.short ? 1 : 0) + (p.kid?.degree && p.kid.degree !== p.kid.college ? 1 : 0) + Math.min(2, Math.floor(years / (same ? 3 : 6)))
  return clamp(points, 0, Math.max(0, topRung(f) - 1))
}
function kinMember(life: Life, f: Firm, p: Person, taken: Set<string>): Member {
  const r = kinRung(f, p)
  const seat = freeSeat(f, r, taken)
  taken.add(seat)
  const std = payTable(f)[spot({ seat }).rung].pay
  const stats = p.kid!.stats
  const perf = clamp(Math.round(40 + stats.discipline * 0.25 + stats.smarts * 0.15), 25, 92)
  return {
    id: `k:${p.id}`, kin: p.id, name: p.name, pronoun: p.pronoun, seat, years: Math.max(0, life.turn - p.kid!.firm!.since), age: p.age, perf, pot: clamp(perf + Math.round(stats.smarts / 7), 20, 99), happy: clamp(Math.round(p.rel), 20, 96), trait: p.trait,
    over: Math.round((Math.max(std, p.work?.pay ?? kinPay(f)) / Math.max(1, std)) * 1000) / 1000, from: 'family',
  }
}
/** A chair on that rung nobody you know by name is in. Looks up and down the ladder if there is none. */
export function freeSeat(f: Firm, r: number, taken: Set<string>): string {
  for (const x of [r, r - 1, r + 1, r - 2, 0, 1, 2, 3, 4, 5].filter(x => x >= 0 && x <= topRung(f))) for (let p = 0; p < f.places; p++) {
    const n = placeRungs(f, p)[x]
    for (let s = 0; s < n; s++) if (!taken.has(seatKey(p, x, s))) return seatKey(p, x, s)
  }
  return `d.${taken.size}.0`
}
/** Everybody the business knows by name, with family who work there even in an older save. */
export function named(life: Life, f: Firm): Member[] {
  const list = f.crew ?? []
  const kin = kinHere(life, f).filter(p => !list.some(m => m.kin === p.id))
  if (!kin.length) return list
  const taken = new Set(list.map(m => m.seat))
  return [...list, ...kin.map(p => kinMember(life, f, p, taken))]
}
export interface Staffer extends Member { title: string; pay: number; hours: number }
export const titleOf = (f: Firm, m: Member) => { const s = spot(m); return m.title ?? (s.place < 0 ? officeSeats(f)[s.rung]?.title ?? 'Head office' : rungTitle(f, s.rung, m.field)) }
/** Fills in the title and the pay, which move with the business and are never saved. */
export function dress(f: Firm, m: Member, table = payTable(f), office = officeSeats(f)): Staffer {
  const s = spot(m)
  const base = s.desk ? m.base ?? 60000 : s.place < 0 ? office[s.rung]?.pay ?? 90000 : table[s.rung].pay
  return { ...m, title: m.title ?? (s.place < 0 ? office[s.rung]?.title ?? 'Head office' : rungTitle(f, s.rung, m.field)), pay: round(base * m.over, 100), hours: s.place < 0 || m.from !== 'hired' ? 40 : table[s.rung].hours }
}
/** Everybody at one place, the one who runs it first. */
export function peopleAt(life: Life, f: Firm, place: number, only?: number): Staffer[] {
  const table = payTable(f), office = officeSeats(f)
  return peopleIn(life, f, place, named(life, f), table, office, only)
}
function peopleIn(life: Life, f: Firm, place: number, known: Member[], table: Rung[], office: Seat[], only?: number): Staffer[] {
  const out: Staffer[] = []
  const by = new Map(known.filter(m => spot(m).place === place).map(m => [m.seat, m]))
  const n = placeRungs(f, place)
  for (let r = n.length - 1; r >= 0; r--) if (only === undefined || only === r) for (let s = 0; s < n[r]; s++) {
    const seat = seatKey(place, r, s)
    out.push(dress(f, by.get(seat) ?? madeUp(life, f, seat), table, office))
  }
  return out
}
export function officePeople(life: Life, f: Firm): Staffer[] {
  const known = named(life, f)
  const table = payTable(f), office = officeSeats(f)
  return [...office.map((_, i) => { const seat = `hq.${i}.0`; return dress(f, known.find(m => m.seat === seat) ?? madeUp(life, f, seat), table, office) }), ...known.filter(m => spot(m).desk).map(m => dress(f, m, table, office))]
}
/** One rung across every place, best first. */
export function peopleOn(life: Life, f: Firm, r: number): Staffer[] {
  const known = named(life, f), table = payTable(f), office = officeSeats(f)
  const out: Staffer[] = []
  for (let p = 0; p < f.places; p++) out.push(...peopleIn(life, f, p, known, table, office, r))
  return out.sort((a, b) => b.perf - a.perf || a.id.localeCompare(b.id))
}
export function findStaffer(life: Life, f: Firm, id?: string): Staffer | null {
  if (!id) return null
  const m = named(life, f).find(x => x.id === id)
  if (m) return dress(f, m)
  if (!id.startsWith('g:')) return null
  const seat = id.split(':')[1]
  const g = madeUp(life, f, seat)
  const s = spot(g)
  const real = s.place < 0 ? s.rung < officeSeats(f).length : s.place < f.places && s.slot < (placeRungs(f, s.place)[s.rung] ?? 0)
  return real && g.id === id && !named(life, f).some(x => x.seat === seat) ? dress(f, g) : null
}
/** What each place is called, and how it is doing. The same every time you look. */
export function placeOf(life: Life, f: Firm, i: number) {
  const rng = new Rng(hash(`${life.seed}|${f.id}|place${i}`))
  const lead = topRung(f)
  const runs = placeRungs(f, i)[lead] ? peopleAt(life, f, i, lead)[0] : null
  const sales = round((salesOf(f) / f.places) * (0.86 + rng.next() * 0.28) * (1 + ((runs?.perf ?? life.career.perf) - 60) / 400), 1000)
  return { i, name: STAFF.places[i % STAFF.places.length] + (i >= STAFF.places.length ? ` ${Math.floor(i / STAFF.places.length) + 1}` : ''), runs, sales, staff: placeRungs(f, i).reduce((a, b) => a + b, 0) }
}
export const placeName = (i: number) => STAFF.places[i % STAFF.places.length] + (i >= STAFF.places.length ? ` ${Math.floor(i / STAFF.places.length) + 1}` : '')
export const whereOf = (m: Pick<Member, 'seat'>) => (atOffice(m) ? 'Head office' : placeName(spot(m).place))
/** What it would cost to lose somebody: the months a chair sits half empty. */
export const lossOf = (f: Firm, m: Staffer) => round(m.pay * (atOffice(m) || spot(m).rung === topRung(f) ? 0.9 : 0.4) * (0.6 + m.perf / 100), 500)

// ---- Moving up ----
/** Where a promotion would put them, and whose chair it is now. */
export function nextSeat(life: Life, f: Firm, m: Member): { seat: string; title: string; from: Staffer | null } | null {
  const s = spot(m)
  if (s.place < 0) return null
  const known = named(life, f)
  if (s.rung >= topRung(f)) {
    const seats = officeSeats(f)
    const i = [...seats.keys()].reverse().find(k => !known.some(x => x.seat === `hq.${k}.0`))
    return i === undefined ? null : { seat: `hq.${i}.0`, title: seats[i].title, from: officePeople(life, f)[i] }
  }
  // Their own place first, then the closest one with that job
  for (let r = s.rung + 1; r <= topRung(f); r++) {
    const order = Array.from({ length: f.places }, (_, i) => i).sort((a, b) => Math.abs(a - s.place) - Math.abs(b - s.place))
    for (const p of order) {
      const here = peopleAt(life, f, p, r).filter(x => !x.kin && !known.some(k => k.id === x.id)).sort((a, b) => a.perf - b.perf)[0]
      if (here) return { seat: here.seat, title: rungTitle(f, r, m.field), from: here }
    }
  }
  return null
}
export function promoteStanding(life: Life, f: Firm, m: Member): Standing {
  const next = nextSeat(life, f, m)
  return judge([atLeast('Performance', 55, m.perf, 0, whole, 'A talk or a year of practice helps.'), atLeast('Years here', 1, m.years, 0, whole), must('A step above', !!next, next ? next.title : 'Already as high as it goes', 'A bigger business has more steps.')])
}
/** People who could step up into a rung, best first. */
export function bench(life: Life, f: Firm, r: number, near?: number): Staffer[] {
  if (r < 1) return []
  const from = near === undefined ? peopleOn(life, f, r - 1) : [...peopleAt(life, f, near, r - 1), ...(f.places > 1 ? peopleAt(life, f, (near + 1) % f.places, r - 1) : [])]
  return from.filter(m => m.perf >= 60).sort((a, b) => b.perf + b.pot - a.perf - a.pot)
}
/** How many of these new places nobody is ready to run. Each one starts with a stranger in charge. */
export function shortHanded(life: Life, f: Firm, n: number): number {
  if (f.boss === 'you' && n < 3) return 0
  return Math.max(0, n - 1 - bench(life, f, topRung(f)).length)
}
/** How the people you put in place move a normal year, and what you pay them over the going rate. */
export function crewFx(f: Firm): { boost: number; extra: number } | undefined {
  if (!f.crew?.length) return undefined
  const C = STAFF.crew
  const bare = { ...f, crewFx: undefined }
  const table = payTable(bare), office = officeSeats(bare)
  let boost = 0, extra = 0
  for (const m of f.crew) {
    const s = spot(m)
    const lead = s.place < 0 || s.rung === topRung(f)
    boost += ((m.perf - 60) / 100) * (lead ? C.each : C.each / 4) / Math.sqrt(f.places)
    const base = s.desk ? m.base ?? 60000 : s.place < 0 ? office[s.rung]?.pay ?? 0 : table[s.rung].pay
    extra += base * (m.over - (s.desk ? 0 : 1))
  }
  return { boost: Math.round(clamp(boost, -C.boost, C.boost) * 10000) / 10000, extra: Math.round(extra) }
}

// ---- Bringing in somebody you worked with ----
/** The job their years fit. Somebody from a tax firm runs the books at a car dealership, not the sales floor. */
export function fitFor(f: Firm, c: Pick<Contact, 'careerId' | 'level' | 'pay'>): { rung: number | null; title: string; why: string; base: number } {
  const rungs = rungsOf(f)
  const id = STAFF.same[c.careerId] ?? c.careerId
  const on = rungs.map((x, r) => ({ r, c: x.c })).filter(x => x.c?.[0] === id)
  if (on.length) {
    const r = (on.filter(x => x.c![1] <= c.level).at(-1) ?? on[0]).r
    return { rung: r, title: rungTitle(f, r, kindStaff(f.careerId).fields?.[0]), why: 'The same line of work', base: payTable(f)[r].pay }
  }
  const group = careerById(c.careerId).group
  const desk = STAFF.desks[group]
  if (desk) return { rung: null, title: desk[0], why: desk[1], base: round(clamp(c.pay, 45000, 220000), 500) }
  return { rung: Math.min(1, topRung(f)), title: rungTitle(f, Math.min(1, topRung(f)), kindStaff(f.careerId).fields?.[0]), why: 'New to this kind of work, so they start low', base: payTable(f)[Math.min(1, topRung(f))].pay }
}
