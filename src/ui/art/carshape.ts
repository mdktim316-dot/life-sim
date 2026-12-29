// Turns the measurements in carart.json into a side view. Everything is in millimetres, nose to the left, ground at 0, until the last step.
export type Pt = [number, number]
export type Patch = [string, number, ...number[]]
export interface CarSpec {
  /** Length, height, wheelbase, front overhang */
  d: [number, number, number, number]
  /** Clearance under the sill, tire diameter, how much of it is rim, rim style and color */
  gc: number; td: number; rim: number; wh: string; wc: string; cal?: string
  /** Hood edge x and height, height of the tip, how far the chin sits back and how low it goes */
  nose: [number, number, number, number, number]; hb: number
  /** Base of the windshield behind the front axle and its height. Then how far it runs back and how far below the roof it ends */
  cowl: [number, number]; ws: [number, number]; peak: number
  /** Where the roof ends relative to the rear axle, and how far it has dropped by then */
  end: [number, number]
  /** Base of the rear window relative to the rear axle, and its height */
  back: [number, number]
  /** Tail: inset and height of the top edge, height of the rearmost point, inset and height of the bottom */
  tail: [number, number, number, number, number]
  rad: number[]
  belt: number[]; ap: number; rail: number
  /** Side glass: where it stops at the top and bottom, relative to the rear axle, and an optional kink */
  dlo: number[]
  pil: [number, number, number, string][]
  door: number[]; crease: number[][]
  head: [string, number, number, number, number]; tl: [string, number, number, number, number]
  trim: string; clad: number; flr: number; arch: string; gap: number
  /** Shapes that stay inside the body: bumper intakes, lamp graphics, a grille seen edge-on */
  xi?: Patch[]
  /** Trim that follows the roof: fill, from x, to x, how far below the roof, width in millimetres */
  arc?: [string, number, number, number, number][]
  roof?: string; rails?: string; wing?: (string | number)[]; x?: Patch[]; open?: number[]; seam?: number[]; hip?: number; bar?: string; metal?: number; handles?: number[][]
  /** For shapes nothing else fits: the whole top outline as [x, height, radius], nose to tail */
  pts?: number[][]; win?: number[][]
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
const toward = (a: Pt, b: Pt, by: number): Pt => { const n = dist(a, b) || 1; return [a[0] + ((b[0] - a[0]) * by) / n, a[1] + ((b[1] - a[1]) * by) / n] }

/** A closed or open run of corners, each rounded by its own radius, flattened into short straight steps. */
export function rounded(points: Pt[], radii: number[], closed = false): Pt[] {
  const out: Pt[] = []
  const n = points.length
  for (let i = 0; i < n; i++) {
    const p = points[i]
    if (!closed && (i === 0 || i === n - 1)) { out.push(p); continue }
    const [a, b] = [points[(i - 1 + n) % n], points[(i + 1) % n]]
    const r = radii[i] ?? radii[radii.length - 1] ?? 0
    const p1 = toward(p, a, Math.min(r, dist(p, a) / 2))
    const p2 = toward(p, b, Math.min(r, dist(p, b) / 2))
    if (r < 4) { out.push(p); continue }
    const steps = r > 200 ? 9 : 5
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      out.push([mix(mix(p1[0], p[0], t), mix(p[0], p2[0], t), t), mix(mix(p1[1], p[1], t), mix(p[1], p2[1], t), t)])
    }
  }
  return out
}

