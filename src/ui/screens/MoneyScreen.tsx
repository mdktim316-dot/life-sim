import { useState } from 'react'
import { partTime } from '../../engine/systems/hiring'
import type { Goal, Life, Lifestyle, Loan, YearSheet } from '../../engine'
import { FAMILY, HOMES, LOANS, TAXES } from '../../engine/data'
import { refinanceRate } from '../../engine/actions'
import { GOAL_KINDS, goalName, goalOutlook } from '../../engine/systems/goals'
import { healthCost, housingCost, livingCost, matchTerms, otherBills, studentBill } from '../../engine/systems/money'
import { federalTax, k401Limit, payrollTax, rothLimit, stateOf, stateTax } from '../../engine/systems/taxes'
import { isStudent } from '../../engine/systems/loans'
import { rentIncome } from '../../engine/systems/homes'
import { cardLimit } from '../../engine/systems/wallet'
import { careerById } from '../../engine/data'
import { carsValue, firmValue, homesValue, invested, netWorth, sum, totalDebt } from '../../engine/util'
import { childCredit, kidsBill, spouseOf, spousePay } from '../../engine/systems/people'
import { AmountSheet, Bar, Details, Page, Pick, Row, Section, Sheet, Slide, Sure, Toggle } from '../parts'
import { NetWorthChart } from '../NetWorthChart'
import { money, pct, plural, short } from '../format'
import { act, open } from '../store'

/** The big number, the chart, and what is behind it. */
export function NetWorthScreen({ life }: { life: Life }) {
  const m = life.money
  const net = netWorth(life)
  const prev = life.snapshots.at(-2)
  const change = prev && life.snapshots.at(-1)!.age === life.age ? net - prev.netWorth : null
  const own = [['Cash', m.cash], ['401(k)', m.k401], ['Roth IRA', m.roth], ['Brokerage', m.brokerage], ['Firm capital', m.firmCapital], ['Your business', firmValue(life)], ['Homes', homesValue(life)], ['Cars', carsValue(life)]].filter(r => Number(r[1]) > 0) as [string, number][]
  const owe = [...m.loans.map(l => [l.name, l.balance]), ['Credit card', m.card]].filter(r => Number(r[1]) > 0.5) as [string, number][]
  const top = Math.max(1, ...own.map(o => o[1]), ...owe.map(o => o[1]))
  return (
    <Page title="Net worth">
      <div className="hero">
        <small>Everything you own minus everything you owe</small>
        <strong>{money(net)}</strong>
        {change !== null && <span className={change < 0 ? 'bad' : 'good'}>{change < 0 ? 'Down' : 'Up'} {money(Math.abs(change))} this year</span>}
        {life.snapshots.length > 1 ? <NetWorthChart data={life.snapshots} /> : <span className="muted">Your chart starts next year.</span>}
      </div>
      <Section title="What you own and owe">
        {own.map(([k, v]) => <div className="meter" key={k}><span>{k}</span><Bar value={v} max={top} tone="own" /><b>{money(v)}</b></div>)}
        {owe.map(([k, v], i) => <div className="meter" key={k + i}><span>{k}</span><Bar value={v} max={top} tone="owe" /><b>-{money(v)}</b></div>)}
        {!own.length && !owe.length && <p className="note">Nothing yet, either way.</p>}
      </Section>
      {(m.sheet || life.career.job) && <Details label="See the full budget"><PlanSection life={life} />{m.sheet && <LastYear s={m.sheet} />}</Details>}
    </Page>
  )
}

