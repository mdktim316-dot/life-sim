// The kit every home is drawn with. Plans in src/data/homeart.json are short lists of parts, measured up from the ground at 0.
import type { ReactNode } from 'react'

export type Pt = [number, number]
export type Part = (string | number)[]
export interface Palette { a: string; b: string; t: string; d: string }
export interface Kit { pal: Palette; roof: { k: string; c: string }; stone: string; seed: number; door: number; bays: number }
const G = 110
const r1 = (n: number) => Math.round(n * 10) / 10
export const P = (pts: Pt[], closed = true) => `M${pts.map(([x, y]) => `${r1(x)} ${r1(G - y)}`).join('L')}${closed ? 'Z' : ''}`
const box = (x: number, y: number, w: number, h: number): Pt[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]
export const mix = (hex: string, by: number) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `#${c.map(n => Math.round(by > 0 ? n + (255 - n) * by : n * (1 + by)).toString(16).padStart(2, '0')).join('')}` }
/** The same small number every time for the same spot on the same house. */
export const chance = (seed: number, x: number, y = 0) => { let h = (seed ^ Math.imul(Math.round(x * 10) + 1, 73856093) ^ Math.imul(Math.round(y * 10) + 1, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

/** Lines across a convex shape, cut off at its edges. */
function rows(poly: Pt[], gap: number, off = 0, flip = false): string {
  const p = flip ? poly.map(([x, y]): Pt => [y, x]) : poly
  const lo = Math.min(...p.map(q => q[1])), hi = Math.max(...p.map(q => q[1]))
  let d = ''
  for (let y = lo + (off || gap); y < hi - 0.3; y += gap) {
    const cut: number[] = []
    p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) cut.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) })
    if (cut.length < 2) continue
    const [s, e] = [Math.min(...cut), Math.max(...cut)]
    d += flip ? `M${r1(y)} ${r1(G - s)}V${r1(G - e)}` : `M${r1(s)} ${r1(G - y)}H${r1(e)}`
  }
  return d
}
const Lines = ({ d, c = '#000', o, w = 0.5, dash }: { d: string; c?: string; o: number; w?: number; dash?: string }) => <path d={d} stroke={c} strokeOpacity={o} strokeWidth={w} strokeDasharray={dash} fill="none" />

