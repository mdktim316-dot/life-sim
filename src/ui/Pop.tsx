import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Big } from '../engine'
import { RESULT_WORDS, type Result } from '../engine/result'
import { CarArt } from './CarArt'
import { HomeArt } from './HomeArt'
import { money } from './format'
import { Needs, Veil, type Strip } from './parts'
import { NEWS } from '../engine/data'
import { finish as close_, onward, popped, stay, type PageId } from './store'

const TITLE: Record<Exclude<Big['kind'], 'news'>, string> = { promotion: 'Promoted', grown: 'Business grew', job: 'New job', graduation: 'Graduated', car: 'New keys', home: 'Welcome home', milestone: 'Net worth', sales: 'Yearly sales', honor: 'A milestone', license: 'Licensed', birth: 'A new arrival', wedding: 'Just married' }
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
/** One small drawing per kind of news. */
const NEWS_ART: Record<string, React.ReactNode> = {
  heart: <g className="beat"><path d="M60 76S20 53 20 29a20 20 0 0 1 40-5 20 20 0 0 1 40 5c0 24-40 47-40 47Z" className="heart" /></g>,
  broken: <g className="split"><path d="M57 74S20 52 20 29a20 20 0 0 1 38-9l-9 15 13 11-9 13Z" /><path d="M65 73s35-21 35-44a20 20 0 0 0-37-10l-7 15 14 11-9 14Z" /></g>,
  candle: <g className="candle"><path d="M60 6c9 11 12 16 12 22a12 12 0 0 1-24 0c0-6 3-11 12-22Z" className="flame" /><path d="M60 34v9" className="wick" /><rect x="48" y="43" width="24" height="36" rx="3" /></g>,
  box: <g className="box"><path d="M42 30V12h9v18M56 30V5l14 4v21M75 30l5-19 9 3-4 16" className="things" /><path d="M22 34h76l-6 44H28Z" /><path d="M18 26h84v12H18Z" className="lid" /><path d="M50 52h20" className="grip" /></g>,
  house: <g className="house"><path d="M60 8 12 42h11v36h74V42h11Z" /><path d="M51 78V54h18v24Z" className="door" /></g>,
  letter: <g className="letter"><rect x="28" y="6" width="64" height="74" rx="4" /><path d="M39 22h30M39 36h42M39 48h42M39 60h24" /></g>,
  coin: <g className="coins"><ellipse cx="60" cy="66" rx="36" ry="11" /><ellipse cx="60" cy="50" rx="36" ry="11" /><ellipse cx="60" cy="34" rx="36" ry="11" /><ellipse cx="60" cy="18" rx="36" ry="11" className="top" /></g>,
  rocket: <g className="box"><path d="M60 4c13 10 18 22 18 34v22H42V38C42 26 47 14 60 4Z" className="things" /><path d="M42 40 28 56v16l14-10ZM78 40l14 16v16L78 62Z" /><circle cx="60" cy="31" r="7" className="lid" /><path d="M51 64h18l-9 18Z" className="flame" /></g>,
  star: <g className="beat"><path d="m60 5 11 25 27 3-20 18 6 27-24-14-24 14 6-27-20-18 27-3Z" className="starry" /></g>,
}
const AS: Record<string, Big['kind']> = { cap: 'graduation', baby: 'birth', rings: 'wedding' }
function Art({ big }: { big: Big }) {
  if (big.kind !== 'news') return <Picture big={big} />
  const art = NEWS.items[big.id ?? '']?.art ?? ''
  if (AS[art]) return <Picture big={{ ...big, kind: AS[art] }} />
  if (art === 'car') return big.art ? <span className={`popart car lost ${big.id}`} aria-hidden="true"><CarArt id={big.art} color={big.color ?? 'silver'} /></span> : null
  return NEWS_ART[art] ? <span className="popart news" aria-hidden="true"><svg viewBox="0 0 120 84">{NEWS_ART[art]}</svg></span> : null
}
const Picture = ({ big }: { big: Big }) => (
  <span className={`popart ${big.kind}`} aria-hidden="true">
    {big.kind === 'car' && big.art && <CarArt id={big.art} color={big.color ?? 'silver'} />}
    {big.kind === 'home' && big.art && <HomeArt typeId={big.art} color={big.color ?? 'cream'} look={big.look} city={big.city} garage={big.garage} />}
    {(big.kind === 'promotion' || big.kind === 'grown' || big.kind === 'job' || big.kind === 'license') && <svg viewBox="0 0 120 84"><g className="steps"><rect x="8" y="62" width="24" height="18" rx="3" /><rect x="36" y="46" width="24" height="34" rx="3" /><rect x="64" y="30" width="24" height="50" rx="3" /><rect x="92" y="12" width="24" height="68" rx="3" /></g></svg>}
    {big.kind === 'graduation' && <svg viewBox="0 0 120 84"><g className="toss"><path d="M60 14 108 34 60 54 12 34Z" /><path d="M34 45v14c8 6 16 8 26 8s18-2 26-8V45L60 56Z" className="under" /><path d="M100 37v20" className="cord" /><circle cx="100" cy="60" r="4" className="tassel" /></g></svg>}
    {big.kind === 'birth' && <svg viewBox="0 0 120 84"><g className="beat"><path d="M60 74S22 52 22 29a19 19 0 0 1 38-5 19 19 0 0 1 38 5c0 23-38 45-38 45Z" className="heart" /><path d="M47 41h.1M73 41h.1M50 50c5 5 15 5 20 0" className="face" /></g></svg>}
    {big.kind === 'wedding' && <svg viewBox="0 0 120 84"><g className="rings"><circle cx="46" cy="50" r="24" /><circle cx="74" cy="50" r="24" /><path d="m66 18 8-9 8 9-8 9Z" /></g></svg>}
    {big.kind === 'honor' && <svg viewBox="0 0 120 84">{NEWS_ART.star}</svg>}
    {(big.kind === 'milestone' || big.kind === 'sales') && <Odometer to={Number(big.head.replace(/\D/g, ''))} />}
  </span>
)
/** Bad news is red whatever it was about. A real milestone is gold. Money that moved is green. The rest is the answer to a choice. */
const stripOf = (r: Result): Strip => {
  if (r.tone === 'bad') return 'red'
  const art = NEWS.items[r.big?.id ?? '']?.art
  if (r.big && r.big.kind !== 'news') return r.big.kind === 'milestone' || r.big.kind === 'sales' ? 'green' : 'gold'
  if (r.proceeds || art === 'coin' || r.changes.some(c => c.money)) return 'green'
  return r.tone === 'good' ? 'gold' : 'blue'
}
/** The Age button sits under this card, so a tap already on its way must not close it unread */
function useEarly() {
  const [came] = useState(() => performance.now())
  return () => performance.now() - came < 550
}
/** The answer to something you just did: what happened, what it changed and why. Done always goes back to the main screen. */
export function Outcome({ r, news }: { r: Result; news?: boolean }) {
  // News is read, not finished: the year picks up where it stopped
  const soon = useEarly()
  const early = () => !!news && soon()
  const finish = () => { if (!early()) (news ? popped : close_)() }
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  const cash = r.changes.filter(c => c.money)
  const oneSource = r.proceeds?.length === 1 ? r.proceeds[0] : null
  const chips = r.changes.filter(c => !c.money)
  const done = <button key="done" className={r.lead || r.next ? 'ghost' : 'go'} onClick={finish}>{news ? NEWS.ok : RESULT_WORDS.done}</button>
  return (
    <Veil center strip={stripOf(r)} onKeyDown={e => e.key === 'Escape' && finish()}>
      <div className={`outcome ${r.tone}`} role="alertdialog" aria-modal="true" aria-label={r.title} tabIndex={-1} ref={box}>
        <div className="scroll">
          {r.big && r.big.kind !== 'milestone' && r.big.kind !== 'sales' && <Art big={r.big} />}
          {r.stamp && <span className="stamp">{r.stamp}</span>}
          <h2>{r.title}</h2>
          {r.pick && <p className="chose">{r.pick}</p>}
          {r.because && <p className="because">Because {r.because.replace(/\.$/, '')}.</p>}
          {r.story.map((t, i) => <p key={i} className="story">{t}</p>)}
          {r.needs.length > 0 && <><h3>{RESULT_WORDS.missing}</h3><Needs s={{ needs: r.needs, status: 'no', odds: 0 }} /></>}
          {r.proceeds && !oneSource && <dl className="moved proceeds">{r.proceeds.map(p => <div key={p.label}><dt>{p.label}</dt><dd><b className={p.flat ? '' : p.amount >= 0 ? 'good' : 'bad'}>{p.amount >= 0 && !p.flat ? '+' : ''}{money(p.amount)}</b></dd></div>)}</dl>}
          {cash.length > 0 && <dl className="moved">{cash.map(c => <div key={c.label}>
            <dt>{oneSource && c.label === 'Cash' ? oneSource.label : c.label}</dt><dd><b className={c.tone}>{c.by}</b><small>{c.from} → {c.to}</small></dd>
          </div>)}</dl>}
          {chips.length > 0 && <div className="effects">{chips.map((c, i) => <i key={c.label} className={c.tone} style={{ '--i': i } as CSSProperties}>{c.label} {c.by}</i>)}</div>}
          {r.why && <p className="why">{r.why}</p>}
        </div>
        <footer>
          {r.stay && !r.lead && <button className="ghost" onClick={stay}>{r.stay}</button>}
          {r.next && <button className="go second" onClick={() => { if (!early()) onward(r.next!.page as PageId) }}>{r.next.label}</button>}
          {r.lead && <button className="go second" onClick={stay}>{r.stay}</button>}
          {done}
        </footer>
      </div>
    </Veil>
  )
}
/** Something worth stopping for: a promotion, a wedding, the first million. */
export function Pop({ big }: { big: Big }) {
  const early = useEarly()
  const done = () => { if (!early()) popped() }
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  const kind = big.kind as Exclude<Big['kind'], 'news'>
  const rise = (kind === 'promotion' || kind === 'grown') && big.from !== undefined && big.to !== undefined
  return (
    <Veil center strip={kind === 'milestone' || kind === 'sales' ? 'green' : 'gold'} onClick={e => e.target === e.currentTarget && done()} onKeyDown={e => e.key === 'Escape' && done()}>
      <div className={`outcome moment ${kind}`} role="alertdialog" aria-modal="true" aria-label={`${TITLE[kind]}. ${big.head}`} tabIndex={-1} ref={box}>
        <div className="scroll">
          <Art big={big} />
          <span className="stamp">{TITLE[kind]}</span>
          <h2>{kind === 'milestone' ? `Your net worth passed ${big.head}` : kind === 'sales' ? `${big.head} in yearly sales` : big.head}</h2>
          {big.sub && kind !== 'milestone' && <p className="story">{big.sub}</p>}
          {big.net !== undefined && <p className="rise"><small>My net worth</small><b>{money(big.net)}</b></p>}
          {rise && <p className="rise"><small>{money(big.from!)} to</small><b><Roll from={big.from!} to={big.to!} show={n => money(Math.round(n / 50) * 50)} /></b></p>}
        </div>
        <footer><button className="go" onClick={done}>{NEWS.ok}</button></footer>
      </div>
    </Veil>
  )
}
