// How often each plate and challenge comes up when the bots play. Not a target, just a way to spot one that never happens or always does.
import { CHALLENGES, PLATES, almost, earned, factsOf, holds } from '../src/engine/plates'
import { MORE, PATHS, WEALTHS, playLife, type Drive, type Style } from './bots'

const [part = 0, of = 1, lives = 40] = process.argv.slice(2).map(Number)
const got: Record<string, number> = {}, near: Record<string, number> = {}, won: Record<string, number> = {}, tried: Record<string, number> = {}
const per: number[] = []
const paths = [...PATHS, ...MORE]
let n = 0
for (let i = part; i < lives * of; i += of) {
  const life = playLife(paths[i % paths.length], (['saver', 'spender'] as Style[])[(i >> 1) % 2], 9000 + i, { wealth: WEALTHS[i % 5], drive: (['hard', 'steady', 'hard', 'coast'] as Drive[])[i % 4], family: i % 3 !== 0 })
  const f = factsOf(life)
  const e = earned(f)
  n++
  per.push(e.length)
  for (const p of e) got[p.id] = (got[p.id] ?? 0) + 1
  for (const a of almost(f)) near[a.plate.id] = (near[a.plate.id] ?? 0) + 1
  // One challenge a life, from the start it really gives you
  const c = CHALLENGES[i % CHALLENGES.length]
  const g = factsOf(playLife(paths[(i >> 4) % paths.length], (['saver', 'spender'] as Style[])[(i >> 1) % 2], 500 + i, { wealth: c.start.wealth, stats: c.start.stats, drive: 'hard', family: true }))
  tried[c.id] = (tried[c.id] ?? 0) + 1
  if (c.rules.every(r => holds(g, r))) won[c.id] = (won[c.id] ?? 0) + 1
}
console.log(JSON.stringify({ n, per, got, near, won, tried, ids: PLATES.map(p => p.id) }))
