import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { icons } from './icons'
import { money } from './format'
import type { Standing } from '../engine/req'
import type { Life } from '../engine'
import { lockById, lockOn } from '../engine/locks'
import { back, close, useGame } from './store'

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
/** The color across the top of a pop-up says what kind it is: a win, bad news, a choice or money. */
export type Strip = 'gold' | 'red' | 'blue' | 'green'
/** What every pop-up sits on. The game stays behind it, dimmed. It goes outside the page it opened from, so a swipe on it can only ever move the pop-up. */
export function Veil({ strip, center, children, ...rest }: { strip: Strip; center?: boolean; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  const veil = <div className={`veil ${strip}${center ? ' center' : ''}`} {...rest}>{children}</div>
  const host = document.querySelector('.app')
  return host ? createPortal(veil, host) : veil
}
export function Sheet({ title, onClose, children, foot, strip = 'blue' }: { title: string; onClose?: () => void; children: ReactNode; foot?: ReactNode; strip?: Strip }) {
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
    <Veil strip={strip} onClick={e => e.target === e.currentTarget && onClose?.()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <header><h2>{title}</h2>{onClose && <button className="icon" aria-label="Close" onClick={onClose}>{icons.close}</button>}</header>
        <div className="scroll">{children}</div>
        {foot && <footer>{foot}</footer>}
      </div>
    </Veil>
  )
}
/** Choose how much money to move. */
export function AmountSheet({ title, max, verb, note, onDone, onClose }: { title: string; max: number; verb: string; note?: (n: number) => ReactNode; onDone: (n: number) => void; onClose: () => void }) {
  const top = Math.floor(max)
  const unit = top > 200000 ? 5000 : top > 20000 ? 500 : top > 2000 ? 100 : 10
  const [n, setN] = useState(Math.min(top, Math.max(unit, Math.round(top / 2 / unit) * unit)))
  return (
    <Sheet strip="green" title={title} onClose={onClose} foot={<button className="go" disabled={n <= 0} onClick={() => { onDone(n); onClose() }}>{verb} {money(n)}</button>}>
      <Slide live label="Amount" value={n} max={top} step={1} show={money} onSet={v => setN(v >= top * 0.99 ? top : Math.round(v / unit) * unit)} />
      <div className="chips">{[0.25, 0.5, 0.75, 1].map(f => <button key={f} onClick={() => setN(f === 1 ? top : Math.round((top * f) / unit) * unit)}>{f === 1 ? `All ${money(top)}` : `${f * 100}%`}</button>)}</div>
      {note && <p className="note">{note(n)}</p>}
    </Sheet>
  )
}
/** Asks once more before something you can't take back. */
export function Sure({ title, text, yes, strip, onYes, onClose }: { title: string; text: string; yes: string; strip?: Strip; onYes: () => void; onClose: () => void }) {
  return <Sheet strip={strip} title={title} onClose={onClose} foot={<><button className="ghost" onClick={onClose}>Never mind</button><button className="go danger" onClick={() => { onYes(); onClose() }}>{yes}</button></>}><p>{text}</p></Sheet>
}

/** A full-screen page. The X always goes straight back to the main screen. On a laptop, the one that is always open has none. */
export function Page({ title, aside, children, foot, top = '' }: { title: string; /** Goes back up when this changes, for a new sort or filter */ top?: string; aside?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  const box = useRef<HTMLElement>(null)
  const { stack } = useGame()
  const deep = stack.length > 1
  useEffect(() => { box.current?.scrollTo(0, 0) }, [title, top])
  return (
    <>
      <header className={deep ? 'top' : 'top flush'}>{deep && <button className="icon" aria-label="Back" onClick={back}>{icons.back}</button>}<h1>{title}</h1>{aside && <span className="aside">{aside}</span>}{stack.length > 0 && <button className="icon" aria-label="Close" onClick={close}>{icons.close}</button>}</header>
      <main className="page" ref={box}>{children}</main>
      {foot && <footer className="bottom">{foot}</footer>}
    </>
  )
}
/** One row of a menu: icon, name, one line of what is going on in there. */
export const MenuRow = ({ icon, title, note, onClick, tag, right, dim, sub }: { /** One of the things the row above it counts */ sub?: boolean; icon?: ReactNode; title: ReactNode; note?: ReactNode; onClick: () => void; tag?: string; right?: ReactNode; dim?: boolean }) => (
  <button className={`menurow${dim ? ' dim' : ''}${sub ? ' sub' : ''}`} onClick={onClick}>{icon && <i>{icon}</i>}<span><b>{title}</b>{note && <small>{note}</small>}</span>{tag && <em>{tag}</em>}{right && <strong>{right}</strong>}{dim ? icons.lock : icons.next}</button>
)
/** Something you can see but not use yet. It is gray with a lock, and a tap says how to open it. */
export function LockRow({ icon, title, what, need }: { icon?: ReactNode; title: string; what?: string; need: string }) {
  const [on, setOn] = useState(false)
  return <>
    <MenuRow dim icon={icon} title={title} note={`To unlock: ${need.split('. ')[0].replace(/\.$/, '').replace(/^(?!CPA|SAT)[A-Z]/, c => c.toLowerCase())}`} onClick={() => setOn(true)} />
    {on && <Sheet title={title} onClose={() => setOn(false)} foot={<button className="ghost" onClick={() => setOn(false)}>Got it</button>}>{what && <p className="note">{what}</p>}<h3>How to unlock it</h3><p>{need}</p></Sheet>}
  </>
}
/** One of the things in locks.json. Draws nothing once it is open. */
export function Locked({ life, id, icon }: { life: Life; id: string; icon?: ReactNode }) {
  const need = lockOn(life, id)
  const l = lockById(id)
  return need ? <LockRow icon={icon} title={l.title!} what={l.what} need={need} /> : null
}
/** The same in a list of things to do. */
export const LockItem = ({ name, detail, need }: { name: string; detail?: string; need: string }) => <button className="shut" disabled><span>{name}<small>{detail && `${detail.replace(/\.$/, '')}. `}<em>{need}</em></small></span><b>{icons.lock}</b></button>
export const statusWord = (s: Standing) => (s.status === 'ready' ? 'You qualify' : s.status === 'close' ? `Close call, ${Math.round(s.odds * 100)}%` : `${s.needs.filter(n => !n.ok).length} to go`)
export const Status = ({ s, word }: { s: Standing; word?: string }) => <em className={`status ${s.status}`}>{word ?? statusWord(s)}</em>
/** The same in one line, for a list where the whole checklist will not fit */
export const needText = (n: Standing['needs'][number]) => (n.need === 'Yes' || n.need === 'Finished' ? `${n.label}: ${haveText(n.have)}` : `${n.label}: ${n.need} needed, ${haveText(n.have)}`)
const haveText = (have: string) => (have === 'Yes' ? 'you have it' : have === 'No' ? 'you don\'t have it yet' : /^Still/.test(have) ? `you are ${have.toLowerCase()}` : /^you /i.test(have) ? have.replace(/^You/, 'you') : `you have ${/^[A-Z][a-z]/.test(have) && !/^(New|San|Medical)/.test(have) ? have[0].toLowerCase() + have.slice(1) : have}`)
/** What something asks for and where you stand on each part of it. */
export function Needs({ s, children }: { s: Standing; children?: ReactNode }) {
  return (
    <ul className="needs">
      {s.needs.map(n => (
        <li key={n.label} className={n.ok ? 'ok' : n.close ? 'near' : 'miss'}>
          <i>{n.ok ? icons.check : n.close ? icons.near : icons.miss}</i>
          <span><b>{n.label}</b><small>{n.need === 'Yes' || n.need === 'Finished' ? '' : `${n.need} needed, `}{haveText(n.have)}{!n.ok && n.tip ? `. ${n.tip}` : ''}</small></span>
        </li>
      ))}
      {children}
    </ul>
  )
}
export interface EffortChoice<T extends string> { id: T; label: string; big: string; under: string; off?: string }
/** Three big buttons with the result of each written on it. */
export function Efforts<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: EffortChoice<T>[]; onPick: (id: T) => void }) {
  return (
    <div className="efforts" role="radiogroup" aria-label={label}>
      {options.map(o => <button key={o.id} role="radio" aria-checked={o.id === value} disabled={!!o.off} onClick={() => onPick(o.id)}><b>{o.label}</b><strong>{o.big}</strong><small>{o.off ?? o.under}</small></button>)}
    </div>
  )
}
/** Side by side, with the names pinned while the numbers scroll. */
export function Compare({ head, rows }: { head: string[]; rows: { key: string; name: ReactNode; cells: ReactNode[]; on?: boolean; onClick?: () => void }[] }) {
  return (
    <div className="compare"><table>
      <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.key} className={r.on ? 'on' : ''}><th scope="row">{r.onClick ? <button onClick={r.onClick}>{r.name}</button> : r.name}</th>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
    </table></div>
  )
}
/** The math, one tap down. */
export const Details = ({ label = 'Details', children }: { label?: string; children: ReactNode }) => <details className="more"><summary>{label}{icons.next}</summary>{children}</details>
