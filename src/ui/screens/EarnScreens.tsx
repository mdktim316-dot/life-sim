import { fundStanding } from '../../engine/equity'
import { advisedOn, partnerPut, partnerStanding, type FormPick } from '../../engine/forms'
import { CpaWall, FormCards, PartnerPick, TaxPick } from './FormScreen'
import { allFirms, firmFrom, formOf, kindOf, tieOf, withManager } from '../../engine/firms'
import { holdName } from '../../engine/systems/firm'
import { useState } from 'react'
import type { Hours, Life, Opening } from '../../engine'
import { BUSINESSES, FIRMS, FORMS, LADDERS, LOANS, PART_TIME, PATHS, balance, careerById, type PartTime } from '../../engine/data'
import { activityBlock, activityCost, doneThisYear, gigs, lockedActivities, timeLeft } from '../../engine/systems/activities'
import { hourly, partPay, partStanding, recruiterStanding } from '../../engine/systems/hiring'
import { gradeTarget } from '../../engine/systems/school'
import { canDraft, proWord } from '../../engine/systems/pro'
import { entryStanding } from '../../engine/standing'
import { brandOf, contractLeft, openingStanding, payBand } from '../../engine/systems/career'
import { Efforts, LockRow, MenuRow, Needs, Page, Pick, Row, Sheet, Status } from '../parts'
import { money, plural } from '../format'
import { icons, iconOf } from '../icons'
import { act, open } from '../store'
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
        {all.map(({ p, s }) => <MenuRow key={p.id} dim={s.status === 'no'} icon={iconOf(p.icon)} title={p.title} note={p.id === now ? `${hours[life.edu.hours]} hours a week, ${money(partPay(life))} a year` : p.detail} tag={p.id === now ? 'Yours' : undefined} right={`$${hourly(life, p).toFixed(2)}`} onClick={() => setPick(p)} />)}
      </nav>
      {pick && s && (
        <Sheet title={pick.title} onClose={() => setPick(null)} foot={pick.id === now ? <button className="ghost" onClick={() => { act({ t: 'partJob', id: null, hours: 'none' }); setPick(null) }}>Quit this job</button> : undefined}>
          <p className="note">{pick.detail} ${hourly(life, pick).toFixed(2)} an hour.</p>
          {pick.id === now && life.career.partProgress && <p className="note">{life.career.partProgress.employer} · {plural(life.career.partProgress.years, 'year')}. Small raises and a chance at full-time work from year {PATHS.partTime.progress.years}.</p>}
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
          return <MenuRow key={g.id} dim={!!no || done} icon={icons.gig} title={g.name} note={done ? 'Done for this year' : no ?? `${g.detail}. ${plural(g.hours, 'hour')} a week${activityCost(life, g) ? `, costs ${money(activityCost(life, g))}` : ''}`} right={`${money(lo)}+`.replace('+', hi > lo ? '+' : '')} onClick={() => act({ t: 'do', id: g.id })} />
        })}
        {lockedActivities(life, 'gig').map(({ a, need }) => <LockRow key={a.id} icon={icons.gig} title={a.name} what={a.detail + '.'} need={`${need}.`} />)}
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
  const list = life.career.openings.filter(o => o.via === 'recruiter' && o.status === 'open' && openingStanding(life, o).status === 'ready')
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