export function Skin({ poly, fill, m }: { poly: Pt[]; fill: string; m: string }): ReactNode {
  const base = <path d={P(poly)} fill={fill} />
  switch (m) {
    case 'lap': return <>{base}<Lines d={rows(poly, 2.4)} o={0.14} /></>
    case 'brick': return <>{base}<Lines d={rows(poly, 2.2, 1.1)} o={0.13} w={1.7} dash=".5 3.7" /><Lines d={rows(poly, 2.2)} c="#fff" o={0.2} w={0.35} /></>
    case 'stone': return <>{base}<Lines d={rows(poly, 3.2, 1.6)} c="#fff" o={0.17} w={2.5} dash="2.6 .8 4.2 .8 3.2 .8" /><Lines d={rows(poly, 6.4, 4.8)} c="#000" o={0.1} w={2.5} dash="3.6 5.4 2.4 3" /></>
    case 'shake': return <>{base}<Lines d={rows(poly, 2.8)} o={0.2} /><Lines d={rows(poly, 2.8, 1.4)} o={0.12} w={2.4} dash=".4 2.2 .4 3.1" /></>
    case 'batten': return <>{base}<Lines d={rows(poly, 3.6, 1.8, true)} o={0.17} /></>
    case 'log': return <>{base}<Lines d={rows(poly, 3.6)} o={0.38} w={0.9} /><Lines d={rows(poly, 3.6, 2.3)} c="#fff" o={0.2} w={0.7} /></>
    case 'panel': return <>{base}<Lines d={rows(poly, 8) + rows(poly, 13, 0, true)} o={0.13} /></>
    case 'glass': return <>{base}<Lines d={rows(poly, 6) + rows(poly, 5, 0, true)} c="#fff" o={0.24} w={0.45} /></>
    default: return base
  }
}
const Cover = ({ poly, k }: { poly: Pt[]; k: Kit['roof'] }): ReactNode => (
  <>
    <path d={P(poly)} fill={k.c} stroke={mix(k.c, -0.3)} strokeWidth=".6" />
    {k.k === 'metal' ? <><Lines d={rows(poly, 4.4, 2, true)} c="#fff" o={0.2} w={0.6} /><Lines d={rows(poly, 4.4, 2.7, true)} o={0.16} w={0.5} /></>
      : k.k === 'tile' ? <><Lines d={rows(poly, 2.6, 1.3)} c="#fff" o={0.2} w={1.9} dash="1.7 .9" /><Lines d={rows(poly, 2.6)} o={0.26} /></>
        : k.k === 'flat' ? null
          : k.k === 'shake' ? <><Lines d={rows(poly, 3, 1.5)} o={0.14} w={2.4} dash="1.4 1.1 2.3 .9" /><Lines d={rows(poly, 3)} o={0.22} /></>
            : <><Lines d={rows(poly, 2.4)} o={0.2} /><Lines d={rows(poly, 2.4, 1.2)} c="#fff" o={0.07} w={2} dash="2.2 3.4 1.2 2.6" /></>}
  </>
)
const LIT = '#ffd98a', DIM = '#4d686e'
/** One window. The name picks the panes, and a word after a plus adds shutters, a box or a hood. */
export function Win({ x, y, w, h, s, k }: { x: number; y: number; w: number; h: number; s: string; k: Kit }): ReactNode {
  const [kind, extra] = s.split('+')
  const lit = chance(k.seed, x, y) < 0.62
  const dark = kind.startsWith('b')
  const type = dark ? kind.slice(1) : kind
  const frame = dark ? '#23292b' : k.pal.t
  const arch = type === 'arch'
  const d = arch ? `M${x} ${G - y}v${-(h - w / 2)}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}Z` : `M${x} ${G - y}v${-h}h${w}v${h}Z`
  const bars: string[] = []
  const v = (n: number) => { for (let i = 1; i < n; i++) bars.push(`M${x + (w * i) / n} ${G - y}v${-h + (arch ? 0.8 : 0)}`) }
  const hz = (n: number) => { for (let i = 1; i < n; i++) bars.push(`M${x} ${G - y - (h * i) / n}h${w}`) }
  if (type === 'six') { v(3); hz(2) } else if (type === 'cross' || arch) { v(2); hz(2) } else if (type === 'sash') hz(2)
  else if (type === 'slide') v(2); else if (type === 'three') v(3); else if (type === 'grid') { v(Math.max(2, Math.round(w / 3.4))); hz(Math.max(2, Math.round(h / 3.4))) } else if (type === 'diamond') { v(3); hz(4) }
  if (type === 'round') return <><circle cx={x + w / 2} cy={G - y - h / 2} r={w / 2} fill={lit ? LIT : DIM} stroke={frame} strokeWidth="1" /><path d={`M${x} ${G - y - h / 2}h${w}M${x + w / 2} ${G - y}v${-h}`} stroke={frame} strokeWidth=".5" /></>
  return (
    <>
      {extra === 'shut' && <path d={`M${x - w * 0.42} ${G - y - h}h${w * 0.36}v${h}h${-w * 0.36}ZM${x + w * 1.06} ${G - y - h}h${w * 0.36}v${h}h${-w * 0.36}Z`} fill={k.pal.d} />}
      <path d={d} fill={lit ? LIT : DIM} stroke={frame} strokeWidth={w > 14 ? 1.2 : 1} />
      <path d={arch ? `M${x + 0.6} ${G - y - h * 0.62}h${w - 1.2}v${-1.2}h${1.2 - w}Z` : `M${x + 0.5} ${G - y - h + 0.5}h${w - 1}v1.300h${1 - w}Z`} fill="#000" opacity=".16" />
      <path d={bars.join('')} stroke={frame} strokeWidth={dark ? 0.6 : 0.55} fill="none" />
      {extra !== 'bare' && w < 30 && <path d={`M${x - 1} ${G - y + 0.6}h${w + 2}`} stroke={frame} strokeWidth="1.1" />}
      {extra === 'box' && <><path d={`M${x - 0.6} ${G - y + 0.4}h${w + 1.2}l-.6 2.400h${-w}Z`} fill="#6a4a35" />{[0.15, 0.5, 0.85].map(i => <circle key={i} cx={x + w * i} cy={G - y} r="1.100" fill={i === 0.5 ? '#f0c052' : '#d8566a'} />)}</>}
      {extra === 'hood' && <path d={`M${x - 1.6} ${G - y - h - 0.6}h${w + 3.2}l-1.400 -1.800h${-w - 0.4}Z`} fill={frame} />}
      {extra === 'ped' && <path d={`M${x - 1.6} ${G - y - h - 0.8}h${w + 3.2}L${x + w / 2} ${G - y - h - 4.2}Z`} fill={frame} />}
    </>
  )
}
function Door({ x, y, w, h, s, k }: { x: number; y: number; w: number; h: number; s: string; k: Kit }): ReactNode {
  const top = G - y - h
  const glass = s === 'glass' || s === 'bglass'
  const arch = s === 'arch'
  const c = s.startsWith('b') ? '#23292b' : k.pal.t
  const shape = arch ? `M${x} ${G - y}V${top + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${G - y}Z` : `M${x} ${G - y}V${top}h${w}V${G - y}Z`
  return (
    <>
      <path d={shape} fill={glass ? LIT : s === 'wood' || s === 'bwood' ? '#8a5a37' : k.pal.d} stroke={c} strokeWidth="1.300" />
      {s === 'double' || glass || (arch && w > 9) ? <path d={`M${x + w / 2} ${G - y}V${top + (arch ? 0.5 : 0)}`} stroke={glass ? c : '#000'} strokeOpacity={glass ? 1 : 0.4} strokeWidth=".7" /> : null}
      {s === 'lite' && <path d={`M${x + w * 0.2} ${top + 2}h${w * 0.6}v${h * 0.34}h${-w * 0.6}Z`} fill={LIT} />}
      {s === 'fan' && <path d={`M${x - 0.6} ${top - 0.8}a${w / 2 + 0.6} ${w / 2.4} 0 0 1 ${w + 1.2} 0Z`} fill={LIT} stroke={c} strokeWidth=".9" />}
      {s === 'side' && <path d={`M${x - 3} ${G - y}V${top}h2v${h}ZM${x + w + 1} ${G - y}V${top}h2v${h}Z`} fill={LIT} stroke={c} strokeWidth=".6" />}
      {!glass && <circle cx={x + w * 0.8} cy={G - y - h * 0.42} r=".7" fill="#e7c25c" />}
    </>
  )
}
/** Garage doors in four styles. */
export function Bays({ x, y = 0, w, h, n, k }: { x: number; y?: number; w: number; h: number; n: number; k: Kit }): ReactNode {
  const s = k.door
  const gap = n > 1 ? 1.8 : 0
  const each = (w - gap * (n - 1)) / n
  return Array.from({ length: n }, (_, i) => {
    const at = x + i * (each + gap), top = G - y - h
    const fill = ['#eeece2', '#7b5238', '#2f3a3d', '#a8734a'][s]
    return <g key={i}>
      <path d={`M${at} ${G - y}v${-h}h${each}v${h}Z`} fill={fill} stroke={s === 2 ? '#1c2426' : k.pal.t} strokeWidth=".8" />
      {s === 0 && <><path d={[1, 2, 3].map(j => `M${at} ${top + (h * j) / 4}h${each}`).join('')} stroke="#000" strokeOpacity=".2" strokeWidth=".6" /><path d={`M${at + 1.5} ${top + h * 0.06}h${each - 3}v${h * 0.14}h${3 - each}Z`} fill={LIT} opacity=".85" /></>}
      {s === 1 && <><path d={`M${at + 1.5} ${top + 1.4}h${each - 3}v${h * 0.24}h${3 - each}Z`} fill={LIT} opacity=".85" /><path d={`M${at + each / 2} ${top}v${h}M${at} ${top + h * 0.36}h${each}M${at + 0.8} ${top + h - 0.8}L${at + each / 2 - 0.6} ${top + h * 0.38}M${at + each - 0.8} ${top + h - 0.8}L${at + each / 2 + 0.6} ${top + h * 0.38}`} stroke="#000" strokeOpacity=".38" strokeWidth=".8" fill="none" /></>}
      {s === 2 && <path d={Array.from({ length: 12 }, (_, j) => `M${at + 1 + ((j % 3) * (each - 2)) / 3 + 0.4} ${top + 0.8 + (Math.floor(j / 3) * h) / 4}h${(each - 2) / 3 - 0.8}v${h / 4 - 1.1}h${0.8 - (each - 2) / 3}Z`).join('')} fill={LIT} opacity=".6" />}
      {s === 3 && <path d={rows(box(at, y, each, h), 2.2, 0, true)} stroke="#000" strokeOpacity=".28" strokeWidth=".5" />}
    </g>
  })
}
const Shade = ({ x, y, w, h = 2.6, o = 0.2 }: { x: number; y: number; w: number; h?: number; o?: number }) => <rect x={x} y={G - y} width={w} height={h} fill="#000" opacity={o} />

