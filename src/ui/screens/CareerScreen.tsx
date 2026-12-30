import type { Life } from '../../engine'
import { fullTitle } from '../../engine/systems/tracks'
import { BUSINESSES, PATHS } from '../../engine/data'
import { aim } from '../../engine/paths'
import { gradeName } from '../../engine/systems/child'
import { highSchoolGpa, offersOpen } from '../../engine/systems/school'
import { gigs } from '../../engine/systems/activities'
import { hourly, partTime, recruiterStanding } from '../../engine/systems/hiring'
import { currentGpa } from '../../engine/cond'
import { openingStanding, reviewWord } from '../../engine/systems/career'
import { active, canDraft, playing, proWord } from '../../engine/systems/pro'
import { MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { eduName } from '../format'
import { open } from '../store'
import { runWord } from '../../engine/firms'
import { firmLine } from './FirmScreen'

/** Everything to do with learning and earning, one line each. The rows never move, so your thumb learns them. */
export function CareerScreen({ life }: { life: Life }) {
  const { edu, career, age } = life
  const job = career.job
  const k = edu.k12
  const now = edu.current
  const student = !!k || !!now
  const part = partTime(career.part)
  const ready = career.openings.filter(o => openingStanding(life, o).status === 'ready').length
  const rec = recruiterStanding(life)
  const firm = job && BUSINESSES.some(b => b.id === job.careerId)
  const road = student ? null : (aim(life)?.name ?? (edu.premed && !edu.degrees.some(d => d.schoolType === 'med') ? 'Medical school' : null))
  const military = job?.careerId.startsWith('military')
  // Nothing else can be started while a team pays you, so those rows wait
  const ball = active(life)
  const later = 'After you stop playing'
  return (
    <Page title={student || age < 14 ? 'School' : 'Career'}>
      <nav className="menulist">
        {student && <MenuRow icon={icons.book} title="My School" note={k ? `${gradeName(age)}${k.gpaYears && k.stage !== 'elementary' ? `, ${highSchoolGpa(life).toFixed(2)} GPA` : ''}` : `${now!.schoolName}${now!.gpaYears ? `, ${currentGpa(life).toFixed(2)} GPA` : ''}`} onClick={() => open('school')} />}
        {(job || !student) && age >= 16 && <MenuRow icon={icons.career} title="My Job" note={job && playing(life) ? proWord(life) : job ? `${fullTitle(life)}. ${job.firm ? runWord(career.perf) : reviewWord(career.perf)}` : career.retired ? 'Retired' : 'Out of work'} onClick={() => open('work')} />}
        {life.sport.pro && !job?.careerId.startsWith('pro_') && <MenuRow icon={icons.ball} title={life.sport.pro.at === 'done' ? 'Playing Days' : 'My Pro Career'} note={proWord(life)} onClick={() => open('pro')} />}
        {firm && <MenuRow icon={icons.box} title="My Business" note={firmLine(life)} onClick={() => open('firm')} />}
        {!student && age < 16 && <MenuRow dim icon={icons.book} title="My School" note="Kindergarten starts at 5" onClick={() => open('school')} />}
        {road && age >= 16 && <MenuRow icon={icons.book} title={road} note="What you need to get in" tag="Your path" onClick={() => open('school')} />}
        {(age >= 18 || career.history.length > 0 || (career.parts?.length ?? 0) > 0 || !!career.part) && <MenuRow icon={icons.star} title="My Resume" note="School, work and awards on one page" onClick={() => open('resume')} />}
        <MenuRow icon={icons.cap} title="Education" note={student || age < 5 ? 'College, grad school, trades and the rest' : eduName(life)} tag={offersOpen(life).length ? 'Accepted' : age === 17 && k ? 'Apply' : undefined} onClick={() => open('education')} />
        <MenuRow dim={age < 16 || ball} icon={icons.tag} title="Jobs" note={ball ? later : age < 16 ? 'Openings show up at 16' : career.retired ? 'You are retired' : `${career.openings.length} openings, ${ready === 0 ? 'none you qualify for yet' : `${ready} you qualify for`}`} tag={!job && !student && age >= 18 && !career.retired ? 'Apply' : undefined} onClick={() => open('jobs')} />
        <MenuRow dim={age < 14 || ball} icon={icons.clock} title="Part-Time Jobs" note={ball ? later : part ? `${part.title}, $${hourly(life, part).toFixed(2)} an hour` : age < 14 ? 'From 14' : 'A few hours a week, by the hour'} onClick={() => open('parttime')} />
        <MenuRow dim={!gigs(life).length} icon={icons.gig} title="Gigs" note={age < 6 ? 'From 6' : 'Quick money, no boss'} onClick={() => open('gigs')} />
        <MenuRow dim={rec.status !== 'ready' || ball} icon={icons.call} title="Recruiter" note={ball ? later : rec.status === 'ready' ? (life.memory.flags.recruiter === life.turn ? 'Called this year' : 'One call a year. Say what you want') : `After ${PATHS.recruiter.years} years of work`} onClick={() => open('recruiter')} />
        <MenuRow dim={age < 18 || ball} icon={icons.box} title="Start a Business" note={ball ? later : firm ? 'Sell this one and open something else' : age < 18 ? 'From 18, with some savings' : `${BUSINESSES.length} kinds, from a cleaning van to a car dealership`} onClick={() => open('business')} />
        <MenuRow dim={(age < 17 && !military) || ball} icon={icons.medal} title="Military" note={ball ? later : military ? job!.title : age < 17 ? 'From 17, with a diploma' : 'Enlist, or go in as an officer'} onClick={() => open('military')} />
        <MenuRow icon={icons.star} title="Special Careers" note={PATHS.special.slice(0, 3).map((s, i) => (i ? s.name.toLowerCase() : s.name)).join(', ')} tag={canDraft(life) ? 'Draft' : undefined} onClick={() => open('special')} />
        <MenuRow icon={icons.ladder} title="Career Ladders" note="Every job from first day to the top" onClick={() => open('ladders')} />
      </nav>
    </Page>
  )
}
