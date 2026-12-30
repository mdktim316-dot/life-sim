// The record book: all-time records on top, then every life you have finished.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { GROUPS } from '../../engine/data'
import { Stand } from '../Front'
import { platesOf } from '../Plates'
import { short } from '../format'
import { icons } from '../icons'
import { Sure } from '../parts'
import { ALL, SORTS, holders, recOf, sifted, sorted, type Rec, type SortKey, type TopKey } from '../records'
import { deletePast, sortLives, starPast, useGame, viewPast } from '../store'
import { Face } from './PeopleScreen'

const none = '\u2013'
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const show: Record<SortKey, (r: Rec) => string> = {
  score: r => (r.score === null ? none : String(r.score)), net: r => (r.net === null ? none : short(r.net)), peak: r => (r.peak === null ? none : short(r.peak)), age: r => String(r.age),
  happy: r => (r.happy === null ? none : String(Math.round(r.happy))), kids: r => (r.kids === null ? none : String(r.kids)), cars: r => (r.cars === null ? none : String(r.cars)), homes: r => (r.homes === null ? none : String(r.homes)),
  pay: r => (r.pay === null ? none : short(r.pay)), at: r => (r.at === null ? none : new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })),
}
const TOPS: [TopKey, string, (r: Rec) => string][] = [
  ['score', 'Highest score', show.score], ['net', 'Richest', show.net], ['age', 'Longest life', r => `${r.age} years`], ['happy', 'Happiest', r => `${show.happy(r)} of 100`],
  ['kids', 'Most kids', show.kids], ['cars', 'Most cars', show.cars], ['firm', 'Biggest business', r => `${short(r.firm!.sales)} a year`],
]
/** Shown on every card, so sorting by one of these does not need to say it twice */
const ALWAYS: SortKey[] = ['score', 'net', 'kids', 'age']

const LifeCard = memo(({ r, plates, by, edit, onOpen, onDelete }: { r: Rec; plates: number; by: SortKey; edit: boolean; onOpen: (id: string) => void; onDelete: (r: Rec) => void }) => (
  <li className="lifecard">
    <button className="open" onClick={() => onOpen(r.id)}>
      <Face p={r} />
      <span><b>{r.name}, {r.age}</b><small>{r.job}{r.gen > 1 ? ` · Generation ${r.gen}` : ''}</small></span>
      <dl>
        <div className={by === 'net' ? 'on' : ''}><dt>Net worth</dt><dd>{show.net(r)}</dd></div>
        <div className={by === 'score' ? 'on' : ''}><dt>Score</dt><dd>{show.score(r)}</dd></div>
        <div className={by === 'kids' ? 'on' : ''}><dt>Kids</dt><dd>{show.kids(r)}</dd></div>
        <div><dt>Plates</dt><dd>{plates}</dd></div>
        {!ALWAYS.includes(by) && <div className="on"><dt>{by === 'at' ? 'Finished' : by === 'peak' ? 'Peak' : by === 'pay' ? 'Top pay' : by === 'happy' ? 'Happy' : SORTS.find(s => s[0] === by)![1]}</dt><dd>{show[by](r)}</dd></div>}
      </dl>
    </button>
    {edit ? <button className="mark danger" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r)}>{icons.bin}</button>
      : <button className="mark" aria-pressed={r.fav} aria-label={`${r.fav ? 'Unstar' : 'Star'} ${r.name}`} onClick={() => starPast(r.id)}>{icons.star}</button>}
  </li>
))

