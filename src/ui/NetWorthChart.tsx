import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Snapshot } from '../engine'
import { money, short } from './format'

/** Round tick values that cover the range, always including zero. */
export function ticks(lo: number, hi: number): number[] {
  const span = Math.max(1, hi - lo)
  const raw = span / 3
  const pow = 10 ** Math.floor(Math.log10(raw))
  const size = [1, 2, 2.5, 5, 10].map(m => m * pow).find(s => s >= raw)!
  const out = []
  for (let v = Math.ceil(lo / size) * size; v <= hi + size * 0.001; v += size) out.push(Math.round(v))
  return out
}

interface Point { age: number; value: number; slump: boolean }
/** One line by age, with recession years shaded. The tip and the table are up to whoever uses it. */
export function AgeChart({ data, label, foot, show, head, row, tip, h = 170, zero = true }: {
  data: Point[]; label: string; foot: string; show: (v: number) => string; head: string[]; row: (i: number) => string[]; tip: (i: number) => ReactNode; h?: number; zero?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(340)
  const [at, setAt] = useState<number | null>(null)
  const [table, setTable] = useState(false)
  useLayoutEffect(() => {
    setW(Math.max(240, box.current!.clientWidth))
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)))
    ro.observe(box.current!)
    return () => ro.disconnect()
  }, [])
  const pad = { l: 44, r: 12, t: 12, b: 22 }
  const values = data.map(d => d.value)
  let lo = zero ? Math.min(0, ...values) : Math.min(...values)
  let hi = zero ? Math.max(0, ...values) : Math.max(...values)
  if (zero && hi - lo < 4000) hi = lo + 4000
  if (!zero && hi - lo < 20) { lo -= 10; hi += 10 }
  const room = (hi - lo) * 0.07
  if (lo < 0 || !zero) lo -= room
  hi += room
  const first = data[0].age
  const last = Math.max(data[data.length - 1].age, first + 1)
  const x = (age: number) => pad.l + ((age - first) / (last - first)) * (w - pad.l - pad.r)
  const y = (v: number) => h - pad.b - ((v - lo) / (hi - lo)) * (h - pad.t - pad.b)
  const floor = y(Math.max(lo, 0))
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(d.age).toFixed(1)} ${y(d.value).toFixed(1)}`).join('')
  const area = `${line}L${x(data[data.length - 1].age)} ${floor}L${x(first)} ${floor}Z`
  const every = [1, 2, 5, 10, 20].find(n => (last - first) / n <= 6)!
  const ages = []
  for (let a = Math.ceil(first / every) * every; a <= last; a += every) ages.push(a)
  const half = (x(first + 1) - x(first)) / 2
  const move = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left
    const age = first + ((px - pad.l) / (w - pad.l - pad.r)) * (last - first)
    setAt(data.reduce((best, d, i) => (Math.abs(d.age - age) < Math.abs(data[best].age - age) ? i : best), 0))
  }
  const pick = at === null ? null : data[Math.min(at, data.length - 1)]
  const end = data[data.length - 1]
  const recessions = data.filter(d => d.slump)
  return (
    <div className="chart">
      <div ref={box} className="plot" tabIndex={0} role="group" aria-label={`${label}. ${show(end.value)} at ${end.age}. Use the arrow keys to read each year.`}
        onPointerMove={e => move(e.clientX)} onPointerDown={e => move(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={e => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          setAt(Math.max(0, Math.min(data.length - 1, (at ?? data.length - 1) + (e.key === 'ArrowRight' ? 1 : -1))))
        }}>
        <svg width={w} height={h} aria-hidden="true">
          {recessions.map(d => <rect key={d.age} x={Math.max(pad.l, x(d.age) - half)} width={Math.min(half * 2, w - pad.r - Math.max(pad.l, x(d.age) - half))} y={pad.t} height={h - pad.t - pad.b} className="slump" />)}
          {ticks(lo, hi).map(v => <g key={v}><line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} className={v === 0 ? 'zero' : 'grid'} /><text x={pad.l - 6} y={y(v) + 4} textAnchor="end">{show(v)}</text></g>)}
          {ages.map(a => <text key={a} x={x(a)} y={h - 5} textAnchor="middle">{a}</text>)}
          <path d={area} className="area" />
          <path d={line} className="line" />
          {pick && <line x1={x(pick.age)} x2={x(pick.age)} y1={pad.t} y2={h - pad.b} className="cross" />}
          <circle cx={x((pick ?? end).age)} cy={y((pick ?? end).value)} r="5" className="dot" />
        </svg>
        {pick && <div className="tip" style={x(pick.age) > w / 2 ? { left: pad.l + 6 } : { right: pad.r + 2 }}>{tip(data.indexOf(pick))}</div>}
      </div>
      <p className="note chartfoot"><span>{recessions.length ? 'Shaded years were recessions.' : foot}</span><button className="link" onClick={() => setTable(!table)}>{table ? 'Hide table' : 'Show table'}</button></p>
      {table && <div className="tablebox"><table><thead><tr>{head.map(t => <th key={t}>{t}</th>)}</tr></thead><tbody>{data.map((d, i) => <tr key={d.age}>{row(i).map((t, n) => <td key={n}>{t}</td>)}</tr>).reverse()}</tbody></table></div>}
    </div>
  )
}

export function NetWorthChart({ data }: { data: Snapshot[] }) {
  return <AgeChart data={data.map(d => ({ age: d.age, value: d.netWorth, slump: d.phase === 'recession' }))} label="Net worth by age" foot="Net worth by age." show={short}
    head={['Age', 'Net worth', 'Earned', 'Invested', 'Owed']} row={i => [String(data[i].age), short(data[i].netWorth), short(data[i].income), short(data[i].invested), short(data[i].debt)]}
    tip={i => <><b>{money(data[i].netWorth)}</b><span>Age {data[i].age}{data[i].phase === 'recession' ? ', recession' : ''}</span><span>Earned {short(data[i].income)}</span><span>Owed {short(data[i].debt)}</span></>} />
}
