import { useMemo, useState } from 'react'
import type { Contact, Firm, Life } from '../../engine'
import { CHAINS, CONTACTS, STAFF } from '../../engine/data'
import { bench, findStaffer, fitFor, lossOf, officePeople, payTable, peopleAt, peopleOn, placeOf, promoteStanding, rungTitle, spot, teamOf, topRung, whereOf, type Staffer } from '../../engine/crew'
import { allFirms, firmOf, kindOf, mineOf, pickFirm, placesWord } from '../../engine/firms'
import { outsiders } from '../../engine/chain'
import { chainNow, contactDoing, howWord, leadsStanding, partnerPrice, partnerShare, recruitStanding, referStanding } from '../../engine/systems/contacts'
import { spell } from '../../engine/systems/crew'
import { firstName, traitOf } from '../../engine/systems/people'
import type { Standing } from '../../engine/req'
import { Bar, MenuRow, Needs, Page, Pick, Row, Section, Sheet, Sure, Toggle } from '../parts'
import { money, short } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'
import { NoFirm } from './FirmScreen'
import { Face, bond } from './PeopleScreen'

const word = (n: number) => (n >= 82 ? 'Outstanding' : n >= 68 ? 'Strong' : n >= 52 ? 'Solid' : n >= 38 ? 'Uneven' : 'Struggling')
const mood = (n: number) => (n >= 75 ? 'Happy' : n >= 52 ? 'Content' : n >= 34 ? 'Restless' : 'Looking around')
const tone = (n: number) => (n < 38 ? 'low' : 'own')
const Tag = ({ m }: { m: Staffer }) => (m.kin ? <em className="tag">Family</em> : m.from === 'coworker' ? <em className="tag">You worked together</em> : m.share ? <em className="tag">Owner</em> : null)
const Meter = ({ n }: { n: number }) => <i className="perf" role="img" aria-label={`Performance ${n} of 100`}><i className={tone(n)} style={{ width: `${n}%` }} /></i>
const Someone = ({ f, m }: { f: Firm; m: Staffer }) => (
  <button onClick={() => open('staffer', `${f.id}/${m.id}`)}><Face p={m} /><span>{m.name} <Tag m={m} /><small>{m.title}, {whereOf(m)}</small></span><b><Meter n={m.perf} /><small>{word(m.perf)}</small></b></button>
)
function Folk({ f, list }: { f: Firm; list: Staffer[] }) {
  const [n, setN] = useState(8)
  return <div className="list people">{list.slice(0, n).map(m => <Someone key={m.id} f={f} m={m} />)}{list.length > n && <button className="more" onClick={() => setN(n + 40)}>Show {Math.min(40, list.length - n)} more of {(list.length - n).toLocaleString('en-US')}</button>}</div>
}
const avg = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0)

