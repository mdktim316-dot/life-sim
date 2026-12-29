// Requirements a player can see and meet. Meet them and it happens. Luck only decides close calls just below the line.
import { clamp, lerp } from './util'

export interface Need { label: string; need: string; have: string; ok: boolean; close: boolean; gap: number; tip?: string }
export interface Standing { needs: Need[]; status: 'ready' | 'close' | 'no'; odds: number }

/** A number to reach. Anything within `margin` below it is a close call. */
export function atLeast(label: string, need: number, have: number, margin: number, show: (n: number) => string, tip?: string): Need {
  const short = need - have
  const ok = short <= 1e-9
  return { label, need: show(need), have: show(have), ok, close: !ok && short <= margin, gap: ok || margin <= 0 ? 0 : clamp(short / margin, 0, 1), tip }
}
/** Something you have or you don't. */
export const must = (label: string, ok: boolean, have: string, tip?: string, need = 'Yes'): Need => ({ label, need, have, ok, close: false, gap: 0, tip })

export function judge(needs: Need[]): Standing {
  const missing = needs.filter(n => !n.ok)
  if (!missing.length) return { needs, status: 'ready', odds: 1 }
  if (missing.some(n => !n.close)) return { needs, status: 'no', odds: 0 }
  return { needs, status: 'close', odds: Math.round(missing.reduce((p, n) => p * lerp(0.75, 0.25, n.gap), 1) * 100) / 100 }
}
/** "GPA 3.70 needed, you have 3.50" */
export const needLine = (n: Need) => `${n.label} ${n.need} needed, you have ${n.have}`
export const missingLine = (s: Standing) => s.needs.filter(n => !n.ok).map(needLine).join('. ')
export const gpaText = (n: number) => n.toFixed(2)
export const whole = (n: number) => String(Math.round(n))