/** One part of a plan. */
export function draw(p: Part, i: number, k: Kit): ReactNode {
  const [name, ...rest] = p
  const n = rest as number[]
  const s = rest as string[]
  const hue = (ref: string | undefined, def = 'a') => { const c = ref ?? def; return c === 'a' ? k.pal.a : c === 'b' ? k.pal.b : c === 't' ? k.pal.t : c === 'd' ? k.pal.d : c === 's' ? k.stone : c === 'r' ? k.roof.c : c === 'a-' ? mix(k.pal.a, -0.16) : c === 'a+' ? mix(k.pal.a, 0.18) : c }
  const roofed = (poly: Pt[], x: number, w: number, y: number) => <g key={i}><Shade x={x} y={y} w={w} /><Cover poly={poly} k={k.roof} /><path d={P([poly[0], poly[1]], false)} stroke={k.pal.t} strokeWidth="1.200" /></g>
  switch (name) {
    // x, y, width, height, color, skin
    case 'wall': { const poly = box(n[0], n[1], n[2], n[3]); return <g key={i}><Skin poly={poly} fill={hue(s[4])} m={s[5] ?? 'lap'} /><rect x={n[0] + n[2] * 0.78} y={G - n[1] - n[3]} width={n[2] * 0.22} height={n[3]} fill="#000" opacity=".05" /></g> }
    // A flat shape: color, skin, then points
    case 'poly': { const pts: Pt[] = []; for (let j = 2; j < rest.length; j += 2) pts.push([n[j], n[j + 1]]); return <Skin key={i} poly={pts} fill={hue(s[0])} m={s[1]} /> }
    case 'line': { const pts: Pt[] = []; for (let j = 2; j < rest.length; j += 2) pts.push([n[j], n[j + 1]]); return <path key={i} d={P(pts, false)} stroke={hue(s[0])} strokeWidth={n[1]} fill="none" strokeLinejoin="round" /> }
    // Roof sloping toward you: x, y, width, rise, overhang
    case 'side': { const [x, y, w, rise, o = 3] = n; return roofed([[x - o, y], [x + w + o, y], [x + w + o - 1.2, y + rise], [x - o + 1.2, y + rise]], x, w, y) }
    // x, y, width, rise, how far the ridge pulls in, overhang
    case 'hip': { const [x, y, w, rise, pull = rise, o = 3] = n; return roofed([[x - o, y], [x + w + o, y], [x + w - pull, y + rise], [x + pull, y + rise]], x, w, y) }
    case 'mansard': { const [x, y, w, rise, pull = 5] = n; return <g key={i}><Shade x={x} y={y} w={w} /><Cover poly={[[x - 1.5, y], [x + w + 1.5, y], [x + w - pull * 0.7, y + rise * 0.55], [x + w - pull, y + rise], [x + pull, y + rise], [x + pull * 0.7, y + rise * 0.55]]} k={k.roof} /><path d={P([[x - 2, y], [x + w + 2, y]], false)} stroke={k.pal.t} strokeWidth="1.800" /><path d={P([[x + pull - 1, y + rise], [x + w - pull + 1, y + rise]], false)} stroke={k.pal.t} strokeWidth="1.300" /></g> }
    // Gable facing you: x, y, width, rise, color, skin, overhang
    case 'gable': {
      const [x, y, w, rise] = n
      const o = n[6] ?? 3
      const m = rise / (w / 2)
      const rake: Pt[] = [[x - o, y - o * m], [x + w / 2, y + rise], [x + w + o, y - o * m]]
      return <g key={i}><Skin poly={[[x, y], [x + w, y], [x + w / 2, y + rise]]} fill={hue(s[4])} m={s[5] ?? 'lap'} /><path d={P(rake.map(([a, b]): Pt => [a, b - 1]), false)} stroke="#000" strokeOpacity=".22" strokeWidth="3" fill="none" /><path d={P(rake.map(([a, b]): Pt => [a, b + 0.8]), false)} stroke={k.pal.t} strokeWidth="2.400" fill="none" /><path d={P(rake.map(([a, b]): Pt => [a, b + 2.3]), false)} stroke={k.roof.c} strokeWidth="2.600" fill="none" /></g>
    }
    case 'barnroof': {
      const [x, y, w, rise] = n
      const edge: Pt[] = [[x - 2, y - 2], [x + w * 0.15, y + rise * 0.62], [x + w / 2, y + rise], [x + w * 0.85, y + rise * 0.62], [x + w + 2, y - 2]]
      return <g key={i}><Skin poly={[[x, y], [x + w, y], [x + w * 0.85, y + rise * 0.62], [x + w / 2, y + rise], [x + w * 0.15, y + rise * 0.62]]} fill={hue(s[4])} m={s[5] ?? 'batten'} /><path d={P(edge, false)} stroke={k.pal.t} strokeWidth="3.600" fill="none" /><path d={P(edge.map(([a, b]): Pt => [a, b + 1.3]), false)} stroke={k.roof.c} strokeWidth="2.600" fill="none" /></g>
    }
    // One slope: x, y, width, rise on the left, rise on the right, color, skin, overhang
    case 'shed': { const [x, y, w, l, r] = n; const o = n[7] ?? 4; const m = (r - l) / w; return <g key={i}><Skin poly={[[x, y], [x + w, y], [x + w, y + r], [x, y + l]]} fill={hue(s[5])} m={s[6] ?? 'lap'} /><path d={P([[x - o, y + l - o * m], [x + w + o, y + r + o * m], [x + w + o, y + r + o * m + 3], [x - o, y + l - o * m + 3]])} fill={k.roof.c} /><path d={P([[x - o, y + l - o * m], [x + w + o, y + r + o * m]], false)} stroke={k.pal.t} strokeWidth=".9" /></g> }
    // Flat slab: x, y, width, height, color, overhang
    case 'slab': { const [x, y, w, h] = n; const o = n[5] ?? 2; return <g key={i}><Shade x={x} y={y} w={w} /><path d={P(box(x - o, y, w + o * 2, h))} fill={hue(s[4], 'r')} /><path d={P([[x - o, y + h], [x + w + o, y + h]], false)} stroke="#fff" strokeOpacity=".25" strokeWidth=".6" /></g> }
    case 'cornice': { const [x, y, w, h = 4] = n; const c = hue(s[4], 't'); return <g key={i}><Shade x={x} y={y} w={w} /><path d={P(box(x - 1, y, w + 2, h * 0.5)) + P(box(x - 2.2, y + h * 0.5, w + 4.4, h * 0.5))} fill={c} /><path d={rows(box(x, y, w, h * 0.5), 3, 1.5, true)} stroke="#000" strokeOpacity=".28" strokeWidth="1" /></g> }
    // x, y, width, height, style, how many across, step, how many up, step
    case 'win': return <g key={i}>{Array.from({ length: (n[5] || 1) * (n[7] || 1) }, (_, j) => <Win key={j} x={n[0] + (j % (n[5] || 1)) * (n[6] || 0)} y={n[1] + Math.floor(j / (n[5] || 1)) * (n[8] || 0)} w={n[2]} h={n[3]} s={s[4]} k={k} />)}</g>
    case 'door': return <Door key={i} x={n[0]} y={n[1]} w={n[2]} h={n[3]} s={s[4] ?? 'plain'} k={k} />
    case 'bays': return k.bays > 0 ? <g key={i}><Bays x={n[0]} y={n[1]} w={n[2]} h={n[3]} n={Math.max(1, Math.min(n[4] ?? 3, k.bays))} k={k} /></g> : <g key={i}><Win x={n[0] + n[2] * 0.14} y={n[1] + n[3] * 0.3} w={n[2] * 0.72} h={n[3] * 0.56} s="three" k={k} /></g>
    case 'chim': { const [x, y, w, h] = n; return <g key={i}><Skin poly={box(x, y, w, h)} fill={hue(s[4], '#8a4f3d')} m={s[5] ?? 'brick'} /><path d={P(box(x - 0.8, y + h - 1.6, w + 1.6, 1.6))} fill={mix(k.stone, -0.2)} /></g> }
    // x, y, width, height, kind
    case 'dormer': {
      const [x, y, w, h] = n
      const kind = s[4] ?? 'gable'
      const top: Pt[] = kind === 'shed' ? [[x - 1.5, y + h], [x + w + 1.5, y + h], [x + w + 0.5, y + h + 3], [x - 0.5, y + h + 3]] : kind === 'hip' ? [[x - 1.5, y + h], [x + w + 1.5, y + h], [x + w * 0.7, y + h + w * 0.4], [x + w * 0.3, y + h + w * 0.4]] : [[x - 1.8, y + h], [x + w + 1.8, y + h], [x + w / 2, y + h + w * 0.6]]
      const panes = Math.max(1, Math.round(w / 9))
      return <g key={i}><path d={P(box(x, y, w, h))} fill={hue(s[5], 'a')} /><path d={P(top)} fill={k.roof.c} stroke={k.pal.t} strokeWidth=".9" />{Array.from({ length: panes }, (_, j) => <Win key={j} x={x + 1.5 + (j * (w - 1.5)) / panes} y={y + 1.5} w={(w - 1.5) / panes - 1.5} h={h - 2.5} s={s[6] ?? 'cross+bare'} k={k} />)}</g>
    }
    // A bay window that steps out of the wall: x, y, width, height, floors, window style
    case 'bow': {
      const [x, y, w, h, floors = 1] = n
      const f = h / floors
      return <g key={i}><Skin poly={box(x, y, w, h)} fill={hue(s[6], 'a+')} m={s[7] ?? 'plain'} /><path d={P(box(x, y, w * 0.22, h)) + P(box(x + w * 0.78, y, w * 0.22, h))} fill="#000" opacity=".12" />{Array.from({ length: floors }, (_, j) => <g key={j}><Win x={x + w * 0.27} y={y + j * f + f * 0.2} w={w * 0.46} h={f * 0.62} s={s[5] ?? 'sash'} k={k} /><Win x={x + w * 0.05} y={y + j * f + f * 0.2} w={w * 0.13} h={f * 0.62} s="sash+bare" k={k} /><Win x={x + w * 0.82} y={y + j * f + f * 0.2} w={w * 0.13} h={f * 0.62} s="sash+bare" k={k} /><path d={P([[x - 0.8, y + j * f + 0.5], [x + w + 0.8, y + j * f + 0.5]], false)} stroke={k.pal.t} strokeWidth="1.300" /></g>)}<path d={P(box(x - 1, y + h, w + 2, 1.8))} fill={k.pal.t} /></g>
    }
    // Round tower: x, y, width, height, cone height
    case 'turret': {
      const [x, y, w, h, cone, floors = 2] = n
      return <g key={i}><Skin poly={box(x, y, w, h)} fill={hue(s[6], 'a')} m={s[7] ?? 'plain'} /><path d={P(box(x + w * 0.68, y, w * 0.32, h))} fill="#000" opacity=".13" /><path d={P(box(x, y, w * 0.16, h))} fill="#000" opacity=".07" />{Array.from({ length: floors }, (_, j) => <g key={j}>{[0.12, 0.4, 0.69].map((a, q) => <Win key={q} x={x + w * a} y={y + (j * h) / floors + (h / floors) * 0.24} w={w * (q === 1 ? 0.2 : 0.17)} h={(h / floors) * 0.54} s="sash" k={k} />)}</g>)}<Cover poly={[[x - 2.5, y + h], [x + w + 2.5, y + h], [x + w / 2 + 0.4, y + h + cone], [x + w / 2 - 0.4, y + h + cone]]} k={k.roof} /><path d={P([[x - 2.5, y + h], [x + w + 2.5, y + h]], false)} stroke={k.pal.t} strokeWidth="1.400" /><path d={P([[x + w / 2, y + h + cone], [x + w / 2, y + h + cone + 4]], false)} stroke={mix(k.roof.c, -0.3)} strokeWidth=".9" /></g>
    }
    // x, width, floor height, post height, posts, roof rise, style (add r for a railing)
    case 'porch': {
      const [x, w, floor, h, posts, rise] = n
      const style = s[6] ?? 'white'
      const rail = style.endsWith('r')
      const kind = rail ? style.slice(0, -1) : style
      const c = kind === 'wood' ? '#8a6040' : kind === 'black' ? '#262d2f' : k.pal.t
      const at = Array.from({ length: posts }, (_, j) => x + 1.5 + (j * (w - 3)) / Math.max(1, posts - 1))
      return (
        <g key={i}>
          <path d={P(box(x, floor, w, h))} fill="#000" opacity=".14" />
          {floor > 0 && <path d={P(box(x - 1, 0, w + 2, floor))} fill={mix(k.stone, -0.1)} />}
          {rail && <><path d={P([[x, floor + 6], [x + w, floor + 6]], false)} stroke={c} strokeWidth=".9" /><path d={rows(box(x, floor, w, 6), 1.8, 0.9, true)} stroke={c} strokeWidth=".5" /></>}
          {at.map((a, j) => kind === 'craft' ? <g key={j}><Skin poly={box(a - 2.6, floor, 5.2, h * 0.42)} fill={k.stone} m="stone" /><path d={P([[a - 1.9, floor + h * 0.42], [a + 1.9, floor + h * 0.42], [a + 1.2, floor + h], [a - 1.2, floor + h]])} fill={k.pal.t} /></g> : <path key={j} d={P(box(a - (kind === 'grand' ? 1.7 : 0.9), floor, kind === 'grand' ? 3.4 : 1.8, h))} fill={c} stroke="#000" strokeOpacity=".14" strokeWidth=".4" />)}
          {rise > 0 ? <Cover poly={[[x - 2.5, floor + h], [x + w + 2.5, floor + h], [x + w - 0.5, floor + h + rise], [x + 0.5, floor + h + rise]]} k={k.roof} /> : <path d={P(box(x - 2, floor + h, w + 4, 2.4))} fill={kind === 'black' ? '#262d2f' : k.roof.c} />}
          <path d={P([[x - 2.5, floor + h], [x + w + 2.5, floor + h]], false)} stroke={c} strokeWidth="1.500" />
        </g>
      )
    }
    // A triangle on columns: x, width, floor, column height, columns, rise
    case 'portico': { const [x, w, floor, h, posts, rise] = n; return <g key={i}><path d={P(box(x, floor, w, h))} fill="#000" opacity=".16" />{Array.from({ length: posts }, (_, j) => { const a = x + 2 + (j * (w - 4)) / (posts - 1); return <g key={j}><path d={P(box(a - 1.5, floor, 3, h))} fill={k.pal.t} /><path d={P(box(a + 0.5, floor, 1, h))} fill="#000" opacity=".1" /><path d={P(box(a - 2.1, floor + h - 1.5, 4.2, 1.5)) + P(box(a - 2.1, floor, 4.2, 1.4))} fill={k.pal.t} /></g> })}<path d={P(box(x - 1, floor + h, w + 2, 2.6))} fill={k.pal.t} />{rise > 0 && <><path d={P([[x - 2.5, floor + h + 2.6], [x + w + 2.5, floor + h + 2.6], [x + w / 2, floor + h + 2.6 + rise]])} fill={k.pal.t} /><path d={P([[x + 3, floor + h + 3.8], [x + w - 3, floor + h + 3.8], [x + w / 2, floor + h + 1.6 + rise]])} fill="#000" opacity=".09" /></>}</g> }
    case 'cols': { const [x, y, w, h, count, thick = 2.4] = n; return <g key={i}>{Array.from({ length: count }, (_, j) => <path key={j} d={P(box(x + (j * (w - thick)) / Math.max(1, count - 1), y, thick, h))} fill={hue(s[6], 't')} stroke="#000" strokeOpacity=".12" strokeWidth=".4" />)}</g> }
    case 'steps': { const [x, w, h] = n; const c = hue(s[3], 's'); const count = Math.max(2, Math.round(h / 2.2)); return <g key={i}>{Array.from({ length: count }, (_, j) => <path key={j} d={P(box(x - (count - j) * 0.8, (h * j) / count, w + (count - j) * 1.6, h / count))} fill={mix(c, j % 2 ? 0.08 : -0.06)} />)}</g> }
    // x, y, width, style
    case 'bal': { const [x, y, w] = n; const kind = s[3] ?? 'rail'; return <g key={i}><path d={P(box(x, y - 1.2, w, 1.4))} fill={kind === 'iron' ? '#23292b' : mix(k.stone, 0.1)} />{kind === 'glass' ? <path d={P(box(x, y, w, 4.6))} fill="#a9d0d2" opacity=".55" stroke="#dfeeee" strokeWidth=".4" /> : <><path d={rows(box(x, y, w, 4.6), 1.5, 0.75, true)} stroke={kind === 'iron' ? '#23292b' : k.pal.t} strokeWidth=".45" /><path d={P([[x, y + 4.6], [x + w, y + 4.6]], false)} stroke={kind === 'iron' ? '#23292b' : k.pal.t} strokeWidth=".9" /></>}</g> }
    // A stack of balconies: x, y, width, style, how many, step
    case 'bals': return <g key={i}>{Array.from({ length: n[4] }, (_, j) => draw(['bal', n[0], n[1] + j * n[5], n[2], s[3]], j, k))}</g>
    case 'timber': { const [x, y, w, h, count = 4] = n; const step = w / count; let d = P(box(x, y, w, h)); for (let j = 1; j < count; j++) d += P([[x + step * j, y], [x + step * j, y + h]], false); d += P([[x, y + h * 0.95], [x + step * 0.9, y]], false) + P([[x + w, y + h * 0.95], [x + w - step * 0.9, y]], false); return <path key={i} d={d} stroke={s[5] ?? '#4a3427'} strokeWidth="1.300" fill="none" /> }
    // Dark arches: x, y, width, height, how many
    case 'arches': { const [x, y, w, h, count] = n; const step = w / count, a = step * 0.74; return <path key={i} d={Array.from({ length: count }, (_, j) => { const l = x + step * j + (step - a) / 2; return `M${r1(l)} ${G - y}V${r1(G - y - h + a / 2)}a${r1(a / 2)} ${r1(a / 2)} 0 0 1 ${r1(a)} 0V${G - y}Z` }).join('')} fill="#2a2420" opacity=".78" /> }
    // A wall of glass: x, y, width, height, panes across, panes up, frame color
    case 'glass': { const [x, y, w, h, nx, ny] = n; return <g key={i}>{Array.from({ length: nx * ny }, (_, j) => { const cx = x + ((j % nx) * w) / nx, cy = y + (Math.floor(j / nx) * h) / ny; return <path key={j} d={P(box(cx, cy, w / nx, h / ny))} fill={chance(k.seed, cx, cy) < (s[7] ? Number(s[7]) : 0.6) ? LIT : '#54737b'} stroke={s[6] ?? '#23292b'} strokeWidth=".7" /> })}<path d={P([[x + w * 0.1, y + h], [x + w * 0.24, y + h], [x + w * 0.1, y], [x - 0 + w * 0.02, y]])} fill="#fff" opacity=".13" /></g> }
    case 'awning': { const [x, y, w] = n; const c = s[3] ?? '#b5473c'; return <g key={i}><path d={P([[x, y], [x + w, y], [x + w - 1.5, y + 5], [x + 1.5, y + 5]])} fill={c} /><path d={rows([[x, y], [x + w, y], [x + w - 1.5, y + 5], [x + 1.5, y + 5]], 4, 2, true)} stroke="#fff" strokeOpacity=".7" strokeWidth="1.800" /></g> }
    case 'shop': { const [x, y, w, h] = n; return <g key={i}><path d={P(box(x, y, w, h))} fill={s[4] ?? '#2b3a3c'} /><path d={P(box(x + 1.5, y + 2, w - 3, h - 5))} fill={LIT} /><path d={P([[x + w / 2, y + 2], [x + w / 2, y + h - 3]], false)} stroke={s[4] ?? '#2b3a3c'} strokeWidth="1.200" /></g> }
    case 'escape': { const [x, y, w, count, step] = n; let d = ''; for (let j = 0; j < count; j++) { const at = y + j * step; d += P([[x, at], [x + w, at]], false) + P([[x, at + 4], [x + w, at + 4], [x + w, at], [x, at], [x, at + 4]], false); if (j < count - 1) d += j % 2 ? P([[x + 1, at + step], [x + w - 1, at]], false) : P([[x + w - 1, at + step], [x + 1, at]], false) } return <path key={i} d={d} stroke="#20272a" strokeWidth=".8" fill="none" /> }
    case 'tank': { const [x, y] = n; return <g key={i}><path d={P([[x + 1, y], [x + 2, y + 6]], false) + P([[x + 9, y], [x + 8, y + 6]], false) + P([[x + 5, y], [x + 5, y + 6]], false)} stroke="#2b2320" strokeWidth=".9" /><Skin poly={box(x, y + 6, 10, 9)} fill="#7a5a41" m="batten" /><path d={P([[x - 1, y + 15], [x + 11, y + 15], [x + 5, y + 20]])} fill="#4a382c" /></g> }
    case 'units': return <path key={i} d={P(box(n[0], n[1], 7, 4)) + P(box(n[0] + 10, n[1], 5, 5.5))} fill="#6e7a7c" />
    // Row of small clipped shapes along the top of a wall
    case 'parapet': { const [x, y, w, count] = n; return <path key={i} d={rows(box(x, y, w, 3), w / count, w / count / 2, true)} stroke={hue(s[4])} strokeWidth={w / count / 1.7} /> }
    case 'quoin': { const [x, y, h] = n; return <path key={i} d={rows(box(x, y, 3.6, h), 3.6, 1.8)} stroke={k.pal.t} strokeWidth="1.700" strokeDasharray="3.600" opacity=".8" /> }
    case 'round': return <circle key={i} cx={n[1]} cy={G - n[2]} r={n[3]} fill={hue(s[0])} />
    // Lawn things that belong to one plan
    case 'pool': { const [x, w] = n; return <g key={i}><path d={`M${x} ${G + 4}h${w}l5 7h${-w - 10}Z`} fill="#d9d4c4" /><path d={`M${x + 1.5} ${G + 5}h${w - 3}l4 5h${-w - 5}Z`} fill="#4fb4c4" /><path d={`M${x + 5} ${G + 7}h${w * 0.4}M${x + w * 0.5} ${G + 8.5}h${w * 0.3}`} stroke="#d8f4f4" strokeOpacity=".7" strokeWidth=".7" /></g> }
    case 'wheels': return <g key={i}>{[n[0], n[0] + 9].map(x => <circle key={x} cx={x} cy={G - 2.6} r="2.800" fill="#1b2021" stroke="#8a9396" strokeWidth=".9" />)}</g>
    default: return null
  }
}
