import { useState } from 'react'
import type { Hours, Life, Opening } from '../../engine'
import { LADDERS, PART_TIME, PATHS, balance, careerById, type PartTime } from '../../engine/data'
import { activityBlock, activityCost, doneThisYear, gigs, timeLeft } from '../../engine/systems/activities'
import { partPay, partStanding, recruiterStanding } from '../../engine/systems/hiring'
import { gradeTarget } from '../../engine/systems/school'
import { entryStanding } from '../../engine/standing'
import { contractLeft } from '../../engine/systems/career'
import { Efforts, MenuRow, Needs, Page, Sheet, Status } from '../parts'
import { money, plural } from '../format'
import { icons, iconOf } from '../icons'
import { act, open, sayLast } from '../store'
import { JobSheet } from './JobsScreen'

/** By-the-hour work, on top of school or whatever else you do. */
export function PartTimeScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<PartTime | null>(null)
  const now = life.career.part
  const all = PART_TIME.map(p => ({ p, s: partStanding(life, p) })).filter(({ p }) => !p.when.age?.[1] || life.age <= p.when.age[1])
  const order = { ready: 0, close: 1, no: 2 }
  all.sort((a, b) => (b.p.id === now ? 1 : 0) - (a.p.id === now ? 1 : 0) || order[a.s.status] - order[b.s.status] || b.p.rate - a.p.rate)
  const s = pick && partStanding(life, pick)
  const hours = balance(life).school.jobHours
  const student = !!life.edu.k12 || !!life.edu.current
  const choose = (h: Hours) => { if (act({ t: 'partJob', id: pick!.id, hours: h })) setPick(null) }
  return (
    <Page title="Part-Time Jobs">
      <nav className="menulist">
        {all.map(({ p, s }) => <MenuRow key={p.id} dim={s.status === 'no'} icon={iconOf(p.icon)} title={p.title} note={p.id === now ? `${hours[life.edu.hours]} hours a week, ${money(partPay(life))} a year` : p.detail} tag={p.id === now ? 'Yours' : undefined} right={`$${p.rate.toFixed(2)}`} onClick={() => setPick(p)} />)}
      </nav>
      {pick && s && (
        <Sheet title={pick.title} onClose={() => setPick(null)} foot={pick.id === now ? <button className="ghost" onClick={() => { act({ t: 'partJob', id: null, hours: 'none' }); setPick(null) }}>Quit this job</button> : undefined}>
          <p className="note">{pick.detail} ${pick.rate.toFixed(2)} an hour.</p>
          {s.status === 'no' ? <><h3>What you are missing</h3><Needs s={{ ...s, needs: s.needs.filter(n => !n.ok) }} /></> : <>
            <h3>How many hours a week?</h3>
            <Efforts label="Hours" value={pick.id === now ? life.edu.hours : 'none'} onPick={choose} options={(['few', 'lots'] as const).map(h => ({ id: h, label: `${hours[h]} hours`, big: money(partPay(life, pick.id, h)), under: student && h === 'lots' ? `Grades drop to ${gradeTarget(life, { hours: 'lots' }).toFixed(1)}` : h === 'few' ? 'You will barely notice' : 'You will be tired' }))} />
          </>}
        </Sheet>
      )}
    </Page>
  )
}

/** One-off money. Each gig once a year, as long as you have the hours. */
export function GigsScreen({ life }: { life: Life }) {
  const list = gigs(life)
  return (
    <Page title="Gigs" aside={list.length ? `${timeLeft(life)} free hours` : undefined}>
      <nav className="menulist">
        {list.map(({ gig: g, standing: s }) => {
          const done = doneThisYear(life, g.id)
          const no = s.status === 'no' ? s.needs.filter(n => !n.ok).map(n => (n.need === 'Yes' ? `Needs: ${n.label.toLowerCase()}` : `Needs ${n.label.toLowerCase()} ${n.need}`)).join('. ') : done ? null : activityBlock(life, g)
          const [lo, hi] = g.fx.cash as [number, number]
          return <MenuRow key={g.id} dim={!!no || done} icon={icons.gig} title={g.name} note={done ? 'Done for this year' : no ?? `${g.detail}. ${plural(g.hours, 'hour')} a week${activityCost(life, g) ? `, costs ${money(activityCost(life, g))}` : ''}`} right={`${money(lo)}+`.replace('+', hi > lo ? '+' : '')} onClick={() => { if (act({ t: 'do', id: g.id })) sayLast('choice') }} />
        })}
      </nav>
      {!list.length && <p className="note pad">You are {life.age}. Your first business is a lemonade stand, and that starts at 6.</p>}
    </Page>
  )
}

