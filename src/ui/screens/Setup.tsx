import { useState } from 'react'
import { randomSetup, rollField, type Pronoun, type Setup, type SetupField, type Wealth } from '../../engine'
import { FAMILY, cityById } from '../../engine/data'
import { icons } from '../icons'
import { Pick, Section, Sheet, Slide } from '../parts'
import { GENDER } from '../format'
import { CityCompare, cityLine } from '../CityCompare'
import { begin, go, newSeed } from '../store'

const STATS = [['happiness', 'Happiness', 'Your baseline mood'], ['health', 'Health', 'How long you last'], ['smarts', 'Smarts', 'School comes easier. Effort still matters more'], ['looks', 'Looks', 'First impressions']] as const
const WEALTHS = Object.keys(FAMILY.levels) as Wealth[]

export function SetupScreen() {
  const [s, setS] = useState<Setup>(() => randomSetup(newSeed()))
  const [cities, setCities] = useState(false)
  const put = (patch: Partial<Setup>) => setS({ ...s, ...patch })
  const roll = (field: SetupField, what: string) => <button className="die" aria-label={`Random ${what}`} onClick={() => setS(rollField(s, field, newSeed()))}>{icons.dice}</button>
  const ready = s.first.trim() && s.last.trim()
  return (
    <div className="screen">
      <header className="top"><button className="icon" aria-label="Back" onClick={() => go('title')}>{icons.back}</button><h1>New life</h1><button className="surprise" onClick={() => setS(randomSetup(newSeed()))}>{icons.dice} Random Life</button></header>
      <main className="page">
        <Section title="Name" aside={roll('name', 'name')}>
          <div className="two">
            <label className="field"><span>First</span><input id="first" value={s.first} maxLength={18} autoComplete="off" onChange={e => put({ first: e.target.value })} /></label>
            <label className="field"><span>Last</span><input id="last" value={s.last} maxLength={22} autoComplete="off" onChange={e => put({ last: e.target.value })} /></label>
          </div>
        </Section>
        <Section title="Gender" aside={roll('pronoun', 'gender')}>
          <Pick label="Gender" value={s.pronoun} onPick={pronoun => put({ pronoun })} options={(Object.keys(GENDER) as Pronoun[]).map(id => ({ id, label: GENDER[id] }))} />
        </Section>
        <Section title="City" aside={roll('city', 'city')}>
          <button className="choose" onClick={() => setCities(true)}><span><b>{cityById(s.city).name}</b><small>{cityLine(s.city)}</small></span><em>Compare</em></button>
        </Section>
        <Section title="Family wealth" aside={roll('wealth', 'family wealth')}>
          <div className="stackpick" role="radiogroup" aria-label="Family wealth">{WEALTHS.map(w => <button key={w} role="radio" aria-checked={w === s.wealth} onClick={() => put({ wealth: w })}><b>{FAMILY.levels[w].name}</b>{w === s.wealth && <small>{FAMILY.levels[w].detail}</small>}</button>)}</div>
        </Section>
        <Section title="Stats">
          {STATS.map(([k, label, note]) => (
            <div className="withdie" key={k}>
              <Slide live label={label} note={note} value={s.stats[k]} max={100} step={1} show={String} onSet={v => put({ stats: { ...s.stats, [k]: v } })} />
              {roll(k, label.toLowerCase())}
            </div>
          ))}
          <div className="chips"><button onClick={() => put({ stats: { happiness: 100, health: 100, smarts: 100, looks: 100 } })}>Max everything</button><button onClick={() => put({ stats: { happiness: 50, health: 50, smarts: 50, looks: 50 } })}>All average</button></div>
          <p className="note">Set them however you like. It never costs you points at the end.</p>
        </Section>
      </main>
      <footer className="bottom"><button className="go" disabled={!ready} onClick={() => begin({ ...s, first: s.first.trim(), last: s.last.trim() })}>{ready ? 'Be born' : 'Add a name first'}</button></footer>
      {cities && <Sheet title="Pick a city" onClose={() => setCities(false)} foot={<button className="go" onClick={() => setCities(false)}>Born in {cityById(s.city).name}</button>}><CityCompare value={s.city} onPick={city => put({ city })} /></Sheet>}
    </div>
  )
}
