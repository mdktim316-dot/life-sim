import { useState } from 'react'
import type { Life, Snapshot, Summary } from '../../engine'
import { carModel } from '../../engine/data'
import { doing, roleName } from '../../engine/systems/people'
import { CarArt } from '../CarArt'
import { HomePic } from '../HomeArt'
import { NetWorthChart } from '../NetWorthChart'
import { Bar, Row, Section } from '../parts'
import { money } from '../format'
import type { PastLife } from '../../save/format'
import { ChallengeCard, LifePlates, shareLife } from '../Plates'
import { Feedback } from '../Feedback'
import { CarryOn, Estate, FamilyLine } from '../Family'

const verdict = (n: number) => (n >= 850 ? 'One of the great ones' : n >= 750 ? 'A life well lived' : n >= 620 ? 'A good life' : n >= 480 ? 'A life with real ups and downs' : n >= 330 ? 'A hard road' : 'It never quite came together')

export function SummaryScreen({ name, summary: s, snapshots, actions, end, life, past }: { name: string; summary: Summary; snapshots: Snapshot[]; actions: React.ReactNode; end?: React.ReactNode; life: Life; past: PastLife[] }) {
  const [tell, setTell] = useState(false)
  const best = Math.max(0, ...past.filter(p => p.id !== life.id).map(p => p.score))
  return (
    <main className="page summary">
      <div className="hero end">
        <small>{name}, {s.age}. {s.topTitle}</small>
        <strong>{s.score}<em> of 1,000</em></strong>
        <span className="muted">{verdict(s.score)}{best > 0 && (s.score > best ? `. Your best yet, up from ${best}` : best - s.score <= 60 && s.score < best ? `. ${best - s.score} short of your best` : '')}</span>
      </div>
      <CarryOn life={life} />
      <div className="actions">{actions}<button className="ghost" onClick={() => shareLife({ name, age: s.age, title: s.topTitle, score: s.score }, life)}>Share this life</button><button className="ghost" onClick={() => setTell(true)}>Send feedback</button></div>
      {tell && <Feedback life={life} onClose={() => setTell(false)} />}
      <ChallengeCard life={life} />
      <LifePlates life={life} past={past} />
      <section className="obit">{s.obituary.map((p, i) => <p key={i}>{p}</p>)}</section>
      <Section title="How the score breaks down">
        {s.parts.map(p => <div className="meter stat" key={p.key}><span>{p.label}<small>{p.why}</small></span><Bar value={p.points} max={p.max} tone="own" /><b>{Math.round(p.points)}<small> of {p.max}</small></b></div>)}
      </Section>
      <Section title="Net worth">
        {snapshots.length > 1 && <NetWorthChart data={snapshots} />}
        <Row label="Highest" note={`At ${s.peakAge}`} value={money(s.peakNet)} />
        <Row label="At the end" value={money(s.finalNet)} />
        <Estate life={life} />
        <Row label="Left behind" note="After debts were settled" value={money(s.estate)} />
      </Section>
      {!!s.heirs?.length && <Section title="Family">{s.heirs.map(h => <Row key={h.person.id} label={h.person.name} note={`${roleName(h.person)}, ${h.person.age}. ${doing(h.person)}`} value={money(h.share)} />)}</Section>}
      <FamilyLine life={life} />
      {(s.wins.length > 0 || s.regrets.length > 0) && (
        <Section title="Looking back">
          {s.wins.length > 0 && <><h3>Proud of</h3><ul className="bullets">{s.wins.map((w, i) => <li key={i}>{w}</li>)}</ul></>}
          {s.regrets.length > 0 && <><h3>Would do over</h3><ul className="bullets">{s.regrets.map((w, i) => <li key={i}>{w}</li>)}</ul></>}
        </Section>
      )}
      {s.careerPath.length > 0 && <Section title="Career">{s.careerPath.map((h, i) => <Row key={i} label={h.title} note={h.employer} value={h.from === h.to ? `${h.from}` : `${h.from} to ${h.to}`} />)}</Section>}
      {!!s.homesOwned?.length && <Section title="Homes"><div className="fleet">{s.homesOwned.map((h, i) => <figure key={i}><HomePic h={h} /><figcaption>{h.name}<small>{h.from === h.to ? `Age ${h.from}` : `Age ${h.from} to ${h.to}`}</small></figcaption></figure>)}</div></Section>}
      {s.carsOwned.length > 0 && <Section title="Cars"><div className="fleet">{s.carsOwned.map((c, i) => <figure key={i}><CarArt id={c.modelId} color={c.color} /><figcaption>{carModel(c.modelId).name}<small>{c.from === c.to ? `Age ${c.from}` : `Age ${c.from} to ${c.to}`}</small></figcaption></figure>)}</div></Section>}
      {end}
    </main>
  )
}
