import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Action, Life, Lifestyle } from '../engine'
import { PURSE, TAXES, balance } from '../engine/data'
import { advice, afford, type Afford } from '../engine/systems/afford'
import { canLive, helperOf, helperStanding, runway } from '../engine/systems/purse'
import { budget, cushion, freeCash, lifestyleCost, type Budget } from '../engine/systems/budget'
import { preview } from '../engine/trial'
import text from '../data/results.json'
import { planKids, planView } from '../engine/systems/kids'
import { Bar, Details, Pick, Row, Section, Sure } from './parts'
import { useRoll } from './Pop'
import { money, pct, plural, short } from './format'
import { act } from './store'

const STYLES: { id: Lifestyle; label: string; line: string }[] = [
  { id: 'frugal', label: 'Frugal', line: 'Cook at home, say no a lot.' },
  { id: 'normal', label: 'Normal', line: 'Dinners out, a trip most summers.' },
  { id: 'comfortable', label: 'Comfortable', line: 'You stop checking prices on small things.' },
  { id: 'lavish', label: 'Lavish', line: 'The good table, the good seats.' },
  { id: 'star', label: 'Star', line: 'Two houses, six cars, eleven people at dinner.' },
]
/** The biggest lever on your money, with its price and what it does to you written on it. */
export function Lifestyles({ life }: { life: Life }) {
  const living = balance(life).living
  return (
    <section className="block styles">
      <header><h2>How you live</h2><span className="aside">Rent, food and fun</span></header>
      <div className="tiles" role="radiogroup" aria-label="Lifestyle">
        {STYLES.map(s => {
          const joy = living[s.id].happy
          return (
            <button key={s.id} role="radio" aria-checked={life.lifestyle === s.id} disabled={!canLive(life, s.id)} onClick={() => act({ t: 'lifestyle', value: s.id })}>
              <b>{s.label}</b>
              {canLive(life, s.id) ? <strong>{short(lifestyleCost(life, s.id))}<small> a year</small></strong> : <small>From {short(PURSE.star.income)} a year, or {short(PURSE.star.net)} put away</small>}
              <em className={joy < 0 ? 'bad' : joy > 0 ? 'good' : ''}>{joy ? `Happiness ${joy > 0 ? '+' : ''}${joy}` : 'No change in mood'}</em>
            </button>
          )
        })}
      </div>
      <p className="note">{STYLES.find(s => s.id === life.lifestyle)!.line}{life.edu.current ? ' School covers a normal life. Anything above it is on you.' : ''}</p>
      <GoodLife life={life} />
    </section>
  )
}
/** What big money turned into, and the way out of it. Nothing shows until there is something to pay for. */
function GoodLife({ life }: { life: Life }) {
  const [cut, setCut] = useState(false)
  const { habit, kin } = life.money
  if (habit < 5000 && kin < 1) return null
  const years = runway(life)
  const done = life.memory.flags.cut_star === life.turn
  return (
    <div className="gapup">
      {habit > 0 && <Row label="The good life" note={`What it costs now. It climbs fast, and falls ${Math.round(PURSE.drop * 100)}% a year at most, even if the pay stops`} value={`${money(habit)} a year`} />}
      {kin > 0 && <Row label="Family you help" note="You said yes, and it goes on until you stop it" value={`${money(kin)} a year`} />}
      <p className={years < 3 ? 'warn' : 'note'}>{years > 40 ? 'If the pay stopped today, your savings would outlast you.' : `If the pay stopped today, your savings would cover ${years < 1 ? 'less than a year' : `about ${plural(Math.round(years), 'year')}`} of this.`}</p>
      <div className="chips">
        {habit >= 5000 && <button disabled={done} onClick={() => setCut(true)}>{done ? 'You cut back this year' : `Cut back to ${short(habit * (1 - PURSE.cut))} a year`}</button>}
        {kin > 0 && <button onClick={() => act({ t: 'stopKin' })}>Tell family it has to stop</button>}
      </div>
      {cut && <Sure title="Cut back?" yes="Cut back" text={`The second house and most of the cars go. It takes ${-PURSE.cutHappy} off your happiness and most of the cost with it.`} onYes={() => act({ t: 'cutBack' })} onClose={() => setCut(false)} />}
    </div>
  )
}
/** Who looks after the money. Anybody with enough of it can hire one, and not all of them are worth it. */
export function Helpers({ life }: { life: Life }) {
  const m = life.money
  const open = m.who !== 'none' || helperStanding(life).status === 'ready'
  const now = helperOf(m.who)
  return (
    <Section title="Who looks after it" aside={m.who === 'none' ? undefined : now.name}>
      {open ? <div className="list pick1">
        {PURSE.helpers.list.map(h => {
          const gone = h.id === 'friend' && 'fund_gone' in life.memory.flags
          return <button key={h.id} aria-pressed={m.who === h.id} disabled={gone} onClick={() => act({ t: 'adviser', id: h.id })}><span>{h.name}<small>{gone ? 'His number is disconnected' : h.detail}</small></span>{h.id === 'friend' && m.held > 0 && <b>{money(m.held)}<small>on paper</small></b>}</button>
        })}
      </div> : <p className="note">You do it yourself. Advisers take clients with {money(PURSE.helpers.min)} or more in cash and investments.</p>}
      {m.fee > 0 && <Row label="What it cost last year" note={m.who === 'seller' ? 'Sales charges and fund costs. It is on page 31 of the paperwork' : 'The bill, for 1% of what they look after'} value={money(m.fee)} />}
    </Section>
  )
}

