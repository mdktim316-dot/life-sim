// Every car in the game from one set of tools. The measurements live in src/data/carart.json, one row per model and generation.
import { memo, useId, useState } from 'react'
import art from '../data/carart.json'
import { paintHex } from '../engine/data'
import { photoOf, picName } from '../engine/photos'
import { rounded, shape, type CarSpec, type Drawn, type Patch, type Pt } from './art/carshape'
import { Face } from './art/wheels'

type Row = Partial<CarSpec> & { to?: number; b?: string }
const BASES = art.bases as unknown as Record<string, CarSpec>
const MODELS = art.models as unknown as Record<string, Row[]>
const TRIMS = art.trims as unknown as Record<string, Partial<CarSpec>>
const specs = new Map<string, CarSpec>()
const OPEN = /convertible|spider|spyder|roadster|cabriolet|volante|speedster|aperta/
/** The same car with the top down, for trims nobody drew by hand. */
function lowerRoof(c: CarSpec) {
  const H = c.d[1]
  const mid = c.dlo[0] < -500 && c.cowl[0] < 520
  c.open = [H - 25, H - (mid ? 60 : 150), mid ? 1080 : c.cowl[0] > 700 ? 1080 : 1180]
  c.belt = [c.belt[0] + 15, c.belt[1]]
  c.back = mid ? [-560, H - 170] : [-250, c.belt[1] + 25]
  c.roof = undefined; c.pil = []
  c.rad = [...c.rad.slice(0, 2), 60, 0, 0, 0, 160, c.rad[7]]
  c.wing = c.wing?.[0] === 'roof' ? undefined : c.wing
}
/** Later generations only list what changed since the one before. */
export function specOf(carId: string): CarSpec {
  const id = (art.older as Record<string, string>)[carId] ?? carId
  const known = specs.get(id)
  if (known) return known
  const [row, trim, year] = id.split('/')
  const list = MODELS[row] ?? MODELS.camry
  const y = year?.endsWith('n') ? 9999 : (parseInt(year ?? '') || 9999)
  let spec: Record<string, unknown> = {}
  for (const g of list) {
    if (g.b) spec = { ...BASES[g.b] }
    Object.assign(spec, g)
    if (!g.to || y <= g.to) break
  }
  const own = TRIMS[`${row}/${trim}`]
  Object.assign(spec, own)
  if (OPEN.test(trim ?? '') && !own?.open) lowerRoof(spec as unknown as CarSpec)
  specs.set(id, spec as unknown as CarSpec)
  return spec as unknown as CarSpec
}
export const drawnModels = () => Object.keys(MODELS)
export const generations = (row: string) => (MODELS[row] ?? []).map(g => g.to)

const FILL: Record<string, string> = { dark: '#151b1d', black: '#0b0f10', chrome: '#dfe6e8', gray: '#8a9599', light: '#fff', white: '#f2f4f4', lamp: '#eef4f2', amber: '#f0a030', tail: '#d8272f', glass: '#22313a', wood: '#8a5a35', carbon: '#23292c', red: '#c8202a', tire: '#1a1e1f', soft: '#1d2326', tan: '#a07b52', blue: '#1f4fa0', gold: '#c79d45' }
const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
export const tone = (hex: string, by: number) => `#${[0, 1, 2].map(i => Math.round(by > 0 ? channel(hex, i) + (255 - channel(hex, i)) * by : channel(hex, i) * (1 + by)).toString(16).padStart(2, '0')).join('')}`

