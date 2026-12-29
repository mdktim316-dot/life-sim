import { useState } from 'react'
import type { Housing, Life } from '../../engine'
import { balance, careerById, cityById } from '../../engine/data'
import { housingCost } from '../../engine/systems/money'
import { parentsOf } from '../../engine/util'
import { CityCompare, cityLine } from '../CityCompare'
import { Page, Pick, Section, Sheet } from '../parts'
import { money } from '../format'
import { act } from '../store'

export function HomeScreen({ life }: { life: Life }) {
  const [move, setMove] = useState(false)
  const rent = (h: Housing) => housingCost({ ...life, housing: h })
  const parents = parentsOf(life).length > 0 && life.age <= balance(life).housing.parentsMaxAge
  return (
    <Page title="Home and city">
      <Section title="Where you live">
        {life.housing === 'campus' ? <p className="note">You live on campus. It is part of the cost of school.</p> : life.housing === 'barracks' ? <p className="note">Your housing comes with the uniform. It is free and it is loud.</p> : (
          <Pick label="Housing" value={life.housing} onPick={value => act({ t: 'housing', value })} options={[
            { id: 'parents', label: 'Family', detail: `Cheap and a little humbling. ${money(rent('parents'))} a year.`, off: parents ? undefined : 'gone' },
            { id: 'roommates', label: 'Roommates', detail: `Your share of the rent is ${money(rent('roommates') / 12)} a month.` },
            { id: 'alone', label: 'Apartment', detail: `Your own one-bedroom, ${money(rent('alone') / 12)} a month.` },
          ]} />
        )}
      </Section>
      <Section title={cityById(life.city).name}>
        <p className="note">{cityLine(life.city)}</p>
        <button className="ghost" onClick={() => setMove(true)}>Compare cities and move</button>
      </Section>
      {move && <MoveSheet life={life} onClose={() => setMove(false)} />}
    </Page>
  )
}
function MoveSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const [to, setTo] = useState(life.city)
  const job = life.career.job
  const leaves = job && !careerById(job.careerId).selfEmployed
  return (
    <Sheet title="Compare cities" onClose={onClose} foot={<button className="go" disabled={to === life.city} onClick={() => { if (act({ t: 'move', city: to })) onClose() }}>{to !== life.city ? `Move to ${cityById(to).name}` : 'Pick a city'}</button>}>
      <CityCompare value={to} onPick={setTo} here={life.city} />
      <p className="note">Moving costs about {money(balance(life).housing.moveCost)}{leaves ? ` and means leaving ${job.employer}. To move with a job in hand, look for one there first` : ''}. You see everyone at home less.</p>
    </Sheet>
  )
}
