# Game spec

> The owner changed a lot after playing Phase 1. Read the first section of `docs/DECISIONS.md` before this file. Start modes, the car ladder, admission odds and the homes phase below are out of date.

This is the working spec for the whole game, condensed from the original brief. Where it disagrees with
`docs/DECISIONS.md`, **DECISIONS.md wins**.

## In one paragraph

Live a life one year at a time. Each year you choose about school, work, money, relationships and cars, then tap
**Age Up** and see what happened. Pay, tuition, taxes and loans use real numbers so progress is believable, but the
math stays simple enough that nobody needs a spreadsheet. Choices come back years later. At death you get a life
summary, a ribbon and a score, the life is saved forever, and you can continue as one of your kids.

Text-based, played on a phone, with the "one more year" pull of yearly life sims but a much deeper money, career and
car side. Original game: our own name, writing, icons and layout. Never copy another game's text, art or branding.

## Design rules

1. **Fast.** Quiet year: one or two taps. Big year: about a minute. Full life: 20 to 40 minutes.
2. **Believable first.** Nobody makes $300k at 23 without a rare, explained reason. A C8 should feel earned.
3. **Teach by playing.** Show the result of money choices ("That 72-month loan cost you $9,400 in interest"). No lectures.
4. **Serious tone.** Grounded, specific, two or three sentences, real consequences. Wild things are played straight. No jokey one-liners.
5. **No single best path and no default career.** Never assume or steer toward any one career.
6. **Luck matters, choices matter more.** Never a huge loss with no way to see it coming, insure against it or recover.

## Tech rules

- Vite, React, TypeScript. Mobile-first at 390px. PWA, offline, no backend, no login, no API keys.
- Autosave after every action in IndexedDB. Export and import. Versioned save format; updates never break old saves.
- Engine is pure TypeScript, separate from UI: `(state, choices, seed) => new state + events`. Seeded randomness so any life can be replayed.
- All content in data files: jobs, majors, schools, cars, events, storylines, ribbons, taxes, balance. Checked by a schema at build time.
- Every number in the data has a `source`: a URL, or `"tuning"`.
- Real car names, no logos or photos. Original SVG silhouettes that change with body type and paint.
- All money in **2027 dollars** forever, kids and grandkids included. Investment returns are after inflation. Loan rates are the real quoted rates. Deliberate simplification.

## Start modes

1. **Random life from birth** (Phase 2). Ages 0 to 13 pass quickly with a few formative choices.
2. **Custom at 18.** Name, city, family wealth, stats on a point budget, what to do after high school.
3. **New grad.** Age 22 with a degree. Pick or randomize city, school, major, savings, loans, car, then choose from offers that fit.

No start mode is based on a real person.

## Difficulty

Ship **Normal** first. Every balance number lives in `src/data/balance/normal.json` so Easy and Hard can be added in
Phase 6 without touching logic. Profiles control starting money, promotion and admission odds, bad event rate, market
swings, living costs, layoff risk, stress gain and credit recovery. Pay, taxes and loan rates stay real in every mode.
Difficulty is saved with each life.

## Stats

Health, Happiness, Smarts, Looks, Discipline, Reputation, Stress: 0 to 100. Credit Score 300 to 850. First four on the
home screen, the rest on the profile. Several years of high stress hurts health, relationships and work.

## Screens

- **Life (home):** scrolling log grouped by age, stat bars at the bottom, big Age Up button. Clean and readable.
- **Money:** polished dark finance app. Net worth chart, yearly cash flow, accounts, debts, goals.
- **Career, People, Garage, Activities, Legacy.**

## School

Paths at 18 or earlier: drop out (GED later), diploma and straight to work, trade apprenticeship (paid, 4 to 5 years),
military, community college then work or transfer, in-state public, out-of-state public, private, Ivy-level. Later:
master's in accounting, MBA, law school, medical school. Admission depends on Smarts, Discipline, activities and luck.
Ivy-level is rare. Aid depends on family wealth and grades. Each college year splits effort between grades, work,
networking and social life; that drives GPA, internships and offers. You can change majors, fail out or graduate late.

Major matters more than school for most jobs. Ivy-level mainly opens elite doors and gives a stronger network. Direct
pay bump (tuning): 0% public, about 3% private, about 10% Ivy-level.

