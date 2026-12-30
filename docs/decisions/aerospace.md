# Aerospace

`docs/AERO-REVIEW.md` lists every title, pay range, specialty, problem and word with a box to tick, starting with what we are least sure about. `npm run aero:review` writes it from the data and won't write over a copy with ticks in it.

## Getting in

- It sits in the Engineering group on the Careers page, next to the other kinds of engineer.
- Aerospace, mechanical, electrical and computer engineering majors all can. New graduates need a GPA for most employers, and hands-on work (a team, a lab, an internship or a co-op) for new space. After two years in the field nobody asks.
- Purdue, Georgia Tech, Michigan, Embry-Riddle and MIT are on everybody's list, whatever state they are from.
- A co-op is half a year at a time with one employer. It pays, counts as experience, and you graduate later.
- **No PE license** on this path. The general engineering career keeps it.
- The request had two gaps. Defense also has L3Harris, United Launch Alliance, BAE Systems and Teledyne. New space also has Rocket Lab, Relativity, Stoke, Sierra Space, Axiom and Intuitive Machines.

## Moving up

- **Each employer has its own ladder and pay table.** Lockheed has eight steps, SpaceX five. When the ladder runs out the page says so, and a higher title means another employer. Changing jobs says what your new title means next to the old one, Principal most of all.
- **Two ladders.** Technical or management comes up once, at senior level with five years in, and stays open on the page. Going to management costs a little performance. Coming back costs more, and a step after four years away.
- **Judgment** runs 0 to 100. It grows with years, Work Harder and good calls, more slowly the higher it is. It moves performance a little, and with the health of the program it decides design reviews and first flights.
- **A program** has six stages: concept, preliminary design, detailed design, build and test, first flight, in service. A failed review costs a year and leaves the program healthier. New space moves about twice as fast as defense.
- **Clearance** is for defense only, from the fourth step up and for managers. It takes a year, two if something needs a look. Debt, credit under 620, a bankruptcy in seven years, an arrest or a lie can sink it. New debt can put it back under review. It lapses two years after you leave.
- **Stock** is sold on the Investments page. SpaceX, Rocket Lab and Intuitive Machines shares can be sold any year. Other private companies open a window now and then. A made-up startup's is worth nothing or a lot, and most fold.

## Rare roads

- **Test pilot school** is for flight test engineers three years into that specialty.
- **Astronaut** needs a master's, a PhD or test pilot school, three years in the field and a class that is hiring, every four years. Then it is 5 to 14 in a hundred. The real odds are about one in a thousand.

## Rules

- Nothing goes wrong at a real company beyond a delay, a canceled program or a failed test on a stand. Lost vehicles, skipped tests and cover-ups happen at the made-up startups and suppliers only. No real accidents, no weapon design details.
- Real words sit under the card that uses them, three at most. The full list is on the aerospace page.

## How to change it

- Employers, titles, pay, programs, clearance, moves and words are in `aero.json`, the rules in `src/engine/careers/aero.ts`, the page in `AeroScreen.tsx`. Never show `jobs.json` titles or pay for somebody who works there. Use `aeroTitle` and `aeroRow`.
- Events are in `events/aero.json` with `topic` `aero` and `when.aero` (`kind`, `stage`, `build`, `gate`, `step`, `clear`) or `when.track`. `terms` lists the words the card explains. A crash, a skipped test or a cover-up uses `{startup}` or `{supplier}`.
- After any change run `npm run aero:review`. Check balance with `npx tsx sim/aero.ts 40 hard` (also `steady`, `coast`).