const LINES: [keyof Budget & string, string][] = [['taxes', 'Taxes'], ['housing', 'Housing'], ['living', 'Living costs'], ['cars', 'Car costs'], ['kids', 'Kids and support'], ['school', 'School'], ['debts', 'Debt payments'], ['saving', 'Savings already set up']]
/** Pay at the top, free cash at the bottom, one line for everything in between. */
export function YearAhead({ life }: { life: Life }) {
  const b = budget(life)
  const always = ['taxes', 'housing', 'living', 'saving']
  const { now } = useRoll(b.free, false)
  const label = (k: string, name: string) => (k === 'cars' && !life.garage.length ? 'Getting around' : name)
  return (
    <section className="block statement">
      <header><h2>Your year</h2><span className="aside">From today's settings</span></header>
      <dl>
        {b.income.map(([k, v]) => <div key={k} className="in"><dt>{k}</dt><dd>{money(v)}</dd></div>)}
        {LINES.filter(([k]) => Math.abs(b[k] as number) >= 1 || always.includes(k)).map(([k, name]) => { const v = b[k] as number; return <div key={k}><dt>{label(k, name)}</dt><dd>{v < -0.5 ? `+${money(-v)}` : v < 1 ? money(0) : `-${money(v)}`}</dd></div> })}
      </dl>
      <div className="free"><span>Free cash left</span><strong className={b.free >= 0 ? 'good' : afford(life, b).level === 'soon' ? 'bad' : ''}>{money(now)}</strong></div>
      {b.free < 0 && <AffordNote life={life} a={afford(life, b)} b={b} frugal={life.lifestyle === 'frugal' ? undefined : budget({ ...life, lifestyle: 'frugal' }).free} />}
      <p className="note">{b.free < 0 ? 'The difference comes out of savings.' : 'This is what lands in the bank by your next birthday.'} {life.career.job ? 'Bonuses and repairs are not in here.' : 'Repairs are not in here.'}</p>
      <Details label="What is in each number"><Parts b={b} /></Details>
    </section>
  )
}
export const Parts = ({ b }: { b: Budget }) => <>{b.parts.map(p => <div key={p.name}><h3>{p.name}</h3>{p.lines.map(([k, v]) => <Row key={k} label={k} note={k === 'Impulse buys' ? 'Things nobody planned. Better discipline shrinks this.' : undefined} value={money(v)} />)}</div>)}</>