Yearly cost 2026-27 (College Board): community college $4,210 tuition / $22,000 budget / $16,230 net. In-state $12,290 /
$32,030 / $21,660. Out-of-state $32,730 / look up. Private $46,350 / $67,610 / $38,540. Ivy-level about $99,000 budget,
about $22,800 average net.

Federal student loans 2026-27: 6.52% undergrad, 8.07% graduate. Graduate loans capped at $20,500 a year, $100,000 total.

Mid-career checks (BLS 2025, full-time 25+): no diploma $40,000; high school $50,200; some college $55,200; associate
$59,000; bachelor's $82,100; master's $97,600; professional $119,300.

## Careers

Every career runs on one data-driven system: requirements, pay by level, raises, promotion odds, stress, hours, layoff
risk, specialties, exits. Each **in-depth** career also gets its own mechanic, choices, events and at least one storyline.
Switch careers at any age if you meet the requirements and accept the cost. City level adjusts pay and costs (0.9 / 1.0 /
1.25). Raises 2% to 5% a year after inflation when performing well. Recessions slow everything.

**In-depth**

1. **Accounting.** Busy season and the CPA exam. Public (tax, audit; later state and local, advisory, forensic) and industry up to CFO. Partner is rare, competitive, needs a buy-in. Fewer than 1 in 10 make it.
2. **Investment banking and finance.** Deal season, brutal hours, a bonus that swings with the market and your ranking. Very hard to enter. Most leave before VP. Exits: private equity, hedge funds, corporate development. Calmer paths: financial analyst, advisor, commercial banker, insurance and actuarial.
3. **Medicine.** The long road: pre-med, MCAT, med school, specialty, Match Day, residency at about $68,000, attending pay. *(Specialties: see DECISIONS.md.)* Choices: hospital or own practice, malpractice cover, night shifts, paying off loans fast or upgrading life. Other health careers: RN $97,550, NP $132,300, PA $135,880, dentist, pharmacist, veterinarian, physical therapist, paramedic.
4. **Law.** LSAT, law school rank, bar exam, billable hours or public service. Pay is split in two: Big Law $235,000 to $455,000 by year eight, most far lower. Median $159,670. Corporate, criminal defense, prosecutor, family, personal injury, tax. Later partner, in-house, judge.
5. **Tech.** Job hopping, stock grants, layoffs. Software developer median $135,980. Engineer to staff or manager, product, data, cybersecurity, IT support. Startups with equity that is usually worth little.
6. **Skilled trades.** Paid apprenticeship, license, overtime, own shop. Electrician $63,190 median (10th $42,640, 90th $108,510), plumber $63,800, welder $54,000, HVAC, mechanic, carpenter, lineworker $95,320. A real competitor on net worth at 35.
7. **Own a business.** Accounting or law firm, medical practice, trade shop, restaurant, dealership, online store, landscaping, real estate. Location, budget, pricing, customers, staff, quality problems, growth or profit. Can fail or sell for a multiple of profit.

**Standard** (3 to 6 levels, a few unique events): teacher $63,970 to principal, police $76,210 to chief, firefighter,
military enlisted or officer with pension, engineer (electrical $120,630), architect, pilot, sales, marketing, HR,
journalist, real estate agent, truck driver $59,000, chef, retail $35,400 to store manager, warehouse, office admin,
farmer, scientist, professor, social worker, politician.

**Long shots:** pro athlete, musician, actor, author, content creator. Tiny odds, short careers, real chance of ending broke.

Unlabeled pay figures are BLS May 2025 medians for everyone in the job, not starting pay. Start at the 10th percentile or
a published entry figure.

## Money

One simple yearly screen: money in, taxes, living costs, debt payments, savings, what's left. Lifestyle level (frugal,
normal, comfortable, lavish) and automatic savings percentages repeat until changed.

- **Accounts, 2027 limits:** 401(k) $25,500 plus $8,500 at 50+; Roth or traditional IRA $7,500 plus $1,100 at 50+ with Roth income limits; HSA $4,500 / $9,000; emergency fund; brokerage; 529. Early withdrawals trigger tax and penalties. Skipping an employer match is visibly costly.
- **Investing:** stock index, bonds, single stocks, crypto, real estate. Stock index averages about 7% after inflation with real swings. Everyone shares one economy.
- **Debt:** student, auto, mortgage, credit card, personal, business. Real amortization. Prepay, refinance, miss payments, go bankrupt.
- **Homes** (Phase 2): rent with roommates, rent alone, buy, sell, rent out, renovate.
- **Insurance:** health, auto, home, life. Skipping it is a gamble.
- **Goals:** player-set target and age, with an honest on-track estimate.

