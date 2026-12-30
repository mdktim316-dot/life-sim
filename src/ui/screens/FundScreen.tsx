import { useState } from 'react'
import type { Fund, FundDeal, Life } from '../../engine'
import { EQUITY as E } from '../../engine/data'
import { canBuy, feeOfFund, firstSize, fundStanding, fundValue, kindName, nextSize, planOf, priceOf, raiseStanding, record, signOf, stakeInFund, worthOfDeal } from '../../engine/equity'
import { MenuRow, Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { money, plural, short } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'

const times = (n: number) => `${n.toFixed(1)}x`
/** The companies you look after for the firm you work at. They are the firm's, so they stay when you go. */
function WorkDeals({ life }: { life: Life }) {
  const f = life.fund
  const at = life.career.job?.employer ?? f?.at ?? 'work'
  return (
    <Page title={`Deals at ${at}`}>
      {f && <div className="hero small"><small>{at}</small><strong>{plural(f.deals.length, 'company', 'companies')}</strong><span className="muted">{f.deals.length ? 'The ones you brought in and look after' : 'You have not brought in a deal yet'}</span></div>}
      <p className="note pad">{f ? `${at} owns these and pays for them. A good sale adds to your bonus. If you leave, they stay here.` : `The first companies for sale land on your desk after a year at ${at}.`}</p>
      {f && <><Record f={f} /><Owned life={life} f={f} title="Companies you look after" /><Sale f={f} /><Sold f={f} /></>}
    </Page>
  )
}
const Record = ({ f }: { f: Fund }) => (f.done.length > 0 || f.deals.length > 0 ? <Row label="Your record" note="What a dollar turned into so far" value={times(record(f))} tone={record(f) >= 1.5 ? 'good' : record(f) < 1 ? 'bad' : undefined} /> : null)
const Owned = ({ life, f, title }: { life: Life; f: Fund; title: string }) => (f.deals.length ? <Section title={title}><nav className="menulist flat">{f.deals.map(d => <MenuRow key={d.id} icon={icons.box} title={d.name} note={`${kindName(d.careerId)}. ${planOf(d).label}. ${life.turn - d.since ? plural(life.turn - d.since, 'year') : 'Just bought'}`} right={times(worthOfDeal(d) / d.equity)} onClick={() => open('deal', d.id)} />)}</nav></Section> : null)
const Sale = ({ f }: { f: Fund }) => (f.offers?.length ? <Section title="For sale this year" aside={`${Math.max(0, E.deal.studies - (f.studied ?? 0))} looks left`}><nav className="menulist flat">{f.offers.map(d => <MenuRow key={d.id} icon={icons.tag} title={d.name} note={`${kindName(d.careerId)}${d.by ? `. ${d.by} brought it to you` : ''}. ${d.known ? signOf(d) : 'Not studied yet'}`} right={short(priceOf(d))} onClick={() => open('deal', d.id)} />)}</nav></Section> : null)
const Sold = ({ f }: { f: Fund }) => (f.done.length ? <Section title="Sold">{[...f.done].reverse().slice(0, 8).map((d, i) => <Row key={i} label={d.name} note={`${plural(Math.max(1, d.years), 'year')}. ${money(d.paid)} in`} value={d.got ? times(d.got / d.paid) : 'Lost'} tone={d.got >= d.paid ? 'good' : 'bad'} />)}</Section> : null)
/** A firm of your own: what it takes to start one, then the firm itself. Deals at somebody else's firm have their own page under My Job. */
export function FundScreen({ life, at }: { life: Life; at?: string }) {
  const [ask, setAsk] = useState(false)
  const [raise, setRaise] = useState(false)
  const f = life.fund?.own ? life.fund : null
  const job = life.career.job
  const works = job?.careerId === 'private_equity' && !job.own
  if (at === 'work' && works) return <WorkDeals life={life} />
  const more = raiseStanding(life)
  if (!f) return (
    <Page title="Private Equity">
      <p className="note pad">A private equity firm raises money from other people, buys companies, makes them worth more and sells them. You can work at one, or start your own.</p>
      <Section title="Your own firm"><p className="note">Raise money from people who believe in you, take a yearly fee, and keep a fifth of the gains for your team.</p><nav className="menulist flat"><MenuRow icon={icons.star} title="Start a private equity firm" note={<Status s={fundStanding(life)} />} onClick={() => setAsk(true)} /></nav></Section>
      {works && <p className="note pad">You work at {job.employer} now. The companies you look after there are under My Job. They belong to {job.employer}, so they don't come with you.</p>}
      {ask && <StartSheet life={life} onClose={() => setAsk(false)} />}
    </Page>
  )
  return (
    <Page title="My Firm">
      <div className="hero small"><small>{f.at}{(f.n ?? 1) > 1 ? `, fund ${f.n}` : ''}</small><strong>{short(fundValue(f))}</strong><span className="muted">{short(f.left)} left to spend. Yours is worth {money(stakeInFund(life))}</span></div>
      <Row label="The yearly fee" note="It pays your salary and your people" value={money(feeOfFund(f))} /><Row label="Your part of the gains" note="Once investors have their money back and more" value={`${Math.round(E.own.carry * E.own.team * 100)}%`} />
      <Record f={f} />
      <Owned life={life} f={f} title="What your firm owns" />
      <Sale f={f} />
      <Section title="The next fund"><p className="note">{!f.deals.length && !f.done.length ? 'Buy and sell a few companies first. Investors look at how the last deals went.' : `${nextSize(f) ? `Investors would put up about ${short(nextSize(f))} today.` : 'After those results, nobody would sign today.'} It rests on how the last deals went.`}</p><button className="ghost" onClick={() => setRaise(true)}>Raise the next one</button></Section>
      <Sold f={f} />
      {raise && <Sheet title="Raise the next one" onClose={() => setRaise(false)} foot={<button className="go" disabled={more.status !== 'ready'} onClick={() => { act({ t: 'raiseFund' }); setRaise(false) }}>{more.status === 'ready' ? 'Go ask them' : 'Not yet'}</button>}>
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
    <Sheet title="A firm of your own" onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'startFund', name }); onClose() }}>{s.status === 'ready' ? `Start ${name}` : 'Not ready yet'}</button>}>
      <Pick label="The name" value={name} onPick={setName} options={names.map(n => ({ id: n, label: n }))} />
      <Row label="First fund" note="Set up as a limited partnership, like most of them" value={short(size)} />
      <Row label="Your own part" value={money(Math.round(size * E.own.put))} />
      <Row label="Your pay" note={`From a yearly fee of ${Math.round(E.own.fee * 100)}% of the fund`} value={money(Math.max(E.own.pay[0], size * E.own.fee * E.own.yours))} />
      <p className="note">This becomes your job.{life.career.job && !life.career.job.own ? life.career.job.firm ? ' Your business stays yours, and somebody else runs it.' : ` You leave ${life.career.job.employer}, and anything you looked after there stays there.` : ''} Bad deals lose your money too, and make the next fund harder.</p>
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
      <div className="hero small"><small>{kindName(d.careerId)}{d.by && offer ? `. ${d.by} brought it to you` : ''}</small><strong>{own ? short(worth) : short(priceOf(d))}</strong><span className="muted">{own ? `What ${f.at} would keep today. ${short(d.equity)} went in` : 'What the owners want for all of it'}</span></div>
      <Row label="Profit a year" note={d.was ? `${d.profit >= d.was ? 'Up' : 'Down'} from ${money(d.was)}` : undefined} value={money(d.profit)} tone={d.was ? d.profit >= d.was ? 'good' : 'bad' : undefined} />
      <Row label="Price" note="Years of profit" value={times(d.times)} />
      <Row label={own ? 'Still owed to lenders' : 'Borrowed'} note={own ? 'It pays this down every year' : `${f.at} pays ${money(d.equity)}`} value={money(d.debt)} />
      <Section title="In the books"><p className="note">{signOf(d)}.</p></Section>
      {offer && <div className="acts">
        {!d.known && <button className="ghost" disabled={(f.studied ?? 0) >= E.deal.studies} onClick={() => act({ t: 'deal', act: 'study', id: d.id })}>{(f.studied ?? 0) >= E.deal.studies ? 'No time to study another one' : 'Go through the books'}</button>}
        <button className="go gapup" disabled={!canBuy(f, d) || (!f.own && f.bought === life.turn)} onClick={() => { act({ t: 'deal', act: 'buy', id: d.id }) }}>{!canBuy(f, d) ? f.deals.length >= E.own.deals ? 'You have enough to look after' : 'Not enough left in the fund' : !f.own && f.bought === life.turn ? 'One deal a year' : f.own ? 'Buy it' : `Have ${f.at} buy it`}</button>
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
