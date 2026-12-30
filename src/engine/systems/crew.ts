// What you do with the people in your business, and the one thing a year they need from you.
import { STAFF } from '../data'
import { atOffice, bench, findStaffer, freeSeat, lossOf, madeUp, named, nextSeat, officePeople, peopleAt, placeName, placeOf, promoteStanding, rungTitle, spot, titleOf, topRung, whereOf, type Staffer } from '../crew'
import { allFirms, firmOf, kindOf, mineOf, withFirm } from '../firms'
import { missingLine } from '../req'
import { stream, type Rng } from '../rng'
import type { Firm, Life, Member, Person } from '../types'
import { bump, clamp, fillIn, fresh, inline, lerp, money, round, say, tell, uid, withArticle } from '../util'
import { rivalFor } from '../world'
import { backToContact } from './contacts'
import { sync } from './firm'
import { firstName, them } from './people'

const L = STAFF.lines, K = STAFF.cards, Y = STAFF.years
const put = fillIn
const rivalOf = (life: Life, f: Firm) => (f.rival = rivalFor(life, f, kindOf(f.careerId).place))
export const spell = (n: number) => (n < 1 ? 'first year' : `${n} year${n === 1 ? '' : 's'}`)
const kinOf = (life: Life, m: Member): Person | undefined => (m.kin ? life.people.find(p => p.id === m.kin) : undefined)
const words = (m: Member) => { const [they, them_, their] = them(m); return { name: m.name, they, them: them_, their, They: they, are: they === 'they' ? 'are' : 'is' } }

/** From here on they live in the save: their raises, their story and what they think of you. */
function keep(life: Life, f: Firm, s: Staffer | Member): Member {
  const old = f.crew?.find(m => m.id === s.id)
  if (old) return old
  const { title, pay: _, hours: __, ...rest } = s as Staffer
  const m: Member = { ...rest, id: s.id.startsWith('g:') ? uid(life, 'm') : s.id }
  if (spot(m).desk) m.title = title
  f.crew = [...(f.crew ?? []), m]
  return m
}
/** Whoever sits there is gone, and the next person in that chair is somebody new. */
function empty(f: Firm, seat: string) {
  f.turned = Object.fromEntries([...Object.entries(f.turned ?? {}).filter(([k]) => k !== seat), [seat, { n: (f.turned?.[seat]?.n ?? 0) + 1, at: f.years }]].slice(-STAFF.crew.most))
}
function out(f: Firm, m: Member) {
  f.crew = (f.crew ?? []).filter(x => x !== m && x.id !== m.id)
  if (!spot(m).desk) empty(f, m.seat)
}
/** Kids who work for you have a page of their own, and it has to say the same. */
export function tellKin(life: Life, f: Firm) {
  for (const p of life.people) {
    if (!p.kid?.firm || p.kid.firm.owns || p.kid.firm.at !== f.name || !p.work) continue
    const m = named(life, f).find(x => x.kin === p.id)
    const s = m && findStaffer(life, f, m.id)
    if (s) p.work = { careerId: f.careerId, level: 0, pay: s.pay, title: `${s.title} at ${f.name}` }
  }
}
function done(life: Life, f: Firm) { sync(life); tellKin(life, f) }

