// Plays up to 150 lives per plan and writes sim/REPORT.md. Run: npm run sim, or npm run sim -- 40 for a quick look.
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { cpus, tmpdir } from 'node:os'
import { join } from 'node:path'
import { MORE, PATHS, median, playLife, quantile, type Drive, type PathId, type Style } from './bots'
import type { Life } from '../src/engine'
import { careerById, plainTop } from '../src/engine/data'
import { employerOf, isAero, topStep } from '../src/engine/careers/aero'

const started = Date.now()
const N = Number(process.argv[2] ?? 150)
type Group = { path: PathId; style: Style; drive: Drive; family?: true | 'busy' }
/** The newer careers get savers only and fewer lives, and so do people who take it easy, so the whole report stays quick. */
const FEW = Math.ceil(N * 0.4)
const size = (g: Group) => Math.ceil((g.family ? 0.5 : 1) * (MORE.includes(g.path) ? FEW : N) * (g.drive === 'hard' ? 1 : 0.5))
/** The same plans, married with kids. The busy ones never put in time at home. */
const FAMILIES: Group[] = [{ path: 'accounting', style: 'saver', drive: 'hard', family: true }, { path: 'accounting', style: 'saver', drive: 'hard', family: 'busy' }, { path: 'teaching', style: 'saver', drive: 'steady', family: true }, { path: 'retail', style: 'spender', drive: 'hard', family: true }]
const GROUPS: Group[] = [...PATHS.flatMap(path => [...(['saver', 'spender'] as Style[]).map(style => ({ path, style, drive: 'hard' as Drive })), ...(['steady', 'coast'] as Drive[]).map(drive => ({ path, style: 'saver' as Style, drive }))]), ...MORE.flatMap(path => (['hard', 'steady', 'coast'] as Drive[]).map(drive => ({ path, style: 'saver' as Style, drive }))), ...FAMILIES]
const groupOf = (path: PathId, style: Style, drive: Drive = 'hard') => GROUPS.findIndex(g => g.path === path && g.style === style && g.drive === drive && !g.family)

/** Only what the report needs, so workers can hand it back as JSON. */
const relOf = new Map<Life, number>()
/** How far up the best ladder they got, from 0 to 1, and whether that was a top job */
const best = new Map<Life, { step: number; top: boolean }>()
const watch = (l: Life) => {
  if (l.age === 45) relOf.set(l, l.people.filter(p => p.alive).reduce((n, p, _, all) => n + p.rel / all.length, 0))
  const job = l.career.job
  if (!job) return
  // In aerospace the last title on the employer's own ladder is as far as that building goes
  const end = isAero(job.careerId) ? Math.min(6 + (job.careerId === 'aerospace' ? 2 : 0), topStep(employerOf(job.employer), job.careerId)) : plainTop(careerById(job.careerId))
  const levels = careerById(job.careerId).levels
  const was = best.get(l) ?? { step: 0, top: false }
  best.set(l, { step: Math.max(was.step, end > 0 ? Math.min(1, job.level / end) : 0), top: was.top || !!levels[job.level].seat || (job.careerId === 'aerospace' && job.level >= end) })
}
const familyOf = (l: Life) => ({ wed: l.love.weddings > 0, ex: l.people.some(p => p.role === 'ex'), kids: l.people.filter(p => p.role === 'child').length, grown: l.people.filter(p => p.role === 'child' && p.age >= 24).length, degrees: l.people.filter(p => p.role === 'child' && p.age >= 24 && p.kid?.degree).length })
const slim = (l: Life) => ({ fam: familyOf(l), age: l.age, snapshots: l.snapshots, career: { history: l.career.history, job: l.career.job, licenses: l.career.licenses, exp: l.career.exp, hard: l.career.hard, peakPay: l.career.peakPay, best: l.career.best }, top: false, step: 0, ...best.get(l), rel: relOf.get(l) ?? 50, edu: { specialty: l.edu.specialty, mcat: l.edu.mcat }, money: { bankruptAge: l.money.bankruptAge }, seen: Object.keys(l.memory.seen), rough: l.log.some(e => /You sleep (at a shelter|in the )/.test(e.text)), couch: l.log.some(e => /cleared a shelf for you/.test(e.text)), evicted: l.log.some(e => /You were evicted/.test(e.text)), why: l.log.filter(e => e.why).length, dead: l.dead! })
type Slim = ReturnType<typeof slim>
const play = (g: Group) => Array.from({ length: size(g) }, (_, i) => slim(playLife(g.path, g.style, i * 7919 + [...PATHS, ...MORE].indexOf(g.path) * 13 + 1, { drive: g.drive, family: g.family, onYear: watch })))

