// Writes docs/AERO-REVIEW.md: everything the aerospace career claims, one line each, for a real engineer to mark up.
// Run: npm run aero:review
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './load'
import { AERO, CLUBS, EVENTS, TRACKS, careerById, cityById } from '../src/engine/data'
import { aeroRow, aeroTitle, topStep } from '../src/engine/careers/aero'
import { randomSetup, newLife } from '../src/engine'
import { ladder } from '../src/engine/ladder'
import type { AeroKind, GameEvent } from '../src/engine/types'

const file = join(ROOT, 'docs/AERO-REVIEW.md')
if (existsSync(file) && /- \[x\]/i.test(readFileSync(file, 'utf8')) && !process.argv.includes('--over')) {
  console.log('docs/AERO-REVIEW.md has marks in it, so it was left alone. Move the marked copy somewhere first, or add --over.')
  process.exit(0)
}
const life = newLife(randomSetup(3), 3)
const k = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : `$${Math.round(n / 1000)}k`)
const counts: Record<string, number> = {}
/** Every line gets a short number, so a note can just say "T12 is wrong" */
const box = (letter: string, text: string) => `- [ ] **${letter}${(counts[letter] = (counts[letter] ?? 0) + 1)}** ${text}`
const WORDS: Record<string, string> = {
  program: 'Marigold', noun: 'vehicle', supplier: 'Garrow Forge', startup: 'Halcyre Launch', employer: 'Halcyre Launch', coworker: 'Marlowe', boss: 'Sana Whitlock', bossFirst: 'Sana', found: 'Priya', then: 'Priya', who: 'a friend', kid: 'your kid', roomie: 'your roommate',
}
const fill = (s: string) => s.replace(/\{(\w+)\}/g, (_, w: string) => WORDS[w] ?? w)
const card = (letter: string, e: GameEvent) => [
  box(letter, `**${fill(e.title)}.** ${fill(e.text)}${e.terms?.length ? ` _Explains: ${e.terms.join(', ')}._` : ''}`),
  ...(e.choices ?? []).map(c => `  - ${fill(c.label)}: ${c.outcomes.map(o => `${o.p !== undefined && c.outcomes.length > 1 ? `(${Math.round(o.p * 100)}%) ` : ''}${fill(o.text)}`).join(' ')}`),
]
const all = EVENTS.filter(e => e.id.startsWith('aero_'))
const used = new Set<string>()
const take = (list: GameEvent[]) => list.filter(e => !used.has(e.id) && used.add(e.id))
const tracks = TRACKS.filter(t => t.careers.includes('aerospace'))
const unsure = [...Object.values(AERO.kinds).map(x => [x.name, x.check]), ...AERO.employers.map(x => [x.name || 'Startups', x.check]), ['Clearance', AERO.clear.check], ['Internships', AERO.intern.check], ['Night master’s', AERO.moves.night.check], ['Test pilot school', AERO.moves.tps.check], ['Astronaut', AERO.moves.astronaut.check]].filter((x): x is [string, string] => !!x[1])
const pathName = { aerospace: 'Technical', aerospace_mgmt: 'Management' } as const
const steps = (id: string) => ladder(life, id).filter(r => r.level !== null)
const stories = [...new Set(all.flatMap(e => (e.story ? [e.story.name] : [])))]

