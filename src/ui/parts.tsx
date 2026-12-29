import { useEffect, useRef, useState, type ReactNode } from 'react'
import { icons } from './icons'
import { money } from './format'

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <section className="block"><header><h2>{title}</h2>{aside && <span className="aside">{aside}</span>}</header>{children}</section>
}
export function Row({ label, value, note, tone }: { label: ReactNode; value: ReactNode; note?: ReactNode; tone?: 'good' | 'bad' }) {
  return <div className="row"><div><span>{label}</span>{note && <small>{note}</small>}</div><b className={tone}>{value}</b></div>
}
export interface Choice<T extends string> { id: T; label: string; detail?: string; off?: string }
/** Pick one. Shows the detail of the picked option underneath, so the buttons stay small. */
export function Pick<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: Choice<T>[]; onPick: (id: T) => void }) {
  const now = options.find(o => o.id === value)
  return (
    <div className="pick">
      <div className="seg" role="radiogroup" aria-label={label}>
        {options.map(o => <button key={o.id} role="radio" aria-checked={o.id === value} disabled={!!o.off} onClick={() => onPick(o.id)}>{o.label}</button>)}
      </div>
      {now?.detail && <p className="note">{now.detail}</p>}
    </div>
  )
}
/** A slider that only commits when you let go, so one drag is one action. */
export function Slide({ label, value, min = 0, max, step, show, note, onSet, live }: { label: string; value: number; min?: number; max: number; step: number; show: (n: number) => string; note?: ReactNode; onSet: (n: number) => void; live?: boolean }) {
  const [drag, setDrag] = useState<number | null>(null)
  const now = drag ?? value
  const commit = () => {
    if (drag !== null && drag !== value) onSet(drag)
    setDrag(null)
  }
  return (
    <label className="slide">
      <span className="row"><span>{label}</span><b>{show(now)}</b></span>
      <input type="range" min={min} max={max} step={step} value={now} style={{ '--fill': `${((now - min) / Math.max(1e-9, max - min)) * 100}%` } as React.CSSProperties}
        onChange={e => (live ? onSet(Number(e.target.value)) : setDrag(Number(e.target.value)))} onPointerUp={commit} onKeyUp={commit} onBlur={commit} onTouchEnd={commit} />
      {note && <small>{note}</small>}
    </label>
  )
}
export function Toggle({ label, note, on, onSet }: { label: string; note?: ReactNode; on: boolean; onSet: (v: boolean) => void }) {
  return <button className="toggle" role="switch" aria-checked={on} onClick={() => onSet(!on)}><span><span>{label}</span>{note && <small>{note}</small>}</span><i /></button>
}
export function Bar({ value, max = 100, tone }: { value: number; max?: number; tone?: string }) {
  return <span className={`bar ${tone ?? ''}`}><i style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} /></span>
}
export function Sheet({ title, onClose, children, foot }: { title: string; onClose?: () => void; children: ReactNode; foot?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const last = document.activeElement as HTMLElement | null
    box.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.()
    addEventListener('keydown', key)
    return () => {
      removeEventListener('keydown', key)
      last?.focus?.({ preventScroll: true })
    }
  }, [])
  return (
    <div className="veil" onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <header><h2>{title}</h2>{onClose && <button className="icon" aria-label="Close" onClick={onClose}>{icons.close}</button>}</header>
        <div className="scroll">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </div>
  )
}
/** Choose how much money to move. */
export function AmountSheet({ title, max, verb, note, onDone, onClose }: { title: string; max: number; verb: string; note?: (n: number) => ReactNode; onDone: (n: number) => void; onClose: () => void }) {
  const top = Math.floor(max)
  const unit = top > 200000 ? 5000 : top > 20000 ? 500 : top > 2000 ? 100 : 10
  const [n, setN] = useState(Math.min(top, Math.max(unit, Math.round(top / 2 / unit) * unit)))
  return (
    <Sheet title={title} onClose={onClose} foot={<button className="go" disabled={n <= 0} onClick={() => { onDone(n); onClose() }}>{verb} {money(n)}</button>}>
      <Slide live label="Amount" value={n} max={top} step={1} show={money} onSet={v => setN(v >= top * 0.99 ? top : Math.round(v / unit) * unit)} />
      <div className="chips">{[0.25, 0.5, 0.75, 1].map(f => <button key={f} onClick={() => setN(f === 1 ? top : Math.round((top * f) / unit) * unit)}>{f === 1 ? `All ${money(top)}` : `${f * 100}%`}</button>)}</div>
      {note && <p className="note">{note(n)}</p>}
    </Sheet>
  )
}
/** Asks once more before something you can't take back. */
export function Sure({ title, text, yes, onYes, onClose }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
  return <Sheet title={title} onClose={onClose} foot={<><button className="ghost" onClick={onClose}>Never mind</button><button className="go danger" onClick={() => { onYes(); onClose() }}>{yes}</button></>}><p>{text}</p></Sheet>
}
