// What kind of business it is on paper: how the kinds compare for one business, what it costs to change, and who could be your partner. Changes nothing.
import { FORMS, TAXES, careerById, type FormRow } from './data'
import type { Firm, FormId, Life, Person } from './types'
import { atLeast, judge, must, type Need, type Standing } from './req'
import { allFirms, firmOf, formFee, formName, formOf, gearOf, mineOf, payOut, stockOf, takeOf, taxedAs, valueOf } from './firms'
import { budget } from './systems/budget'
import { worthOf } from './systems/worth'
import { clamp, money, round } from './util'

export type FormPick = { form: FormId; asS?: true }
export const PICKS: FormPick[] = [...FORMS.list.map(f => ({ form: f.id })), { form: 'llc', asS: true }]
export const samePick = (a: Pick<Firm, 'form' | 'asS'>, b: FormPick) => (a.form ?? 'llc') === b.form && !!a.asS === !!b.asS
export const riskRow = (careerId: string) => FORMS.risks.find(r => r.kinds.includes(careerId))!
/** Yearly odds of a claim big enough to hurt. */
export const claimOdds = (f: Pick<Firm, 'careerId' | 'places' | 'owners' | 'form'>) => clamp(riskRow(f.careerId).odds * Math.pow(f.places, FORMS.claims.grow) * (1 + (formOf(f).id === 'gp' && f.owners?.length ? FORMS.claims.partner : 0)), 0, FORMS.claims.most)
export const riskWord = (careerId: string) => FORMS.risk.words[FORMS.risk.at.filter(n => riskRow(careerId).odds * 1.5 >= n).length]
/** Whether trouble at it can reach your savings. A parent company is the partner on paper, so it stops there. */
export const exposed = (life: Life, f: Pick<Firm, 'form'>) => !formOf(f).protect && !life.holding
/** Funds and companies can't own part of an S-corp, and they don't go into general partnerships. */
export const fundsCan = (f: Pick<Firm, 'form' | 'asS'>) => taxedAs(f) !== 's' && formOf(f).id !== 'gp'

export interface Compared { pick: FormPick; row: FormRow; name: string; take: number; fee: number; payroll: number; income: number; keep: number }
/** One normal year of this business under every kind, down to what you keep. The rest of your life stays the same, so the difference is the kind. */
export function compare(life: Life, f: Firm): Compared[] {
  const without: Life = { ...life, firms: life.firms.filter(o => o.job.firm!.id !== f.id), career: { ...life.career, job: life.career.job?.firm?.id === f.id ? null : life.career.job } }
  const taxOf = (l: Life) => { const lines = budget(l).parts.find(p => p.name === 'Taxes')?.lines ?? []; const pay = lines.find(x => x[0].startsWith('Social'))?.[1] ?? 0; return { pay, all: lines.reduce((n, x) => n + x[1], 0) } }
  const base = taxOf(without)
  return PICKS.map(pick => {
    const g: Firm = { ...f, form: pick.form, asS: pick.asS }
    const p = payOut(g)
    // As a second business its pay is counted the same way whether or not you also have a job
    const job = { careerId: g.careerId, level: 0, title: '', employer: g.name, pool: 'any', pay: takeOf(g), yearsAtLevel: 0, years: 0, startAge: life.age, boss: '', stressShift: 0, firm: g }
    const t = taxOf({ ...without, firms: [...without.firms, { job, perf: 60 }] })
    const payroll = Math.round(t.pay - base.pay)
    const income = Math.round(t.all - base.all - (t.pay - base.pay)) + p.tax
    // What stays in a C-corporation still owes the tax on a dividend the day you take it out
    const later = p.corp ? Math.round(p.kept * TAXES.capitalGains.rate) : 0
    const home = p.salary + p.dist + p.div + p.kept - later
    return { pick, row: formOf(g), name: formName(g), take: takeOf(g), fee: formFee(g), payroll, income: income + later, keep: home - payroll - (income - p.corp) }
  })
}
/** The one a CPA would pick, and why. */
export function advise(life: Life, f: Firm): { best: Compared; why: string; more: number } {
  const alone = !f.owners?.length && mineOf(f) === 1
  const all = compare(life, f)
  const now = all.find(c => samePick(f, c.pick))!
  // A partnership with no wall around your savings has to be a lot better to be worth it, and it never is
  const open = all.filter(c => c.row.protect && changeStanding(life, f, c.pick, undefined, true).status === 'ready' || c === now && c.row.protect)
  const best = open.reduce((a, b) => (b.keep > a.keep + 500 ? b : a), open.find(c => c === now) ?? open[0])
  const other = [...open].filter(c => c !== best).sort((a, b) => b.keep - a.keep)[0]
  const s = taxedAs(best.pick) === 's'
  const why = !now.row.protect && best !== now ? `Right now anybody ${f.name} owes can come after your savings. ${best.name} stops that.`
    : s ? `Only your salary owes payroll tax, so you keep about ${money(Math.max(0, best.keep - all.find(c => c.pick.form === 'llc' && !c.pick.asS)!.keep))} more a year than with a plain LLC.${alone ? '' : ' It only works while people own it, not funds.'}`
    : best.pick.form === 'llc' ? `At this size an S-corp would cost more in paperwork than it saves${other ? `, and you keep ${money(Math.max(0, best.keep - other.keep))} more than the next best` : ''}.`
    : `You leave a lot of the profit inside, and there it is taxed once at ${Math.round(FORMS.tax.corp * 100)}%.`
  return { best, why, more: best.keep - now.keep }
}

