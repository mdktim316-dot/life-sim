# Aerospace

Ten employers and one startup path. `docs/AERO-REVIEW.md` lists what nobody has confirmed, then every ladder, with boxes to tick, in under 200 lines. `npm run aero:review` writes it from the data and won't write over a copy with ticks in it.

## Getting in

- It sits in the Engineering group on the Careers page, next to the other kinds of engineer.
- Aerospace, mechanical, electrical and computer engineering majors all can. New graduates need a GPA for most employers, and hands-on work (a team, a lab, an internship or a co-op) for new space. After two years in the field nobody asks.
- Purdue, Georgia Tech, Michigan, Embry-Riddle and MIT are on everybody's list, whatever state they are from.
- A co-op is half a year at a time with one employer. It pays, counts as experience, and you graduate later.
- **No PE license** on this path. The general engineering career keeps it.
- **The employers:** SpaceX, Blue Origin, Lockheed Martin, RTX, Northrop Grumman, Boeing Defense, Boeing, GE Aerospace, Rolls-Royce and NASA, plus made-up rocket startups. The schema holds the list at eleven.
- **Two steps to a job:** the type, then the company. That goes for the graduation card, the Jobs page (one row that opens its own page) and the ladder page. Every company has an opening for you every year, at the step that fits you there.

## Moving up

- **Each employer has its own ladder**, with its own titles, number of steps, years, pay and management side up to vice president. SpaceX has four technical steps, Boeing eight, and NASA goes by GS grade. We never add a step to make them match.
- `job.level` is the step in **that company's** ladder. In management it is one of seven shared seats (lead, manager, senior, associate director, chief, senior director, VP), and most companies skip some.
- **Changing companies** turns the step you hold into years, plus the time you have on it, and lands you on the highest step those years cover. One line says so. A step up at another company still has to be earned.
- What a step asks for (judgment, reputation, Work Harder years) comes from the plain ladder in `jobs.json`, matched by years.
- Only the ladder you are on or picked is on the page.
- **Two ladders.** Technical or management comes up once, at senior level with five years in, and stays open on the page. Going to management costs a little performance. Coming back costs more, and a step after four years away.
- **Judgment** runs 0 to 100. It grows with years, Work Harder and good calls, more slowly the higher it is. It moves performance a little, and with the health of the program it decides design reviews and first flights.
- **A program** has six stages: concept, preliminary design, detailed design, build and test, first flight, in service. A failed review costs a year and leaves the program healthier. New space moves about twice as fast as defense.
- **Clearance** is for defense only, from the fourth step up and from senior manager. It takes a year, two if something needs a look. Debt, credit under 620, a bankruptcy in seven years, an arrest or a lie can sink it. New debt can put it back under review. It lapses two years after you leave.
- **Stock** is sold on the Investments page. SpaceX shares can be sold any year. Blue Origin opens a window now and then. A made-up startup's is worth nothing or a lot, and most fold.

## Specialties

Six: aerodynamics, structures (heat, factories and materials too), propulsion, controls and software, systems (certification too), test and flight (mission control too). Each has at least ten problems of its own.

## Rare roads

- **Test pilot school** is for flight test engineers three years into that specialty.
- **Astronaut** needs a master's, a PhD or test pilot school, three years in the field and a class that is hiring, every four years. Then it is 5 to 14 in a hundred. The real odds are about one in a thousand.

## Rules

- Nothing goes wrong at a real company beyond a delay, a canceled program or a failed test on a stand. Lost vehicles, skipped tests and cover-ups happen at the made-up startups and suppliers only. No real accidents, no weapon design details.
- One new technical word on a card at most, and it is explained under it. The data check stops a second one. The full list is on the aerospace page.

## How to change it

- Employers, titles, pay, programs, clearance, moves and words are in `aero.json`, the rules in `src/engine/careers/aero.ts`, the page in `AeroScreen.tsx`. Never show `jobs.json` titles or pay for somebody who works there. Use `aeroTitle` and `aeroRow`. Never add one to `job.level`: use `stepAfter` and `stepsOf`.
- `ladder` and `lead` in `aero.json` hold the steps. Anything we could not confirm goes in `unsure`, which is what the review file opens with.
- Saves from before version 30 are moved by step 29 in `format.ts`: people at a removed company go to the closest one with the same pay.
- Events are in `events/aero.json` with `topic` `aero` and `when.aero` (`kind`, `stage`, `build`, `gate`, `step`, `clear`) or `when.track`. `terms` lists the words the card explains. A crash, a skipped test or a cover-up uses `{startup}` or `{supplier}`.
- After any change run `npm run aero:review`. Check balance with `npx tsx sim/aero.ts 40 hard` (also `steady`, `coast`).
