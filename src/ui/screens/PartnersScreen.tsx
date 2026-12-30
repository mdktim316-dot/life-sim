import { useMemo, useState } from 'react'
import type { Action, Life } from '../../engine'
import { PARTNERS as P } from '../../engine/data'
import { firmOf, loanOf, mineOf, openCost, pickFirm, takeOf } from '../../engine/firms'
import { knowOf, matePrice, mates, mateStanding, outPrice, putPlan, spendMost, spendStanding, termsOf, type Mate, type Spend, type Terms } from '../../engine/partners'
import { nowAfter } from '../../engine/preview'
import { afford } from '../../engine/systems/afford'
import { budget } from '../../engine/systems/budget'
import { AffordNote } from '../Budget'
import { Bar, Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { money } from '../format'
import { act } from '../store'
import { NoFirm } from './FirmScreen'

const pc = (n: number) => `${Math.round(n * 100)}%`
const first = (name: string) => name.split(' ')[0]
const W = P.words
/** Cents matter to nobody here. */
const about = (n: number) => money(Math.round(n / 100) * 100)

/** A normal year now and after, from doing it to a copy of your life. */
export function NowAfter({ life, id, action }: { life: Life; id: string; action: Action }) {
  const key = JSON.stringify(action)
  const { now, after } = useMemo(() => nowAfter(life, id, action), [life, id, key])
  if (!now || !after) return null
  const rows: [string, string, string, number][] = [
    [W.sales, about(now.sales), about(after.sales), after.sales - now.sales], [W.costs, about(now.costs), about(after.costs), now.costs - after.costs], [W.profit, about(now.profit), about(after.profit), after.profit - now.profit],
    ...(now.mine !== after.mine ? [[W.mine, pc(now.mine), pc(after.mine), after.mine - now.mine] as [string, string, string, number]] : []),
    [W.take, about(now.take), about(after.take), after.take - now.take], [W.risk, pc(now.risk), pc(after.risk), now.risk - after.risk], [W.hours, `${now.hours} hrs`, `${after.hours} hrs`, now.hours - after.hours],
  ]
  return (
    <>
      <table className="nowafter">
        <thead><tr><th>{W.head}</th><th>{W.now}</th><th>{W.after}</th></tr></thead>
        <tbody>{rows.map(([label, a, b, up]) => <tr key={label} className={label === W.take ? 'takehome' : ''}><th>{label}</th><td>{a}</td><td className={a === b ? '' : up > 0 ? 'good' : 'bad'}>{b}</td></tr>)}</tbody>
      </table>
      {rows.every(([, a, b]) => a === b) && <p className="note">{W.same}</p>}
    </>
  )
}
/** One decision about the business: what it is, what it does, and yes or no. */
export function ChangeSheet({ life, id, title, note, action, verb, onClose }: { life: Life; id: string; title: string; note?: string; action: Action; verb: string; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose} foot={<button className="go" onClick={() => { act({ ...action, firm: id } as Action); onClose() }}>{verb}</button>}>
      {note && <p className="note">{note}</p>}
      <NowAfter life={life} id={id} action={{ ...action, firm: id } as Action} />
    </Sheet>
  )
}