/** The honest answer about money: calm when savings cover it, yellow when they do for a while, red when they won't. Nothing when income does. */
export function AffordNote({ life, a, b, deal, frugal }: { life: Life; a: Afford; b: Budget; deal?: boolean; frugal?: number }) {
  const say = advice(life, a, b, { deal, frugal })
  if (!say) return null
  const parts = ([['Cash', a.cash], ['Investments, after tax', a.stocks], ['Retirement money you can reach', a.retire], [`Retirement money, from ${TAXES.retirement.penaltyFreeAge}`, a.later]] as const).filter(p => p[1] >= 1)
  const paper = ([['Your home, after the mortgage', a.home], ['Your business', a.firm]] as const).filter(p => p[1] >= 1)
  const lasts = say.level === 'calm' ? 1 : Math.min(1, (a.years ?? 60) / Math.max(1, 95 - life.age))
  return (
    <div className={`afford ${say.level}`}>
      <b>{say.head}</b>
      <p>{say.text}</p>
      <span className="lasts" aria-hidden="true"><i style={{ width: `${Math.max(2, lasts * 100)}%` }} /></span>
      <small className="ends"><span>Now, {life.age}</span><span>{say.level === 'calm' ? 'All your life' : `Money lasts to ${a.age}`}</span></small>
      {say.fix && <p>{say.fix}</p>}
      <details><summary>What that counts</summary>
        <Row label="Everything coming in" note="Pay, business, rent, spouse, pension, Social Security" value={`${money(a.income)} a year`} />
        {parts.map(p => <Row key={p[0]} label={p[0]} value={money(p[1])} />)}
        {paper.map(p => <Row key={p[0]} label={p[0]} note="Wealth, but not money you can spend" value={money(p[1])} />)}
      </details>
    </div>
  )
}
/** What it costs today, what it adds to every year, and whether that works, in the same words everywhere. */
export function FreeAfter({ life, action, guess }: { life: Life; action: Action; guess?: number }) {
  const was = freeCash(life)
  const p = preview(life, action)
  const free = guess ?? p?.budget.free
  if (free === undefined) return null
  const b = p && guess === undefined ? p.budget : budget(life)
  const a = p && guess === undefined ? p.afford : afford(life, b, free)
  const spent = p && guess === undefined ? life.money.cash - p.cash : 0
  // The first thing to try when the numbers don't work
  const frugal = free < 0 && guess === undefined && life.lifestyle !== 'frugal' ? preview({ ...life, lifestyle: 'frugal' }, action)?.budget.free : undefined
  const more = was - free
  return (
    <>
      {spent >= 1 && <Row label="Out of your cash today" note={`Leaves ${money(p!.cash)}`} value={money(spent)} />}
      {Math.abs(more) >= 1 && <Row label={more > 0 ? 'Adds to every year' : 'Saves you every year'} value={money(Math.abs(more))} tone={more > 0 ? undefined : 'good'} />}
      <Row label="Free cash left" note={`${money(was)} a year now`} value={`${money(free)} a year`} tone={a.level === 'soon' ? 'bad' : free >= was && free > 0 ? 'good' : undefined} />
      <AffordNote life={p?.life ?? life} a={a} b={b} deal frugal={frugal} />
      {spent > 0 && a.level === 'fine' && <Cushion life={life} cash={a.cash + a.stocks} bills={b.bills} quiet />}
    </>
  )
}
/** Says how long the money left would last. Quiet means only when it is a problem. */
export function Cushion({ life, cash, bills, quiet }: { life: Life; cash: number; bills?: number; quiet?: boolean }) {
  const c = cushion(life, cash, bills)
  if (quiet && c.word === 'fine') return null
  const line = text.cushion[c.word].replace('{months}', c.months >= 24 ? `${Math.floor(c.months / 12)} years` : c.months < 1.5 ? 'about a month' : `about ${Math.round(c.months)} months`)
  return <p className={c.word === 'none' ? 'warn' : c.word === 'thin' ? 'warn soft' : 'note'}>{line}</p>
}

