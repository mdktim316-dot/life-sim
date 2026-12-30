// Every home in the game, drawn from the plans in src/data/homeart.json and placed in the city it stands in.
import { memo, useId, type ReactNode } from 'react'
import data from '../data/homeart.json'
import { homeType, regionOf } from '../engine/data'
import { Bays, P, Skin, chance, draw, mix, type Kit, type Palette, type Part, type Pt } from './art/house'

interface Plan { w: number; h: number; p: Part[]; terr?: [number, number, number] }
interface Kind { g: string; yard: string; roofs: { k: string; c: string }[]; stone: string; gh?: number; gm?: string; big?: number; plans: Plan[] }
const KINDS = data.homes as unknown as Record<string, Kind>
const PALETTES = data.palettes as Record<string, Palette>
const REGIONS = data.regions as Record<string, { back: string; trees: string[]; grass: string }>
const LEAF: Record<string, [string, string]> = { oak: ['#3f7a4c', '#2f6340'], elm: ['#4c8a55', '#387045'], maple: ['#c07a3a', '#a35f2e'], liveoak: ['#4a7347', '#385c39'], pine: ['#2f6650', '#24523f'], cedar: ['#3b6b52', '#2d5642'], aspen: ['#c9b24a', '#ab943a'], cypress: ['#2f6049', '#244c3a'], palm: ['#4f9060', '#3b7449'] }

