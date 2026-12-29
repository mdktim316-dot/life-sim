import { CPA, balance, clubById } from '../data'
import type { Effort, Hours, Life, Study, TeamWork } from '../types'
import { clamp } from '../util'
import { effortOptions } from './career'
import { kidHours } from './people'
import { commuteHours } from './rentals'
import { trackLoad } from './tracks'
import { firmLoad } from '../firms'
import { teamHours } from './sport'

export interface Plan { study?: Study; tutor?: boolean; club?: string | null; hours?: Hours; effort?: Effort; work?: TeamWork; extras?: string[] }
/** Hours a week that are really yours, after school, work, sleep and chores. */
export function freeHours(life: Life, over: Plan = {}): number {
  const c = balance(life).school
  const { edu, career } = life
  const study = over.study ?? edu.study
  const club = over.club === undefined ? edu.club : over.club
  let free = c.free.none
  if (edu.k12) {
    free = c.free.k12
    if (edu.k12.stage === 'elementary') return free
  } else if (edu.current) free = edu.current.level === 'professional' ? c.free.med : c.free.college
  if (edu.k12 || edu.current) {
    free -= c.study[study].hours + ((over.tutor ?? edu.tutor) ? c.tutorHours : 0) + (club ? clubById(club).hours : 0) + c.jobHours[over.hours ?? edu.hours] + teamHours(life, over)
    if (edu.current && edu.premed && edu.current.level === 'bachelor') free -= 3
  }
  else free -= c.jobHours[over.hours ?? edu.hours]
  if (career.job) free -= effortOptions(career.job.careerId).options.find(o => o.id === (over.effort ?? career.effort))!.hours + trackLoad(life).hours + firmLoad(life).hours
  if (edu.studyMcat || edu.studyTest) free -= 5
  if (career.cpa.sections.length && career.job) free -= CPA.study.find(s => s.id === career.cpa.study)!.hours * 0.5
  return Math.round(clamp(free - kidHours(life) - commuteHours(life), 0, 80))
}
/** How much of your free time plan really happens. Long weeks leave less of it. */
export const timeRoom = (life: Life) => (life.career.job && !life.edu.current ? clamp(freeHours(life) / balance(life).work.fullHours, balance(life).work.leastRoom, 1) : 1)