/** A 529 for each child: put some in today, or a little every year, and see how far it goes. */
export function CollegePlans({ life, at }: { life: Life; at?: string }) {
  const kids = planKids(life)
  const [who, setWho] = useState(at)
  const [every, setEvery] = useState(true)
  const [n, setN] = useState<number | null>(null)
  const box = useRef<HTMLElement>(null)
  useEffect(() => { if (at) box.current?.scrollIntoView({ block: 'start' }) }, [at])
  const p = kids.find(k => k.id === who) ?? kids[0]
  if (!p) return null
  const name = p.name.split(' ')[0]
  const k = p.kid!
  const free = freeCash(life)
  const now = k.save ?? 0
  const top = Math.floor(every ? Math.min(100000, Math.max(now, now + Math.max(0, free))) : Math.min(life.money.cash, Math.max(5000, planView(life, p, 0).total)))
  const unit = top > 20000 ? 500 : top > 2000 ? 100 : 10
  const amount = Math.min(top, n ?? (every ? now : 0))
  const view = planView(life, p, every ? amount : now, every ? 0 : amount)
  const pick = (id: string) => { setWho(id); setN(null) }
  const done = () => { if (act({ t: 'fund', who: p.id, amount, ...(every ? { every } : {}) })) setN(null) }
  return (
    <section className="block investing" ref={box}>
      <header><h2>529 college plans</h2><span className="aside">Grows tax free</span></header>
      {kids.length > 1 && <Pick label="Which child" value={p.id} onPick={pick} options={kids.map(x => ({ id: x.id, label: `${x.name.split(' ')[0]}, ${x.age}` }))} />}
      <div className="pairs">
        <Big label={`${name}'s plan`} value={k.fund} moved={false} />
        <div className={amount !== (every ? now : 0) ? 'moving' : ''}><small>Should cover</small><strong className={view.covers >= 0.99 ? 'good' : ''}>{pct(view.covers)}</strong><small>of college</small></div>
      </div>
      <Bar value={view.covers * 100} tone="own" />
      <p className="note">{k.school ? `${plural(view.years, 'year')} left at ${view.name} come to ${money(view.total)}.` : `${plural(view.years, 'year')} at ${SCHOOLISH[view.name] ?? view.name.toLowerCase()} come to ${money(view.total)}. ${view.holds > 0 ? `The plan should hold about ${short(view.holds)} when ${name} is 18.` : `${name} starts in ${plural(view.wait, 'year')}.`}`}{view.short > 0 ? ` That leaves ${short(view.short)} to find.` : ` Whatever is left goes to ${name}.`}</p>
      <Pick label="How often" value={every ? 'year' : 'once'} onPick={v => { setEvery(v === 'year'); setN(null) }} options={[{ id: 'year', label: 'Every year' }, { id: 'once', label: 'Put in once' }]} />
      {top >= 50 ? <>
        <label className="slide">
          <span className="row"><span>{every ? 'Out of your free cash' : 'Out of your cash'}</span><b>{money(amount)}{every ? ' a year' : ''}</b></span>
          <input type="range" min={0} max={top} step={1} value={amount} aria-label="Amount for college" style={{ '--fill': `${(amount / top) * 100}%` } as React.CSSProperties} onChange={e => { const v = Number(e.target.value); setN(v >= top * 0.99 ? top : Math.round(v / unit) * unit) }} />
        </label>
        {!every && <Cushion life={life} cash={life.money.cash - amount} quiet />}
        <button className="go" disabled={every ? Math.abs(amount - now) < 1 : amount < 50} onClick={done}>{every ? (amount > 0 && Math.abs(amount - now) < 1 ? `${money(now)} goes in every year` : amount > 0 ? `Save ${money(amount)} every year` : now > 0 ? 'Stop saving every year' : 'Pick an amount') : amount >= 50 ? `Put in ${money(amount)}` : 'Pick an amount'}</button>
      </> : <p className="note">{every ? 'You have no free cash to set aside right now.' : 'You have no cash to put in yet.'}</p>}
    </section>
  )
}
const SCHOOLISH: Record<string, string> = { 'Community college': 'a community college', 'In-state public': 'a state school', 'Ivy-level': 'an Ivy-level school' }

