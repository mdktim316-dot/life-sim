import type { Life } from '../../engine'
import { careerById, cityById } from '../../engine/data'
import { highSchoolGpa } from '../../engine/systems/school'
import { gradeName } from '../../engine/systems/child'
import { currentGpa } from '../../engine/cond'
import { reviewWord } from '../../engine/systems/career'
import { timeLeft } from '../../engine/systems/activities'
import { MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { money, plural } from '../format'
import { open, showTab } from '../store'

/** The front door to everything you can do. Rows appear as you get old enough for them. */
export function ActionsScreen({ life }: { life: Life }) {
  const { edu, career, age } = life
  const job = career.job
  const student = !!edu.k12 || !!edu.current
  const schoolNote = edu.k12 ? `${gradeName(age)}${edu.k12.gpaYears && edu.k12.stage !== 'elementary' ? `, ${highSchoolGpa(life).toFixed(2)} GPA` : ''}` : edu.current ? `${edu.current.schoolName}${edu.current.gpaYears ? `, ${currentGpa(life).toFixed(2)} GPA` : ''}` : 'Degrees, licenses and what they ask for'
  const workNote = job ? `${job.title}. ${reviewWord(career.perf)}` : career.retired ? 'Retired' : student ? (edu.hours === 'none' ? 'Part-time jobs and careers to aim for' : 'Working part time') : `Out of work. ${plural(career.openings.length, 'opening')}`
  const alive = life.people.filter(p => p.alive)
  return (
    <Page title="Actions" aside={`${timeLeft(life)} free hours a week`}>
      <nav className="menulist">
        {age >= 5 && <MenuRow icon={icons.school} title="School" note={schoolNote} onClick={() => open('school')} tag={age === 17 && edu.k12 ? 'Apply' : undefined} />}
        {age >= 14 && <MenuRow icon={icons.career} title="Work" note={workNote} onClick={() => open('work')} tag={!job && !student && !career.retired ? 'Apply' : undefined} />}
        {age >= 16 && <MenuRow icon={icons.shopping} title="Shopping" note="Cars, homes, and selling what you own" onClick={() => open('shopping')} />}
        {age >= 9 && <MenuRow icon={icons.money} title="Money" note={`${money(life.money.cash)} in the bank${life.money.loans.length ? `, ${plural(life.money.loans.length, 'loan')}` : ''}`} onClick={() => open('money')} />}
        {age >= 18 && <MenuRow icon={icons.home} title="Home and city" note={`${{ parents: 'With your family', campus: 'On campus', roommates: 'With roommates', alone: 'Your own apartment', barracks: 'On base', own: 'Your own place' }[life.housing]} in ${cityById(life.city).name}`} onClick={() => open('home')} />}
        {age >= 4 && <MenuRow icon={icons.mind} title="Mind and Body" note={age < 13 ? 'Play, read, practice' : 'Gym, sleep, therapy, time off'} onClick={() => open('mind')} />}
        {age >= 3 && <MenuRow icon={icons.people} title="People" note={alive.length ? `${plural(alive.length, 'person').replace('persons', 'people')} in your life` : 'Nobody close right now'} onClick={() => showTab('people')} />}
        {age >= 11 && <MenuRow icon={icons.give} title="Give back" note="Volunteer, coach, mentor, donate" onClick={() => open('give')} />}
      </nav>
      {age < 18 && <p className="note pad">{age < 3 ? 'You are a baby. Nap, eat, get carried around. Age up and there will be more to do.' : 'More opens up as you get older.'}</p>}
    </Page>
  )
}
export const jobName = (life: Life) => (life.career.job ? careerById(life.career.job.careerId).name : '')
