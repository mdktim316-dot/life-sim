import { useState } from 'react'
import type { Life } from '../../engine'
import { FIRMS, PARTNERS } from '../../engine/data'
import { balanceSheet, cashFlow, combined, incomeStatement, madeIn, netOf, normalBook, ratios, simpleYear, type BookLine } from '../../engine/books'
import { fundsCan } from '../../engine/forms'
import { allFirms, buyerRow, loanOf, pickFirm, firmOf, growthOf, kindOf, mineOf, placesWord, priceParts, proceeds, runWord, stageOf, valueOf, wholeOf } from '../../engine/firms'
import { changesOf } from '../../engine/partners'
import { NowAfter } from './PartnersScreen'
import { firstName, kidsOf } from '../../engine/systems/people'
import { MenuRow, Page, Row, Section, Sheet, Sure } from '../parts'
import { money, plural } from '../format'
import { icons } from '../icons'
import { act, back, open } from '../store'
import { NoFirm } from './FirmScreen'

const W = FIRMS.words as unknown as Record<string, [string, string]> & { ratios: Record<'gross' | 'net' | 'cover', [string, string]>; tabs: Record<Tab, [string, string]> }
type Tab = 'year' | 'income' | 'owns' | 'cash'
const TABS: Tab[] = ['year', 'income', 'owns', 'cash']

/** What the business made, what it owns and where the cash went, one finished year at a time. */
export function BooksScreen({ life: whole, id }: { life: Life; id?: string }) {
  const all = id === 'all' ? combined(whole) : null
  const life = all ? whole : pickFirm(whole, id) ?? whole
  const f = all ? null : firmOf(life)
  const [tab, setTab] = useState<Tab>('year')
  const books = all ? all.map(y => y.book) : f?.books ?? []
  const [at, setAt] = useState(books.length - 1)
  if (all && !all.length) return <Page title="All of it together"><p className="note pad">The first full year with a parent company is not over yet. After that, one set of books covers everything you own.</p></Page>
  if (!f && !all) return <NoFirm life={whole} title="The books" />
  const b = books[Math.min(at, books.length - 1)] ?? normalBook(life, f!)
  const goods = f ? kindOf(f.careerId).goodsName : 'supplies'
  const each = all?.[Math.min(at, books.length - 1)]?.rows ?? []
  const lines = tab === 'year' ? simpleYear(life, f, b) : tab === 'income' ? incomeStatement(b) : tab === 'owns' ? balanceSheet(b) : cashFlow(b)
  const r = ratios(b)
  const last = f && tab === 'year' ? books[Math.min(at, books.length - 1) - 1] : undefined
  const moved = last ? changesOf(last, b).slice(0, 5) : []
  const rest = f ? 1 - mineOf(f) - (f.owners ?? []).reduce((n, o) => n + o.share, 0) : 0
  const say = (l: BookLine) => {
    const key = l.id === 'bill' && l.amount > 0 && tab === 'income' ? 'billIn' : l.id === 'lost' && l.amount > 0 && tab === 'income' ? 'lostIn' : l.id
    return [W[key][0].replace('{goods}', goods), W[key][1]] as const
  }
  return (
    <Page title={all ? 'All of it together' : 'The books'}>
      <div className="hero small">
        <small>{f ? f.name.replace(/^[a-z]/, c => c.toUpperCase()) : whole.holding!.name}</small>
        <strong>{books.length ? `The year you were ${b.age}` : 'A normal year'}</strong>
        <span className="muted">{!f ? `${plural(each.length, 'business', 'businesses')}, with money they sent each other taken out` : books.length ? `${b.places} ${b.places === 1 ? kindOf(f.careerId).place : kindOf(f.careerId).places} open` : 'What to expect. The real books start after your first full year.'}</span>
      </div>
      {books.length > 1 && <div className="chips tight">{books.map((x, i) => <button key={x.age} aria-pressed={i === Math.min(at, books.length - 1)} onClick={() => setAt(i)}>Age {x.age}</button>)}</div>}
      <div className="seg" role="radiogroup" aria-label="Which statement">{TABS.map(t => <button key={t} role="radio" aria-checked={t === tab} onClick={() => setTab(t)}>{W.tabs[t][0]}</button>)}</div>
      <p className="note">{W.tabs[tab][1]}</p>
      <dl className="books">
        {lines.map((l, i) => {
          const [name, means] = say(l)
          return <div key={`${l.id}${i}`} className={l.total ? 'total' : ''}><dt>{name}{means && <small>{means}</small>}</dt><dd className={l.total && l.amount < 0 ? 'bad' : l.id === 'keep' || l.id === 'net' && l.total ? 'good' : ''}>{l.amount < 0 ? `(${money(-l.amount)})` : money(l.amount)}</dd></div>
        })}
      </dl>
      {moved.length > 0 && <Section title="What changed this year" aside="Next to the year before">
        {moved.map(m => <Row key={m.id} label={PARTNERS.why[m.id][m.amount > 0 ? 0 : 1]} value={`${m.amount > 0 ? '+' : '-'}${money(Math.abs(m.amount))}`} tone={m.amount > 0 ? 'good' : 'bad'} />)}
      </Section>}
      {f && tab === 'year' && mineOf(f) < 1 && <Section title="Each owner's part">
        <Row label="You" note={pct(mineOf(f))} value={money(Math.round(madeIn(b) * mineOf(f)))} />
        {(f.owners ?? []).map(o => <Row key={o.id} label={o.name} note={`${pct(o.share)}. Put in ${money(o.put)}`} value={money(Math.round(madeIn(b) * o.share))} />)}
        {rest > 0.005 && <Row label="Investors" note={pct(rest)} value={money(Math.round(madeIn(b) * rest))} />}
        {!!f.put?.total && <Row label="Your own money put in" note="All the years together" value={money(f.put.total)} />}
      </Section>}
      {each.length > 0 && <Section title="Net income of each">{each.map(r => <Row key={r.name} label={r.name.replace(/^[a-z]/, c => c.toUpperCase())} value={money(netOf(r.book))} tone={netOf(r.book) < 0 ? 'bad' : undefined} />)}<Row label={whole.holding!.name} note="What the parent company costs to keep" value={money(netOf(b) - each.reduce((n, r) => n + netOf(r.book), 0))} /><Row label="Together" value={money(netOf(b))} /></Section>}
      <p className="note">Numbers in parentheses are money going out. That is how accountants write it.</p>
      {tab === 'income' && <Section title="How healthy it is">
        <Row label={W.ratios.gross[0]} note={W.ratios.gross[1].replace('{n}', `${Math.round(r.gross * 100)}`)} value={`${(r.gross * 100).toFixed(0)}%`} />
        <Row label={W.ratios.net[0]} note={W.ratios.net[1].replace('{n}', `${Math.round(r.net * 100)}`)} value={`${(r.net * 100).toFixed(1)}%`} />
        {r.cover !== null && <Row label={W.ratios.cover[0]} note={W.ratios.cover[1].replace('{n}', r.cover.toFixed(1))} value={`${r.cover.toFixed(1)}x`} tone={r.cover < 1.3 ? 'bad' : 'good'} />}
      </Section>}
    </Page>
  )
}

