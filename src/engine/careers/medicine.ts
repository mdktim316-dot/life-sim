import { CITIES, NAMES, SPECIALTIES, careerById, cityById, specialtyById } from '../data'
import type { Life, Opening } from '../types'
import { band, bump, clamp, inline, logistic, money, regret, round, say, uid, win } from '../util'
import { stream } from '../rng'
import { jobTitle, payBand, takeJob } from '../systems/career'
import { startRepayment } from '../systems/loans'

/** National averages are about 249. */
export function matchOdds(life: Life, id: string): number {
  const s = specialtyById(id)
  const x = Math.log(s.matchRate / (1 - s.matchRate)) + ((life.edu.boards ?? 245) - s.bar) / 8 + (id === 'plastic' || id === 'anesthesiology' ? (life.edu.network - 45) / 70 : 0)
  return clamp(logistic(x), 0.02, 0.99)
}

/** End of third year: the big licensing exam, then pick a specialty to rank first. */
export function boardsAndRank(life: Life, gpa: number) {
  const rng = stream(life, 'boards')
  const s = life.stats
  life.edu.boards = Math.round(clamp(rng.normal(249 + (gpa - 3.2) * 20 + (s.smarts - 78) * 0.4 + (s.discipline - 65) * 0.15 - Math.max(0, s.stress - 72) * 0.25, 9), 205, 282))
  say(life, life.edu.boards >= 255 ? 'good' : 'school', `Your board score came back: ${life.edu.boards}. The national average is about 249.`)
  rankCard(life)
}
export function rankCard(life: Life) {
  life.pending.push({
    id: uid(life, 'p'), kind: 'rank', title: 'Choose a specialty',
    text: `You have to rank one field first. The match is a computer and a sealed envelope, and it is binding. Your board score is ${life.edu.boards}. Fields with higher pay turn away more people.`,
    options: SPECIALTIES.map(sp => ({ id: sp.id, label: sp.name, detail: `${money(sp.pay)} average, ${sp.years} year residency. Your match odds: ${Math.round(matchOdds(life, sp.id) * 100)}%` })),
  })
}

export function matchDay(life: Life) {
  const pick = life.edu.specialty ?? 'family'
  const rng = stream(life, 'match')
  const s = specialtyById(pick)
  if (rng.chance(matchOdds(life, pick))) {
    startResidency(life, pick, rng.chance(0.4) ? life.city : rng.pick(CITIES).id)
    return
  }
  say(life, 'bad', `Match Day. The email said you did not match in ${inline(s.name)}. Your classmates were opening envelopes down the hall.`)
  bump(life, 'happiness', -16)
  bump(life, 'stress', 10)
  regret(life, `Did not match in ${inline(s.name)}`, 45)
  life.pending.push({
    id: uid(life, 'p'), kind: 'rank', title: 'You did not match',
    text: 'There are unfilled spots in primary care this week, and program directors are answering phones. Or you can spend a year on research, get to know the right people, and try the match again.',
    options: [
      { id: 'soap:family', label: 'Take a family medicine spot', detail: `${money(specialtyById('family').pay)} average, 3 years` },
      { id: 'soap:pediatrics', label: 'Take a pediatrics spot', detail: `${money(specialtyById('pediatrics').pay)} average, 3 years` },
      { id: 'research', label: 'Do a research year and try again', detail: 'Low pay, no guarantee, better odds' },
    ],
  })
}
export function startResidency(life: Life, specialty: string, city: string) {
  const rng = stream(life, 'residency')
  life.edu.specialty = specialty
  const hospital = rng.pick(NAMES.employers.hospital)
  takeJob(life, { careerId: 'medicine', level: 0, title: jobTitle(life, 'medicine', 0, specialty), employer: hospital, pool: 'hospital', pay: careerById('medicine').levels[0].pay[1], city, stressShift: specialtyById(specialty).stress, specialty }, true)
  startRepayment(life)
  say(life, 'good', `Match Day. You opened the envelope: ${inline(specialtyById(specialty).name)} at ${hospital} in ${cityById(city).name}. Residency pays ${money(careerById('medicine').levels[0].pay[1])} and takes ${specialtyById(specialty).years} years.`)
  bump(life, 'happiness', 9)
  win(life, `Matched in ${inline(specialtyById(specialty).name)}`, 55)
}
export function resolveRank(life: Life, option: string) {
  if (option.startsWith('soap:')) return startResidency(life, option.slice(5), stream(life, 'soap').pick(CITIES).id)
  if (option === 'research') {
    life.memory.flags.research_year = life.turn
    say(life, 'choice', 'You took a research position and started over on the match. The stipend is $38,000 and the coffee is free.')
    return
  }
  life.edu.specialty = option
  say(life, 'choice', `You ranked ${inline(specialtyById(option).name)} first.`)
}
/** A research year ends with a second try at the match. */
export function researchYear(life: Life): number {
  if (!('research_year' in life.memory.flags)) return 0
  delete life.memory.flags.research_year
  life.edu.network = clamp(life.edu.network + 28, 0, 100)
  life.edu.boards = Math.min(282, (life.edu.boards ?? 245) + 3)
  matchDay(life)
  return 38000
}

/** Three real choices at the end of residency. */
export function attendingCard(life: Life) {
  const rng = stream(life, 'attending')
  const specialty = life.career.job!.specialty!
  const make = (city: string, t: number, stressShift: number, employer: string): Opening => ({
    id: uid(life, 'o'), careerId: 'medicine', level: 1, title: jobTitle(life, 'medicine', 1, specialty), employer, pool: 'hospital',
    pay: round(band(payBand(life, 'medicine', 1, city, specialty), t), 1000), city, odds: 1, stressShift, status: 'open', specialty,
  })
  const small = rng.pick(CITIES.filter(c => c.level === 'low' && c.id !== life.city)).id
  const [a, b, c] = rng.shuffle(NAMES.employers.hospital)
  const base = specialtyById(specialty).stress
  const offers = [make(life.city, 0.12, base, a), make(small, 0.42, base + 5, b), make(life.city, 0, base - 9, c)]
  const notes = ['A busy teaching hospital. Good name, normal hours.', 'They are short on doctors and paying for it. More call.', 'Outpatient hours. Less money, more dinners at home.']
  life.pending.push({
    id: uid(life, 'p'), kind: 'attending', title: 'Your first real paycheck',
    text: 'Residency is over. Three places want you. The loans are still there, and so is everything you put off for ten years.',
    options: offers.map((o, i) => ({ id: `${i}`, label: `${o.employer}, ${cityById(o.city).name}`, detail: `${money(o.pay)}. ${notes[i]}` })), data: { offers },
  })
}
