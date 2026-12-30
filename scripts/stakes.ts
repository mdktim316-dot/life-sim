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

/** Everything a choice does, on average, as numbers you can compare. */
function effect(c: Any): Map<string, number> {
  const all = new Map<string, number>()
  const walk = (key: string, v: Any, share: number) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) { for (const [k, x] of Object.entries(v)) walk(`${key}.${k}`, x, share); return }
    const n = typeof v === 'number' ? v : Array.isArray(v) && typeof v[0] === 'number' ? (v[0] + v[v.length - 1]) / 2 : null
    const size = n === null ? 5 : /cash|loan|medical/.test(key) ? n / 2000 : /gpa|Pct|poach/.test(key) ? n * 20 : /skill/.test(key) ? n * 3 : n
    const at = n === null ? `${key}:${JSON.stringify(v)}` : key
    all.set(at, (all.get(at) ?? 0) + size * share)
  }
  for (const o of c.outcomes) {
    const share = o.p ?? 1 / c.outcomes.length
    walk('', o.fx ?? {}, share)
    if (o.follow) walk('follow', JSON.stringify(o.follow), share)
  }
  if (c.cost !== undefined) all.set('cost', 5)
  return all
}
/** The two choices in a card that are most alike, and how far apart they are. Under 3 it does not matter which one you tap. */
export function apart(e: Any): number {
  const all = e.choices.map(effect) as Map<string, number>[]
  let least = Infinity
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    least = Math.min(least, [...new Set([...all[i].keys(), ...all[j].keys()])].reduce((a, k) => a + Math.abs((all[i].get(k) ?? 0) - (all[j].get(k) ?? 0)), 0))
  }
  return least
}