/** One flat shape from the data. The first word picks the fill, the number after it rounds the corners. */
function Shape({ d, p, paint }: { d: Drawn; p: Patch; paint: string }) {
  const [name, r, ...n] = p
  const pts: Pt[] = []
  for (let i = 0; i < n.length; i += 2) pts.push([n[i] as number, n[i + 1] as number])
  const [kind, extra] = name.split(':')
  if (kind === 'line') return <path d={d.line(r ? rounded(pts, pts.map(() => r)) : pts, false)} fill="none" stroke={extra === 'paint' ? tone(paint, -0.4) : FILL[extra] ?? '#000'} strokeOpacity={FILL[extra] ? 1 : 0.45} strokeWidth={extra === 'chrome' ? 1.1 : 0.8} strokeLinecap="round" />
  if (kind === 'dot') return <circle cx={d.X(pts[0][0])} cy={d.Y(pts[0][1])} r={r * d.s} fill={FILL[extra] ?? extra} />
  const fill = kind === 'paint' ? paint : kind === 'shade' ? '#000' : kind === 'shine' ? '#fff' : FILL[kind] ?? kind
  return <path d={d.line(r ? rounded(pts, pts.map(() => r), true) : pts)} fill={fill} opacity={kind === 'shade' ? Number(extra ?? 0.25) : kind === 'shine' ? Number(extra ?? 0.2) : 1} />
}
/** Lamps by type. x is measured from the end of the car, so they stay put when the length changes. */
function lamp([type, x, h, len, ht]: [string, number, number, number, number]): Pt[] {
  switch (type) {
    case 'swept': return [[x, h - ht * 0.45], [x + len * 0.45, h - ht * 0.2], [x + len, h + ht * 0.75], [x + len * 0.7, h + ht * 0.72], [x, h + ht * 0.3]]
    case 'wedge': return [[x, h - ht / 2], [x + len, h + ht * 0.2], [x + len, h + ht * 0.45], [x, h + ht / 2]]
    case 'slim': return [[x, h - ht / 2], [x + len, h - ht * 0.1], [x + len * 1.05, h + ht / 2], [x, h + ht * 0.4]]
    case 'tall': return [[x, h - ht / 2], [x + len, h - ht / 2], [x + len * 0.75, h + ht / 2], [x, h + ht / 2]]
    case 'hook': return [[x, h - ht / 2], [x + len * 0.35, h - ht / 2], [x + len * 0.4, h + ht * 0.1], [x + len, h + ht * 0.3], [x + len, h + ht / 2], [x, h + ht / 2]]
    default: return [[x, h - ht / 2], [x + len, h - ht / 2], [x + len, h + ht / 2], [x, h + ht / 2]]
  }
}
const Lamp = ({ d, spec, back, L }: { d: Drawn; spec: [string, number, number, number, number]; back?: boolean; L: number }) => {
  const [type, x, h, len, ht] = spec
  if (type === 'none') return null
  if (type === 'round' || type === 'rounds') return <g>{(type === 'rounds' ? [0, len * 1.15] : [0]).map(o => { const cx = back ? L - x - len / 2 - o : x + len / 2 + o; return <g key={o}><ellipse cx={d.X(cx)} cy={d.Y(h)} rx={(len / 2) * d.s} ry={(ht / 2) * d.s} fill={back ? '#d8272f' : '#eef4f2'} stroke={back ? '#8e1218' : '#b9c4c6'} strokeWidth=".6" />{!back && <ellipse cx={d.X(cx)} cy={d.Y(h + ht * 0.1)} rx={len * 0.26 * d.s} ry={ht * 0.22 * d.s} fill="#fff" />}</g> })}</g>
  const pts = lamp(spec).map(([a, b]): Pt => [back ? L - a : a, b])
  const path = d.line(rounded(pts, pts.map(() => Math.min(40, ht * 0.35)), true))
  if (back) return <><path d={path} fill="#cf222b" /><path d={d.line(rounded(pts.map(([a, b]): Pt => [a, h + (b - h) * 0.45 + ht * 0.12]), pts.map(() => 14), true))} fill="#ff6a5e" opacity=".75" /></>
  const dark = ['slim', 'hook'].includes(type)
  return <><path d={path} fill={dark ? '#3a464b' : '#dfe8e9'} stroke="#0d1213" strokeOpacity=".35" strokeWidth=".4" /><path d={d.line(rounded(pts.map(([a, b]): Pt => [x + (a - x) * 0.85, h + (b - h) * (dark ? 0.34 : 0.5) + ht * 0.14]), pts.map(() => 12), true))} fill="#fff" opacity={dark ? 0.95 : 0.85} /></>
}

