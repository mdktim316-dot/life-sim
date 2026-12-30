# Working on this game

1. Read `docs/DECISIONS.md`. It is a short index.
2. Read **only the topic file in `docs/decisions/` your task needs**. Each one ends with "How to change it", which says where things live and the traps.
3. `docs/NEXT.md` says what is live, unfinished and next. `docs/SPEC.md` is the original plan. Search it, and the decisions win where they disagree.

Only build what was asked, then stop for feedback.

## Read less

- **Never read these in full:** anything in `src/data`, `tests/fixtures`, `docs/AERO-REVIEW.md`, `NEEDS_CHECKING.md`, `package-lock.json`, `sim/*.md` reports. Search for the row, or print the keys and one example with a few lines of script.
- The same goes for long source files. Search for the function, then read around it.
- Don't look the same fact up on the web twice. The `source` next to a number says where it came from.

## Rules that are easy to break

- The engine (`src/engine`) never imports from `src/ui`, never reads the clock and never calls `Math.random`. Use `stream(life, 'name')` from `rng.ts`, so the same seed and the same choices always give the same life.
- A `Life` is plain JSON. No classes, dates, functions or `undefined` holes in it.
- No game text or numbers in code if they can live in `src/data`. Every number needs a `source`. Use `tuning` when it is our own, and add a `check` note when a real one is not confirmed. **Never invent a source.**
- All money is in 2027 dollars. The game never shows a calendar year.
- Names come only from `names.json` and `colleges.json`. Companies, schools, hospitals, stores, teams and dealers are real. Fraud, crime, malpractice, lawsuits, scandals, crashes and cover-ups only use the made-up lists (`{fictional}`, `{client}`, `{fictionalHospital}`, `{supplier}`). No logos, no real people.
- **Don't make up a new person or company when one in this life fits.** Look in `life.contacts`, `life.people` and `life.sold` first. The world should feel like one place.
- Event writing is serious, specific and short. No jokes about the names, no lectures, no em dashes. Choices are things a person would say or do.
- No how-to detail for anything illegal. Show choices and consequences. No romance, drugs or crime before 18.
- New people are `she` or `he`, and a player meets the opposite gender. `they` stays in the types only for old saves.
- No backend, no accounts, no API keys, no trackers. Nothing leaves the phone until the player sends it.
- A page must never go blank. Every special case (a rare job, an empty list, an old save) has to draw something. `Crash.tsx` is the safety net, not the plan.

## Which topic file

| Working on | Read | Data and code |
| --- | --- | --- |
| Jobs, exams, specialties | `careers.md` | `jobs.json`, `paths.json`, `tracks.json`, `engine/careers` |
| Taxes, saving, the economy | `money.md` | `balance/normal.json`, `taxes.json`, `loans.json`, `economy.json` |
| Rent, buying, neighborhoods, parents, cities | `homes.md` | `homes.json`, `hoods.json`, `rentals.json`, `homeart.json`, `cities.json` |
| Dealers, car art, photos | `cars.md` | `catalog.json`, `dealers.json`, `carart.json`, `carphotos.json` |
| Dating, kids, wills, playing on | `family.md` | `love.json`, `heirs.json`, `engine/heir.ts` |
| School, teams, pros, coaching | `school-and-sports.md` | `schools.json`, `social.json`, `sports.json`, `pros.json`, `coaching.json`, `engine/careers/coach.ts` |
| Aerospace | `aerospace.md` | `aero.json`, `engine/careers/aero.ts` |
| Owning a business | `business.md` | `firms.json`, `staff.json`, `contacts.json`, `partners.json`, `equity.json`, `world.json`, each with an `engine/` and `systems/` file |
| Events, plates, health, score | `events.md` | `events/*.json`, `habits.json`, `plates.json` |
| Pages, pop-ups, tips, saves | `screens.md` | `src/ui`, `results.json`, `news.json`, `guide.json` |

## Testing

- **While building,** run only the tests for what you changed:

```bash
npx vitest run tests/aero.test.ts tests/careers.test.ts
```

- **Once, right before publishing,** run everything:

```bash
npm run check:list && npm run build && npm test
```

- The full suite takes about a minute if you split it by first letter and run the parts side by side.
- New or changed screens: look at them at 390 by 664, 844 by 330 and 1366 by 650, once, before publishing.
- **Balance:** only if it changed, once, at the end. Use the small script for that area (named in the topic file). `npm run sim` plays 5,813 lives and takes several minutes, so run it only if something looks off. `npm run sim -- 40` is the quick one.
- What has to hold: meet a requirement and you get in, a player who picks doctor and always studies hard becomes one unless they die first, deaths before 40 stay rare, and no career is tuned to hit a net worth.

## Changing the shape of a save

Old saves must keep working. If you change what is stored in `Life`:

1. Raise `SAVE_VERSION` in `src/engine/create.ts`.
2. Add a step to `migrations` in `src/save/format.ts`. Never edit an old one.
3. Run `npx tsx scripts/make-fixture.ts` to write a new file in `tests/fixtures`. Never edit or delete an old one.

## Publishing

- Commit and push to the working branch after every working step, and never leave work unpushed.
- A push to `main` publishes the game. Move it only when everything passes, then check that `version.json` on the live site has your commit.
- The publish number counts up by itself. Raise `version` in `package.json` for a new phase.
- Write new defaults in the topic file, replacing what they change, and update `docs/NEXT.md`.