if (process.argv[3]) {
  // A worker: play one group and write it down
  const g = GROUPS[Number(process.argv[3])]
  writeFileSync(process.argv[4], JSON.stringify(play(g)))
  process.exit(0)
}
const dir = mkdtempSync(join(tmpdir(), 'life-sim-'))
const results: Slim[][] = []
const queue = GROUPS.map((_, i) => i)
await Promise.all(Array.from({ length: Math.max(1, Math.min(cpus().length, 6)) }, async () => {
  for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
    const file = join(dir, `${i}.json`)
    await new Promise<void>((ok, fail) => spawn(process.execPath, [...process.execArgv, import.meta.filename, String(N), String(i), file], { stdio: ['ignore', 'inherit', 'inherit'] }).on('exit', code => (code ? fail(new Error(`${GROUPS[i!].path} ${GROUPS[i!].style} ${GROUPS[i!].drive} failed`)) : ok())))
    results[i] = JSON.parse(readFileSync(file, 'utf8'))
  }
}))
rmSync(dir, { recursive: true })
const short = (n: number) => (Math.abs(n) >= 1e6 ? `${n < 0 ? '-' : ''}$${(Math.abs(n) / 1e6).toFixed(2)}M` : `${n < 0 ? '-' : ''}$${Math.round(Math.abs(n) / 1000)}k`)
const pct = (n: number, of: number) => `${of ? Math.round((n / of) * 1000) / 10 : 0}%`
const avg = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)
const reached: Partial<Record<PathId, [string, (l: Slim) => boolean]>> = {
  accounting: ['earned the CPA', l => l.career.licenses.includes('cpa')], banking: ['worked in investment banking', l => l.career.history.some(h => h.careerId === 'investment_banking') || l.career.job?.careerId === 'investment_banking'],
  medicine: ['finished residency', l => l.career.licenses.includes('physician')], trade: ['became a journeyman', l => l.career.licenses.includes('journeyman')],
  teaching: ['taught 20 or more years', l => (l.career.exp.teaching ?? 0) >= 20], military: ['served 20 or more years', l => (l.career.exp.military ?? 0) >= 20], retail: ['made store manager', l => l.career.history.some(h => h.careerId === 'retail' && /Store manager|District/.test(h.title))],
}
const rows: string[] = []
const extra: string[] = []
const all: Slim[] = results.flat()
const titles = (l: Slim) => [...l.career.history.map(h => h.title), l.career.job?.title ?? '']
for (const path of PATHS) for (const style of ['saver', 'spender'] as Style[]) {
  const lives = results[groupOf(path, style)]
  const nw = (age: number) => median(lives.map(l => l.snapshots.find(x => x.age === age)?.netWorth).filter((x): x is number => x !== undefined))
  const top = lives.map(l => l.career.peakPay)
  rows.push(`| ${path}, ${style} | ${short(nw(30))} | ${short(nw(45))} | ${short(nw(65))} | ${short(median(top))} | ${Math.round(avg(lives.map(l => avg(l.snapshots.map(s => s.happiness)))))} | ${Math.round(avg(lives.map(l => avg(l.snapshots.filter(s => s.age < 60).map(s => s.stress)))))} | ${median(lives.map(l => l.age))} | ${quantile(lives.map(l => l.dead.score), 0.1)} / ${median(lives.map(l => l.dead.score))} / ${quantile(lives.map(l => l.dead.score), 0.9)} |`)
  if (style === 'saver') {
    const [label, test] = reached[path]!
    extra.push(`- ${path}: ${pct(lives.filter(test).length, N)} ${label}`)
    if (path === 'accounting') {
      const pub = lives.filter(l => (l.career.history[0] ?? l.career.job)?.careerId.startsWith('public'))
      extra.push(`- public accounting starters who made partner: ${pct(pub.filter(l => titles(l).some(t => /partner/i.test(t))).length, pub.length)}`)
    }
    if (path === 'banking') {
      const ib = lives.filter(reached.banking![1])
      extra.push(`- bankers who made managing director: ${pct(ib.filter(l => titles(l).includes('Managing director')).length, ib.length)}. Private equity: ${pct(ib.filter(l => titles(l).some(t => /private equity/i.test(t))).length, ib.length)}`)
      const best = ib.flatMap(l => l.snapshots.map(s => s.income))
      extra.push(`- best single year of pay in banking: ${short(Math.max(...best))}`)
    }
    if (path === 'medicine') for (const s of ['pediatrics', 'family', 'obgyn', 'anesthesiology', 'plastic']) extra.push(`  - ${s}: ${pct(lives.filter(l => l.edu.specialty === s && l.career.licenses.includes('physician')).length, lives.filter(reached.medicine![1]).length)} of doctors`)
    if (path === 'trade') extra.push(`- trade lives that earned the master license: ${pct(lives.filter(l => l.career.licenses.includes('master_electrician')).length, N)}. Ran their own shop: ${pct(lives.filter(l => l.career.history.some(h => h.careerId === 'electrical_contractor') || l.career.job?.careerId === 'electrical_contractor').length, N)}`)
  }
}
const TOP: Partial<Record<PathId, string>> = { aerospace: 'the top title where they work', rocketeer: 'founder of a launch company', law: 'partner, general counsel or district attorney', tech: 'CTO or distinguished engineer', nursing: 'chief nursing officer', dental: 'regional dental director', pharmacy: 'director of pharmacy', vet: 'medical director', pilot: 'chief pilot', police: 'chief of police', fire: 'fire chief', sales: 'vice president of sales', property: 'managing broker', chef: 'executive chef', engineer: 'chief engineer', mba: 'senior partner or MD', startup: '12 or more products', restaurant: 'executive chef, or 14 or more locations', cleaning: '14 or more crews', carlot: '14 or more lots', accounting: 'partner or CFO', banking: 'managing director or PE partner', medicine: 'department chief', trade: 'superintendent', teaching: 'principal', retail: 'district manager', military: 'master sergeant or colonel' }
const drives: string[] = []
const firms: string[] = []
const licensed = (l: string) => (x: Slim) => x.career.licenses.includes(l)
const ran = (id: string) => (x: Slim) => x.career.history.some(h => h.careerId === id) || x.career.job?.careerId === id
const schools: Partial<Record<PathId, [string, (l: Slim) => boolean]>> = {
  law: ['passed the bar', licensed('attorney')], nursing: ['became a nurse', licensed('nurse')], dental: ['became a dentist', licensed('dentist')], pharmacy: ['became a pharmacist', licensed('pharmacist')], vet: ['became a vet', licensed('veterinarian')], pilot: ['got the commercial license', licensed('commercial_pilot')], engineer: ['became a professional engineer', licensed('pe')],
  mba: ['worked in consulting', ran('consulting')], police: ['joined the police', ran('police')], fire: ['joined the fire department', ran('firefighter')], restaurant: ['opened a restaurant', ran('restaurant')], carlot: ['opened a used car lot', ran('used_lot')], cleaning: ['opened a cleaning business', ran('cleaning')], startup: ['started a company', ran('startup')], chef: ['worked in a kitchen', ran('chef')], tech: ['worked in software', ran('software')], sales: ['worked in sales', ran('sales')], property: ['sold real estate', ran('real_estate')],
}
for (const path of [...PATHS, ...MORE]) for (const drive of ['hard', 'steady', 'coast'] as Drive[]) {
  const lives = results[groupOf(path, 'saver', drive)]
  // Only people who actually worked in the field and lived to 50. The rest say nothing about the job.
  const fields: Record<PathId, string[]> = { aerospace: ['aerospace'], rocketeer: ['aerospace'], carlot: ['sales'], accounting: ['accounting'], banking: ['banking'], medicine: ['medicine'], trade: ['trade'], teaching: ['teaching'], retail: ['retail'], military: ['military'], law: ['law'], tech: ['tech'], nursing: ['nursing'], dental: ['dental'], pharmacy: ['pharmacy'], vet: ['vet'], pilot: ['flying'], police: ['police'], fire: ['fire'], sales: ['sales'], property: ['property'], chef: ['food'], engineer: ['engineering'], mba: ['consulting', 'finance', 'banking'], restaurant: ['food'], cleaning: ['business'], startup: ['tech'] }
  const in_ = lives.filter(l => fields[path].some(f => (l.career.exp[f] ?? 0) >= 3) && l.age >= 50)
  const mid = (f: (s: Life['snapshots'][number]) => number) => Math.round(avg(in_.map(l => avg(l.snapshots.filter(s => s.age >= 25 && s.age < 55).map(f)))))
  if (path in schools && drive === 'hard') extra.push(`- ${path}: ${pct(lives.filter(schools[path]![1]).length, lives.length)} ${schools[path]![0]}`)
  const owned = lives.filter(l => l.career.best)
  const sold = (n: number) => pct(owned.filter(l => l.career.best!.sales >= n).length, owned.length)
  if (owned.length >= 5) firms.push(`| ${path}, ${drive === 'hard' ? 'works hard' : drive === 'steady' ? 'steady' : 'coasts'} | ${owned.length} of ${lives.length} | ${median(owned.map(l => l.career.best!.places))} | ${sold(1e6)} | ${sold(1e7)} | ${sold(1e8)} |`)
  drives.push(`| ${path}, ${drive === 'hard' ? 'works hard' : drive === 'steady' ? 'steady' : 'coasts'} | ${pct(in_.filter(l => l.top).length, in_.length)} ${drive === 'hard' ? TOP[path] : ''} | ${Math.round(avg(in_.map(l => l.step)) * 100)}% | ${short(median(in_.map(l => l.career.peakPay)))} | ${mid(s => s.stress)} | ${mid(s => s.happiness)} | ${Math.round(avg(in_.map(l => l.rel)))} | ${median(in_.map(l => l.age))} |`)
}
const homes = FAMILIES.map(g => {
  const lives = results[GROUPS.indexOf(g)]
  const nw = (age: number) => median(lives.map(l => l.snapshots.find(x => x.age === age)?.netWorth).filter((x): x is number => x !== undefined))
  const kids = lives.reduce((n, l) => n + l.fam.kids, 0)
  const grown = lives.reduce((n, l) => n + l.fam.grown, 0)
  return `| ${g.path}, ${g.drive === 'hard' ? 'works hard' : 'steady'}, ${g.family === 'busy' ? 'no time at home' : 'makes time'} | ${pct(lives.filter(l => l.fam.wed).length, lives.length)} | ${pct(lives.filter(l => l.fam.ex).length, lives.filter(l => l.fam.wed).length)} | ${(kids / lives.length).toFixed(1)} | ${pct(lives.reduce((n, l) => n + l.fam.degrees, 0), grown)} | ${short(nw(45))} | ${short(nw(65))} | ${Math.round(avg(lives.map(l => avg(l.snapshots.filter(s => s.age >= 25 && s.age < 55).map(s => s.happiness)))))} | ${median(lives.map(l => l.dead.score))} |`
})
const years = all.flatMap(l => l.snapshots)
const young = all.filter(l => l.age < 40).length
const bankrupt = all.filter(l => l.money.bankruptAge !== null).length
const events: Record<string, number> = {}
for (const l of all) for (const id of l.seen) events[id] = (events[id] ?? 0) + 1
const rare = Object.entries(events).sort((a, b) => a[1] - b[1]).slice(0, 6)
const million = results[groupOf('accounting', 'saver')].map(l => l.snapshots.find(s => s.netWorth >= 1e6)?.age ?? 999)
const firstPay = GROUPS.filter(g => g.style === 'saver' && g.drive === 'hard' && !g.family).map(g => { const l = results[GROUPS.indexOf(g)]; return `${g.path} ${short(median(l.map(x => x.snapshots.find(s => s.income > 20000 && s.age >= (g.path === 'medicine' ? 26 : 19))?.income ?? 0)))}` })
const at40 = GROUPS.filter(g => g.style === 'saver' && g.drive === 'hard' && !g.family).map(g => `${g.path} ${short(median(results[GROUPS.indexOf(g)].map(x => x.snapshots.find(s => s.age === 40)?.income ?? 0)))}`)
const byAge = [30, 45, 60, 75].map(a => { const y = years.filter(s => s.age === a); return `${a}: health ${median(y.map(s => s.health))}, happiness ${median(y.map(s => s.happiness))}, stress ${median(y.map(s => s.stress))}` })
const parts = all[0].dead.parts.map((p, i) => `${p.label} ${Math.round(avg(all.map(l => l.dead.parts[i].points)))} of ${p.max}`)
const scores = all.map(l => l.dead.score)
const report = [
  '# Balance report', '', `${N.toLocaleString('en-US')} lives per row in the first table (${FEW} for the careers added in Phase 2), ${all.length.toLocaleString('en-US')} in all. Same luck for the saver and the spender in each career. Run \`npm run sim\` to rebuild this.`, '',
  'Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.', '',
  '| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...rows, '',
  '## Who reaches the top', '',
  'Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.', '',
  '| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |', '| --- | --- | --- | --- | --- | --- | --- | --- |', ...drives, '',
  '## With a family', '',
  'Everyone above stays single. These date from 24, marry, and try for two kids.', '',
  '| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |', ...homes, '',
  '## Businesses', '', 'Whole lives from birth, counting only the ones that opened a business. Sales are the best single year.', '',
  '| Plan | Opened one | Most places, middle life | $1M in sales | $10M | $100M |', '| --- | --- | --- | --- | --- | --- |', ...firms, '',
  '## How often it works out', '', ...extra, '',
  '## Checks', '',
  `- Died before 40: ${pct(young, all.length)}`, `- Went bankrupt: ${pct(bankrupt, all.length)}`, `- Were homeless at some point: ${pct(all.filter(l => l.rough).length, all.length)}`, `- Slept on a friend's couch: ${pct(all.filter(l => l.couch).length, all.length)}`, `- Were evicted: ${pct(all.filter(l => l.evicted).length, all.length)}`, `- Lines a life that name the old choice behind them: ${avg(all.map(l => l.why)).toFixed(1)}`, `- Years in a recession: ${pct(years.filter(y => y.phase === 'recession').length, years.length)}`,
  `- First full year of pay: ${firstPay.join(', ')}`, `- Income at 40: ${at40.join(', ')}`, `- A steady accountant saver passes $1 million at ${median(million)} (middle), and ${pct(million.filter(a => a <= 60).length, million.length)} get there by 60`,
  `- Middle life at ${byAge.join('. ')}`, `- Average points: ${parts.join(', ')}`,
  `- Best score: ${Math.max(...scores)}. Worst: ${Math.min(...scores)}. Over 900: ${pct(scores.filter(s => s > 900).length, scores.length)}`,
  `- Events seen at least once: ${Object.keys(events).length}. Least seen: ${rare.map(([id, n]) => `${id} (${n})`).join(', ')}`, '',
  '## Who the bots are', '',
  'Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.', '',
].join('\n')
writeFileSync(join(import.meta.dirname, N === 150 ? 'REPORT.md' : 'report-quick.md'), report)
console.log(report, `\n${((Date.now() - started) / 1000).toFixed(1)}s`)
