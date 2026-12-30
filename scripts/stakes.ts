/**
 * How much is really at stake in a pop-up. 1 is the least that is worth stopping a year for:
 * about $2,000, a real step in a job, a relationship or a body, or the next part of a long story.
 * Mood alone almost never gets there. A mark next to a word is how far it has to move.
 */
const STATS: Record<string, number> = { health: 5, stress: 20, happiness: 20 }
const MARKS: Record<string, number> = { perf: 6, network: 8, impact: 8, skill: 1.5, scout: 2, pop: 6, gpa: 0.05, prof: 7, carCondition: 12, homeCondition: 12, credit: 20, fit: 6, placeCondition: 12 }
const ALWAYS = ['medical', 'loan', 'payPct', 'losejob', 'promote', 'poach', 'track', 'offer', 'trouble', 'endFriend', 'rentPct', 'homeValuePct', 'family', 'out', 'toBrokerage', 'newSchool', 'accident', 'car', 'found', 'club', 'baby', 'bankruptcy', 'brokeragePct', 'placeSafety', 'win']
const CASH = { kid: 300, grown: 2000 }

type Any = any
function dollars(v: Any, kid: boolean, amounts: Any): number {
  if (typeof v === 'string') {
    const [name, times] = v.replace(/^-/, '').split('*')
    return amounts[name] === undefined ? 1 : dollars(amounts[name], kid, {}) * Number(times ?? 1)
  }
  if (Array.isArray(v)) return Math.max(...v.map(x => Math.abs(x))) / (kid ? CASH.kid : CASH.grown)
  return typeof v === 'number' ? Math.abs(v) / (kid ? CASH.kid : CASH.grown) : 1
}
function outcome(o: Any, kid: boolean, amounts: Any): number {
  const fx = o.fx ?? {}
  const by = (group: Any, mark: (key: string) => number) => Object.entries(group ?? {}).map(([k, v]) => (typeof v === 'number' ? Math.abs(v) / mark(k) : 1))
  return Math.max(0,
    ...by(fx.stats, k => STATS[k] ?? 8),
    ...by(fx.rel, k => (['friend', 'roomie', 'ex', 'inlaws', 'all'].includes(k) ? 10 : 8)),
    ...by(fx.kid, () => 7), ...by(fx.aero, () => 8), ...by(fx.coach, k => (k === 'craft' ? 3 : 8)), ...by(fx.firm, () => 7), ...by(fx.pro, k => (['fans', 'chem', 'wear'].includes(k) ? 6 : 0.01)),
    ...Object.entries(MARKS).map(([k, mark]) => Math.abs(fx[k] ?? 0) / mark),
    fx.cash === undefined ? 0 : dollars(fx.cash, kid, amounts),
    ALWAYS.some(k => k in fx) || fx.flag?.includes('voucher') || o.follow ? 1 : 0)
}
/** The most any choice in it can change. */
export function stakes(e: Any): number {
  const age = e.when.age
  const kid = !!age && age[1] !== null && age[1] <= 18
  const amounts = e.amounts ?? {}
  return Math.max(...(e.choices ?? [e]).map((c: Any) => Math.max(c.cost === undefined ? 0 : dollars(c.cost, kid, amounts), ...c.outcomes.map((o: Any) => outcome(o, kid, amounts)))))
}
