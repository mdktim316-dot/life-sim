import { useState } from 'react'
import type { CoachPlan, CoachSeason, Life } from '../../engine'
import { COACHING, PROS } from '../../engine/data'
import { HEAD, LANES, coachCraft, coachOf, coachPath, coachStep, coaching, hallOf, hallStanding, laneNow, leagueFor, ordinal, planNow, planOpen, planOptions, recordOf, rowFor, seatWord, unitName } from '../../engine/careers/coach'
import { Bar, Details, MenuRow, Needs, Page, Row, Section, Sheet } from '../parts'
import { icons } from '../icons'
import { money, plural, short } from '../format'
import { act, open } from '../store'

const upper = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
const skillWord = (n: number) => (n >= 85 ? 'One of the best' : n >= 70 ? 'Respected' : n >= 52 ? 'Solid' : n >= 36 ? 'Learning' : 'New')
const PLAN: [keyof CoachPlan, string][] = [['scheme', 'Scheme'], ['staff', 'Staff'], ['roster', 'Players'], ['star', 'Your star player']]
const ROSTER = { hs: 'Building the team', college: 'Recruiting', pro: 'The draft' }

/** Your team, the calls that are yours to make, how safe you are, every season, and how close the Hall is. */
export function CoachScreen({ life: real }: { life: Life }) {
  const [pick, setPick] = useState<keyof CoachPlan | null>(null)
  // Reading a page never changes a life, so a coach from an old save is filled in on a copy
  const life = real.career.coach ? real : { ...real, career: { ...real.career } }
  const me = coachOf(life)
  const job = coaching(life) ? life.career.job! : null
  const all = recordOf(me.seasons)
  const head = recordOf(me.seasons.filter(s => s.level === HEAD))
  const titles = me.seasons.filter(s => s.champ).length
  const step = job ? coachStep(life) : null
  const lane = laneNow(life)
  const called = me.called === life.turn
  const name = (what: keyof CoachPlan, label: string) => (what === 'roster' ? ROSTER[lane] : label)
  const hall = hallStanding(life)
  const need = COACHING.legacy.need
  return (
    <Page title="Coaching" aside={job ? COACHING.lanes[lane].name : undefined}>
      <div className="hero small">
        <small>{job ? upper(job.employer) : 'Between teams'}</small>
        <strong>{job ? job.title : me.seasons.length ? `${all.w}-${all.l}` : 'No team yet'}</strong>
        <span className="muted">{job ? `${money(job.pay)} a year. ${me.seasons.length ? `${all.w}-${all.l} over ${plural(me.seasons.length, 'season')}` : 'First season ahead'}` : plural(me.seasons.length, 'season')}</span>
        <div className="meter wide"><span>Coaching skill</span><Bar value={coachCraft(life)} tone="own" /><b>{skillWord(me.craft)}</b></div>
        {job && <div className="meter wide"><span>Pressure on you</span><Bar value={me.seat} tone={me.seat >= 35 ? 'low' : 'plain'} /><b>{seatWord(me.seat)}</b></div>}
      </div>
      {job && job.level >= 3 && me.seat >= 35 && <p className="warn">Another year like the last one could cost you the job.</p>}
      {job && (
        <Section title="Your calls" aside="Until you change them">
          <nav className="menulist flat">{PLAN.map(([what, label]) => (planOpen(life, what)
            ? <MenuRow key={what} title={name(what, label)} note={planNow(life, what).name} onClick={() => setPick(what)} />
            : <MenuRow key={what} dim title={name(what, label)} note={what === 'staff' ? 'Yours once you are a coordinator' : 'Yours once you are a head coach'} onClick={() => setPick(what)} />))}
          </nav>
        </Section>
      )}
      <nav className="menulist">
        {!life.career.retired && <MenuRow icon={icons.tag} title={job ? 'See who else would hire you' : 'Call around for a job'} note={called ? 'You called around this year' : 'High schools, colleges and the pros. Nothing changes until you say yes'} onClick={() => { if (!called) act({ t: 'coach', what: 'call', id: '' }) }} dim={called} />}
        <MenuRow icon={icons.ladder} title="Your path" note={coachPath(life).titles.filter(Boolean).join(', ')} onClick={() => open('ladder', 'coaching')} />
      </nav>
      <Section title="Hall of Fame as a coach" aside={me.hall === 'in' ? 'In' : `${Math.floor(me.legacy)} of ${need}`}>
        <div className="meter wide"><span>Legacy</span><Bar value={me.legacy} max={need} tone="own" /><b>{me.hall === 'in' ? 'Voted in' : `${Math.min(100, Math.floor(me.legacy / need * 100))}%`}</b></div>
        <p className="note">{me.hall === 'in' ? `You are in ${hallOf(life)}.` : `Reach ${need} and ${hallOf(life)} votes you in.`} It is separate from getting in as a player.</p>
        {me.hall !== 'in' && <Needs s={hall} />}
        {life.sport.pro && life.sport.pro.seasons > 0 && <Row label="As a player" value={life.sport.pro.hall === 'in' ? 'In' : life.sport.pro.hall === 'out' ? 'Not voted in' : `${Math.round(life.sport.pro.points)} of ${PROS.hallPoints.need}`} />}
        <Details label="What adds to it">
          <Row label="Winning a title" note="Head coach, coordinator, assistant" value={`${COACHING.legacy.head.title} / ${COACHING.legacy.coord.title} / ${COACHING.legacy.assistant.title}`} />
          <Row label="Reaching the last game" note="As a head coach" value={COACHING.legacy.head.final} />
          <Row label="Coach of the Year" value={`${COACHING.legacy.head.award[0]} to ${COACHING.legacy.head.award[1] * 2}`} />
          <Row label="Making the playoffs" note="As a head coach" value={COACHING.legacy.head.playoffs} />
          <Row label="A winning season" note="As a head coach" value={COACHING.legacy.head.winning} />
          <Row label="A top unit as a coordinator" note="First place, or the top quarter" value={`${COACHING.legacy.coord.award + COACHING.legacy.coord.top} / ${COACHING.legacy.coord.top}`} />
          <p className="note">The pros count {COACHING.lanes.pro.weight} times, big colleges in full, small ones about half, and high school {COACHING.lanes.hs.weight} times.</p>
        </Details>
      </Section>
      {job && step && <Section title={`Next: ${coachPath(life).titles[step.level]!.toLowerCase()}`}><p className="note">At {job.employer}. A smaller place asks for less.</p><Needs s={{ needs: step.needs, status: step.needs.every(n => n.ok) ? 'ready' : 'no', odds: 0 }} /></Section>}
      <Section title="Your record" aside={me.seasons.length ? plural(me.seasons.length, 'season') : undefined}>
        {me.seasons.length ? <>
          <div className="facts three"><div><b>{all.w}-{all.l}</b><small>Every team</small></div><div><b>{head.w + head.l ? `${head.w}-${head.l}` : 'None yet'}</b><small>As head coach</small></div><div><b>{titles}</b><small>{titles === 1 ? 'Title' : 'Titles'}</small></div></div>
          <div className="seasons">{[...me.seasons].reverse().map((s, i) => <Year key={i} s={s} />)}</div>
        </> : <p className="note">Your first season goes here: wins, losses, the playoffs, awards and where your {unitName(life)} ranked.</p>}
      </Section>
      <Details label="What each level pays">
        {coachPath(life).titles.map((t, level) => t && <Row key={level} label={t} note={LANES.filter(l => COACHING.lanes[l].craft[level] !== null).map(l => `${l === 'pro' ? PROS.leagues[leagueFor(life)].name : l === 'hs' ? 'High school' : 'Big college'} ${short(rowFor(life, l, level, 2)[1])}`).join(', ')} value="" />)}
        <p className="note">The middle of the range. High school pay includes teaching.</p>
      </Details>
      {pick && <Sheet title={name(pick, PLAN.find(p => p[0] === pick)![1])} onClose={() => setPick(null)}>
        {!planOpen(life, pick) && <p className="note">Somebody above you makes this call for now. This is what it looks like.</p>}
        {pick === 'scheme' && <p className="note">A new one costs you some of its first year while people learn it.</p>}
        <div className="list pick1 tap">{planOptions(life, pick).map(o => (
          <button key={o.id} disabled={!planOpen(life, pick)} aria-pressed={planOpen(life, pick) && planNow(life, pick).id === o.id} onClick={() => { act({ t: 'coach', what: pick, id: o.id }); setPick(null) }}><span>{o.name}<small>{o.detail}</small></span>{planOpen(life, pick) && planNow(life, pick).id === o.id && <b>Now</b>}</button>
        ))}</div>
      </Sheet>}
    </Page>
  )
}
function Year({ s }: { s: CoachSeason }) {
  const won = [...(s.champ ? [s.post] : []), ...s.awards]
  return (
    <article className="season">
      <header><div><b>{upper(s.team)}</b><small>Age {s.age}. {s.title}</small></div><strong>{s.w}-{s.l}<small>Record</small></strong></header>
      <dl><div><dt>{upper(s.unit)} rank</dt><dd>{ordinal(s.rank)} of {s.of}</dd></div><div><dt>Legacy</dt><dd>+{s.pts}</dd></div></dl>
      {!s.champ && <p>{s.post}</p>}
      {won.length > 0 && <ul>{won.map(a => <li key={a}>{a}</li>)}</ul>}
    </article>
  )
}
export const CoachRow = ({ life, onClick }: { life: Life; onClick: () => void }) => {
  const me = life.career.coach
  const { w, l } = recordOf(me?.seasons ?? [])
  return <MenuRow icon={icons.star} title={coaching(life) ? 'Your team' : 'Coaching'} note={`${me?.seasons.length ? `${w}-${l}. ` : ''}Your calls, your record and the Hall of Fame`} onClick={onClick} />
}