/** One level of the chart: how many, what they make, how they are doing. The people are behind a tap. */
function Level({ life, f, title, n, pay, hours, people }: { life: Life; f: Firm; title: string; n: number; pay: number; hours?: number; people: () => Staffer[] }) {
  const [on, setOn] = useState(false)
  const list = useMemo(people, [life, f])
  const perf = Math.round(avg(list.map(m => m.perf)))
  return (
    <div className={`level${on ? ' on' : ''}`}>
      <button aria-expanded={on} onClick={() => setOn(!on)}><span><b>{title}</b><small>{n.toLocaleString('en-US')} {n === 1 ? 'person' : 'people'}, {n === 1 ? '' : 'about '}{short(pay)}{hours && hours < 36 ? `, part time` : ''}</small></span><span className="how"><Meter n={perf} /><small>{word(perf)}</small></span>{icons.next}</button>
      {on && <Folk f={f} list={list} />}
    </div>
  )
}
const kept: { view: 'level' | 'place' } = { view: 'level' }
/** Everybody in the business, from you down to the first job. */
export function CrewScreen({ life: whole, id }: { life: Life; id?: string }) {
  const [view, setView] = useState<'level' | 'place'>(kept.view)
  const [shown, setShown] = useState(12)
  const life = useMemo(() => pickFirm(whole, id), [whole, id])
  const f = life && firmOf(life)
  if (!life || !f) return <NoFirm life={whole} title="My people" />
  const table = payTable(f)
  const top = topRung(f)
  const office = officePeople(life, f)
  const kind = kindOf(f.careerId)
  const kin = f.crew?.filter(m => m.kin).length ?? 0
  const ready = f.places <= 40 ? bench(life, f, top).length : null
  return (
    <Page title="My people" top={view}>
      <div className="hero small"><small>{f.name}</small><strong>{teamOf(f).toLocaleString('en-US')} people</strong><span className="muted">{placesWord(f)}{ready !== null && top > 0 ? `. ${ready} could step up to ${rungTitle(f, top).toLowerCase()}` : ''}</span></div>
      <Pick label="View" value={view} onPick={v => { kept.view = v as 'level'; setView(kept.view) }} options={[{ id: 'level', label: 'By level' }, { id: 'place', label: `By ${kind.place}` }]} />
      {view === 'level' ? <div className="chart-org">
        <div className="level me"><button onClick={() => open('firm', f.id)}><span><b>You</b><small>{f.boss === 'you' ? 'You run the day to day' : 'You own it, and others run the day to day'}{mineOf(f) < 1 ? `. ${Math.round(mineOf(f) * 100)}% is yours` : ''}</small></span>{icons.next}</button></div>
        {!!f.owners?.length && <div className="level"><div className="flat"><span><b>Partners</b><small>{f.owners.map(o => `${o.name}, ${Math.round(o.share * 100)}%`).join('. ')}</small></span></div></div>}
        {mineOf(f) < 1 && mineOf(f) + (f.owners ?? []).reduce((n, o) => n + o.share, 0) < 0.99 && <div className="level"><div className="flat"><span><b>Investors</b><small>They own {Math.round((1 - mineOf(f) - (f.owners ?? []).reduce((n, o) => n + o.share, 0)) * 100)}%</small></span></div></div>}
        {office.length > 0 && <Level life={life} f={f} title="Head office" n={office.length} pay={avg(office.map(m => m.pay))} people={() => office} />}
        {table.slice().reverse().filter(r => r.n > 0).map(r => <Level key={r.r} life={life} f={f} title={plural(rungTitle(f, r.r), r.n)} n={r.n} pay={r.pay} hours={r.hours} people={() => peopleOn(life, f, r.r)} />)}
      </div> : <nav className="menulist flat">{Array.from({ length: Math.min(shown, f.places) }, (_, i) => placeOf(life, f, i)).map(p => <MenuRow key={p.i} icon={icons.tower} title={p.name} note={`${p.runs ? `${p.runs.name} runs it` : f.boss === 'you' && p.i === 0 ? 'You run it' : 'No manager of its own'}. ${p.staff} ${p.staff === 1 ? 'person' : 'people'}`} right={short(p.sales)} onClick={() => open('staffplace', `${f.id}/${p.i}`)} />)}
        {f.places > shown && <button className="more" onClick={() => setShown(shown + 40)}>Show {Math.min(40, f.places - shown)} more of {f.places - shown}</button>}</nav>}
      <Section title="How it runs">
        {f.boss !== 'you' && <Toggle label="Let my managers handle it" note="They pick who moves up, and tell you after" on={!!f.hands} onSet={on => act({ t: 'firmHands', on, firm: f.id })} />}
        <Pick label="How you staff it" value={f.staff} onPick={value => act({ t: 'firmStaff', value, firm: f.id })} options={[{ id: 'lean', label: 'Lean', detail: 'Fewer people. More for you now, and they feel it.' }, { id: 'right', label: 'Full', detail: 'Enough people for a normal day.' }, { id: 'extra', label: 'The best', detail: 'More people, paid better.' }]} />
        {!!kin && <Row label="Family on the payroll" value={kin} />}
      </Section>
    </Page>
  )
}
const plural = (t: string, n: number) => (n === 1 || /desk$|staff$/.test(t) ? t : /y$/.test(t) && !/[aeo]y$/.test(t) ? t.replace(/y$/, 'ies') : /sh$|ch$/.test(t) ? `${t}es` : /in training$/.test(t) ? t : `${t}s`).replace(/personses$|persons$/, 'people')

