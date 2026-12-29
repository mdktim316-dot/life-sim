import type { Life } from '../../engine'
import { cityById } from '../../engine/data'
import { timeLeft } from '../../engine/systems/activities'
import { MenuRow, Page } from '../parts'
import { icons } from '../icons'
import { open } from '../store'

export const HOUSING = { parents: 'With your family', campus: 'On campus', roommates: 'With roommates', alone: 'Your own apartment', barracks: 'On base', own: 'Your own place', couch: 'On a couch', homeless: 'Nowhere to live' }

/** Shopping, looking after yourself, fun and everything else. Rows appear as you get old enough for them. */
export function ActivitiesScreen({ life }: { life: Life }) {
  const { age } = life
  return (
    <Page title="Activities" aside={age >= 4 ? `${timeLeft(life)} free hours` : undefined}>
      <nav className="menulist">
        {age >= 16 && <MenuRow icon={icons.shopping} title="Shopping" note="Cars, homes, sell what you own" onClick={() => open('shopping')} />}
        {age >= 4 && <MenuRow icon={icons.mind} title="Mind and Body" note={age < 13 ? 'Read and play' : 'Gym, sleep, therapy, checkups'} onClick={() => open('mind')} />}
        {age >= 3 && <MenuRow icon={icons.fun} title="Fun" note={age < 13 ? 'Outside, movies, games' : 'Trips, concerts, movies, games'} onClick={() => open('fun')} />}
        {age >= 18 && <MenuRow icon={icons.home} title="Home and city" note={`${HOUSING[life.housing]}, ${cityById(life.city).name}`} onClick={() => open('home')} />}
        {age >= 11 && <MenuRow icon={icons.give} title="Give back" note="Volunteer, coach, mentor, donate" onClick={() => open('give')} />}
      </nav>
      {age < 18 && <p className="note pad">{age < 3 ? 'You are a baby. Nap, eat, get carried around. Age up and there will be more to do.' : 'More opens up as you get older.'}</p>}
    </Page>
  )
}
