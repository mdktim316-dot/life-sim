// The plates on the wall, and the challenge of the week.
import { useMemo, useState } from 'react'
import { randomSetup, type Life } from '../engine'
import { hash } from '../engine/rng'
import { CHALLENGES, PLATES, PLATE_GROUPS, almost, challengeFor, challengeSetup, earned, factsOf, tryOf, type Challenge, type Plate } from '../engine/plates'
import type { PastLife } from '../save/format'
import { icons } from './icons'
import { Section, Sheet } from './parts'
import { begin, newSeed, toast } from './store'

export const PlateTag = ({ p, on, fresh }: { p: Plate; on: boolean; fresh?: boolean }) => (
  <span className={`plate ${p.group}${on ? '' : ' off'}${fresh ? ' fresh' : ''}`} role="img" aria-label={on ? `${p.name}, earned` : `${p.name}, not yet`}><i>{PLATE_GROUPS[p.group]}</i><b>{p.plate}</b></span>
)
// Working out a whole life is not free, and a life that is over never changes
const kept = new Map<string, string[]>()
export function platesOf(p: PastLife): string[] {
  if (!kept.has(p.id)) {
    let ids: string[] = []
    try { ids = earned(factsOf(p.life)).map(x => x.id) } catch { /* A life from long ago can be missing what a plate asks about. */ }
    kept.set(p.id, ids)
  }
  return kept.get(p.id)!
}
// Plates and finished challenges are yours for good, even if the life that earned them is deleted
const KEPT = 'odometer-plates'
const keptFor = (what: 'plates' | 'challenges'): string[] => { try { const k = JSON.parse(localStorage.getItem(KEPT) ?? '{}')[what]; return Array.isArray(k) ? k : [] } catch { return [] } }
export function keepPlates(p: PastLife) {
  try { localStorage.setItem(KEPT, JSON.stringify({ plates: [...new Set([...keptFor('plates'), ...platesOf(p)])], challenges: [...new Set([...keptFor('challenges'), ...challengesFrom([p])])] })) } catch { /* Private browsing keeps nothing anyway. */ }
}
export const platesFrom = (past: PastLife[]) => new Set([...keptFor('plates'), ...past.flatMap(platesOf)])
/** A challenge is done if any life started for it won it. */
export const challengesFrom = (past: PastLife[]) => new Set([...keptFor('challenges'), ...past.filter(p => { try { return p.life.setup.challenge && tryOf(p.life)?.won } catch { return false } }).map(p => p.life.setup.challenge!)])

/** Every plate there is. Nothing is a secret: what each one takes is written under it. */
export function PlateWall({ past }: { past: PastLife[] }) {
  const have = useMemo(() => platesFrom(past), [past])
  return (
    <div className="wall">
      <p className="lotline">{have.size ? `${have.size} of ${PLATES.length}. They stay here for good, whatever happens in the next life.` : 'You earn a plate for how a whole life turns out. Finish one and see what you get.'}</p>
      {Object.entries(PLATE_GROUPS).map(([group, name]) => (
        <section className="block" key={group}><header><h2>{name}</h2><span className="aside">{PLATES.filter(p => p.group === group && have.has(p.id)).length} of {PLATES.filter(p => p.group === group).length}</span></header>
          <ul className="plates">{PLATES.filter(p => p.group === group).map(p => <li key={p.id}><PlateTag p={p} on={have.has(p.id)} /><span><b>{p.name}</b><small>{p.how}</small></span></li>)}</ul>
        </section>
      ))}
    </div>
  )
}

