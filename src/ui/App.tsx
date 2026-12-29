import { useState } from 'react'
import { netWorth } from '../engine/util'
import { CarArt } from './CarArt'
import { money, short } from './format'
import { icons } from './icons'
import { PendingSheet } from './PendingSheet'
import { Sheet, Sure } from './parts'
import { CareerScreen } from './screens/CareerScreen'
import { GarageScreen } from './screens/GarageScreen'
import { LifeScreen } from './screens/LifeScreen'
import { MoneyScreen } from './screens/MoneyScreen'
import { SetupScreen } from './screens/Setup'
import { SummaryScreen } from './screens/Summary'
import { ImportButton, YouScreen, exportLife } from './screens/YouScreen'
import { act, begin, go, showTab, useGame, viewPast, type Tab } from './store'

const TABS: [Tab, string][] = [['life', 'Life'], ['money', 'Money'], ['career', 'Career'], ['garage', 'Garage'], ['you', 'You']]

export function App() {
  const g = useGame()
  return (
    <div className="app">
      {g.route === 'title' && <Title />}
      {(g.route === 'setup-grad' || g.route === 'setup-eighteen') && <SetupScreen key={g.route} mode={g.route === 'setup-grad' ? 'grad' : 'eighteen'} />}
      {g.route === 'play' && g.life && <Play />}
      {g.route === 'past' && g.viewing && (
        <div className="screen">
          <header className="top"><button className="icon" aria-label="Back" onClick={() => viewPast(null)}>{icons.back}</button><h1>{g.viewing.name}</h1></header>
          <SummaryScreen name={g.viewing.name} summary={g.viewing.summary} snapshots={g.viewing.snapshots} actions={<><button className="go" onClick={() => begin(g.viewing!.life.setup)}>New life, same setup</button><button className="ghost" onClick={() => exportLife(g.viewing!.life)}>Export</button></>} />
        </div>
      )}
      {g.toast && <div className="toast" role="status">{g.toast}</div>}
    </div>
  )
}

/** Hills at dusk behind the title. The road stays pinned to the bottom however tall the screen is. */
const Scene = () => (
  <svg className="scene" viewBox="0 0 390 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12302a" /><stop offset=".75" stopColor="#3f7a5c" /></linearGradient></defs>
    <rect x="-200" y="-400" width="800" height="720" fill="url(#dusk)" />
    <circle cx="292" cy="128" r="46" fill="#ffd34d" />
    <path d="M-200 236C-120 176-60 170 10 196c50-54 96-66 150-22 40-34 80-34 124 6 44-24 90-24 146 12l170 40v90h-800Z" fill="#2c5d49" />
    <path d="M-200 262c90-50 170-52 250-18 70-36 140-30 200 2 60-26 130-24 200 6l150 20v50h-800Z" fill="#1d4437" />
    <rect x="-200" y="262" width="800" height="60" fill="#0b0f0e" />
    <path d="M-190 306h790" stroke="#ffd34d" strokeWidth="5" strokeDasharray="46 38" />
  </svg>
)

function Title() {
  const { life, past } = useGame()
  const [ask, setAsk] = useState<'setup-grad' | 'setup-eighteen' | null>(null)
  const [about, setAbout] = useState(false)
  const playing = life && !life.dead
  const start = (route: 'setup-grad' | 'setup-eighteen') => (playing ? setAsk(route) : go(route))
  return (
    <div className="screen title">
      <main>
        <div className="poster"><Scene /><CarArt body="mid_engine" color="yellow" /></div>
        <h1>Net Worth<span>A Life</span></h1>
        <p>Careers, money and cars, one year at a time.</p>
        <div className="menu">
          {playing && <button className="go" onClick={() => go('play')}>Continue as {life.first}, {life.age}<small>{life.career.job?.title ?? (life.edu.current ? 'Student' : life.career.retired ? 'Retired' : 'Between jobs')}, {money(netWorth(life))}</small></button>}
          <button className={playing ? 'ghost' : 'go'} onClick={() => start('setup-grad')}>New grad, age 22<small>Degree in hand, first offers on the table</small></button>
          <button className="ghost" onClick={() => start('setup-eighteen')}>Start at 18<small>College, a trade, work or none of it</small></button>
        </div>
        {past.length > 0 && <section className="past"><h2>Past lives</h2><div className="list">{[...past].sort((a, b) => b.score - a.score).map(p => <button key={p.id} onClick={() => viewPast(p)}><span>{p.name}, {p.age}<small>{p.title}, {short(p.netWorth)}</small></span><b>{p.score}</b></button>)}</div></section>}
        <div className="chips center"><ImportButton /><button onClick={() => setAbout(true)}>About</button></div>
      </main>
      {ask && <Sure title="Start over?" yes="Start a new life" text={`${life?.first} ${life?.last} is ${life?.age} and still going. Starting a new life replaces this one once you begin.`} onYes={() => go(ask)} onClose={() => setAsk(null)} />}
      {about && <Sheet title="About" onClose={() => setAbout(false)}>
        <p>All money is in 2027 dollars for your whole life, and investment returns are after inflation. Pay, taxes, tuition and loan rates come from published numbers where we could find them. The rest is our best estimate, and the math is simpler than real life.</p>
        <p>Employers and schools are parodies. People, events and storylines are made up. Car names belong to their makers, who have nothing to do with this game.</p>
        <p>This is a game, not financial advice. Your saves stay on this device.</p>
      </Sheet>}
    </div>
  )
}

function Play() {
  const { life: maybe, tab } = useGame()
  const life = maybe!
  if (life.dead) {
    return (
      <div className="screen">
        <SummaryScreen name={`${life.first} ${life.last}`} summary={life.dead} snapshots={life.snapshots} actions={<><button className="go" onClick={() => begin(life.setup)}>New life, same setup</button><button className="ghost" onClick={() => go('title')}>Main menu</button></>} />
      </div>
    )
  }
  const net = netWorth(life)
  const where = life.edu.current ? life.edu.current.schoolName : life.career.job ? life.career.job.title : life.career.retired ? 'Retired' : 'Out of work'
  return (
    <div className="screen">
      <header className="who">
        <button onClick={() => showTab('you')}><strong>{life.first} {life.last}</strong><small>{where}</small></button>
        <button onClick={() => showTab('money')} className="net"><strong className={net < 0 ? 'bad' : ''}>{Math.abs(net) < 1e6 ? money(net) : short(net)}</strong><small>Net worth</small></button>
        {tab !== 'life' && <button className="ageup mini" onClick={() => act({ t: 'age' })} aria-label={`Age up to ${life.age + 1}`}>{life.age}<span>{icons.next}</span></button>}
      </header>
      {tab === 'life' && <LifeScreen life={life} />}
      {tab === 'money' && <MoneyScreen life={life} />}
      {tab === 'career' && <CareerScreen life={life} />}
      {tab === 'garage' && <GarageScreen life={life} />}
      {tab === 'you' && <YouScreen life={life} />}
      <nav className="tabs">{TABS.map(([id, label]) => <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => showTab(id)}>{icons[id]}<span>{label}</span></button>)}</nav>
      {life.pending.length > 0 && <PendingSheet life={life} />}
    </div>
  )
}
