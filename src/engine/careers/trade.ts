import { APPRENTICE } from '../data'
import type { Life } from '../types'
import type { Rng } from '../rng'
import { stream } from '../rng'
import { bump, money, say, uid, win, tell, news } from '../util'
import { atLeast, judge, whole, type Standing } from '../req'
import { promote, type WorkYear } from '../systems/career'

/** What you would score today. Practice on the job, smarts and earlier tries all count. */
export function tradeStanding(life: Life, exam: 'journeyman' | 'master'): Standing {
  const e = APPRENTICE.exam
  const score = e.base + life.stats.smarts * e.smarts + life.career.perf * e.perf + (exam === 'master' ? life.career.masterTries : (life.memory.flags.journeyman_tries ?? 0)) * e.retake
  return judge([atLeast('Exam score', exam === 'master' ? APPRENTICE.masterNeed : APPRENTICE.journeymanNeed, score, APPRENTICE.close, whole, 'Work Harder to practice more. Each try teaches you the test.')])
}

/** Four years on the tools, a step raise each year, then the journeyman exam. */
export function apprenticeYear(life: Life, rng: Rng, salary: number): WorkYear {
  const job = life.career.job!
  if (job.years >= APPRENTICE.years) {
    life.money.cash -= APPRENTICE.examFee
    if (rng.chance(tradeStanding(life, 'journeyman').odds)) {
      life.career.licenses.push('journeyman')
      tell(life, 2, 'good', 'You passed the journeyman exam. Eight thousand hours, and now the license has your name on it.')
      news(life, 'examPassed', { exam: 'the journeyman exam' })
      win(life, 'Earned a journeyman license with no student debt', 45)
      promote(life)
    } else {
      life.memory.flags.journeyman_tries = (life.memory.flags.journeyman_tries ?? 0) + 1
      tell(life, 2, 'bad', 'You missed the journeyman exam by a few questions. You stay on apprentice pay and sit for it again next year, knowing what is on it.')
      news(life, 'examFailed', { exam: 'the journeyman exam' })
    }
  } else {
    job.pay = Math.round(job.pay * (1 + APPRENTICE.yearlyStep))
    say(life, 'work', `You finished apprentice year ${job.years} of ${APPRENTICE.years}.`)
  }
  return { salary, bonus: 0, other: 0 }
}

export function masterCard(life: Life) {
  const { career } = life
  if (career.licenses.includes('master_electrician') || (career.exp.trade ?? 0) < APPRENTICE.years + APPRENTICE.masterYears) return
  const last = life.memory.flags.master_asked
  if (last !== undefined && life.turn - last < 1) return
  life.memory.flags.master_asked = life.turn
  life.pending.push({
    id: uid(life, 'p'), kind: 'master', title: 'The master exam',
    text: `You have the hours to sit for a master electrician license. It is mostly code and load calculations, open book and still brutal. With it you can pull your own permits and work for yourself. The fee is ${money(APPRENTICE.examFee)}.`,
    options: [{ id: 'yes', label: 'Study and sit for it', detail: `${APPRENTICE.masterNeed} passes. You are scoring ${tradeStanding(life, 'master').needs[0].have} on practice tests` }, { id: 'no', label: 'Not this year' }],
  })
}
export function resolveMaster(life: Life, option: string) {
  if (option === 'no') return say(life, 'choice', 'You left the master exam for another year.')
  life.money.cash -= APPRENTICE.examFee
  bump(life, 'stress', 4)
  if (stream(life, 'master').chance(tradeStanding(life, 'master').odds)) {
    life.career.licenses.push('master_electrician')
    life.career.job!.pay = Math.round(life.career.job!.pay * 1.06)
    tell(life, 2, 'good', 'You passed the exam and became a master electrician. You can pull your own permits now, and going out on your own is a real option.')
    news(life, 'examPassed', { exam: 'the master exam' })
    win(life, 'Became a master electrician', 55)
    bump(life, 'reputation', 7)
    bump(life, 'happiness', 6)
  } else {
    life.career.masterTries++
    tell(life, 2, 'bad', 'You failed the master exam. Grounding and motor loads got you. You can sit again next year.')
    news(life, 'examFailed', { exam: 'the master exam' })
  }
}
