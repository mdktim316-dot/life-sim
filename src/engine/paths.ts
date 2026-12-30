// Which career paths a life has actually chosen. Screens use this so nobody sees the MCAT, the bar exam or a union book that has nothing to do with them.
import type { Life } from './types'
import { gradProgram, careerById, type GradProgram } from './data'
import { collegeDegree, isAero } from './cond'

const ACCOUNTING = ['public_tax', 'public_audit', 'industry_accounting', 'cpa_firm']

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
/** The professional school you said you are working toward, until you have the degree. Medicine keeps its own list. */
export const aim = (life: Life): GradProgram | null => {
  const p = life.edu.path ? gradProgram(life.edu.path) : undefined
  return p && !life.edu.degrees.some(d => d.schoolType === p.id) ? p : null
}
/** A school that only makes sense on a path you have not chosen. It stays one line in the Education menu until you do. */
export function schoolFits(life: Life, programId: string): boolean {
  const p = gradProgram(programId)
  if (!p) return true
  const job = life.career.job
  if (programId === 'med') return onPath(life, 'medicine')
  if (programId.startsWith('aero_')) return life.edu.path === programId || (!!job && isAero(job.careerId)) || (!job && (life.edu.current?.major ?? collegeDegree(life)?.major) === 'aerospace_engineering')
  if (programId === 'macc') return onPath(life, 'accounting')
  // The next school in the line of work you are in, like nurse practitioner school for a nurse
  if (programId === 'msn' && job && careerById(job.careerId).group === 'nursing') return true
  return life.edu.path === programId
}
