import { useState } from 'react'
import type { Life } from '../../engine'
import { cityById } from '../../engine/data'
import { commute, conditionWord, moveInCost, rentals, rentalStanding, safetyWord, where, type Rental } from '../../engine/systems/rentals'
import { backStanding, couches, mustLeave } from '../../engine/systems/nest'
import { firstName, roleName } from '../../engine/systems/people'
import { parentsOf } from '../../engine/util'
import { FreeAfter } from '../Budget'
import { Bar, Needs, Page, Row, Section, Sheet } from '../parts'
import { money } from '../format'
import { act, open } from '../store'

const tone = (n: number) => (n < 40 ? 'bad' : n < 58 ? 'meh' : 'good')
const trip = (m: number) => (m > 46 ? 'bad' : m > 33 ? 'meh' : 'good')
/** The three things you are really choosing between, in the same order everywhere. */
export function Tradeoffs({ p }: { p: { safety: number; commute: number; condition: number; mates?: number } }) {
  return (
    <span className="trade">
      <i className={tone(p.safety)}>{safetyWord(p.safety)}</i>
      <i className={trip(p.commute)}>{p.commute} min to work</i>
      <i className={tone(p.condition)}>{conditionWord(p.condition)}</i>
      {!!p.mates && <i>{p.mates === 1 ? '1 roommate' : `${p.mates} roommates`}</i>}
    </span>
  )
}
/** This year's apartments. Every one gives something up, and the listing hints at what. */
export function RentScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<Rental | null>(null)
  const list = rentals(life)
  const s = pick && rentalStanding(life, pick)
  return (
    <Page title="Apartments" aside={`${money(life.money.cash)} cash`}>
      <p className="note pad">{cityById(life.city).name}. Cheap ones usually give something up: the block, the trip to work or the building. Read what the listing does not say.</p>
      <div className="rents">{list.map(r => {
        const mine = life.place?.id === r.id
        const ready = rentalStanding(life, r).status === 'ready'
        return (
          <button key={r.id} disabled={mine} onClick={() => setPick(r)}>
            <span className="top2"><b>{r.sizeName}</b><strong>{money(r.rent)}<small> a month</small></strong></span>
            <small>{r.hood}{mine ? '. You live here' : ready ? '' : '. Out of reach for now'}</small>
            <Tradeoffs p={r} />
            <q>{r.hints[0]}</q>
          </button>
        )
      })}</div>
      {pick && s && <Sheet title={`${pick.sizeName} in ${pick.hood}`} onClose={() => setPick(null)} foot={<button className="go" onClick={() => { const id = pick.id; setPick(null); act({ t: 'rent', id }) }}>{s.status === 'ready' ? `Sign for ${money(moveInCost(life, pick))}` : 'Apply anyway'}</button>}>
        {pick.hints.map(h => <p key={h} className="hint">{h}</p>)}
        <Section title="What you get">
          <div className="meter wide"><span>Block</span><Bar value={pick.safety} tone={pick.safety < 40 ? 'low' : 'own'} /><b>{safetyWord(pick.safety)}</b></div>
          <div className="meter wide"><span>Building</span><Bar value={pick.condition} tone={pick.condition < 45 ? 'low' : 'own'} /><b>{conditionWord(pick.condition)}</b></div>
          <Row label="Trip to work" note={pick.commute > 46 ? 'That eats free hours, energy and evenings at home' : undefined} value={`${pick.commute} min each way`} tone={pick.commute > 46 ? 'bad' : undefined} />
          {pick.mates > 0 && <Row label="Roommates" value={pick.mates} />}
        </Section>
        <Section title="What it costs">
          <Row label="Rent" value={`${money(pick.rent)} a month`} />
          <Row label="To move in" note={'voucher' in life.memory.flags ? 'The housing program pays the first month and the deposit' : 'First month and a deposit. You have ' + money(life.money.cash)} value={money(moveInCost(life, pick))} />
          {s.status === 'ready' && <FreeAfter life={life} action={{ t: 'rent', id: pick.id }} />}
        </Section>
        <Needs s={s} />
      </Sheet>}
    </Page>
  )
}

