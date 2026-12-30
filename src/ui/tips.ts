// Which tip a new player sees next. One at a time, one a year, and only once the thing it is about matters.
import guide from '../data/guide.json'
import type { Life } from '../engine'

export interface Tip { id: string; from: number; when?: string; text: string }
/** `last` is the age the newest one was put away at, so the next waits a year */
export interface Tips { on: boolean; seen: string[]; last: number | null }
export const TIPS: Tip[] = guide.tips

const student = (life: Life) => !!life.edu.k12 || !!life.edu.current
const matters = (life: Life, when?: string) =>
  when === 'school' ? student(life) : when === 'career' ? !student(life) && !life.career.retired : when === 'money' ? !!life.career.job || life.age >= 18 : when === 'business' ? !!life.career.job?.firm : when !== 'choice'

export function tipFor(life: Life, tips: Tips): Tip | null {
  if (!tips.on || life.dead || tips.last === life.age) return null
  return TIPS.find(t => !tips.seen.includes(t.id) && life.age >= t.from && matters(life, t.when)) ?? null
}
export const choiceTip = (tips: Tips): Tip | null => (tips.on && !tips.seen.includes('choice') ? TIPS.find(t => t.id === 'choice')! : null)
/** The page a tip points at. Opening it says the tip did its job. */
export const pointsAt = (id: string) => (id === 'school' || id === 'business' ? 'career' : id)

const KEY = 'odometer-tips'
/** On for somebody new, off for anyone who already has a life here. */
export function loadTips(fresh: boolean): Tips {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (t && typeof t.on === 'boolean' && Array.isArray(t.seen)) return { on: t.on, seen: t.seen.filter((x: unknown) => typeof x === 'string'), last: typeof t.last === 'number' ? t.last : null }
  } catch { /* Private browsing. A new player still gets the tips. */ }
  return { on: fresh, seen: [], last: null }
}
export function saveTips(t: Tips) {
  try { localStorage.setItem(KEY, JSON.stringify(t)) } catch { /* Same as above. */ }
}
