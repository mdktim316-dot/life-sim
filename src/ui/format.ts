import { degreeName } from '../engine/cond'
import type { Life } from '../engine/types'
export { money, inline, withArticle } from '../engine/util'
/** Short money for tight spots: $1.24M, $86k, $950. */
export function short(n: number): string {
  const a = Math.abs(n)
  const s = n < 0 ? '-' : ''
  if (a >= 999_500) return `${s}$${Number((a / 1e6).toFixed(a >= 1e7 ? 1 : 2))}M`
  if (a >= 9_950) return `${s}$${Math.round(a / 1000)}k`
  if (a >= 1000) return `${s}$${(a / 1000).toFixed(1).replace(/\.0$/, '')}k`
  return `${s}$${Math.round(a)}`
}
export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`
export const EDU = { none: 'No diploma', ged: 'GED', hs: 'High school diploma', some: 'Some college', associate: 'Associate degree', bachelor: 'Bachelor\'s degree', master: 'Master\'s degree', professional: 'Doctorate or professional degree' }
/** Your highest finished degree by name, or your level of school. */
export const eduName = (life: Life) => degreeName(life) ?? EDU[life.edu.level]
export const GENDER = { she: 'Female', he: 'Male' }
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