export function BankScreen({ life }: { life: Life }) {
  const [move, setMove] = useState<'card' | 'invest' | null>(null)
  const m = life.money
  const pay = life.career.job?.pay ?? 0
  if (life.age < 18 && !m.sheet) return <KidMoney life={life} />
  const cost = (l: Lifestyle) => livingCost({ ...life, lifestyle: l }, pay) + housingCost({ ...life, lifestyle: l })
  return (
    <Page title="Bank">
      <div className="hero"><small>Cash</small><strong>{money(m.cash)}</strong><span className="muted">Your cushion. It earns almost nothing.</span></div>
      <Section title="How you live">
        <Pick label="Lifestyle" value={life.lifestyle} onPick={value => act({ t: 'lifestyle', value })} options={[
          { id: 'frugal', label: 'Frugal', detail: `Cook at home, say no a lot. About ${money(cost('frugal'))} a year with housing. A little less happy.` },
          { id: 'normal', label: 'Normal', detail: `Dinners out, a trip most summers. About ${money(cost('normal'))} a year with housing.` },
          { id: 'comfortable', label: 'Comfortable', detail: `You stop checking prices on small things. About ${money(cost('comfortable'))} a year with housing.` },
          { id: 'lavish', label: 'Lavish', detail: `The good table, the good seats. About ${money(cost('lavish'))} a year with housing.` },
        ]} />
      </Section>
      <Section title="Credit card" aside={`${pct(LOANS.card.rate, 1)} interest`}>
        <Row label="You owe" note={`${money(cardLimit(life))} limit`} value={money(m.card)} tone={m.card > 0 ? 'bad' : undefined} />
        <div className="chips">{m.card > 0 && <button disabled={m.cash < 1} onClick={() => setMove('card')}>Pay it down</button>}<button disabled={m.cash < 1} onClick={() => setMove('invest')}>Invest some cash</button></div>
      </Section>
      <Section title="Credit score">
        <div className="meter wide"><span>{Math.round(life.credit)}</span><Bar value={life.credit - 300} max={550} tone="own" /><b>{life.credit >= 760 ? 'Excellent' : life.credit >= 700 ? 'Good' : life.credit >= 640 ? 'Fair' : 'Poor'}</b></div>
        <p className="note">{life.credit >= 760 ? 'Best rates anywhere.' : life.credit >= 700 ? 'Lenders say yes.' : life.credit >= 640 ? 'You pay more to borrow.' : 'Loans cost a lot, when you can get them.'} It moves with on-time payments, your card balance and time.</p>
      </Section>
      {(!life.career.job || careerById(life.career.job.careerId).selfEmployed) && !life.edu.current && life.age < 65 && <Section title="Health insurance"><Toggle label="Buy your own" note={`About ${money(healthCost({ ...life, money: { ...m, insured: true } }, pay || 40000))} a year. Without it, one bad night in a hospital is all yours.`} on={m.insured} onSet={value => act({ t: 'insured', value })} /></Section>}
      {move === 'invest' && <InvestSheet life={life} onClose={() => setMove(null)} />}
      {move === 'card' && <AmountSheet title="Pay your credit card" verb="Pay" max={Math.min(m.card, m.cash)} onDone={amount => act({ t: 'payCard', amount })} onClose={() => setMove(null)} />}
    </Page>
  )
}
const InvestSheet = ({ life, onClose }: { life: Life; onClose: () => void }) => <AmountSheet title="Invest cash" verb="Invest" max={life.money.cash} note={n => `Leaves ${money(life.money.cash - n)} in the bank. Goes into your brokerage in your ${life.money.mix} mix.`} onDone={amount => act({ t: 'invest', amount })} onClose={onClose} />

