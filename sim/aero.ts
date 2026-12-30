// Who gets where in aerospace, by how hard they work. npx tsx sim/aero.ts 60
import { median, playLife, type Drive } from './bots'
import { employerOf, topStep } from '../src/engine/careers/aero'
import type { Life } from '../src/engine'

const n = Number(process.argv[2] ?? 60)
const only = process.argv[3] as Drive | undefined
const pct = (a: number, b: number) => `${b ? Math.round((a / b) * 100) : 0}%`
for (const drive of only ? [only] : (['hard', 'steady', 'coast'] as Drive[])) {
  const lives: Life[] = []
  const kinds: Record<string, number> = {}
  const at: Record<number, number[]> = { 30: [], 40: [], 50: [] }
  const notes = { clear: 0, denied: 0, tps: 0, astro: 0, night: 0, folded: 0, exit: 0, flights: [] as number[], judge: [] as number[], lead: 0, vp: 0, top: 0, five: 0, laid: 0, lost: 0, stress: [] as number[], hours: 0, step: [] as number[] }
  for (let seed = 1; seed <= n; seed++) {
    let best = -1
    let boss = -1
    const life = playLife('aerospace', seed % 4 ? 'saver' : 'spender', seed, { drive, onYear: l => {
      const j = l.career.job
      if (j?.pool.startsWith('aero_')) {
        const k = j.pool.slice(5)
        kinds[k] = (kinds[k] ?? 0) + 1
        if (j.careerId === 'aerospace') { best = Math.max(best, j.level); if (j.level === topStep(employerOf(j.employer), 'aerospace')) notes.hours++ }
        if (j.careerId === 'aerospace_mgmt') boss = Math.max(boss, j.level)
        if (at[l.age]) at[l.age].push(j.pay)
        if (l.age > 25 && l.age < 55) notes.stress.push(l.stats.stress)
      }
    } })
    lives.push(life)
    const a = life.career.aero
    if (!a) continue
    const said = (w: string) => life.log.some(e => e.big?.id === w)
    notes.step.push(best)
    if (best >= 5) notes.five++
    if (best >= 6) notes.top++
    if (boss >= 0) notes.lead++
    if (boss >= 4) notes.vp++
    if (said('aeroCleared')) notes.clear++
    if (said('aeroDenied')) notes.denied++
    if (life.career.licenses.includes('tps')) notes.tps++
    if (life.career.history.some(h => h.careerId === 'astronaut')) notes.astro++
    if (life.edu.degrees.some(d => d.schoolType === 'aero_ms')) notes.night++
    if (said('aeroFolded')) notes.folded++
    if (said('aeroExit')) notes.exit++
    if (said('aeroLost')) notes.lost++
    if (life.career.history.some(h => h.careerId.startsWith('aero') && h.why === 'Laid off')) notes.laid++
    notes.flights.push(a.flights)
    notes.judge.push(a.judge)
  }
  const inIt = lives.filter(l => (l.career.exp.aerospace ?? 0) >= 3)
  const m = inIt.length
  const all = Object.values(kinds).reduce((a, b) => a + b, 0)
  console.log(`\n${drive}: ${m} of ${n} worked 3+ years in aerospace. Age at death ${median(lives.map(l => l.age))}, died before 40: ${lives.filter(l => l.age < 40).length}`)
  console.log(`  best technical step ${[0, 1, 2, 3, 4, 5, 6, 7].map(s => `s${s + 1} ${pct(notes.step.filter(x => x === s).length, notes.step.length)}`).join(', ')}`)
  console.log(`  Principal level or higher ${pct(notes.five, m)}, Fellow ${pct(notes.top, m)}, managed ${pct(notes.lead, m)}, VP ${pct(notes.vp, m)}`)
  console.log(`  pay at 30/40/50 ${[30, 40, 50].map(a => Math.round(median(at[a]) / 1000)).join('k / ')}k, stress ${Math.round(notes.stress.reduce((a, b) => a + b, 0) / Math.max(1, notes.stress.length))}`)
  console.log(`  years by employer ${Object.entries(kinds).map(([k, v]) => `${k} ${pct(v, all)}`).join(', ')}`)
  console.log(`  cleared ${notes.clear}, denied ${notes.denied}, test pilot school ${notes.tps}, astronaut ${notes.astro}, master's ${notes.night}, folded ${notes.folded}, paid off ${notes.exit}, lost a vehicle ${notes.lost}, laid off ${notes.laid}`)
  console.log(`  first flights ${median(notes.flights)}, judgment at the end ${Math.round(median(notes.judge))}, net worth at 60 ${Math.round(median(lives.map(l => l.snapshots.find(s => s.age === 60)?.netWorth ?? 0)) / 1000)}k`)
}
