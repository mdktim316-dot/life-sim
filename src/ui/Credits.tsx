// Who took every car photo, and under what license. Creative Commons asks for all of it, and the photographers earned it.
import { PHOTOS, PHOTO_CHANGES } from '../engine/photos'
import { CATALOG } from '../engine/catalog'

const NAMES = new Map(CATALOG.map(r => [r.id, `${r.make} ${r.name}`]))
export function Credits() {
  const list = PHOTOS.map(p => ({ p, name: `${p.year} ${NAMES.get(p.car) ?? p.car}` })).sort((a, b) => a.name.slice(5).localeCompare(b.name.slice(5)) || a.p.year - b.p.year)
  return (
    <div className="credits">
      <p>Every car photo comes from Wikimedia Commons, from people who chose to share their work. {PHOTO_CHANGES}</p>
      <p>An edited photo keeps the license of the original, so you may reuse any of them on the same terms.</p>
      <ul>{list.map(({ p, name }) => <li key={`${p.car}${p.to ?? ''}${p.trims ?? ''}`}><b>{name}</b><span>Photo by {p.by}</span><span><a href={p.page} target="_blank" rel="noreferrer">Original</a>{p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a> : <i>{p.license}</i>}</span></li>)}</ul>
    </div>
  )
}