export function InvestScreen({ life }: { life: Life }) {
  const [move, setMove] = useState<'invest' | 'sell' | 'k401' | 'roth' | null>(null)
  const m = life.money
  const pay = life.career.job?.pay ?? 0
  const terms = matchTerms(life)
  const rothCap = rothLimit(life.age, pay)
  const k401Now = Math.min(pay * m.save.k401, k401Limit(life.age))
  const missing = pay > 0 && terms.rate > 0 && m.save.k401 < terms.upTo - 0.001
  return (
    <Page title="Investments">
      <div className="hero"><small>Invested</small><strong>{money(invested(life))}</strong>{m.sheet && <span className={m.sheet.growth < 0 ? 'bad' : 'good'}>{m.sheet.growth < 0 ? 'Lost' : 'Gained'} {money(Math.abs(m.sheet.growth))} in the market last year</span>}</div>
      <Section title="Save every year" aside="Repeats until you change it">
        <Slide label="401(k)" value={m.save.k401} max={0.4} step={0.01} show={n => pct(n)} onSet={value => act({ t: 'save', key: 'k401', value })}
          note={pay ? `${money(k401Now)} a year before tax.${terms.rate ? missing ? ` You are giving up ${money((terms.upTo - m.save.k401) * pay * terms.rate)} a year of free match. Go to ${pct(terms.upTo)}.` : ' You get all of the employer match.' : ' No match at this job.'}` : 'Starts when you have a paycheck.'} />
        <Slide label="Roth IRA" value={m.save.roth} max={1} step={0.05} show={n => (n >= 0.99 ? 'Max' : n === 0 ? 'Off' : `${pct(n)} of the limit`)} onSet={value => act({ t: 'save', key: 'roth', value })}
          note={rothCap <= 0 ? 'You earn too much to put money in a Roth this year.' : `Up to ${money(Math.min(rothCap, pay || rothCap))} this year. Taxed now, never again.`} />
        <Slide label="Brokerage" value={m.save.brokerage} max={0.4} step={0.01} show={n => (n ? `${pct(n)} of pay` : 'Off')} onSet={value => act({ t: 'save', key: 'brokerage', value })} note="Invested after the bills are paid." />
      </Section>
      <Section title="Investment mix">
        <Pick label="Investment mix" value={m.mix} onPick={value => act({ t: 'mix', value })} options={[
          { id: 'growth', label: 'Growth', detail: 'All stocks. The best long run and the worst bad years.' },
          { id: 'balanced', label: 'Balanced', detail: '70% stocks, 30% bonds. Smaller swings.' },
          { id: 'cautious', label: 'Cautious', detail: '40% stocks, 60% bonds. Sleeps well, grows slowly.' },
        ]} />
      </Section>
      <Section title="Accounts">
        <Row label="Brokerage" note={m.brokerage > 0 ? `${money(Math.max(0, m.brokerage - m.basis))} of it is growth` : 'Not opened yet'} value={money(m.brokerage)} />
        <div className="chips"><button disabled={m.cash < 1} onClick={() => setMove('invest')}>Invest cash</button><button disabled={m.brokerage < 1} onClick={() => setMove('sell')}>Sell investments</button></div>
        <Row label="401(k)" note={life.age < TAXES.retirement.penaltyFreeAge ? 'Tax and a 10% penalty before age 60' : 'Taxed as income when it comes out'} value={money(m.k401)} />
        <Row label="Roth IRA" note={`${money(m.rothBasis)} you can take back tax free`} value={money(m.roth)} />
        <div className="chips"><button disabled={m.k401 < 1} onClick={() => setMove('k401')}>Take from 401(k)</button><button disabled={m.roth < 1} onClick={() => setMove('roth')}>Take from Roth</button></div>
        {m.firmCapital > 0 && <Row label="Firm capital" note="Comes back when you leave" value={money(m.firmCapital)} />}
        {m.benefit > 0 && <Row label="Social Security" note="Every year for life" value={money(m.benefit)} />}
        {m.pension > 0 && <Row label="Pension" note="Every year for life" value={money(m.pension)} />}
      </Section>
      {move === 'invest' && <InvestSheet life={life} onClose={() => setMove(null)} />}
      {move === 'sell' && <AmountSheet title="Sell investments" verb="Sell" max={m.brokerage} note={n => `About ${money(n * Math.max(0, 1 - m.basis / m.brokerage) * TAXES.capitalGains.rate)} goes to tax on the gains.`} onDone={n => act({ t: 'invest', amount: -n })} onClose={() => setMove(null)} />}
      {move === 'k401' && <AmountSheet title="Take from your 401(k)" verb="Withdraw" max={m.k401} note={n => { const t = federalTax(pay + n) - federalTax(pay) + stateTax(pay + n, stateOf(life.city)) - stateTax(pay, stateOf(life.city)); const p = life.age < TAXES.retirement.penaltyFreeAge ? n * TAXES.retirement.earlyPenalty : 0; return `You keep about ${money(n - t - p)}. ${money(t)} goes to tax${p ? ` and ${money(p)} is penalty` : ''}.` }} onDone={amount => act({ t: 'withdraw401k', amount })} onClose={() => setMove(null)} />}
      {move === 'roth' && <AmountSheet title="Take from your Roth" verb="Withdraw" max={m.roth} note={n => (life.age >= TAXES.retirement.penaltyFreeAge || n <= m.rothBasis ? 'No tax and no penalty.' : `${money(n - m.rothBasis)} of that is growth, and you would owe tax and a penalty on it.`)} onDone={amount => act({ t: 'withdrawRoth', amount })} onClose={() => setMove(null)} />}
    </Page>
  )
}

