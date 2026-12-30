# Phase 8.1: fixes

People's careers, linked history, sorting, and house growth. The request, shortened. Each part ends with its tests, the full check and a publish.

1. **The people above you, in every job.** A real chain of 2 to 4 people from your boss to the top, with each career's own titles. Start under the first level that leads people. Everybody climbs at an average pace, and a direct boss is never at or below your level. A rare offer over your boss when you climb unusually fast. Old saves are fixed on load, keeping names and relationships.
2. **Parents' jobs are real, and all history links up.** An event that says something happened to a person changes that person: job, title, employer, pay, history, status, family tree and money. Parents get raises, promotions and layoffs like anybody. Out of work lasts a year or two at most. Stay at home and retired are their own status. Jobs are more varied, and a parent in a field makes it easier to get into. Family money follows what they earn, slowly and counted once. The family's homes and cars show under Homes and Cars. A test fails if a new event claims a change it does not make.
3. **Sorting and filters that do something.** Internships: Best fit, Best chance and Best pay, with real odds shown, one full list for the last two, back to the top on a change and remembered. Every other sort, filter, tab and toggle checked, with a test each.
4. **Houses that grow.** A well-kept home averages about 2.75% a year in today's dollars, with real ups and downs, and differs by city, neighborhood, condition and price. Listings rise about 1.25%, so a starter home stays in reach. Rent follows the market. Stocks still usually win. Homes in old saves get one new appraisal. The home page shows paid, worth, gain, average a year and a chart.
5. **Final check.** Afford tests, 150 lives before and after, two lives played at phone size, docs and version.

## Before, measured on the code at 54f1a69 (150 lives, `sim/links.ts`)

- Direct boss at or below your level: 31.3% of working years.
- Parents between jobs: 8.9% in the first year, 8.7% of all years before 62, and 25 of 269 for six years or more in a row.
- Working parents with no raise by the time you are 18: 87 of 244.
- Homes, a year on average: 0.37% over 10 years, 0.31% over 20, 0.29% over 30.
- Homes counted by what they would sell for, wear included: -0.06% over 10 years, -0.12% over 20, -0.15% over 30, and more than half lost money.

## After (the same 150 lives)

- Direct boss at or below your level: 0 of 5,423 working years, and never without one.
- Parents between jobs: 0.4% in the first year, 1.9% of all years before 62, and 0 of 269 for six years or more in a row.
- Working parents with no raise by the time you are 18: 4 of 268.
- Homes by what they would sell for, kept up: 2.93% over 10 years, 2.85% over 20, 2.79% over 30. Lost money: 5.3%, 2.2% and 0.8%. The middle eight in ten over 20 years ran from 1.14% to 4.76%. Prices for everyone rose 1.28%.
- Two lives, looked at every four years at phone size: tax associate to tax partner at PwC, and teacher to principal in San Francisco.