const out = [
  '# Aerospace, for a real aerospace engineer to check', '',
  'This is everything the game says about aerospace engineering, taken straight from its data files. Nothing here is hidden from players, and nothing is meant to be a real design detail.', '',
  '**How to use it:** tick a box when the line is right. When it is wrong, leave the box empty and write what is wrong next to it, or just send the number, like "T12 should be Senior Staff" or "S4 would never happen". Skip anything you don\'t know.', '',
  'A few things to know first:', '',
  '- Pay is a year of base salary in 2027 dollars, before the city changes it a little. The range is low to high.',
  '- Companies and agencies are real. Suppliers and rocket startups are made up, because only made-up ones are ever allowed to cut a corner or lose a vehicle.',
  '- The names Marigold, Marlowe, Sana and Priya are only fillers. The game puts in its own.',
  '- "Judgment" is the game\'s score for how often your calls turn out right.', '',
  '## What we are least sure about', '',
  ...unsure.map(([w, t]) => box('U', `${w}: ${t}`)), '',
  '## Employers, titles and pay', '',
  ...(Object.keys(AERO.kinds) as AeroKind[]).flatMap(kind => {
    const d = AERO.kinds[kind]
    return [
      `### ${d.name}`, '', box('K', `${d.blurb} Hours: ${d.hours ? `${d.hours > 0 ? '+' : ''}${d.hours} a week against the field` : 'about average'}. ${d.clear !== null ? `A clearance is needed from step ${d.clear + 1} up. ` : ''}${d.gpa ? `New graduates need about a ${d.gpa.toFixed(1)}. ` : ''}${d.hands ? 'New graduates need hands-on work like a rocket team or an internship. ' : ''}Years per stage: ${AERO.stages.slice(0, 5).map((s, i) => `${s.name.toLowerCase()} ${d.pace[i]}`).join(', ')}.`), '',
      ...AERO.employers.filter(e => e.kind === kind).flatMap(e => {
        const name = e.name || AERO.startups[0]
        return [
          `**${e.name || `Rocket startups (all made up: ${AERO.startups.join(', ')})`}**`, '',
          box('C', `Cities in the game: ${e.cities.map(c => (e.centers ? `${cityById(c).name} (${e.centers[c]})` : cityById(c).name)).join(', ')}.${e.stock ? ' Part of the pay is stock.' : ''}`),
          ...(['aerospace', 'aerospace_mgmt'] as const).flatMap(path => Array.from({ length: topStep(e, path) + 1 }, (_, i) => { const r = aeroRow(life, path, i, name); return box('T', `${pathName[path]} ${i + 1}: ${aeroTitle(life, path, i, name)}${path === 'aerospace_mgmt' && i === 3 ? ' (or the program side of the same step)' : ''}, ${k(r[0])} to ${k(r[2])}`) })), '',
        ]
      }),
    ]
  }),
  '### What titles mean from one place to the next', '', ...[AERO.meaning.principal, AERO.meaning.senior].map(t => box('M', t)), '',
  '## Moving up', '', 'The same list of requirements applies everywhere. The titles above go with the steps.', '',
  ...(['aerospace', 'aerospace_mgmt'] as const).flatMap(id => [`### ${pathName[id]}`, '', ...steps(id).map(r => box('L', `${r.title}: ${r.years}. ${r.rules.length ? `${r.rules.join('. ')}.` : 'A bachelor’s in the right major.'}`)), '']),
  box('L', `Moving to management: ${AERO.moves.lead.detail} From ${AERO.moves.lead.years} years in. Coming back: ${AERO.moves.bench.detail}`),
  box('L', 'No PE license anywhere on this path.'), '',
  '## Ways out', '',
  ...(['aero_consulting', 'space_startup', 'professor'] as const).map(id => box('X', `${careerById(id).name}: ${careerById(id).levels.map(l => `${l.title}, ${k(l.pay[0])} to ${k(l.pay[2])}`).join('; ')}.`)),
  box('X', `Test pilot school: ${AERO.moves.tps.detail} Needs ${AERO.moves.tps.track} years in test, a ${AERO.moves.tps.gpa.toFixed(1)} and good health, ages ${AERO.moves.tps.age.join(' to ')}.`),
  box('X', `Astronaut: ${AERO.moves.astronaut.detail} Needs a master’s, a PhD or test pilot school, ${AERO.moves.astronaut.years} years in the field and good health, ages ${AERO.moves.astronaut.age.join(' to ')}.`),
  box('X', 'FAA, NASA and JPL are employers like any other, so you can move there from anywhere on the ladder.'), '',
  '## School', '',
  box('H', `Majors that get in: ${AERO.majors.map(m => m.replace(/_/g, ' ')).join(', ')}.`),
  ...AERO.schools.list.map(s => box('H', `${s.name} is known for ${s.words}.`)),
  ...CLUBS.filter(c => c.needs?.major).map(c => box('H', `${c.name}: ${c.detail} ${c.hours} hours a week.`)),
  box('H', `Aerospace internship: a ${AERO.intern.gpa.toFixed(1)} and some people who know you. Pays about ${k(AERO.intern.pay)} for the summer.`),
  box('H', `Co-op: half a year at a time at one employer, a ${AERO.intern.coopGpa.toFixed(1)}, about ${k(AERO.intern.coopPay)} a year, and you graduate later.`),
  box('H', 'A master’s or PhD is optional. It helps most in research, controls and hypersonics.'), '',
  '## Security clearance', '',
  ...[
    AERO.clear.note, 'You can do unclassified work while you wait, and it holds your performance back a little.', `Debt gets a question once cards and personal loans pass ${AERO.clear.debt * 100}% of a year’s pay.`, `Credit under ${AERO.clear.credit}, a bankruptcy in the last ${AERO.clear.broke} years or an arrest slows it down or sinks it.`,
    `Lying on the form is caught about ${Math.round(AERO.clear.odds.caught * 100)}% of the time, and bars you for ${AERO.clear.lieBar} years.`, `It lapses about ${AERO.clear.lapse} years after you leave the work.`, 'New debt while you hold one can put it back under review.',
  ].map(t => box('R', t)), '',
  '## How a program runs', '',
  ...AERO.stages.map(s => box('G', `${s.name}: ${s.plain}${s.gate ? ` It ends with ${s.gate.startsWith('{') ? (s.id === 'build' ? 'a static test, a first engine run, a first hot fire or thermal vacuum' : 'first flight or launch day') : s.gate}.` : ''}`)), '',
  '## Specialties', '',
  ...tracks.map(t => box('S', `**${t.name}.** ${t.blurb} Pay ${t.pay === 1 ? 'about the same' : `${t.pay > 1 ? '+' : ''}${Math.round((t.pay - 1) * 100)}%`}, ${t.hours ? `${t.hours > 0 ? '+' : ''}${t.hours} hours a week` : 'normal hours'}, stress ${t.stress ? `${t.stress > 0 ? '+' : ''}${t.stress}` : 'normal'}. Easy to move to: ${t.near.map(n => TRACKS.find(x => x.id === n)?.name ?? n).join(', ')}.${t.exits.length ? ` Leads to: ${t.exits.map(x => `${careerById(x.to).levels[x.level]?.title ?? x.to} (${x.why.charAt(0).toLowerCase() + x.why.slice(1)})`).join('; ')}.` : ''}`)), '',
  '## Problems, by specialty', '', 'Each one is a card in the game. The lines under it are the choices and what comes of them.', '',
  ...tracks.flatMap(t => [`### ${t.name}`, '', ...take(all.filter(e => e.when.track?.includes(t.id) && !e.story)).flatMap(e => card('P', e)), '']),
  '## Big moments', '', ...take(all.filter(e => (e.when.aero?.gate || /fishbone|anomaly|fail_|canceled|stop_work|proposal/.test(e.id)) && !e.story)).flatMap(e => card('B', e)), '',
  '## Stories that run for years', '', ...stories.flatMap(s => [`### ${s}`, '', ...take(all.filter(e => e.story?.name === s).sort((a, b) => a.story!.part - b.story!.part)).flatMap(e => card('Y', e)), '']),
  '## Student moments', '', ...take(all.filter(e => e.topic === 'school')).flatMap(e => card('D', e)), '',
  '## Everything else that can come up', '', ...take(all).flatMap(e => card('E', e)), '',
  '## Words, and how we explain them', '', ...[...AERO.terms].sort((a, b) => a.word.localeCompare(b.word)).map(t => box('W', `**${t.word}**: ${t.plain}`)), '',
  '## What is missing?', '', 'The thing every aerospace engineer deals with that is not on this list:', '', '- [ ] ', '- [ ] ', '- [ ] ', '',
]
writeFileSync(file, out.join('\n'))
console.log(`docs/AERO-REVIEW.md: ${Object.entries(counts).map(([a, n]) => `${a} ${n}`).join(', ')}. Cards ${used.size} of ${all.length}.`)
