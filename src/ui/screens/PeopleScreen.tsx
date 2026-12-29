import { useState } from 'react'
import type { Life, Person } from '../../engine'
import { activityBlock, activityCost, doneThisYear, peopleActions } from '../../engine/systems/activities'
import { Bar, Page, Section, Sheet } from '../parts'
import { icons } from '../icons'
import { money } from '../format'
import { act } from '../store'

const role = (p: Person) => (p.role === 'mother' ? 'Mother' : p.role === 'father' ? 'Father' : p.role === 'friend' ? 'Friend' : p.pronoun === 'she' ? 'Sister' : p.pronoun === 'he' ? 'Brother' : 'Sibling')
export const bond = (n: number) => (n >= 78 ? 'Very close' : n >= 58 ? 'Close' : n >= 38 ? 'Fine' : n >= 20 ? 'Distant' : 'Barely speaking')

export function PeopleScreen({ life }: { life: Life }) {
  const [who, setWho] = useState<string | null>(null)
  const family = life.people.filter(p => p.alive && p.role !== 'friend')
  const friends = life.people.filter(p => p.alive && p.role === 'friend')
  const gone = life.people.filter(p => !p.alive)
  const open = life.people.find(p => p.id === who && p.alive)
  const list = (people: Person[]) => <div className="list people">{people.map(p => (
    <button key={p.id} onClick={() => setWho(p.id)}><span>{p.name}<small>{role(p)}, {p.age}{p.note ? `. ${p.note}` : ''}</small><Bar value={p.rel} tone={p.rel < 25 ? 'low' : 'own'} /></span><b><small>{bond(p.rel)}</small></b>{icons.next}</button>
  ))}</div>
  return (
    <Page title="People">
      <Section title="Family">{family.length ? list(family) : <p className="note">Nobody left at home.</p>}</Section>
      <Section title="Friends">{friends.length ? list(friends) : <p className="note">{life.age < 5 ? 'You have not met anyone yet.' : 'Nobody close right now. Clubs, work and coaching all bring people in.'}</p>}</Section>
      {gone.length > 0 && <Section title="In memory"><p className="note">{gone.map(p => p.name).join(', ')}</p></Section>}
      {open && (
        <Sheet title={open.name} onClose={() => setWho(null)}>
          <p className="note">{role(open)}, {open.age}. {bond(open.rel)}.</p>
          <Bar value={open.rel} tone={open.rel < 25 ? 'low' : 'own'} />
          <div className="options gap">
            {peopleActions(life, open).map(a => {
              const done = doneThisYear(life, a.id, open.id)
              const cost = activityCost(life, a)
              const block = activityBlock(life, a, open.id)
              return <button key={a.id} disabled={done} onClick={() => act({ t: 'with', id: a.id, who: open.id }) && a.id === 'drift' && setWho(null)}><b>{a.name}</b><small>{done ? 'Done this year' : `${a.detail}${cost ? `. ${money(cost)}` : ''}${a.hours ? `. ${a.hours} hours a week` : ''}`}{!done && block ? `. ${block}` : ''}</small></button>
            })}
            {life.age < 3 && <p className="note">You mostly need to be held right now.</p>}
          </div>
        </Sheet>
      )}
    </Page>
  )
}
