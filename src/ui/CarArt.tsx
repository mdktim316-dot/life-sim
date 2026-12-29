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
  const engine = body.startsWith('mid')
  return (
    <svg className="car" viewBox="0 0 200 86" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <ellipse cx="100" cy="79.500" rx="92" ry="3.600" fill="#000" opacity=".38" />
      <path d={s.body} fill={paint} stroke="#ffffff" strokeOpacity=".28" strokeWidth="1" />
      <path d={s.glass} fill="#16221f" />
      {engine ? <path d={s.trim} fill="#000" opacity=".42" /> : <path d={s.trim} stroke="#000" strokeOpacity=".28" strokeWidth="2.400" />}
      {!engine && <path d="M94 41v22" stroke="#000" strokeOpacity=".28" strokeWidth="1.200" />}
      <ellipse cx={s.lights[0][0]} cy={s.lights[0][1]} rx="4.500" ry="2.200" fill="#fff6d8" />
      <ellipse cx={s.lights[1][0]} cy={s.lights[1][1]} rx="3.200" ry="2.200" fill="#ff5a4d" />
      {s.wheels.map(x => <Wheel key={x} x={x} r={s.r} />)}
    </svg>
  )
}
