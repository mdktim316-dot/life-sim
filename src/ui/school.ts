// What the School page says first: what you are part of, and the one thing most worth doing next.
import type { Action, Life } from '../engine'
import { AERO, SPORTS, clubById } from '../engine/data'
import { partTime } from '../engine/systems/hiring'
import { campusYear, currentGpa } from '../engine/cond'
import { canChooseStudy, canStudyMcat, canTakeSat, clubsOpen, internStanding, offersOpen, testAhead, testInfo } from '../engine/systems/school'
import { crowdOf, hasScene } from '../engine/systems/social'
import { doneThisYear } from '../engine/systems/activities'
import { gradeStanding, offers } from '../engine/systems/sport'
import type { PageId } from './store'

/** Every internship you can aim for: what it is and why you would. Aerospace ones only show for the majors they take. */
const INTERNS = [
  ['field', 'My field', 'Something close to your major.'], ['aerospace', 'Aerospace', 'A summer at a real program. Hands-on clubs get you there.'], ['coop', 'Co-op', 'Half a year at a time at one employer. You graduate later, and most of them hire you.'],
  ['accounting', 'Accounting', 'A winter at a firm. Most of them turn into offers.'], ['finance', 'Finance', 'A corporate finance team. Real work, normal hours.'], ['banking', 'Banking', 'The door to Wall Street.'], ['teaching', 'Teaching', 'A semester in a real classroom.'],
] as const
export const internName = (id: string) => (id === 'coop' ? 'Aerospace co-op' : INTERNS.find(i => i[0] === id)?.[1] ?? id)
export const internsFor = (life: Life) => INTERNS.filter(i => (i[0] !== 'aerospace' && i[0] !== 'coop') || AERO.majors.includes(life.edu.current?.major ?? '') || life.edu.internTarget === i[0])

export interface Step { title: string; note: string; act?: Action; page?: PageId; arg?: string; panel?: 'clubs' | 'sat' | 'major' | 'intern' }

export function partOf(life: Life): string[] {
  const { edu } = life
  const crowd = crowdOf(life)
  const job = life.career.part ? partTime(life.career.part) : null
  const team = life.sport.team
  return [...(team ? [`${SPORTS.sports[team.sport].name} team`] : []), ...(edu.club ? [clubById(edu.club).name] : []), ...(crowd ? [crowd.name] : []), ...(job ? [job.title] : []), ...(edu.tutor ? ['Tutoring'] : [])]
}

/** One thing, never a list. The first of these that is true wins. */
export function nextStep(life: Life): Step | null {
  const { edu } = life
  const now = edu.current
  const k = edu.k12
  if (!canChooseStudy(life)) return null
  const gpa = currentGpa(life)
  const graded = !!(now ?? k)!.gpaYears
  if (life.sport.team && graded && !gradeStanding(life).ok) return { title: 'Get eligible again', note: `You sit until your GPA is back to ${gradeStanding(life).need}. Tap to Study Harder.`, act: { t: 'study', value: 'hard' } }
  if (graded && gpa < 2 && edu.study !== 'hard') return { title: 'Pull your grades up', note: 'Under a 2.0 closes most doors. Tap to Study Harder.', act: { t: 'study', value: 'hard' } }
  if (k) {
    if (life.age >= 16 && !life.sport.commit && offers(life).some(o => o.share > 0 && o.standing.status === 'ready')) return { title: 'Look at your college offers', note: 'Schools want you on their team, and some would pay for it.', page: 'recruit' }
    if (life.age === 17 && !offersOpen(life).length) return { title: 'Apply to colleges', note: 'Applications are open until you graduate.', page: 'colleges', arg: 'university' }
    if (life.age >= 16 && edu.sat === null && !canTakeSat(life)) return { title: 'Take the SAT', note: 'Most four-year colleges ask for a score.', panel: 'sat' }
  }
  if (now?.level === 'bachelor' && !now.major) return { title: 'Choose a major', note: 'It decides which jobs open first.', panel: 'major' }
  if (canStudyMcat(life) && edu.mcat === null && !edu.studyMcat) return { title: 'Study for the MCAT', note: 'Medical schools ask for it. It takes five hours a week.', act: { t: 'studyMcat', value: true } }
  const test = testAhead(life)?.test
  if (test && !edu.tests[test] && edu.studyTest !== test) return { title: `Study for the ${testInfo(test).name}`, note: 'The schools you want ask for it.', act: { t: 'studyTest', value: test } }
  if (!edu.club && !life.sport.team && clubsOpen(life).length) return { title: 'Join something', note: 'Clubs bring friends and make applications stronger.', panel: 'clubs' }
  if (now?.level === 'bachelor' && !edu.internships.length && now.credits >= 30) {
    const s = internStanding(life)
    if (s.status !== 'ready') return { title: 'Get ready for an internship', note: `${s.needs.filter(n => !n.ok).map(n => `${n.label} ${n.need} needed, you have ${n.have}`).join('. ')}.`, panel: 'intern' }
  }
  if (campusYear(life) && !doneThisYear(life, 'c_office') && edu.prof < 60) return { title: 'Go to office hours', note: 'A professor who knows you writes the letter that opens doors.', page: 'social' }
  if (hasScene(life) && edu.pop < 35) return { title: 'Meet more people', note: 'A few small things this year would change who knows you.', page: 'social' }
  if (edu.study === 'coast' && gpa < 3.4) return { title: 'Study Harder this year', note: `You have a ${gpa.toFixed(2)}. Better colleges and jobs start around 3.5.`, act: { t: 'study', value: 'hard' } }
  return null
}
