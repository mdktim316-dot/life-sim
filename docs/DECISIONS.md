# Decisions

These carry through every phase and **override `docs/SPEC.md`** where they differ.

## From the owner

1. **Doctors.** Five specialties only, all in Phase 1, as a ladder from lowest to highest pay. Each is harder to match into than the one before.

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
- Three job applications a year. Openings refresh every year.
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

- Five tabs: Life, Money, Career, Garage, You.
- Dark racing green, warm white and road-line yellow, set in Barlow, a typeface based on California highway signs and plates.
- Past lives are a simple list for now. The full Hall of Lives comes later, as planned in the spec.

### Left for later phases on purpose

Dating, marriage and kids; homes; HSAs and traditional IRAs; the military; a random start from birth; more careers, cars and long storylines; ribbons and achievements; owning businesses beyond the electrical shop.
