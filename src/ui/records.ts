// The record book: what each finished life added up to. A number an old life never kept is null, and shows as a dash.
import { careerById } from '../engine/data'
import { familyLine } from '../engine/heir'
import type { PastLife } from '../save/format'

export interface Rec {
  id: string; name: string; job: string; group: string | null; family: string; gen: number; fav: boolean; age: number
  score: number | null; net: number | null; peak: number | null; happy: number | null; kids: number | null; cars: number | null; homes: number | null; pay: number | null; at: number | null
  firm: { sales: number; name: string } | null
}
const num = (n: unknown): number | null => (typeof n === 'number' && Number.isFinite(n) ? n : null)
const len = (...lists: unknown[]): number | null => (lists.every(Array.isArray) ? (lists as unknown[][]).reduce((a, l) => a + l.length, 0) : null)
/** Anything missing from a life saved by an early version reads as unknown instead of breaking the page. */
const safe = <T,>(f: () => T | null): T | null => { try { return f() ?? null } catch { return null } }

function mainGroup(p: PastLife): string | null {
  const years = new Map<string, number>()
  for (const j of p.summary.careerPath) years.set(careerById(j.careerId).group, (years.get(careerById(j.careerId).group) ?? 0) + Math.max(0.5, j.to - j.from))
  return [...years].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}
function read(p: PastLife): Omit<Rec, 'fav' | 'at'> {
  const { life, summary: s } = p
  return {
    id: p.id, name: p.name, age: p.age, job: p.title || 'Never worked', score: num(p.score), net: num(p.netWorth), peak: safe(() => num(s.peakNet)),
    group: safe(() => mainGroup(p)), family: safe(() => familyLine(life)[0]?.name) ?? p.name, gen: safe(() => num(life.setup.from?.gen)) ?? 1,
    happy: safe(() => (p.snapshots.length && p.snapshots.every(x => num(x.happiness) !== null) ? p.snapshots.reduce((a, x) => a + x.happiness, 0) / p.snapshots.length : null)),
    kids: safe(() => (Array.isArray(life.people) ? life.people.filter(x => x.role === 'child').length : null)),
    cars: safe(() => len(s.carsOwned)), homes: safe(() => len(s.homesOwned) ?? len(life.pastHomes, life.homes)),
    pay: safe(() => num(life.career.peakPay) ?? null), firm: safe(() => (life.career.best && num(life.career.best.sales) ? { sales: life.career.best.sales, name: life.career.best.name } : null)),
  }
}
// A finished life never changes, so each one is read once. Two hundred of them open as fast as two
const kept = new Map<string, ReturnType<typeof read>>()
export function recOf(p: PastLife): Rec {
  const key = `${p.id}|${p.age}|${p.score}`
  if (!kept.has(key)) kept.set(key, read(p))
  return { ...kept.get(key)!, fav: !!p.fav, at: num(p.at) }
}

export type SortKey = 'score' | 'net' | 'peak' | 'age' | 'happy' | 'kids' | 'cars' | 'homes' | 'pay' | 'at'
export const SORTS: [SortKey, string][] = [['score', 'Score'], ['net', 'Net worth'], ['peak', 'Peak net worth'], ['age', 'Age'], ['happy', 'Happiness'], ['kids', 'Kids'], ['cars', 'Cars'], ['homes', 'Homes'], ['pay', 'Top salary'], ['at', 'Newest']]
/** Best first, or worst first when flipped. A life that never kept the number goes last either way. */
export function sorted(list: Rec[], key: SortKey, up: boolean): Rec[] {
  return [...list].sort((a, b) => {
    const [x, y] = [a[key], b[key]]
    if (x === null || y === null) return x === y ? (b.score ?? 0) - (a.score ?? 0) : x === null ? 1 : -1
    return (up ? x - y : y - x) || (b.score ?? 0) - (a.score ?? 0)
  })
}
export interface Filter { group: string; family: string; fav: boolean }
export const ALL: Filter = { group: '', family: '', fav: false }
export const sifted = (list: Rec[], f: Filter) => list.filter(r => (!f.group || r.group === f.group) && (!f.family || r.family === f.family) && (!f.fav || r.fav))

export type TopKey = 'score' | 'net' | 'age' | 'happy' | 'kids' | 'cars' | 'firm'
/** Who holds each all-time record. Nobody holds one for having none of something. */
export function holders(list: Rec[]): Record<TopKey, Rec | null> {
  const best = (of: (r: Rec) => number | null) => list.reduce<Rec | null>((top, r) => ((of(r) ?? 0) > (top ? of(top)! : 0) ? r : top), null)
  return { score: best(r => r.score), net: best(r => r.net), age: best(r => r.age), happy: best(r => r.happy), kids: best(r => r.kids), cars: best(r => r.cars), firm: best(r => r.firm?.sales ?? null) }
}
