// Writes docs/AERO-REVIEW.md: the aerospace career on a few pages, for a real engineer to mark up. What nobody has confirmed comes first, then every ladder.
// Run: npm run aero:review
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './load'
import { AERO, EVENTS, TRACKS, careerById, cityById, type AeroEmployer } from '../src/engine/data'
import { stepsOf, type AeroStep } from '../src/engine/careers/aero'
import type { AeroKind } from '../src/engine/types'

const file = join(ROOT, 'docs/AERO-REVIEW.md')
if (existsSync(file) && /- \[x\]/i.test(readFileSync(file, 'utf8')) && !process.argv.includes('--over')) {
  console.log('docs/AERO-REVIEW.md has marks in it, so it was left alone. Move the marked copy somewhere first, or add --over.')
  process.exit(0)
}
const k = (n: number) => `$${Math.round(n / 1000)}k`
const counts: Record<string, number> = {}
/** Every line gets a short number, so a note can just say "U12 is wrong" */
const box = (letter: string, text: string) => {
  counts[letter] = (counts[letter] ?? 0) + 1
  return `- [ ] **${letter}${counts[letter]}** ${text}`
}
const nameOf = (e: AeroEmployer) => e.name || 'Rocket startup'
const types: AeroKind[] = ['space', 'defense', 'commercial', 'gov', 'startup']
const list = types.flatMap(t => AERO.employers.filter(e => e.kind === t))
const step = (s: AeroStep, i: number) => `${i + 1}. ${[s.title].flat().join(' or ')} (${k(s.pay[0])} to ${k(s.pay[2])}${s.years >= 90 ? '' : `, ${s.years} yr`})`
const about = (e: AeroEmployer) => {
  const links = [e.source, ...(e.more ?? [])].filter(s => s !== 'tuning').map((s, i) => `[${i + 1}](${s})`)
  const where = e.name ? `Cities: ${e.cities.map(c => cityById(c).name).join(', ')}.` : `Made up, all of them: ${AERO.startups.join(', ')}.`
  return [
    `### ${nameOf(e)} (${AERO.kinds[e.kind].short.toLowerCase()})`, '',
    box('L', `**Technical:** ${stepsOf(e, 'aerospace').map(step).join(' ')}`),
    box('L', `**Management:** ${stepsOf(e, 'aerospace_mgmt').map(step).join(' ')}`),
    `- ${where}${links.length ? ` Sources: ${links.join(' ')}` : ''}`, '',
  ]
}
/** What a step asks for on top of time and performance, by how many years in it comes */
function asks(): string {
  let years = 0
  return careerById('aerospace').levels.flatMap(l => {
    const from = years
    years += l.minYears
    const n = l.needs
    const words = [n?.hard ? `${n.hard.aerospace} years of Work Harder` : '', n?.aero?.judge ? `judgment ${n.aero.judge[0]}` : '', n?.stats?.reputation ? `reputation ${n.stats.reputation[0]}` : ''].filter(Boolean)
    return words.length ? [`${from} years in, ${words.join(', ')}`] : []
  }).join('; ')
}
const cards = EVENTS.filter(e => e.topic === 'aero')
const m = AERO.moves
const out = [
  '# Aerospace, for a real aerospace engineer to check', '',
  '**How to use it:** tick a box when the line is right. When it is wrong, write what is wrong next to it, or just send the number, like "L7 should end at Senior Fellow". `npm run aero:review` writes this file from the data.', '',
  'Pay is a year of base salary in 2027 dollars, low to high, before the city changes it. "yr" is the usual time on that step. The cards are not listed here. They are in `src/data/events/aero.json`.', '',
  '## Not confirmed', '',
  box('U', 'Every company: the usual years on each step are our estimate. The one exception is NASA, where GS-7 to GS-13 can go up about a grade a year without competing.'),
  box('U', 'Every company: Vice President pay is our estimate.'),
  ...list.flatMap(e => (e.unsure ?? []).map(u => box('U', `${nameOf(e)}: ${u}`))),
  box('U', `Clearance: ${AERO.clear.check}`), box('U', `Test pilot school: ${m.tps.check}`), box('U', `Astronaut: ${m.astronaut.check}`), box('U', `Internships: ${AERO.intern.check}`),
  box('U', 'Specialties: the pay difference, stress and hours are our estimates.'), '',
  '## Ladders', '', ...list.flatMap(about),
  '## How the game uses them', '',
  box('R', 'Somebody who changes companies lands on the highest step whose usual years they have covered. The count starts from the step they hold now, so a fast climber keeps the credit.'),
  box('R', 'A new graduate starts on the first step. A master’s is worth two years and a PhD five.'),
  box('R', `What a step asks for goes by the years it usually takes to get there: ${asks()}.`),
  box('R', `Management opens after ${m.lead.years} years in the field, from a senior step. Going back is always allowed, and it costs a step after ${m.bench.away} years away.`),
  box('R', `Defense needs a clearance from technical step ${AERO.kinds.defense.clear! + 1}, and from senior manager up. Nowhere else asks.`),
  box('R', 'No step anywhere asks for a PE license.'),
  box('R', `First jobs ask for a GPA: ${types.filter(t => AERO.kinds[t].gpa).map(t => `${AERO.kinds[t].short.toLowerCase()} ${AERO.kinds[t].gpa!.toFixed(1)}`).join(', ')}. Space also wants hands-on work.`), '',
  '## Specialties', '',
  ...TRACKS.filter(t => t.careers.includes('aerospace')).map(t => box('S', `**${t.name}.** ${t.blurb} ${cards.filter(e => e.when.track?.includes(t.id)).length} problems in the game.`)), '',
  '## Rare roads', '',
  box('M', `**${m.tps.name}.** ${m.tps.track} years in test and flight, a ${m.tps.gpa.toFixed(1)} GPA, health ${m.tps.health}, performance ${m.tps.perf}, age ${m.tps.age.join(' to ')}.`),
  box('M', `**Astronaut.** ${m.astronaut.years} years in the field, a master’s, a PhD or test pilot school, health ${m.astronaut.health}, performance ${m.astronaut.perf}, judgment ${m.astronaut.judge}. A class every ${m.astronaut.every} years, then ${Math.round(m.astronaut.odds * 100)} to ${Math.round(m.astronaut.best * 100)} in a hundred.`), '',
]
const lines = out.join('\n').split('\n').length
if (lines >= 200) throw new Error(`docs/AERO-REVIEW.md has to stay under 200 lines, and this is ${lines}`)
writeFileSync(file, out.join('\n'))
console.log(`docs/AERO-REVIEW.md: ${lines} lines, ${Object.values(counts).reduce((a, b) => a + b, 0)} boxes.`)
