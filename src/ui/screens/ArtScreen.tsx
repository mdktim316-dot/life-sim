// The art page: every car and home in the game with the names covered. Tap one to see what it is.
import { useState, type ReactNode } from 'react'
import { CATALOG } from '../../engine/catalog'
import { HOME_TYPES, PICKABLE, carName, colorName, paintsFor, regionOf } from '../../engine/data'
import { paintShown } from '../../engine/photos'
import { CarArt } from '../CarArt'
import { HomeArt } from '../HomeArt'
import { icons } from '../icons'
import { go } from '../store'

const CARS: Record<string, string> = { economy: 'Economy', family: 'Family', truck: 'Trucks', ev: 'Electric', sport: 'Sports', muscle: 'Muscle', luxury: 'Luxury', sportlux: 'Fast luxury', supercar: 'Supercars', exotic: 'Exotics', ultralux: 'Ultra luxury', hyper: 'Hypercars', modern_classic: 'Modern classics', classic: 'Classics', all: 'Every car' }
const HOMES: Record<string, [string, string[]]> = { city: ['City', ['studio', 'walkup', 'condo', 'highrise', 'coop', 'loft', 'townhouse', 'brownstone', 'penthouse']], small: ['Small', ['mobile', 'tiny', 'duplex', 'starter', 'bungalow', 'cape', 'ranch', 'split']], family: ['Family', ['suburban', 'colonial', 'craftsman', 'tudor', 'victorian', 'spanish', 'midcentury', 'modern']], country: ['Country', ['farmhouse', 'modernfarm', 'cabin', 'aframe', 'lake', 'ranchestate']], grand: ['Grand', ['mansion', 'glass', 'chateau', 'estate']], all: ['Every home', []] }
const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
interface Piece { id: string; art: ReactNode; name: string; more: string }

function cars(kind: string): Piece[] {
  return CATALOG.filter(r => kind === 'all' || r.kind === kind).map(row => {
    const id = `${row.id}/base/${row.years[1]}`
    const paints = paintsFor(id)
    const paint = paintShown(id, paints[seedOf(row.id) % paints.length].id)
    return { id, art: <CarArt id={id} color={paint} />, name: carName(id).replace(/ base$/i, ''), more: colorName(paint) }
  })
}
function homes(kind: string): Piece[] {
  return HOME_TYPES.filter(t => kind === 'all' || HOMES[kind][1].includes(t.id)).flatMap((t, i) => [0, 1, 2, 3].map(v => {
    const places = PICKABLE.filter(c => !t.where || t.where.includes(regionOf(c.id)))
    const city = places[(i + v * 3) % places.length]
    const look = [v, (v + i) % 4, (v * 3 + i) % 4, (v + 2 * i) % 4, (v + i) % 2]
    return { id: t.id + v, art: <HomeArt typeId={t.id} color={t.colors[(v + i) % t.colors.length]} look={look} city={city.id} garage={t.garage[Math.min(1, v)]} />, name: t.name, more: city.name }
  }))
}
export function ArtScreen() {
  const [what, setWhat] = useState<'cars' | 'homes'>('cars')
  const [kind, setKind] = useState('economy')
  const [names, setNames] = useState(false)
  const [shown, setShown] = useState<string[]>([])
  const pieces = what === 'cars' ? cars(kind) : homes(kind)
  const swap = (to: 'cars' | 'homes') => { setWhat(to); setKind(to === 'cars' ? 'economy' : 'city') }
  return (
    <div className="screen">
      <header className="top"><button className="icon" aria-label="Back" onClick={() => go('title')}>{icons.back}</button><h1>{what === 'cars' ? 'Name that car' : 'Name that home'}</h1><button className="chip" aria-pressed={names} onClick={() => setNames(!names)}>{names ? 'Hide names' : 'Show names'}</button></header>
      <div className="seg artseg" role="group" aria-label="What to look at"><button aria-pressed={what === 'cars'} onClick={() => swap('cars')}>Cars</button><button aria-pressed={what === 'homes'} onClick={() => swap('homes')}>Homes</button></div>
      <div className="chips tight">{(what === 'cars' ? Object.entries(CARS) : Object.entries(HOMES).map(([id, [label]]) => [id, label])).map(([id, label]) => <button key={id} aria-pressed={kind === id} onClick={() => setKind(id)}>{label}</button>)}</div>
      <div className="gallery">{pieces.map(p => {
        const seen = names || shown.includes(p.id)
        return <button key={p.id} onClick={() => setShown(s => s.includes(p.id) ? s.filter(x => x !== p.id) : [...s, p.id])}>
          {p.art}
          <small>{seen ? <><b>{p.name}</b>{p.more}</> : 'Tap to see'}</small>
        </button>
      })}</div>
    </div>
  )
}
