import { lockOn } from '../../engine/locks'
import { fundStanding } from '../../engine/equity'
import { workNote } from './PeopleScreen'
import type { Life } from '../../engine'
import { fullTitle } from '../../engine/systems/tracks'
import { EQUITY, BUSINESSES, PATHS, SPORTS } from '../../engine/data'
import { aim } from '../../engine/paths'
import { gradeName } from '../../engine/systems/child'
import { highSchoolGpa, offersOpen } from '../../engine/systems/school'
import { gigs } from '../../engine/systems/activities'
import { hourly, partTime, recruiterStanding } from '../../engine/systems/hiring'
import { currentGpa } from '../../engine/cond'
import { openingStanding, reviewWord } from '../../engine/systems/career'
import { active, canDraft, playing, proWord } from '../../engine/systems/pro'
import { Locked, MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { eduName, short } from '../format'
import { open } from '../store'
import { S as SEVERAL, allFirms, runWord, viewAs } from '../../engine/firms'
import { attention } from '../../engine/systems/firm'
import { firmValue } from '../../engine/util'
import { firmRows, madeWord } from './FirmScreen'

const up = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
const flagOf = (life: Life, id: string) => { const k = attention(viewAs(life, id)); return k ? SEVERAL.flags[k] : undefined }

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
  const own = allFirms(life)
  const road = student ? null : (aim(life)?.name ?? (edu.premed && !edu.degrees.some(d => d.schoolType === 'med') ? 'Medical school' : null))
  const fund = fundStanding(life)
  const military = job?.careerId.startsWith('military')
  // Nothing else can be started while a team pays you, so those rows wait
  const ball = active(life)
  const later = 'After you stop playing'
  return (
    <Page title={student || age < 14 ? 'School' : 'Career'}>
      {own.length === 1 && <nav className="menulist mine"><MenuRow icon={icons.box} title="My Business" note={`${up(own[0].job.employer)}, ${own[0].job.firm!.last ? `${madeWord(own[0].job.firm!)} last year` : 'opened this year'}`} tag={flagOf(life, own[0].job.firm!.id)} onClick={() => open('firm', own[0].job.firm!.id)} /></nav>}
      {own.length > 1 && <nav className="menulist mine"><MenuRow icon={icons.box} title="My Businesses" note={`${life.holding?.name ?? 'Everything you own'}, worth about ${short(firmValue(life))}`} onClick={() => open('holding')} />{firmRows(life, true)}</nav>}
      <nav className="menulist">
        {student && <MenuRow icon={icons.book} title="My School" note={k ? `${gradeName(age)}${k.gpaYears && k.stage !== 'elementary' ? `, ${highSchoolGpa(life).toFixed(2)} GPA` : ''}` : `${now!.schoolName}${now!.gpaYears ? `, ${currentGpa(life).toFixed(2)} GPA` : ''}`} onClick={() => open('school')} />}
        {life.sport.team && student ? <MenuRow icon={icons.ball} title="My Team" note={`${SPORTS.sports[life.sport.team.sport].name}, ${k ? gradeName(age).toLowerCase() : now!.schoolName}`} onClick={() => open('team')} /> : (life.edu.k12 || life.age < 5) && <Locked life={life} id="team" icon={icons.ball} />}
        {!lockOn(life, 'job') || (!student && age >= 16) ? <MenuRow icon={icons.career} title="My Job" note={job && playing(life) ? proWord(life) : job ? `${fullTitle(life)}. ${job.firm ? runWord(career.perf) : reviewWord(career.perf)}` : career.retired ? 'Retired' : 'Out of work'} onClick={() => open('work')} /> : <Locked life={life} id="job" icon={icons.career} />}
        {life.sport.pro && !job?.careerId.startsWith('pro_') && <MenuRow icon={icons.ball} title={life.sport.pro.at === 'done' ? 'Playing Days' : 'My Pro Career'} note={proWord(life)} onClick={() => open('pro')} />}
        {!student && age < 16 && <MenuRow dim icon={icons.book} title="My School" note="Kindergarten starts at 5" onClick={() => open('school')} />}
        {road && age >= 16 && <MenuRow icon={icons.book} title={road} note="What you need to get in" tag="Your path" onClick={() => open('school')} />}
        <MenuRow dim={!life.fund && job?.careerId !== 'private_equity' && fund.status !== 'ready'} icon={icons.bank} title={life.fund?.own ? life.fund.at : 'Private Equity'} note={life.fund ? life.fund.own ? 'Your firm, and the companies it owns' : 'The deals you bring in and look after' : fund.status === 'ready' ? 'You could raise a fund of your own' : `To unlock: work in it, or sell a business for ${short(EQUITY.own.sold)}`} onClick={() => open('fund')} />
        {life.contacts.length > 0 ? <MenuRow icon={icons.people} title="People from Work" note={workNote(life)} onClick={() => open('contacts')} /> : <Locked life={life} id="coworkers" icon={icons.people} />}
        {!lockOn(life, 'resume') ? <MenuRow icon={icons.star} title="My Resume" note="School, work and awards on one page" onClick={() => open('resume')} /> : <Locked life={life} id="resume" icon={icons.star} />}
        <MenuRow icon={icons.cap} title="Education" note={student || age < 5 ? 'College, grad school, trades and the rest' : eduName(life)} tag={offersOpen(life).length ? 'Accepted' : age === 17 && k ? 'Apply' : undefined} onClick={() => open('education')} />
        <MenuRow dim={age < 16 || ball} icon={icons.tag} title="Jobs" note={ball ? later : age < 16 ? 'Openings show up at 16' : career.retired ? 'You are retired' : `${career.openings.length} openings, ${ready === 0 ? 'none you qualify for yet' : `${ready} you qualify for`}`} tag={!job && !student && age >= 18 && !career.retired ? 'Apply' : undefined} onClick={() => open('jobs')} />
        <MenuRow dim={age < 14 || ball} icon={icons.clock} title="Part-Time Jobs" note={ball ? later : part ? `${part.title}, $${hourly(life, part).toFixed(2)} an hour` : age < 14 ? 'From 14' : 'A few hours a week, by the hour'} onClick={() => open('parttime')} />
        <MenuRow dim={!gigs(life).length} icon={icons.gig} title="Gigs" note={age < 6 ? 'From 6' : 'Quick money, no boss'} onClick={() => open('gigs')} />
        <MenuRow dim={rec.status !== 'ready' || ball} icon={icons.call} title="Recruiter" note={ball ? later : rec.status === 'ready' ? (life.memory.flags.recruiter === life.turn ? 'Called this year' : 'One call a year. Say what you want') : `After ${PATHS.recruiter.years} years of work`} onClick={() => open('recruiter')} />
        <MenuRow dim={age < 18 || ball} icon={icons.box} title="Start a Business" note={ball ? later : own.length ? 'Open another one next to what you have' : age < 18 ? 'From 18, with some savings' : `${BUSINESSES.length} kinds, from a cleaning van to a car dealership`} onClick={() => open('business')} />
        <MenuRow dim={(age < 17 && !military) || ball} icon={icons.medal} title="Military" note={ball ? later : military ? job!.title : age < 17 ? 'From 17, with a diploma' : 'Enlist, or go in as an officer'} onClick={() => open('military')} />
        <MenuRow icon={icons.star} title="Special Careers" note={PATHS.special.slice(0, 3).map((s, i) => (i ? s.name.toLowerCase() : s.name)).join(', ')} tag={canDraft(life) ? 'Draft' : undefined} onClick={() => open('special')} />
        <MenuRow icon={icons.ladder} title="Career Ladders" note="Every job from first day to the top" onClick={() => open('ladders')} />
      </nav>
    </Page>
  )
}
