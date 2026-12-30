import { useState } from 'react'
import type { Life, Opening } from '../../engine'
import type { AeroKind } from '../../engine/types'
import { employerOf, isAero, titleNote } from '../../engine/careers/aero'
import { AERO, FIELDS, LADDERS, balance, careerById, cityById } from '../../engine/data'
import { openingStanding } from '../../engine/systems/career'
import { Details, MenuRow, Needs, Page, Row, Sheet, Status } from '../parts'
import { money, pct, plural, short } from '../format'
import { iconOf } from '../icons'
import { act, open } from '../store'

const strain = (n: number) => (n < 46 ? 'Calm' : n < 56 ? 'Normal' : n < 64 ? 'Demanding' : n < 72 ? 'Heavy' : 'Brutal')
const PAY = [0, 50000, 75000, 100000, 150000, 250000]
const filter = { ok: false, field: '', pay: 0 }

/** An aerospace job opens the ladder at that company, not everybody's. */
const ladderOf = (o: Opening) => (isAero(o.careerId) ? `${o.careerId}:${employerOf(o.employer).id}` : o.careerId)
/** One job, one tap from applying. The recruiter uses this too. */
export function JobSheet({ life, o, onClose }: { life: Life; o: Opening; onClose: () => void }) {
  const def = careerById(o.careerId)
  const st = openingStanding(life, o)
  const left = balance(life).work.maxApplications - life.career.applied
  const job = life.career.job
  const can = st.status !== 'no' && (left > 0 || o.via === 'recruiter')
  return (
    <Sheet title={o.title} onClose={onClose} foot={st.status === 'no' ? <button className="ghost" onClick={() => open('ladder', ladderOf(o))}>See the whole ladder</button> : <button className="go" disabled={!can} onClick={() => { act({ t: 'applyJob', openingId: o.id }); onClose() }}>{can ? (def.startCost ? `Apply, ${money(def.startCost)} for the license and dues` : 'Apply') : 'No applications left this year'}</button>}>
      <Row label={o.employer.replace(/^[a-z]/, c => c.toUpperCase())} note={cityById(o.city).name + (o.city !== life.city ? '. You would have to move' : '')} value={money(o.pay)} />
      {job && <Row label="Compared with now" value={`${o.pay >= job.pay ? '+' : '-'}${money(Math.abs(o.pay - job.pay))}`} tone={o.pay >= job.pay ? 'good' : 'bad'} />}
      {isAero(o.careerId) && <p className="note">{titleNote(life, o) || AERO.kinds[o.pool.slice(5) as AeroKind].blurb}</p>}
      <h3>{st.status === 'ready' ? 'You have everything they ask for' : st.status === 'close' ? 'You are just short' : 'What you are missing'}</h3>
      <Needs s={st.status === 'no' ? { ...st, needs: st.needs.filter(n => !n.ok) } : st} />
      <Details>
        <p className="note">{def.blurb}</p>
        <Row label="Stress" value={strain(def.levels[o.level].stress + o.stressShift)} />
        <Row label="401(k) match" value={def.match.rate ? `${Math.round(def.match.rate * 100)}% of the first ${pct(def.match.upTo)}` : 'None'} />
        <button className="link" onClick={() => open('ladder', ladderOf(o))}>See the whole ladder</button>
      </Details>
    </Sheet>
  )
}

export function JobsScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<Opening | null>(null)
  const [f, setF] = useState(filter)
  const set = (patch: Partial<typeof filter>) => setF(Object.assign(filter, patch) && { ...filter })
  const left = Math.max(0, balance(life).work.maxApplications - life.career.applied)
  const order = { ready: 0, close: 1, no: 2 }
  const all = life.career.openings.map(o => ({ o, s: openingStanding(life, o) })).sort((a, b) => order[a.s.status] - order[b.s.status] || b.o.pay - a.o.pay)
  const fields = FIELDS.filter(x => all.some(({ o }) => LADDERS[o.careerId].field === x.id))
  const field = fields.some(x => x.id === f.field) ? f.field : ''
  const list = all.filter(({ o, s }) => (!f.ok || s.status !== 'no') && (!field || LADDERS[o.careerId].field === field) && o.pay >= f.pay)
  // Every aerospace company is hiring at once, so they share one row and have a page of their own
  const boards = (o: Opening) => (isAero(o.careerId) && o.via !== 'recruiter' ? o.careerId : '')
  const flight = ['aerospace', 'aerospace_mgmt'].filter(id => list.filter(({ o }) => boards(o) === id).length > 1)
  return (
    <Page title="Jobs" aside={life.age >= 18 && all.length ? `${plural(left, 'application')} left` : undefined}>
      {!all.length ? <p className="note pad">{life.age < 16 ? 'Openings show up when you turn 16. Until then, look up any career under Career Ladders.' : life.career.retired ? 'You are retired. Nobody is calling, and that is the point.' : 'Nothing is open right now. Age up for a new list.'}</p> : (
        <div className="jobfilters">
          <button aria-pressed={f.ok} onClick={() => set({ ok: !f.ok })}>I qualify</button>
          <select aria-label="Field" value={field} onChange={e => set({ field: e.target.value })}><option value="">Any field</option>{fields.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
          <select aria-label="Pay" value={f.pay} onChange={e => set({ pay: Number(e.target.value) })}>{PAY.map(n => <option key={n} value={n}>{n ? `$${n / 1000}k and up` : 'Any pay'}</option>)}</select>
        </div>
      )}
      <nav className="menulist jobs">
        {flight.map(id => {
          const mine = list.filter(({ o }) => boards(o) === id)
          return <MenuRow key={id} dim={mine.every(({ s }) => s.status === 'no')} icon={iconOf(LADDERS[id].icon)} title={careerById(id).name} right={`Up to ${short(Math.max(...mine.map(({ o }) => o.pay)))}`} note={`${mine.length} companies. Pick a type, then a company`} onClick={() => open('aerojobs', id)} />
        })}
        {list.filter(({ o }) => !flight.includes(boards(o))).map(({ o, s }) => (
          <MenuRow key={o.id} dim={s.status === 'no' || o.status === 'rejected'} icon={iconOf(LADDERS[o.careerId].icon)} title={o.title} right={money(o.pay)}
            note={<>{o.employer.replace(/^[a-z]/, c => c.toUpperCase())}{o.city !== life.city ? `, ${cityById(o.city).name}` : ''}{o.status === 'rejected' ? <Status s={s} word="Passed on you" /> : s.status === 'close' ? <Status s={s} /> : null}</>} onClick={() => setPick(o)} />
        ))}
      </nav>
      {all.length > 0 && !list.length && <p className="note pad">Nothing matches those filters this year.</p>}
      {pick && <JobSheet life={life} o={pick} onClose={() => setPick(null)} />}
    </Page>
  )
}
