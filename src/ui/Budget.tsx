import { useState, type ReactNode } from 'react'
import type { Action, Life, Lifestyle } from '../engine'
import { balance } from '../engine/data'
import { budget, cushion, freeCash, lifestyleCost, type Budget } from '../engine/systems/budget'
import { preview } from '../engine/trial'
import text from '../data/results.json'
import { Details, Pick, Row } from './parts'
import { useRoll } from './Pop'
import { money, short } from './format'
import { act } from './store'

const STYLES: { id: Lifestyle; label: string; line: string }[] = [
  { id: 'frugal', label: 'Frugal', line: 'Cook at home, say no a lot.' },
  { id: 'normal', label: 'Normal', line: 'Dinners out, a trip most summers.' },
  { id: 'comfortable', label: 'Comfortable', line: 'You stop checking prices on small things.' },
  { id: 'lavish', label: 'Lavish', line: 'The good table, the good seats.' },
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
            <button key={s.id} role="radio" aria-checked={life.lifestyle === s.id} onClick={() => act({ t: 'lifestyle', value: s.id })}>
              <b>{s.label}</b>
              <strong>{short(lifestyleCost(life, s.id))}<small> a year</small></strong>
              <em className={joy < 0 ? 'bad' : joy > 0 ? 'good' : ''}>{joy ? `Happiness ${joy > 0 ? '+' : ''}${joy}` : 'No change in mood'}</em>
            </button>
          )
        })}
      </div>
      <p className="note">{STYLES.find(s => s.id === life.lifestyle)!.line}{life.edu.current ? ' School covers a normal life. Anything above it is on you.' : ''}</p>
    </section>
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
      <div className="free"><span>Free cash left</span><strong className={b.free < 0 ? 'bad' : 'good'}>{money(now)}</strong></div>
      <p className="note">{b.free < 0 ? 'You spend more than you make. The rest comes out of savings, then goes on a card.' : 'This is what lands in the bank by your next birthday.'} {life.career.job ? 'Bonuses and repairs are not in here.' : 'Repairs are not in here.'}</p>
      <Details label="What is in each number"><Parts b={b} /></Details>
    </section>
  )
}
export const Parts = ({ b }: { b: Budget }) => <>{b.parts.map(p => <div key={p.name}><h3>{p.name}</h3>{p.lines.map(([k, v]) => <Row key={k} label={k} note={k === 'Impulse buys' ? 'Things nobody planned. Better discipline shrinks this.' : undefined} value={money(v)} />)}</div>)}</>

/** Free cash now and after a deal, in the same words everywhere. */
export function FreeAfter({ life, action, guess }: { life: Life; action: Action; guess?: number }) {
  const was = freeCash(life)
  const p = preview(life, action)
  const free = guess ?? p?.budget.free
  if (free === undefined) return null
  const cash = p && guess === undefined ? p.cash : undefined
  // The first thing to try when the numbers don't work
  const frugal = free < 0 && guess === undefined && life.lifestyle !== 'frugal' ? preview({ ...life, lifestyle: 'frugal' }, action)?.budget.free : undefined
  return (
    <>
      <Row label="Free cash left" note={`${money(was)} a year now`} value={`${money(free)} a year`} tone={free < 0 ? 'bad' : free >= was ? 'good' : undefined} />
      {free < 0 && <p className="warn">You would spend more than you make every year.{frugal !== undefined && (frugal >= 0 ? ` Living frugally would turn that into ${money(frugal)} left.` : ' Even living frugally would not cover it.')}</p>}
      {cash !== undefined && cash < life.money.cash && <Cushion life={life} cash={cash} bills={p!.budget.bills} quiet />}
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
