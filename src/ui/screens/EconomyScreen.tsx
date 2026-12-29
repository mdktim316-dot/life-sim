import type { Life } from '../../engine'
import { ECONOMY, balance, careerById, GROUPS } from '../../engine/data'
import { mortgageRate } from '../../engine/systems/homes'
import { fieldMood, trendOf } from '../../engine/systems/economy'
import { AgeChart } from '../NetWorthChart'
import { Page, Row, Section } from '../parts'
import { pct, plural } from '../format'

const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
const points = (n: number) => Math.round(n).toLocaleString('en-US')
const signed = (n: number) => (Math.abs(n) < 0.005 ? 'Flat' : `${n > 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(n) * 100)}%`)
export const economyName = (life: Life) => balance(life).economy.phases[life.world.phase].name

/** One line for the menu: how things are, and the biggest reason why. */
export const economyNote = (life: Life) => [economyName(life), trendOf(life)?.name].filter(Boolean).join('. ')

/** What the economy is doing and what it means for you. */
export function EconomyScreen({ life }: { life: Life }) {
  const w = life.world
  const trend = trendOf(life)
  const group = life.career.job ? careerById(life.career.job.careerId).group : null
  const mine = group ? fieldMood(life, group) : null
  const fields = Object.entries(trend?.groups ?? {})
  const names = (good: boolean) => fields.filter(([, m]) => (m.layoff < 1) === good).map(([g]) => GROUPS[g]).join(', ')
  const past = w.past
  const line = (key: 'stocks' | 'homes', what: string) => (
    <AgeChart data={past.map(p => ({ age: p.age, value: p[key], slump: p.phase === 'recession' }))} zero={false} h={132} label={what} foot="100 is where it started." show={points}
      head={['Age', what, 'Year']} row={i => [String(past[i].age), points(past[i][key]), i ? signed(past[i][key] / past[i - 1][key] - 1) : '']}
      tip={i => <><b>{points(past[i][key])}</b><span>Age {past[i].age}{past[i].phase === 'recession' ? ', recession' : ''}</span>{i > 0 && <span>{signed(past[i][key] / past[i - 1][key] - 1)}</span>}</>} />
  )
  return (
    <Page title="Economy">
      <div className="hero econ">
        <small>{w.phaseYears > 1 ? `Year ${w.phaseYears}` : 'Just started'}</small>
        <strong className={w.phase === 'recession' ? 'bad' : w.phase === 'boom' ? 'good' : ''}>{economyName(life)}</strong>
        <p>{ECONOMY.advice[w.phase]}</p>
      </div>
      {trend && <Section title={trend.name} aside={plural(w.trend!.years, 'year')}>
        <p className="note">{trend.note}</p>
        {names(true) && <Row label="Hiring" value={cap(names(true))} />}
        {names(false) && <Row label="Cutting" value={cap(names(false))} />}
      </Section>}
      <Section title="This year">
        <Row label="Stocks" value={signed(w.stock)} tone={w.stock < -0.005 ? 'bad' : w.stock > 0.005 ? 'good' : undefined} />
        <Row label="Home prices" value={signed(w.homeGrowth)} tone={w.homeGrowth < -0.005 ? 'bad' : w.homeGrowth > 0.005 ? 'good' : undefined} />
        {life.age >= 18 && <Row label="30-year mortgage" note="For someone with your credit" value={pct(mortgageRate(life, 30), 1)} />}
        {trend?.fuel && <Row label="Gas" value={signed(trend.fuel - 1)} tone="bad" />}
        {mine && group && <Row label="Your field" note={cap(GROUPS[group])} value={mine.layoff < 1 ? 'In demand' : mine.layoff > 1 ? 'Cutting back' : w.phase === 'recession' ? 'Slow' : 'Steady'} tone={mine.layoff < 1 ? 'good' : mine.layoff > 1 ? 'bad' : undefined} />}
      </Section>
      {past.length > 2 && <><Section title="Stocks">{line('stocks', 'Stocks')}</Section><Section title="Home prices">{line('homes', 'Home prices')}</Section></>}
    </Page>
  )
}
