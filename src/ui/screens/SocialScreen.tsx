import type { Life } from '../../engine'
import { SOCIAL } from '../../engine/data'
import { campusYear } from '../../engine/cond'
import { crowdOf, crowdStanding, crowdsHere, hasScene, popNext, popParts, popWord, roomieOf } from '../../engine/systems/social'
import { timeLeft } from '../../engine/systems/activities'
import { Bar, Details, MenuRow, Page, Row, Section, needText } from '../parts'
import { icons } from '../icons'
import { signed } from '../format'
import { act, open } from '../store'
import { ActivityList } from './MindScreen'

/** Who knows you at school, who you spend time with, and what you could do about it this year. */
export function SocialScreen({ life }: { life: Life }) {
  const { edu } = life
  const campus = campusYear(life) > 0
  const crowd = crowdOf(life)
  const mate = roomieOf(life)
  if (!hasScene(life)) return <Page title="Popularity"><div className="hero small"><strong>Not in school</strong><span className="muted">This is about the people you see every day at school.</span></div></Page>
  const next = Math.round(popNext(life))
  const grade = (n: number) => (n > 0 ? 'Better grades' : n < 0 ? 'Lower grades' : '')
  return (
    <Page title={campus ? 'Campus life' : 'Popularity'} aside={`${timeLeft(life)} free hours`}>
      <div className="hero small">
        <small>{popWord(edu.pop)}</small>
        <strong>{Math.round(edu.pop)}</strong>
        <Bar value={edu.pop} tone={edu.pop < 30 ? 'low' : 'own'} />
        <span className="muted">{next === Math.round(edu.pop) ? 'Holding steady.' : `Heading for ${next} next year.`} It moves with who you are and what you do.</span>
      </div>
      <Details label="What moves it">{popParts(life).map(p => <Row key={p.label} label={p.label} value={signed(Math.round(p.by))} tone={Math.round(p.by) > 0 ? 'good' : Math.round(p.by) < 0 ? 'bad' : undefined} />)}</Details>
      <Section title="This year at school" aside="Once a year each"><ActivityList life={life} menu="school" /></Section>
      <Section title="Who I spend time with" aside="What it adds to popularity">
        <div className="list pick1" role="radiogroup" aria-label="Who I spend time with">
          {crowdsHere(life).map(c => {
            const s = crowdStanding(life, c)
            const on = crowd?.id === c.id
            const off = !on && s.status !== 'ready'
            return (
              <button key={c.id} role="radio" aria-checked={on} disabled={off} onClick={() => act({ t: 'crowd', value: c.id })}>
                <span>{c.name}<small>{off ? s.needs.filter(n => !n.ok).map(n => (n.label === 'Club' ? `Join ${n.need.toLowerCase().replace('greek', 'Greek')} first` : needText(n))).join('. ') : [c.detail, grade(c.grades)].filter(Boolean).join(' ')}</small></span>
                <b className={c.pop < 0 ? 'bad' : ''}>{c.pop ? signed(c.pop) : ''}</b>
              </button>
            )
          })}
        </div>
      </Section>
      {campus && (
        <Section title="Professors" aside={edu.prof >= SOCIAL.prof.letter ? 'They know you well' : `${SOCIAL.prof.letter} gets you a strong letter`}>
          <div className="meter wide"><span>Know you</span><Bar value={edu.prof} tone="own" /><b>{Math.round(edu.prof)}</b></div>
          <p className="note">Office hours, a lab and studying hard all raise it. It helps your grades a little and your network a lot.</p>
        </Section>
      )}
      {mate && <nav className="menulist flat"><MenuRow icon={icons.home} title={`Roommate: ${mate.name.split(' ')[0]}`} note={`How you get along: ${Math.round(mate.rel)}`} onClick={() => open('person', mate.id)} /></nav>}
    </Page>
  )
}
