import { CPA, LOANS, PARTNERSHIP } from '../data'
import type { Life } from '../types'
import { anNumber, bump, clamp, money, round, say, uid, win, tell, news, big } from '../util'
import { atLeast, judge, whole, type Standing } from '../req'
import { stream } from '../rng'
import { collegeDegree } from '../cond'
import { addLoan } from '../systems/loans'
import { promote } from '../systems/career'

export const cpaDone = (life: Life) => life.career.licenses.includes('cpa')
export const canSitCpa = (life: Life) => {
  const degree = collegeDegree(life)
  const books = (degree?.major === 'accounting') || (life.career.exp.accounting ?? 0) >= 1
  return !!degree && books && !cpaDone(life)
}
const isPassed = (life: Life, id: string) => id in life.career.cpa.passed
export const choicePassed = (life: Life) => CPA.sections.some(s => !s.core && isPassed(life, s.id))
export const examsComplete = (life: Life) => CPA.sections.filter(s => s.core).every(s => isPassed(life, s.id)) && choicePassed(life)

/** The score you are heading for on a section. 75 passes. What you study carries into the next try. */
export function cpaScore(life: Life, sectionId: string, study = life.career.cpa.study, load = Math.max(1, life.career.cpa.sections.length)): number {
  const c = CPA.score
  const section = CPA.sections.find(s => s.id === sectionId)!
  const plan = CPA.study.find(s => s.id === study)!
  const s = life.stats
  const room = study === 'all_in' ? 2 : 1
  const points = Math.max(0, plan.points - Math.max(0, load - room) * c.spread) * (0.8 + s.discipline / 250) * (life.career.effort === 'high' ? 0.9 : 1)
  return Math.round(clamp(c.base + s.smarts * c.smarts + ((collegeDegree(life)?.gpa ?? 3) - 3) * c.gpa + (section.pass - 0.5) * c.section + (life.career.cpa.prep[sectionId] ?? 0) + points, 0, 99))
}
export const cpaStanding = (life: Life, id: string, study?: string, load?: number): Standing => judge([atLeast('Score', CPA.needScore, cpaScore(life, id, study, load), CPA.close, whole, 'What you study this year counts next time too.')])

/** Sit for the sections you planned this year. */
export function cpaYear(life: Life) {
  const { cpa } = life.career
  const plan = CPA.study.find(s => s.id === cpa.study)!
  if (canSitCpa(life) && plan.hours > 0 && cpa.sections.length) {
    const rng = stream(life, 'cpa')
    const passed: string[] = []
    const failed: string[] = []
    const list = cpa.sections.filter(id => !isPassed(life, id))
    const cost = list.length * CPA.fee + (cpa.attempts === 0 ? CPA.reviewCourse : 0)
    life.money.cash -= cost
    for (const id of list) {
      cpa.attempts++
      const score = cpaScore(life, id, cpa.study, list.length)
      if (rng.chance(cpaStanding(life, id, cpa.study, list.length).odds)) {
        cpa.passed[id] = life.turn
        passed.push(`${id} with ${anNumber(Math.max(CPA.needScore, score))}`)
      } else {
        failed.push(`${id} with ${anNumber(Math.min(CPA.needScore - 1, score))}`)
        cpa.prep[id] = (cpa.prep[id] ?? 0) + plan.points * CPA.score.keep
      }
    }
    if (passed.length || failed.length) {
      say(life, passed.length >= failed.length ? 'good' : 'bad', `${passed.length ? `You passed ${passed.join(' and ')} on the CPA exam` : ''}${passed.length && failed.length ? ', but ' : ''}${failed.length ? `${passed.length ? 'you' : 'You'} failed ${failed.join(' and ')}${passed.length ? '' : ' on the CPA exam'}. What you learned counts next time` : ''}. Fees and materials came to ${money(cost)}.`)
      news(life, !failed.length ? 'examPassed' : !passed.length ? 'examFailed' : 'examMixed', { exam: failed.length && passed.length ? 'your CPA sections' : [...passed, ...failed].map(x => x.split(' ')[0]).join(' and ') })
      bump(life, 'happiness', passed.length * 3 - failed.length * 2)
    }
  }
  // Passed sections expire if the rest are not done in time
  if (!examsComplete(life)) {
    for (const [id, when] of Object.entries(cpa.passed)) {
      if (life.turn - when >= CPA.creditYears) {
        delete cpa.passed[id]
        cpa.prep[id] = Math.max(cpa.prep[id] ?? 0, 16)
        say(life, 'bad', `Your ${id} credit expired. You did not finish the other sections inside the window, so you have to pass it again. Most of it will come back to you.`)
        news(life, 'creditExpired', { exam: id })
      }
    }
  }
  cpa.sections = cpa.sections.filter(id => !isPassed(life, id) && !(choicePassed(life) && !CPA.sections.find(s => s.id === id)!.core))
  if (examsComplete(life) && !cpaDone(life)) {
    const years = life.career.exp.accounting ?? 0
    const enough = (life.edu.credits >= CPA.hoursNeeded && years >= CPA.expYears) || years >= CPA.expYearsAlt
    if (enough) {
      life.career.licenses.push('cpa')
      tell(life, 2, 'good', `You are a licensed CPA after ${cpa.attempts} exam sittings.`)
      big(life, { kind: 'license', head: 'CPA', sub: 'All four sections, and the license is yours' })
      win(life, 'Earned the CPA license', 50)
      bump(life, 'happiness', 10)
      bump(life, 'reputation', 7)
      life.career.passedOver = 0
    }
  }
}
export function cpaStatus(life: Life): string {
  if (cpaDone(life)) return 'Licensed'
  if (examsComplete(life)) return life.edu.credits >= CPA.hoursNeeded ? 'Exams done. The license needs one year of accounting experience.' : 'Exams done. With under 150 credits, the license needs two years of accounting experience.'
  const n = Object.keys(life.career.cpa.passed).length
  return n ? `${n} of 4 sections passed` : 'No sections passed yet'
}

export function partnerCard(life: Life) {
  const rng = stream(life, 'partner')
  const cost = round(rng.range(PARTNERSHIP.buyIn[0], PARTNERSHIP.buyIn[1]), 5000)
  life.pending.push({
    id: uid(life, 'p'), kind: 'partner', title: 'The partners voted you in',
    text: `Most people who started with you left years ago. The buy-in is ${money(cost)}. It sits in the firm as your capital and comes back when you leave. You can write a check or take the firm's loan at ${(LOANS.practice.rate * 100).toFixed(0)}% over ${LOANS.practice.years} years.`,
    options: [
      { id: 'loan', label: 'Buy in with the firm loan', detail: 'Payments start this year' },
      { id: 'cash', label: 'Pay cash', detail: money(cost), ...(life.money.cash < cost ? { disabled: `You have ${money(life.money.cash)}` } : {}) },
      { id: 'no', label: 'Stay a director', detail: 'You can ask again next year' },
    ],
    data: { cost },
  })
}
export function resolvePartner(life: Life, option: string, cost: number) {
  if (!life.career.job) return tell(life, 2, 'bad', 'You lost the job before the partnership papers were signed.')
  if (option === 'no') {
    say(life, 'choice', 'You turned down the partnership. The room got quiet, and then the meeting moved on.')
    return
  }
  if (option === 'cash') life.money.cash -= cost
  else addLoan(life, 'practice', 'Partner buy-in loan', cost, LOANS.practice.rate, LOANS.practice.years * 12)
  life.money.firmCapital = cost
  promote(life)
  win(life, `Made partner at ${life.career.job!.employer}`, 100)
}
