// Writes a mid-life save for the current SAVE_VERSION into tests/fixtures. Refuses to touch one that exists.
import { existsSync, writeFileSync } from 'node:fs'
import { SAVE_VERSION, newLife, step, type Action } from '../src/engine'
import { listings } from '../src/engine/systems/dealers'
import { homeListings } from '../src/engine/systems/homes'
import { around } from '../src/engine/systems/love'
import { kidsOf, mateOf } from '../src/engine/systems/people'
import { pack } from '../src/save/format'
import { playSport } from '../sim/sports'
import { babySetup, nextAction } from '../tests/helpers'

const file = `tests/fixtures/save-v${SAVE_VERSION}.json`
if (existsSync(file)) throw new Error(`${file} already exists. Old fixtures are never rewritten.`)
let life = newLife(babySetup(), 2024)
const act = (a: Action) => { life = step(life, a).state }
/** A partner, a wedding and kids, so the save covers a family too. */
const love = () => {
  const mate = mateOf(life)
  if (!mate) for (const p of around(life)) act({ t: 'askOut', who: p.id })
  else if (mate.role === 'partner') act({ t: 'propose', ring: 'none' })
  else if (mate.role === 'fiance') act({ t: 'wed', wedding: 'court' })
  else act({ t: 'hopes', value: kidsOf(life).length < 2 ? 'yes' : 'no' })
  if (mate) for (const id of ['time', 'call']) act({ t: 'with', id, who: mate.id })
}
// A pro in the middle of a contract, so the save covers one of those
if (process.argv[2] === 'pro') {
  let hit: typeof life | null = null
  playSport(39, 'football', false, 'max', 27, l => { if (!hit && l.sport.pro?.at === 'team' && l.sport.pro.seasons >= 3 && !l.pending.length) hit = structuredClone(l) }, 'loose')
  if (!hit) throw new Error('No pro in that life')
  life = hit
}
while (life.age < 45 && !life.dead && process.argv[2] !== 'pro') {
  if (!life.pending.length && life.age >= 23) love()
  if (!life.pending.length && life.age >= 24) {
    // Own as many kinds of things as this life can afford, so the save covers them
    if (!life.garage.length) for (const l of listings(life, 'budget').sort((a, b) => a.price - b.price).slice(0, 3)) if (!life.garage.length) act({ t: 'buyCar', listing: l.id, pay: 'loan', down: 1000, months: 60, tradeIn: null })
    if (life.homes.length < 2) for (const l of homeListings(life, 'starter').sort((a, b) => a.price - b.price).slice(0, 3)) if (life.homes.length < 2) act({ t: 'buyHome', listing: l.id, pay: 'loan', down: l.price * (life.homes.length ? 0.2 : 0.05), years: 30, use: life.homes.length ? 'rent' : 'live' })
    if (life.homes.length && life.age % 6 === 0) act({ t: 'renovate', homeId: life.homes[0].id, work: 'yard' })
  }
  // School teams, so the save covers seasons too
  if (!life.pending.length && life.edu.k12 && life.age >= 15) for (const a of [{ t: 'tryout', sport: 'basketball', pos: 'SF' }, { t: 'teamWork', value: 'coast' }] as Action[]) act(a)
  // A business, run for a while, so the save covers one of those too
  const firm = life.career.job?.firm
  if (!life.pending.length && life.age >= 33 && !firm) act({ t: 'startCareer', careerId: 'cleaning' })
  if (!life.pending.length && firm) for (const a of [{ t: 'effort', value: 'high' }, { t: 'firmStaff', value: 'extra' }, { t: 'firmKeep', value: 'some' }, { t: 'grow', n: 1, pay: 'loan' }, { t: 'grow', n: 1, pay: 'cash' }] as Action[]) act(a)
  // And a second one under a parent company, with money sent between them
  if (!life.pending.length && firm && life.age >= 38 && !life.firms.length) { life.money.cash = Math.max(life.money.cash, 60000); act({ t: 'startCareer', careerId: 'landscaping', keep: true, holding: 'Family Holdings' }) }
  if (!life.pending.length && firm && life.holding && firm.fund > 100) act({ t: 'firmMove', from: firm.id, to: 'holding', amount: 100 })
  act(nextAction(life))
}
writeFileSync(file, pack(life))
console.log(`Wrote ${file}: ${life.first} ${life.last}, ${life.age}, ${life.garage.length} cars, ${life.homes.length} homes, ${life.money.loans.length} loans, ${life.people.map(p => p.role).join(' ')}`)