function Tree({ x, y = 110, h, kind, dim = 0 }: { x: number; y?: number; h: number; kind: string; dim?: number }): ReactNode {
  const [a, b] = LEAF[kind] ?? LEAF.oak
  const lit = dim ? mix(a, -dim) : a, shade = dim ? mix(b, -dim) : b
  const bark = kind === 'aspen' ? '#d9d6c8' : '#5e4735'
  if (kind === 'pine' || kind === 'cedar') return <g><path d={`M${x - 0.9} ${y}h1.800v${-h * 0.2}h-1.800Z`} fill={bark} />{[0, 1, 2].map(i => { const w = h * (kind === 'cedar' ? 0.17 : 0.24) * (1 - i * 0.24), at = y - h * (0.14 + i * 0.25); return <path key={i} d={`M${x} ${at - h * 0.4}L${x + w} ${at}H${x - w}Z`} fill={i % 2 ? lit : shade} /> })}</g>
  if (kind === 'cypress') return <path d={`M${x} ${y - h}C${x + h * 0.15} ${y - h * 0.6} ${x + h * 0.12} ${y - h * 0.1} ${x} ${y}C${x - h * 0.12} ${y - h * 0.1} ${x - h * 0.15} ${y - h * 0.6} ${x} ${y - h}Z`} fill={lit} />
  if (kind === 'palm') return <g><path d={`M${x - 0.8} ${y}Q${x + 1.5} ${y - h * 0.5} ${x + 0.4} ${y - h * 0.9}h1.500Q${x + 3} ${y - h * 0.5} ${x + 1.2} ${y}Z`} fill="#8a6f52" />{[-1, -0.55, 0.1, 0.6, 1].map((s, i) => <path key={i} d={`M${x + 1} ${y - h * 0.9}q${s * h * 0.18} ${-h * 0.16} ${s * h * 0.34} ${h * (0.02 + Math.abs(s) * 0.1)}q${-s * h * 0.14} ${-h * 0.04} ${-s * h * 0.34} ${-h * (0.02 + Math.abs(s) * 0.1)}Z`} fill={i % 2 ? lit : shade} />)}</g>
  if (kind === 'liveoak') return <g><path d={`M${x - 1.6} ${y}l.5 ${-h * 0.45}l${-h * 0.22} ${-h * 0.16}M${x + 1} ${y}l0 ${-h * 0.45}l${h * 0.24} ${-h * 0.16}M${x} ${y}v${-h * 0.6}`} stroke={bark} strokeWidth="2" fill="none" /><ellipse cx={x} cy={y - h * 0.68} rx={h * 0.56} ry={h * 0.26} fill={shade} /><ellipse cx={x - h * 0.12} cy={y - h * 0.76} rx={h * 0.4} ry={h * 0.2} fill={lit} /></g>
  if (kind === 'aspen') return <g>{[-0.09, 0.08].map((o, i) => <g key={i}><path d={`M${x + h * o} ${y}v${-h * (0.8 + i * 0.1)}`} stroke={bark} strokeWidth="1.300" /><ellipse cx={x + h * o} cy={y - h * (0.64 + i * 0.08)} rx={h * 0.11} ry={h * 0.3} fill={i ? lit : shade} /></g>)}</g>
  return <g><path d={`M${x - 1.3} ${y}l.5 ${-h * 0.5}h1.600l.5 ${h * 0.5}Z`} fill={bark} /><circle cx={x - h * 0.15} cy={y - h * 0.56} r={h * 0.2} fill={shade} /><circle cx={x + h * 0.16} cy={y - h * 0.58} r={h * 0.21} fill={shade} /><circle cx={x} cy={y - h * 0.74} r={h * 0.25} fill={lit} /></g>
}
/** The place behind the house. A mountain in Denver, a grain elevator in Wichita, towers in New York. */
function Backdrop({ back, seed }: { back: string; seed: number }): ReactNode {
  const far = '#33496f', near = '#283b5e'
  const pick = (i: number) => chance(seed, i, 3)
  switch (back) {
    case 'mountains': return <><path d="M-4 110V82L18 58l16 14 22-30 20 24 14-12 24 28 22-34 26 30 18-20 24 26 20-14 16 16v28Z" fill="#4a628c" /><path d="M56 42l-9 12 6-2 4 4 5-5 5 3ZM136 48l-8 12 6-2 5 4 4-4 4 1ZM18 58l-6 7 5-1 3 3 4-3 1 0Z" fill="#dfe9e8" opacity=".85" /><path d="M-4 110V92q30-12 62-3t64-2 60 0 62 3v20Z" fill={near} /></>
    case 'plains': return <><path d="M-4 110V97q60-4 124-1t124-1v15Z" fill={far} /><g fill="#3f5780">{pick(1) < 0.5 ? <path d="M22 98V74h5v-5h7v5h5v24ZM41 98V80h6v18Z" /> : <path d="M206 98l2-18h-3q-3-10 7-12 10 2 7 12h-3l2 18h-1.500l-2-16h-5l-2 16Z" />}</g><path d="M-4 110v-9q80-5 248 0v9Z" fill={near} /></>
    case 'pines': return <><path d="M-4 110V88q50-8 110-2t138-3v27Z" fill={far} />{Array.from({ length: 26 }, (_, i) => { const x = i * 10 - 4, h = 14 + pick(i) * 14; return <path key={i} d={`M${x} ${104 - h}l5 ${h}h-10Z`} fill={near} /> })}<path d="M-4 110v-9h248v9Z" fill={near} /></>
    case 'hills': return <><path d="M-4 110V90q40-16 84-4 40-14 80 0 40-10 84 2v22Z" fill={far} /><path d="M-4 110V99q60-8 124-2t124-1v14Z" fill={near} />{[12, 60, 178, 226].map((x, i) => <ellipse key={x} cx={x} cy={97} rx={9 + pick(i) * 4} ry="4.500" fill="#22345a" />)}</>
    case 'bay': return <><path d="M-4 110V86q30-18 62-6 26-20 60-4 34-16 62-2 34-12 64 4v32Z" fill={far} />{Array.from({ length: 26 }, (_, i) => <rect key={i} x={i * 9.6 + pick(i) * 3} y={91 + pick(i + 40) * 9} width="4.500" height="4" fill={pick(i + 9) < 0.5 ? '#6f85ab' : '#8a9dc0'} opacity=".6" />)}<path d="M-4 110v-9q90-6 248 0v9Z" fill={near} /></>
    case 'skyline': return <>{Array.from({ length: 19 }, (_, i) => { const h = 16 + pick(i) * 44, w = 10 + pick(i + 30) * 6; return <g key={i}><path d={`M${i * 13 - 6} 110v${-h}h${w}v${h}Z`} fill={i % 2 ? '#34496f' : '#2b3f64'} />{Array.from({ length: 5 }, (_, j) => pick(i * 7 + j) < 0.5 && <rect key={j} x={i * 13 - 4 + (j % 2) * 5} y={114 - h + j * 7} width="1.600" height="2" fill="#ffd98a" opacity=".55" />)}</g> })}<path d="M-4 110v-7h248v7Z" fill="#22345a80" /></>
    default: return <><path d="M-4 110V90q26-9 52-3 24-10 56-2 30-9 60 0 34-8 80 2v23Z" fill={far} />{Array.from({ length: 17 }, (_, i) => <circle key={i} cx={i * 15 + pick(i) * 5} cy={101 - pick(i + 5) * 4} r={7 + pick(i + 11) * 4} fill={near} />)}</>
  }
}
const Bush = ({ x, r = 3.6, c = '#3c7a4e' }: { x: number; r?: number; c?: string }) => <><ellipse cx={x} cy={110.5 - r * 0.7} rx={r} ry={r * 0.86} fill={c} /><ellipse cx={x - r * 0.25} cy={110 - r} rx={r * 0.55} ry={r * 0.4} fill="#fff" opacity=".12" /></>
const Grass = ({ x, h = 6, c = '#b9ab62', y = 111 }: { x: number; h?: number; c?: string; y?: number }) => <path d={`M${x} ${y}q-1-${h * 0.6}-3-${h}M${x} ${y}q0-${h * 0.7}-.6-${h * 1.1}M${x} ${y}q1-${h * 0.6} 2.800-${h}M${x} ${y}q2-${h * 0.3} 4-${h * 0.6}`} stroke={c} strokeWidth=".9" fill="none" />
const Flowers = ({ x, seed, y = 110 }: { x: number; seed: number; y?: number }) => <><ellipse cx={x} cy={y - 0.8} rx="4" ry="2" fill="#3c7a4e" />{[-2.4, 0, 2.4].map((o, i) => <circle key={i} cx={x + o} cy={y - 2.2 - (i % 2)} r="1.150" fill={['#e8637a', '#f3c44e', '#f1ede0', '#b98ad6'][Math.floor(chance(seed, x, i) * 4)]} />)}</>
const Fence = ({ x, w, c = '#f1eee2', y = 119, kind = 'picket' }: { x: number; w: number; c?: string; y?: number; kind?: string }) => w < 6 ? null : kind === 'rail' ? <path d={`M${x} ${y - 5.5}h${w}M${x} ${y - 2.6}h${w}${Array.from({ length: Math.floor(w / 11) + 1 }, (_, i) => `M${x + i * 11} ${y}v-7.400`).join('')}`} stroke={c} strokeWidth="1.100" fill="none" /> : <><path d={`M${x} ${y - 4.6}h${w}M${x} ${y - 1.8}h${w}`} stroke={c} strokeWidth=".7" /><path d={Array.from({ length: Math.floor(w / 2.6) }, (_, i) => `M${x + 1.3 + i * 2.6} ${y}v-6.200`).join('')} stroke={c} strokeWidth="1.200" /></>
const Lamp = ({ x, y = 118 }: { x: number; y?: number }) => <><path d={`M${x} ${y}v-26q0-3 4-3`} stroke="#1d2628" strokeWidth="1.200" fill="none" /><circle cx={x + 4.4} cy={y - 28.4} r="6" fill="#ffd98a" opacity=".16" /><circle cx={x + 4.4} cy={y - 28.4} r="1.700" fill="#ffe6ad" /></>
const Parked = ({ x, c, y = 126 }: { x: number; c: string; y?: number }) => <g><path d={`M${x} ${y - 2}v-3.400q.4-1.600 3-1.900l3.600-.5 3.200-3.300q.8-.7 2-.7h6.200q1.300 0 2.200.8l3.200 3.200 3.400.6q1.600.4 1.600 2v3.200Z`} fill={c} /><path d={`M${x + 7.6} ${y - 8}l2.600-2.700q.5-.4 1.200-.4h2.600v3.100ZM${x + 15} ${y - 11.100}h2.800q.8 0 1.300.5l2.300 2.600h-6.400Z`} fill="#1d2a2e" />{[x + 6.4, x + 22.4].map(a => <circle key={a} cx={a} cy={y - 2} r="2.500" fill="#15191a" stroke="#8a9396" strokeWidth=".8" />)}</g>
const Rock = ({ x, r = 4, y = 112 }: { x: number; r?: number; y?: number }) => <><path d={`M${x - r} ${y}l${r * 0.3}-${r * 0.8} ${r * 0.8}-${r * 0.35} ${r * 0.7} ${r * 0.4} ${r * 0.4} ${r * 0.75}Z`} fill="#8f8d82" /><path d={`M${x - r * 0.7} ${y - r * 0.8}l${r * 0.8}-${r * 0.35} ${r * 0.3} ${r * 0.8}Z`} fill="#fff" opacity=".16" /></>

