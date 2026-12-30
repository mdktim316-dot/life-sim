import { useState } from 'react'
import type { Life } from '../../engine'
import { AGENTS, HOODS, cityById, homeType } from '../../engine/data'
import { homeDeal, homeListings, listingMonthly } from '../../engine/systems/homes'
import { hoodNow, hoodOf, hoodsIn, kindWords, schoolWord, type Drift, type Hood, type Tier } from '../../engine/systems/hoods'
import { conditionWord, moveInCost, rentalStanding, rentals, rentalsIn, safetyWord, where, type Rental } from '../../engine/systems/rentals'
import { FreeAfter } from '../Budget'
import { HomePic } from '../HomeArt'
import { Bar, Needs, Page, Row, Section, Sheet } from '../parts'
import { money, plural, short } from '../format'
import { act, open } from '../store'
import { beds } from './AgentScreen'
import { Tradeoffs, tone, trip } from './RentScreen'

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const Way = ({ way }: { way: Drift['way'] }) => (way ? <em className={`way ${way}`}>{HOODS.drift.words[way]}</em> : null)
/** Safety, commute and schools, in the same order everywhere. */
export function HoodTags({ h }: { h: Pick<Hood, 'safety' | 'minutes' | 'schools'> }) {
  return (
    <span className="trade">
      <i className={tone(h.safety)}>{safetyWord(h.safety)}</i>
      <i className={trip(h.minutes)}>{h.minutes} min downtown</i>
      <i className={h.schools >= 4 ? 'good' : h.schools < 2 ? 'bad' : ''}>{schoolWord(h.schools)} schools</i>
    </span>
  )
}

/** Every neighborhood in town. You pick one first, then see what is for rent and for sale there. */
export function HoodsScreen({ life }: { life: Life }) {
  const city = cityById(life.city)
  const here = where(life).hood
  const list = hoodsIn(life.city).map(h => hoodNow(life, life.city, h))
  return (
    <Page title="Neighborhoods" aside={`${money(life.money.cash)} cash`}>
      <p className="note pad">{city.name}. Pick a neighborhood first, then see what is for rent and for sale there.</p>
      {(['cheap', 'middle', 'high'] as Tier[]).map(t => (
        <Section key={t} title={HOODS.tiers[t]}>
          <div className="rents hoods">{list.filter(h => h.tier === t).sort((a, b) => a.rent - b.rent).map(h => (
            <button key={h.id} onClick={() => open('hood', h.id)}>
              <span className="top2"><b>{cap(h.name)}<Way way={h.way} /></b><strong>{money(h.rent)}<small> a month</small></strong></span>
              <small>{h.name === here ? 'You live here. ' : ''}One-bedroom rent. Homes run about {short(h.home)}</small>
              <HoodTags h={h} />
              <q>{h.line}</q>
            </button>
          ))}</div>
        </Section>
      ))}
    </Page>
  )
}

