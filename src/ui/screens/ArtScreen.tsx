// The art page: every car and home in the game with the names covered. Tap one to see what it is.
import { useState } from 'react'
import { CATALOG } from '../../engine/catalog'
import { carName, paintsFor } from '../../engine/data'
import { CarArt } from '../CarArt'
import { icons } from '../icons'
import { go } from '../store'

const KINDS: Record<string, string> = { economy: 'Economy', family: 'Family', truck: 'Trucks', ev: 'Electric', sport: 'Sports', muscle: 'Muscle', luxury: 'Luxury', sportlux: 'Fast luxury', supercar: 'Supercars', exotic: 'Exotics', ultralux: 'Ultra luxury', hyper: 'Hypercars', modern_classic: 'Modern classics', classic: 'Classics' }
const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)

export function ArtScreen() {
  const [kind, setKind] = useState('economy')
  const [names, setNames] = useState(false)
  const [shown, setShown] = useState<string[]>([])
  const cars = kind === 'all' ? CATALOG : CATALOG.filter(r => r.kind === kind)
  return (
    <div className="screen">
      <header className="top"><button className="icon" aria-label="Back" onClick={() => go('title')}>{icons.back}</button><h1>Name that car</h1><button className="chip" aria-pressed={names} onClick={() => setNames(!names)}>{names ? 'Hide names' : 'Show names'}</button></header>
      <div className="chips tight">{[...Object.entries(KINDS), ['all', 'Every car']].map(([id, label]) => <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)}>{label}</button>)}</div>
      <div className="gallery">{cars.map(row => {
        const id = `${row.id}/base/${row.years[1]}`
        const paints = paintsFor(id)
        const paint = paints[seedOf(row.id) % paints.length]
        const seen = names || shown.includes(row.id)
        return <button key={row.id} onClick={() => setShown(s => s.includes(row.id) ? s.filter(x => x !== row.id) : [...s, row.id])}>
          <CarArt id={id} color={paint.id} />
          <small>{seen ? <><b>{carName(id).replace(/ base$/i, '')}</b>{paint.name}</> : 'Tap to see'}</small>
        </button>
      })}</div>
    </div>
  )
}
