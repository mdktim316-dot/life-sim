import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Big } from '../engine'
import { RESULT_WORDS, type Result } from '../engine/result'
import { CarArt } from './CarArt'
import { HomeArt } from './HomeArt'
import { money, short } from './format'
import { Needs } from './parts'
import { finish, onward, popped, stay, type PageId } from './store'

const TITLE: Record<Big['kind'], string> = { promotion: 'Promoted', job: 'New job', graduation: 'Graduated', car: 'New keys', home: 'Welcome home', milestone: 'Net worth', license: 'Licensed', birth: 'A new arrival', wedding: 'Just married' }
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Follows a number to its new value. While you are looking at something else it waits, so you see it move when you come back. */
export function useRoll(value: number, hold: boolean): { now: number; by: number } {
  const [now, setNow] = useState(value)
  const [by, setBy] = useState(0)
  const at = useRef(value)
  useEffect(() => {
    if (hold || at.current === value) return
    const start = at.current
    const begin = performance.now()
    setBy(value - start)
    let frame = 0
    const tick = (t: number) => {
      const x = still() ? 1 : Math.min(1, (t - begin) / 700)
      at.current = x === 1 ? value : start + (value - start) * (1 - (1 - x) ** 3)
      setNow(at.current)
      if (x < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, hold])
  useEffect(() => {
    if (!by) return
    const timer = setTimeout(() => setBy(0), 2400)
    return () => clearTimeout(timer)
  }, [by, value])
  return { now, by }
}
/** Numbers that roll over like the ones in a dashboard. */
function Roll({ from, to, show }: { from: number; to: number; show: (n: number) => string }) {
  const [t, setT] = useState(still() ? 1 : 0)
  useEffect(() => {
    if (t === 1) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const x = Math.min(1, (now - start) / 750)
      setT(1 - (1 - x) ** 3)
      if (x < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <>{show(from + (to - from) * t)}</>
}
const Odometer = ({ to }: { to: number }) => {
  const digits = Math.round(to).toLocaleString('en-US')
  return <div className="odo" aria-hidden="true"><span>$</span>{[...digits].map((d, i) => (/\d/.test(d) ? <b key={i}><i style={{ '--d': Number(d), '--i': i } as CSSProperties}>{Array.from({ length: 20 }, (_, n) => <u key={n}>{n % 10}</u>)}</i></b> : <span key={i}>{d}</span>))}</div>
}
const Art = ({ big }: { big: Big }) => (
  <span className={`popart ${big.kind}`} aria-hidden="true">
    {big.kind === 'car' && big.art && <CarArt id={big.art} color={big.color ?? 'silver'} />}
    {big.kind === 'home' && big.art && <HomeArt typeId={big.art} color={big.color ?? 'cream'} look={big.look} city={big.city} garage={big.garage} />}
    {(big.kind === 'promotion' || big.kind === 'job' || big.kind === 'license') && <svg viewBox="0 0 120 84"><g className="steps"><rect x="8" y="62" width="24" height="18" rx="3" /><rect x="36" y="46" width="24" height="34" rx="3" /><rect x="64" y="30" width="24" height="50" rx="3" /><rect x="92" y="12" width="24" height="68" rx="3" /></g></svg>}
    {big.kind === 'graduation' && <svg viewBox="0 0 120 84"><g className="toss"><path d="M60 14 108 34 60 54 12 34Z" /><path d="M34 45v14c8 6 16 8 26 8s18-2 26-8V45L60 56Z" className="under" /><path d="M100 37v20" className="cord" /><circle cx="100" cy="60" r="4" className="tassel" /></g></svg>}
    {big.kind === 'birth' && <svg viewBox="0 0 120 84"><g className="beat"><path d="M60 74S22 52 22 29a19 19 0 0 1 38-5 19 19 0 0 1 38 5c0 23-38 45-38 45Z" className="heart" /><path d="M47 41h.1M73 41h.1M50 50c5 5 15 5 20 0" className="face" /></g></svg>}
    {big.kind === 'wedding' && <svg viewBox="0 0 120 84"><g className="rings"><circle cx="46" cy="50" r="24" /><circle cx="74" cy="50" r="24" /><path d="m66 18 8-9 8 9-8 9Z" /></g></svg>}
    {big.kind === 'milestone' && <Odometer to={Number(big.head.replace(/\D/g, ''))} />}
  </span>
)
/** The answer to something you just did: what happened, what it changed and why. Done always goes back to the main screen. */
export function Outcome({ r }: { r: Result }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  const cash = r.changes.filter(c => c.money)
  const chips = r.changes.filter(c => !c.money)
  const done = <button key="done" className={r.lead || r.next ? 'ghost' : 'go'} onClick={finish}>{RESULT_WORDS.done}</button>
  return (
    <div className="veil center" onKeyDown={e => e.key === 'Escape' && finish()}>
      <div className={`outcome ${r.tone}`} role="alertdialog" aria-modal="true" aria-label={r.title} tabIndex={-1} ref={box}>
        <div className="scroll">
          {r.big && r.big.kind !== 'milestone' && <Art big={r.big} />}
          {r.stamp && <span className="stamp">{r.stamp}</span>}
          <h2>{r.title}</h2>
          {r.pick && <p className="chose">{r.pick}</p>}
          {r.because && <p className="because">Because {r.because.replace(/\.$/, '')}.</p>}
          {r.story.map((t, i) => <p key={i} className="story">{t}</p>)}
          {r.needs.length > 0 && <><h3>{RESULT_WORDS.missing}</h3><Needs s={{ needs: r.needs, status: 'no', odds: 0 }} /></>}
          {cash.length > 0 && <dl className="moved">{cash.map(c => <div key={c.label}><dt>{c.label}</dt><dd><small>{c.from}</small> <b className={c.tone}>{c.to}</b></dd></div>)}</dl>}
          {chips.length > 0 && <div className="effects">{chips.map((c, i) => <i key={c.label} className={c.tone} style={{ '--i': i } as CSSProperties}>{c.label} {c.by}</i>)}</div>}
          {r.why && <p className="why">{r.why}</p>}
        </div>
        <footer>
          {r.stay && !r.lead && <button className="ghost" onClick={stay}>{r.stay}</button>}
          {r.next && <button className="go second" onClick={() => onward(r.next!.page as PageId)}>{r.next.label}</button>}
          {r.lead && <button className="go second" onClick={stay}>{r.stay}</button>}
          {done}
        </footer>
      </div>
    </div>
  )
}
/** A quick stop for something worth stopping for. Tap anywhere to move on, or wait and it goes by itself. */
export function Pop({ big }: { big: Big }) {
  useEffect(() => {
    const timer = setTimeout(popped, big.kind === 'milestone' ? 2600 : 2300)
    return () => clearTimeout(timer)
  }, [])
  return (
    <button className={`pop ${big.kind}`} onClick={popped} aria-live="assertive">
      <span className="rays" aria-hidden="true" />
      <span className="popcard">
        <Art big={big} />
        <small>{TITLE[big.kind]}</small>
        {big.kind !== 'milestone' && <strong>{big.head}</strong>}
        {big.from !== undefined && big.to !== undefined && big.kind === 'promotion' ? <span className="popsub">{big.sub}<b>{short(big.from)} to <Roll from={big.from} to={big.to} show={n => money(Math.round(n / 50) * 50)} /></b></span> : big.sub && big.kind !== 'milestone' && <span className="popsub">{big.sub}</span>}
        {big.kind === 'milestone' && <span className="popsub">You passed {big.head}</span>}
      </span>
    </button>
  )
}
