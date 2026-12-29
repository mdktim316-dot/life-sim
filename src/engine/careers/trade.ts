import { APPRENTICE } from '../data'
import type { Life } from '../types'
import type { Rng } from '../rng'
import { stream } from '../rng'
import { bump, clamp, money, say, uid, win } from '../util'
import { promote, type WorkYear } from '../systems/career'

const examOdds = (life: Life, base: number) => clamp(base + (life.stats.smarts - 50) * 0.005 + (life.stats.discipline - 50) * 0.006 - Math.max(0, life.stats.stress - 65) * 0.004, 0.15, 0.97)

/** Four years on the tools, a step raise each year, then the journeyman exam. */
export function apprenticeYear(life: Life, rng: Rng, salary: number): WorkYear {
  const job = life.career.job!
  if (job.years >= APPRENTICE.years) {
    life.money.cash -= APPRENTICE.examFee
    if (rng.chance(examOdds(life, APPRENTICE.journeymanPass))) {
      life.career.licenses.push('journeyman')
      say(life, 'good', 'You passed the journeyman exam. Eight thousand hours, and now the license has your name on it.')
      win(life, 'Earned a journeyman license with no student debt', 45)
      promote(life)
    } else say(life, 'bad', 'You failed the journeyman exam by a few questions. You stay on apprentice pay and sit for it again next year.')
  } else {
    job.pay = Math.round(job.pay * (1 + APPRENTICE.yearlyStep))
    say(life, 'work', `Apprentice year ${job.years} of ${APPRENTICE.years} done. Your scale steps up to ${money(job.pay)}.`)
  }
  return { salary, bonus: 0, other: 0 }
}

export function masterCard(life: Life) {
  const { career } = life
  if (career.licenses.includes('master_electrician') || (career.exp.trade ?? 0) < APPRENTICE.years + APPRENTICE.masterYears) return
  const last = life.memory.flags.master_asked
  if (last !== undefined && life.turn - last < 2) return
  life.memory.flags.master_asked = life.turn
  life.pending.push({
    id: uid(life, 'p'), kind: 'master', title: 'The master exam',
    text: `You have the hours to sit for a master electrician license. It is mostly code and load calculations, open book and still brutal. With it you can pull your own permits and work for yourself. The fee is ${money(APPRENTICE.examFee)}.`,
    options: [{ id: 'yes', label: 'Study and sit for it', detail: `About a ${Math.round(examOdds(life, APPRENTICE.masterPass) * 100)}% chance` }, { id: 'no', label: 'Not this year' }],
  })
}
export function resolveMaster(life: Life, option: string) {
  if (option === 'no') return say(life, 'choice', 'You left the master exam for another year.')
  life.money.cash -= APPRENTICE.examFee
  bump(life, 'stress', 4)
  if (stream(life, 'master').chance(examOdds(life, APPRENTICE.masterPass))) {
    life.career.licenses.push('master_electrician')
    life.career.job!.pay = Math.round(life.career.job!.pay * 1.06)
    say(life, 'good', 'You passed. You are a master electrician. You can pull your own permits now, and going out on your own is a real option.')
    win(life, 'Became a master electrician', 55)
    bump(life, 'reputation', 7)
    bump(life, 'happiness', 6)
  } else say(life, 'bad', 'You did not pass the master exam. Grounding and motor loads got you. You can sit again in two years.')
}