const WANT = [['pay', 'loan', 'Better pay', 'The same work for more money'], ['step', 'ladder', 'A bigger job', 'A step up, if your record backs it'], ['hours', 'clock', 'Better hours', 'Less stress, a little less money'], ['city', 'tower', 'A new city', 'The same job somewhere else']] as const
export function RecruiterScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<Opening | null>(null)
  const s = recruiterStanding(life)
  const called = life.memory.flags.recruiter === life.turn
  const list = life.career.openings.filter(o => o.via === 'recruiter')
  return (
    <Page title="Recruiter">
      <p className="note pad">{s.status !== 'ready' ? 'Recruiters call people who already have a track record.' : called ? (list.length ? 'This is what they found. You would get any of these.' : 'Nothing this year. Try again after you age up.') : 'Tell them the one thing you want most. They only bring jobs you would get.'}</p>
      {s.status !== 'ready' && <Needs s={s} />}
      <nav className="menulist">
        {s.status === 'ready' && !called && WANT.map(([id, icon, title, note]) => <MenuRow key={id} icon={iconOf(icon)} title={title} note={note} onClick={() => act({ t: 'recruiter', want: id })} />)}
        {list.map(o => <MenuRow key={o.id} icon={iconOf(LADDERS[o.careerId].icon)} title={o.title} note={o.employer} right={money(o.pay)} onClick={() => setPick(o)} />)}
      </nav>
      {pick && <JobSheet life={life} o={pick} onClose={() => setPick(null)} />}
    </Page>
  )
}

const FORCES = [['military', 'Enlist', 'Diploma or GED. Housing covered, then the GI Bill'], ['military_officer', 'Become an officer', 'Needs a four-year degree. Better pay from day one']] as const
export function MilitaryScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<string | null>(null)
  const job = life.career.job
  const s = pick ? entryStanding(life, careerById(pick), 0) : null
  return (
    <Page title="Military">
      <nav className="menulist">
        {FORCES.map(([id, title, note]) => {
          const st = entryStanding(life, careerById(id), 0)
          const mine = job?.careerId === id
          return <MenuRow key={id} dim={st.status === 'no' && !mine} icon={icons.medal} title={title} note={mine ? `${job!.title}. ${contractLeft(life) ? `${contractLeft(life)} years left on your contract` : 'Your first contract is done'}` : note} tag={mine ? 'You' : undefined} onClick={() => (mine ? open('work') : setPick(id))} />
        })}
      </nav>
      {pick && s && (
        <Sheet title={careerById(pick).name} onClose={() => setPick(null)} foot={<><button className="ghost" onClick={() => open('ladder', pick)}>See the ranks</button><button className="go" disabled={s.status !== 'ready' || !!life.edu.k12} onClick={() => { if (act({ t: 'startCareer', careerId: pick })) setPick(null) }}>{life.edu.k12 ? 'After graduation' : s.status === 'ready' ? 'Sign up' : 'Not yet'}</button></>}>
          <p className="note">{careerById(pick).blurb}</p>
          <p className="note">You sign for four years and you can't quit early. They pick where you live. After twenty years there is a pension.</p>
          <Status s={s} /><Needs s={s} />
        </Sheet>
      )}
    </Page>
  )
}

export function SpecialScreen() {
  return (
    <Page title="Special Careers" aside="Coming later">
      <nav className="menulist">{PATHS.special.map(x => <div key={x.name} className="menurow dim"><i>{iconOf(x.icon)}</i><span><b>{x.name}</b><small>{x.detail}</small></span><em>Later</em></div>)}</nav>
      <p className="note pad">These are not built yet. Everything else under Career is.</p>
    </Page>
  )
}
