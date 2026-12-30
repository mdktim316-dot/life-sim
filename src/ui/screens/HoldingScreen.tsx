import { officePeople, teamOf } from '../../engine/crew'
import { useState } from 'react'
import type { Life } from '../../engine'
import { S as SEVERAL, allFirms, homeOf, valueOf } from '../../engine/firms'
import { combined, netOf } from '../../engine/books'
import { firmValue, sum } from '../../engine/util'
import { MenuRow, Page, Row, Section, Sheet, Slide } from '../parts'
import { money, plural, short } from '../format'
import { icons } from '../icons'
import { act, open } from '../store'
import { FirmRows, NoFirm } from './FirmScreen'

const up = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
/** Everything you own on one page: the parent company, each business under it, and money between them. */
export function HoldingScreen({ life }: { life: Life }) {
  const [move, setMove] = useState(false)
  const all = allFirms(life)
  const h = life.holding
  if (!all.length) return <NoFirm life={life} title="My Businesses" />
  const last = combined(life).at(-1)
  return (
    <Page title="My Businesses">
      <div className="hero small">
        <small>{h ? h.name : 'Everything you own'}</small>
        <strong>{money(firmValue(life))}</strong>
        <span className="muted">{plural(all.length, 'business', 'businesses')}. What it would all sell for today{h?.cash ? `, with ${money(h.cash)} in the parent company` : ''}.</span>
      </div>
      <Row label="You take home" note="A normal year from all of it, before taxes" value={money(sum(all.map(o => homeOf(o.job.firm!))))} />
      {last && <Row label="Net income last year" note="All of it together" value={money(netOf(last.book))} tone={netOf(last.book) < 0 ? 'bad' : undefined} />}
      <FirmRows life={life} />
      {h && <nav className="menulist flat">
        <MenuRow icon={icons.trend} title="Move money" note="Between your businesses, the parent company and you" onClick={() => setMove(true)} />
        <MenuRow icon={icons.book} title="All the books together" note="One set of statements for everything" onClick={() => open('books', 'all')} />
      </nav>}
      <Section title="Who runs what"><nav className="menulist flat">{all.map(o => { const f = o.job.firm!; const boss = f.boss === 'you' ? null : officePeople(life, f)[0]; return <MenuRow key={f.id} icon={icons.people} title={up(f.name)} note={boss ? `${boss.name}, ${boss.title.toLowerCase()}` : 'You run this one'} right={`${teamOf(f).toLocaleString('en-US')}`} onClick={() => open('crew', f.id)} /> })}</nav></Section>
      <Section title="Where the money sits">
        {h && <Row label={h.name} note={`The parent company. About ${money(SEVERAL.yearly)} a year to keep it going`} value={money(h.cash)} />}
        {all.map(o => <Row key={o.job.firm!.id} label={up(o.job.firm!.name)} note={`Would sell for ${money(valueOf(o.job.firm!, o.perf))}`} value={money(o.job.firm!.fund)} />)}
      </Section>
      {h && <p className="note pad">A parent company owns your businesses, so trouble at one is less likely to sink the others.</p>}
      {move && <MoveSheet life={life} onClose={() => setMove(false)} />}
    </Page>
  )
}
function MoveSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const h = life.holding!
  const spots = [{ id: 'me', name: 'You', cash: Math.max(0, life.money.cash) }, { id: 'holding', name: h.name, cash: h.cash }, ...allFirms(life).map(o => ({ id: o.job.firm!.id, name: up(o.job.firm!.name), cash: o.job.firm!.fund }))]
  const first = [...spots.slice(1), spots[0]].find(s => s.cash >= 1) ?? spots[0]
  const [from, setFrom] = useState(first.id)
  const [to, setTo] = useState(first.id === 'holding' ? spots[2].id : 'holding')
  const max = Math.floor(spots.find(s => s.id === from)!.cash)
  const [n, setN] = useState(Math.round(max / 2))
  const amount = Math.min(n, max)
  const list = (label: string, now: string, pick: (id: string) => void) => <><h3>{label}</h3><div className="chips">{spots.map(s => <button key={s.id} aria-pressed={now === s.id} onClick={() => pick(s.id)}>{s.name}, {short(s.cash)}</button>)}</div></>
  return (
    <Sheet strip="green" title="Move money" onClose={onClose} foot={<button className="go" disabled={amount < 1 || from === to} onClick={() => { if (act({ t: 'firmMove', from, to, amount })) onClose() }}>{from === to ? 'Pick two different places' : `Move ${money(amount)}`}</button>}>
      {list('From', from, id => { setFrom(id); setN(Math.round(spots.find(s => s.id === id)!.cash / 2)) })}
      {list('To', to, setTo)}
      {max > 0 ? <Slide live label="Amount" value={amount} max={max} step={1} show={money} onSet={v => setN(v >= max * 0.99 ? max : Math.round(v / 100) * 100)} /> : <p className="note">There is nothing there to move.</p>}
      <p className="note">Every move goes in the books of both. Money inside was already taxed, so nothing is owed when it moves.</p>
    </Sheet>
  )
}