/** Two numbers and a slider: move cash once, or set aside some of every year. */
export function InvestPanel({ life }: { life: Life }) {
  const m = life.money
  const b = budget(life)
  const cash = Math.floor(m.cash)
  const already = b.base * m.save.brokerage
  const most = Math.floor(Math.min(already + Math.max(0, b.free), b.base * 0.6))
  const [every, setEvery] = useState(false)
  const [n, setN] = useState(0)
  const top = every ? most : cash
  const unit = top > 200000 ? 5000 : top > 20000 ? 500 : top > 2000 ? 100 : 10
  const at = Math.min(n, top)
  const set = (v: number) => setN(v >= top * 0.99 ? top : Math.round(v / unit) * unit)
  const turn = (v: 'once' | 'year') => { setEvery(v === 'year'); setN(v === 'year' ? Math.round(already) : 0) }
  const save: Action = { t: 'save', key: 'brokerage', value: b.base > 0 ? Math.round((at / b.base) * 1e6) / 1e6 : 0 }
  const free = every ? budget({ ...life, money: { ...m, save: { ...m.save, brokerage: save.value } } }).free : b.free
  const left = every ? cash : cash - at
  const done = () => { if (act(every ? save : { t: 'invest', amount: at })) setN(every ? at : 0) }
  return (
    <section className="block investing">
      <div className="pairs">
        <Big label="Total cash" value={left} moved={left !== cash} />
        <Big label="Free cash left" value={free} moved={free !== b.free} under="a year" />
      </div>
      <Pick label="How often" value={every ? 'year' : 'once'} onPick={turn} options={[{ id: 'once', label: 'Invest once' }, { id: 'year', label: 'Every year' }]} />
      {top > 0 ? <>
        <label className="slide">
          <span className="row"><span>{every ? 'Out of your free cash' : 'Out of your cash'}</span><b>{money(at)}{every ? ' a year' : ''}</b></span>
          <input type="range" min={0} max={top} step={1} value={at} aria-label="Amount to invest" style={{ '--fill': `${(at / top) * 100}%` } as React.CSSProperties} onChange={e => set(Number(e.target.value))} />
        </label>
        <div className="chips even">{[0.25, 0.5, 1].map(f => <button key={f} aria-pressed={at > 0 && Math.abs(at - top * f) <= unit / 2} onClick={() => set(top * f)}>{f === 1 ? 'Max' : `${f * 100}%`}</button>)}</div>
        {!every && <Cushion life={life} cash={left} bills={b.bills} />}
        {every && <p className="note">{at === 0 ? 'Set an amount and it goes in every year before you can spend it.' : `That is ${short(at * 10)} put away over ten years, before any growth.`}</p>}
        <button className="go" disabled={every ? Math.abs(at - already) < 1 : at <= 0} onClick={done}>{every ? (at > 0 ? `Invest ${money(at)} every year` : already > 0 ? 'Stop investing every year' : 'Pick an amount') : at > 0 ? `Invest ${money(at)}` : 'Pick an amount'}</button>
      </> : <p className="note">{every ? 'You have no free cash to set aside. A cheaper lifestyle or less debt would change that.' : 'You have no cash to invest yet.'}</p>}
    </section>
  )
}
function Big({ label, value, moved, under }: { label: string; value: number; moved: boolean; under?: string }): ReactNode {
  return <div className={moved ? 'moving' : ''}><small>{label}</small><strong className={value < 0 ? 'bad' : ''}>{money(value)}</strong>{under && <small>{under}</small>}</div>
}
