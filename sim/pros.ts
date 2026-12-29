// What a pro career comes to. Run: npx tsx sim/pros.ts [lives per group] [until age] [football|men|women|all]
import { money } from '../src/engine/util'
import type { SportId } from '../src/engine/types'
import { playSport, type Player, type Purse } from './sports'
import { minPay, proSkill } from '../src/engine/systems/pro'

const n = Number(process.argv[2] ?? 40)
const until = Number(process.argv[3] ?? 50)
const only = process.argv[4] ?? 'all'
const pct = (a: number, b: number) => `${Math.round((a / Math.max(1, b)) * 100)}%`
const mid = (l: number[]) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)] ?? 0
for (const [name, sport, she] of [['football', 'football', false], ['men', 'basketball', false], ['women', 'basketball', true]] as [string, SportId, boolean][]) {
  if (only !== 'all' && only !== name) continue
  for (const [kind, purse] of [['hard', 'plain'], ['max', 'careful'], ['max', 'loose']] as [Player, Purse][]) {
    let college = 0, entered = 0, drafted = 0, roster = 0, star = 0, ring = 0, hall = 0, broke = 0, starter = 0, first = 0
    const years: number[] = [], earned: number[] = [], worth: number[] = [], ended: number[] = [], top: number[] = [], poor: number[] = []
    for (let i = 0; i < n; i++) {
      let best = 0
      const life = playSport(i * 17 + 5, sport, she, kind, until, l => { if (l.sport.pro && l.sport.pro.at !== 'done') best = Math.max(best, proSkill(l)) }, purse)
      const pro = life.sport.pro
      if (life.sport.seasons.some(s => s.at === 'college')) college++
      if (!pro) continue
      entered++
      if (pro.pick) { drafted++; if (pro.pick <= 32) first++ }
      if (!pro.seasons) continue
      roster++
      top.push(best)
      years.push(pro.seasons); earned.push(pro.earned); ended.push(pro.left ?? life.age)
      const mine = life.sport.seasons.filter(s => s.at === 'pro' && s.record)
      if (mine.some(s => ['starter', 'captain', 'star'].includes(s.role))) starter++
      if (pro.stars) star++
      if (pro.rings) ring++
      if (pro.hall === 'in') hall++
      if ('pro_broke' in life.memory.flags || life.memory.flags.bankrupt !== undefined) broke++
      worth.push(life.snapshots.at(-1)!.netWorth)
      poor.push(Math.min(...life.snapshots.filter(x => x.age > (pro.left ?? 99)).map(x => x.netWorth), 1e12) < 100000 ? 1 : 0)
    }
    console.log(`${name} ${kind}/${purse}: college ${pct(college, n)}, entered ${pct(entered, n)}, drafted ${pct(drafted, n)} (first 32 ${pct(first, n)}), roster ${pct(roster, n)} | of those: starter ${pct(starter, roster)}, star ${pct(star, roster)}, ring ${pct(ring, roster)}, hall ${pct(hall, roster)}, broke ${pct(broke, roster)}, under 100k ever ${pct(poor.reduce((a, b) => a + b, 0), roster)} | seasons ${mid(years)} (${Math.min(...years, 99)} to ${Math.max(...years, 0)}), out at ${mid(ended)}, best skill ${mid(top).toFixed(0)}, earned ${money(mid(earned))}, net worth at ${until} ${money(mid(worth))}`)
  }
}
void minPay
