// Wheel faces, drawn once at radius 1 and scaled to fit. Styles are kinds of wheels, not copies of one.
import type { ReactNode } from 'react'

const spin = (n: number, make: (i: number) => ReactNode, start = 0) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${start + (360 / n) * i})`}>{make(i)}</g>)
const RIM: Record<string, [string, string]> = { silver: ['#c4cdd0', '#8f9a9e'], bright: ['#e4eaec', '#a9b4b8'], gray: ['#7f8a8f', '#525c60'], black: ['#30373a', '#161a1c'], gold: ['#c79d45', '#8c6a22'], bronze: ['#94714a', '#5f452a'], white: ['#f1f3f3', '#bcc4c6'], body: ['var(--paint)', 'var(--paint)'] }
const petal = (w0: number, w1: number, r0 = 0.12, r1 = 0.97) => `M${-w0} ${-r0}L${-w1} ${-r1}L${w1} ${-r1}L${w0} ${-r0}Z`

export function Face({ style, color }: { style: string; color: string }) {
  const [hi, lo] = RIM[color] ?? RIM.silver
  const back = <circle r="1" fill="#14181a" />
  const lip = <circle r=".955" fill="none" stroke={hi} strokeWidth=".09" />
  const cap = <circle r=".15" fill={lo} />
  switch (style) {
    case 'five': return <>{back}{lip}{spin(5, i => <path key={i} d={petal(0.15, 0.2)} fill={hi} />)}<circle r=".2" fill={hi} />{cap}</>
    case 'fat5': return <>{back}{lip}{spin(5, i => <path key={i} d={petal(0.2, 0.31)} fill={hi} />)}<circle r=".28" fill={hi} />{cap}</>
    case 'star': return <>{back}{lip}{spin(5, i => <path key={i} d="M-.17 -.1L-.08 -.96L.08 -.96L.17 -.1Z" fill={hi} />)}<circle r=".22" fill={hi} />{cap}</>
    case 'twin': return <>{back}{lip}{spin(5, i => <path key={i} d="M-.13 -.1L-.27 -.95L-.13 -.97L0 -.3L.13 -.97L.27 -.95L.13 -.1Z" fill={hi} />)}<circle r=".19" fill={hi} />{cap}</>
    case 'y': return <>{back}{lip}{spin(5, i => <path key={i} d="M-.08 -.1L-.07 -.5L-.34 -.9L-.22 -.95L0 -.62L.22 -.95L.34 -.9L.07 -.5L.08 -.1Z" fill={hi} />)}<circle r=".18" fill={hi} />{cap}</>
    case 'six': return <>{back}{lip}{spin(6, i => <path key={i} d={petal(0.12, 0.17)} fill={hi} />)}<circle r=".23" fill={hi} />{cap}</>
    case 'twin6': return <>{back}{lip}{spin(6, i => <path key={i} d="M-.11 -.1L-.22 -.95L-.1 -.97L0 -.36L.1 -.97L.22 -.95L.11 -.1Z" fill={hi} />)}<circle r=".2" fill={hi} />{cap}</>
    case 'seven': return <>{back}{lip}{spin(7, i => <path key={i} d={petal(0.09, 0.12)} fill={hi} />)}<circle r=".2" fill={hi} />{cap}</>
    case 'ten': return <>{back}{lip}{spin(10, i => <path key={i} d={petal(0.055, 0.075)} fill={hi} />)}<circle r=".19" fill={hi} />{cap}</>
    case 'multi': return <>{back}{lip}{spin(16, i => <path key={i} d={petal(0.03, 0.05)} fill={hi} />)}<circle r=".2" fill={hi} />{cap}</>
    case 'mesh': return <>{back}{lip}{spin(10, i => <path key={i} d="M-.02 -.18L-.27 -.94L-.2 -.96L.04 -.2ZM.02 -.18L.27 -.94L.2 -.96L-.04 -.2Z" fill={hi} />)}<circle r=".2" fill={hi} />{cap}</>
    case 'turbine': return <>{back}{lip}{spin(9, i => <path key={i} d="M-.05 -.16L.02 -.94L.26 -.92L.08 -.16Z" fill={hi} />)}<circle r=".21" fill={hi} />{cap}</>
    case 'aero': return <><circle r="1" fill={hi} />{spin(5, i => <path key={i} d="M-.05 -.42L-.13 -.88L.13 -.88L.05 -.42Z" fill={lo} />)}<circle r=".9" fill="none" stroke={lo} strokeWidth=".04" />{cap}</>
    case 'moon': return <><circle r="1" fill={hi} /><circle r=".78" fill="none" stroke={lo} strokeWidth=".05" /><circle r=".3" fill={lo} opacity=".5" /></>
    case 'steel': return <><circle r="1" fill={hi} /><circle r=".8" fill="none" stroke={lo} strokeWidth=".05" />{spin(8, i => <rect key={i} x="-.07" y="-.72" width=".14" height=".2" rx=".05" fill="#1b2022" />)}<circle r=".34" fill={lo} opacity=".6" /></>
    case 'hub': return <><circle r="1" fill="#2a3134" /><circle r=".96" fill="none" stroke="#dfe5e7" strokeWidth=".08" /><circle r=".56" fill="#dfe5e7" /><circle r=".3" fill="#b0babd" /></>
    case 'slot': return <>{back}<circle r=".95" fill="#dbe1e3" /><circle r=".95" fill="none" stroke="#eef2f3" strokeWidth=".08" />{spin(5, i => <rect key={i} x="-.13" y="-.8" width=".26" height=".42" rx=".12" fill="#1b2022" />)}<circle r=".22" fill="#a9b4b8" /></>
    case 'rally': return <><circle r="1" fill="#99a4a8" /><circle r=".95" fill="none" stroke="#e8edee" strokeWidth=".1" />{spin(5, i => <rect key={i} x="-.1" y="-.72" width=".2" height=".16" rx=".05" fill="#1b2022" />)}<circle r=".34" fill="#dfe5e7" /></>
    case 'magnum': return <>{back}<circle r=".94" fill="none" stroke="#e4eaec" strokeWidth=".12" />{spin(5, i => <path key={i} d={petal(0.13, 0.17)} fill="#aab3b6" />)}<circle r=".25" fill="#dfe5e7" /></>
    case 'wire': return <><circle r="1" fill="#1a1f21" /><circle r=".94" fill="none" stroke="#e4eaec" strokeWidth=".12" />{spin(24, i => <path key={i} d="M0 -.14L.12 -.92M0 -.14L-.12 -.92" stroke="#d9e0e2" strokeWidth=".03" />)}<circle r=".17" fill="#eef2f3" /></>
    case 'fuchs': return <><circle r="1" fill="#1a1f21" />{spin(5, i => <path key={i} d="M-.16 -.14C-.34 -.4 -.36 -.8 -.2 -.96L.2 -.96C.36 -.8 .34 -.4 .16 -.14Z" fill={hi} />)}<circle r=".95" fill="none" stroke="#dfe5e7" strokeWidth=".07" /><circle r=".2" fill={lo} /></>
    case 'dish': return <>{back}<circle r=".9" fill="none" stroke={hi} strokeWidth=".2" />{spin(5, i => <path key={i} d={petal(0.15, 0.2, 0.1, 0.82)} fill={hi} />)}<circle r=".24" fill={hi} />{cap}</>
    case 'phone': return <><circle r="1" fill={hi} /><circle r=".95" fill="none" stroke={lo} strokeWidth=".06" />{spin(5, i => <circle key={i} cy="-.6" r=".21" fill="#14181a" />)}<circle r=".2" fill={lo} /></>
    case 'cross': return <>{back}{lip}{spin(5, i => <path key={i} d="M-.1 -.1L-.2 -.95L.2 -.95L.1 -.1Z" fill={hi} />)}<circle r=".5" fill="none" stroke={hi} strokeWidth=".09" />{cap}</>
    case 'split': return <>{back}{lip}{spin(7, i => <path key={i} d="M-.06 -.1L-.14 -.95L-.05 -.97L0 -.45L.05 -.97L.14 -.95L.06 -.1Z" fill={hi} />)}<circle r=".19" fill={hi} />{cap}</>
    case 'lace': return <>{back}{lip}{spin(20, i => <path key={i} d={petal(0.025, 0.04)} fill={hi} />)}<circle r=".55" fill="none" stroke={hi} strokeWidth=".05" /><circle r=".2" fill={hi} />{cap}</>
    default: return <>{back}{lip}{spin(5, i => <path key={i} d={petal(0.13, 0.18)} fill={hi} />)}{cap}</>
  }
}
