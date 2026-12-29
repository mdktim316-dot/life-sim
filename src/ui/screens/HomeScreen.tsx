import { useState } from 'react'
import type { Housing, Life } from '../../engine'
import { balance, careerById, cityById, homeType } from '../../engine/data'
import { liveHome } from '../../engine/systems/homes'
import { rentCost } from '../../engine/systems/money'
import { parentsOf } from '../../engine/util'
import { CityCompare, cityLine } from '../CityCompare'
import { HomeArt } from '../HomeArt'
import { MenuRow, Page, Section, Sheet, Sure } from '../parts'
import { icons } from '../icons'
import { money } from '../format'
import { act, open } from '../store'
import { useWord } from './HouseScreen'

export function HomeScreen({ life }: { life: Life }) {
  const [move, setMove] = useState(false)
  const [leaving, setLeaving] = useState<Housing | null>(null)
  const rent = (h: Housing) => money(rentCost({ ...life, housing: h }) / 12)
  const parents = parentsOf(life).length > 0 && life.age <= balance(life).housing.parentsMaxAge
  const mine = liveHome(life)
  const others = life.homes.filter(h => h !== mine)
  const fixed = life.housing === 'campus' || life.housing === 'barracks'
  const choices: { id: Housing; name: string; note: string }[] = [
    ...(parents ? [{ id: 'parents' as const, name: 'Live with your family', note: `Cheap and a little humbling. ${rent('parents')} a month` }] : []),
    { id: 'roommates', name: 'Rent with roommates', note: `Your share is ${rent('roommates')} a month` },
    { id: 'alone', name: 'Rent an apartment', note: `Your own one-bedroom, ${rent('alone')} a month` },
  ]
  return (
    <Page title="Home and city">
      <Section title="Where you live">
        {mine && <div className="lot"><button onClick={() => open('house', mine.id)}><HomeArt art={homeType(mine.typeId).art} color={mine.color} /><span><b>{mine.name}</b><small>You own it and live here</small></span><strong>{money(mine.value)}</strong></button></div>}
        {life.housing === 'campus' && <p className="note">You live on campus. It is part of the cost of school.</p>}
        {life.housing === 'barracks' && <p className="note">Your housing comes with the uniform. It is free and it is loud.</p>}
        {!fixed && <div className="list">{choices.map(c => <button key={c.id} aria-pressed={life.housing === c.id} onClick={() => (life.housing === c.id ? undefined : mine ? setLeaving(c.id) : act({ t: 'housing', value: c.id }))}><span>{c.name}<small>{c.note}</small></span></button>)}</div>}
        <nav className="menulist flat"><MenuRow icon={icons.home} title={life.homes.length ? 'Look at more homes' : 'Buy a home'} note={`Every agent in ${cityById(life.city).name}`} onClick={() => open('agents')} /></nav>
      </Section>
      {others.length > 0 && <Section title="Your other homes"><div className="lot">{others.map(h => <button key={h.id} onClick={() => open('house', h.id)}><HomeArt art={homeType(h.typeId).art} color={h.color} /><span><b>{h.name}</b><small>{useWord(h)}, {cityById(h.city).name}</small></span><strong>{money(h.value)}</strong></button>)}</div></Section>}
      <Section title={cityById(life.city).name}>
        <p className="note">{cityLine(life.city)}</p>
        <button className="ghost gapup" onClick={() => setMove(true)}>Compare cities and move</button>
      </Section>
      {move && <MoveSheet life={life} onClose={() => setMove(false)} />}
      {leaving && <Sure title="Move out?" yes="Move out" text={`The ${mine?.name.replace(/^The /, '')} stays yours, with its bills. You can rent it out or sell it after.`} onYes={() => act({ t: 'housing', value: leaving })} onClose={() => setLeaving(null)} />}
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
      <p className="note">Moving costs about {money(balance(life).housing.moveCost)}{leaves ? ` and means leaving ${job.employer}. To move with a job in hand, look for one there first` : ''}. You see everyone at home less.{life.homes.length ? ' Any home you own stays yours, and you can sell it or rent it out from anywhere.' : ''}</p>
    </Sheet>
  )
}