/** One place: who runs it, what it brings in, who is there. */
export function StaffPlaceScreen({ life: whole, arg }: { life: Life; arg?: string }) {
  const [id, at] = (arg ?? '').split('/')
  const life = pickFirm(whole, id)
  const f = life && firmOf(life)
  const i = Number(at)
  if (!life || !f || !(i < f.places)) return <NoFirm life={whole} title="My people" />
  const p = placeOf(life, f, i)
  const list = peopleAt(life, f, i)
  return (
    <Page title={p.name}>
      <div className="hero small"><small>{f.name}</small><strong>{money(p.sales)}</strong><span className="muted">in sales in a normal year, with {p.staff} {p.staff === 1 ? 'person' : 'people'}</span></div>
      <Section title={p.runs ? 'Who runs it' : f.boss === 'you' && i === 0 ? 'You run it' : 'Nobody runs just this one'}>{p.runs && <div className="list people"><Someone f={f} m={p.runs} /></div>}</Section>
      <Section title="Everybody else"><Folk f={f} list={list.filter(m => m.id !== p.runs?.id).sort((a, b) => spot(b).rung - spot(a).rung || b.perf - a.perf)} /></Section>
    </Page>
  )
}
export function StafferScreen({ life: whole, arg }: { life: Life; arg?: string }) {
  const [id, ...rest] = (arg ?? '').split('/')
  const [sure, setSure] = useState(false)
  const life = pickFirm(whole, id)
  const f = life && firmOf(life)
  if (!life || !f) return <NoFirm life={whole} title="My people" />
  // Somebody you just did something with has a new id, and the same name
  const [seen] = useState<{ name?: string }>({})
  const m = findStaffer(life, f, rest.join('/')) ?? (seen.name ? f.crew?.filter(x => x.name === seen.name).map(x => findStaffer(life, f, x.id))[0] ?? null : null)
  if (!m) return <Page title="My people"><p className="note pad">{seen.name ? `${seen.name} doesn't work here anymore.` : 'They do not work here anymore.'}</p></Page>
  seen.name = m.name
  const up = promoteStanding(life, f, m)
  const s = spot(m)
  const rung = s.place >= 0 ? payTable(f)[s.rung] : null
  const go = (what: 'raise' | 'promote' | 'move' | 'talk' | 'letgo') => act({ t: 'staffer', act: what, who: m.id, firm: f.id })
  const talked = m.talked === life.turn
  return (
    <Page title={m.name}>
      <div className="personhead"><Face p={m} big /><div><strong>{m.title}, {m.age}</strong><span>{whereOf(m)}, {f.name}</span><small>{spell(m.years) === 'first year' ? 'First year in this job' : `${spell(m.years)} in this job`} <Tag m={m} /></small></div></div>
      <p className="note bio">{traitOf(m).name}. {traitOf(m).line}</p>
      <Section title="How they are doing">
        <Row label="Performance" note={word(m.perf)} value={<span className="numbar"><Meter n={m.perf} />{m.perf}</span>} />
        <Row label="Potential" note={m.pot - m.perf > 12 ? 'Room to grow' : m.pot - m.perf > 3 ? 'Some room left' : 'About as good as it gets'} value={<span className="numbar"><Meter n={m.pot} />{m.pot}</span>} />
        <Row label="Mood" note={mood(m.happy)} value={<span className="numbar"><Meter n={m.happy} />{m.happy}</span>} />
        <Row label="Pay" note={m.hours < 36 ? `About ${m.hours} hours a week` : rung ? `Others in this job make about ${money(Math.round(rung.pay / 100) * 100)}` : undefined} value={money(m.pay)} />
        {!!m.share && <Row label="Owns" note="A part of the business" value={`${Math.round(m.share * 100)}%`} />}
        <Row label="If they left" note="What it costs while somebody learns the job" value={money(lossOf(f, m))} />
      </Section>
      <Section title="What you can do"><div className="options">
        <button disabled={up.status !== 'ready'} onClick={() => go('promote')}><b>Promote</b><small>{up.status === 'ready' ? `To ${up.needs[2].have.toLowerCase()}` : up.needs.filter(n => !n.ok).map(n => (n.label === 'A step above' ? n.have : `${n.label} ${n.need} needed, ${n.have} now`)).join('. ')}</small></button>
        <button disabled={m.over >= STAFF.raise.most} onClick={() => go('raise')}><b>Give a raise</b><small>{Math.round(STAFF.raise.by * 100)}% more, {money(Math.round(m.pay * STAFF.raise.by))} a year</small></button>
        <button disabled={talked} onClick={() => go('talk')}><b>Have a talk</b><small>{talked ? 'You did this year' : 'What would make the job better'}</small></button>
        {s.place >= 0 && f.places > 1 && <button onClick={() => go('move')}><b>Move</b><small>To the {kindOf(f.careerId).place} that needs them most</small></button>}
        <button onClick={() => setSure(true)} disabled={!!m.share}><b>Let go</b><small>{m.share ? 'They own a part of it' : m.kin ? 'They are family, and it will not be forgotten' : 'Somebody new takes the job'}</small></button>
      </div></Section>
      {!!(m.steps?.length || m.worked) && <Section title="How they got here"><ul className="steps">{m.steps?.map((x, i) => <li key={i}><b>{x.title}</b><small>{x.at}, until {x.age}</small></li>)}<li><b>{m.title}</b><small>{f.name}, now</small></li></ul></Section>}
      {m.kin && <nav className="menulist flat"><MenuRow icon={icons.people} title="Family page" onClick={() => open('person', m.kin)} /></nav>}
      {sure && <Sure title={`Let ${firstName(m)} go?`} text={m.kin ? `${firstName(m)} is family. This will hurt at home.` : `It takes a while for the next person to learn the job.`} yes="Let them go" onYes={() => { setSure(false); go('letgo') }} onClose={() => setSure(false)} />}
    </Page>
  )
}