## Cars and the garage

Main feature. One signature car per level; levels are a guide, not a lock.

| Level | Car | Rough price |
|---|---|---|
| 1 | 2005 Honda Civic | $4,000 |
| 2 | 2012 Toyota Corolla | $8,500 |
| 3 | 2016 Jeep Grand Cherokee | $14,000 |
| 4 | 2020 BMW 3 Series | $22,000 |
| 5 | 2023 Mercedes-AMG C43 | $42,000 |
| 6 | 2021 Corvette C8 Stingray, used | $62,000 |
| 7 | 2027 Corvette C8 Z06 | $121,700 |
| 8 | 2027 Corvette ZR1 | $197,500 |
| 9 | Porsche 911 GT3 | look up |
| 10 | Lamborghini or Ferrari flagship | look up |
| 11 | Limited-run hypercar | look up |

Buying: cash, trade-in or loan, 24 to 84 months. Show payment, total interest and percent of income before signing. Warn,
but allow. Owning: mileage, condition, insurance, maintenance, breakdowns, accidents, theft. Rare, well-kept cars can level
off and climb. Heavy mods usually hurt resale. Phase 3: mods, garage space, collection sets, two or three alternatives per
level plus trucks, EVs and classics.

## People (Phase 2)

Parents, siblings, friends, coworkers, partners, kids, in-laws, each with a name, age, personality, job, relationship bar
and their own life. Dating, marriage, prenups, divorce, kids, adoption, falling out, reconciling, funerals.

## Events and storylines

At least 150 events for launch, tagged by age, job, money, relationships and economy. No repeats in a life unless it makes
sense. Storylines (Phase 4): multi-year arcs, 4 to 8 steps, at least three endings, at least two in each group: office
drama and fraud; family and love; money temptations; crime and chaos. Crime is told through choices and consequences only,
never real how-to detail. Romance is non-graphic. No romance or crime in childhood.

## Death, legacy and best lives

Life summary (obituary from what really happened, cause, age, stats, peak net worth, chart, career path, cars, family,
goals, wins and regrets). One ribbon per life from at least 30, locked ones shown with hints. At least 60 achievements.
Score out of 1,000: wealth, happiness, health, relationships, goals, impact, with a breakdown. Rich and miserable should
not score well. Hall of Lives with sort and filter. Continue as a kid with will, estate, debts and trusts. Dynasty view.

## Phases

Stop at the end of each phase, say how to run it, list what to try, and wait for feedback.

1. **Playable core.** Engine, saves, Life and Money screens, New Grad and Custom at 18, school choices, taxes, 401(k), Roth, loans, first 7 cars with financing, 40 events, death, summary, score. Accounting, banking, medicine, electrician, retail. Already fun.
2. **Life depth.** Birth start, relationships, marriage, kids, homes, economy cycles, the rest of the careers, 100+ events.
3. **Garage.** Full ladder with alternatives, mods, maintenance, collection sets, depreciation and appreciation.
4. **Storylines, owning a business, long shots.**
5. **Legacy.** Ribbons, achievements, Hall of Lives, continue as a kid, dynasty.
6. **Polish.** Animation, sound toggle, accessibility, balance pass, tips, Easy and Hard.

Commit and push after every working step. Deploy to a phone link at the end of each phase.

## Research rules

Use the brief's numbers first. Look up what is missing, prefer government and original sources, record the URL in the data
file. Anything unverified is `"tuning"` and listed in `NEEDS_CHECKING.md`. Never invent a source.

## Balance checks (run the simulator every phase)

1,000 lives each for accounting, banking, medicine, a trade, teaching and retail, as a saver and as a spender.

- Starting pay by path within 10% of the tables.
- Average pay at 40 by education in the right neighborhood and order.
- Fewer than 1 in 10 public accounting starters make partner.
- A steady accountant saver investing from 22 usually passes $1 million by the mid to late 50s.
- Doctors behind electricians on net worth at 30, usually well ahead by 50.
- Most who start in banking leave before VP.
- A new C8 on a loan in the first two years of a normal salary is possible but clearly hurts. A careful saver can comfortably own a used one in their 30s.
- No strategy always wins. Nothing is ever NaN, infinite or out of range.
