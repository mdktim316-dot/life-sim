import { useRef, useState } from 'react'
import type { Life, Person, Stats } from '../../engine'
import { CITY_LEVELS, balance, cityById } from '../../engine/data'
import { cityOptions } from '../../engine/systems/career'
import { pack } from '../../save/format'
import { Bar, Pick, Row, Section, Sheet, Sure } from '../parts'
import { money, plural } from '../format'
import { abandon, act, go, importLife, toast, useGame } from '../store'

const ALL: [keyof Stats, string, string][] = [
  ['health', 'Health', 'Food, sleep, stress and luck'], ['happiness', 'Happiness', 'People, money worries, work and small joys'], ['stress', 'Stress', 'Lower is better. Years above 70 wear you down'], ['smarts', 'Smarts', 'School, study and curiosity'],
  ['looks', 'Looks', 'Genes, sleep and the gym'], ['discipline', 'Discipline', 'Studying, saving and showing up'], ['reputation', 'Reputation', 'What people say when you leave the room'],
]
const ROLE = { mother: 'Mother', father: 'Father', sibling: 'Sibling', friend: 'Friend' }
const bond = (n: number) => (n >= 78 ? 'Very close' : n >= 58 ? 'Close' : n >= 38 ? 'Fine' : n >= 20 ? 'Distant' : 'Barely speaking')

export function YouScreen({ life }: { life: Life }) {
  const { storage } = useGame()
  const [open, setOpen] = useState<'move' | 'end' | null>(null)
  const alive = life.people.filter(p => p.alive)
  return (
    <main className="page">
      <Section title={`${life.first} ${life.last}, ${life.age}`} aside={cityById(life.city).name}>
        {ALL.map(([k, label, hint]) => <div className="meter stat" key={k}><span>{label}<small>{hint}</small></span><Bar value={life.stats[k]} tone={(k === 'stress' ? life.stats[k] > 70 : life.stats[k] < 30) ? 'low' : 'own'} /><b>{Math.round(life.stats[k])}</b></div>)}
      </Section>
      <Section title="Free time">
        <Pick label="Free time" value={life.freeTime} onPick={value => act({ t: 'freeTime', value })} options={[
          { id: 'people', label: 'People', detail: 'See your friends and family. Relationships fade without it.' },
          { id: 'fitness', label: 'Fitness', detail: 'Better health, a bit less stress.' },
          { id: 'learning', label: 'Learning', detail: 'Books, courses, side projects. Slowly smarter.' },
          { id: 'rest', label: 'Rest', detail: 'Do less on purpose. The best cure for stress.' },
        ]} />
      </Section>
      <Section title="People">
        {alive.map(p => <PersonRow key={p.id} p={p} />)}
        {!alive.length && <p className="note">Nobody close right now.</p>}
        {life.people.some(p => !p.alive) && <p className="note">In memory: {life.people.filter(p => !p.alive).map(p => p.name).join(', ')}.</p>}
      </Section>
      <Section title="Where you live">
        <Row label={cityById(life.city).name} note={{ low: 'Cheap to live in. Pay runs a little lower.', average: 'Average costs and pay.', high: 'Expensive. Pay runs higher, and rent more so.' }[cityById(life.city).level]} value="" />
        <button className="ghost" onClick={() => setOpen('move')}>Move somewhere else</button>
      </Section>
      <Section title="This save">
        <p className="note">{storage ? 'Saved on this phone after every tap. Export a copy if you want a backup or plan to switch phones.' : 'This browser is blocking storage, so nothing is being saved. Export a copy before you close the page.'}</p>
        <div className="chips"><button onClick={() => exportLife(life)}>Export this life</button><ImportButton /></div>
        <div className="exits"><button className="ghost" onClick={() => go('title')}>Main menu</button><button className="link danger" onClick={() => setOpen('end')}>Abandon this life</button></div>
      </Section>
      {open === 'move' && <MoveSheet life={life} onClose={() => setOpen(null)} />}
      {open === 'end' && <Sure title="Abandon this life?" yes="Abandon it" text={`${life.first} never gets an ending, a summary or a score. This can't be undone.`} onYes={abandon} onClose={() => setOpen(null)} />}
    </main>
  )
}
const PersonRow = ({ p }: { p: Person }) => <div className="meter stat"><span>{p.name}<small>{ROLE[p.role]}, {p.age}{p.note ? `. ${p.note}` : ''}</small></span><Bar value={p.rel} tone={p.rel < 25 ? 'low' : 'own'} /><b>{bond(p.rel)}</b></div>

function MoveSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const [to, setTo] = useState<string | null>(null)
  const self = life.career.job && life.career.job.careerId === 'electrical_contractor'
  return (
    <Sheet title="Move" onClose={onClose} foot={<button className="go" disabled={!to} onClick={() => { if (act({ t: 'move', city: to! })) onClose() }}>{to ? `Move to ${cityById(to).name}` : 'Pick a city'}</button>}>
      <p>Moving costs about {money(balance(life).housing.moveCost)}{life.career.job && !self ? ` and means leaving ${life.career.job.employer}. To move with a job in hand, apply for one there first` : ''}. You see everyone at home less.</p>
      {(['low', 'average', 'high'] as const).map(level => (
        <div key={level}><h3>{{ low: 'Cheaper', average: 'Average', high: 'Expensive' }[level]}<small> Costs {Math.round(CITY_LEVELS[level].cost * 100)}% of average</small></h3>
          <div className="chips">{cityOptions().filter(c => c.level === level && c.id !== life.city).map(c => <button key={c.id} aria-pressed={c.id === to} onClick={() => setTo(c.id)}>{c.name}</button>)}</div></div>
      ))}
    </Sheet>
  )
}
export function exportLife(life: Life) {
  const name = `${life.first}-${life.last}-age-${life.age}.json`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-')
  const file = new File([pack(life)], name, { type: 'application/json' })
  // Phones get the share sheet, so the file can go to Files, mail or anywhere else
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(e => { if (e.name !== 'AbortError') download(file) })
  } else download(file)
}
function download(file: File) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
  toast(`Saved ${plural(1, 'file')}: ${file.name}`)
}
export function ImportButton({ label = 'Import a life' }: { label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const { life } = useGame()
  const [text, setText] = useState<string | null>(null)
  return (
    <>
      <button onClick={() => input.current!.click()}>{label}</button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label={label} onChange={async e => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        const content = await file.text()
        if (life && !life.dead) setText(content)
        else importLife(content)
      }} />
      {text && <Sure title="Replace the current life?" yes="Replace" text={`${life?.first} ${life?.last}, ${life?.age}, will be gone unless you exported it.`} onYes={() => importLife(text)} onClose={() => setText(null)} />}
    </>
  )
}
