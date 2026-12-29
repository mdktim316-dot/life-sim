// Who gets offers, who gets drafted, who becomes a star and who goes broke. Writes sim/SPORTS.md. Run: npx tsx sim/athletes.ts [lives per group]
import { execFile } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { cpus } from 'node:os'
import type { SportId } from '../src/engine/types'
import { money } from '../src/engine/util'
import { offers } from '../src/engine/systems/sport'
import { playSport, type Player, type Purse } from './sports'

const N = Number(process.argv[2] ?? 60)
const UNTIL = 60
const SPORTS: [string, SportId, boolean][] = [['Football', 'football', false], ['Men\'s basketball', 'basketball', false], ['Women\'s basketball', 'basketball', true]]
const KINDS: [Player, string][] = [['casual', 'Casual'], ['hard', 'Hard worker'], ['max', 'Maxed out']]
type Group = { sport: number; kind: Player; purse: Purse }
/** How money is handled only matters to people who turn pro, so the casual player gets one group */
const GROUPS: Group[] = SPORTS.flatMap((_, sport) => KINDS.flatMap(([kind]) => (kind === 'casual' ? ['plain'] : ['plain', 'careful', 'loose']).map(purse => ({ sport, kind, purse: purse as Purse }))))
interface Row { high: boolean; offer: boolean; full: boolean; college: boolean; drafted: boolean; pro: boolean; starter: boolean; star: boolean; hall: boolean; broke: boolean; seasons: number; earned: number; worth: number | null }

const play = (g: Group): Row[] => Array.from({ length: N }, (_, i) => {
  const [, sport, she] = SPORTS[g.sport]
  let offer = false, full = false
  const life = playSport(i * 17 + 5, sport, she, g.kind, UNTIL, l => {
    if (!l.edu.k12 || l.age !== 17 || !l.sport.team) return
    const o = offers(l)
    offer ||= o.some(x => x.aid !== 'walk')
    full ||= o.some(x => x.aid === 'full')
  }, g.purse)
  const { pro, seasons } = life.sport
  const mine = seasons.filter(s => s.at === 'pro' && s.record)
  return {
    high: seasons.some(s => s.at === 'high'), offer, full, college: seasons.some(s => s.at === 'college'), drafted: !!pro?.pick, pro: !!pro?.seasons, starter: mine.some(s => ['starter', 'captain', 'star'].includes(s.role)),
    star: !!pro?.stars, hall: pro?.hall === 'in', broke: !!pro?.seasons && ('pro_broke' in life.memory.flags || 'bankrupt' in life.memory.flags), seasons: pro?.seasons ?? 0, earned: pro?.earned ?? 0, worth: life.snapshots.find(s => s.age === (pro?.left ?? 99) + 5)?.netWorth ?? null,
  }
})

if (process.argv[3]) {
  // A worker: play one group and print it for the one that asked
  process.stdout.write(JSON.stringify(play(GROUPS[Number(process.argv[3])])))
} else {
  const rows: Row[][] = []
  const queue = GROUPS.map((_, i) => i)
  await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, async () => {
    for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
      const at = i
      rows[at] = await new Promise<Row[]>((ok, fail) => execFile(process.execPath, [...process.execArgv, import.meta.filename, String(N), String(at)], { maxBuffer: 1 << 26 }, (err, out) => (err ? fail(err) : ok(JSON.parse(out) as Row[]))))
    }
  }))
  report(rows)
}

function report(rows: Row[][]) {
  const of = (sport: number, kind: Player, purse: Purse) => rows[GROUPS.findIndex(g => g.sport === sport && g.kind === kind && g.purse === purse)]
  const pct = (l: Row[], k: keyof Row) => (l.length ? `${Math.round((l.filter(r => r[k]).length / l.length) * 100)}%` : 'none')
  const mid = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0
  const short = (n: number) => (Math.abs(n) >= 1e6 ? `${n < 0 ? '-' : ''}$${(Math.abs(n) / 1e6).toFixed(1)}M` : money(Math.round(n / 1000) * 1000))
  const far = SPORTS.flatMap(([name], s) => KINDS.map(([kind, label]) => {
    const l = of(s, kind, 'plain')
    return `| ${name} | ${label} | ${(['high', 'offer', 'full', 'college', 'drafted', 'pro', 'starter', 'star', 'hall'] as const).map(k => pct(l, k)).join(' | ')} |`
  }))
  const purses: [Purse, string][] = [['careful', 'Careful: lives small, pays a planner'], ['plain', 'Leaves the settings alone'], ['loose', 'Lives like a star, trusts a friend']]
  const cash = SPORTS.flatMap(([name], s) => purses.map(([purse, label]) => {
    const l = [...of(s, 'hard', purse), ...of(s, 'max', purse)].filter(r => r.pro)
    return `| ${name} | ${label} | ${l.length} | ${mid(l.map(r => r.seasons))} | ${short(mid(l.map(r => r.earned)))} | ${pct(l, 'broke')} | ${short(mid(l.flatMap(r => (r.worth === null ? [] : [r.worth]))))} |`
  }))
  const text = `# Sports report

${N} lives per group, ${(GROUPS.length * N).toLocaleString('en-US')} in all, played from birth to ${UNTIL}. Run \`npx tsx sim/athletes.ts\` to rebuild this.

The casual player joins the team in high school and practices like everyone else. The hard worker picks practice harder from middle school on. The maxed-out athlete also trains from age 10, takes every extra, studies hard and stays fit. All of them answer events at random, and nobody restarts for better talent.

## How far they get

Share of all lives in the group. An offer is a scholarship of any size. A star is somebody picked as one of the best in the league at least once.

| Sport | Player | High school team | College offer | Full scholarship | Played in college | Drafted | Played as a pro | Pro starter | Star | Hall of Fame |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${far.join('\n')}

## Who goes broke

Hard workers and maxed-out athletes who played at least one season as a pro, by what they do with the money. Money is the middle life in 2027 dollars. Earned is before taxes and the agent. The last column is five years after the last game, before a second career has had time to change much.

| Sport | With money | Pros | Seasons | Earned | Went broke | Net worth 5 years later |
| --- | --- | --- | --- | --- | --- | --- |
${cash.join('\n')}
`
  writeFileSync(new URL('./SPORTS.md', import.meta.url), text)
  console.log(text)
}
