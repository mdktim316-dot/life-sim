import { useEffect, useRef, useState } from 'react'
import type { Firm, FormId, Life, Person } from '../../engine'
import { FORMS } from '../../engine/data'
import { coverOf, firmOf, formFee, formName, formOf, mineOf, pickFirm, salesOf, valueOf } from '../../engine/firms'
import { advise, advised, changeCost, changeStanding, compare, couldPartner, cpaDeal, exposed, partnerStanding, riskRow, riskWord, samePick, type FormPick } from '../../engine/forms'
import { inline, round } from '../../engine/util'
import { doing } from '../../engine/systems/people'
import { Needs, Page, Pick, Row, Section, Sheet, Status } from '../parts'
import { money, short } from '../format'
import { icons } from '../icons'
import { act } from '../store'
import { NoFirm } from './FirmScreen'
import { Face } from './PeopleScreen'

const METERS = [['protect', 'Protection'], ['taxes', 'Taxes'], ['paper', 'Paperwork'], ['raise', 'Raising money']] as const
const up = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
/** The five kinds side by side, the way a game shows its characters. */
export function FormCards({ value, onPick }: { value: FormId; onPick: (id: FormId) => void }) {
  const box = useRef<HTMLDivElement>(null)
  // Whatever is picked slides into view, so the row never opens on something else
  useEffect(() => { const b = box.current, on = b?.querySelector<HTMLElement>('[aria-checked=true]'); if (b && on) b.scrollTo({ left: on.offsetLeft - b.offsetLeft - (b.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }) }, [value])
  return (
    <div ref={box} className="forms" role="radiogroup" aria-label="Business type">
      {FORMS.list.map(f => (
        <button key={f.id} role="radio" aria-checked={value === f.id} onClick={() => onPick(f.id)}>
          <b>{f.name}</b><small>{f.tag}</small>
          <dl>{METERS.map(([k, label]) => <div key={k}><dt>{label}</dt><dd aria-label={`${f.meters[k]} of 5`}>{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= f.meters[k] ? 'on' : ''} />)}</dd></div>)}</dl>
          <p>{f.line}</p>
        </button>
      ))}
    </div>
  )
}
/** Who goes in with you, and how you split it. */
export function PartnerPick({ life, limited, who, share, put, onWho, onShare }: { life: Life; limited: boolean; who: string | null; share: number; put: number; onWho: (id: string) => void; onShare: (n: number) => void }) {
  const list = couldPartner(life).slice(0, 8)
  return (
    <>
      <h3>{limited ? 'Who puts in money' : 'Your partner'}</h3>
      {list.length ? <div className="list people">{list.map((p: Person) => { const s = partnerStanding(life, p, put); return <button key={p.id} role="radio" aria-checked={who === p.id} onClick={() => onWho(p.id)}><Face p={p} /><span>{p.name}<small>{doing(p)}</small></span><b><small>{who === p.id ? <em className="status ready">Picked</em> : <Status s={s} word={s.status === 'ready' ? 'Would do it' : undefined} />}</small></b></button> })}</div> : <p className="note">Nobody you know well enough yet. It takes a friend or family member who is 21 or older.</p>}
      {who && partnerStanding(life, life.people.find(p => p.id === who), put).status !== 'ready' && <Needs s={partnerStanding(life, life.people.find(p => p.id === who), put)} />}
      <Pick label="Your part" value={`${share}`} onPick={v => onShare(Number(v))} options={FORMS.split.options.map(n => ({ id: `${n}`, label: `${Math.round(n * 100)}%` }))} />
      <Row label="They put in" note={limited ? 'And they stay out of running it' : 'And you both sign for what it owes'} value={money(put)} />
    </>
  )
}
/** What a CPA tells you: free lines on top, and everything that takes real work behind the fee. */
export function CpaWall({ life, f, open, pick, onHire }: { life: Life; f: Firm; open: boolean; pick: FormPick; onHire: () => void }) {
  const deal = cpaDeal(life)
  if (!open && !deal.mine) return (
    <div className="wall">
      <b>Ask a CPA</b>
      <p className="note">What each kind would cost you in tax this year, what could go wrong in your line of work, and which one they would pick.</p>
      <button className="go" disabled={life.money.cash < deal.fee} onClick={onHire}>{`Hire one for ${money(deal.fee)}`}</button>
      {deal.who && <p className="note">{deal.who.name.split(' ')[0]} does this for a living and only asks for half.</p>}
    </div>
  )
  const all = compare(life, f)
  const a = advise(life, f)
  const row = formOf(pick)
  return (
    <div className="wall open">
      {deal.mine && <p className="note">You are a CPA, so this one is free.</p>}
      <h3>{deal.mine ? 'What you would tell a client' : 'What they would pick'}</h3>
      <p><b>{a.best.name}.</b> {a.why}</p>
      <h3>A normal year under each</h3>
      <div className="sideways"><table className="kinds"><thead><tr><th>Type</th><th>Payroll</th><th>Other tax</th><th>Filings</th><th>You keep</th></tr></thead>
        <tbody>{all.map(c => <tr key={c.name} className={samePick(f, c.pick) ? 'now' : ''}><th>{c.name}{c === a.best || c.name === a.best.name ? <em>Pick</em> : null}</th><td>{short(c.payroll)}</td><td>{short(c.income)}</td><td>{money(c.fee)}</td><td><b>{short(c.keep)}</b></td></tr>)}</tbody></table></div>
      <h3>{row.name}: for and against</h3>
      <ul className="forand">{row.pros.map(x => <li key={x} className="yes">{icons.check}<span>{x}</span></li>)}{row.cons.map(x => <li key={x}>{icons.close}<span>{x}</span></li>)}</ul>
      <h3>What goes wrong in this line of work</h3>
      <Row label={riskRow(f.careerId).word} note={row.protect ? 'It would usually stop at the business. A loan you signed for yourself still follows you.' : exposed(life, pick) ? 'It could reach your own savings and property.' : 'Your parent company is the partner on paper, so it would stop there.'} value={`${riskWord(f.careerId)} risk`} tone={riskWord(f.careerId) === 'High' ? 'bad' : undefined} />
    </div>
  )
}

