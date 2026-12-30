// How often a card stops the year, by age. Run with `npx tsx sim/pace.ts`.
import { playLife, type PathId } from './bots'

const PATHS: PathId[] = ['accounting', 'medicine', 'trade', 'law', 'tech', 'nursing', 'engineer', 'aerospace', 'teaching', 'retail', 'restaurant', 'sales']
const BANDS = [[0, 4], [5, 12], [13, 17], [18, 29], [30, 49], [50, 64], [65, 120]]
const cards = BANDS.map(() => ({ years: 0, events: 0, other: 0 }))
const kinds: Record<string, number>[] = BANDS.map(() => ({}))
const N = Number(process.argv[2] ?? 4)
for (const [i, path] of PATHS.entries()) for (let n = 0; n < N; n++) {
  const life = playLife(path, n % 2 ? 'saver' : 'spender', 7000 + i * 50 + n, {
    family: n % 3 !== 0,
    see: (age, kind) => {
      const b = BANDS.findIndex(([lo, hi]) => age >= lo && age <= hi)
      if (kind === 'event') cards[b].events++
      else { cards[b].other++; kinds[b][kind] = (kinds[b][kind] ?? 0) + 1 }
    },
  })
  BANDS.forEach(([lo, hi], b) => { cards[b].years += Math.max(0, Math.min(life.age, hi) - lo + 1) })
}
console.log('Ages      Events a year   Every card a year')
BANDS.forEach(([lo, hi], b) => {
  const c = cards[b]
  const top = Object.entries(kinds[b]).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / c.years).toFixed(2)}`).join(', ')
  console.log(`${lo} to ${hi}`.padEnd(10), (c.events / c.years).toFixed(2).padEnd(15), ((c.events + c.other) / c.years).toFixed(2).padEnd(8), top)
})
