// Plays 100 lives the way ten different people would, ten lives each, and writes down what they kept seeing.
// Run with `npm run repeats`. The answer goes in sim/REPEATS.md.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { playLife, type PathId } from './bots'
import { EVENTS, eventById } from '../src/engine/data'
import { addSeen } from '../src/engine/seen'

const PLAYERS = 10, LIVES = 10
/** What each player tries, life after life. People do not play the same job ten times */
const TRIES: PathId[] = ['accounting', 'banking', 'medicine', 'trade', 'law', 'tech', 'nursing', 'engineer', 'police', 'military', 'teaching', 'retail', 'chef', 'pilot', 'sales', 'startup', 'mba', 'fire', 'restaurant', 'property']
interface One { player: number; life: number; path: string; age: number; events: string[]; again: number; lines: [string, number][] }

function play(player: number): One[] {
  let seen: string[] = []
  const out: One[] = []
  for (let n = 0; n < LIVES; n++) {
    const path = TRIES[(player * 7 + n * 3) % TRIES.length]
    const known = new Set(seen)
    const life = playLife(path, (player + n) % 2 ? 'saver' : 'spender', 50000 + player * 100 + n, { family: n % 3 !== 0, seen })
    const events = Object.keys(life.memory.seen)
    // A log line that says the same thing again and again. Pay, bills and the yearly money line are meant to come back
    const lines = new Map<string, number>()
    for (const e of life.log) if (e.kind !== 'money' && !/salary|My net worth|\$/.test(e.text)) lines.set(e.text, (lines.get(e.text) ?? 0) + 1)
    out.push({ player, life: n, path, age: life.age, events, again: events.filter(id => known.has(id)).length, lines: [...lines].filter(([, c]) => c > 1) })
    seen = addSeen(seen, events)
  }
  return out
}

if (process.argv[2]) {
  writeFileSync(process.argv[3], JSON.stringify(play(Number(process.argv[2]) - 1)))
  process.exit(0)
}
const dir = mkdtempSync(join(tmpdir(), 'odometer-repeats-'))
const all: One[] = []
const queue = Array.from({ length: PLAYERS }, (_, i) => i + 1)
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let p = queue.shift(); p !== undefined; p = queue.shift()) {
    const file = join(dir, `${p}.json`)
    await new Promise<void>((ok, fail) => spawn(process.execPath, [...process.execArgv, import.meta.filename, String(p), file], { stdio: ['ignore', 'inherit', 'inherit'] }).on('exit', code => (code ? fail(new Error(`player ${p} failed`)) : ok())))
    all.push(...JSON.parse(readFileSync(file, 'utf8')) as One[])
  }
}))
all.sort((a, b) => a.player - b.player || a.life - b.life)

const count = new Map<string, number>()
for (const l of all) for (const id of l.events) count.set(id, (count.get(id) ?? 0) + 1)
const top = [...count].sort((a, b) => b[1] - a[1])
const lines = new Map<string, { lives: number; most: number; total: number }>()
for (const l of all) for (const [text, n] of l.lines) { const was = lines.get(text) ?? { lives: 0, most: 0, total: 0 }; lines.set(text, { lives: was.lives + 1, most: Math.max(was.most, n), total: was.total + n }) }
const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
const pct = (a: number, b: number) => `${Math.round((100 * a) / Math.max(1, b))}%`
const starts = EVENTS.filter(e => !e.scheduled)
const doc = [
  '# What repeats', '', 'Made by `npm run repeats`: 10 players, 10 lives each, 100 lives in all. Do not edit by hand.', '',
  `- Events a life sees: ${avg(all.map(l => l.events.length)).toFixed(1)}`,
  `- Events in the game: ${EVENTS.length}, and ${starts.length} of them can start by themselves`,
  `- Different events seen across the 100 lives: ${count.size}`,
  `- Share of a life you already saw in an earlier life: second life ${pct(avg(all.filter(l => l.life === 1).map(l => l.again)), avg(all.filter(l => l.life === 1).map(l => l.events.length)))}, fifth life ${pct(avg(all.filter(l => l.life === 4).map(l => l.again)), avg(all.filter(l => l.life === 4).map(l => l.events.length)))}, tenth life ${pct(avg(all.filter(l => l.life === 9).map(l => l.again)), avg(all.filter(l => l.life === 9).map(l => l.events.length)))}`, '',
  '## Events that show up in the most lives', '', '| Event | Lives out of 100 |', '| --- | --- |', ...top.slice(0, 30).map(([id, n]) => `| ${eventById(id).title} (\`${id}\`) | ${n} |`), '',
  '## Log lines a life says more than once', '', '| Line | Lives | Most times in one life |', '| --- | --- | --- |', ...[...lines].sort((a, b) => b[1].total - a[1].total).slice(0, 30).map(([t, n]) => `| ${t.replaceAll('|', '/')} | ${n.lives} | ${n.most} |`), '',
  '## Never seen', '', starts.filter(e => !count.has(e.id)).map(e => `\`${e.id}\``).join(', ') || 'Nothing.', '',
].join('\n')
writeFileSync(new URL('./REPEATS.md', import.meta.url), doc)
console.log(doc.split('\n').slice(4, 45).join('\n'))
