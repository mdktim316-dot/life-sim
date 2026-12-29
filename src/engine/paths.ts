// Which career paths a life has actually chosen. Screens use this so nobody sees the MCAT, the CPA exam or a union book that has nothing to do with them.
import type { Life } from './types'
import { collegeDegree } from './cond'

const ACCOUNTING = ['public_tax', 'public_audit', 'industry_accounting']
/** The grad programs that belong to one path. Everything else is open to anyone with the degree for it. */
const SCHOOL_PATH: Record<string, string> = { med: 'medicine', macc: 'accounting' }

export function onPath(life: Life, path: string): boolean {
  const { edu, career } = life
  const job = career.job?.careerId
  if (path === 'medicine') return edu.premed || edu.current?.programId === 'med' || career.licenses.includes('physician') || job === 'medicine' || (edu.degrees.some(d => d.schoolType === 'med') && !job)
  if (path === 'accounting') {
    if (job && ACCOUNTING.includes(job)) return true
    const studied = (edu.current?.major ?? collegeDegree(life)?.major) === 'accounting'
    return studied && (!job || !!edu.current) || Object.keys(career.cpa.passed).length > 0 || career.cpa.sections.length > 0
  }
  return job === path
}
/** A school that only makes sense on a path you have not chosen. It stays one line in the Education menu until you do. */
export const schoolFits = (life: Life, programId: string) => !(programId in SCHOOL_PATH) || onPath(life, SCHOOL_PATH[programId])