export function LoansScreen({ life }: { life: Life }) {
  const [move, setMove] = useState<{ loan: Loan } | 'card' | 'bankrupt' | null>(null)
  const m = life.money
  const pay = life.career.job?.pay ?? 0
  const debt = totalDebt(life)
  const plan = studentBill(life, pay)
  const unsecured = m.card + sum(m.loans.filter(l => l.kind === 'personal' || l.kind === 'medical').map(l => l.balance))
  return (
    <Page title="Loans">
      <div className="hero"><small>You owe</small><strong className={debt > 0 ? 'bad' : ''}>{money(debt)}</strong>{!debt && <span className="muted">Nothing. Keep it that way as long as it makes sense.</span>}</div>
      {m.loans.map(l => {
        const better = refinanceRate(life, l.id)
        return (
          <Section title={l.name} key={l.id} aside={money(l.balance)}>
            <p className="note">{l.status === 'school' ? `${pct(l.rate, 2)}. No payments while you are in school.` : `${pct(l.rate, 2)}, ${money(l.payment)} a month, ${plural(Math.ceil(l.monthsLeft / 12), 'year')} left.`} {money(l.interestPaid)} in interest so far{l.missed ? `. ${plural(l.missed, 'missed year')}` : ''}.</p>
            <div className="chips">
              <button disabled={m.cash < 1} onClick={() => setMove({ loan: l })}>Pay extra</button>
              {l.kind === 'home' && life.homes.some(h => h.loanId === l.id) && <button onClick={() => open('house', life.homes.find(h => h.loanId === l.id)!.id)}>See the home</button>}
              {better !== null && better < l.rate - 0.0025 && <button onClick={() => act({ t: 'refinance', loanId: l.id })}>Refinance at {pct(better, 2)}</button>}
            </div>
          </Section>
        )
      })}
      {m.card > 0 && <Section title="Credit card" aside={money(m.card)}><p className="note">{pct(LOANS.card.rate, 1)} interest. The most expensive money you can borrow.</p><div className="chips"><button disabled={m.cash < 1} onClick={() => setMove('card')}>Pay it down</button></div></Section>}
      {m.loans.some(isStudent) && <Section title="Student loan plan">
        <Pick label="Student loan plan" value={m.studentPlan} onPick={value => act({ t: 'studentPlan', value })} options={[
          { id: 'auto', label: 'Auto', detail: `Picks whichever you can afford. Right now: ${plan.plan === 'income' ? 'income plan' : 'standard'}, ${money(plan.yearly)} a year.` },
          { id: 'standard', label: 'Standard', detail: 'Fixed payments until it is gone. Least interest.' },
          { id: 'income', label: 'By income', detail: '1% to 10% of what you make. Easier years now, more interest later.' },
        ]} />
      </Section>}
      {unsecured > 5000 && unsecured > pay * 0.4 && <div className="exits"><button className="link danger" onClick={() => setMove('bankrupt')}>File for bankruptcy</button></div>}
      {move === 'card' && <AmountSheet title="Pay your credit card" verb="Pay" max={Math.min(m.card, m.cash)} onDone={amount => act({ t: 'payCard', amount })} onClose={() => setMove(null)} />}
      {move === 'bankrupt' && <Sure title="File for bankruptcy?" yes="File" text={`It clears ${money(unsecured)} of card, personal and medical debt. Student loans, car loans and the mortgage where you live stay. Most of your cash, investments and any other homes go to the people you owe, your credit is wrecked for about seven years, and some employers will ask.`} onYes={() => act({ t: 'bankruptcy' })} onClose={() => setMove(null)} />}
      {move && typeof move === 'object' && <AmountSheet title={`Pay extra on your ${move.loan.name.toLowerCase()}`} verb="Pay" max={Math.min(m.cash, move.loan.balance)} note={n => `Saves about ${money(n * move.loan.rate)} in interest in the next year alone. Leaves ${money(m.cash - n)} in the bank.`} onDone={amount => act({ t: 'prepay', loanId: move.loan.id, amount })} onClose={() => setMove(null)} />}
    </Page>
  )
}