export interface Drawn {
  body: string; glass: string; roof: string | null; X: (x: number) => number; Y: (h: number) => number; s: number
  xf: number; xr: number; hub: number; top: (x: number) => number; line: (pts: Pt[], closed?: boolean) => string; cx: number; ex: number
  open: { shield: string; frame: string } | null
}
const WIDE = 200, GROUND = 79
export function shape(c: CarSpec): Drawn {
  const [L, H, wb, fo] = c.d
  const xf = fo, xr = fo + wb, hub = c.td / 2
  // Bigger cars are drawn bigger, but not so much that a Miata gets lost in the garage
  const long = Math.min(191, Math.max(150, 152 + ((L - 3900) / 2000) * 38))
  const s = Math.min(long / L, 74 / Math.max(H, ...(c.wing?.[0] === 'wing' ? [c.wing[2] as number] : [])))
  const x0 = (WIDE - L * s) / 2
  const X = (x: number) => Math.round((x0 + x * s) * 100) / 100
  const Y = (h: number) => Math.round((GROUND - h * s) * 100) / 100
  const line = (pts: Pt[], closed = true) => `M${pts.map(p => `${X(p[0])} ${Y(p[1])}`).join('L')}${closed ? 'Z' : ''}`

  const [lead, hl, tip, chinX, chinH] = c.nose
  const cx = xf + c.cowl[0], ch = c.cowl[1]
  const hx = cx + c.ws[0]
  const ex = xr + c.end[0]
  const px = mix(hx, ex, c.peak)
  const [inset, th, tailTip, botX, botH] = c.tail
  const hood: Pt = [mix(lead, cx, 0.5), mix(hl, ch, 0.55) + c.hb]
  const upper: Pt[] = c.open
    ? [[cx, ch], [cx + 240, c.belt[0] + 10], [mix(cx, xr, 0.6), mix(c.belt[0], c.belt[1], 0.6)], [xr + c.back[0], c.back[1]]]
    : [[cx, ch], [hx, H - c.ws[1]], [px, H], [ex, H - c.end[1]], [xr + c.back[0], c.back[1]]]
  const outline: Pt[] = [[chinX + 30, chinH], [chinX * 0.4, mix(chinH, tip, 0.45)], [0, tip], [lead, hl], hood, ...upper, [L - inset, th], [L, tailTip], [L - botX * 0.4, mix(botH, tailTip, 0.45)], [L - botX - 30, botH]]
  const [rTip, rLead, rCowl, rHead, rPeak, rEnd, rBack, rTail] = c.rad
  const radii = [0, 60, rTip, rLead, 400, ...(c.open ? [rCowl, 160, 300, rBack] : [rCowl, rHead, rPeak, rEnd, rBack]), rTail, rTip, 60, 0]
  const over = c.pts ? rounded(c.pts.map((p): Pt => [p[0], p[1]]), c.pts.map(p => p[2] ?? 0)) : rounded(outline, radii)

  // Rounding eats a little height, so stretch the roof back up to where it should be
  if (!c.open && !c.pts) {
    const peak = Math.max(...over.map(p => p[1]))
    const from = Math.max(ch, th)
    if (peak > from + 60) for (const p of over) if (p[1] > from) p[1] = from + ((p[1] - from) * (H - from)) / (peak - from)
  }
  // Highest point of the outline above any spot along the car
  const N = Math.ceil(L / 20)
  const tops = new Array<number>(N + 1).fill(0)
  for (let i = 1; i < over.length; i++) {
    const [a, b] = over[i][0] >= over[i - 1][0] ? [over[i - 1], over[i]] : [over[i], over[i - 1]]
    for (let k = Math.max(0, Math.ceil(a[0] / 20)); k <= Math.min(N, Math.floor(b[0] / 20)); k++) tops[k] = Math.max(tops[k], a[1] + ((b[1] - a[1]) * (k * 20 - a[0])) / Math.max(1, b[0] - a[0]))
  }
  const top = (x: number) => { const k = Math.min(N, Math.max(0, x / 20)); const i = Math.floor(k); return mix(tops[i], tops[Math.min(N, i + 1)], k - i) }

  // Under the car, right to left, with the wheel arches cut out
  const ar = hub + c.gap
  const archAt = (x: number, low: number): Pt[] => {
    const lift = Math.max(0, low - hub)
    const half = Math.sqrt(Math.max(0, ar * ar - lift * lift))
    if (c.arch === 'round') return Array.from({ length: 17 }, (_, i): Pt => { const a0 = Math.asin(Math.min(1, Math.max(-1, (low - hub) / ar))); const a = mix(a0, Math.PI - a0, i / 16); return [x + Math.cos(a) * ar, hub + Math.sin(a) * ar] })
    const t = ar * (c.arch === 'sq' ? 1 : 1.02)
    const f = c.arch === 'sq' ? 0.62 : 0.5
    return rounded([[x + Math.max(half, ar) * (c.arch === 'sq' ? 1.12 : 1.04), low], [x + ar * (c.arch === 'sq' ? 0.96 : 0.98), hub + t * 0.45], [x + ar * f, hub + t], [x - ar * f, hub + t], [x - ar * (c.arch === 'sq' ? 1.02 : 0.98), hub + t * 0.45], [x - Math.max(half, ar) * (c.arch === 'sq' ? 1.2 : 1.04), low]], [0, 120, c.arch === 'sq' ? 70 : 200, c.arch === 'sq' ? 70 : 200, 120, 0])
  }
  const under: Pt[] = [...archAt(xr, Math.max(c.gc, 0)), ...archAt(xf, c.gc)]
  const body = line([...over, ...under.filter(p => p[0] < L - botX * 0.6)])

  // Side glass: the outline pulled in by the pillars and the roof rail, cut off at the belt and at the back
  const belt = (x: number) => { const t = (x - cx) / (xr - cx); return mix(c.belt[0], c.belt[1], t) + (c.belt[2] ? Math.max(0, t - 0.72) * (c.belt[2] / 0.28) : 0) }
  const inner = (x: number) => { let y = Infinity; for (let k = -4; k <= 4; k++) { const f = k / 4; y = Math.min(y, top(x + f * c.ap) - c.rail * Math.sqrt(1 - f * f * 0.999)) } return y }
  const [gt, gb, kink = 0] = c.dlo
  const cut = (y: number) => { const lo = belt(xr + gb); const t = Math.min(1, Math.max(0, (y - lo) / Math.max(60, H - 90 - lo))); return xr + mix(gb, gt, t) - (kink && y < lo + 95 ? kink * (1 - (y - lo) / 95) : 0) }
  const up: Pt[] = []
  for (let x = cx - 40; x < L; x += 25) { const y = inner(x); if (y > belt(x) + 8 && x <= cut(y)) up.push([x, y]) }
  let glass = ''
  if (c.win) glass = c.win.map(w => { const pts: Pt[] = []; for (let i = 1; i < w.length; i += 2) pts.push([w[i], w[i + 1]]); return line(rounded(pts, pts.map(() => w[0]), true)) }).join('')
  else if (up.length > 2 && !c.open) {
    const last = up[up.length - 1]
    const side: Pt[] = []
    const lo = belt(last[0])
    for (let i = 1; i <= 8; i++) { const y = mix(last[1], lo, i / 8); const x = Math.min(cut(y), L); if (y <= inner(x) + 2) side.push([x, Math.max(y, belt(x))]) }
    const end = side.length ? side[side.length - 1][0] : last[0]
    const low: Pt[] = Array.from({ length: 9 }, (_, i): Pt => { const x = mix(end, up[0][0], i / 8); return [x, belt(x)] })
    glass = line([...up, ...side, ...low])
  }
  // Roof on its own. Soft tops and two-tone hardtops cover the pillars too, black roofs are only the top
  let roof: string | null = null
  if (c.roof && !c.open) {
    const band = ['black', 'carbon', 'glass'].includes(c.roof)
    const pts: Pt[] = []
    for (let x = cx + (band ? c.ws[0] * 0.6 : 60); x <= (band ? ex + 160 : Math.min(L - 10, xr + c.back[0] - 20)); x += 25) if (top(x) > belt(x) + 30) pts.push([x, top(x) + 4])
    roof = line([...pts, ...pts.map(([x, y]): Pt => [x, band ? y - c.rail - 30 : belt(x)]).reverse()])
  }
  const shield = c.open ? { shield: line([[cx + 20, ch - 10], [cx + c.ws[0], c.open[0]], [cx + c.ws[0] + 34, c.open[0] - 12], [cx + 130, ch - 30]]), frame: line([[cx - 5, ch - 10], [cx + c.ws[0] - 8, c.open[0] + 8], [cx + c.ws[0] + 40, c.open[0] - 4]], false) } : null
  return { body, glass, roof, X, Y, s, xf, xr, hub, top, line, cx, ex, open: shield }
}
