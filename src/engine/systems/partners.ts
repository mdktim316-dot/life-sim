// Partners coming in and going out, and your own money at work inside a business.
import { FIRMS, PARTNERS as P, PEOPLE } from '../data'
import { allFirms, brandOf, firmOf, formOf, gearOf, loanOf, mineOf, profitOf, salesOf, viewAs, withFirm } from '../firms'
import { matePrice, mates, mateStanding, outPrice, putPlan, spendMost, spendStanding, termsOf, type Spend, type Terms } from '../partners'
import { missingLine } from '../req'
import { stream } from '../rng'
import type { Firm, Life, Owner } from '../types'
import { bump, clamp, money, say, tell, uid } from '../util'
import { monthlyPayment } from './loans'
import { recruit } from './contacts'
import { borrow, ledger, sync } from './firm'

const [L, K] = [P.lines, P.cards]
const put = (t: string, w: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? k).replace(/(^|[.] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
const pct = (n: number) => `${Math.round(n * 1000) / 10}%`
const near = (n: number) => Math.round(n * 10000) / 10000
const first = (o: { name: string }) => o.name.split(' ')[0]
const say3 = (o: Owner) => (o.pronoun === 'she' ? ['she', 'her'] : o.pronoun === 'he' ? ['he', 'his'] : ['they', 'their'])
/** The person behind an owner, when they are somebody in your life. */
const personOf = (life: Life, o: Owner) => life.people.find(p => p.id === o.id)

export function partnerIn(life: Life, who: string, share: number, runs: 'you' | 'both', out: Terms): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (!P.shares.includes(share) || !P.terms.some(t => t.id === out) || !P.roles.some(r => r.id === runs)) return 'Pick from the list.'
  const m = mates(life, f).find(x => x.id === who)
  const s = mateStanding(life, f, m, share)
  if (!m || s.status !== 'ready') return `${missingLine(s)}.`
  if (runs === 'both' && !m.works) return `${m.name} only wants to put money in.`
  const cost = matePrice(life, f, share)
  const p = life.people.find(x => x.id === who)
  if (p?.own) p.own.saved = Math.max(0, p.own.saved - cost)
  const theirs = near(mineOf(f) * share)
  const o: Owner = {
    id: m.id, name: m.name, share: theirs, kind: formOf(f).partner ?? 'member', put: cost, since: life.age, from: m.from, runs, want: m.want, mood: clamp(Math.round(m.rel), 40, 90), out, age: m.age, pronoun: m.pronoun, asked: life.turn,
    ...(runs === 'both' ? { lift: m.lift } : {}),
  }
  // Somebody you worked with who comes to work here leaves their job for it
  if (m.from === 'coworker' && runs === 'both') {
    const no = recruit(life, who, 'staff')
    if (no) return no
    const c = f.crew!.find(x => x.id === who)!
    c.share = theirs
  }
  f.owners = [...(f.owners ?? []), o]
  f.mine = near(mineOf(f) * (1 - share))
  // What they paid goes to work inside it
  f.fund += cost
  ledger(life, f).others -= cost
  sync(life)
  tell(life, 2, 'good', put(L.in, { name: m.name, put: money(cost), firm: f.name, share: pct(theirs) }))
  return null
}
/** They are out, and their part is yours or somebody else's. */
function leaves(f: Firm, o: Owner) {
  f.owners = f.owners!.filter(x => x !== o)
  if (!f.owners.length) delete f.owners
  const m = f.crew?.find(x => x.id === o.id)
  if (m) delete m.share
}
function payFor(life: Life, f: Firm, o: Owner, loan: boolean): string | null {
  const { price, down } = outPrice(life, f, o)
  const now = loan ? Math.max(down, 0) : price
  if (f.fund + life.money.cash < now) return `That takes ${money(now)}. You have ${money(f.fund + life.money.cash)}.`
  const book = ledger(life, f)
  const inside = Math.min(f.fund, now)
  f.fund -= inside
  life.money.cash -= now - inside
  book.putIn += now - inside
  if (price > now) borrow(life, price - now)
  book.others += price
  leaves(f, o)
  f.mine = near(mineOf(f) + o.share)
  if (f.mine > 0.995) delete f.mine
  sync(life)
  tell(life, 2, 'work', put(L.out, { name: o.name, firm: f.name, price: money(price), mine: pct(mineOf(f)) }))
  return null
}
const canLoan = (o: Owner) => termsOf(o).down < 1
export function partnerOut(life: Life, who: string): string | null {
  const f = firmOf(life)
  const o = f?.owners?.find(x => x.id === who)
  if (!f || !o) return 'They do not own any of it.'
  // A partnership with one partner is not one
  if (formOf(f).partner && f.owners!.filter(x => x.kind !== 'member').length === 1 && o.kind !== 'member') return `A ${formOf(f).name.toLowerCase()} needs a partner. Change what kind of business it is first.`
  const no = payFor(life, f, o, canLoan(o))
  if (no) return no
  const p = personOf(life, o)
  if (p) p.rel = clamp(p.rel + ((o.mood ?? 60) < 40 ? 2 : -4), 0, 100)
  return null
}

/** Your own money, put to work. */
export function putIn(life: Life, how: Spend, amount: number): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  const n = Math.round(Math.min(amount, spendMost(life, f, how)))
  if (!(n >= 1)) return how === 'loan' ? 'Nothing is owed.' : 'There is nothing to put in.'
  const s = spendStanding(life, f, how, n)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const plan = putPlan(f, how, n)
  const book = ledger(life, f)
  life.money.cash -= plan.yours
  book.putIn += plan.yours
  book.others -= plan.theirs
  f.put = { ...f.put, total: (f.put?.total ?? 0) + plan.yours }
  const S = P.spend
  const w = { amount: money(n), firm: f.name }
  let after = ''
  if (how === 'save') f.fund += n
  else if (how === 'loan') {
    const loan = loanOf(life)!
    loan.balance = Math.max(0, loan.balance - n)
    if (loan.balance < 1) life.money.loans = life.money.loans.filter(l => l !== loan)
    else loan.payment = Math.min(loan.payment, monthlyPayment(loan.balance, loan.rate, Math.max(1, loan.monthsLeft)))
  } else {
    if (how === 'fix') {
      const lift = (n * S.fix.back) / Math.max(1000, profitOf(f))
      f.base = Math.round(Math.max(f.base, Math.min(f.base * (1 + lift), f.first * (FIRMS.drift.most + 0.5))))
      f.gear = gearOf(f) + n
      book.built += n
      f.put.fix = life.turn
    } else {
      const size = clamp(n / Math.max(1, salesOf(f) * S.name.most), 0, 1)
      f.brand = clamp(brandOf(f) + S.name.brand * Math.sqrt(size), 0, 100)
      f.rep = clamp(f.rep + S.name.rep * Math.sqrt(size), 5, 98)
      book.bill += n
      f.put.name = life.turn
    }
    if (plan.theirs) after = ` ${put(L.match, { names: plan.who.length ? plan.who.map(first).join(' and ') : 'Your investors', amount: money(plan.theirs) })}`
    // Whoever does not pay their part owns a little less of it
    const cold = (f.owners ?? []).filter(o => !plan.who.includes(o))
    const worth = Math.max(plan.extra * 2, matePrice(life, f, 1) / mineOf(f))
    const part = cold.reduce((n, o) => n + o.share, 0)
    const cut = part ? clamp(plan.extra / worth / part, 0, 0.5) : 0
    if (cut > 0.0005) {
      let back = 0
      for (const o of cold) { const x = o.share * cut; o.share = near(o.share - x); back += x }
      f.mine = near(mineOf(f) + back)
      after += ` ${put(L.grew, { mine: pct(mineOf(f)) })}`
    }
  }
  sync(life)
  say(life, 'work', put(L[how], w) + after)
  return null
}