export interface HomeLook { typeId: string; color: string; look?: number[]; city?: string; condition?: number; garage?: number; work?: Record<string, number>; title?: string }
/** look is [plan, roof, yard, garage, mirrored]. Homes from before looks existed get the first of each. */
export const HomeArt = memo(function HomeArt({ typeId, color, look = [0, 0, 0, 0, 0], city, condition = 85, garage = 0, work, title }: HomeLook) {
  const uid = useId().replace(/[^a-z0-9]/gi, '')
  const type = homeType(typeId)
  const kind = KINDS[type.art] ?? KINDS.starter
  const [pi, ri, yi, gi, flip] = look.map((n, i) => n % (i === 4 ? 2 : 4))
  const plan = kind.plans[pi]
  const region = REGIONS[regionOf(city ?? '')]
  const seed = look.reduce((n, v, i) => n * 5 + v + i, 17) * 131 + typeId.length * 977 + color.length * 31
  const roof = kind.roofs[ri]
  const pal = PALETTES[color] ?? PALETTES[type.colors[0]]
  const bays = Math.min(kind.big ? 4 : 3, Math.ceil(garage))
  const k: Kit = { pal, roof, stone: kind.stone, seed, door: gi, bays }
  // The garage goes on the right side of the plan, then the whole thing may be mirrored
  const outside = kind.g === 'side' && bays > 0
  const each = 15, gh = kind.gh ?? 16
  const gw = outside ? bays * each + 5 : 0
  const gx = plan.w + (gi === 2 ? 9 : -1)
  const total = plan.w + (outside ? gw + (gi === 2 ? 9 : -1) : 0)
  const scale = Math.min(1.42, 206 / total, 97 / plan.h)
  const left = (240 - total * scale) / 2
  const at = (x: number) => { const v = left + x * scale; return flip ? 240 - v : v }
  const from = at(flip ? total : 0), to = at(flip ? 0 : total)
  const parts: Part[] = []
  if (outside) {
    const m = kind.gm ?? (plan.p.find(p => p[0] === 'wall' && p[5] === 'a')?.[6] as string) ?? 'lap'
    const carport = ['mobile', 'starter', 'ranch', 'midcentury', 'duplex', 'aframe', 'cabin', 'bungalow'].includes(typeId)
    if (gi === 3 && carport) parts.push(['cols', gx + 1, 0, gw - 2, gh - 2, bays + 1, 1.5, 't'], ['slab', gx, gh - 2, gw, 3, 'r', 2])
    else if (gi === 3) parts.push(['wall', gx, 0, gw, gh, 'a', m], ['barnroof', gx, gh, gw, Math.min(18, gw * 0.4), 'a', m], ['win', gx + gw / 2 - 4, gh + 3, 8, 6, 'cross'])
    else if (gi === 0) parts.push(['wall', gx, 0, gw, gh, 'a', m], ['gable', gx, gh, gw, Math.min(13, gw * 0.3), 'b', m, 2])
    else if (gi === 1) parts.push(['wall', gx, 0, gw, gh, 'a', m], ['side', gx, gh, gw, 9, 2])
    else parts.push(['wall', gx, 0, gw, gh, 'a', m], ['hip', gx, gh, gw, 9, 10, 2])
  }
  const open = gi === 3 && ['mobile', 'starter', 'ranch', 'midcentury', 'duplex', 'aframe', 'cabin', 'bungalow'].includes(typeId)
  const doors = plan.p.filter(p => p[0] === 'door').map(p => at((p[1] as number) + (p[3] as number) / 2))
  const inside = plan.p.filter(p => p[0] === 'bays').map(p => ({ x: at((p[1] as number) + (p[3] as number) / 2), w: (p[3] as number) * scale }))
  const drives = outside ? [{ x: at(gx + gw / 2), w: (gw - 5) * scale }] : bays > 0 ? inside.slice(0, 1) : []
  const clear = (x: number, r = 5) => doors.every(d => Math.abs(d - x) > r + 3) && drives.every(d => Math.abs(d.x - x) > d.w / 2 + r) && inside.every(d => Math.abs(d.x - x) > d.w / 2 + 2)
  const along: number[] = []
  for (let x = from + 5; x < (outside ? at(flip ? 0 : plan.w) : to) - 4; x += 8) if (clear(x, 3)) along.push(x)
  if (flip && outside) along.splice(0, along.length, ...along.filter(x => x > at(plan.w) + 3))
  const [t1, t2] = region.trees
  const yard = kind.yard
  const mood = Math.floor(chance(seed, 9, 9) * 3)
  const sky = [['#1c3560', '#6f8fc4'], ['#243c66', '#9fb4d8'], ['#2c3f63', '#d9a96a']][mood]
  const wild = condition < 48
  const grass = yard === 'dry' ? '#b8a676' : yard === 'lot' ? mix(region.grass, 0.12) : wild ? mix(region.grass, -0.12) : region.grass
  const street = yard === 'street'
  const rough = yard === 'farm' || yard === 'ranch' || yard === 'woods' || yard === 'lake' || yard === 'estate'
  const l = from * 0.5, r = 240 - (240 - to) * 0.5
  const worst = plan.p.find(p => p[0] === 'win' && (p[4] as number) >= 8)
  const top = plan.p.find(p => p[0] === 'side' || p[0] === 'hip')
  return (
    <svg className="homeart" viewBox="0 0 240 132" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs><linearGradient id={`s${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient><clipPath id={`c${uid}`}><rect width="240" height="132" rx="8" /></clipPath></defs>
      <g clipPath={`url(#c${uid})`}>
        <rect width="240" height="112" fill={`url(#s${uid})`} />
        <circle cx={chance(seed, 4) < 0.5 ? 40 : 200} cy={30 + chance(seed, 5) * 16} r={mood === 1 ? 7 : 12} fill={mood === 1 ? '#e8efe6' : '#ffd34d'} opacity={mood === 1 ? 0.8 : 0.9} />
        {yard !== 'roof' && <Backdrop back={street && region.back !== 'bay' ? 'skyline' : region.back} seed={seed} />}
        {yard === 'roof' && <Backdrop back="skyline" seed={seed} />}
        <Behind yard={yard} v={yi} l={l} r={r} from={from} to={to} t1={t1} t2={t2} seed={seed} />
        {/* The ground, then anything paved */}
        {street || yard === 'roof' ? <><rect y="110" width="240" height="12" fill="#8f958f" /><path d={Array.from({ length: 13 }, (_, i) => `M${i * 20 + 4} 110l-4 12`).join('')} stroke="#000" strokeOpacity=".13" strokeWidth=".7" /><rect y="122" width="240" height="1.600" fill="#c4c8c0" /><rect y="123.600" width="240" height="9" fill="#2c3436" /></>
          : <><rect y="109.500" width="240" height="23" fill={grass} /><path d="M0 116q60-3 120 0t120 0v16H0Z" fill="#000" opacity=".07" />{!rough && <><rect y="124" width="240" height="3.500" fill="#b9bbb0" /><rect y="127.500" width="240" height="5" fill="#2c3436" /></>}</>}
        {yard === 'lake' && <><path d="M0 118q30-3 60 0t60 0 60 0 60 0v14H0Z" fill="#3b7d8c" /><path d="M10 123h26M60 127h34M120 122h22M170 126h40" stroke="#cfe8e6" strokeOpacity=".5" strokeWidth=".9" /></>}
        {drives.map((d, i) => <path key={i} d={`M${d.x - d.w / 2} 109.500h${d.w}l${rough ? 5 : 2} ${rough ? 23 : 15}h${-d.w - (rough ? 10 : 4)}Z`} fill={rough ? '#b5a88c' : street ? '#7d847f' : '#a6a89e'} opacity={yard === 'lake' ? 0 : 1} />)}
        {!street && yard !== 'roof' && doors.slice(0, 1).map((d, i) => <path key={i} d={`M${d - 3.4} 109.500h6.800l${yard === 'lake' ? 1 : 3} ${yard === 'lake' ? 8.5 : 14.5}h${yard === 'lake' ? -8.8 : -12.8}Z`} fill={rough ? '#c2b497' : '#cbc8ba'} />)}
        <g transform={`${flip ? 'translate(240 0) scale(-1 1) ' : ''}translate(${left} ${110 - 110 * scale}) scale(${scale})`}>
          {outside && <g>
            {gi === 2 && <path d={P([[plan.w - 1, 0], [gx, 0], [gx, 7], [plan.w - 1, 7]])} fill={mix(pal.b, -0.2)} />}
            {open && <path d={P([[gx + 1, 0], [gx + gw - 1, 0], [gx + gw - 1, gh - 2], [gx + 1, gh - 2]])} fill="#000" opacity=".34" />}
            {parts.map((p, i) => draw(p, i, k))}
            {open ? <Parked x={gx + gw / 2 - 14} y={110} c={['#8c2f36', '#3c5f86', '#c8cdca', '#33383a'][seed % 4]} /> : <Bays x={gx + 3} w={gw - 6} h={gh - 3.5} n={bays} k={k} />}
          </g>}
          {plan.p.map((p, i) => draw(p, i, k))}
          {condition < 44 && top && <>{[0.2, 0.56].map((f, i) => <path key={i} d={P(quad((top[1] as number) + (top[3] as number) * f, (top[2] as number) + 3 + i * 2, 9, 4))} fill={i ? '#2a2f2e' : '#8a7f6c'} opacity=".8" />)}</>}
          {condition < 30 && worst && <g><Skin poly={quad(worst[1] as number, worst[2] as number, worst[3] as number, worst[4] as number)} fill="#9a7a50" m="batten" /></g>}
          {condition < 55 && plan.p.filter(p => p[0] === 'wall').slice(0, 2).map((p, i) => <path key={i} d={P([[(p[1] as number) + 2, p[2] as number], [(p[1] as number) + (p[3] as number) * 0.4, p[2] as number], [(p[1] as number) + (p[3] as number) * 0.3, (p[2] as number) + 5], [(p[1] as number) + 5, (p[2] as number) + 8]])} fill="#3b3626" opacity=".28" />)}
        </g>
        {plan.terr && <Terrace v={yi} x={at(flip ? plan.terr[0] + plan.terr[1] : plan.terr[0])} w={plan.terr[1] * scale} y={110 - plan.terr[2] * scale} />}
        <Front yard={yard} v={yi} l={l} r={r} from={from} to={to} along={along} t1={t1} t2={t2} seed={seed} garage={gi} drives={drives} door={doors[0] ?? 120} />
        {work?.pool !== undefined && !street && yard !== 'roof' && <g transform={`translate(${flip ? 178 : 22} 0)`}><ellipse cx="20" cy="120" rx="19" ry="5.500" fill="#d9d4c4" /><ellipse cx="20" cy="120" rx="16.500" ry="4" fill="#4fb4c4" /></g>}
        {wild && !street && yard !== 'roof' && Array.from({ length: 16 }, (_, i) => <Grass key={i} x={6 + i * 15 + chance(seed, i) * 8} h={5 + chance(seed, i, 2) * 6} c="#8f9a4c" y={112 + chance(seed, i, 5) * 9} />)}
      </g>
    </svg>
  )
})
const quad = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

interface Spot { yard: string; v: number; l: number; r: number; from: number; to: number; t1: string; t2: string; seed: number }
/** Trees and buildings that stand behind the house. */
function Behind({ yard, v, l, r, from, to, t1, t2, seed }: Spot): ReactNode {
  const mid = (from + to) / 2
  switch (yard) {
    case 'street': return <>{[from - 34, to].map((x, i) => { const h = 34 + chance(seed, x) * 34; const c = ['#6b5a50', '#5f6a6c', '#7a6654', '#586569'][Math.floor(chance(seed, x, 7) * 4)]; return <g key={i}><path d={`M${x} 110v${-h}h34v${h}Z`} fill={c} /><path d={`M${x - 1} ${110 - h}h36v-3h-36Z`} fill={mix(c, -0.25)} />{Array.from({ length: Math.floor(h / 13) * 3 }, (_, j) => <rect key={j} x={x + 4 + (j % 3) * 10} y={114 - h + Math.floor(j / 3) * 13} width="6" height="7.500" fill={chance(seed, x + j, 4) < 0.45 ? '#ffd98a' : '#31474b'} opacity=".85" />)}</g> })}</>
    case 'farm': return <>{v === 0 || v === 2 ? <g transform={`translate(${v ? r - 16 : l - 20} 0)`}><path d="M0 110V86l6-9 11-5 11 5 6 9v24Z" fill="#9b4033" /><path d="M-2 87l7-10 12-6 12 6 7 10" stroke="#d8d4c6" strokeWidth="2" fill="none" /><path d="M11 110V95h12v15ZM11 110l12-15M23 110 11 95" stroke="#efeadb" strokeWidth="1" fill="none" /><path d="M36 110V74q5-7 10 0v36Z" fill="#a9b0ae" /></g> : null}{v === 3 && <g transform={`translate(${l} 0)`}><path d="M-5 110 0 70l5 40M-3 94h6M-4 102h8" stroke="#8b9594" strokeWidth="1.200" fill="none" /><path d="M0 70l0-11M0 70l9-5M0 70l9 6M0 70v11M0 70l-9 6M0 70l-9-5" stroke="#d6dbd6" strokeWidth="2" /></g>}<Tree x={v === 1 ? l + 4 : mid + 20} h={v === 1 ? 62 : 48} kind={t1} dim={0.2} /><Tree x={r - 4} h={v === 2 ? 34 : 46} kind={t1} dim={0.1} /></>
    case 'ranch': return <>{[l - 6, mid - 18, mid + 30, r + 4].map((x, i) => <Tree key={i} x={x} h={34 + chance(seed, i) * 16} kind={i % 2 ? t2 : t1} dim={0.2} />)}</>
    case 'woods': return <>{Array.from({ length: 9 }, (_, i) => <Tree key={i} x={i * 29 + chance(seed, i) * 14} h={44 + chance(seed, i, 2) * 34} kind={v % 2 && i % 3 === 0 ? t1 : 'pine'} dim={0.26} />)}</>
    case 'lake': return <>{Array.from({ length: 7 }, (_, i) => <Tree key={i} x={i * 38 + chance(seed, i) * 14} h={40 + chance(seed, i, 2) * 28} kind={i % 2 ? 'pine' : t1} dim={0.24} />)}</>
    case 'estate': return <>{Array.from({ length: 10 }, (_, i) => <Tree key={i} x={i * 25 + chance(seed, i) * 10} h={34 + chance(seed, i, 2) * 26} kind={v === 3 ? 'cypress' : i % 3 ? t1 : t2} dim={0.24} />)}</>
    case 'dry': return <>{[l, mid + 24, r].map((x, i) => <Tree key={i} x={x} h={40 + chance(seed, i) * 22} kind={v === 1 ? 'cypress' : v === 2 ? 'palm' : t1} dim={0.12} />)}</>
    case 'roof': return null
    default: return <>{v === 1 && <><Tree x={from + 6} h={66} kind={t1} dim={0.18} /><Tree x={to - 10} h={60} kind={t1} dim={0.24} /></>}{v !== 1 && <Tree x={mid + (v - 1) * 22} h={54 + chance(seed, 2) * 10} kind={v === 3 ? t2 : t1} dim={0.24} />}<Tree x={v === 2 ? l : r} h={42} kind={t2} dim={0.16} /></>
  }
}
/** The part of the yard you would walk through. */
function Front({ yard, v, l, r, from, to, along, t1, t2, seed, garage, drives, door }: Spot & { along: number[]; garage: number; drives: { x: number; w: number }[]; door: number }): ReactNode {
  const car = ['#8c2f36', '#3c5f86', '#c8cdca', '#33383a', '#5d7a5a'][seed % 5]
  const blocked = (x: number, pad = 6) => drives.some(d => Math.abs(d.x - x) < d.w / 2 + pad) || Math.abs(door - x) < pad + 2
  const spans = (y: ReactNode, a: number, b: number) => (b - a > 4 ? y : null)
  switch (yard) {
    case 'street': return <>
      {v === 0 && [from - 10, to + 10].map((x, i) => <Tree key={i} x={x} y={117} h={34} kind={t1} />)}
      {v === 1 && <><Lamp x={from - 12} /><Tree x={to + 12} y={117} h={38} kind={t1} /><path d={`M${from - 30} 116h12M${from - 30} 113.500h12M${from - 28} 116v3M${from - 20} 116v3`} stroke="#6a4a35" strokeWidth="1.200" /></>}
      {v === 2 && <>{[from + 4, to - 4, from - 16, to + 16].map((x, i) => !blocked(x, 5) && <g key={i}><path d={`M${x - 4} 117l1-5h6l1 5Z`} fill="#6e5743" /><ellipse cx={x} cy="110" rx="4.500" ry="3.600" fill="#3c7a4e" /><circle cx={x - 1.6} cy="109" r="1" fill="#e8637a" /><circle cx={x + 1.6} cy="110" r="1" fill="#f3c44e" /></g>)}<Lamp x={to + 28} /></>}
      {v === 3 && <><Tree x={from - 14} y={117} h={28} kind={t2 === 'pine' ? t1 : t2} /><path d={`M${to + 9} 118v-5h2.600v5ZM${to + 8} 114.500h4.600`} fill="#c0392f" stroke="#c0392f" strokeWidth="1" /></>}
      {garage === 0 && <Parked x={Math.max(6, from - 26)} c={car} y={131} />}{garage === 1 && <Parked x={Math.min(206, to - 8)} c={car} y={131} />}{garage === 2 && <><Parked x={40} c={car} y={131} /><Parked x={170} c="#b8bfbd" y={131} /></>}
      {garage === 3 && <g stroke="#1d2628" strokeWidth="1" fill="none">{[0, 9].map(o => <g key={o}><circle cx={to + 16 + o} cy="115.500" r="2.300" /><circle cx={to + 22 + o} cy="115.500" r="2.300" /><path d={`M${to + 16 + o} 115.500l2-3.500h3l1 3.500`} /></g>)}</g>}
    </>
    case 'lot': return <>{along.map((x, i) => i % 2 === v % 2 && <Bush key={x} x={x} r={2.6} c="#5c8a55" />)}
      {v === 0 && <><path d={`M${l - 6} 114h7M${l - 5} 114l-1-5M${l} 114v3M${l - 5} 114v3`} stroke="#c1523f" strokeWidth="1.100" fill="none" /><Tree x={r} h={34} kind={t1} /></>}{v === 1 && <><rect x={l - 7} y="105" width="13" height="5.500" rx="2.700" fill="#dfe3df" /><Tree x={r} h={26} kind={t2} /></>}
      {v === 2 && <><Fence x={2} w={Math.max(0, from - 8)} /><Flowers x={l} seed={seed} /><Flowers x={l + 8} seed={seed} /></>}{v === 3 && <><path d={`M${from - 6} 110V88Q${(from + to) / 2} 98 ${to + 6} 86V110`} stroke="#1d2628" strokeWidth=".6" fill="none" />{Array.from({ length: 9 }, (_, i) => <circle key={i} cx={from - 6 + ((to - from + 12) * (i + 0.5)) / 9} cy={91 + Math.sin(((i + 0.5) / 9) * Math.PI) * 3.6} r="1" fill="#ffe6ad" />)}<Rock x={l} /></>}</>
    case 'woods': return <><Tree x={l - 4} y={114} h={54} kind="pine" /><Tree x={r + 4} y={113} h={46} kind={v === 2 ? t1 : 'pine'} />
      {v === 0 && <>{[0, 1, 2].map(i => <circle key={i} cx={l + 10 + i * 4.4} cy={111} r="2.200" fill="#b58a5a" stroke="#6b4a30" strokeWidth=".8" />)}<circle cx={l + 12.2} cy="107.400" r="2.200" fill="#b58a5a" stroke="#6b4a30" strokeWidth=".8" /></>}
      {v === 1 && <g transform={`translate(${r - 10} 0)`}><path d="M-6 120h12l-1.500-3h-9Z" fill="#7d7a70" /><path d="M0 117q-4-4 0-9 1 3 2.600 4.500 1.600 2.500-2.600 4.500Z" fill="#f0a030" /></g>}
      {v === 2 && <><Rock x={l + 8} r={6} y={116} /><Rock x={r - 8} r={4} y={118} /><Grass x={l + 16} c="#8da35a" /></>}{v === 3 && <><Fence x={0} w={Math.max(0, from - 6)} kind="rail" c="#7d5f43" /><Fence x={to + 6} w={234 - to} kind="rail" c="#7d5f43" /></>}
      {along.map((x, i) => i % 3 === v % 3 && <Bush key={x} x={x} r={2.8} c="#3d6f4c" />)}</>
    case 'lake': return <><path d={`M${v % 2 ? 176 : 28} 112h22v3.400h-22Z`} fill="#8a6a48" /><path d={`M${v % 2 ? 183 : 35} 115v15M${v % 2 ? 191 : 43} 115v15`} stroke="#6b5036" strokeWidth="1.400" /><path d={`M${v % 2 ? 181 : 33} 115.400h12l3 14h-18Z`} fill="#a07d55" />
      {v === 0 && <path d="M150 126q12 5 26 0l-3 4.500h-20Z" fill="#b5473c" />}{v === 1 && <><path d="M60 126h26l-4 4.600H64Z" fill="#efece0" /><path d="M72 125V100l12 23H73Z" fill="#f6f3e8" stroke="#5b4a3a" strokeWidth=".6" /></>}{v === 2 && <><path d="M140 125h34l-4 5h-27Z" fill="#efece0" /><path d="M150 125l3-5h10l4 5Z" fill="#33484f" /></>}{v === 3 && <>{[60, 74].map((x, i) => <path key={i} d={`M${x} ${125 + i * 2}l16-1`} stroke={i ? '#e3b23c' : '#c1523f'} strokeWidth="2.400" strokeLinecap="round" />)}</>}
      <Tree x={l - 6} y={113} h={50} kind="pine" /><Tree x={r + 6} y={113} h={44} kind={t1} />{along.map((x, i) => i % 2 === 0 && <Bush key={x} x={x} r={3} c={v === 2 ? '#6d8fb0' : '#3c7a4e'} />)}</>
    case 'farm': return <><Fence x={0} w={Math.max(0, from - 4)} kind="rail" c={v % 2 ? '#7d5f43' : '#eeeadc'} y={121} /><Fence x={to + 4} w={236 - to} kind="rail" c={v % 2 ? '#7d5f43' : '#eeeadc'} y={121} />
      {v === 1 && <path d={`M${l + 14} 78v24M${l + 20} 78v24M${l + 13} 102h8`} stroke="#5b4636" strokeWidth=".8" />}{v === 2 && Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${i * 4 + (from > 60 ? 2 : 0)} 131v-8m0 4l-2-3m2 1l2-3`} stroke="#b9a848" strokeWidth="1" />)}{v === 0 && [l, l + 9].map(x => <g key={x}><ellipse cx={x} cy="123.500" rx="4.200" ry="4" fill="#cfb25c" /><circle cx={x} cy="123.500" r="2" fill="none" stroke="#9f8437" strokeWidth=".7" /></g>)}
      {along.map((x, i) => v % 2 ? <Flowers key={x} x={x} seed={seed} /> : i % 2 === 0 && <Bush key={x} x={x} r={3.2} />)}</>
    case 'ranch': return <><Fence x={0} w={240} kind="rail" c={v === 0 ? '#efebde' : '#6f5238'} y={130} />{v === 1 && <g transform={`translate(${l + 4} 0)`}><path d="M0 125v-7l1-1h9l3-4 3 1-1 2-2 1-1 3v5h-1.500v-4H3v4Z" fill="#6b4630" /></g>}{v === 2 && <><Rock x={l + 6} r={7} y={120} /><Grass x={l + 18} y={122} /><Grass x={r - 8} y={122} /></>}{v === 3 && <path d={`M${door - 24} 128V100M${door + 24} 128V100M${door - 27} 101h54`} stroke="#6f5238" strokeWidth="2.200" />}{v === 0 && <><Tree x={r} y={118} h={30} kind={t1} /></>}{along.map((x, i) => i % 3 === 0 && <Grass key={x} x={x} h={5} />)}</>
    case 'estate': return <>{along.map((x, i) => v === 0 ? (i % 2 ? <Bush key={x} x={x} r={3.4} /> : <path key={x} d={`M${x} 99l3.200 11.500h-6.400Z`} fill="#2f6a4a" />) : v === 1 ? <path key={x} d={`M${x - 4} 111v-5h8v5Z`} fill="#37704b" /> : v === 2 ? <Flowers key={x} x={x} seed={seed} /> : i % 2 === 0 && <Tree key={x} x={x} h={17} kind="cypress" />)}
      {v === 0 && <g transform={`translate(${door} 0)`}><ellipse cx="0" cy="125" rx="15" ry="4.200" fill="#cfc9b6" /><ellipse cx="0" cy="124.600" rx="12.500" ry="3" fill="#5fb2bd" /><path d="M-1.200 124v-8h2.400v8ZM-5 116h10l-2 2.400h-6Z" fill="#dcd6c4" /><path d="M0 116q-1-5-5-4M0 116q1-5 5-4M0 116v-6" stroke="#d8f1f1" strokeWidth=".8" fill="none" /></g>}
      {v === 1 && <>{[door - 26, door + 26].map(x => <g key={x}><path d={`M${x - 3} 130v-16h6v16Z`} fill="#c9c1ac" /><circle cx={x} cy="112" r="2.200" fill="#ffe6ad" /></g>)}<path d={`M0 130v-8h${door - 30}v8ZM${door + 30} 130v-8h240v8Z`} fill="#37704b" /></>}
      {v === 2 && [door - 52, door - 30, door + 22, door + 44].map(x => <g key={x}><path d={`M${x} 118h14l2.500 7h-19Z`} fill="#37704b" /><path d={`M${x + 2} 119.500h10l1.500 4h-13Z`} fill="#d9728a" opacity=".75" /></g>)}
      {v === 3 && <><path d={`M${door - 13} 114h26l12 14h-50Z`} fill="#d5cdb8" /><path d={`M${door - 10.500} 115.300h21l9 11h-39Z`} fill="#5aa9b8" /><path d={`M${door - 6} 119h9M${door - 9} 123h14`} stroke="#d8f1f1" strokeOpacity=".7" strokeWidth=".8" /></>}</>
    case 'dry': return <>{along.map((x, i) => i % 2 === 0 ? <Grass key={x} x={x} h={7} c="#7fa07a" /> : v === 3 && <Rock key={x} x={x} r={3} />)}{v === 0 && <><g transform={`translate(${l} 0)`}><path d="M0 114v-14M-4 108v-4q0-1.500 1.500-1.500H0M4 106v-4q0-1.500-1.500-1.500H0" stroke="#4d8a5c" strokeWidth="2.600" fill="none" strokeLinecap="round" /></g><Rock x={r} /></>}{v === 1 && <><Tree x={l} y={113} h={40} kind="cypress" /><Tree x={r} y={113} h={36} kind="cypress" /></>}{v === 2 && <Tree x={l} y={114} h={52} kind="palm" />}{v === 3 && <Tree x={r} y={113} h={40} kind="liveoak" />}{(v === 1 || v === 3) && !blocked(l + 14) && <path d={`M${l + 10} 113l-1.500-7h9l-1.500 7Z`} fill="#b5623f" />}</>
    case 'modern': return <>{along.map((x, i) => v === 0 ? <Grass key={x} x={x} h={7} c="#c2b56a" /> : v === 1 ? <path key={x} d={`M${x - 4} 111v-4h8v4Z`} fill="#3c7550" /> : v === 2 ? i % 2 === 0 && <Grass key={x} x={x} h={9} c="#a7b98a" /> : i % 2 === 0 && <Rock key={x} x={x} r={3.4} />)}
      <Tree x={v % 2 ? l : r} y={113} h={v === 3 ? 34 : 42} kind={v === 1 ? 'cypress' : v === 3 ? t2 : t1} />{v === 2 && <Tree x={l} y={113} h={36} kind="aspen" />}{v === 0 && <Rock x={l + 4} r={5} y={115} />}</>
    case 'roof': return <><Parked x={v * 24 + 6} c={car} y={131} /><Parked x={200 - v * 22} c="#2b3133" y={131} /><Tree x={from - 6} y={117} h={22} kind={t1} /><Tree x={to + 6} y={117} h={22} kind={t1} /></>
    default: return <>
      {along.map((x, i) => v === 0 ? <Bush key={x} x={x} r={3 + (i % 2)} /> : v === 1 ? <path key={x} d={`M${x - 4.200} 111v-5q0-1 1-1h6.400q1 0 1 1v5Z`} fill="#37704b" /> : v === 2 ? <Flowers key={x} x={x} seed={seed} /> : i % 2 ? <Grass key={x} x={x} /> : <Rock key={x} x={x} r={2.8} y={111.500} />)}
      {v === 0 && <Tree x={l} y={114} h={44} kind={t1} />}{v === 1 && spans(<Tree x={r} y={114} h={50} kind={t1} />, to, 240)}
      {v === 2 && <><Fence x={2} w={Math.max(0, door - 12)} y={122.500} /><Tree x={r} y={114} h={30} kind="maple" /></>}
      {v === 3 && <><Tree x={l} y={114} h={46} kind={t2} /><Rock x={l + 9} r={5} y={117} /><Grass x={l + 17} y={118} /></>}
    </>
  }
}
function Terrace({ v, x, w, y }: { v: number; x: number; w: number; y: number }): ReactNode {
  if (v === 0) return <>{[0.04, 0.12, 0.88, 0.96].map(f => <circle key={f} cx={x + w * f} cy={y - 3} r="2.800" fill="#3c7a4e" />)}</>
  if (v === 1) return <>{[0.08, 0.92].map(f => <g key={f}><path d={`M${x + w * f} ${y}v-9`} stroke="#d8d4c6" strokeWidth=".8" /><path d={`M${x + w * f - 7} ${y - 8}q7-6 14 0Z`} fill="#c1523f" /></g>)}</>
  if (v === 2) return <>{[0.06, 0.94].map(f => <Tree key={f} x={x + w * f} y={y} h={15} kind="oak" />)}</>
  return <>{[0.05, 0.95].map(f => <Tree key={f} x={x + w * f} y={y} h={19} kind="palm" />)}<path d={`M${x + w * 0.12} ${y - 0.4}h${w * 0.2}`} stroke="#5cc3d2" strokeWidth="1.800" /></>
}
/** A home you own, one for sale or one you used to have. */
export const HomePic = ({ h, title }: { h: { typeId: string; color?: string; look?: number[]; city?: string; condition?: number; garage?: number; work?: Record<string, number> }; title?: string }) =>
  <HomeArt typeId={h.typeId} color={h.color ?? 'cream'} look={h.look} city={h.city} condition={h.condition} garage={h.garage} work={h.work} title={title} />