function Wing({ d, c, paint }: { d: Drawn; c: CarSpec; paint: string }) {
  if (!c.wing) return null
  const L = c.d[0]
  const [kind, ...raw] = c.wing
  const n = raw.map(Number)
  const fill = typeof raw[raw.length - 1] === 'string' ? FILL[raw[raw.length - 1] as string] ?? paint : paint
  const edge = { stroke: '#000', strokeOpacity: 0.35, strokeWidth: 0.4 }
  // x of the trailing edge from the tail, height, chord, where the stand sits, endplate size
  if (kind === 'wing') {
    const [x, h, chord, stand, plate = 0] = n
    const back = L - x
    return <g>
      <path d={d.line([[back - stand - 70, d.top(back - stand - 70) - 20], [back - stand - 45, h - 20], [back - stand + 35, h - 10], [back - stand + 30, d.top(back - stand + 30) - 20]])} fill="#1a2022" {...edge} />
      <path d={d.line(rounded([[back - chord, h - 12], [back - chord * 0.5, h + 14], [back, h + 34], [back, h + 8], [back - chord * 0.5, h - 26]], [14, 200, 6, 6, 200], true))} fill={fill} {...edge} />
      {plate > 0 && <path d={d.line(rounded([[back - chord - 20, h + 30], [back + 16, h + 52], [back + 16, h - plate], [back - chord + 30, h - plate * 0.8]], [24, 12, 24, 40], true))} fill={fill === paint ? tone(paint, -0.18) : fill} {...edge} />}
    </g>
  }
  // A raised edge on the trunk: length, rise
  if (kind === 'lip' || kind === 'duck') {
    const [len, rise, off = 0] = n
    const e = L - c.tail[0] - off
    return <path d={d.line(rounded([[e - len, d.top(e - len) - 14], [e - len * 0.35, d.top(e - len * 0.35) + rise * 0.45], [e + 12, c.tail[1] + rise], [e + 8, c.tail[1] - 16]], [0, 60, 8, 0], true))} fill={fill === paint ? tone(paint, kind === 'duck' ? 0.04 : -0.12) : fill} {...edge} />
  }
  // Tall loop over the trunk: length, height, start from the tail
  if (kind === 'loop') {
    const [len, rise, off, thick = 40] = n
    const e = L - off
    const a: Pt[] = [[e - len, d.top(e - len) - 20], [e - len * 0.82, c.tail[1] + rise * 0.9], [e - len * 0.45, c.tail[1] + rise], [e + 10, c.tail[1] + rise * 0.96], [e + 14, c.tail[1] + rise * 0.96 - thick], [e - len * 0.1, c.tail[1] + rise - thick * 1.5], [e - len * 0.5, c.tail[1] + rise - thick * 1.5], [e - len * 0.66, d.top(e - len * 0.66) - 20]]
    return <path d={d.line(rounded(a, [0, 160, 200, 12, 12, 60, 120, 0], true))} fill={fill} {...edge} />
  }
  // Over the back window: length past the glass, drop
  if (kind === 'roof') {
    const [len, drop = 20, thick = 45] = n
    const y = c.d[1] - c.end[1]
    return <path d={d.line(rounded([[d.ex - 120, d.top(d.ex - 120) + 2], [d.ex + len, y - drop], [d.ex + len - 10, y - drop - thick], [d.ex - 60, d.top(d.ex - 60) - thick]], [0, 10, 10, 0], true))} fill={fill === paint ? tone(paint, -0.1) : fill} {...edge} />
  }
  return null
}

const RUST = '#7a4526'
/** Small repeatable numbers from a car's id, so its dents stay where they were. */
const bits = (seed: string) => { let h = 7; for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (n: number) => { h = (h * 1103515245 + 12345) >>> 0; return ((h >>> 8) % 1000) / 1000 * n } }