/** Where you sleep now, what it is like, and what it takes to change it. */
export function WhereNow({ life }: { life: Life }) {
  const p = life.place
  const by = mustLeave(life)
  const names = { room: 'A room in a house', share: 'Half of a two-bedroom', studio: 'A studio', one: 'A one-bedroom', two: 'A two-bedroom', couch: 'A couch', shelter: 'A bed at the shelter', car: 'Your car' } as Record<string, string>
  const host = p?.who ? life.people.find(x => x.id === p.who) : undefined
  const w = where(life)
  if (life.housing === 'homeless' || life.housing === 'couch') {
    const need = moveInCost(life, rentals(life)[0])
    const share = Math.min(100, (life.money.cash / Math.max(1, need)) * 100)
    return (
      <div className="wherenow rough">
        <b>{life.housing === 'couch' && host ? `${firstName(host)}'s couch` : names[p?.size ?? 'shelter']}</b>
        <small>{life.housing === 'couch' ? 'Yours until your next birthday.' : 'It wears down your health, your mood, your work and the people you know.'}</small>
        <div className="meter wide"><span>Saved</span><Bar value={share} tone={share < 100 ? 'low' : 'own'} /><b>{money(life.money.cash)} of {money(need)}</b></div>
        <small>{need === 0 ? 'The housing program covers your first month and deposit.' : 'That is what the cheapest room takes to move into.'}</small>
      </div>
    )
  }
  if (life.housing === 'parents') {
    const rent = life.nest?.rent ?? 0
    return <div className={`wherenow ${by ? 'rough' : ''}`}><b>With your family</b><small>{by ? `You promised to be out by ${by}. After that the boxes are by the door.` : rent ? `You pay ${money(rent)} a month.` : 'It costs you nothing. That rarely lasts forever.'}</small></div>
  }
  if (!p) return null
  return (
    <div className="wherenow">
      <b>{names[p.size]} in {p.hood}</b><strong>{money(p.rent)} a month</strong>
      <Tradeoffs p={{ safety: w.safety, commute: w.commute, condition: w.condition, mates: p.mates }} />
      <small>{p.landlord < 32 ? 'The landlord does not call back.' : p.landlord > 74 ? 'The landlord fixes things the same week.' : 'The landlord gets to things eventually.'}{commute(life) > 46 ? ' The trip is taking your evenings.' : ''}</small>
    </div>
  )
}
/** Everywhere else you could sleep without signing anything. */
export function OtherBeds({ life }: { life: Life }) {
  const lost = life.housing === 'homeless' || life.housing === 'couch'
  const folks = parentsOf(life).length > 0 && life.housing !== 'parents'
  const back = folks ? backStanding(life) : null
  const pals = lost || mustLeave(life) ? couches(life).slice(0, 4) : []
  return (
    <>
      {back && (life.age <= 30 || lost) && <button onClick={() => act({ t: 'housing', value: 'parents' })}><span>Ask to move back home<small>{back.status === 'ready' ? 'They would have you' : 'You are not close enough right now'}</small></span></button>}
      {pals.filter(c => c.p.id !== life.place?.who).map(c => <button key={c.p.id} onClick={() => act({ t: 'couch', who: c.p.id })}><span>Ask {firstName(c.p)} for the couch<small>{roleName(c.p)}. {c.standing.status === 'ready' ? 'Would say yes for a year' : c.standing.needs.find(n => !n.ok)!.label === 'Closeness' ? 'You are not close enough right now' : 'You already stayed there'}</small></span></button>)}
      {life.housing === 'homeless' && life.place?.size !== 'car' && life.garage.length > 0 && <button onClick={() => act({ t: 'sleep', at: 'car' })}><span>Sleep in your car<small>Private, and hard on your back</small></span></button>}
      {life.housing === 'homeless' && life.place?.size === 'car' && <button onClick={() => act({ t: 'sleep', at: 'shelter' })}><span>Get a bed at the shelter<small>Warm, with rules</small></span></button>}
    </>
  )
}
export const seeRentals = () => open('rent')
