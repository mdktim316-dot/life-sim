// The title screen and the pages off it: About and Settings.
import { LOOKS, look, setLook, type Look } from './look'
import { useMemo, useState, type ReactNode } from 'react'
import guide from '../data/guide.json'
import { PLATES } from '../engine/plates'
import { PHOTOS } from '../engine/photos'
import { netWorth } from '../engine/util'
import { where } from './App'
import { CarArt } from './CarArt'
import { Credits } from './Credits'
import { Feedback } from './Feedback'
import { Challenges, platesFrom, weekly } from './Plates'
import { money } from './format'
import { iconOf, icons } from './icons'
import { MenuRow, Pick, Section, Sure, Toggle } from './parts'
import { ImportButton, exportBad, exportLife, exportRaw } from './screens/ProfileScreen'
import { VERSION, builtOn } from './update'
import { whoIs } from '../save/format'
import type { Kept } from '../save/db'
import { forget, go, leave, reopen, switchTips, tipsAgain, useGame, visit } from './store'

/** A page off the title screen, with one way back. */
export const Stand = ({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) => (
  <div className="screen stand">
    <header className="top"><button className="icon" aria-label="Back" onClick={leave}>{icons.back}</button><h1>{title}</h1>{aside}</header>
    <main className="page">{children}</main>
  </div>
)

/** Hills at dusk behind the title. The road stays pinned to the bottom however tall the screen is. */
const Scene = () => (
  <svg className="scene" viewBox="0 0 390 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--dusk-top)" /><stop offset=".75" stopColor="var(--dusk-low)" /></linearGradient></defs>
    <rect x="-200" y="-400" width="800" height="720" fill="url(#dusk)" />
    <circle cx="292" cy="128" r="46" fill="var(--sun)" />
    <path d="M-200 236C-120 176-60 170 10 196c50-54 96-66 150-22 40-34 80-34 124 6 44-24 90-24 146 12l170 40v90h-800Z" fill="var(--hill-far)" />
    <path d="M-200 262c90-50 170-52 250-18 70-36 140-30 200 2 60-26 130-24 200 6l150 20v50h-800Z" fill="var(--hill-near)" />
    <rect x="-200" y="262" width="800" height="60" fill="var(--tarmac)" />
    <path d="M-190 306h790" stroke="var(--sun)" strokeWidth="5" strokeDasharray="46 38" />
  </svg>
)

/** Lives that would not open. They stay exactly as they were found until the player says otherwise. */
function KeptLives({ list, busy }: { list: Kept[]; busy: string | null }) {
  const [drop, setDrop] = useState<Kept | null>(null)
  const [swap, setSwap] = useState<Kept | null>(null)
  if (!list.length) return null
  return (
    <section className="kept" aria-label="Lives set aside">
      {list.map(k => (
        <div key={k.key}>
          <b>{safely(() => whoIs(k.raw), 'A life')} {k.opens ? 'can be opened' : "can't be opened"}</b>
          <p>{k.opens ? 'It was set aside and nothing in it has changed.' : `${k.why} It is kept as it was, and a new life never touches it. An update may be able to open it.`}</p>
          <span className="chips">{k.opens && <button onClick={() => (busy ? setSwap(k) : reopen(k))}>Open it</button>}<button onClick={() => exportRaw(k.raw)}>Export a copy</button><button onClick={() => setDrop(k)}>Delete</button></span>
        </div>
      ))}
      {drop && <Sure title="Delete this copy?" yes="Delete" text="This is the only copy unless you exported it. It can't be undone." onYes={() => forget(drop)} onClose={() => setDrop(null)} />}
      {swap && <Sure title="Trade places?" yes="Open it" text={`${busy} is set aside here, unchanged, and you can come back to it the same way.`} onYes={() => reopen(swap)} onClose={() => setSwap(null)} />}
    </section>
  )
}

/** This page is the way out when a life is broken, so nothing about that life can take it down. */
const safely = <T,>(f: () => T, or: T): T => { try { return f() } catch { return or } }
export function Title() {
  const { life, past, tips, kept } = useGame()
  const [ask, setAsk] = useState(false)
  const [dare, setDare] = useState(false)
  const plates = useMemo(() => safely(() => platesFrom(past).size, 0), [past])
  const playing = life && !life.dead
  const best = Math.max(0, ...past.map(p => p.score))
  return (
    <div className="screen title">
      <main>
        <div className="poster"><Scene /><CarArt id="240z/base/1972" color="dats_orange_918" /></div>
        <h1>Odometer</h1>
        <p>Careers, money and cars, one year at a time.</p>
        <div className="menu">
          <KeptLives list={kept} busy={playing ? `${life.first}, ${life.age},` : null} />
          {playing && <button className="go" onClick={() => go('play')}>Continue as {life.first}, {life.age}<small>{safely(() => `${where(life)}, ${money(netWorth(life))}`, 'Saved')}</small></button>}
          <button className={playing ? 'ghost' : 'go'} onClick={() => (playing ? setAsk(true) : go('setup'))}>New life{!playing && <small>Start at birth. Everything else is up to you</small>}</button>
          <button className="ghost" onClick={() => setDare(true)}>This week's challenge<small>{weekly().name}. {weekly().text}</small></button>
        </div>
        <nav className="extras" aria-label="More">
          <button onClick={() => visit('lives')}>{icons.crown}<span>Best lives<small>{past.length ? `${past.length === 1 ? '1 life' : `${past.length} lives`}, best ${best}` : 'None yet'}</small></span></button>
          <button onClick={() => visit('plates')}>{icons.medal}<span>Plates<small>{plates} of {PLATES.length}</small></span></button>
          <button onClick={() => visit('settings')}>{icons.gear}<span>Settings<small>Look, saves, tips</small></span></button>
          <button onClick={() => visit('about')}>{icons.book}<span>About<small>Version {VERSION}</small></span></button>
          <Toggle label="Tips while I play" on={tips.on} onSet={switchTips} />
        </nav>
      </main>
      {ask && <Sure title="Start over?" yes="Start a new life" text={`${life?.first} ${life?.last} is ${life?.age} and still going. Starting a new life replaces this one once you begin.`} onYes={() => go('setup')} onClose={() => setAsk(false)} />}
      {dare && <Challenges past={past} playing={playing ? life : null} onClose={() => setDare(false)} />}
    </div>
  )
}

const Fold = ({ title, children }: { title: string; children: ReactNode }) => <details className="fold"><summary><b>{title}</b>{icons.next}</summary>{children}</details>
export function AboutScreen() {
  const a = guide.about
  const [photos, setPhotos] = useState(false)
  return (
    <Stand title="About">
      <div className="about">
        <div className="mark"><CarArt id="240z/base/1972" color="dats_orange_918" /></div>
        <h2>Odometer</h2>
        <p>{a.pitch}</p>
        <small>Version {VERSION}, {builtOn()}</small>
      </div>
      <Section title="What makes it different"><ul className="points">{a.different.map(d => <li key={d.title}><i>{iconOf(d.icon)}</i><span><b>{d.title}</b>{d.text}</span></li>)}</ul></Section>
      <Section title="How it works"><ol className="points steps">{a.how.map((h, i) => <li key={h}><i>{i + 1}</i><span>{h}</span></li>)}</ol></Section>
      <Section title="The fine print">
        {a.sections.map(s => <Fold key={s.id} title={s.title}>{s.text.map(t => <p key={t}>{t}</p>)}</Fold>)}
        {/* Two hundred credits are only worth drawing once somebody asks for them */}
        {PHOTOS.length > 0 && <details className="fold" onToggle={e => setPhotos(e.currentTarget.open)}><summary><b>Photo credits</b>{icons.next}</summary>{photos && <Credits />}</details>}
      </Section>
    </Stand>
  )
}

export function SettingsScreen() {
  const { life, storage, tips, kept, badPast } = useGame()
  const [tell, setTell] = useState(false)
  const [now, setNow] = useState<Look>(look)
  return (
    <Stand title="Settings">
      <Section title="Appearance">
        <Pick label="Appearance" value={now} onPick={v => { setLook(v); setNow(v) }} options={LOOKS} />
      </Section>
      <Section title="Saves">
        <p className="note">{storage ? 'Saved on this device after every tap. An export is a copy you can keep, or move to another phone or laptop.' : 'This browser is blocking storage, so nothing is being saved. Export a copy before you close the page.'}</p>
        <div className="actions"><ImportButton />{life && <button className="ghost" onClick={() => exportLife(life)}>Export {life.first}, {life.age}</button>}</div>
        {badPast.length > 0 && <><p className="note gapup">{badPast.length === 1 ? 'One finished life is' : `${badPast.length} finished lives are`} damaged and can't be shown. Nothing was deleted, and you can keep a copy.</p><button className="ghost gapup" onClick={() => exportBad(badPast)}>Export what is damaged</button></>}
        <div className="gapup"><KeptLives list={kept} busy={life && !life.dead ? `${life.first}, ${life.age},` : null} /></div>
      </Section>
      <Section title="Tips">
        <Toggle label="Tips while I play" note="One short tip a year, the first time each thing matters" on={tips.on} onSet={switchTips} />
        <button className="ghost gapup" onClick={tipsAgain}>Show tips again</button>
      </Section>
      <Section title="Feedback">
        <p className="note">Something wrong, confusing or boring? Write it down and pass it on. It adds what was going on in your life, and you see all of it first.</p>
        <button className="ghost gapup" onClick={() => setTell(true)}>Send feedback</button>
      </Section>
      <nav className="menulist"><MenuRow icon={icons.book} title="About" note="What this is, where the numbers come from and the fine print" onClick={() => visit('about')} /></nav>
      {tell && <Feedback life={life} onClose={() => setTell(false)} />}
    </Stand>
  )
}