export function HoodScreen({ life, id }: { life: Life; id?: string }) {
  const [pick, setPick] = useState<Rental | null>(null)
  const base = hoodOf(life.city, id)
  if (!base) return <Page title="Neighborhoods"><p className="note pad">That one is in another city.</p><button className="ghost" onClick={() => open('rent')}>See the ones here</button></Page>
  const h = hoodNow(life, life.city, base)
  const list = rentalsIn(life, h.name)
  const homes = AGENTS.flatMap(a => homeListings(life, a.id)).filter(l => l.hood === h.name).sort((a, b) => a.price - b.price)
  return (
    <Page title={cap(h.name)} aside={`${money(life.money.cash)} cash`}>
      <p className="lotline">{h.line}</p>
      {h.up && <p className="hint pad">{h.up}</p>}
      <Section title="What it is like" aside={h.way ? HOODS.drift.words[h.way] : undefined}>
        <div className="meter wide"><span>Safety</span><Bar value={h.safety} tone={h.safety < 45 ? 'low' : 'own'} /><b>{safetyWord(h.safety)}</b></div>
        {h.crime && <Row label="Violent crime" note={h.sure ? `Per 100,000 people a year, published for ${h.crime.year}` : `Not confirmed. This is the ${h.crime.year} number for all of ${cityById(life.city).name}`} value={Math.round(h.crime.rate).toLocaleString('en-US')} />}
        <Row label="Trip downtown" value={`${h.minutes} min each way`} tone={h.minutes > 46 ? 'bad' : undefined} />
        <Row label="Schools" value={schoolWord(h.schools)} tone={h.schools < 2 ? 'bad' : undefined} />
        <Row label="One-bedroom rent" value={`${money(h.rent)} a month`} />
        <Row label="Typical home" note={cap(kindWords(h).join(', '))} value={short(h.home)} />
      </Section>
      <Section title="For rent" aside={plural(list.length, 'place')}>
        <RentList life={life} list={list} onPick={setPick} />
      </Section>
      <Section title="For sale" aside={homes.length ? plural(homes.length, 'home') : undefined}>
        {homes.length ? <div className="stock homes">{homes.map(l => {
          const deal = homeDeal(l)
          return (
            <button key={l.id} onClick={() => open('homelisting', l.id)}>
              <HomePic h={l} />
              <span>
                <b>{homeType(l.typeId).name}</b>
                <small>{beds(l.beds)}, {l.baths} bath, {l.size.toLocaleString('en-US')} sq ft</small>
                <span className="tagprice"><strong>{l.price >= 1e6 ? short(l.price) : money(l.price)}</strong>{deal.word !== 'Fair price' && <em className={deal.tone}>{deal.word}</em>}</span>
                <small>{money(listingMonthly(life, l))} a month</small>
              </span>
            </button>
          )
        })}</div> : <p className="note">Nothing is for sale here this year. New listings come out every year.</p>}
      </Section>
      {pick && <RentSheet life={life} pick={pick} onClose={() => setPick(null)} />}
    </Page>
  )
}

/** This year's apartments. Every one gives something up, and the listing hints at what. */
function RentList({ life, list, onPick }: { life: Life; list: Rental[]; onPick: (r: Rental) => void }) {
  return (
    <div className="rents">{list.map(r => {
      const mine = life.place?.id === r.id
      const ready = rentalStanding(life, r).status === 'ready'
      return (
        <button key={r.id} disabled={mine} onClick={() => onPick(r)}>
          <span className="top2"><b>{r.sizeName}</b><strong>{money(r.rent)}<small> a month</small></strong></span>
          {(mine || !ready) && <small>{mine ? 'You live here' : 'Out of reach for now'}</small>}
          <Tradeoffs p={r} />
          <q>{r.hints[0]}</q>
        </button>
      )
    })}</div>
  )
}
function RentSheet({ life, pick, onClose }: { life: Life; pick: Rental; onClose: () => void }) {
  const s = rentalStanding(life, pick)
  const h = hoodOf(life.city, pick.hood)
  return (
    <Sheet title={`${pick.sizeName} in ${pick.hood}`} onClose={onClose} foot={<button className="go" onClick={() => { const id = pick.id; onClose(); act({ t: 'rent', id }) }}>{s.status === 'ready' ? `Sign for ${money(moveInCost(life, pick))}` : 'Apply anyway'}</button>}>
      {pick.hints.map(x => <p key={x} className="hint">{x}</p>)}
      <Section title="What you get">
        <div className="meter wide"><span>Block</span><Bar value={pick.safety} tone={pick.safety < 40 ? 'low' : 'own'} /><b>{safetyWord(pick.safety)}</b></div>
        <div className="meter wide"><span>Building</span><Bar value={pick.condition} tone={pick.condition < 45 ? 'low' : 'own'} /><b>{conditionWord(pick.condition)}</b></div>
        <Row label="Trip to work" note={pick.commute > 46 ? 'That eats free hours, energy and evenings at home' : undefined} value={`${pick.commute} min each way`} tone={pick.commute > 46 ? 'bad' : undefined} />
        {h && <Row label="Schools" value={schoolWord(h.schools)} />}
        {pick.mates > 0 && <Row label="Roommates" value={pick.mates} />}
      </Section>
      <Section title="What it costs">
        <Row label="Rent" value={`${money(pick.rent)} a month`} />
        <Row label="To move in" note={'voucher' in life.memory.flags ? 'The housing program pays the first month and the deposit' : 'First month and a deposit. You have ' + money(life.money.cash)} value={money(moveInCost(life, pick))} />
        {s.status === 'ready' && <FreeAfter life={life} action={{ t: 'rent', id: pick.id }} />}
      </Section>
      <Needs s={s} />
    </Sheet>
  )
}
/** The cheapest room anywhere in town. */
export const cheapest = (life: Life) => rentals(life)[0]