// ---- A year with partners ----
export function partnersYear(life: Life) {
  const cards: { f: Firm; o: Owner; what: 'ask' | 'retire' | 'divorce' | 'died' | 'leave'; run: number }[] = []
  for (const { job } of allFirms(life)) {
    const f = job.firm!
    const how = f.last?.how
    for (const o of f.owners ?? []) {
      if (o.age !== undefined) o.age++
      // Somebody who came in another way starts out content
      if (o.mood === undefined) Object.assign(o, { mood: P.mood.start, asked: life.turn, from: o.from ?? (personOf(life, o) ? 'family' : 'coworker') })
      const M = P.mood
      const against = (o.want === 'grow' && f.keep === 'home' && !f.opened) || (o.want === 'money' && f.keep === 'most') || (o.want === 'calm' && (f.staff === 'lean' || f.cover === 'none'))
      const p = personOf(life, o)
      const pull = p ? (p.rel - 60) * 0.05 : 0
      o.mood = clamp(Math.round(o.mood! + (how ? M[how] : 0) + (against ? M.against : M.with) * 0.7 + (o.runs === 'both' ? -1 : 0) + pull), 0, 96)
      const dead = p && !p.alive
      if (!dead && life.turn - (o.asked ?? 0) < P.card.gap) continue
      const rng = stream(life, `mate-${o.id}`)
      const what = dead ? 'died' as const : (o.age ?? 40) >= P.card.retire && rng.chance(0.35) ? 'retire' as const : o.mood < M.gone && rng.chance(0.5) || o.mood < M.low && rng.chance(P.card.low * 0.5) ? 'leave' as const
        : !p && o.from !== 'investor' && rng.chance(P.card.life * 0.4) ? 'divorce' as const : against && rng.chance(P.card.ask) ? 'ask' as const : null
      if (what) cards.push({ f, o, what, run: ['ask', 'divorce', 'retire', 'leave', 'died'].indexOf(what) })
    }
  }
  if (!cards.length || life.pending.some(p => p.kind === 'owner' || p.kind === 'staff')) return
  const { f, o, what } = cards.sort((a, b) => b.run - a.run)[0]
  o.asked = life.turn
  const [they, their] = say3(o)
  const W = P.wants[o.want ?? 'money']
  const at = viewAs(life, f.id) ?? life
  const { price, down } = outPrice(at, f, o)
  const t = termsOf(o)
  const w: Record<string, string> = { name: o.name, firm: f.name, they, They: they, their, own: they === 'they' ? 'own' : 'owns', share: pct(o.share), age: String(o.age ?? ''), price: money(price), down: money(down) }
  w.terms = put(K.terms[t.id as Terms], w)
  const cash = f.fund + life.money.cash
  const now = canLoan(o) ? down : price
  life.pending.push({
    id: uid(life, 'p'), kind: 'owner', title: put(K[what].title, w), text: what === 'ask' ? put(W.card, w) : put(K[what].text, w), data: { firm: f.id, who: o.id, what },
    options: what === 'ask' ? [{ id: 'yes', label: W.yes }, { id: 'no', label: put(W.no, { name: first(o) }) }] : [
      { id: 'buy', label: canLoan(o) ? put(K.buyLoan, w) : put(K.buy, w), detail: `You would own ${pct(mineOf(f) + o.share)}`, ...(cash < now ? { disabled: K.short } : {}) },
      { id: 'sell', label: K.sell, detail: K.sellNote },
    ],
  })
}
export function resolveOwner(life: Life, option: string, data: Record<string, unknown>) {
  withFirm(life, String(data.firm), () => {
    const f = firmOf(life)
    const o = f?.owners?.find(x => x.id === data.who)
    if (!f || !o) return null
    const w = { name: first(o), firm: f.name, their: say3(o)[1], share: pct(o.share) }
    if (data.what === 'ask') {
      const yes = option === 'yes'
      o.mood = clamp((o.mood ?? 60) + (yes ? 14 : -12), 0, 96)
      const p = personOf(life, o)
      if (p) p.rel = clamp(p.rel + (yes ? 3 : -4), 0, 100)
      if (yes) {
        if (o.want === 'grow') f.keep = 'most'
        else if (o.want === 'money') f.keep = 'home'
        else { if (f.staff === 'lean') f.staff = 'right'; if (f.cover === 'none') f.cover = 'basic' }
        sync(life)
      }
      say(life, 'choice', put(yes ? L.yes : L.no, w))
      return null
    }
    // A handshake that goes to lawyers is something people hear about
    if (o.out === 'shake' && data.what !== 'died') f.rep = clamp(f.rep - 4, 5, 98)
    if (option === 'buy' && !payFor(life, f, o, canLoan(o))) return null
    const id = uid(life, 'inv')
    const pronoun = stream(life, 'buyer').pick(['she', 'he'] as const)
    const i = f.owners!.indexOf(o)
    const m = f.crew?.find(x => x.id === o.id)
    if (m) delete m.share
    // A partnership has to keep somebody who signs, so the new one is a member anywhere else
    f.owners![i] = { id, name: `${stream(life, 'buyer', 1).pick(PEOPLE.first[pronoun])} ${stream(life, 'buyer', 2).pick(PEOPLE.last)}`, pronoun, share: o.share, kind: o.kind, put: o.put, since: life.age, from: 'investor', runs: 'you', want: 'money', mood: P.mood.start, out: 'fair', age: 50, asked: life.turn }
    if (data.what === 'leave' && o.runs === 'both') { f.rep = clamp(f.rep - 5, 5, 98); say(life, 'bad', put(L.rival, w)) }
    say(life, 'work', put(L.sold, w))
    bump(life, 'stress', 2)
    sync(life)
    return null
  })
}
/** A business that goes under takes your partner's money too, and they remember. */
export function lostPartners(life: Life, f: Firm, bill: number) {
  for (const o of f.owners ?? []) {
    const who = personOf(life, o) ?? life.contacts.find(c => c.id === o.id)
    if (!who || o.put <= 0) continue
    who.rel = clamp(who.rel + bill, 0, 100)
    say(life, 'people', put(L.closed, { name: first(o), firm: f.name }))
  }
}