const pct = (n: number) => `${Math.round(n * 100)}%`
const word = (n: number) => (n >= 1.04 ? 'Helps' : n <= 0.96 ? 'Hurts' : 'About normal')
const tone = (n: number) => (n >= 1.04 ? 'good' as const : n <= 0.96 ? 'bad' as const : undefined)
/** The price, what goes into it, what you would keep, and who would pay it. */
export function SellFirmScreen({ life: whole, id }: { life: Life; id?: string }) {
  const life = pickFirm(whole, id) ?? whole
  const f = pickFirm(whole, id) && firmOf(life)
  const [who, setWho] = useState<string | null>(null)
  const [close, setClose] = useState(false)
  if (!f) return <NoFirm life={whole} title="Sell the business" />
  const rest = allFirms(whole).length > 1 || !whole.career.job?.firm
  const perf = life.career.perf
  const firm = f.name.replace(/^[a-z]/, c => c.toUpperCase())
  const value = valueOf(f, perf)
  const parts = priceParts(f, perf)
  const things = wholeOf(f, perf) > parts.profit * parts.times * parts.rep * parts.brand * parts.runs * parts.years * parts.growth + 1
  const q = proceeds(life, value)
  const bids = f.bids?.turn === life.turn ? f.bids.list : null
  const buyer = (id: string) => { const row = buyerRow(id), b = bids?.find(x => x.id === id); return { ...row, ...(b?.part ? { part: b.part } : {}) } }
  const bid = who ? bids?.find(b => b.id === who) : null
  const name = (b: { id: string; who?: string }) => { const p = b.who && life.people.find(x => x.id === b.who); return p ? firstName(p) : bids?.find(x => x.id === b.id)?.by ?? buyer(b.id).name }
  const heirs = kidsOf(life).some(p => p.kid?.firm && !p.kid.firm.owns)
  return (
    <Page title="Sell the business">
      <div className="hero small">
        <small>{firm}, {placesWord(f)}</small>
        <strong>{money(value)}</strong>
        <span className="muted">{things ? 'Mostly for the equipment. A longer run of profits is worth more.' : `About ${(wholeOf(f, perf) / Math.max(1, parts.profit)).toFixed(1)} years of profit${mineOf(f) < 1 ? ', for your share' : ''}.`}</span>
      </div>
      <Section title="What you would keep">
        <Row label="Fees" note="The broker and the lawyers" value={`-${money(q.fee)}`} />
        <Row label="Taxes" note="On what you gained" value={`-${money(q.tax)}`} />
        {q.debt > 0 && <Row label="The business loan" note="The bank gets paid first" value={`-${money(q.debt)}`} />}
        <Row label="You keep" value={money(q.keep)} tone={q.keep > 0 ? 'good' : 'bad'} />
      </Section>
      <Section title="Who would buy it">
        {bids?.length ? <div className="list bids">{bids.map(b => <button key={b.id} onClick={() => setWho(b.id)}><span>{name(b)}<small>{buyer(b.id).part < 1 ? `For ${Math.round(buyer(b.id).part * 100)}% of it, and you keep running it` : 'For all of it'}</small></span><b>{money(b.price)}</b>{icons.next}</button>)}</div>
          : bids ? <p className="note">Everybody walked away. Ask again next year.</p>
          : <><p className="note">Ask around and see what people offer. You can say no to all of them.</p><button className="go" disabled={!f.years} onClick={() => act({ t: 'firmBids', firm: f.id })}>{f.years ? 'Ask for offers' : 'Nobody buys one in its first year'}</button></>}
        {!fundsCan(f) && <><p className="note">Private equity can only buy all of it. The way it is set up, they can't own a part next to you.</p><nav className="menulist flat"><MenuRow icon={icons.scales} title="Change the business type" onClick={() => open('bizform', f.id)} /></nav></>}
        <nav className="menulist flat"><MenuRow icon={icons.people} title="Hand it to family instead" note={heirs ? 'They already work here' : 'Somebody has to work here first'} onClick={() => open('firm', f.id)} /></nav>
      </Section>
      <Section title="What moves the price">
        <Row label="Profit" note="A normal year" value={money(parts.profit)} />
        <Row label="Size" note="Bigger ones sell for more years of profit" value={`${parts.times.toFixed(1)}x`} />
        <Row label="Word of mouth" value={word(parts.rep)} tone={tone(parts.rep)} />
        <Row label="The name" note={stageOf(f).name} value={word(parts.brand)} tone={tone(parts.brand)} />
        <Row label="How it runs without you" note={f.boss === 'you' ? 'If you leave, so does half of what makes it work' : `Somebody else opens up in the morning. Right now: ${runWord(perf).toLowerCase()}`} value={word(parts.runs)} tone={tone(parts.runs)} />
        <Row label="Years open" note={plural(f.years, 'year')} value={word(parts.years)} tone={tone(parts.years)} />
        <Row label="Growth" note={(f.books?.length ?? 0) > 1 ? `Sales ${growthOf(f) >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(growthOf(f) * 100))}% a year` : 'Not enough years on the books yet'} value={word(parts.growth)} tone={tone(parts.growth)} />
      </Section>
      {!f.years && <div className="exits"><button className="link danger" onClick={() => setClose(true)}>Close it for good</button></div>}
      {close && <Sure title={`Close ${firm}?`} yes="Close it" text={`It is too new for anybody to buy.${loanOf(life) ? ' You would still owe the bank.' : ''}${rest ? '' : ' After that you need something else to do.'}`} onYes={() => { act({ t: 'quitJob', firm: f.id }) }} onClose={() => setClose(false)} />}
      {bid && (() => {
        const b = buyer(bid.id)
        const x = proceeds(life, bid.price, b.part)
        return (
          <Sheet strip="green" title={name(bid)} onClose={() => setWho(null)} foot={<><button className="ghost" disabled={!!bid.pushed} onClick={() => { act({ t: 'firmPush', id: bid.id, firm: f.id }); setWho(null) }}>{bid.pushed ? 'Final offer' : 'Ask for more'}</button><button className="go" onClick={() => { setWho(null); if (act({ t: 'firmSell', id: bid.id, firm: f.id }) && b.part === 1) back() }}>{b.part < 1 ? `Sell ${Math.round(b.part * 100)}%` : 'Sell it'}</button></>}>
            <p className="note">{b.detail}</p>
            {bid.tie && <p className="note">{bid.tie}.</p>}
            <Row label="Their price" note={b.part < 1 ? `For ${Math.round(b.part * 100)}% of it` : 'For all of it'} value={money(x.price)} />
            <Row label="Fees" value={`-${money(x.fee)}`} />
            <Row label="Taxes" value={`-${money(x.tax)}`} />
            {x.debt > 0 && <Row label="The business loan" value={`-${money(x.debt)}`} />}
            <Row label="You keep" value={money(x.keep)} tone={x.keep > 0 ? 'good' : 'bad'} />
            {b.part < 1 && <NowAfter life={whole} id={f.id} action={{ t: 'firmSell', id: bid.id, firm: f.id }} />}
            <p className="note">{b.part >= 0.5 && b.part < 1 ? `You stay and run it for a salary, and you still own ${Math.round((1 - b.part) * 100)}%. They put debt on it and set a number to hit. In 4 to 6 years they sell, and your part pays a second time. Miss the number for years and they bring in somebody else.` : b.part < 1 ? `You still own ${Math.round((1 - b.part) * 100)}% and nobody tells you what to do.` : rest ? 'It leaves your hands. Everything else you own stays yours.' : 'You leave, and you need something else to do.'}{bid.pushed ? '' : ' If you ask for more, they might raise it, hold, or walk away.'}</p>
          </Sheet>
        )
      })()}
    </Page>
  )
}
