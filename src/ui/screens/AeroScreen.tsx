import { useState, type ReactNode } from 'react'
import type { Life, Opening } from '../../engine'
import type { AeroKind } from '../../engine/types'
import { AERO, careerById, cityById, type AeroEmployer } from '../../engine/data'
import { openingStanding } from '../../engine/systems/career'
import { JobSheet } from './JobsScreen'
import { CLEAR_WORDS, JUDGE_TIP, aeroKind, aeroMoves, aeroRow, buildOf, clearStanding, employerOf, gateName, gateOdds, ladderEnd, paceOf, stageOf, stepsOf, stockOpen, type Move } from '../../engine/careers/aero'
import { Bar, Details, MenuRow, Needs, Page, Row, Section, Sheet, Status, Sure } from '../parts'
import { icons } from '../icons'
import { money, plural, short } from '../format'
import { act, open } from '../store'

const upper = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
const healthWord = (n: number) => (n >= 75 ? 'Strong' : n >= 55 ? 'On track' : n >= 38 ? 'Behind' : 'In trouble')
const judgeWord = (n: number) => (n >= 85 ? 'People bring you theirs' : n >= 68 ? 'Trusted' : n >= 50 ? 'Solid' : n >= 35 ? 'Learning' : 'New')

/** The program you are on, how good your calls are, the clearance, the stock and every move the job allows. */
export function AeroScreen({ life }: { life: Life }) {
  const [pick, setPick] = useState<string | null>(null)
  const a = life.career.aero
  const job = life.career.job
  if (!a) return <Page title="Aerospace"><p className="note pad">You have not worked in aerospace yet.</p></Page>
  const astro = life.career.job?.careerId === 'astronaut'
  const p = a.program
  const kind = aeroKind(life)
  const moves = aeroMoves(life)
  const move = moves.find(m => m.id === pick)
  const stock = a.stock.filter(s => s.value > 0)
  const clear = kind === 'defense' || a.clear.state !== 'none'
  const end = ladderEnd(life)
  const row = (m: Move) => <MenuRow key={m.id} dim={m.standing.status !== 'ready'} title={m.name} note={<>{m.detail}{m.standing.status !== 'ready' && <> <Status s={m.standing} /></>}</>} onClick={() => setPick(m.id)} />
  return (
    <Page title={p ? `The ${p.name}` : 'Aerospace'} aside={kind ? AERO.kinds[kind].short : undefined}>
      {p ? (
        <div className="hero small">
          <small>{upper(p.what)}</small>
          <strong>{stageOf(p).name}</strong>
          <span className="muted">{stageOf(p).plain}</span>
          <ol className="stages" aria-label={`Stage ${p.stage + 1} of ${AERO.stages.length}`}>{AERO.stages.map((s, i) => <li key={s.id} className={i < p.stage ? 'done' : i === p.stage ? 'here' : ''}><i /><small>{s.short}</small></li>)}</ol>
          <div className="meter wide"><span>Program</span><Bar value={p.health} tone={p.health < 38 ? 'low' : 'own'} /><b>{healthWord(p.health)}</b></div>
          <div className="meter wide"><span>Your judgment</span><Bar value={a.judge} tone="own" /><b>{judgeWord(a.judge)}</b></div>
        </div>
      ) : (
        <div className="hero small">
          <small>{astro ? (a.missions ? `Flown ${a.missions === 1 ? 'once' : `${a.missions} times`}` : 'Waiting for a flight') : a.flights ? plural(a.flights, 'first flight') : 'Between programs'}</small>
          <strong>{astro ? 'The astronaut office' : job ? 'No program right now' : 'Not in aerospace now'}</strong>
          <div className="meter wide"><span>Your judgment</span><Bar value={a.judge} tone="own" /><b>{judgeWord(a.judge)}</b></div>
        </div>
      )}
      {p && p.stage < 5 && <Row label={`Next: ${gateName(p)}`} note={p.stage === 3 ? `${upper(buildOf(p).testPlain)}. A healthy program and good judgment make it go well` : 'A healthy program and good judgment make it go well'} value={<>{Math.round(gateOdds(life) * 100)}% ready<small>{(n => (n <= 1 ? 'This year' : `In ${n} years`))(paceOf(life, p.stage) - p.years)}</small></>} />}
      <p className="note">Engineering judgment is how often your calls turn out right. {JUDGE_TIP}</p>
      {moves.length > 0 && <Section title="What you can do"><nav className="menulist flat">{moves.map(row)}</nav></Section>}
      {a.school && <Row label={a.school.id === 'tps' ? AERO.moves.tps.name : AERO.moves.night.name} note="It finishes by itself if you stay in the field" value={`${plural(a.school.left, 'year')} to go`} />}
      {clear && (
        <Section title="Security clearance" aside={CLEAR_WORDS[a.clear.state]}>
          <p className="note">{a.clear.state === 'held' ? 'They keep checking. Debt, bad credit, a bankruptcy or an arrest can put it back under review.' : a.clear.state === 'waiting' ? 'It takes most of a year, longer if something on the form needs a second look. You do unclassified work until then.' : 'Some defense jobs need one, and so does moving up there. This is what they look at.'}</p>
          <Needs s={clearStanding(life)} />
        </Section>
      )}
      {stock.length > 0 && <nav className="menulist flat"><MenuRow icon={icons.money} title="Company stock" note={`${money(stock.reduce((n, x) => n + x.value, 0))}${stock.some(stockOpen) ? ', and some of it can be sold this year' : ' on paper'}. It is with your investments`} onClick={() => open('invest')} /></nav>}
      {job && kind && !astro && <Steps life={life} note={end} />}
      <Words />
      {move && <MoveSheet m={move} onClose={() => setPick(null)} />}
    </Page>
  )
}
/** Stock from every aerospace job, on the investing page with everything else you own. */
export function StockList({ life }: { life: Life }) {
  const [sell, setSell] = useState<string | null>(null)
  const stock = (life.career.aero?.stock ?? []).filter(s => s.value > 0)
  const selling = stock.find(s => s.employer === sell)
  if (!stock.length) return null
  return (
    <Section title="Company stock">
      <nav className="menulist flat">{stock.map(s => <MenuRow key={s.employer} dim={!stockOpen(s)} title={s.employer} right={short(s.value)} note={stockOpen(s) ? 'You can sell it this year' : AERO.kinds[employerOf(s.employer).kind].madeup ? 'Worth this on paper. It pays only if somebody buys the company or it goes public' : 'Private. A window to sell opens every few years'} onClick={() => stockOpen(s) && setSell(s.employer)} />)}</nav>
      {selling && <Sure strip="green" title={`Sell your ${selling.employer} stock?`} yes="Sell it" text={`It is worth ${money(selling.value)}. After ${Math.round(AERO.moves.sell.tax * 100)}% for taxes you keep about ${money(selling.value * (1 - AERO.moves.sell.tax))}.`} onYes={() => act({ t: 'aero', id: `sell:${selling.employer}` })} onClose={() => setSell(null)} />}
    </Section>
  )
}
const GO: Record<string, string> = { lead: 'Move to management', bench: 'Go back', clear: 'Fill in the form', night: 'Sign up', tps: 'Apply', astronaut: 'Send it in' }
function MoveSheet({ m, onClose }: { m: Move; onClose: () => void }) {
  const ready = m.standing.status === 'ready'
  return (
    <Sheet title={m.name} onClose={onClose} foot={<button className="go" disabled={!ready} onClick={() => { act({ t: 'aero', id: m.id }); onClose() }}>{ready ? GO[m.id] : 'Not yet'}</button>}>
      <p className="story">{m.detail}</p>
      {m.id === 'astronaut' && ready && <p className="note">Meeting the list gets you read, not picked. Everybody they read meets the list.</p>}
      {m.standing.needs.length > 0 && <Needs s={m.standing} />}
    </Sheet>
  )
}
/** This employer's own titles, on the ladder you are climbing. */
function Steps({ life, note }: { life: Life; note: string | null }) {
  const job = life.career.job!
  const e = employerOf(job.employer)
  return (
    <Section title={`Titles at ${job.employer}`} aside={job.careerId === 'aerospace' ? 'Technical' : 'Management'}>
      {stepsOf(e, job.careerId).map(s => <Row key={s.level} label={s.level === job.level ? <b className="youhere">{job.title}</b> : [s.title].flat().join(' or ')} value={pay(aeroRow(life, job.careerId, s.level, job.employer))} />)}
      {note && <p className="note">{note}</p>}
    </Section>
  )
}
const pay = (r: readonly number[]) => `${short(r[0])} to ${short(r[2])}`
/** Every term the game uses, in a few plain words. */
export function Words() {
  const [q, setQ] = useState('')
  const list = AERO.terms.filter(t => !q || `${t.word} ${t.plain}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.word.localeCompare(b.word))
  return (
    <Details label="What the words mean">
      <label className="field"><span>Look one up</span><input value={q} onChange={e => setQ(e.target.value)} placeholder="flutter, PDR, margin" autoComplete="off" /></label>
      <dl className="glossary">{list.map(t => <div key={t.word}><dt>{upper(t.word)}</dt><dd>{t.plain}</dd></div>)}</dl>
      {!list.length && <p className="note">Nothing by that name.</p>}
    </Details>
  )
}
const nameOf = (e: AeroEmployer) => e.name || 'A rocket startup'
const TYPES = ['space', 'defense', 'commercial', 'gov', 'startup'] as AeroKind[]
const typeIcon: Record<AeroKind, ReactNode> = { space: icons.rocket, defense: icons.badge, commercial: icons.plane, gov: icons.bank, startup: icons.flame }
/** Two taps to a company: the type of work, then the name. pick draws what the second tap opens. */
export function TypeThenCompany({ of = AERO.employers, value, row }: { of?: AeroEmployer[]; value?: (all: AeroEmployer[]) => string; row: (e: AeroEmployer, name: string) => ReactNode }) {
  const [type, setType] = useState<AeroKind | null>(null)
  const inType = (k: AeroKind) => of.filter(e => e.kind === k)
  if (!type) return (
    <Section title="1. Pick a type">
      <nav className="menulist flat">{TYPES.filter(k => inType(k).length).map(k => <MenuRow key={k} icon={typeIcon[k]} title={AERO.kinds[k].short} right={value?.(inType(k))} note={k === 'startup' ? 'Made-up companies, small and risky' : inType(k).map(nameOf).join(', ')} onClick={() => setType(k)} />)}</nav>
    </Section>
  )
  return (
    <Section title="2. Pick a company" aside={AERO.kinds[type].short}>
      <p className="note">{AERO.kinds[type].blurb}</p>
      <nav className="menulist flat">{inType(type).map(e => row(e, nameOf(e)))}</nav>
      <button className="link" onClick={() => setType(null)}>Pick a different type</button>
    </Section>
  )
}
/** This year's aerospace openings, a type first and then a company, each at the step that fits you there. */
export function AeroJobs({ life, path }: { life: Life; path: string }) {
  const [pick, setPick] = useState<Opening | null>(null)
  const list = life.career.openings.filter(o => o.careerId === path && o.via !== 'recruiter')
  const at = (e: AeroEmployer) => list.find(o => employerOf(o.employer) === e)
  const best = (all: AeroEmployer[]) => `Up to ${short(Math.max(...all.map(e => at(e)!.pay)))}`
  return (
    <Page title={careerById(path).name} aside={list.length ? `${list.length} companies` : undefined}>
      {!list.length ? <p className="note pad">None of these companies has an opening for you this year.</p> : (
        <TypeThenCompany of={AERO.employers.filter(at)} value={best} row={e => {
          const o = at(e)!
          const s = openingStanding(life, o)
          return <MenuRow key={o.id} dim={s.status === 'no' || o.status === 'rejected'} title={o.employer} right={money(o.pay)} note={<>{o.title}, {cityById(o.city).name}{o.status === 'rejected' ? <> <Status s={s} word="Passed on you" /></> : s.status !== 'ready' ? <> <Status s={s} /></> : null}</>} onClick={() => setPick(o)} />
        }} />
      )}
      {pick && <JobSheet life={life} o={pick} onClose={() => setPick(null)} />}
    </Page>
  )
}
/** Every company's ladder is one more tap away, and only one is ever on the page. */
export const OtherLadders = ({ path, now }: { path: string; now?: AeroEmployer }) => (
  <TypeThenCompany of={AERO.employers.filter(e => e !== now)} row={(e, name) => <MenuRow key={e.id} title={name} note={`${stepsOf(e, path).length} steps`} onClick={() => open('ladder', `${path}:${e.id}`)} />} />
)
export const AeroRow = ({ life, onClick }: { life: Life; onClick: () => void }) => {
  const a = life.career.aero!
  const p = a.program
  return <MenuRow icon={icons.rocket} title={p ? `The ${p.name}` : 'Aerospace'} note={p ? `${stageOf(p).name}. ${healthWord(p.health)}` : a.stock.length ? 'Your stock and what you can do next' : 'Your judgment, your clearance and what you can do next'} onClick={onClick} />
}