export function GoalsScreen({ life }: { life: Life }) {
  const [adding, setAdding] = useState(false)
  const goals = [...life.money.goals].sort((a, b) => Number(b.status === 'open') - Number(a.status === 'open'))
  return (
    <Page title="Goals" foot={<button className="go" onClick={() => setAdding(true)}>Add a goal</button>}>
      <div className="padtop">{goals.map(g => <GoalRow key={g.id} life={life} g={g} />)}{!goals.length && <p className="note">Set a target and an age. Goals count toward your final score.</p>}</div>
      {adding && <GoalSheet life={life} onClose={() => setAdding(false)} />}
    </Page>
  )
}

function KidMoney({ life }: { life: Life }) {
  return (
    <Page title="Bank">
      <div className="hero"><small>Your savings</small><strong>{money(life.money.cash)}</strong><span className="muted">{life.age < 14 ? 'Allowance, birthday cards and whatever is in the couch.' : 'You keep about half of what you earn. The rest goes the way teenage money goes.'}</span></div>
      <Section title="Where it comes from">
        <Row label="Allowance" note={`Your family is ${FAMILY.levels[life.wealth].name.toLowerCase()}`} value={FAMILY.levels[life.wealth].allowance[1] ? `Up to ${money(FAMILY.levels[life.wealth].allowance[1])} a year` : 'None'} />
        <Row label="Part-time job" note={life.age < 14 ? 'From 14' : 'Under School, Part-Time Jobs'} value={partTime(life.career.part)?.title ?? 'None'} />
      </Section>
    </Page>
  )
}