/** How far down the list you were when you opened a life, so Back lands on the same card */
let spot = 0
export function LivesScreen() {
  const { past, lives: { by, up, only } } = useGame()
  const [edit, setEdit] = useState(false)
  const [gone, setGone] = useState<Rec | null>(null)
  const recs = useMemo(() => past.map(recOf), [past])
  const tops = useMemo(() => holders(recs), [recs])
  const plates = useMemo(() => new Map(past.map(p => [p.id, platesOf(p).length])), [past])
  const groups = useMemo(() => [...new Set(recs.map(r => r.group).filter(Boolean) as string[])].sort((a, b) => GROUPS[a].localeCompare(GROUPS[b])), [recs])
  // Only worth a filter once two lives share a family
  const families = useMemo(() => { const n = new Map<string, number>(); for (const r of recs) n.set(r.family, (n.get(r.family) ?? 0) + 1); return [...n].filter(x => x[1] > 1).map(x => x[0]) }, [recs])
  const list = useMemo(() => sorted(sifted(recs, only), by, up), [recs, only, by, up])
  const box = useRef<HTMLUListElement>(null)
  const page = () => box.current?.closest('main')
  const see = useMemo(() => (id: string) => { spot = page()?.scrollTop ?? 0; viewPast(past.find(p => p.id === id)!) }, [past])
  useLayoutEffect(() => {
    const chip = box.current?.parentElement?.querySelector<HTMLElement>('.sorts [aria-pressed=true]')
    if (chip) chip.parentElement!.scrollLeft = chip.offsetLeft - 60
    if (spot) page()?.scrollTo(0, spot)
    spot = 0
  }, [])
  // A new sort or filter starts from its first card, wherever you had scrolled to
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    const bar = box.current?.parentElement?.querySelector<HTMLElement>('.sortbar')
    const main = page()
    if (bar && main && main.scrollTop > bar.offsetTop) main.scrollTo(0, bar.offsetTop)
  }, [by, up, only])
  if (!past.length) return <Stand title="Best lives"><p className="story pad">Every life you finish is kept here, with the records it holds. Your first one starts the book.</p></Stand>
  const filtered = !!(only.group || only.family || only.fav)
  return (
    <Stand title="Best lives" aside={<button className="edit" aria-pressed={edit} onClick={() => setEdit(!edit)}>{edit ? 'Done' : 'Edit'}</button>}>
      <ul className="records" ref={box}>{TOPS.map(([k, label, say]) => { const r = tops[k]; return <li key={k}><button disabled={!r} onClick={() => r && see(r.id)}><small>{label}</small><b>{r ? say(r) : none}</b><span>{r ? (k === 'firm' ? r.firm!.name : r.name) : 'Nobody yet'}</span></button></li> })}</ul>
      <div className="sortbar">
        <div className="sorts" role="group" aria-label="Sort by">{SORTS.map(([k, label]) => <button key={k} aria-pressed={by === k} aria-label={by === k ? `${label}, ${up ? 'lowest' : 'highest'} first. Tap to flip` : `Sort by ${label}`} onClick={() => sortLives(by === k ? { up: !up } : { by: k, up: false })}>{label}{by === k && <i>{up ? '↑' : '↓'}</i>}</button>)}</div>
        <div className="sifts">
          <button aria-pressed={only.fav} aria-label="Only starred lives" onClick={() => sortLives({ only: { ...only, fav: !only.fav } })}>{icons.star}</button>
          <select aria-label="Career field" value={only.group} onChange={e => sortLives({ only: { ...only, group: e.target.value } })}><option value="">Any career</option>{groups.map(g => <option key={g} value={g}>{cap(GROUPS[g])}</option>)}</select>
          {families.length > 0 && <select aria-label="Family" value={only.family} onChange={e => sortLives({ only: { ...only, family: e.target.value } })}><option value="">Any family</option>{families.map(f => <option key={f} value={f}>{f}'s family</option>)}</select>}
        </div>
      </div>
      <p className="note count">{filtered ? `${list.length} of ${recs.length} lives` : `${recs.length} ${recs.length === 1 ? 'life' : 'lives'}`}{edit && '. Tap the bin to delete one'}</p>
      {list.length ? <ul className="lifecards">{list.map(r => <LifeCard key={r.id} r={r} plates={plates.get(r.id) ?? 0} by={by} edit={edit} onOpen={see} onDelete={setGone} />)}</ul>
        : <div className="pad"><p>No life fits that.</p><button className="ghost gapup" onClick={() => sortLives({ only: ALL })}>Show all of them</button></div>}
      {gone && <DeleteLife r={gone} onClose={() => setGone(null)} />}
    </Stand>
  )
}
export const DeleteLife = ({ r, onClose, onGone }: { r: { id: string; name: string; age: number; score: number | null }; onClose: () => void; onGone?: () => void }) => (
  <Sure title="Delete this life?" yes="Delete it" text={`${r.name}, ${r.age}${r.score === null ? '' : `, who scored ${r.score}`}. The story, the numbers and any records go with it, and it can't be undone. The plates you earned stay.`} onYes={() => { deletePast(r.id); onGone?.() }} onClose={onClose} />
)
