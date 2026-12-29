// License exams: the bar, the boards and the rest. You sit for one as soon as you qualify, and again each year until you pass.
import { EXAMS, LICENSES, type Exam } from '../data'
import type { Life } from '../types'
import { big, bump, clamp, inline, money, tell, win, news } from '../util'
import { stream } from '../rng'
import { meets } from '../cond'
import { atLeast, judge, whole, type Standing } from '../req'
import { charge } from '../systems/wallet'

const schooling = (life: Life, e: Exam) => life.edu.degrees.find(d => e.after?.includes(d.schoolType) || (!!d.major && !!e.majors?.includes(d.major))) ?? null
/** Allowed to sit for it: the school behind you, or the years of work it asks for. */
export const canSit = (life: Life, e: Exam) => !life.career.licenses.includes(e.license) && (e.when ? meets(life, e.when) : !!schooling(life, e))
/** The exam at the end of the program you are in now. */
export const examAhead = (life: Life): Exam | null => {
  const now = life.edu.current
  return (now && EXAMS.find(e => !life.career.licenses.includes(e.license) && (e.after?.includes(now.programId) || (!!now.major && !!e.majors?.includes(now.major))))) || null
}
/** What you would score today. School grades, smarts, work and earlier tries all count. */
export function examScore(life: Life, e: Exam): number {
  const now = life.edu.current
  const gpa = schooling(life, e)?.gpa ?? (now?.gpaYears ? now.gpaSum / now.gpaYears : 3.2)
  return Math.round(clamp(e.base + life.stats.smarts * e.smarts + (gpa - 3) * e.gpa + life.career.perf * e.perf + (life.career.tries[e.id] ?? 0) * e.retake, 0, e.need > 100 ? 400 : 100))
}
export const examStanding = (life: Life, e: Exam): Standing => judge([atLeast('Score', e.need, examScore(life, e), e.close, whole, e.tip)])

export function sitExam(life: Life, e: Exam) {
  const key = `exam_${e.id}`
  if (life.memory.flags[key] === life.turn) return
  life.memory.flags[key] = life.turn
  charge(life, e.fee)
  const tries = life.career.tries[e.id] ?? 0
  if (stream(life, key).chance(examStanding(life, e).odds)) {
    life.career.licenses.push(e.license)
    tell(life, 2, 'good', `You passed ${e.name}${tries ? ` on try number ${tries + 1}` : ' on the first try'}, and the ${inline(LICENSES[e.license])} is yours.`)
    big(life, { kind: 'license', head: e.word, sub: `Passed ${e.name}` })
    win(life, `Passed ${e.name}`, 50)
    bump(life, 'happiness', 8)
    bump(life, 'reputation', 4)
    life.career.passedOver = 0
  } else {
    const score = examScore(life, e)
    life.career.tries[e.id] = tries + 1
    tell(life, 2, 'bad', `You failed ${e.name} with a ${Math.min(score, e.need - 1)}, and you needed ${e.need}. You sit for it again next year, knowing what is on it. The fee was ${money(e.fee)}.`)
    news(life, 'examFailed', { exam: e.name })
    bump(life, 'happiness', -6)
    bump(life, 'stress', 4)
  }
}
/** Right after graduation. */
export function examsAfter(life: Life, programId: string, major: string | null) {
  for (const e of EXAMS) if ((e.after?.includes(programId) || (!!major && !!e.majors?.includes(major))) && canSit(life, e)) sitExam(life, e)
}
/** Every year: retakes, and exams that open with experience. */
export function examsYear(life: Life) {
  if (life.career.retired || life.edu.current || life.edu.k12) return
  for (const e of EXAMS) if (canSit(life, e)) sitExam(life, e)
}
