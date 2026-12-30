import type { Life } from '../../engine'
import { RESUME } from '../../engine/data'
import { resume, type Entry } from '../../engine/resume'
import { Page } from '../parts'

const KIND: Record<Entry['kind'], string> = { job: '', part: 'Part time', intern: 'Internship' }
const span = (e: Entry) => (e.to === null ? `Age ${e.from} to now` : e.from === e.to ? `Age ${e.from}` : `Age ${e.from} to ${e.to}`)

/** One clean page: who you are, where you studied, everywhere you worked, and what you earned the right to put after your name. */
export function ResumeScreen({ life }: { life: Life }) {
  const r = resume(life)
  return (
    <Page title="My Resume">
      <header className="cvhead"><h1>{r.name}</h1><p>{r.title}</p><small>{r.city}</small></header>
      <section className="cv">
        <h2>Education</h2>
        {!r.school.length && <p className="note">{RESUME.old.none}</p>}
        {r.school.map((s, i) => <article key={i}><b>{s.name}</b><span>{s.what}</span><small>{s.note}</small></article>)}
      </section>
      <section className="cv">
        <h2>Experience</h2>
        {!r.work.length && <p className="note">{RESUME.old.none}</p>}
        {r.work.map((e, i) => (
          <article key={i}>
            <div><b>{e.title}</b><i>{span(e)}</i></div>
            <span>{[e.company, e.city].filter(Boolean).join(', ')}{KIND[e.kind] && !e.title.toLowerCase().includes('intern') && <em>{KIND[e.kind]}</em>}</span>
            {e.line && <p>{e.line}</p>}
            {(e.pay || e.why) && <small>{[e.pay, e.why].filter(Boolean).join('. ')}</small>}
          </article>
        ))}
      </section>
      <section className="cv">
        <h2>Licenses and awards</h2>
        {!r.honors.length && <p className="note">{RESUME.old.none}</p>}
        {r.honors.map((h, i) => <article key={i}><b>{h.name}</b>{h.note && <small>{h.note}</small>}</article>)}
      </section>
    </Page>
  )
}
