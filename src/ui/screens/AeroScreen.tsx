import { useState } from 'react'
import type { Life } from '../../engine'
import { AERO } from '../../engine/data'
import { CLEAR_WORDS, JUDGE_TIP, aeroKind, aeroMoves, aeroRow, aeroTitle, buildOf, clearStanding, employerOf, gateName, gateOdds, ladderEnd, paceOf, stageOf, stockOpen, topStep, type Move } from '../../engine/careers/aero'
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
/** This employer's own titles, both ladders, with the step you are on. */
function Steps({ life, note }: { life: Life; note: string | null }) {
  const job = life.career.job!
  const e = employerOf(job.employer)
  const path = job.careerId === 'aerospace_mgmt' ? 'aerospace_mgmt' : 'aerospace'
  return (
    <Section title={`Titles at ${job.employer}`} aside={path === 'aerospace' ? 'Technical' : 'Management'}>
      {Array.from({ length: topStep(e, path) + 1 }, (_, i) => <Row key={i} label={i === job.level ? <b className="youhere">{job.title}</b> : aeroTitle(life, path, i, job.employer)} value={pay(aeroRow(life, path, i, job.employer))} />)}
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
/** Titles and pay at any employer in the field, because the same word means different things at different ones. */
export function EmployerLadders({ life, path }: { life: Life; path: 'aerospace' | 'aerospace_mgmt' }) {
  const mine = life.career.job && employerOf(life.career.job.employer)
  const [id, setId] = useState(mine && life.career.job!.careerId.startsWith('aerospace') ? mine.id : AERO.employers[0].id)
  const e = AERO.employers.find(x => x.id === id)!
  const k = AERO.kinds[e.kind]
  const name = (x: typeof e) => x.name || 'A startup'
  return (
    <Section title="At each employer">
      <label className="field"><span>Titles differ from one building to the next</span><select aria-label="Employer" value={id} onChange={x => setId(x.target.value)}>
        {(Object.keys(AERO.kinds) as (keyof typeof AERO.kinds)[]).map(x => <optgroup key={x} label={AERO.kinds[x].name}>{AERO.employers.filter(y => y.kind === x).map(y => <option key={y.id} value={y.id}>{name(y)}</option>)}</optgroup>)}
      </select></label>
      <p className="note">{k.blurb}</p>
      {Array.from({ length: topStep(e, path) + 1 }, (_, i) => <Row key={i} label={aeroTitle(life, path, i, e.name)} value={pay(aeroRow(life, path, i, e.name))} />)}
      {path === 'aerospace' && <p className="note">{e.kind === 'defense' ? AERO.meaning.principal : e.id === 'boeing' ? AERO.meaning.senior : ''}</p>}
    </Section>
  )
}
export const AeroRow = ({ life, onClick }: { life: Life; onClick: () => void }) => {
  const a = life.career.aero!
  const p = a.program
  return <MenuRow icon={icons.rocket} title={p ? `The ${p.name}` : 'Aerospace'} note={p ? `${stageOf(p).name}. ${healthWord(p.health)}` : a.stock.length ? 'Your stock and what you can do next' : 'Your judgment, your clearance and what you can do next'} onClick={onClick} />
}