// ---- People you worked with ----
export const ContactRow = ({ c }: { c: Contact }) => <button onClick={() => open('contact', c.id)}><Face p={c} /><span>{c.name}<small>{c.now ? `${c.title}. ${howWord(c)}` : contactDoing(c)}</small></span><b><small>{bond(c.rel)}</small></b></button>
const yearsOf = (n: number) => `${n} year${n === 1 ? '' : 's'}`
/** Everybody over you, your own boss first. */
export function Chain({ life }: { life: Life }) {
  const chain = chainNow(life)
  if (!chain.length) return <p className="note">{CHAINS.none}</p>
  return <div className="list people">{chain.map(c => <button key={c.id} onClick={() => open('contact', c.id)}><Face p={c} /><span>{c.name} {c.how === 'boss' && <em className="tag">Your boss</em>}<small>{c.title}</small></span><b><small>{bond(c.rel)}</small></b></button>)}</div>
}
export function ContactsScreen({ life }: { life: Life }) {
  const sorted = [...life.contacts].sort((a, b) => b.rel - a.rel)
  const chain = chainNow(life)
  const now = sorted.filter(c => c.now && !chain.includes(c)), past = sorted.filter(c => !c.now)
  return (
    <Page title="People from work">
      {!life.contacts.length && <p className="note pad">{CONTACTS.empty}</p>}
      {life.career.job && <Section title={`Above you at ${life.career.job.employer}`}><Chain life={life} /></Section>}
      {now.length > 0 && <Section title={life.career.job ? 'Beside you and under you' : 'Now'}><div className="list people">{now.map(c => <ContactRow key={c.id} c={c} />)}</div></Section>}
      {past.length > 0 && <Section title="You used to work together"><div className="list people">{past.map(c => <ContactRow key={c.id} c={c} />)}</div></Section>}
      {life.contacts.length > 0 && <p className="note pad">Lunch now and then keeps people close. The rest drift away.</p>}
    </Page>
  )
}
const Ask = ({ title, note, s, off, onClick }: { title: string; note: string; s?: Standing; off?: string; onClick: () => void }) => {
  const no = off ?? (s && s.status !== 'ready' ? s.needs.filter(n => !n.ok).map(n => (n.need === 'Yes' ? n.have : `${n.label} ${n.need} needed, ${n.have} now`)).join('. ') : '')
  return <button disabled={!!no} onClick={onClick}><b>{title}</b><small>{no || note}</small></button>
}
export function ContactScreen({ life, id }: { life: Life; id?: string }) {
  const [join, setJoin] = useState<string | null>(null)
  const [as, setAs] = useState<'staff' | 'partner'>('staff')
  const c = life.contacts.find(x => x.id === id)
  if (!c) return <Page title="People from work"><p className="note pad">You lost touch, or they work with you now.</p></Page>
  const name = firstName(c)
  const firms = allFirms(life).map(o => o.job.firm!)
  const into = join ? pickFirm(life, join) : null
  const f = into && firmOf(into)
  return (
    <Page title={c.name}>
      <div className="personhead"><Face p={c} big /><div><strong>{c.title}, {c.age}</strong><span>{c.at}</span><small>{bond(c.rel)}, {Math.round(c.rel)} of 100</small></div></div>
      <Bar value={c.rel} tone={c.rel < 25 ? 'low' : 'own'} />
      <p className="note bio">{traitOf(c).name}. {traitOf(c).line}</p>
      <Section title="What you know">
        <Row label="How you know them" note={`Since you were ${c.met.age}, at ${c.met.at}`} value={howWord(c)} />
        {c.now && c.seat && outsiders(c.careerId).concat(life.career.job ? outsiders(life.career.job.careerId, life.career.job.employer) : []).filter(x => x.title === c.seat).slice(0, 1).map(x => <Row key={x.title} label="Can you get this job?" note={x.why} value="No" />)}
        <Row label="How good they are" value={word(c.skill)} />
        <Row label="At work these days" value={mood(c.happy)} />
        <Row label="Makes about" value={money(c.pay)} />
      </Section>
      <Section title="Where they have been"><ul className="steps">{c.was?.map((w, i, all) => <li key={i}><b>{w.title}</b><small>{w.at}. {`Until you were ${w.to}`}{all[i - 1] && w.to > all[i - 1].to ? `, after ${yearsOf(w.to - all[i - 1].to)}` : ''}{w.pay ? `, ${money(w.pay)} a year` : ''}</small></li>)}<li><b>{c.title}</b><small>{c.at}. {c.since !== undefined ? `Since you were ${c.since}` : 'Now'}, {money(c.pay)} a year</small></li></ul></Section>
      <Section title="What you can do"><div className="options">
        <Ask title="Catch up" note="Lunch, on you" off={c.lunch === life.turn ? 'You did this year' : undefined} onClick={() => act({ t: 'contact', act: 'lunch', who: c.id })} />
        {!c.now && <Ask title="Ask for a referral" note={`${name} can put your name in at ${c.at}`} s={referStanding(life, c)} onClick={() => act({ t: 'contact', act: 'refer', who: c.id })} />}
        {firmOf(life) && <Ask title="Ask them to send customers" note={`To ${firmOf(life)!.name}`} s={leadsStanding(life, c)} onClick={() => act({ t: 'contact', act: 'leads', who: c.id })} />}
        {firms.map(x => { const s = recruitStanding(pickFirm(life, x.id)!, c, x); return <button key={x.id} onClick={() => setJoin(x.id)}><b>Bring {name} into {x.name}</b><small>{s.status === 'ready' ? 'They would come' : `Not yet. ${s.needs.filter(n => !n.ok).map(n => n.label).join(', ')}`}</small></button> })}
      </div></Section>
      {into && f && (() => { const fit = fitFor(f, c); const s = recruitStanding(into, c, f, as); return (
        <Sheet title={`${name} at ${f.name}`} onClose={() => setJoin(null)} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'recruit', who: c.id, as, firm: f.id }); setJoin(null) }}>{s.status === 'ready' ? 'Make the offer' : 'Not yet'}</button>}>
          <Row label={fit.title} note={fit.why} value={`${money(Math.round(Math.max(fit.base, c.pay * CONTACTS.recruit.raise) / 500) * 500)} a year`} />
          <Pick label="Come in as" value={as} onPick={v => setAs(v as 'staff')} options={[{ id: 'staff', label: 'Employee' }, { id: 'partner', label: 'Partner', detail: `They pay ${money(partnerPrice(into, f))} for ${Math.round(partnerShare * 100)}% of it, and work there too.` }]} />
          <Needs s={s} />
        </Sheet>) })()}
    </Page>
  )
}