export interface CarLook { id: string; color: string; condition?: number; accidents?: number; seed?: string; work?: Record<string, number>; title?: string }
/** The real car if there is a photo of it, and the drawing if there is not or it will not load. */
export const CarArt = memo(function CarArt(look: CarLook) {
  const photo = photoOf(look.id)
  const [lost, setLost] = useState('')
  const name = photo && picName(photo)
  if (!name || lost === name) return <Drawing {...look} />
  const worn = Math.max(0, Math.min(1, (78 - (look.condition ?? 90)) / 60))
  return <img className="car photo" src={`${import.meta.env.BASE_URL}cars/${name}.webp`} width={960} height={540} alt={look.title ?? ''} loading="lazy" decoding="async" draggable={false} onError={() => setLost(name)} style={worn ? { filter: `saturate(${1 - worn * 0.35}) sepia(${worn * 0.22}) brightness(${1 - worn * 0.14}) contrast(${1 - worn * 0.08})` } : undefined} />
})
function Drawing({ id, color, condition = 90, accidents = 0, seed = id, work, title }: CarLook) {
  const uid = useId().replace(/[^a-z0-9]/gi, '')
  const stock = specOf(id)
  const c = work?.wheels === undefined ? stock : { ...stock, wh: 'split', wc: 'bronze' }
  const d = shape(c)
  const paint = paintHex(color)
  const { X, Y, s, xf, xr, hub, line } = d
  const [L, H] = c.d
  const light = [0, 1, 2].reduce((n, i) => n + channel(paint, i), 0) / 3
  // Trim the empty air around small cars, but leave them a little smaller than big ones
  const tall = Math.max(H + (c.rails ? 50 : 0), c.wing?.[0] === 'wing' ? (c.wing[2] as number) + 60 : 0) * s
  const wide = Math.round(200 - (200 - Math.max(L * s + 6, (tall + 8) / 0.43)) * 0.75)
  const box = `${100 - wide / 2} ${Math.round((85 - wide * 0.43) * 10) / 10} ${wide} ${Math.round(wide * 4.3) / 10}`
  const seam = light < 70 ? '#ffffff' : '#000000'
  const cut = { fill: 'none', stroke: seam, strokeOpacity: light < 70 ? 0.24 : 0.34, strokeWidth: 0.6 }
  const beltAt = (x: number) => c.belt[0] + ((c.belt[1] - c.belt[0]) * (x - d.cx)) / (xr - d.cx)
  const worn = condition < 78 ? Math.min(1, (78 - condition) / 60) : 0
  const roll = bits(seed)
  const truck = !!c.seam
  const door = c.door.map((x, i): Pt[] => {
    const at = xf + x
    const lean = i === 0 ? -50 : 0
    const arch = hub + c.gap + 60
    const y0 = beltAt(at)
    // The back edge of a rear door bends around the wheel
    if (i === c.door.length - 1 && i > 0 && xr - at < arch) return rounded([[at + 40, y0], [at, y0 - 170], [xr - arch * 0.96, hub + arch * 0.62], [xr - arch, c.gc + 60]], [0, 90, 120, 0])
    return rounded([[at + lean, y0], [at + lean * 0.2, y0 - 260], [at, c.gc + 60]], [0, 200, 0])
  })
  const wheel = (x: number, front: boolean) => (
    <g key={x} transform={`translate(${X(x)} ${Y(hub)})`}>
      <circle r={hub * s} fill="#15191a" /><circle r={hub * s * 0.97} fill="none" stroke="#3b4447" strokeOpacity=".8" strokeWidth=".5" />
      {c.wh === 'white' && <circle r={hub * s * 0.86} fill="none" stroke="#f2f4f4" strokeWidth="1.5" />}
      <g transform={`scale(${hub * s * c.rim})`} style={{ '--paint': paint } as React.CSSProperties}>
        <Face style={c.wh === 'white' ? 'hub' : c.wh} color={c.wc} />
        {c.cal && <path d={front ? 'M.36 -.62A.72 .72 0 0 1 .72 -.06L.5 -.04A.5 .5 0 0 0 .25 -.43Z' : 'M-.36 -.62A.72 .72 0 0 0 -.72 -.06L-.5 -.04A.5 .5 0 0 1 -.25 -.43Z'} fill={FILL[c.cal] ?? c.cal} opacity=".9" style={{ mixBlendMode: 'normal' }} />}
      </g>
    </g>
  )
  return (
    <svg className="car" viewBox={box} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`p${uid}`} x1="0" y1={Y(H)} x2="0" y2={Y(c.gc)} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={tone(paint, c.metal ? 0.3 : 0.2)} /><stop offset=".38" stopColor={tone(paint, 0.06)} /><stop offset=".6" stopColor={paint} /><stop offset="1" stopColor={tone(paint, -0.36)} />
        </linearGradient>
        <linearGradient id={`g${uid}`} x1="0" y1={Y(H)} x2="0" y2={Y(c.belt[0] - 40)} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#141d22" /><stop offset="1" stopColor="#3d5058" /></linearGradient>
        <clipPath id={`b${uid}`}><path d={d.body} /></clipPath>
        {d.glass && <clipPath id={`w${uid}`}><path d={d.glass} /></clipPath>}
      </defs>
      <ellipse cx="100" cy="79.200" rx={(L * s) / 2 + 2} ry="3" fill="#000" opacity=".4" />
      {c.bar === 'spare' && <g><rect x={X(L - 70)} y={Y(1240)} width={250 * s} height={760 * s} rx={70 * s} fill="#15191a" /><rect x={X(L - 60)} y={Y(1010)} width={255 * s} height={300 * s} rx={40 * s} fill="#3b4447" /></g>}
      {d.open && <g>{(c.open?.[1] ?? 0) > 0 && [0, 1].map(i => <rect key={i} x={X(d.cx + (c.open![2] ?? 1050) + i * 90)} y={Y(c.open![1])} width={190 * s} height={420 * s} rx={70 * s} fill={i ? '#20282b' : '#2d383c'} />)}<path d={d.open.shield} fill="#8fb0ba" opacity=".55" /><path d={d.open.frame} fill="none" stroke={c.trim === 'chrome' ? '#e4eaec' : '#1a2022'} strokeWidth="1.500" strokeLinejoin="round" /></g>}
      <path d={line([[xf - hub - 90, c.gc + 40], [xf - hub * 0.9, hub * 2 + c.gap], [xr + hub * 0.9, hub * 2 + c.gap], [xr + hub + 90, c.gc + 40]])} fill="#07090a" />
      {c.wing?.[0] === 'wing' && <Wing d={d} c={c} paint={paint} />}
      <path d={d.body} fill={`url(#p${uid})`} />
      <g clipPath={`url(#b${uid})`}>
        {d.roof && <path d={d.roof} fill={FILL[c.roof!] ?? (c.roof === 'paint' ? paint : c.roof)} />}
        {c.roof === 'soft' && d.roof && <path d={line([[d.cx, H], [L, H], [L, H - 60], [d.cx, H - 60]])} fill="#fff" opacity=".08" />}
        {c.crease.map((k, i) => { const p: Pt[] = [[k[0], k[1]], [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2 + (k[4] ?? 0)], [k[2], k[3]]]; const q = rounded(p, [0, 900, 0]); return <g key={i}><path d={line(q, false)} fill="none" stroke="#000" strokeOpacity=".28" strokeWidth=".7" /><path d={line(q.map(([a, b]): Pt => [a, b + 16]), false)} fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth=".6" /></g> })}
        {c.hip && <path d={line(rounded([[xr - hub - 560, c.belt[1] - 250], [xr - hub * 0.8, c.belt[1] - 40], [xr + hub * 0.7, c.belt[1] - 40], [xr + hub + 420, c.belt[1] - 260], [xr + hub * 0.7, c.belt[1] - 130], [xr - hub * 0.8, c.belt[1] - 140]], [0, 380, 380, 0, 380, 380], true))} fill="#fff" opacity={0.07 + c.hip * 0.05} />}
        {c.clad > 0 && <path d={line([[0, 0], [L, 0], [L, c.clad + 20], [xr + hub, c.clad], [xf - hub, c.clad], [0, c.clad + 30]])} fill="#1e2426" />}
        <path d={line(rounded([[0, c.gc + 26], [L, c.gc + 26], [L, 0], [0, 0]], [0, 0, 0, 0]))} fill="#000" opacity=".3" />
        <Lamp d={d} spec={c.head} L={L} /><Lamp d={d} spec={c.tl} back L={L} />
        {c.xi?.map((p, i) => <Shape key={i} d={d} p={p} paint={paint} />)}
        {c.arc?.map(([fill, from, to, drop, w], i) => <path key={i} d={line(Array.from({ length: 41 }, (_, k): Pt => { const x = from + ((to - from) * k) / 40; return [x, d.top(x) - drop] }), false)} fill="none" stroke={FILL[fill] ?? paint} strokeWidth={w * s} strokeLinejoin="round" />)}
        <path d={d.body} fill="none" stroke="#fff" strokeOpacity={light > 200 ? 0.5 : 0.3} strokeWidth="1.500" />
      </g>
      {c.flr > 0 && [xf, xr].map(x => <path key={x} d={c.arch === 'round' ? line(Array.from({ length: 21 }, (_, i): Pt => { const a = (Math.PI * (i - 0.6)) / 18.800; return [x + Math.cos(a) * (hub + c.gap + c.flr / 2), hub + Math.sin(a) * (hub + c.gap + c.flr / 2)] }).filter(p => p[1] > c.gc), false) : line(rounded([[x + (hub + c.gap) * 1.14, c.gc + 20], [x + (hub + c.gap) * 0.68, hub * 2 + c.gap + c.flr / 2], [x - (hub + c.gap) * 0.68, hub * 2 + c.gap + c.flr / 2], [x - (hub + c.gap) * 1.2, c.gc + 20]], [0, 130, 130, 0]), false)} fill="none" stroke={c.clad > 0 || c.bar === 'flares' ? '#1e2426' : tone(paint, -0.22)} strokeWidth={c.flr * s} />)}
      {d.glass && <><path d={d.glass} fill={`url(#g${uid})`} stroke={c.trim === 'chrome' ? '#e8edee' : c.trim === 'body' ? tone(paint, -0.25) : '#0c1011'} strokeWidth={c.trim === 'chrome' ? 0.9 : 0.8} strokeLinejoin="round" />
        <g clipPath={`url(#w${uid})`}>
          <path d={line([[d.cx + 700, H], [d.cx + 900, H], [d.cx + 420, c.belt[0]], [d.cx + 220, c.belt[0]]])} fill="#fff" opacity=".12" /><path d={line([[xr - 420, H], [xr - 130, H], [xr - 640, c.belt[1] - 60], [xr - 930, c.belt[1] - 60]])} fill="#fff" opacity=".09" />
          {c.pil.map(([x, w, lean, fill], i) => <path key={i} d={line([[xf + x - w / 2 + lean, H + 40], [xf + x + w / 2 + lean, H + 40], [xf + x + w / 2, c.belt[0] - 140], [xf + x - w / 2, c.belt[0] - 140]])} fill={fill === 'p' ? `url(#p${uid})` : fill === 'c' ? '#e8edee' : '#0d1213'} />)}
          {c.trim === 'chrome' && <path d={d.glass} fill="none" stroke="#e8edee" strokeWidth="1.300" />}
        </g></>}
      {c.head[0] !== 'none' && !c.pts && <path d={line([[c.head[1] + c.head[3] * 0.8, c.head[2] - c.head[4] * 0.3], [xf - (hub + c.gap) * 0.8, hub + (hub + c.gap) * 0.62]], false)} {...cut} strokeOpacity={0.2} />}
      {c.tl[0] !== 'none' && !c.pts && !truck && <path d={line([[L - c.tl[1] - c.tl[3] * 0.8, c.tl[2] - c.tl[4] * 0.4], [xr + (hub + c.gap) * 0.8, hub + (hub + c.gap) * 0.6]], false)} {...cut} strokeOpacity={0.2} />}
      {door.map((p, i) => <path key={i} d={line(p, false)} {...cut} />)}
      {truck && c.seam!.map(x => <path key={x} d={line([[xr + x, c.back[1] - 6], [xr + x, c.gc + 60]], false)} {...cut} strokeWidth="1" />)}
      {(c.handles ?? c.door.slice(1).map(x => [x - 190, 0])).map(([x, h], i) => <rect key={i} x={X(xf + x)} y={Y(h || beltAt(xf + x) - 105)} width={150 * s} height="1" rx=".5" fill={c.trim === 'chrome' ? '#dfe6e8' : seam} opacity={c.trim === 'chrome' ? 0.9 : 0.4} />)}
      {c.rails && <path d={line(rounded([[d.cx + c.ws[0] + 180, d.top(d.cx + c.ws[0] + 180) - 6], [d.cx + c.ws[0] + 260, d.top(d.cx + c.ws[0] + 260) + 38], [d.ex - 190, d.top(d.ex - 190) + 38], [d.ex - 80, d.top(d.ex - 80) - 6]], [0, 60, 60, 0]), false)} fill="none" stroke={c.rails === 'chrome' ? '#cfd8da' : '#1e2426'} strokeWidth="1.100" />}
      {c.wing && c.wing[0] !== 'wing' && <Wing d={d} c={c} paint={paint} />}
      {c.x?.map((p, i) => <Shape key={i} d={d} p={p} paint={paint} />)}
      {!c.open && c.belt[0] < 2000 && c.bar !== 'nomirror' && <path d={line(rounded([[d.cx + 215, beltAt(d.cx) + 20], [d.cx + 235, beltAt(d.cx) + 130], [d.cx + 400, beltAt(d.cx) + 120], [d.cx + 380, beltAt(d.cx) + 15]], [30, 40, 40, 20], true))} fill={c.trim === 'chrome' ? '#cfd8da' : tone(paint, -0.15)} stroke="#000" strokeOpacity=".3" strokeWidth=".4" />}
      {wheel(xf, true)}{wheel(xr, false)}
      {worn > 0 && <g clipPath={`url(#b${uid})`}>
        <path d={d.body} fill="#b9ad98" opacity={worn * 0.2} />
        <path d={line([[0, c.gc + 200], [L, c.gc + 170], [L, 0], [0, 0]])} fill="#6b5a41" opacity={worn * 0.34} />
        {condition < 48 && [xf, xr].map(x => <path key={x} d={line(rounded(Array.from({ length: 9 }, (_, i): Pt => { const a = Math.PI * (0.12 + i * 0.095); const r = hub + c.gap + 10 + roll(75); return [x + Math.cos(a) * r, hub + Math.sin(a) * r] }).concat([[x - hub, hub], [x + hub, hub]]), [40], true))} fill={RUST} opacity={Math.min(0.9, (50 - condition) / 26)} />)}
        {condition < 40 && Array.from({ length: 4 }, (_, i) => { const x = xf + hub + 150 + roll(c.d[2] - hub * 2 - 300); return <ellipse key={i} cx={X(x)} cy={Y(c.gc + 40 + roll(90))} rx={(40 + roll(110)) * s} ry={(20 + roll(40)) * s} fill={RUST} opacity=".8" /> })}
        {condition < 62 && Array.from({ length: 3 }, (_, i) => { const x = xf + 300 + roll(c.d[2] - 300), y = c.gc + 220 + roll(260); return <path key={i} d={line([[x, y], [x + 120 + roll(260), y + roll(60) - 30]], false)} stroke="#fff" strokeOpacity=".4" strokeWidth=".5" fill="none" /> })}
        {condition < 34 && <ellipse cx={X(xf + 700 + roll(900))} cy={Y(c.gc + 330)} rx={150 * s} ry={90 * s} fill="#000" opacity=".16" />}
        {accidents > 0 && condition < 60 && <path d={line([[0, 0], [xf - 260, 0], [xf - 330, 2000], [0, 2000]])} fill="#8a9092" opacity=".6" />}
      </g>}
    </svg>
  )
}
