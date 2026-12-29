import { CPA, LOANS, PARTNERSHIP } from '../data'
import type { Life } from '../types'
import { bump, clamp, logistic, money, regret, round, say, uid, win } from '../util'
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

/** Real 2026 pass rates, moved by study, smarts, discipline, stress and how hard work is pushing. */
export function cpaOdds(life: Life, sectionId: string, study = life.career.cpa.study, load = life.career.cpa.sections.length): number {
  const section = CPA.sections.find(s => s.id === sectionId)!
  const plan = CPA.study.find(s => s.id === study)!
  if (plan.hours === 0) return 0
  const s = life.stats
  const work = life.career.effort === 'high' ? -0.35 : life.career.effort === 'low' ? 0.2 : 0
  const spread = -0.3 * Math.max(0, load - (study === 'all_in' ? 3 : study === 'steady' ? 2 : 1))
  const x = Math.log(section.pass / (1 - section.pass)) + plan.boost + (s.smarts - 62) * 0.028 + (s.discipline - 58) * 0.022 - Math.max(0, s.stress - 62) * 0.02 + work + spread
  return clamp(logistic(x), 0.03, 0.97)
}

/** Sit for the sections you planned this year. */
export function cpaYear(life: Life) {
  const { cpa } = life.career
  const plan = CPA.study.find(s => s.id === cpa.study)!
  if (canSitCpa(life) && plan.hours > 0 && cpa.sections.length) {
    const rng = stream(life, 'cpa')
    const passed: string[] = []
    const failed: string[] = []
    const cost = cpa.sections.length * CPA.fee + (cpa.attempts === 0 ? CPA.reviewCourse : 0)
    life.money.cash -= cost
    for (const id of cpa.sections) {
      if (isPassed(life, id)) continue
      cpa.attempts++
      if (rng.chance(cpaOdds(life, id))) {
        cpa.passed[id] = life.turn
        passed.push(id)
      } else failed.push(id)
    }
    if (passed.length || failed.length) {
      say(life, passed.length >= failed.length ? 'good' : 'bad', `CPA exam: ${passed.length ? `passed ${passed.join(' and ')}` : ''}${passed.length && failed.length ? ', ' : ''}${failed.length ? `failed ${failed.join(' and ')}` : ''}. Fees and materials came to ${money(cost)}.`)
      bump(life, 'happiness', passed.length * 3 - failed.length * 3)
    }
  }
  // Passed sections expire if the rest are not done in time
  if (!examsComplete(life)) {
    for (const [id, when] of Object.entries(cpa.passed)) {
      if (life.turn - when >= CPA.creditYears) {
        delete cpa.passed[id]
        say(life, 'bad', `Your ${id} credit expired. You did not finish the other sections inside the window, so you have to pass it again.`)
        regret(life, `Let a passed CPA section expire`, 15)
      }
    }
  }
  cpa.sections = cpa.sections.filter(id => !isPassed(life, id) && !(choicePassed(life) && !CPA.sections.find(s => s.id === id)!.core))
  if (examsComplete(life) && !cpaDone(life)) {
    const years = life.career.exp.accounting ?? 0
    const enough = (life.edu.credits >= CPA.hoursNeeded && years >= CPA.expYears) || years >= CPA.expYearsAlt
    if (enough) {
      life.career.licenses.push('cpa')
      say(life, 'good', `The license arrived. You are a CPA after ${cpa.attempts} exam sittings.`)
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
      { id: 'no', label: 'Stay a director', detail: 'The offer may not come again' },
    ],
    data: { cost },
  })
}
export function resolvePartner(life: Life, option: string, cost: number) {
  if (!life.career.job) return say(life, 'bad', 'You lost the job before the partnership papers were signed.')
  if (option === 'no') {
    say(life, 'choice', 'You turned down the partnership. The room got quiet, and then the meeting moved on.')
    life.career.job!.yearsAtLevel += 3
    return
  }
  if (option === 'cash') life.money.cash -= cost
  else addLoan(life, 'practice', 'Partner buy-in loan', cost, LOANS.practice.rate, LOANS.practice.years * 12)
  life.money.firmCapital = cost
  promote(life)
  win(life, `Made partner at ${life.career.job!.employer}`, 100)
}