/** The kind of business you own on paper: what it means, insurance, and changing it. */
export function FormScreen({ life: whole, id }: { life: Life; id?: string }) {
  const life = pickFirm(whole, id)
  const f = life && firmOf(life)
  const [pick, setPick] = useState<FormPick>({ form: f?.form ?? 'llc', ...(f?.asS ? { asS: true as const } : {}) })
  const [sure, setSure] = useState(false)
  const [who, setWho] = useState<string | null>(null)
  const [share, setShare] = useState(FORMS.split.options[0])
  if (!life || !f) return <NoFirm life={whole} title="Business type" />
  const same = samePick(f, pick)
  const needs = !!formOf(pick).partner && !f.owners?.length
  const s = changeStanding(life, f, pick, who ?? undefined)
  const cost = changeCost(life, f, pick)
  const put = round(valueOf(f, life.career.perf) * (1 - share), 100)
  const ready = s.status === 'ready' && (!needs || partnerStanding(life, life.people.find(p => p.id === who), put).status === 'ready')
  return (
    <Page title="Business type" foot={same ? undefined : <button className="go" onClick={() => setSure(true)}>Change to {formName(pick)}</button>}>
      <div className="hero small"><small>{up(f.name)}</small><strong>{formName(f)}</strong><span className="muted">{exposed(life, f) ? 'Trouble here can reach your own savings.' : formOf(f).protect ? 'Trouble here usually stops at the business.' : 'Your parent company is the partner, so trouble stops there.'} About {money(formFee(f))} a year in filings.</span></div>
      {!!f.owners?.length && <Section title="Who owns it"><Row label="You" value={`${Math.round(mineOf(f) * 100)}%`} />{f.owners.map(o => <Row key={o.id} label={o.name} note={o.kind === 'limited' ? 'Put in money and stays out of it' : 'Runs it with you'} value={`${Math.round(o.share * 100)}%`} />)}</Section>}
      <Section title="Insurance" aside={`About ${money(round(salesOf(f) * (0.01 + coverOf(f).cost), 100))} a year`}>
        <Pick label="Insurance" value={f.cover ?? 'basic'} onPick={value => act({ t: 'firmCover', value, firm: f.id })} options={FORMS.cover.map(c => ({ id: c.id, label: c.label, detail: c.detail }))} />
      </Section>
      <Section title="The five kinds">
        <FormCards value={pick.form} onPick={form => setPick({ form })} />
        {pick.form === 'llc' && <TaxPick value={!!pick.asS} onPick={asS => setPick({ form: 'llc', ...(asS ? { asS: true as const } : {}) })} />}
      </Section>
      <Section title="Which one is right"><CpaWall life={whole} f={f} open={advised(life, f.advice)} pick={pick} onHire={() => act({ t: 'hireCpa', firm: f.id })} /></Section>
      {sure && (
        <Sheet title={`Change to ${formName(pick)}`} onClose={() => setSure(false)} foot={<button className="go" disabled={!ready} onClick={() => { act({ t: 'firmForm', ...pick, ...(who ? { partner: who, share } : {}), firm: f.id }); setSure(false) }}>{ready ? `Pay ${money(cost.fee + cost.tax)} and change` : 'Not yet'}</button>}>
          <p className="note">{formOf(pick).line}</p>
          <Row label="Paperwork" value={money(cost.fee)} />
          {cost.tax > 0 && <Row label="Tax for changing" note={`Leaving ${/^(LLC|S-)/.test(formName(f)) ? 'an' : 'a'} ${inline(formName(f))} is taxed as if you sold it all`} value={money(cost.tax)} tone="bad" />}
          <Row label="Filings each year" note={`Now ${money(formFee(f))}`} value={money(formFee(pick))} />
          {needs && <PartnerPick life={life} limited={pick.form === 'lp'} who={who} share={share} put={put} onWho={setWho} onShare={setShare} />}
          <Needs s={s} />
        </Sheet>
      )}
    </Page>
  )
}
export const TaxPick = ({ value, onPick }: { value: boolean; onPick: (asS: boolean) => void }) => <Pick label="How the LLC is taxed" value={value ? 's' : 'llc'} onPick={v => onPick(v === 's')} options={[{ id: 'llc', label: 'Taxed normally', detail: 'All of the profit goes on your own return, with self-employment tax.' }, { id: 's', label: 'Taxed as an S-corp', detail: `You take a fair salary, and the rest skips self-employment tax. About ${money(FORMS.sTax.fee)} a year more in paperwork.` }]} />
