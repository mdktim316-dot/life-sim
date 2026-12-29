import { BOARDS, NAMES, PICKABLE, SPECIALTIES, careerById, cityById, specialtyById } from '../data'
import type { Life, Opening } from '../types'
import { band, bump, clamp, inline, money, round, say, uid, win, tell, news } from '../util'
import { stream } from '../rng'
import { atLeast, judge, missingLine, whole, type Standing } from '../req'
import { employerName, jobTitle, payBand, takeJob } from '../systems/career'
import { startRepayment } from '../systems/loans'

/** Where your board score is heading, from smarts, med school grades and research. */
export function boardsEstimate(life: Life, gpa: number): number {
  return Math.round(clamp(BOARDS.base + life.stats.smarts * BOARDS.smarts + (gpa - 3) * BOARDS.gpa + (life.edu.tutor ? BOARDS.tutor : 0) + Math.min(4, life.edu.research) * BOARDS.research, 205, 282))
}
/** What each field asks for. Meet it and you match. */
export function specialtyStanding(life: Life, id: string): Standing {
  const s = specialtyById(id)
  const needs = [atLeast('Board score', s.bar, life.edu.boards ?? 0, BOARDS.close, whole, 'A research year adds points and connections.')]
  if (s.research) needs.push(atLeast('Years of research', s.research, life.edu.research, 0, whole, 'Join a lab in college or medical school, or take a research year.'))
  return judge(needs)
}

/** End of third year: the big licensing exam, then pick a specialty to rank first. */
export function boardsAndRank(life: Life, gpa: number) {
  life.edu.boards = Math.round(clamp(stream(life, 'boards').normal(boardsEstimate(life, gpa), BOARDS.noise), 205, 282))
  say(life, life.edu.boards >= 249 ? 'good' : 'school', `Your board score came back: ${life.edu.boards}. The national average is about 249.`)
  rankCard(life)
}
export function rankCard(life: Life) {
  life.pending.push({
    id: uid(life, 'p'), kind: 'rank', title: 'Choose a specialty',
    text: `Your board score is ${life.edu.boards}. Meet what a field asks for and you match. The higher-paid ones ask for more. If you reach for one and miss, a research year makes you stronger and you can try again.`,
    options: SPECIALTIES.map(sp => {
      const st = specialtyStanding(life, sp.id)
      return { id: sp.id, label: sp.name, detail: `${money(sp.pay)} average, ${sp.years} years. ${st.status === 'ready' ? 'You meet the bar' : `${missingLine(st)}${st.status === 'close' ? '. Close call' : ''}`}` }
    }),
  })
}

export function matchDay(life: Life) {
  const pick = life.edu.specialty ?? 'family'
  const rng = stream(life, 'match')
  const s = specialtyById(pick)
  const st = specialtyStanding(life, pick)
  if (rng.chance(st.odds)) {
    startResidency(life, pick, rng.chance(0.5) ? life.city : rng.pick(PICKABLE).id)
    return
  }
  tell(life, 1, 'bad', `You did not match in ${inline(s.name)}. ${missingLine(st)}. Your classmates were opening envelopes down the hall.`)
  news(life, 'notMatched')
  bump(life, 'happiness', -10)
  bump(life, 'stress', 6)
  life.pending.push({
    id: uid(life, 'p'), kind: 'rank', title: 'You did not match',
    text: `A year of research adds about ${BOARDS.researchYear} points and a year of lab work to your application, and then you rank again. Or take a spot in primary care this week.`,
    options: [
      { id: 'research', label: 'Do a research year and try again', detail: `${money(BOARDS.researchPay)} stipend. Each year gets you closer` },
      { id: 'soap:family', label: 'Take a family medicine spot', detail: `${money(specialtyById('family').pay)} average, 3 years` },
      { id: 'soap:pediatrics', label: 'Take a pediatrics spot', detail: `${money(specialtyById('pediatrics').pay)} average, 3 years` },
    ],
  })
}
export function startResidency(life: Life, specialty: string, city: string) {
  const rng = stream(life, 'residency')
  life.edu.specialty = specialty
  const hospital = employerName('hospital', city, rng)
  takeJob(life, { careerId: 'medicine', level: 0, title: jobTitle(life, 'medicine', 0, specialty), employer: hospital, pool: 'hospital', pay: careerById('medicine').levels[0].pay[1], city, stressShift: specialtyById(specialty).stress, specialty }, true)
  startRepayment(life)
  tell(life, 1, 'good', `You matched in ${inline(specialtyById(specialty).name)} at ${hospital} in ${cityById(city).name}. Residency pays ${money(careerById('medicine').levels[0].pay[1])} and takes ${specialtyById(specialty).years} years.`)
  news(life, 'matched', { employer: hospital })
  bump(life, 'happiness', 9)
  win(life, `Matched in ${inline(specialtyById(specialty).name)}`, 55)
}
export function resolveRank(life: Life, option: string) {
  if (option.startsWith('soap:')) return startResidency(life, option.slice(5), stream(life, 'soap').pick(PICKABLE).id)
  if (option === 'research') {
    life.memory.flags.research_year = life.turn
    say(life, 'choice', `You took a research position and started over on the match. The stipend is ${money(BOARDS.researchPay)} and the coffee is free.`)
    return
  }
  life.edu.specialty = option
  say(life, 'choice', `You ranked ${inline(specialtyById(option).name)} first.`)
  if (!life.edu.current) matchDay(life)
}
/** A research year ends with a stronger application and a new rank list. */
export function researchYear(life: Life): number {
  if (!('research_year' in life.memory.flags)) return 0
  delete life.memory.flags.research_year
  life.edu.network = clamp(life.edu.network + 12, 0, 100)
  life.edu.research++
  life.edu.boards = Math.min(282, (life.edu.boards ?? 230) + BOARDS.researchYear)
  say(life, 'school', `Your research year ended with two papers and a retake: your board score is now ${life.edu.boards}.`)
  rankCard(life)
  return BOARDS.researchPay
}

/** Three real choices at the end of residency. */
export function attendingCard(life: Life) {
  const rng = stream(life, 'attending')
  const specialty = life.career.job!.specialty!
  const make = (city: string, t: number, stressShift: number, employer: string): Opening => ({
    id: uid(life, 'o'), careerId: 'medicine', level: 1, title: jobTitle(life, 'medicine', 1, specialty), employer, pool: 'hospital',
    pay: round(band(payBand(life, 'medicine', 1, city, specialty), t), 1000), city, stressShift, status: 'open', specialty,
  })
  const small = rng.pick(PICKABLE.filter(c => c.level.endsWith('low') && c.id !== life.city)).id
  const [a, c] = [...new Set([employerName('hospital', life.city, rng), ...rng.shuffle(NAMES.employers.hospital)])]
  const b = employerName('hospital', small, rng)
  const base = specialtyById(specialty).stress
  const offers = [make(life.city, 0.12, base, a), make(small, 0.42, base + 5, b), make(life.city, 0, base - 9, c)]
  const notes = ['A busy teaching hospital. Good name, normal hours.', 'They are short on doctors and paying for it. More call.', 'Outpatient hours. Less money, more dinners at home.']
  life.pending.push({
    id: uid(life, 'p'), kind: 'attending', title: 'Your first real paycheck',
    text: 'Residency is over. Three places want you. The loans are still there, and so is everything you put off for ten years.',
    options: offers.map((o, i) => ({ id: `${i}`, label: `${o.employer}, ${cityById(o.city).name}`, detail: `${money(o.pay)}. ${notes[i]}` })), data: { offers },
  })
}
