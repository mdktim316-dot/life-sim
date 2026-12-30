import { useState } from 'react'
import type { FundDeal, Life } from '../../engine'
import { EQUITY as E } from '../../engine/data'
import { canBuy, feeOfFund, firstSize, fundStanding, fundValue, kindName, nextSize, planOf, priceOf, raiseStanding, record, signOf, stakeInFund, worthOfDeal } from '../../engine/equity'
import { MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { money, plural, short } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'

const times = (n: number) => `${n.toFixed(1)}x`
/** The companies you look after, at work or in a firm of your own. */
export function FundScreen({ life }: { life: Life }) {
  const f = life.fund
  const [ask, setAsk] = useState(false)
  const [raise, setRaise] = useState(false)
  const s = fundStanding(life)
  const more = raiseStanding(life)
  return (
    <Page title={f?.own ? 'My Firm' : 'Private Equity'}>
      {f ? (
        <div className="hero small"><small>{f.at}{f.own && (f.n ?? 1) > 1 ? `, fund ${f.n}` : ''}</small><strong>{f.own ? short(fundValue(f)) : plural(f.deals.length, 'company', 'companies')}</strong>
          <span className="muted">{f.own ? `${short(f.left)} left to spend. Yours is worth ${money(stakeInFund(life))}` : f.deals.length ? 'The ones you brought in and look after' : 'You have not brought in a deal yet'}</span></div>
      ) : <p className="note pad">A private equity firm raises money from other people, buys companies, makes them worth more and sells them. You can work at one, or start your own.</p>}
      {f?.own && <><Row label="The yearly fee" note="It pays your salary and your people" value={money(feeOfFund(f))} /><Row label="Your part of the gains" note="Once investors have their money back and more" value={`${Math.round(E.own.carry * E.own.team * 100)}%`} /></>}
      {f && (f.done.length > 0 || f.deals.length > 0) && <Row label="Your record" note="What a dollar turned into so far" value={times(record(f))} tone={record(f) >= 1.5 ? 'good' : record(f) < 1 ? 'bad' : undefined} />}
      {!!f?.deals.length && <Section title="What you own"><nav className="menulist flat">{f.deals.map(d => <MenuRow key={d.id} icon={icons.box} title={d.name} note={`${kindName(d.careerId)}. ${planOf(d).label}. ${life.turn - d.since ? plural(life.turn - d.since, 'year') : 'Just bought'}`} right={times(worthOfDeal(d) / d.equity)} onClick={() => open('deal', d.id)} />)}</nav></Section>}
      {!!f?.offers?.length && <Section title="For sale this year" aside={`${Math.max(0, E.deal.studies - (f.studied ?? 0))} looks left`}><nav className="menulist flat">{f.offers.map(d => <MenuRow key={d.id} icon={icons.tag} title={d.name} note={`${kindName(d.careerId)}${d.by ? `. ${d.by} brought it to you` : ''}. ${d.known ? signOf(d) : 'Not studied yet'}`} right={short(priceOf(d))} onClick={() => open('deal', d.id)} />)}</nav></Section>}
      {f?.own && <Section title="The next fund"><p className="note">{nextSize(f) ? `Investors would put up about ${short(nextSize(f))} today.` : 'After those results, nobody would sign today.'} It rests on how the last deals went.</p><button className="ghost" onClick={() => setRaise(true)}>Raise the next one</button></Section>}
      {!f?.own && <Section title="Your own firm"><p className="note">Raise money from people who believe in you, take a yearly fee, and keep a fifth of the gains for your team.</p><nav className="menulist flat"><MenuRow icon={icons.star} title="Start a private equity firm" note={<Status s={s} />} onClick={() => setAsk(true)} /></nav></Section>}
      {!!f?.done.length && <Section title="Sold">{[...f.done].reverse().slice(0, 8).map((d, i) => <Row key={i} label={d.name} note={`${plural(Math.max(1, d.years), 'year')}. ${money(d.paid)} in`} value={d.got ? times(d.got / d.paid) : 'Lost'} tone={d.got >= d.paid ? 'good' : 'bad'} />)}</Section>}
      {ask && <StartSheet life={life} onClose={() => setAsk(false)} />}
      {raise && f && <Sheet title="Raise the next one" onClose={() => setRaise(false)} foot={<button className="go" disabled={more.status !== 'ready'} onClick={() => { act({ t: 'raiseFund' }); setRaise(false) }}>{more.status === 'ready' ? 'Go ask them' : 'Not yet'}</button>}>
        <Row label="About what you could raise" value={nextSize(f) ? short(nextSize(f)) : 'Nothing'} /><Row label="Your own part" note="Next to theirs" value={money(Math.round(nextSize(f) * E.own.put))} /><Needs s={more} />
      </Sheet>}
    </Page>
  )
}
function StartSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const names = E.names.map(n => n.replace('{last}', life.last))
  const [name, setName] = useState(names[0])
  const s = fundStanding(life)
  const size = firstSize(life)
  return (
    <Sheet title="A firm of your own" onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'startFund', name }); onClose(); open('fund') }}>{s.status === 'ready' ? `Start ${name}` : 'Not ready yet'}</button>}>
      <Pick label="The name" value={name} onPick={setName} options={names.map(n => ({ id: n, label: n }))} />
      <Row label="First fund" note="Set up as a limited partnership, like most of them" value={short(size)} />
      <Row label="Your own part" value={money(Math.round(size * E.own.put))} />
      <Row label="Your pay" note={`From a yearly fee of ${Math.round(E.own.fee * 100)}% of the fund`} value={money(Math.max(E.own.pay[0], size * E.own.fee * E.own.yours))} />
      <p className="note">This becomes your job.{life.career.job && !life.career.job.own ? life.career.job.firm ? ' Your business stays yours, and somebody else runs it.' : ' You leave the one you have.' : ''} Bad deals lose your money too, and make the next fund harder.</p>
      <Needs s={s} />
    </Sheet>
  )
}
/** One company: what is known, the plan, who runs it, and selling it. */
export function DealScreen({ life, id }: { life: Life; id?: string }) {
  const f = life.fund
  const own = f?.deals.find(d => d.id === id)
  const offer = f?.offers?.find(d => d.id === id)
  const d: FundDeal | undefined = own ?? offer
  const [lead, setLead] = useState(false)
  if (!f || !d) return <Page title="Private Equity"><p className="note pad">That company has a new owner now.</p></Page>
  const worth = worthOfDeal(d)
  const years = life.turn - d.since
  const people = life.contacts.filter(c => c.rel >= 45).sort((a, b) => b.skill - a.skill).slice(0, 8)
  return (
    <Page title={d.name}>
      <div className="hero small"><small>{kindName(d.careerId)}{d.by && offer ? `. ${d.by} brought it to you` : ''}</small><strong>{own ? short(worth) : short(priceOf(d))}</strong><span className="muted">{own ? `Your part today. ${short(d.equity)} went in` : 'What the owners want for all of it'}</span></div>
      <Row label="Profit a year" note={d.was ? `${d.profit >= d.was ? 'Up' : 'Down'} from ${money(d.was)}` : undefined} value={money(d.profit)} tone={d.was ? d.profit >= d.was ? 'good' : 'bad' : undefined} />
      <Row label="Price" note="Years of profit" value={times(d.times)} />
      <Row label={own ? 'Still owed to lenders' : 'Borrowed'} note={own ? 'It pays this down every year' : `${f.at} pays ${money(d.equity)}`} value={money(d.debt)} />
      <Section title="In the books"><p className="note">{signOf(d)}.</p></Section>
      {offer && <div className="acts">
        {!d.known && <button className="ghost" disabled={(f.studied ?? 0) >= E.deal.studies} onClick={() => act({ t: 'deal', act: 'study', id: d.id })}>{(f.studied ?? 0) >= E.deal.studies ? 'No time to study another one' : 'Go through the books'}</button>}
        <button className="go gapup" disabled={!canBuy(f, d) || (!f.own && f.bought === life.turn)} onClick={() => { act({ t: 'deal', act: 'buy', id: d.id }) }}>{!canBuy(f, d) ? f.deals.length >= E.own.deals ? 'You have enough to look after' : 'Not enough left in the fund' : !f.own && f.bought === life.turn ? 'One deal a year' : 'Buy it'}</button>
      </div>}
      {own && <>
        <Section title="The plan"><Pick label="The plan" value={d.plan} onPick={value => value !== d.plan && act({ t: 'deal', act: 'plan', id: d.id, value })} options={E.plans.map(p => ({ id: p.id, label: p.label, detail: p.detail }))} /></Section>
        <Section title="Who runs it"><Row label={d.lead ?? 'The people who were there'} note={d.lead ? 'You worked together before' : 'They know it. They have never sold one'} value={d.skill ? `${d.skill} of 100` : ''} />{!d.lead && <button className="ghost" onClick={() => setLead(true)}>Bring in somebody you know</button>}</Section>
        <button className="go gapup" disabled={years < E.deal.least} onClick={() => act({ t: 'deal', act: 'sell', id: d.id })}>{years < E.deal.least ? `Too soon to sell. Give it ${E.deal.least} years` : `Sell it for about ${short(worth)}`}</button>
      </>}
      {lead && <Sheet title={`Who runs ${d.name}`} onClose={() => setLead(false)}>
        {people.length ? <div className="list people">{people.map(c => <button key={c.id} onClick={() => { act({ t: 'deal', act: 'lead', id: d.id, value: c.id }); setLead(false) }}><span>{c.name}<small>{c.title} at {c.at}</small></span><b>{c.skill}<small>of 100</small></b></button>)}</div> : <p className="note">Nobody you worked with is close enough to ask.</p>}
      </Sheet>}
    </Page>
  )
}