/** Putting your own savings to work, with what it leaves you. */
export function PutInSheet({ life: whole, id, onClose }: { life: Life; id: string; onClose: () => void }) {
  const life = pickFirm(whole, id)!
  const f = firmOf(life)!
  const loan = loanOf(life, f)
  const ways = (Object.keys(P.spend) as Spend[]).filter(k => k !== 'loan' || !!loan?.balance)
  const [how, setHow] = useState<Spend>('fix')
  const most = spendMost(life, f, how)
  const [part, setPart] = useState(0.25)
  const amount = Math.round(most * part / 100) * 100 || Math.floor(most * part)
  const s = spendStanding(life, f, how, Math.max(1, amount))
  const plan = putPlan(f, how, amount)
  const action = { t: 'putIn', how, amount, firm: id } as const
  const after = useMemo(() => nowAfter(whole, id, action).life, [whole, id, how, amount])
  const b = after && budget(after)
  const spare = life.money.cash - plan.yours
  const year = Math.max(1, b ? b.housing + b.living + b.cars + b.debts : 1)
  const ok = s.status === 'ready' && amount > 0
  return (
    <Sheet title="Put your own money in" onClose={onClose} foot={<button className="go" disabled={!ok} onClick={() => { act(action); onClose() }}>{ok ? `Put in ${money(plan.yours)}` : 'Not right now'}</button>}>
      <Pick label="What it does" value={how} onPick={v => setHow(v as Spend)} options={ways.map(k => ({ id: k, label: P.spend[k].label, detail: P.spend[k].detail }))} />
      <div className="chips">{[0.1, 0.25, 0.5, 1].map(x => <button key={x} aria-pressed={part === x} onClick={() => setPart(x)}>{x === 1 ? 'The most' : money(Math.round(most * x / 100) * 100)}</button>)}</div>
      <Row label="You pay" note={`From your cash of ${money(life.money.cash)}`} value={money(plan.yours)} />
      {plan.theirs > 0 && <Row label={plan.who.length ? `${plan.who.map(o => first(o.name)).join(' and ')} pay${plan.who.length === 1 ? 's' : ''}` : 'Your investors pay'} note="Their part of it" value={money(plan.theirs)} />}
      <Row label="You have left" note={spare < 0 ? 'More than you have' : `Pays your bills for ${year > 0 && spare / year < 2 ? `about ${Math.round(spare / year * 12)} months` : `about ${Math.min(99, Math.round(spare / year))} years`} with nothing coming in`} value={money(Math.max(0, spare))} tone={spare < year / 4 ? 'bad' : undefined} />
      {after && b && b.free < 0 && <AffordNote life={after} a={afford(after, b)} b={b} deal />}
      {ok && <NowAfter life={whole} id={id} action={action} />}
      <Needs s={s} />
      {f.put?.total ? <p className="note">You have put in {money(f.put.total)} since it opened.</p> : null}
    </Sheet>
  )
}

