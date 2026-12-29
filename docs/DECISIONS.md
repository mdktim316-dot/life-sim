# Decisions

These carry through every phase and **override `docs/SPEC.md`** where they differ. The newest section wins over older ones.

## Changes after playing Phase 1 (these win over everything below)

The game is called **Odometer**.

1. **Start at birth.** Every life starts at age 0. No New Grad, no Start at 18, no jump in. The start screen only asks for name, gender, city, family wealth and four stats (Happiness, Health, Smarts, Looks), each 0 to 100, with no point budget and no score penalty. Random Life fills everything in and each field has its own reroll. Discipline, Reputation and Stress live on the profile.
2. **Any path is attainable.** Effort decides careers, not dice. Every school, job, exam and promotion shows what it needs and where you stand. Meet it and you get in. Luck only decides close calls just below the line, and you can always improve and try again. Random events can slow you down but never end a path on their own. Nobody is steered toward a net worth. Fun comes first.
3. **Work harder.** Every school year from middle school on: Study Harder, coast or slack off, plus a tutor, clubs or sports, and part-time work. Every job: Work Harder, coast, ask for a raise, ask for a promotion, look for a new job. The effect shows right away and the choice carries over until changed.
4. **Actions menu.** One big Actions button opens categories, and anything you are too young for stays hidden. Shopping always works the same way: pick a dealer or agent, browse, tap for details, pay cash or finance. Everything owned lives in Assets.
5. **Cars.** The fixed 11-car ladder is gone. At least six dealers, 8 to 15 random listings each, new every year, built from 120+ real models. The big used lot is the most fun one to browse and names no real person.
6. **Homes** move up from Phase 2: four or more agents by level, mortgages, renovating, renting out, owning several, foreclosure. Your home sets your garage size.
7. **Family wealth** has five levels: poor, working class, middle class, upper middle, rich. It shapes childhood, college help, the first car and inheritance. Savings start at zero and student loans only exist if you borrow.
8. **School choices.** At 17 or 18: college, community college, trade, military or work. You can drop out earlier. Colleges are compared side by side, you pick from your acceptances, then choose a major you can change.
9. **Ten cities, two per cost tier**, with a compare view.
10. **Events** have to matter: career, money, family, relationships, health, school, home, cars, or something later. Quiet years get one line.
11. BitLife is the model for the menu flow only. The look, writing and icons are our own.

### Defaults chosen for this change

- **City tiers.** Checked against the C2ER cost of living index. Oklahoma City (81.0, the cheapest large city in the country in early 2026) and Wichita (88.8) traded places, so Very low is Oklahoma City and Toledo, and Low is Wichita and Indianapolis. The ten cities are the ones asked for.
- Cities from older saves still work. They just can't be picked anymore.
- **Close calls** cover a narrow band just under each requirement. Below that the button says what is missing instead of letting you waste a try.
- Car model years stay fixed for the whole life, because the game never shows a calendar year. A 2016 on the lot is always about eleven years old.
- Listings come from the seed, the year and the dealer, so they cost nothing to save. Only what you did to a listing is stored.

## From the owner, Phase 1

1. **Doctors.** Five specialties only, all in Phase 1, as a ladder from lowest to highest pay. Each asks for more than the one before.

   | Specialty | Average pay | Residency |
   |---|---|---|
   | Pediatrics | $266,000 | 3 years |
   | Family medicine | $288,000 | 3 years |
   | OB-GYN | $390,000 | 4 years |
   | Anesthesiology | $543,000 | 4 years |
   | Plastic surgery | $554,000 | 6 years |

   Cardiology, orthopedics and all the others are cut.

2. **Names.** Employers and schools use parody names a player recognizes right away, at the same prestige and pay tier as the real one (Deloot, Goldmine Sachs, Harvord, Ohio Stake, Mayonnaise Clinic). They all live in one editable file: `src/data/names.json`. No real logos. Cars and cities stay real.
   - Fraud, crime and malpractice stories always use a **fully made-up company** that resembles nobody real (the `fictional` list in the same file). Never use a parody name there.
   - Only the names are playful. The event writing stays serious.
3. **Publishing.** Merge to `main` and publish on GitHub Pages at the end of each phase.
4. **Dying young without warning:** yes, but rare.
5. **Undoing a year:** no. You can start a new life with the same setup.
6. Raises slow down near the top of a job's pay range.
7. Dating and marriage start in Phase 2.
8. **Working style.** For small choices, pick a sensible default and note it here. Only stop if blocked or if something would change the game in a big way. End each phase with the phone link and five things to try.
9. **Push often.** Commit and push to the working branch after every working step, even if a phase is unfinished. `main` only changes at the end of a phase, because a push there publishes the game.

## Defaults chosen while building

Small calls made without asking. Any of these can change.

### Phase 1, money

- One adult, single filer, standard deduction. State income tax is a simple rate per state.
- Investment gains are taxed at a flat 15% when sold. Retirement money is free of penalties from 60, not 59 and a half.
- Money that is not saved on purpose partly leaks away as unplanned spending. More discipline means a smaller leak. Automatic saving into the 401(k), Roth and brokerage is safe from it. This is what makes savers and spenders end up in different places.
- Four spending levels: frugal, normal, comfortable, lavish. Past $150,000 or so, lifestyle grows with income.
- Lenders cap a car loan at 125% of the car's value, and check income, credit and existing debt.
- Moving to another city costs $3,500.
- Surprise bills use cash first, then investments, then retirement money from age 60, then the card, then a loan.

### Phase 1, work and school

- The CPA license needs 150 credits and one year of experience, or two years without the extra credits, following the newer state rules. Each exam section passes or fails on its own, with a study plan that costs stress and time with people.
- Openings refresh every year.
- More than a year out of work lowers your odds for career jobs until you are back in one. Retail and office jobs do not care.
- After a layoff you also see steadier jobs a level down, so there is always a way back to a paycheck.
- Majors without a full career yet use "Work in your field", with real pay by major.
- Electricians can open their own shop. Real business ownership comes in Phase 4.
- Medical school is four years, then the match into one of the five specialties. An unmatched year can be spent on research or a leftover family medicine or pediatrics spot.

### Phase 1, life and scoring

- Two events a year at most. Most events wait 8 to 25 years before they can repeat, and many happen only once.
- The score is out of 1,000: happiness 250, wealth 200, health 150, relationships 150, impact 150, goals 100. Over 900 should be very rare. A teacher can beat a banker.
- Wealth counts on a log scale, with a small lift for starting poor.
- There is no undo. The summary screen offers a new life with the same setup and a new roll of the dice.

### Phase 1, app

- Dark racing green, warm white and road-line yellow, set in Barlow, a typeface based on California highway signs and plates.
- Past lives are a simple list for now. The full Hall of Lives comes later, as planned in the spec.

### Left for later phases on purpose

Dating, marriage and kids; HSAs and traditional IRAs; more careers and long storylines; ribbons and achievements; owning businesses beyond the electrical shop.