export function moveUp(life: Life, f: Firm, m: Member): { title: string; old?: string } | null {
  const next = nextSeat(life, f, m)
  if (!next) return null
  // Somebody better was standing next to them
  const s = spot(m)
  const other = m.kin && s.place >= 0 ? peopleAt(life, f, s.place, s.rung).filter(x => x.id !== m.id && x.perf > m.perf + 8).sort((a, b) => b.perf - a.perf)[0] : undefined
  const was = titleOf(f, m)
  if (f.crew?.some(x => x.seat === next.seat)) return null
  empty(f, m.seat)
  ;(m.steps ??= []).push({ title: was, at: f.name, age: m.age })
  m.steps = m.steps.slice(-6)
  m.seat = next.seat
  delete m.title
  delete m.base
  m.years = 0
  m.over = 1
  m.happy = clamp(m.happy + 16, 0, 98)
  // The new job is harder. Somebody with room to grow gets there, and somebody without it does not
  m.perf = clamp(Math.round(lerp(m.perf - 8, m.pot, 0.45)), 20, 97)
  if (m.from === 'hired') m.from = 'up'
  delete m.passed
  done(life, f)
  if (other) {
    f.rep = clamp(f.rep - 1.5, 5, 98)
    say(life, 'work', put(L.kinOver, { other: other.name, name: firstName(m), place: placeName(s.place) }))
    const x = keep(life, f, other)
    x.happy = clamp(x.happy - 30, 0, 98)
    x.passed = (x.passed ?? 0) + 2
  }
  return { title: titleOf(f, m), old: next.from?.name }
}
/** Somebody who works for you gives notice, because an event says so. */
export function staffGoes(life: Life, who: string) {
  const f = firmOf(life)
  const s = f && findStaffer(life, f, who)
  if (!f || !s || s.kin || s.share) return
  if (s.from === 'coworker' || s.years >= 2) backToContact(life, f, s)
  out(f, s)
  done(life, f)
}
export function staffAct(life: Life, act: 'raise' | 'promote' | 'move' | 'talk' | 'letgo', who: string): string | null {
  const f = firmOf(life)
  const s = f && findStaffer(life, f, who)
  if (!f || !s) return 'They do not work for you anymore.'
  const kin = kinOf(life, s)
  if (act === 'promote') {
    const st = promoteStanding(life, f, s)
    if (st.status !== 'ready') return `${missingLine(st)}.`
    const r = moveUp(life, f, keep(life, f, s))
    if (!r) return 'There is no chair above that one right now.'
    tell(life, 3, 'work', put(r.old ? L.promote : L.promoteNew, { name: s.name, title: inline(r.title), old: r.old ?? '' }))
    if (kin) kin.rel = clamp(kin.rel + 4, 0, 100)
    return null
  }
  if (act === 'letgo') {
    if (s.share) return `${firstName(s)} owns part of it. You would have to buy that back first.`
    if (kin) {
      const k = kin.kid!
      f.crew = (f.crew ?? []).filter(m => m.kin !== kin.id)
      empty(f, s.seat)
      kin.rel = clamp(kin.rel + STAFF.letgo.kin, 0, 100)
      const before = k.firm!.before
      delete k.firm
      kin.work = before
      if (!before) kin.was = { careerId: 'office', level: 0, pay: 45000 }
      tell(life, 2, 'bad', put(L.kinGo, { name: firstName(s) }))
    } else {
      say(life, 'work', put(s.years < 1 ? L.letgoShort : L.letgo, { ...words(s), years: spell(s.years) }))
      if (s.from === 'coworker' || s.years >= 2) backToContact(life, f, s)
      out(f, s)
    }
    f.rep = clamp(f.rep + STAFF.letgo.rep, 5, 98)
    done(life, f)
    return null
  }
  const m = keep(life, f, s)
  if (act === 'raise') {
    if (m.over >= STAFF.raise.most) return `${firstName(m)} already makes far more than the job pays.`
    m.over = Math.round(m.over * (1 + STAFF.raise.by) * 1000) / 1000
    m.happy = clamp(m.happy + STAFF.raise.happy, 0, 98)
    done(life, f)
    say(life, 'work', put(L.raise, { name: m.name, pay: money(findStaffer(life, f, m.id)!.pay) }))
    return null
  }
  if (act === 'talk') {
    if (m.talked === life.turn) return `You already sat down with ${firstName(m)} this year.`
    m.talked = life.turn
    m.happy = clamp(m.happy + STAFF.talk.happy, 0, 98)
    m.perf = clamp(m.perf + (m.perf < m.pot ? STAFF.talk.perf : 1), 0, 98)
    done(life, f)
    say(life, 'work', put(fresh(life, stream(life, `talk-${m.id}`), L.talk), { name: firstName(m) }))
    return null
  }
  const at = spot(m)
  if (at.place < 0 || f.places < 2) return at.place < 0 ? 'Head office works out of one place.' : 'There is only one place.'
  // The place that needs them most: the weakest one with that job
  const taken = new Set(named(life, f).map(x => x.seat))
  const to = Array.from({ length: Math.min(f.places, 40) }, (_, i) => i).filter(i => i !== at.place).flatMap(i => peopleAt(life, f, i, at.rung).filter(x => !taken.has(x.seat))).sort((a, b) => a.perf - b.perf)[0]
  if (!to) return 'No other place has that job open.'
  empty(f, m.seat)
  m.seat = to.seat
  m.happy = clamp(m.happy - 2, 0, 98)
  done(life, f)
  say(life, 'work', put(L.move, { name: m.name, place: whereOf(m) }))
  return null
}
export function setHands(life: Life, on: boolean): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (on) f.hands = true
  else delete f.hands
  say(life, 'choice', on ? L.handsOn : L.handsOff)
  return null
}

