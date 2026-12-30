import type { FreeTime, Life } from '../../engine'
import type { Activity } from '../../engine/data'
import { lockedActivities, activitiesFor, activityBlock, activityCost, doneThisYear, timeLeft } from '../../engine/systems/activities'
import { timeRoom } from '../../engine/systems/time'
import { Locked, LockItem, Page, Pick, Section } from '../parts'
import { money } from '../format'
import { act } from '../store'

const EFFECT: Record<string, string> = { health: 'Health', happiness: 'Happiness', smarts: 'Smarts', looks: 'Looks', discipline: 'Discipline', reputation: 'Reputation', stress: 'Stress' }
const schoolish = (a: Activity) => [...(a.fx.pop ? ['Popularity'] : []), ...(a.fx.prof ? ['Professors'] : []), ...(a.fx.network && a.menu === 'school' ? ['Network'] : []), ...(a.fx.rel && a.menu === 'school' ? ['Closer friends'] : [])]
const effects = (a: Activity) => [...schoolish(a), ...Object.entries(a.fx.stats ?? {}).filter(([k, v]) => (k === 'stress' ? (v as number) < 0 : (v as number) > 0)).map(([k]) => (k === 'stress' ? 'Less stress' : EFFECT[k])), ...(a.fx.impact ? ['Impact'] : [])].slice(0, 3).join(', ')

export function ActivityList({ life, menu }: { life: Life; menu: Activity['menu'] }) {
  return (
    <div className="list">
      {activitiesFor(life, menu).map(a => {
        const done = doneThisYear(life, a.id)
        const cost = activityCost(life, a)
        const block = done ? null : activityBlock(life, a)
        const poor = !!block && cost > life.money.cash
        return (
          <button key={a.id} className={done ? 'done' : ''} disabled={done} onClick={() => act({ t: 'do', id: a.id })}>
            <span>{a.name}<small>{a.detail}. {effects(a)}</small></span>
            <b className={poor ? 'bad' : ''}>{done ? 'Done' : cost ? money(cost) : 'Free'}<small className={block && !poor ? 'bad' : ''}>{done ? 'this year' : a.hours ? `${a.hours} h a week` : ''}</small></b>
          </button>
        )
      })}
      {lockedActivities(life, menu).map(({ a, need }) => <LockItem key={a.id} name={a.name} detail={a.detail} need={need} />)}
    </div>
  )
}
const FREE: { id: FreeTime; label: string; detail: string }[] = [
  { id: 'people', label: 'People', detail: 'See your friends and family. Relationships fade without it.' },
  { id: 'fitness', label: 'Fitness', detail: 'Better health, a bit less stress.' },
  { id: 'learning', label: 'Learning', detail: 'Books, courses, side projects. Slowly smarter.' },
  { id: 'rest', label: 'Rest', detail: 'Do less on purpose. The best cure for stress.' },
]
export function MindScreen({ life }: { life: Life }) {
  return (
    <Page title="Mind and Body" aside={`${timeLeft(life)} free hours a week`}>
      {life.age >= 13 && <Section title="Most of your free time goes to"><Pick label="Free time" value={life.freeTime} onPick={value => act({ t: 'freeTime', value })} options={FREE} />{timeRoom(life) < 1 && <p className="note">Your hours leave room for about {Math.round(timeRoom(life) * 100)}% of it.</p>}</Section>}
      <nav className="menulist flat"><Locked life={life} id="freetime" /></nav>
      <Section title="This year" aside="Once a year each"><ActivityList life={life} menu="mind" /></Section>
    </Page>
  )
}
export function FunScreen({ life }: { life: Life }) {
  return <Page title="Fun" aside={`${timeLeft(life)} free hours a week`}><div className="padtop"><ActivityList life={life} menu="fun" /></div></Page>
}
export function GiveScreen({ life }: { life: Life }) {
  return (
    <Page title="Give back" aside={`${timeLeft(life)} free hours a week`}>
      <Section title="This year"><p className="note">What you do for other people counts toward your score at the end, and it feels good now.</p><ActivityList life={life} menu="give" /></Section>
    </Page>
  )
}
