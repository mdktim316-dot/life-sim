import { useEffect, useState, type CSSProperties } from 'react'
import type { Big } from '../engine'
import { carModel, homeType } from '../engine/data'
import { CarArt } from './CarArt'
import { HomeArt } from './HomeArt'
import { money, short } from './format'
import { popped } from './store'

const TITLE: Record<Big['kind'], string> = { promotion: 'Promoted', job: 'New job', graduation: 'Graduated', car: 'New keys', home: 'Welcome home', milestone: 'Net worth', license: 'Licensed' }
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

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
        <span className="popart" aria-hidden="true">
          {big.kind === 'car' && big.art && <CarArt body={carModel(big.art).body} color={big.color ?? 'silver'} />}
          {big.kind === 'home' && big.art && <HomeArt art={homeType(big.art).art} color={big.color ?? 'cream'} />}
          {(big.kind === 'promotion' || big.kind === 'job' || big.kind === 'license') && <svg viewBox="0 0 120 84"><g className="steps"><rect x="8" y="62" width="24" height="18" rx="3" /><rect x="36" y="46" width="24" height="34" rx="3" /><rect x="64" y="30" width="24" height="50" rx="3" /><rect x="92" y="12" width="24" height="68" rx="3" /></g></svg>}
          {big.kind === 'graduation' && <svg viewBox="0 0 120 84"><g className="toss"><path d="M60 14 108 34 60 54 12 34Z" /><path d="M34 45v14c8 6 16 8 26 8s18-2 26-8V45L60 56Z" className="under" /><path d="M100 37v20" className="cord" /><circle cx="100" cy="60" r="4" className="tassel" /></g></svg>}
          {big.kind === 'milestone' && <Odometer to={Number(big.head.replace(/\D/g, ''))} />}
        </span>
        <small>{TITLE[big.kind]}</small>
        {big.kind !== 'milestone' && <strong>{big.head}</strong>}
        {big.from !== undefined && big.to !== undefined && big.kind === 'promotion' ? <span className="popsub">{big.sub}<b>{short(big.from)} to <Roll from={big.from} to={big.to} show={n => money(Math.round(n / 50) * 50)} /></b></span> : big.sub && big.kind !== 'milestone' && <span className="popsub">{big.sub}</span>}
        {big.kind === 'milestone' && <span className="popsub">You passed {big.head}</span>}
      </span>
    </button>
  )
}