// ---- The year ----
/** Everybody you know by name gets a year older. The rest take care of themselves. */
export function crewYear(life: Life) {
  for (const { job } of allFirms(life)) withFirm(life, job.firm!.id, () => oneYear(life, firmOf(life)!))
  const cards = allFirms(life).map(o => o.job.firm!).filter(f => f.years >= 2)
  if (!cards.length || life.pending.some(p => p.kind === 'staff')) return
  const rng = stream(life, 'staffcard')
  if (!rng.chance(Y.odds)) return
  const f = rng.weighted(cards, x => Math.sqrt(x.places))
  withFirm(life, f.id, () => { const g = firmOf(life)!; if (rng.chance(Y.offer) || !upCard(life, g, rng)) offerCard(life, g, rng) })
}
function oneYear(life: Life, f: Firm) {
  // Family from an older save get their chair for good
  for (const m of named(life, f)) if (m.kin) keep(life, f, m)
  const rng = stream(life, `crew-${f.id}`)
  for (const m of [...(f.crew ?? [])]) {
    const kin = kinOf(life, m)
    if (m.kin && (!kin?.kid?.firm || kin.kid.firm.owns || kin.kid.firm.at !== f.name)) { out(f, m); continue }
    m.age = kin ? kin.age : m.age + 1
    m.years++
    m.perf = clamp(Math.round(lerp(m.perf, m.pot, Y.drift) + rng.normal((m.happy - 55) / 20, 3)), 15, 98)
    m.happy = clamp(Math.round(m.happy + rng.normal((m.over - 1) * 12 + (f.staff === 'lean' ? -3 : f.staff === 'extra' ? 2 : 0), 5)), 5, 98)
    const s = spot(m)
    if (m.perf >= Y.star && s.place >= 0 && s.rung < topRung(f) && m.years >= 2) {
      m.passed = (m.passed ?? 0) + 1
      if (m.passed > 2) m.happy = clamp(m.happy - Y.sour, 0, 98)
    }
    if (m.kin || m.share) continue
    const [gone, line] = m.age >= 67 ? [true, L.retired] : m.happy < Y.leave && rng.chance(0.6) ? [true, (m.passed ?? 0) >= Y.passed ? L.passed : fresh(life, rng, L.gone)] : [false, '']
    if (!gone) continue
    say(life, 'work', put(line, { name: m.name, firm: f.name, rival: rivalOf(life, f) }))
    if (m.age < 67 && (m.from === 'coworker' || m.years >= 3 || (m.passed ?? 0) > 1)) backToContact(life, f, m, line === L.passed ? rivalOf(life, f) : undefined)
    out(f, m)
  }
  // Only so many people fit in one head. The least remarkable go back to being faces
  const C = STAFF.crew.most
  if (f.crew && f.crew.length > C) f.crew = [...f.crew].sort((a, b) => weight(b) - weight(a)).slice(0, C)
  if (f.crew && !f.crew.length) delete f.crew
  // Places closed or crews were cut, so some chairs are gone
  for (const m of f.crew ?? []) if (spot(m).place >= f.places) {
    m.seat = freeSeat(f, spot(m).rung, new Set(named(life, f).map(x => x.seat)))
    if (spot(m).desk) Object.assign(m, { base: 52000, title: L.between })
  }
  if (f.places >= 2) quietMoves(life, f, rng)
  done(life, f)
}
const weight = (m: Member) => (m.kin || m.share ? 1000 : 0) + (m.from === 'coworker' ? 300 : 0) + (atOffice(m) ? 200 : spot(m).rung * 40) + Math.abs(m.perf - 60)
/** With managers in charge of it, the right people move up without a card. */
function quietMoves(life: Life, f: Firm, rng: Rng) {
  if (!f.hands || f.boss === 'you') return
  const p = rng.int(0, f.places - 1)
  const best = bench(life, f, topRung(f), p).find(x => !x.kin)
  if (!best || best.perf < 68 || !nextSeat(life, f, best)) return
  const m = keep(life, f, best)
  const r = moveUp(life, f, m)
  if (r) say(life, 'work', put(L.hands, { name: m.name, title: inline(r.title), place: whereOf(m) }))
}
/** A chair opens, and the people who run it have somebody in mind. */
function upCard(life: Life, f: Firm, rng: Rng): boolean {
  if (f.hands && f.boss !== 'you') return false
  const top = topRung(f)
  const r = top > 1 && rng.chance(0.3) ? top - 1 : top
  const places = Array.from({ length: f.places }, (_, i) => i)
  const start = rng.int(0, f.places - 1)
  const known = new Set(named(life, f).map(m => m.id))
  for (const p of [...places.slice(start), ...places.slice(0, start)].slice(0, 24)) {
    const old = peopleAt(life, f, p, r).find(x => !known.has(x.id))
    const list = old ? bench(life, f, r, p) : []
    if (!old || !list.length) continue
    const [pick] = list
    const kin = [...list, ...peopleAt(life, f, p, r - 1)].find(m => m.kin && m.id !== pick.id)
    const others = [...(kin ? [kin] : []), ...list.slice(1).filter(m => m.id !== kin?.id)].slice(0, 2)
    const boss = r < top ? peopleAt(life, f, p, top)[0]?.name : officePeople(life, f)[0]?.name
    const w = { name: pick.name, old: old.name, place: placeName(p), firm: f.name, a: withArticle(rungTitle(f, r, pick.field)), boss: boss ?? 'The crew', years: `${spell(pick.years)} in`, perf: String(pick.perf), other: others[0]?.name ?? '' }
    const risk = (pick.passed ?? 0) > 1 || pick.happy < 45 ? K.up.risk.waiting : others.length ? K.up.risk.fine : K.up.risk.ready
    life.pending.push({
      id: uid(life, 'p'), kind: 'staff', title: put(fresh(life, rng, K.up.title), w), text: put(put(K.up.text, { ...w, risk: put(risk, w) }), w),
      options: [{ id: `up:${pick.id}`, label: put(K.up.yes, w), detail: put(K.up.otherNote, { perf: String(pick.perf), years: spell(pick.years) }) }, ...others.map(m => ({ id: `up:${m.id}`, label: put(K.up.other, { name: m.name }), detail: m.kin ? put(K.up.kin, { perf: String(m.perf) }) : put(K.up.otherNote, { perf: String(m.perf), years: spell(m.years) }) })), { id: 'hold', label: K.up.no, detail: K.up.noNote }],
      data: { firm: f.id, what: 'up', seat: old.seat, pick: pick.id, who: pick.id },
    })
    return true
  }
  return false
}
/** Somebody else noticed one of your best. It is always a person you can look up. */
function offerCard(life: Life, f: Firm, rng: Rng): boolean {
  const top = topRung(f)
  const at = rng.int(0, f.places - 1)
  const near = [at, (at + 1) % f.places, (at + 2) % f.places].filter((x, i, a) => a.indexOf(x) === i)
  const pool = [...near.flatMap(p => [top, top - 1].filter(r => r >= 0).flatMap(r => peopleAt(life, f, p, r))), ...(f.boss === 'office' ? officePeople(life, f) : [])].filter(m => !m.kin && !m.share && m.perf >= Y.star)
  if (!pool.length) return false
  const m = pool.sort((a, b) => b.perf - a.perf)[Math.min(pool.length - 1, rng.int(0, 1))]
  const s = spot(m)
  const bid = round(m.pay * rng.range(Y.bid[0], Y.bid[1]), 500)
  const beat = round(bid * Y.beat, 500)
  const next = s.place >= 0 ? bench(life, f, s.rung, s.place).find(x => x.id !== m.id) : undefined
  const up = nextSeat(life, f, m)
  const rival = rivalOf(life, f)
  const share = `${Math.round(Y.share * 100)}%`
  const w = { ...words(m), rival, firm: f.name, bid: money(bid), title: withArticle(m.title), place: whereOf(m), years: spell(m.years), perf: String(m.perf), pay: money(m.pay), loss: money(lossOf(f, m)), earns: s.place >= 0 ? put(K.offer.earns, { place: placeName(s.place), sales: money(placeOf(life, f, s.place).sales) }) : '', next: next ? put(K.offer.next, { name: next.name }) : K.offer.none }
  life.pending.push({
    id: uid(life, 'p'), kind: 'staff', title: put(fresh(life, rng, K.offer.title), w), text: put(K.offer.text, w),
    options: [{ id: 'match', label: K.offer.match, detail: put(K.offer.matchNote, { bid: money(bid) }) }, { id: 'beat', label: K.offer.beat, detail: put(K.offer.beatNote, { bid: money(beat) }) },
      up && m.years >= 1 ? { id: 'rise', label: put(K.offer.up, w), detail: up.title } : { id: 'share', label: put(K.offer.share, { share }), detail: K.offer.shareNote, ...(f.form === 'gp' || mineOf(f) < 0.5 ? { disabled: 'Not with how it is owned now' } : {}) },
      { id: 'go', label: put(K.offer.go, w), detail: K.offer.goNote }],
    data: { firm: f.id, what: 'offer', who: m.id, bid, beat, rival, next: next?.id ?? '' },
  })
  return true
}
export const resolveStaff = (life: Life, option: string, data: Record<string, unknown>) => withFirm(life, data.firm as string | undefined, () => settle(life, option, data))
function settle(life: Life, option: string, data: Record<string, unknown>) {
  const f = firmOf(life)
  if (!f || f.id !== data.firm) return
  const s = findStaffer(life, f, option.startsWith('up:') ? option.slice(3) : String(data.who))
  if (!s) return
  const name = s.name
  if (data.what === 'up') {
    const pick = findStaffer(life, f, String(data.pick))
    if (option === 'hold') {
      f.rep = clamp(f.rep - 1, 5, 98)
      const m = keep(life, f, s)
      m.happy = clamp(m.happy - 12, 0, 98)
      m.passed = (m.passed ?? 0) + 1
      say(life, 'choice', put(K.up.held, { name }))
      return done(life, f)
    }
    // The chair on the card is the one they take
    const m = keep(life, f, s)
    const seat = String(data.seat)
    const was = titleOf(f, m)
    const better = pick && pick.id !== s.id && pick.perf > s.perf + 8 ? pick : null
    empty(f, m.seat)
    ;(m.steps ??= []).push({ title: was, at: f.name, age: m.age })
    Object.assign(m, { seat, years: 0, over: 1, happy: clamp(m.happy + 16, 0, 98), perf: clamp(Math.round(lerp(m.perf - 8, m.pot, 0.45)), 20, 97), from: m.from === 'hired' ? 'up' : m.from })
    delete m.passed
    done(life, f)
    tell(life, 3, 'work', put(K.up.done, { name, title: inline(titleOf(f, m)), place: whereOf(m) }))
    if (better) {
      const b = keep(life, f, better)
      b.happy = clamp(b.happy - (m.kin ? 30 : 14), 0, 98)
      b.passed = (b.passed ?? 0) + 1
      if (m.kin) {
        f.rep = clamp(f.rep - 1.5, 5, 98)
        say(life, 'work', put(L.kinOver, { other: b.name, name: firstName(m), place: placeName(spot(m).place) }))
      }
    }
    return
  }
  const base = s.pay / s.over
  if (option === 'go') {
    const next = findStaffer(life, f, String(data.next))
    say(life, 'work', put(next ? K.offer.leftNext : K.offer.left, { name, rival: String(data.rival), next: next?.name ?? '' }))
    f.rep = clamp(f.rep - 2, 5, 98)
    f.fund = Math.max(0, f.fund - Math.round(lossOf(f, s) / 2))
    const seat = s.seat
    backToContact(life, f, s, String(data.rival))
    out(f, s)
    if (next && !f.crew?.some(m => m.seat === seat)) {
      const m = keep(life, f, next)
      empty(f, m.seat)
      ;(m.steps ??= []).push({ title: next.title, at: f.name, age: m.age })
      Object.assign(m, { seat, years: 0, over: 1, happy: clamp(m.happy + 14, 0, 98), from: m.from === 'hired' ? 'up' : m.from })
    }
    return done(life, f)
  }
  const m = keep(life, f, s)
  if (option === 'match' && m.happy < 30 && stream(life, 'match').chance(0.5)) {
    say(life, 'bad', put(K.offer.no, { name, rival: String(data.rival) }))
    backToContact(life, f, m, String(data.rival))
    out(f, m)
    return done(life, f)
  }
  if (option === 'rise') {
    const r = moveUp(life, f, m)
    say(life, 'good', put(K.offer.upped, { name, title: withArticle(r?.title ?? titleOf(f, m)) }))
  } else if (option === 'share') {
    m.share = Y.share
    m.happy = clamp(m.happy + 25, 0, 98)
    f.owners = [...(f.owners ?? []), { id: m.id, name, share: Math.round(mineOf(f) * Y.share * 1000) / 1000, kind: 'member', put: 0, since: life.age }]
    f.mine = Math.round(mineOf(f) * (1 - Y.share) * 1000) / 1000
    say(life, 'good', put(K.offer.shared, { name, share: `${Math.round(Y.share * 100)}%`, firm: f.name }))
  } else {
    m.over = Math.round((Number(option === 'beat' ? data.beat : data.bid) / base) * 1000) / 1000
    m.happy = clamp(m.happy + (option === 'beat' ? 18 : 6), 0, 98)
    say(life, 'work', put(K.offer.stayed, { name, pay: money(Number(option === 'beat' ? data.beat : data.bid)) }))
  }
  bump(life, 'stress', 1)
  done(life, f)
}
/** Somebody real for a story about your staff: whoever runs your best place, or the first person on the floor. */
export function starOf(life: Life, f: Firm): Staffer {
  const lead = Array.from({ length: Math.min(f.places, 12) }, (_, i) => peopleAt(life, f, i)[0]).sort((a, b) => b.perf - a.perf)[0]
  return lead ?? { ...madeUp(life, f, '0.0.0'), title: rungTitle(f, 0), pay: 0, hours: 40 }
}
