// Original side-view silhouettes. One drawing per body type, painted in the car's color.
import { COLORS } from '../engine/data'

interface Shape { body: string; glass: string; trim: string; wheels: [number, number]; r: number; lights: [number, number][] }
const SHAPES: Record<string, Shape> = {
  compact: {
    body: 'M14 66c-3-1-4-4-4-8 0-7 3-10 10-12l24-5c11-12 24-19 42-20 22-1 38 4 54 19l28 5c11 2 17 6 18 13 1 5 0 8-4 9Z',
    glass: 'M55 40c8-8 18-13 30-13.500l1 14.500-32 1ZM92 26.500c15 0 27 4 38 14l-37 .6Z',
    trim: 'M15 58h168', wheels: [48, 150], r: 13, lights: [[14, 50], [182, 52]],
  },
  suv: {
    body: 'M12 65c-3-1-4-4-4-9V44c0-4 2-6 6-7l30-5 18-17c3-3 6-4 11-4h74c6 0 9 1 12 5l13 19 14 4c4 1 6 4 6 8v11c0 4-2 7-5 7Z',
    glass: 'M54 32 68 19c1-1 3-2 5-2h23v15ZM102 17h24v15h-24ZM132 17h13c3 0 5 1 6 3l8 12h-27Z',
    trim: 'M10 55h178', wheels: [47, 153], r: 15, lights: [[13, 43], [186, 46]],
  },
  sedan: {
    body: 'M12 66c-3-1-4-4-4-8 0-7 3-10 9-12l32-6c14-11 25-17 44-17 21 0 34 6 49 17l32 3c9 1 14 5 15 13 0 6-1 9-4 10Z',
    glass: 'M59 39c9-7 18-11 31-11.500l1 12-33 1ZM97 27.500c14 0 24 4 35 12l-34 .6Z',
    trim: 'M12 57h174', wheels: [47, 154], r: 13.500, lights: [[13, 49], [185, 50]],
  },
  sport_sedan: {
    body: 'M11 67c-3-1-4-4-4-8 0-7 3-11 10-13l33-6c14-11 26-17 46-17 19 0 32 5 47 16l33 3c9 1 14 5 15 14 0 6-2 10-6 11Z',
    glass: 'M60 39c10-7 20-11 32-11.500l1 12-34 1ZM99 27.500c13 0 23 4 34 11.500l-33 .8Z',
    trim: 'M9 61h181', wheels: [47, 154], r: 15, lights: [[13, 49], [186, 50]],
  },
  hatch: {
    body: 'M14 66c-3-1-4-4-4-8 0-7 3-10 10-12l27-5c12-12 26-19 46-20 27-1 50 2 65 8 9 3 15 11 18 21 3 1 5 4 5 8 0 5-1 7-4 8Z',
    glass: 'M56 40c9-8 19-13 32-13.500l1 14-34 1ZM95 26.300c20-.3 38 1 52 4.700l9 9-61 .8Z',
    trim: 'M12 58h166', wheels: [47, 150], r: 14, lights: [[14, 50], [177, 47]],
  },
  coupe: {
    body: 'M9 67c-3-1-4-4-4-8 0-7 3-10 11-12l44-7c14-10 27-15 46-15 20 0 38 6 54 17l22 3c9 1 14 5 14 13 0 6-2 9-5 9Z',
    glass: 'M70 40c11-7 21-10 35-10.500 15 0 28 4 41 11Z',
    trim: 'M8 60h182', wheels: [44, 155], r: 15.500, lights: [[12, 50], [186, 50]],
  },
  roadster: {
    body: 'M12 66c-3-1-4-4-4-8 0-6 3-9 10-11l46-6 12-3 9 5h50l12-5 34 6c10 2 15 5 16 12 0 6-1 9-4 10Z',
    glass: 'M70 41 85 27.500l3.500 1L82 43ZM111 43c0-7 2-9.500 6-9.500s6.500 2.500 6.500 9.500ZM127 43c0-6 2-8 5-8s5.500 2 5.500 8Z',
    trim: 'M11 59h174', wheels: [45, 153], r: 14, lights: [[14, 49], [183, 49]],
  },
  truck: {
    body: 'M10 66c-2-1-3-3-3-7V45c0-4 2-6 6-7l36-5 14-16c2-2 5-3 9-3h33c4 0 6 1 7 5l4 17h71c4 0 6 2 6 6v17c0 4-2 6-5 7Z',
    glass: 'M60 31.500 71 19.500c1-1 3-2 5-2h9v14ZM90 17.500h11c3 0 5 1 6 4l3 10H90Z',
    trim: 'M8 55h180', wheels: [45, 155], r: 15.500, lights: [[12, 44], [189, 43]],
  },
  van: {
    body: 'M11 66c-3-1-4-4-4-9 0-6 2-10 7-13l27-13 17-13c4-3 8-4 14-4h88c8 0 13 3 17 11l12 22c3 3 4 6 4 11 0 5-2 8-5 8Z',
    glass: 'M50 32 63 21c3-2 6-3 10-3h12v14ZM91 18h32v14H91ZM129 18h28c5 0 8 2 10 6l4 8h-42Z',
    trim: 'M9 54h180', wheels: [46, 156], r: 14, lights: [[13, 46], [188, 44]],
  },
  wagon: {
    body: 'M11 67c-3-1-4-4-4-8 0-7 3-10 9-12l35-6c14-10 25-16 44-16h58c7 0 12 3 19 11l12 10c5 2 7 5 8 11 0 6-2 10-5 10Z',
    glass: 'M62 39.500c9-7 18-10.500 30-11l1 11-32 1ZM98 28.500h25v11H98ZM128 28.500h24c4 0 7 2 10 5l6 6h-40Z',
    trim: 'M9 60h181', wheels: [46, 155], r: 15.500, lights: [[13, 49], [188, 48]],
  },
  rear_engine: {
    body: 'M9 67c-3-1-4-4-3-9 1-7 4-10 11-12l34-5c14-11 28-17 46-17 26 0 50 8 68 22l17 4c6 2 8 5 8 10 0 4-2 6-5 7Z',
    glass: 'M62 40c11-8 21-11.500 34-12l1 12-34 1ZM102 28c16 .5 30 4 43 11.500l-43 .5Z',
    trim: 'M10 60h176', wheels: [44, 153], r: 15.500, lights: [[17, 48], [186, 52]],
  },
  hyper: {
    body: 'M3 68c-2-2-2-4-1-7 2-6 8-9 16-11l38-9c16-11 30-16 48-16 19 0 34 5 50 14l28 3 8-7h6l-2 11c3 4 4 8 3 13 0 6-2 9-5 9Z',
    glass: 'M62 41c13-9 25-13 41-13.500 9 0 15 1 21 3l-8 11Z',
    trim: 'M118 42l24 4-18 17h-20l8-12Z', wheels: [42, 156], r: 17, lights: [[15, 52], [190, 47]],
  },
  classic: {
    body: 'M8 65c-2-1-3-3-3-7l2-11c1-3 3-4 7-4l52-2c14-9 26-14 42-14 18 0 34 5 52 14l28 3c4 1 6 3 6 7l-1 9c0 4-2 5-5 5Z',
    glass: 'M74 40.500c9-6 18-9.500 30-10l1 10ZM109 30.500c13 .5 24 3.500 36 10h-36Z',
    trim: 'M7 55h186', wheels: [45, 154], r: 14, lights: [[10, 48], [191, 50]],
  },
  mid_engine: {
    body: 'M8 66c-2-1-3-3-2-6 1-6 5-9 13-11l36-9c15-11 28-16 45-16 17 0 29 4 42 12l34 5c10 2 16 6 17 14 1 7-1 11-5 11Z',
    glass: 'M62 40c12-8 23-12 38-12.500 8 0 13 1 19 3l-6 10Z',
    trim: 'M122 41l16 4-13 13h-15Z', wheels: [44, 155], r: 15.500, lights: [[17, 51], [187, 48]],
  },
  mid_engine_wide: {
    body: 'M5 67c-2-1-2-3-1-6 1-6 6-10 14-12l37-9c15-11 28-16 45-16 17 0 29 4 42 11l36 4 10-6h6l-3 9c5 3 6 7 6 13 1 8-1 12-5 12Z',
    glass: 'M62 40c12-8 23-12 38-12.500 8 0 13 1 19 3l-6 10Z',
    trim: 'M121 40l19 4-15 15h-17Z', wheels: [44, 155], r: 16.500, lights: [[16, 51], [188, 46]],
  },
}
const Wheel = ({ x, r }: { x: number; r: number }) => (
  <g>
    <circle cx={x} cy={64} r={r} fill="#0b0f0e" />
    <circle cx={x} cy={64} r={r * 0.64} fill="#8d9a95" />
    <g stroke="#0b0f0e" strokeWidth="1.600">{[0, 36, 72, 108, 144].map(a => <line key={a} x1={x - r * 0.6} y1={64} x2={x + r * 0.6} y2={64} transform={`rotate(${a} ${x} 64)`} />)}</g>
    <circle cx={x} cy={64} r={r * 0.17} fill="#0b0f0e" />
  </g>
)
export function CarArt({ body, color, title }: { body: string; color: string; title?: string }) {
  const s = SHAPES[body] ?? SHAPES.sedan
  const paint = COLORS.find(c => c.id === color)?.hex ?? color
  const engine = body.startsWith('mid') || body === 'hyper'
  return (
    <svg className="car" viewBox="0 0 200 86" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <ellipse cx="100" cy="79.500" rx="92" ry="3.600" fill="#000" opacity=".38" />
      <path d={s.body} fill={paint} stroke="#ffffff" strokeOpacity=".28" strokeWidth="1" />
      <path d={s.glass} fill="#16221f" />
      {engine ? <path d={s.trim} fill="#000" opacity=".42" /> : <path d={s.trim} stroke="#000" strokeOpacity=".28" strokeWidth="2.400" />}
      {!engine && body !== 'roadster' && <path d="M94 41v22" stroke="#000" strokeOpacity=".28" strokeWidth="1.200" />}
      <ellipse cx={s.lights[0][0]} cy={s.lights[0][1]} rx="4.500" ry="2.200" fill="#fff6d8" />
      <ellipse cx={s.lights[1][0]} cy={s.lights[1][1]} rx="3.200" ry="2.200" fill="#ff5a4d" />
      {s.wheels.map(x => <Wheel key={x} x={x} r={s.r} />)}
    </svg>
  )
}