/** A forecast for the coming year from today's settings. */
function PlanSection({ life }: { life: Life }) {
  const m = life.money
  const rents = rentIncome(life)
  const wage = life.career.job?.pay ?? 0
  const theirs = spousePay(life)
  const filing = spouseOf(life) ? 'married' : 'single'
  const kids = kidsBill(life).total
  const pay = wage + rents + theirs
  if (!(wage || theirs) || life.edu.current) return null
  const self = !!life.career.job && !!careerById(life.career.job.careerId).selfEmployed
  const k = Math.min(wage * m.save.k401, k401Limit(life.age))
  const taxed = wage + theirs + rents * HOMES.costs.rentTaxed - k
  const tax = Math.max(0, federalTax(taxed, filing) - childCredit(life, pay, filing === 'married')) + payrollTax(wage, self) + payrollTax(theirs) + stateTax(taxed, stateOf(life.city))
  const living = livingCost(life, pay) + housingCost(life) + healthCost(life, pay)
  const debts = studentBill(life, pay).yearly + otherBills(life)
  const roth = Math.min(rothLimit(life.age, pay, filing), wage) * m.save.roth
  const save = k + roth + pay * m.save.brokerage
  const left = pay - tax - living - debts - save - Math.max(0, kids)
  const parts: [string, number][] = [['Taxes', tax], ['Living', living], ...(kids > 1 ? [['Kids', kids] as [string, number]] : []), [life.homes.some(h => h.loanId) ? 'Debts, mortgage' : 'Debt payments', debts], ['Saving', save]]
  return (
    <Section title="The year ahead" aside={`${money(pay)} coming in`}>
      {parts.map(([k, v]) => <div className="meter" key={k}><span>{k}</span><Bar value={v} max={pay} tone="plain" /><b>{money(v)}</b></div>)}
      <Row label={left >= 0 ? 'Left over' : 'Short'} note={left >= 0 ? 'Before cars, bonuses and surprises. Some of it tends to disappear.' : 'This comes out of savings, then onto a card.'} value={money(left)} tone={left >= 0 ? 'good' : 'bad'} />
    </Section>
  )
}
function LastYear({ s }: { s: YearSheet }) {
  const inn: [string, number][] = [['Salary', s.salary], ['Bonus', s.bonus], ['Your spouse', s.spouse ?? 0], ['Other income', s.other], ['Employer match', s.match], ['Borrowed', s.borrowed]]
  const out: [string, number][] = [['Federal tax', s.fedTax], ['Social Security and Medicare', s.payroll], ['State tax', s.stateTax], ['Housing', s.housing], ['Living costs', s.living], ['Health', s.health], ['Cars', s.cars], ['Kids and support', s.kids ?? 0], ['School', s.school], ['Debt payments', s.debt], ['Unplanned spending', s.leak]]
  const kept: [string, number][] = [['401(k), with match', s.k401 + s.match], ['Roth IRA', s.roth], ['Brokerage', s.brokerage], ['Card paid down', s.cardPaid], ['Cash', s.left]]
  const group = (rows: [string, number][]) => rows.filter(r => Math.abs(r[1]) >= 1).map(([k, v]) => <Row key={k} label={k} value={money(v)} />)
  return (
    <Section title="Last year in full" aside={`Age ${s.age}`}>
      <h3>Money in</h3>{group(inn)}
      <h3>Money out</h3>{group(out)}
      <h3>Kept</h3>{group(kept)}
      <Row label="Market gains" note={s.interest >= 1 ? `You also paid ${money(s.interest)} in interest` : undefined} value={money(s.growth)} tone={s.growth < 0 ? 'bad' : 'good'} />
    </Section>
  )
}
function GoalRow({ life, g }: { life: Life; g: Goal }) {
  const o = goalOutlook(life, g)
  const tone = ['On track', 'Met'].includes(o.word) ? 'good' : ['Close', 'Too early'].includes(o.word) ? undefined : 'bad'
  return (
    <div className="goal">
      <Row label={goalName(g)} note={o.detail} value={o.word} tone={tone} />
      {g.status === 'open' && <><Bar value={o.progress} max={1} tone="own" /><button className="link" onClick={() => act({ t: 'dropGoal', id: g.id })}>Drop this goal</button></>}
    </div>
  )
}
function GoalSheet({ life, onClose }: { life: Life; onClose: () => void }) {
  const [kind, setKind] = useState<Goal['kind']>('networth')
  const def = GOAL_KINDS.find(k => k.kind === kind)!
  const [amount, setAmount] = useState(250000)
  const [byAge, setByAge] = useState(Math.min(90, life.age + 10))
  const steps = { networth: [50000, 100000, 250000, 500000, 1000000, 2000000, 5000000], cash: [5000, 10000, 25000, 50000, 100000], carcash: [10000, 25000, 50000, 80000, 125000, 250000, 1000000], home: [100000, 200000, 300000, 500000, 1000000, 3000000, 10000000], salary: [60000, 80000, 100000, 150000, 250000, 500000] }[kind as 'networth'] ?? []
  const g: Goal = { id: 'x', kind, target: def.money ? (steps.includes(amount) ? amount : steps[2]) : 0, byAge, status: 'open', setAge: life.age, streak: 0 }
  return (
    <Sheet title="Set a goal" onClose={onClose} foot={<button className="go" onClick={() => { if (act({ t: 'addGoal', kind, target: g.target, byAge })) onClose() }}>Set this goal</button>}>
      <div className="list">{GOAL_KINDS.map(k => <button key={k.kind} aria-pressed={k.kind === kind} onClick={() => setKind(k.kind)}><span>{k.label}<small>{k.hint}</small></span></button>)}</div>
      {def.money && <div className="chips">{steps.map(s => <button key={s} aria-pressed={g.target === s} onClick={() => setAmount(s)}>{short(s)}</button>)}</div>}
      <Slide live label="By age" value={byAge} min={life.age + 1} max={Math.max(life.age + 2, 90)} step={1} show={String} onSet={setByAge} />
      <Row label={goalName(g)} note={goalOutlook(life, g).detail} value={goalOutlook(life, g).word} />
    </Sheet>
  )
}
