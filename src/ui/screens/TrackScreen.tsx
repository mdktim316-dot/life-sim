import { useState } from 'react'
import type { Life } from '../../engine'
import { TRACKING, careerById, type Track } from '../../engine/data'
import { exits, familyFor, lineMoves, moveCost, payAfter, trackOf, trackStanding, trackWords, trackYears, tracksFor, type Line } from '../../engine/systems/tracks'
import { trackById } from '../../engine/data'
import { jobTitle } from '../../engine/systems/career'
import { MenuRow, Needs, Page, Row, Section, Sheet, Status, needText } from '../parts'
import { money, plural } from '../format'
import { act } from '../store'

const upper = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())

/** What you specialize in, what else the job can become, and what moving would cost. */
export function TrackScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<string | null>(null)
  const [line, setLine] = useState<string | null>(null)
  const job = life.career.job
  const family = familyFor(life)
  if (!job || !family) return <Page title="Specialty"><p className="note pad">This job has no specialties to pick from.</p></Page>
  const now = trackOf(life)
  const training = life.career.training
  const rest = tracksFor(life).filter(t => t.id !== now?.id && t.id !== training?.track).map(t => ({ t, s: trackStanding(life, t) }))
  const ready = rest.filter(x => x.s.status === 'ready')
  const later = rest.filter(x => x.s.status !== 'ready')
  const lines = lineMoves(life)
  const row = ({ t, s }: { t: Track; s: ReturnType<typeof trackStanding> }) => (
    <MenuRow key={t.id} dim={s.status !== 'ready'} title={t.name} note={<>{trackWords(t)}.{s.status !== 'ready' && <> <Status s={s} /></>}</>} onClick={() => setPick(t.id)} />
  )
  const picked = rest.find(x => x.t.id === pick)
  const moving = lines.find(l => l.careerId === line)
  return (
    <Page title="Specialty" aside={family.name}>
      <div className="hero small">
        <small>{training ? 'In training' : now ? `${plural(trackYears(life, now.id), 'year')} in it` : 'You do a bit of everything'}</small>
        <strong>{training ? trackById(training.track).name : now?.name ?? 'Generalist'}</strong>
        <span className="muted">{training ? `${plural(training.left, 'year')} to go at ${money(job.pay)} a year. ${trackById(training.track).blurb}` : now ? `${now.blurb} ${upper(trackWords(now))}.` : `Picking a ${family.word} changes your pay, your hours and where you can go next. The first ${TRACKING.pivot.easy} years in one are free to change.`}</span>
      </div>
      {now && !training && <Doors life={life} t={now} />}
      {ready.length > 0 && <Section title={now ? 'Where you could move' : 'Open to you now'}><nav className="menulist flat">{ready.map(row)}</nav></Section>}
      {later.length > 0 && <Section title="Not yet"><nav className="menulist flat">{later.map(row)}</nav></Section>}
      {lines.length > 0 && <Section title="Another side of the firm"><nav className="menulist flat">{lines.map(l => <MenuRow key={l.careerId} dim={l.standing.status !== 'ready'} title={careerById(l.careerId).name} note={<>{jobTitle(life, l.careerId, l.level)}, {money(l.pay)}. <Status s={l.standing} word={l.standing.status === 'ready' ? (l.down ? 'One step back' : 'Same level') : undefined} /></>} onClick={() => setLine(l.careerId)} />)}</nav></Section>}
      {now && !now.title && !training && <div className="exits"><button className="link" onClick={() => act({ t: 'track', id: null })}>Go back to a bit of everything</button></div>}
      {picked && <PickSheet life={life} t={picked.t} s={picked.s} now={now} onClose={() => setPick(null)} />}
      {moving && <LineSheet life={life} l={moving} onClose={() => setLine(null)} />}
    </Page>
  )
}

function Doors({ life, t }: { life: Life; t: Track }) {
  const list = exits(life, t)
  if (!list.length) return null
  return (
    <Section title="Doors it opens">
      {list.map(x => (
        <div className="wayin" key={x.career + x.level}>
          <b>{jobTitle(life, x.career, x.level)}</b>
          <small>{x.why}. {x.standing.status === 'ready' ? 'Look under Jobs.' : `${x.standing.needs.filter(n => !n.ok).map(needText).join('. ')}.`} <Status s={x.standing} /></small>
        </div>
      ))}
    </Section>
  )
}

function PickSheet({ life, t, s, now, onClose }: { life: Life; t: Track; s: ReturnType<typeof trackStanding>; now: Track | null; onClose: () => void }) {
  const job = life.career.job!
  const move = moveCost(life, t)
  const pay = payAfter(life, t, move)
  const fellow = t.fellow && !trackYears(life, t.id)
  const go = fellow ? 'Sign up for the training' : now ? 'Make the move' : 'Pick this'
  return (
    <Sheet title={t.name} onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act({ t: 'track', id: t.id }); onClose() }}>{s.status === 'ready' ? go : 'Not yet'}</button>}>
      <p className="story">{t.blurb}</p>
      <Row label="Pay" note={fellow ? `For ${plural(t.fellow!, 'year')} of training. Then about ${money(payFull(life, t))}` : t.pay > 1 ? 'It keeps climbing for the first two years' : undefined} value={<>{money(job.pay)} to {money(pay)}</>} tone={pay >= job.pay ? 'good' : 'bad'} />
      <Row label="What changes" value={trackWords(t)} />
      {now && <Row label="Cost of moving" value={{ easy: 'Free', back: 'A small dip', near: 'A small dip', late: 'Your time at this level', step: 'One level', first: 'Free' }[move.kind]} note={move.line} />}
      {t.exits.length > 0 && <Row label="Leads to" value={t.exits.map(x => jobTitle(life, x.to, x.level)).join(', ')} />}
      {s.needs.length > 0 && <Needs s={s} />}
    </Sheet>
  )
}
const payFull = (life: Life, t: Track) => Math.round((life.career.job!.pay * (1 + (t.pay - 1))) / 1000) * 1000

function LineSheet({ life, l, onClose }: { life: Life; l: Line; onClose: () => void }) {
  const job = life.career.job!
  const def = careerById(l.careerId)
  return (
    <Sheet title={def.name} onClose={onClose} foot={<button className="go" disabled={l.standing.status !== 'ready'} onClick={() => { act({ t: 'line', careerId: l.careerId }); onClose() }}>{l.standing.status === 'ready' ? 'Make the move' : 'Not yet'}</button>}>
      <p className="story">{def.blurb}</p>
      <Row label="Your job" value={jobTitle(life, l.careerId, l.level)} note={l.line} />
      <Row label="Pay" value={<>{money(job.pay)} to {money(l.pay)}</>} tone={l.pay >= job.pay ? 'good' : 'bad'} />
      <Needs s={l.standing} />
    </Sheet>
  )
}