/** Mondays since a Monday. The engine never looks at a clock, so this is the only place that does. */
export const thisWeek = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 - 4) / 7) }
export const weekly = (): Challenge => challengeFor(thisWeek())
export function ChallengeList({ past, onPick }: { past: PastLife[]; onPick: (c: Challenge) => void }) {
  const now = weekly()
  const done = challengesFrom(past)
  const line = (c: Challenge) => <button key={c.id} onClick={() => onPick(c)}><b>{c.name}{done.has(c.id) && <em>{icons.check}Done</em>}</b><small>{c.text}</small></button>
  return (
    <>
      <p className="note">One is picked every week, and everyone who starts it that week is born to the same family. The rest are always open. Nothing runs out.</p>
      <h3>This week</h3>
      <div className="options gap">{line(now)}</div>
      <h3>All of them</h3>
      <div className="options gap">{CHALLENGES.filter(c => c.id !== now.id).map(line)}</div>
    </>
  )
}
/** Where a life stands on its challenge, one line per thing it asks for. */
export function ChallengeCard({ life }: { life: Life }) {
  const t = tryOf(life)
  if (!t) return null
  return (
    <div className={`challenge${t.won ? ' won' : t.lost ? ' lost' : ''}`}>
      <b>{t.challenge.name}</b><small>{t.challenge.text}{t.won ? ' You did it.' : life.dead ? ' Not this time.' : t.lost ? ' Out of reach now, but the life goes on.' : ''}</small>
      <ul>{t.steps.map(s => <li key={s.label} className={s.ok ? 'ok' : s.lost ? 'miss' : ''}><i>{s.ok ? icons.check : s.lost ? icons.miss : icons.near}</i><span>{s.label}</span><b>{s.have}</b></li>)}</ul>
    </div>
  )
}
/** The one line that sits under the year. The whole card is on your profile. */
export function challengeLine(life: Life): string | null {
  const t = tryOf(life)
  if (!t) return null
  const next = t.steps.find(s => !s.ok) ?? t.steps[0]
  return `${t.challenge.name}. ${t.lost ? 'Out of reach this time' : t.steps.every(s => s.ok) ? 'On track. Keep it that way to the end' : `${next.label}: ${next.have.toLowerCase()}`}`
}
/** Pick one, see who you will be, and go. */
export function Challenges({ past, playing, onClose }: { past: PastLife[]; playing: Life | null; onClose: () => void }) {
  const [pick, setPick] = useState<Challenge | null>(null)
  if (!pick) return <Sheet title="Challenges" onClose={onClose}><ChallengeList past={past} onPick={setPick} /></Sheet>
  // The same seed for the whole week, so two people who start it can compare notes
  const seed = pick.id === weekly().id ? hash(`week|${thisWeek()}`) : newSeed()
  const setup = challengeSetup(randomSetup(seed), pick)
  return (
    <Sheet title={pick.name} onClose={() => setPick(null)} foot={<button className="go" onClick={() => begin(setup, seed)}>Be born as {setup.first} {setup.last}</button>}>
      <p className="story">{pick.text}</p>
      <p className="note">You find out at the end of the life. Everything else is up to you.</p>
      {playing && <p className="warn soft">{playing.first} {playing.last} is {playing.age} and still going. Starting this replaces that life.</p>}
    </Sheet>
  )
}

/** What a finished life earned, what is new, and what it only just missed. */
export function LifePlates({ life, past }: { life: Life; past: PastLife[] }) {
  const { got, fresh, close, total } = useMemo(() => {
    try {
      const f = factsOf(life)
      const got = earned(f)
      const before = platesFrom(past.filter(p => p.id !== life.id))
      return { got, fresh: new Set(got.filter(p => !before.has(p.id)).map(p => p.id)), close: almost(f).filter(a => !before.has(a.plate.id)), total: new Set([...before, ...got.map(p => p.id)]).size }
    } catch { return { got: [], fresh: new Set<string>(), close: [], total: 0 } }
  }, [life, past])
  if (!got.length && !close.length) return null
  return (
    <Section title="Plates" aside={`${total} of ${PLATES.length}`}>
      {got.length > 0 && <ul className="plates">{[...got].sort((a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id))).map(p => <li key={p.id}><PlateTag p={p} on fresh={fresh.has(p.id)} /><span><b>{p.name}{fresh.has(p.id) && <em>New</em>}</b><small>{p.how}</small></span></li>)}</ul>}
      {close.length > 0 && <><h3>So close</h3><ul className="plates">{close.map(a => <li key={a.plate.id}><PlateTag p={a.plate} on={false} /><span><b>{a.plate.name}</b><small>{a.plate.how} You got to {a.have}.</small></span></li>)}</ul></>}
    </Section>
  )
}
/** Words only, so it works in any app. It goes nowhere until the player sends it. */
export async function shareLife(p: { name: string; age: number; title: string; score: number }, life: Life) {
  let plates: string[] = []
  try { plates = earned(factsOf(life)).map(x => x.plate) } catch { /* An old life without plates still has a score. */ }
  const t = life.setup.challenge ? tryOf(life) : null
  const text = [`${p.name}, ${p.age}. ${p.title}.`, `${p.score} of 1,000 in Odometer.`, ...(t ? [`Challenge: ${t.challenge.name}. ${t.won ? 'Done.' : 'Not this time.'}`] : []), ...(plates.length ? [`Plates: ${plates.slice(0, 6).map(x => `[${x}]`).join(' ')}`] : []), `${location.origin}${location.pathname}`].join('\n')
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.share) await navigator.share({ text })
    else { await navigator.clipboard.writeText(text); toast('Copied. Paste it anywhere.') }
  } catch (e) { if ((e as Error).name !== 'AbortError') toast('This browser would not let the game copy that.') }
}