/** Who owns it with you, and who could. */
export function PartnersScreen({ life: whole, id }: { life: Life; id?: string }) {
  const life = pickFirm(whole, id)
  const f = life && firmOf(life)
  const [ask, setAsk] = useState<string | null>(null)
  const [out, setOut] = useState<string | null>(null)
  if (!life || !f) return <NoFirm life={whole} title="Partners" />
  const owners = f.owners ?? []
  const quiet = 1 - mineOf(f) - owners.reduce((n, o) => n + o.share, 0)
  const all = mates(life, f)
  const who = all.find(m => m.id === ask)
  const going = owners.find(o => o.id === out)
  const everything = takeOf(f) / Math.max(0.01, mineOf(f))
  return (
    <Page title="Partners">
      <div className="hero small"><small>{f.name.replace(/^[a-z]/, c => c.toUpperCase())}</small><strong>You own {pc(mineOf(f))}</strong><span className="muted">About {about(takeOf(f))} in a normal year</span></div>
      {(owners.length > 0 || quiet > 0.005) && <Section title="Who else owns it">
        <div className="list people">{owners.map(o => <button key={o.id} onClick={() => setOut(o.id)}><span>{o.name}<small>{P.how[o.from ?? 'coworker']}. {o.runs === 'both' ? 'Works in it with you' : 'Put money in'}, and {P.wants[o.want ?? 'money'].line}</small><Bar value={o.mood ?? 60} tone={(o.mood ?? 60) < 35 ? 'low' : 'own'} /></span><b>{pc(o.share)}<small>{about(everything * o.share)}</small></b></button>)}</div>
        {quiet > 0.005 && <Row label="Investors" note="They bought in and mostly stay out of the way" value={pc(quiet)} />}
      </Section>}
      <Section title="Who could come in">
        <p className="note">Their money goes into the business, they get their part of every year, and they pay their part of every new {f.places > 1 ? 'one' : 'place'}.</p>
        {all.length ? <div className="list people">{all.map(m => { const s = mateStanding(life, f, m, P.shares[0]); return <button key={m.id} onClick={() => setAsk(m.id)}><span>{m.name}<small>{[P.how[m.from], m.from === 'investor' ? '' : m.job].filter(Boolean).join('. ')}</small></span><b>{money(m.saved)}<small><Status s={s} word={s.status === 'ready' ? 'Has the money' : undefined} /></small></b></button> })}</div>
          : <p className="note">Nobody you are close to could do it yet. Investors start to call after a good first year.</p>}
      </Section>
      {who && <AskSheet whole={whole} life={life} m={who} onClose={() => setAsk(null)} />}
      {going && (() => {
        const { price, down } = outPrice(life, f, going)
        const t = termsOf(going)
        const have = f.fund + life.money.cash
        return <Sheet title={`Buy out ${first(going.name)}`} onClose={() => setOut(null)} foot={<button className="go" disabled={have < down} onClick={() => { act({ t: 'partnerOut', who: going.id, firm: f.id }); setOut(null) }}>{have < down ? `That takes ${money(down)}` : `Pay ${money(down)}${down < price ? ' now' : ''}`}</button>}>
          <Row label="They put in" note={`When you were ${going.since}`} value={money(going.put)} />
          <Row label="They want" value={P.wants[going.want ?? 'money'].name} />
          <Row label="What you agreed" note={t.detail} value={t.label} />
          <Row label="Their part costs" note={t.price > 1 ? `Fair price plus ${pc(t.price - 1)}` : 'A fair price today'} value={money(price)} />
          {down < price && <Row label="Business loan for the rest" value={money(price - down)} />}
          <NowAfter life={whole} id={f.id} action={{ t: 'partnerOut', who: going.id, firm: f.id }} />
        </Sheet>
      })()}
    </Page>
  )
}
function AskSheet({ whole, life, m, onClose }: { whole: Life; life: Life; m: Mate; onClose: () => void }) {
  const f = firmOf(life)!
  const [share, setShare] = useState(P.shares[0])
  const [runs, setRuns] = useState<'you' | 'both'>('you')
  const [terms, setTerms] = useState<Terms>('fair')
  const s = mateStanding(life, f, m, share)
  const cost = matePrice(life, f, share)
  const action = { t: 'partnerIn', who: m.id, share, runs, out: terms, firm: f.id } as const
  const can = Math.floor(cost / Math.max(1, openCost(f, 1)))
  return (
    <Sheet title={`${first(m.name)} as a partner`} onClose={onClose} foot={<button className="go" disabled={s.status !== 'ready'} onClick={() => { act(action); onClose() }}>{s.status === 'ready' ? `Shake on ${pc(share)}` : 'Not ready yet'}</button>}>
      <Row label="They bring" note={m.works && m.from !== 'investor' ? (m.lift >= P.lift.same ? 'And they know this line of work' : 'And two more hands, if you want them') : 'Money, and nothing else'} value={money(cost)} />
      <Row label="They want" value={P.wants[m.want].name} />
      <Row label="What you know" note={knowOf(m)} value={P.how[m.from]} />
      <Pick label="Their part" value={String(share)} onPick={v => setShare(Number(v))} options={P.shares.map(x => ({ id: String(x), label: pc(x) }))} />
      {m.works && <Pick label="Who runs it" value={runs} onPick={v => setRuns(v as 'you')} options={P.roles} />}
      <Pick label="If one of you wants out" value={terms} onPick={v => setTerms(v as Terms)} options={P.terms} />
      <NowAfter life={whole} id={f.id} action={action} />
      {can >= 1 && <p className="note">Their money would pay for {can} more.</p>}
      <Needs s={s} />
    </Sheet>
  )
}
