import type { Life } from '../../engine'
import { gradeName } from '../../engine/systems/child'
import { highSchoolGpa, offersOpen } from '../../engine/systems/school'
import { currentGpa } from '../../engine/cond'
import { isResident } from '../../engine/cond'
import { reviewWord } from '../../engine/systems/career'
import { MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { EDU, plural } from '../format'
import { open } from '../store'

/** School while you are a student, Career after. */
export function CareerScreen({ life }: { life: Life }) {
  const { edu, career, age } = life
  const job = career.job
  const k = edu.k12
  const now = edu.current
  const student = !!k || !!now
  const looking = !k && !career.retired && !isResident(life) && age >= 16
  return (
    <Page title={student || age < 14 ? 'School' : 'Career'}>
      <nav className="menulist">
        {student && <MenuRow icon={icons.school} title="My School" note={k ? `${gradeName(age)}${k.gpaYears && k.stage !== 'elementary' ? `, ${highSchoolGpa(life).toFixed(2)} GPA` : ''}` : `${now!.schoolName}${now!.gpaYears ? `, ${currentGpa(life).toFixed(2)} GPA` : ''}`} onClick={() => open('school')} />}
        {(job || !student) && age >= 16 && <MenuRow icon={icons.career} title="My Job" note={job ? `${job.title}. ${reviewWord(career.perf)}` : career.retired ? 'Retired' : 'Out of work'} onClick={() => open('work')} />}
        {student && !job && age >= 14 && <MenuRow icon={icons.career} title="Part-time job" note={edu.hours === 'none' ? 'None right now' : edu.hours === 'few' ? 'A few hours a week' : 'Most evenings and weekends'} onClick={() => open('work')} />}
        <MenuRow icon={icons.key} title="Education" note={k ? 'Colleges and what they ask for' : EDU[edu.level]} tag={offersOpen(life).length ? 'Accepted' : age === 17 && k ? 'Apply' : undefined} onClick={() => open(student ? 'colleges' : 'school')} />
        {looking && <MenuRow icon={icons.tag} title="Jobs" note={career.openings.length ? `${plural(career.openings.length, 'opening')} this year` : 'Nothing open this year'} tag={!job && !student ? 'Apply' : undefined} onClick={() => open('jobs')} />}
        <MenuRow icon={icons.tower} title="Career paths" note="What every career asks for" onClick={() => open('careers')} />
      </nav>
    </Page>
  )
}