const RISK = (n: number) => (n < 0.02 ? 'Rarely close' : n < 0.045 ? 'Some close' : n < 0.08 ? 'Many close' : 'Most close')
/** Your name on the sign. What it takes, what it costs and what it could turn into. */
export function BusinessScreen({ life, id }: { life: Life; id?: string }) {
  const [pick, setPick] = useState<string | null>(id ?? null)
  const own = allFirms(life)
  const fund = fundStanding(life)
  const row = (def: (typeof BUSINESSES)[number]) => { const mine = own.some(o => o.job.careerId === def.id); const s = entryStanding(life, def, 0); return <MenuRow key={def.id} dim={s.status !== 'ready'} icon={iconOf(LADDERS[def.id].icon)} title={def.name} note={s.status === 'ready' ? 'You could open one today' : `${s.needs.filter(n => !n.ok).length} to go`} tag={mine ? 'Yours' : undefined} right={money(def.startCost!)} onClick={() => setPick(def.id)} /> }
  return (
    <Page title="Start a Business">
      {own.length > 0 && <p className="note pad">{own.length === 1 ? 'You own one already. The next one opens next to it.' : `You own ${own.length}. The next one opens next to them.`}</p>}
      {FIRMS.shelves.map(shelf => <section key={shelf.name} className="fieldgroup"><h2>{shelf.name}</h2><nav className="menulist">{shelf.kinds.map(k => row(careerById(k)))}</nav></section>)}
      <section className="fieldgroup"><h2>With other people's money</h2><nav className="menulist"><MenuRow dim={!life.fund?.own && fund.status !== 'ready'} icon={icons.bank} title="Private equity firm" note={life.fund?.own ? 'You run one already' : <>Buy companies, make them worth more and sell them. <Status s={fund} /></>} onClick={() => open('fund')} /></nav></section>
      {pick && <OpenSheet key={pick} life={life} id={pick} onClose={() => setPick(null)} />}
    </Page>
  )
}
/** The day you open one: what it costs, who runs it, and the parent company the second one needs. */
function OpenSheet({ life, id, onClose }: { life: Life; id: string; onClose: () => void }) {
  const def = careerById(id)
  const own = allFirms(life)
  const job = life.career.job?.firm ? null : life.career.job
  const bound = contractLeft(life) > 0
  const first = own.length > 0 && !life.holding
  const [keep, setKeep] = useState<'job' | 'leave'>(job ? 'job' : 'leave')
  const [name, setName] = useState(holdName(life))
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormPick>({ form: 'llc' })
  const [who, setWho] = useState<string | null>(null)
  const [share, setShare] = useState(FORMS.split.options[0])
  const s = entryStanding(life, def, 0)
  const pay = payBand(life, def.id, 0, life.city)
  const ready = s.status === 'ready'
  const managed = (job && keep === 'job') || (life.career.retired && own.length > 0)
  const fee = first && !(job && keep === 'leave' && !own.length) ? FIRMS.several.fee : 0
  const row = formOf(form)
  const paper = row.start + (form.asS ? FORMS.sTax.start : 0)
  const paid = row.partner ? partnerPut(def.id, share) : 0
  const total = def.startCost! + fee + paper
  const short = ready && life.money.cash < total
  const teamed = !row.partner || partnerStanding(life, life.people.find(p => p.id === who), paid).status === 'ready'
  const ties = own.length ? tieOf(life, { id: '', careerId: id }) : null
  return (
    <Sheet title={def.name} onClose={onClose} foot={step === 1 ? <><button className="ghost" onClick={() => open('ladder', def.id)}>See the ladder</button><button className="go" disabled={!ready || !!life.edu.k12 || life.money.cash < def.startCost! + fee} onClick={() => setStep(2)}>{life.edu.k12 ? 'After high school' : !ready ? 'Not yet' : life.money.cash < def.startCost! + fee ? `${money(def.startCost! + fee)} needed` : 'Pick a type'}</button></> : <><button className="ghost" onClick={() => setStep(1)}>Back</button><button className="go" disabled={!ready || !!life.edu.k12 || short || !teamed} onClick={() => { if (act({ t: 'startCareer', careerId: def.id, ...(own.length || keep === 'job' ? { keep: true } : {}), ...(first ? { holding: name } : {}), ...form, ...(row.partner && who ? { partner: who, share } : {}) })) onClose() }}>{life.edu.k12 ? 'After high school' : !ready ? 'Not yet' : short ? `${money(total)} needed` : !teamed ? 'Pick a partner' : `Open ${brandOf(life, def)}`}</button></>}>
      {step === 2 && <>
        <p className="note">Every business is one of these on paper. You can change it later for a fee.</p>
        <FormCards value={form.form} onPick={x => setForm({ form: x })} />
        {form.form === 'llc' && <TaxPick value={!!form.asS} onPick={asS => setForm({ form: 'llc', ...(asS ? { asS: true as const } : {}) })} />}
        {row.partner && <PartnerPick life={life} limited={row.partner === 'limited'} who={who} share={share} put={paid} onWho={setWho} onShare={setShare} />}
        {paper > 0 && <Row label="Paperwork" note="On top of what it costs to open" value={money(paper)} />}
        <CpaWall life={life} f={{ ...firmFrom(def.id, 0, def.name, pay[1], 0), id: 'new', form: form.form, asS: form.asS, boss: managed ? 'manager' : 'you' }} open={advisedOn(life, def.id)} pick={form} onHire={() => act({ t: 'hireCpa', careerId: def.id })} />
      </>}
      {step === 1 && <>
      <p className="note">{def.blurb}</p>
      {first && ready && <><h3>{FIRMS.several.holding.title}</h3><p className="note">{FIRMS.several.holding.text}</p><label className="field"><span>Its name</span><input value={name} maxLength={32} autoComplete="off" onChange={e => setName(e.target.value)} /></label><Row label="To set it up" note={`Then about ${money(FIRMS.several.yearly)} a year`} value={money(FIRMS.several.fee)} /></>}
      <Row label="To open" note={def.startLoan ? `Plus a ${money(def.startLoan)} loan at ${Math.round(LOANS.practice.rate * 100)}%` : 'Paid up front'} value={money(def.startCost!)} />
      {job && !own.length && <Pick label="Your job" value={keep} onPick={setKeep} options={[{ id: 'job', label: 'Keep your job', detail: `A manager runs it while you work at ${job.employer}.` }, { id: 'leave', label: 'Run it yourself', detail: `You leave your job at ${job.employer}.`, ...(bound ? { off: 'You signed a contract' } : {}) }]} />}
      <Row label="A normal first year" note={managed ? 'After the manager is paid' : undefined} value={managed ? `About ${money(withManager(def.id, pay[1]))}` : `${money(pay[0])} to ${money(pay[2])}`} />
      <Row label="After that" note={`Another ${kindOf(def.id).place} costs about ${money(kindOf(def.id).cost)}. Few get past a handful`} value="No ceiling" />
      <Row label="Risk" note="Hard work and good years keep the doors open" value={RISK(def.layoff)} />
      {ties && <Row label="With what you own" note={ties.from[0]?.line ?? 'Nothing in common with your other businesses.'} value={ties.from.length ? `${Math.round((ties.customers + ties.costs) * 100)}% more profit` : 'No help'} tone={ties.from.length ? 'good' : undefined} />}
      {own.length > 0 && !managed && <p className="note">You would run it yourself on top of what you have. {FIRMS.several.hours} hours a week, and everything you run gets less of you until you hire managers.</p>}
      <h3>{ready ? 'You are ready' : 'What you are missing'}</h3><Needs s={ready ? s : { ...s, needs: s.needs.filter(n => !n.ok) }} />
      </>}
    </Sheet>
  )
}

export function SpecialScreen({ life }: { life: Life }) {
  return (
    <Page title="Special Careers">
      <nav className="menulist">{PATHS.special.map(x => x.open ? <MenuRow key={x.name} icon={iconOf(x.icon)} title={x.name} note={life.sport.pro ? proWord(life) : x.detail} tag={canDraft(life) ? 'Draft' : undefined} onClick={() => open(life.sport.pro ? 'pro' : 'road')} /> : <div key={x.name} className="menurow dim"><i>{iconOf(x.icon)}</i><span><b>{x.name}</b><small>{x.detail}</small></span><em>Later</em></div>)}</nav>
      <p className="note pad">The ones marked Later are not built yet.</p>
    </Page>
  )
}