// ---- Changing it ----
/** What the paperwork and the tax bill come to. A corporation that stops being one is taxed as if it sold everything and handed you the money. */
export function changeCost(life: Life, f: Firm, to: FormPick) {
  const own = allFirms(life).find(o => o.job.firm!.id === f.id)
  const fee = formOf(to).start + (to.asS ? FORMS.sTax.start : 0) || FORMS.sTax.start
  const was = formOf(f).id
  const leaves = (was === 'c' || was === 's') && to.form !== 'c' && to.form !== 's'
  if (!leaves || !own) return { fee, tax: 0 }
  const gain = Math.max(0, valueOf(f, own.perf) - f.fund - (gearOf(f) + stockOf(f)) * mineOf(f))
  const corp = was === 'c' ? gain * FORMS.tax.corp : 0
  return { fee, tax: round(corp + (gain - corp + (was === 'c' ? f.fund : 0)) * TAXES.capitalGains.rate, 100) }
}
export function changeStanding(life: Life, f: Firm, to: FormPick, partner?: string, look = false): Standing {
  const needs: Need[] = []
  const row = formOf(to)
  if (row.partner && !f.owners?.some(o => o.kind !== 'member')) needs.push(must('A partner', !!partner && partnerStanding(life, life.people.find(p => p.id === partner), 0).status === 'ready', partner ? 'Not ready' : 'Nobody yet', 'It takes at least two people.', 'One person'))
  if (taxedAs(to) === 's') {
    if (f.mine !== undefined && f.mine < 1 - (f.owners ?? []).reduce((n, o) => n + o.share, 0) - 0.001) needs.push(must('Owners who are people', false, 'A fund owns part of it', 'Most companies and funds can\'t own part of an S-corp.', 'Only people'))
    if (f.leftS !== undefined && life.turn - f.leftS < FORMS.sTax.wait) needs.push(must('Years since you gave it up', false, `${life.turn - f.leftS}`, 'Once you stop being taxed as an S-corp, you wait to ask again.', `${FORMS.sTax.wait}`))
  }
  if (f.formed === life.turn) needs.push(must('This year\'s paperwork', false, 'Changed already', 'One change a year.', 'Not changed yet'))
  if (!look) { const { fee, tax } = changeCost(life, f, to); needs.push(atLeast('Cash', fee + tax, life.money.cash, 0, money, 'The paperwork and the tax come out of your own account.')) }
  return judge(needs)
}
/** Going into business with somebody: how close you are and whether they have the money. */
export function partnerStanding(life: Life, p: Person | undefined, put: number): Standing {
  const taken = !!p && allFirms(life).some(o => o.job.firm!.owners?.some(x => x.id === p.id))
  return judge([
    must('Grown up', !!p && p.alive && p.age >= 21, p ? `${p.age}` : 'Nobody', undefined, '21'),
    atLeast('How close you are', FORMS.split.close, p?.rel ?? 0, 0, n => `${Math.round(n)}`),
    must('Free for it', !taken, taken ? 'Already your partner' : 'Yes', undefined, 'Not in another business of yours'),
    atLeast('Savings', put, p ? worthOf(p).saved : 0, 0, money),
  ])
}
export const couldPartner = (life: Life) => life.people.filter(p => p.alive && p.age >= 21 && p.role !== 'mother' && p.role !== 'father' && p.rel >= 40).sort((a, b) => b.rel - a.rel)
/** Their part of the money it takes to open one. */
export const partnerPut = (careerId: string, share: number) => round((careerById(careerId).startCost ?? 0) * (1 - share), 100)

// ---- The CPA ----
const isCpa = (p: Person) => !!p.work && FORMS.cpa.careers.includes(p.work.careerId)
export function cpaDeal(life: Life): { fee: number; who: Person | null; mine: boolean } {
  if (life.career.licenses.includes('cpa')) return { fee: 0, who: null, mine: true }
  const who = life.people.filter(p => p.alive && p.age >= 24 && p.rel >= FORMS.cpa.close && isCpa(p)).sort((a, b) => b.rel - a.rel)[0] ?? null
  return { fee: Math.round(FORMS.cpa.fee * (who ? FORMS.cpa.friend : 1)), who, mine: false }
}
/** Advice stays good for a while, and then the business or the rules have moved on. */
export const advised = (life: Life, at?: number) => at !== undefined && life.turn - at < FORMS.cpa.good
export const advisedOn = (life: Life, careerId: string) => advised(life, life.advice?.[careerId])
export const firmFormWord = (life: Life) => formName(firmOf(life)!)
