import { emptyClaims } from './claims'
import { apart, stakes } from './stakes'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { coachFile, aeroFile, purseFile, prosFile, sportsFile, socialFile, guideFile, heirsFile, firmsFile, formsFile, staffFile, contactsFile, chainsFile, locksFile, partnersFile, equityFile, worldFile, carPhotosFile, platesFile, newsFile, phrasesFile, activitiesFile, carArtFile, homeArtFile, paintsFile, collegesFile, namesFile, carsFile, catalogFile, dealersFile, citiesFile, clubsFile, habitsFile, tracksFile, rentalsFile, hoodsFile, effortGroup, familyFile, happenFile, loveFile, meetFile, internshipsFile, resumeFile, interviewsFile, economyFile, eventFile, homesFile, jobsFile, majorsFile, pathsFile, resultsFile, taxesFile, walkSources } from './schema'

export const ROOT = join(import.meta.dirname, '..')
const DATA = join(ROOT, 'src/data')
const walk = (dir: string): string[] => readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : f.endsWith('.json') ? [join(dir, f)] : []))
export const dataFiles = () => walk(DATA).map(path => ({ name: relative(DATA, path), json: JSON.parse(readFileSync(path, 'utf8')) as Record<string, any> }))

export function checkAll(): { errors: string[]; notes: { file: string; path: string; source: string; check: string }[]; counts: Record<string, number> } {
  const errors: string[] = []
  const notes: { file: string; path: string; source: string; check: string }[] = []
  const files = Object.fromEntries(dataFiles().map(f => [f.name, f.json]))
  const shape = (name: string, schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown) => {
    const r = schema.safeParse(value)
    if (!r.success) for (const i of r.error!.issues.slice(0, 20)) errors.push(`${name}: ${i.path.join('.')} ${i.message}`)
  }
  for (const [name, json] of Object.entries(files)) {
    const walked = walkSources(name, json)
    errors.push(...walked.missing.map(m => `${m} has a number with no source`))
    notes.push(...walked.notes.map(n => ({ file: name, ...n })))
    if (JSON.stringify(json).includes('\u2014')) errors.push(`${name}: uses an em dash`)
  }
  shape('jobs.json', jobsFile, files['jobs.json'])
  for (const [id, group] of Object.entries(files['jobs.json'].efforts)) if (id !== 'source' && id !== 'check') shape(`jobs.json efforts.${id}`, effortGroup, group)
  shape('cars.json', carsFile, files['cars.json'])
  shape('catalog.json', catalogFile, files['catalog.json'])
  shape('dealers.json', dealersFile, files['dealers.json'])
  shape('homes.json', homesFile, files['homes.json'])
  const h = files['homes.json']
  for (const t of h.types) {
    if (!h.areas[t.area]) errors.push(`homes.json ${t.id}: unknown area ${t.area}`)
    if (!h.stories[t.id]?.length) errors.push(`homes.json ${t.id}: no stories`)
  }
  // Every kind of home can be drawn four ways, and every part of the country has something for each agent to sell
  shape('homeart.json', homeArtFile, files['homeart.json'])
  const drawnHomes = files['homeart.json']
  const regions = new Set(Object.values(h.regions) as string[])
  for (const c of files['cities.json'].cities) if (!drawnHomes.regions[h.regions[c.id]]) errors.push(`homes.json: no region for ${c.id}`)
  for (const t of h.types) {
    if (!drawnHomes.homes[t.art]) errors.push(`homeart.json: nothing drawn for ${t.id}`)
    for (const c of t.colors) if (!drawnHomes.palettes[c]) errors.push(`homeart.json: no palette ${c} for ${t.id}`)
    for (const r of t.where ?? []) if (!regions.has(r)) errors.push(`homes.json ${t.id}: unknown region ${r}`)
  }
  for (const a of h.agents) for (const s of a.stock) for (const r of regions) if (!s.types.some((id: string) => { const t = h.types.find((x: any) => x.id === id); return t && (!t.where || t.where.includes(r)) })) errors.push(`homes.json ${a.id}: nothing to sell in ${r} out of ${s.types.join(', ')}`)
  for (const a of h.agents) {
    const n = a.stock.reduce((x: number, s: any) => x + s.n, 0)
    if (n < 8 || n > 15) errors.push(`homes.json ${a.id}: lists ${n} homes, needs 8 to 15`)
    if (!files['names.json'].realEstate[a.id]) errors.push(`names.json: no name for the ${a.id} agent`)
    for (const t of a.stock.flatMap((s: any) => s.types)) if (!h.types.some((x: any) => x.id === t)) errors.push(`homes.json ${a.id}: unknown home type ${t}`)
  }
  const rows = files['catalog.json'].models as any[]
  if (new Set(rows.map(r => r.id)).size !== rows.length) errors.push('catalog.json: two cars share an id')
  for (const r of rows) {
    if (!Object.keys(r.used).length && !r.trims.some((t: any) => t.msrp)) errors.push(`catalog.json ${r.id}: no price at all`)
    for (const y of Object.keys(r.used)) if (Number(y) < r.years[0] || Number(y) > r.years[1]) errors.push(`catalog.json ${r.id}: priced in ${y}, when it was not made`)
  }
  // Every car has its own drawing and a list of factory paints
  shape('paints.json', paintsFile, files['paints.json'])
  shape('carart.json', carArtFile, files['carart.json'])
  const drawn = files['carart.json']
  const rowIds = new Set(rows.map(r => r.id))
  for (const r of rows) {
    if (!drawn.models[r.id]) errors.push(`carart.json: ${r.id} has no drawing`)
    else {
      const [first] = drawn.models[r.id]
      const last = drawn.models[r.id].at(-1)
      if (!first.b) errors.push(`carart.json ${r.id}: the first shape needs a base`)
      if (last.to && last.to < r.years[1]) errors.push(`carart.json ${r.id}: nothing drawn after ${last.to}`)
    }
    if (!files['paints.json'].makes[r.make]) errors.push(`paints.json: no paints for ${r.make}`)
  }
  for (const [id, list] of Object.entries(drawn.models) as [string, any[]][]) {
    if (!rowIds.has(id)) errors.push(`carart.json: ${id} is not in the catalog`)
    for (const g of list) if (g.b && !drawn.bases[g.b]) errors.push(`carart.json ${id}: unknown base ${g.b}`)
  }
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'base'
  for (const key of Object.keys(drawn.trims)) if (!rows.find(r => r.id === key.split('/')[0])?.trims.some((t: any) => slug(t.name) === key.split('/')[1])) errors.push(`carart.json: ${key} is not a trim`)
  shape('news.json', newsFile, files['news.json'])
  shape('firms.json', firmsFile, files['firms.json'])
  shape('forms.json', formsFile, files['forms.json'])
  shape('contacts.json', contactsFile, files['contacts.json'])
  shape('chains.json', chainsFile, files['chains.json'])
  shape('locks.json', locksFile, files['locks.json'])
  for (const d of [...files['jobs.json'].careers, ...files['jobs.json'].special]) {
    const chain = files['chains.json'].careers[d.id]
    if (d.selfEmployed) continue
    if (!chain) { errors.push(`chains.json: nobody is above ${d.id}`); continue }
    // Whatever level you are on, somebody has to outrank you
    d.levels.forEach((_: unknown, l: number) => { if (!chain.rungs.some((r: any) => !r.rare && r.of >= l && (r.from ?? 0) <= l)) errors.push(`chains.json ${d.id}: nobody is above level ${l}`) })
    for (const r of chain.rungs) if (r.t && !r.why) errors.push(`chains.json ${d.id}: say why ${JSON.stringify(r.t)} is not a step on the ladder`)
    for (const r of chain.rungs) if (!r.c && !r.t && r.of >= r.l) errors.push(`chains.json ${d.id}: level ${r.l} can't be the boss of level ${r.of}`)
  }
  shape('world.json', worldFile, files['world.json'])
  for (const [id, pool] of Object.entries(files['world.json'].rivals)) if (!files['names.json'].employers[pool as string]) errors.push(`world.json ${id}: no list of companies called ${pool}`)
  shape('equity.json', equityFile, files['equity.json'])
  shape('partners.json', partnersFile, files['partners.json'])
  shape('staff.json', staffFile, files['staff.json'])
  const ladders = files['jobs.json'].careers
  for (const id of Object.keys(files['firms.json'].kinds)) {
    const kind = files['staff.json'].kinds[id]
    if (!kind) errors.push(`staff.json: ${id} has no ladder`)
    else for (const r of kind.rungs) if (r.c ? !ladders.find((c: any) => c.id === r.c[0])?.levels[r.c[1]]?.pay[1] : !r.pay) errors.push(`staff.json ${id}: ${r.t} has no pay`)
  }
  for (const id of Object.keys(files['firms.json'].kinds)) if (files['forms.json'].risks.filter((r: any) => r.kinds.includes(id)).length !== 1) errors.push(`forms.json: ${id} needs one risk row`)
  const firms = files['firms.json']
  const owned = files['jobs.json'].careers.filter((c: any) => c.selfEmployed)
  for (const c of owned) {
    const kind = firms.kinds[c.id]
    if (!kind) errors.push(`firms.json: ${c.id} has no row`)
    else if ((kind.at ?? firms.at).length < c.levels.length) errors.push(`firms.json ${c.id}: every title needs a size`)
    if (kind && kind.goods + kind.other + kind.margin > 0.97) errors.push(`firms.json ${c.id}: nothing is left to pay the staff`)
  }
  const shelved = firms.shelves.flatMap((s: any) => s.kinds)
  for (const id of Object.keys(firms.kinds)) if (shelved.filter((x: string) => x === id).length !== 1) errors.push(`firms.json: ${id} has to be on one shelf`)
  for (const id of Object.keys(firms.kinds)) if (!owned.some((c: any) => c.id === id)) errors.push(`firms.json: ${id} is not a business in jobs.json`)
  shape('heirs.json', heirsFile, files['heirs.json'])
  for (const [job, major] of Object.entries(files['heirs.json'].majors as Record<string, string>)) {
    if (job !== 'other' && !files['jobs.json'].careers.some((c: any) => c.id === job)) errors.push(`heirs.json: ${job} is not a career`)
    if (!files['majors.json'].majors.some((m: any) => m.id === major)) errors.push(`heirs.json: ${major} is not a major`)
  }
  // Plates and challenges only ask about facts the game works out, and no two plates say the same thing
  shape('guide.json', guideFile, files['guide.json'])
  shape('plates.json', platesFile, files['plates.json'])
  const stamped = new Set<string>()
  for (const p of files['plates.json'].plates) {
    if (!files['plates.json'].groups[p.group]) errors.push(`plates.json ${p.id}: no group ${p.group}`)
    if (stamped.has(p.plate) || stamped.has(p.id)) errors.push(`plates.json ${p.id}: used twice`)
    stamped.add(p.plate).add(p.id)
  }
  for (const p of [...files['plates.json'].plates, ...files['plates.json'].challenges]) for (const r of p.rules) if (!files['plates.json'].facts[r.fact]) errors.push(`plates.json ${p.id}: no fact ${r.fact}`)
  // Every photo has a picture, a known car and a paint that car came in
  shape('carphotos.json', carPhotosFile, files['carphotos.json'])
  const paintIds = new Set([...files['cars.json'].colors, ...Object.values(files['paints.json'].makes).flat(), ...Object.values(files['paints.json'].models).flat()].map((p: any) => p.id))
  const pics = new Set<string>()
  for (const p of files['carphotos.json'].photos) {
    const pic = p.pic ?? `${p.car}-${p.to ?? 'now'}`
    if (!rowIds.has(p.car)) errors.push(`carphotos.json: ${p.car} is not in the catalog`)
    if (!paintIds.has(p.paint)) errors.push(`carphotos.json ${pic}: unknown paint ${p.paint}`)
    if (pics.has(pic)) errors.push(`carphotos.json: ${pic} is listed twice`)
    pics.add(pic)
    if (!existsSync(join(ROOT, 'public/cars', `${pic}.webp`))) errors.push(`carphotos.json ${pic}: no picture in public/cars`)
  }
  for (const id of Object.keys(files['paints.json'].models)) if (!rowIds.has(id)) errors.push(`paints.json: ${id} is not in the catalog`)
  for (const d of files['dealers.json'].dealers) {
    const n = d.stock.reduce((a: number, s: any) => a + s.n, 0)
    if (n < 9 || n > 15) errors.push(`dealers.json ${d.id}: stocks ${n} cars, needs 9 to 15`)
    if (!files['names.json'].carDealers[d.id]) errors.push(`names.json: no name for the ${d.id} dealer`)
  }
  for (const list of Object.values(files['family.json'].firstCar.cars) as string[][]) for (const id of list) if (!rows.some(r => r.id === id.split('/')[0])) errors.push(`family.json: unknown first car ${id}`)
  shape('majors.json', majorsFile, files['majors.json'])
  shape('cities.json', citiesFile, files['cities.json'])
  shape('taxes.json', taxesFile, files['taxes.json'])
  shape('family.json', familyFile, files['family.json'])
  shape('happen.json', happenFile, files['happen.json'])
  shape('love.json', loveFile, files['love.json'])
  shape('meet.json', meetFile, files['meet.json'])
  {
    const m = files['meet.json'], traits = new Set(files['love.json'].traits.map((t: any) => t.id)), places = new Set(m.places.map((p: any) => p.id)), used = new Set<string>()
    for (const t of traits) if (!m.lines[t as string]) errors.push(`meet.json: no lines for ${t}`)
    for (const s of m.scenes) {
      if (used.has(s.id)) errors.push(`meet.json: ${s.id} is there twice`)
      used.add(s.id)
      if (!places.has(m.put[s.place] ?? s.place)) errors.push(`meet.json ${s.id}: unknown place ${s.place}`)
      for (const t of [...s.who, ...s.choices.flatMap((c: any) => c.likes ?? [])]) if (!traits.has(t)) errors.push(`meet.json ${s.id}: unknown personality ${t}`)
      if (!s.choices.some((c: any) => c.as === 'ask')) errors.push(`meet.json ${s.id}: nobody can ask`)
      for (const c of s.choices) if ((c.as === 'ask') !== !!(c.likes && c.no)) errors.push(`meet.json ${s.id}: "${c.label}" needs likes and no when it asks, and neither when it does not`)
      const words = JSON.stringify(s)
      if (/\{friend\}/.test(words) && !s.when.hasFriend) errors.push(`meet.json ${s.id}: names a friend without hasFriend`)
      if (/\{employer\}/.test(words) && !s.when.employed) errors.push(`meet.json ${s.id}: names an employer without employed`)
      for (const [, w] of words.matchAll(/\{(\w+)\}/g)) if (!/^(name|first|friend|employer|city|they|them|their)$/i.test(w)) errors.push(`meet.json ${s.id}: unknown word {${w}}`)
    }
  }
  shape('internships.json', internshipsFile, files['internships.json'])
  shape('resume.json', resumeFile, files['resume.json'])
  {
    const careers = new Set(files['jobs.json'].careers.map((c: any) => c.id)), majors = files['majors.json'].majors.map((m: any) => m.id), pools = new Set([...Object.keys(files['names.json'].employers), 'aero', 'university']), towns = new Set(files['cities.json'].cities.map((c: any) => c.id))
    for (const id of careers) if (!files['resume.json'].jobs[id as string]) errors.push(`resume.json: no line for ${id}`)
    for (const p of files['paths.json'].partTime.list) if (!files['resume.json'].parts[p.id]) errors.push(`resume.json: no line for the ${p.id} job`)
    const list = files['internships.json'].list
    for (const t of list) {
      for (const id of t.helps) if (!careers.has(id)) errors.push(`internships.json ${t.id}: unknown career ${id}`)
      for (const m of [...t.majors, ...t.near]) if (!majors.includes(m)) errors.push(`internships.json ${t.id}: unknown major ${m}`)
      for (const c of t.cities ?? []) if (!towns.has(c)) errors.push(`internships.json ${t.id}: unknown city ${c}`)
      if (!pools.has(t.pool)) errors.push(`internships.json ${t.id}: unknown employers ${t.pool}`)
      if (!t.majors.length && !t.open) errors.push(`internships.json ${t.id}: fits nobody`)
    }
    for (const m of majors) if (list.filter((t: any) => t.majors.includes(m)).length < 2) errors.push(`internships.json: ${m} needs two of its own`)
  }
  shape('interviews.json', interviewsFile, files['interviews.json'])
  {
    const f = files['interviews.json'], asked = new Set<string>()
    const careers = files['jobs.json'].careers.filter((c: any) => !c.selfEmployed && c.group !== 'playing' && c.group !== 'field')
    for (const c of careers) { const list = f.field[f.use[c.id] ?? f.use[c.group]]; if (!list || list.length < 15) errors.push(`interviews.json: ${c.id} needs 15 questions`) }
    for (const m of files['majors.json'].majors) if (m.work && !f.field[m.id]) errors.push(`interviews.json: no questions for ${m.id}`)
    for (const list of [f.easy, f.hard, ...Object.values(f.field)] as string[][][]) for (const [q, right, ...rest] of list) {
      if (asked.has(q)) errors.push(`interviews.json: "${q}" is there twice`)
      asked.add(q)
      if (new Set([right, rest[0], rest[1]]).size < 3) errors.push(`interviews.json: "${q}" has the same answer twice`)
      if (right.length > Math.max(rest[0].length, rest[1].length)) errors.push(`interviews.json: "${q}" gives itself away, the right answer is the longest`)
    }
  }
  shape('phrases.json', phrasesFile, files['phrases.json'])
  shape('economy.json', economyFile, files['economy.json'])
  const trends = new Set<string>(files['economy.json'].trends.map((t: any) => t.id))
  for (const t of files['economy.json'].trends) {
    for (const g of Object.keys(t.groups)) if (!files['jobs.json'].groups[g]) errors.push(`economy.json ${t.id}: no field called ${g}`)
    for (const n of Object.keys(t.next ?? {})) if (!trends.has(n)) errors.push(`economy.json ${t.id}: no trend called ${n}`)
  }
  shape('clubs.json', clubsFile, files['clubs.json'])
  shape('social.json', socialFile, files['social.json'])
  shape('sports.json', sportsFile, files['sports.json'])
  shape('pros.json', prosFile, files['pros.json'])
  shape('purse.json', purseFile, files['purse.json'])
  for (const [id, l] of Object.entries(files['pros.json'].leagues) as [string, any][]) {
    if (new Set(files['pros.json'].teams[id]).size !== l.per) errors.push(`pros.json ${id}: needs ${l.per} teams, and no team twice`)
    for (const p of files['sports.json'].sports[l.sport].positions) if (!files['pros.json'].prime[p.id]) errors.push(`pros.json: no prime years for ${p.id}`)
    if (!files['jobs.json'].special.some((c: any) => c.id === `pro_${l.sport}`)) errors.push(`jobs.json: no pro ${l.sport} career`)
  }
  const teams = files['sports.json'].colleges.list as any[]
  if (new Set(teams.map(c => c.name)).size !== teams.length) errors.push('sports.json: a college is listed twice')
  for (const sport of ['football', 'men', 'women']) for (const tier of [1, 2, 3, 4, 5]) if (teams.filter(c => c[sport] === tier).length < 4) errors.push(`sports.json: needs four ${sport} teams at tier ${tier}`)
  shape('rentals.json', rentalsFile, files['rentals.json'])
  shape('hoods.json', hoodsFile, files['hoods.json'])
  // Every city you can live in has real neighborhoods, a fair spread of them, and somewhere for each kind of home it sells
  const near = files['hoods.json']
  for (const c of files['cities.json'].cities) {
    if (c.old) continue
    const here = near.cities[c.id]
    if (!here) { errors.push(`hoods.json: no neighborhoods for ${c.id}`); continue }
    const count = (t: string) => here.hoods.filter((x: any) => x.tier === t).length
    if (count('cheap') < 2 || count('middle') < 3 || count('middle') > 4 || count('high') < 2 || count('high') > 3) errors.push(`hoods.json ${c.id}: needs 2 or more cheap, 3 or 4 middle and 2 or 3 expensive`)
    if (new Set(here.hoods.map((x: any) => x.name)).size !== here.hoods.length) errors.push(`hoods.json ${c.id}: a name comes up twice`)
    for (const x of here.hoods) for (const k of x.kinds) if (!near.kinds[k]) errors.push(`hoods.json ${c.id} ${x.id}: unknown kind ${k}`)
    const built = new Set(here.hoods.flatMap((x: any) => x.kinds.flatMap((k: string) => near.kinds[k]?.types ?? [])))
    for (const t of h.types) if (['modest', 'nice', 'lux', 'ultra'].includes(t.area) && !['mobile', 'tiny'].includes(t.id) && (!t.where || t.where.includes(h.regions[c.id])) && !built.has(t.id)) errors.push(`hoods.json ${c.id}: nowhere to put a ${t.id}`)
  }
  for (const [id, k] of Object.entries(near.kinds as Record<string, { types: string[] }>)) for (const t of k.types) if (!h.types.some((x: any) => x.id === t)) errors.push(`hoods.json kinds.${id}: unknown home type ${t}`)
  shape('habits.json', habitsFile, files['habits.json'])
  shape('tracks.json', tracksFile, files['tracks.json'])
  shape('activities.json', activitiesFile, files['activities.json'])
  shape('results.json', resultsFile, files['results.json'])
  shape('names.json', namesFile, files['names.json'])
  shape('colleges.json', collegesFile, files['colleges.json'])
  const names = files['names.json']
  // Anyone who does something wrong has to be made up
  const taken = new Set([...Object.values(names.employers).flat(), ...Object.values(names.local).flatMap((l: any) => [...l.hospital, ...l.corporate, ...(l.pro_team ?? [])]), ...names.schools.ivy, ...Object.values(files['pros.json'].teams).flat(), ...names.schools.private, ...Object.values(names.carDealers), ...Object.values(names.realEstate)] as string[])
  for (const n of [...names.fictional, ...names.fictionalHospitals]) if (taken.has(n)) errors.push(`names.json: ${n} is real and cannot be in a wrongdoing list`)
  for (const s of files['colleges.json'].list) for (const k of s.known) for (const m of files['colleges.json'].fields[k] ?? [null]) if (!files['majors.json'].majors.some((x: any) => x.id === m)) errors.push(`colleges.json ${s.name}: ${k} is not a field with majors`)
  for (const d of files['dealers.json'].dealers) if (d.id !== 'private' && d.hides) errors.push(`dealers.json ${d.id}: a named dealer never hides anything`)
  // Aerospace: every employer is somewhere you can live, has something to build, and only made-up companies do wrong
  shape('coaching.json', coachFile, files['coaching.json'])
  for (const p of files['sports.json'].sports.football.positions) if (!files['coaching.json'].paths.football[p.id]) errors.push(`coaching.json: nothing to coach after playing ${p.id}`)
  for (const p of files['sports.json'].sports.basketball.positions) if (!files['coaching.json'].paths.basketball[files['coaching.json'].focus[p.id]]) errors.push(`coaching.json: nothing to coach after playing ${p.id}`)
  shape('aero.json', aeroFile, files['aero.json'])
  const aero = files['aero.json']
  const reach = new Set(files['cities.json'].cities.filter((c: any) => !c.old).map((c: any) => c.id))
  for (const e of aero.employers) {
    for (const c of e.cities) if (!reach.has(c)) errors.push(`aero.json ${e.id}: ${c} is not a city you can live in`)
    for (const t of e.types) if (!(aero.what[e.id] ?? aero.what[e.kind])[t]?.length) errors.push(`aero.json ${e.id}: nothing to build called ${t}`)
  }
  for (const n of aero.suppliers) if (taken.has(n) || aero.employers.some((e: any) => e.name === n)) errors.push(`aero.json: ${n} is real and cannot be made up`)
  if (new Set(aero.terms.map((t: any) => t.word)).size !== aero.terms.length) errors.push('aero.json: a term is explained twice')
  // Ten cities to live in, two per cost tier, each with its state's taxes and schools
  const pick = files['cities.json'].cities.filter((c: any) => !c.old)
  for (const level of Object.keys(files['cities.json'].levels)) if (pick.filter((c: any) => c.level === level && !c.jobOnly).length < 2) errors.push(`cities.json: needs at least two ${level} cities`)
  for (const c of pick) {
    if (!files['taxes.json'].states[c.state]) errors.push(`taxes.json: no state tax for ${c.state}`)
    if (!names.schools.community[c.state] || !names.schools.stateMedical[c.state]) errors.push(`names.json: no community college or medical school for ${c.state}`)
    if (!names.local[c.id]) errors.push(`names.json: no local employers for ${c.id}`)
    const mine = files['colleges.json'].list.filter((x: any) => x.state === c.state)
    if (mine.length < 2 || !mine.some((x: any) => x.tier === 1)) errors.push(`colleges.json: ${c.state} needs two schools, one of them open to B students`)
  }
  const events = Object.entries(files).filter(([n]) => n.startsWith('events')).flatMap(([n, json]) => {
    shape(n, eventFile, json)
    return json.events as any[]
  })

  // Names that point at other names have to exist
  const ids = (list: { id: string }[]) => new Set(list.map(x => x.id))
  const careers = files['jobs.json'].careers as any[]
  const careerIds = ids([...careers, ...files['jobs.json'].special])
  const groups = new Set([...careers, ...files['jobs.json'].special].map((c: any) => c.group))
  const majors = ids(files['majors.json'].majors)
  const cities = ids(files['cities.json'].cities)
  // Aerospace and university employers have their own lists
  const employers: Record<string, unknown> = { ...files['names.json'].employers, university: files['colleges.json'].list, ...Object.fromEntries(Object.keys(aero.kinds).map(k => [`aero_${k}`, aero.employers.filter((e: any) => e.kind === k)])) }
  const clubs = ids(files['clubs.json'].clubs)
  const crowds = ids(files['social.json'].crowds)
  const eventIds = ids(events)
  if (eventIds.size !== events.length) errors.push('events: two events share an id')
  const tracks = files['tracks.json'].tracks as any[]
  const trackIds = ids(tracks)
  const checkCond = (where: string, c: any) => {
    for (const g of c?.group ?? []) if (!groups.has(g)) errors.push(`${where}: unknown career group ${g}`)
    for (const g of c?.career ?? []) if (!careerIds.has(g)) errors.push(`${where}: unknown career ${g}`)
    for (const g of c?.major ?? []) if (!majors.has(g)) errors.push(`${where}: unknown major ${g}`)
    for (const g of c?.club ?? []) if (!clubs.has(g)) errors.push(`${where}: unknown club ${g}`)
    for (const g of c?.crowd ?? []) if (!crowds.has(g)) errors.push(`${where}: unknown crowd ${g}`)
    for (const g of [...Object.keys(c?.exp ?? {}), ...Object.keys(c?.hard ?? {})]) if (!groups.has(g)) errors.push(`${where}: unknown experience ${g}`)
    for (const l of [...(c?.license ?? []), ...(c?.notLicense ?? [])]) if (!files['jobs.json'].licenses[l]) errors.push(`${where}: unknown license ${l}`)
    for (const t of [...(c?.track ?? []), ...Object.keys(c?.trackYears ?? {})]) if (!trackIds.has(t)) errors.push(`${where}: unknown specialty ${t}`)
    for (const p of c?.degree ?? []) if (!files['schools.json'].graduate.some((x: any) => x.id === p)) errors.push(`${where}: unknown program ${p}`)
  }
  for (const c of files['clubs.json'].clubs) checkCond(`clubs.json ${c.id}`, c.needs)
  for (const c of files['social.json'].crowds) checkCond(`social.json ${c.id}`, c.needs)
  // A school moment is drawn on its own, so it has to say which kind of school it belongs to
  for (const e of events) {
    if (e.topic === 'pro' && !e.when.play && !e.scheduled) errors.push(`event ${e.id}: a pro moment has to say when with play`)
    if (e.topic === 'team' && !e.when.team && !e.when.teamAt && !e.scheduled) errors.push(`event ${e.id}: a team moment needs a team or where it plays`)
    if (e.topic === 'school' && !e.when.stage && !e.when.campus) errors.push(`event ${e.id}: a school moment needs a stage or a campus year`)
    for (const c of e.choices ?? [e]) for (const o of c.outcomes) if (o.fx?.club && !clubs.has(o.fx.club)) errors.push(`event ${e.id}: unknown club ${o.fx.club}`)
  }
  for (const t of tracks) {
    const at = `tracks.json ${t.id}`
    checkCond(at, { ...t.needs, career: t.careers, license: [...(t.needs.license ?? []), ...(t.boost?.license ? [t.boost.license] : [])], degree: t.boost?.degree ? [t.boost.degree] : [] })
    if (!files['tracks.json'].families.some((f: any) => f.id === t.family)) errors.push(`${at}: unknown family ${t.family}`)
    for (const n of t.near) if (!trackIds.has(n)) errors.push(`${at}: near an unknown specialty ${n}`)
    for (const n of Object.keys(t.trend ?? {})) if (!trends.has(n)) errors.push(`${at}: no trend called ${n}`)
    for (const b of t.base ?? []) if (!files['jobs.json'].specialties.some((s: any) => s.id === b)) errors.push(`${at}: unknown residency ${b}`)
    for (const x of t.exits) if (!careers.find(c => c.id === x.to)?.levels[x.level]) errors.push(`${at}: no way into ${x.to} at level ${x.level}`)
  }
  for (const f of files['tracks.json'].families) for (const l of f.lines ?? []) if (!careerIds.has(l)) errors.push(`tracks.json ${f.id}: unknown career ${l}`)
  for (const g of groups) if (!files['jobs.json'].groups[g]) errors.push(`jobs.json: no words for the ${g} field`)
  for (const x of files['jobs.json'].exams.list) {
    checkCond(`jobs.json exam ${x.id}`, { ...x.when, license: [x.license], degree: x.after, major: [...(x.majors ?? []), ...(x.when?.major ?? [])] })
  }
  for (const p of files['schools.json'].graduate) {
    checkCond(`schools.json ${p.id}`, p.when)
    if (p.career && !careerIds.has(p.career)) errors.push(`schools.json ${p.id}: unknown career ${p.career}`)
    if (p.spread && !names.schools.graduate[p.id]) errors.push(`names.json: no schools for ${p.id}`)
    if (p.test && !files['schools.json'].exams[p.test]) errors.push(`schools.json ${p.id}: unknown test ${p.test}`)
  }
  for (const c of careers) {
    if (!files['jobs.json'].efforts[c.effort]) errors.push(`jobs.json ${c.id}: unknown effort ${c.effort}`)
    if (c.selfEmployed && !c.brand) errors.push(`jobs.json ${c.id}: a business needs a name`)
    // A real ladder: at least two steps, every step in reach from the one below, and a visible way in
    if (!c.entries.length) errors.push(`jobs.json ${c.id}: nobody can get in`)
    if (c.levels.length < 2) errors.push(`jobs.json ${c.id}: needs more than one level`)
    c.levels.forEach((l: any, i: number) => {
      checkCond(`jobs.json ${c.id} ${l.id}`, l.needs)
      if (l.pool && !employers[l.pool]) errors.push(`jobs.json ${c.id}: unknown employer pool ${l.pool}`)
      if (l.seat && !l.passed) errors.push(`jobs.json ${c.id} ${l.id}: a seat needs a line for when it goes to someone else`)
      if (i && !l.special && !c.levels[i - 1].special && l.pay[1] <= c.levels[i - 1].pay[1]) errors.push(`jobs.json ${c.id} ${l.id}: pays less than the step below it`)
    })
    for (const p of c.pools) if (!employers[p.pool]) errors.push(`jobs.json ${c.id}: unknown employer pool ${p.pool}`)
    for (const id of c.onlyCities ?? []) if (!cities.has(id)) errors.push(`jobs.json ${c.id}: unknown city ${id}`)
    for (const e of c.entries) {
      checkCond(`jobs.json ${c.id}`, e.when)
      if (!c.levels[e.level]) errors.push(`jobs.json ${c.id}: no level ${e.level}`)
    }
  }
  shape('paths.json', pathsFile, files['paths.json'])
  {
    const k = files['colleges.json'].kids, fields = Object.keys(files['colleges.json'].fields)
    for (const m of k.majors) { if (!files['majors.json'].majors.some((x: any) => x.id === m.id)) errors.push(`colleges.json: unknown major ${m.id}`); for (const c of Object.keys(m.jobs)) if (!careerIds.has(c)) errors.push(`colleges.json: unknown career ${c}`) }
    for (const s of k.private) for (const x of s.known) if (!fields.includes(x)) errors.push(`colleges.json ${s.name}: unknown field ${x}`)
    for (const n of [...names.schools.ivy, ...names.schools.private]) if (!k.private.some((s: any) => s.name === n)) errors.push(`colleges.json: ${n} has no state`)
    for (const s of k.private) if ((s.tier === 4) !== names.schools.ivy.includes(s.name)) errors.push(`colleges.json ${s.name}: tier 4 is the famous list in names.json`)
    for (const t of files['love.json'].traits) if (!(t.id in k.near)) errors.push(`colleges.json: no near for ${t.id}`)
  }
  for (const k of Object.keys(files['colleges.json'].private)) if (![...names.schools.private, ...names.schools.ivy, ...aero.schools.list.map((x: any) => x.name)].includes(k)) errors.push(`colleges.json: ${k} is not a private school in the game`)
  const ways = files['paths.json']
  const fields = ids(ways.fields)
  const programs = new Set([...files['schools.json'].types, ...files['schools.json'].graduate].map((x: any) => x.id))
  // A pro has a page of their own in place of a ladder
  for (const c of [...careers, ...files['jobs.json'].special.filter((x: any) => !x.id.startsWith('pro_'))]) if (!ways.ladders[c.id]) errors.push(`paths.json: no ladder for ${c.id}`)
  for (const [id, l] of Object.entries(ways.ladders) as [string, any][]) {
    if (!careerIds.has(id)) errors.push(`paths.json: ladder for unknown career ${id}`)
    if (!fields.has(l.field)) errors.push(`paths.json ${id}: unknown field ${l.field}`)
    for (const b of l.branches ?? []) {
      const to = careers.find(c => c.id === b.to)
      if (!to?.entries.some((e: any) => e.level === b.level)) errors.push(`paths.json ${id}: nobody is hired into ${b.to} at level ${b.level}`)
      if (!careers.find(c => c.id === id)?.levels[b.from]) errors.push(`paths.json ${id}: no level ${b.from}`)
    }
    for (const b of l.before ?? []) checkCond(`paths.json ${id}`, b.here), checkCond(`paths.json ${id}`, b.done)
  }
  for (const e of ways.education) {
    for (const c of e.careers) if (!careerIds.has(c)) errors.push(`paths.json ${e.id}: unknown career ${c}`)
    for (const x of e.programs) if (!programs.has(x)) errors.push(`paths.json ${e.id}: unknown program ${x}`)
    if (!e.later && !e.careers.length) errors.push(`paths.json ${e.id}: opens no jobs`)
  }
  for (const j of ways.partTime.list) checkCond(`paths.json ${j.id}`, j.when)
  const words = new Set(['friend', 'parent', 'parentNext', 'parentRole', 'parentName', 'boss', 'bossFirst', 'employer', 'city', 'school', 'car', 'fictional', 'client', 'fictionalHospital', 'coworker', 'title', 'sibling', 'home', 'partner', 'kid', 'kidPay', 'partnerPay', 'found', 'foundName', 'who', 'man', 'hood', 'rent', 'neighbor', 'upstairs', 'then', 'roomie'])
  const love = files['love.json']
  for (const jobs of [...love.work.map((w: any) => w.careers), love.kidJobs.degree, love.kidJobs.trade, love.kidJobs.none]) for (const c of Object.keys(jobs)) if (!careerIds.has(c)) errors.push(`love.json: unknown career ${c}`)
  // A situation people land in over and over needs enough versions that nobody reads one twice
  const topics = new Map<string, number>()
  for (const e of events) if (e.topic && !e.scheduled) topics.set(e.topic, (topics.get(e.topic) ?? 0) + 1)
  for (const [t, n] of topics) if (n < 3) errors.push(`topic ${t}: only ${n} versions, it needs 3`)
  const texts = new Map<string, string>()
  for (const e of events) if (e.text) { if (texts.has(e.text)) errors.push(`event ${e.id}: says the same thing as ${texts.get(e.text)}`); texts.set(e.text, e.id) }
  const parents = new Map<string, any>()
  for (const e of events) for (const c of e.choices ?? [e]) for (const o of c.outcomes) if (o.follow) parents.set(o.follow.event, e)
  for (const e of events) if ((e.terms ?? []).length > 1) errors.push(`event ${e.id}: one new word on a card, and this has ${e.terms.length}`)
  for (const e of events) for (const w of e.terms ?? []) if (!aero.terms.some((t: { word: string }) => t.word === w)) errors.push(`event ${e.id}: nobody explains "${w}"`)
  for (const e of events) if (e.gone && !eventIds.has(e.gone)) errors.push(`event ${e.id}: ${e.gone} is not an event`)
  // If the text says it happened to somebody, it has to happen to them. happen.json lists the few that are only talk, and why
  for (const r of emptyClaims(events, files['happen.json'])) errors.push(`event ${r.event}: says ${r.what} happened to somebody and does not make it happen: "${r.text}"`)
  for (const id of Object.keys(files['happen.json'].spoken)) if (!eventIds.has(id)) errors.push(`happen.json spoken: no event called ${id}`)
  for (const e of events) for (const h of [...(e.start ?? []), ...(e.choices ?? [e]).flatMap((c: any) => c.outcomes.flatMap((o: any) => o.fx?.who ?? []))]) if (h.career && !careerIds.has(h.career)) errors.push(`event ${e.id}: unknown career ${h.career}`)
  // Nothing trivial: an event has to move something that matters, or lead somewhere
  const real = (o: any) => {
    const f = o.fx ?? {}
    const big = (a: unknown) => (typeof a === 'number' ? Math.abs(a) >= 50 : a !== undefined)
    return !!o.follow || big(f.cash) || big(f.medical) || ['loan', 'rel', 'newFriend', 'endFriend', 'baby', 'who', 'newSchool', 'perf', 'payPct', 'losejob', 'offer', 'promote', 'aero', 'coach', 'track', 'network', 'credit', 'gpa', 'trouble', 'carCondition', 'accident', 'homeCondition', 'homeValuePct', 'bankruptcy', 'mix', 'toBrokerage', 'kid', 'car', 'found', 'rentPct', 'placeCondition', 'placeSafety', 'out', 'neighbor', 'firm', 'pop', 'prof', 'club', 'skill', 'fit', 'scout', 'pro'].some(k => f[k] !== undefined) || ['health', 'smarts', 'looks', 'reputation'].some(k => Math.abs(f.stats?.[k] ?? 0) >= 1) || Math.abs(f.stats?.stress ?? 0) >= 4
  }
  // A cause has to be something the player really did: a flag another event set, a habit, or an activity
  const flags = new Set<string>([...files['habits.json'].habits.map((x: any) => `h_${x.id}`), ...files['activities.json'].list.map((x: any) => `did_${x.id}`), 'helped_home', 'coach_hs', 'coach_college', 'coach_pro', 'homeless_since', 'inherited', 'cut_back', 'missed_last', 'aero_lied'])
  for (const e of events) for (const c of e.choices ?? [e]) for (const o of c.outcomes) for (const f of o.fx?.flag ?? []) flags.add(f)
  for (const x of files['habits.json'].habits) checkCond(`habits.json ${x.id}`, x.when)
  for (const e of events) {
    if (e.cause?.flag && !flags.has(e.cause.flag)) errors.push(`event ${e.id}: nothing ever sets ${e.cause.flag}`)
    for (const h of Object.keys(e.when.habit ?? {})) if (!flags.has(`h_${h}`)) errors.push(`event ${e.id}: no habit called ${h}`)
    for (const f of [...(e.when.flag ?? []), ...Object.keys(e.when.last ?? {})]) if (!flags.has(f)) errors.push(`event ${e.id}: nothing ever sets ${f}`)
    checkCond(`event ${e.id}`, e.when)
    // A line in the log may be small. It still has to do something
    if (e.outcomes && !(e.scheduled ? e.outcomes.some((o: any) => real(o) || o.fx) : e.outcomes.every((o: any) => real(o) || o.fx))) errors.push(`event ${e.id}: happens to you and changes nothing`)
    // A pop-up stops the year, so something in it has to be worth that. Anything smaller is a line in the log
    if (e.choices && apart(e) < 4) errors.push(`event ${e.id}: two choices end up the same (${apart(e).toFixed(1)} apart, needs 4)`)
    if (e.choices && stakes(e) < 0.999) errors.push(`event ${e.id}: too small for a pop-up (${stakes(e).toFixed(2)} of 1). Make it a log line with outcomes, or cut it`)
    if (e.choices && e.choices.filter((c: any) => c.outcomes.some(real)).length < Math.ceil(e.choices.length / 2)) errors.push(`event ${e.id}: most of its choices change nothing`)
    // Words about a business only mean something to somebody who owns one
    const owner = !!e.when.places || !!e.when.kin || (e.when.career?.length && e.when.career.every((id: string) => firms.kinds[id]))
    const known = new Set([...words, ...(owner ? ['firm', 'place', 'places', 'staff'] : []), ...(e.when.team || e.when.teamAt ? ['coach', 'team', 'sport', 'position', 'teammate'] : []), ...(e.when.play ? ['coach', 'team', 'league', 'sport', 'position', 'teammate', 'rookie', 'kinPay', 'habitCost'] : []), ...(e.cars ? ['oldCar', 'oldCarValue'] : []), ...(e.topic === 'coach' ? ['team', 'unit', 'star', 'backup', 'sport'] : []), ...(e.when.aero || e.topic === 'aero' || e.when.track?.every((t: string) => t.startsWith('aero_')) || e.id.startsWith('aero_') ? ['program', 'what', 'noun', 'supplier', 'kindName'] : []), ...Object.keys(e.amounts ?? {})])
    // Whatever an earlier part of the story set is still there later on
    for (let up = parents.get(e.id), n = 0; up && n < 9; up = parents.get(up.id), n++) for (const w of [...Object.keys(up.amounts ?? {}), ...(up.cars ? ['oldCar', 'oldCarValue'] : [])]) known.add(w)
    for (const t of e.when.trend ?? []) if (!trends.has(t)) errors.push(`event ${e.id}: no trend called ${t}`)
    for (const m of JSON.stringify(e).matchAll(/\{(\w+)\}/g)) if (!known.has(m[1])) errors.push(`event ${e.id}: unknown word {${m[1]}}`)
    const named = (a: unknown) => typeof a === 'string' && !known.has(a.replace(/^-/, '').split('*')[0]) && errors.push(`event ${e.id}: unknown amount ${a}`)
    for (const c of [...(e.choices ?? []), e]) {
      named(c.cost)
      for (const o of c.outcomes ?? []) {
        named(o.fx?.cash), named(o.fx?.medical), named(o.fx?.loan), named(o.fx?.toBrokerage)
        if (o.follow && !eventIds.has(o.follow.event)) errors.push(`event ${e.id}: follows an unknown event ${o.follow.event}`)
      }
    }
    if (e.choices && e.choices.every((c: any) => c.cost !== undefined || c.when)) errors.push(`event ${e.id}: needs one choice that is always open`)
    if (e.scheduled && !parents.has(e.id) && e.id !== 'aero_fishbone') errors.push(`event ${e.id}: is scheduled but nothing leads to it`)
    if (!e.scheduled && e.weight <= 0) errors.push(`event ${e.id}: can never happen`)
  }
  return { errors, notes, counts: { events: events.length, choices: events.filter(e => e.choices).length, careers: careers.length, majors: majors.size, cities: cities.size } }
}
