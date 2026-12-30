# Working on this game

Read `docs/DECISIONS.md` first, then `docs/SPEC.md`. **DECISIONS wins** where they disagree. Only build the phase you were asked for, then stop for feedback.

## Rules that are easy to break

- The engine (`src/engine`) never imports from `src/ui`, never reads the clock and never calls `Math.random`. Use `stream(life, 'name')` from `rng.ts`, so the same seed and the same choices always give the same life.
- A `Life` is plain JSON. No classes, dates, functions or `undefined` holes in it.
- No game text or numbers in code if they can live in `src/data`. Every number needs a `source`. Use `tuning` when it is our own number, and add a `check` note when a real number is not confirmed. Never invent a source.
- All money is in 2027 dollars. The game never shows a calendar year.
- Names come only from `src/data/names.json` and `src/data/colleges.json`. Companies, schools, hospitals, stores and dealers are real. Fraud, crime, malpractice, lawsuits and scandals only use the `fictional` lists (`{fictional}`, `{client}`, `{fictionalHospital}`). Never show a real one doing something wrong. No logos, no real people.
- Event writing is serious, specific and short. No jokes about the names, no lectures, no em dashes. Choices are things a person would say or do.
- No how-to detail for anything illegal. Show choices and consequences.
- No backend, no accounts, no API keys, no trackers.

## Adding things

- **Event:** add it to a file in `src/data/events`. Conditions are in `src/engine/cond.ts`, effects in `applyFx` in `src/engine/systems/events.ts`. It happens once in a life. If it is one more version of a common situation, give it that `topic`, and keep at least 8 per topic. Every choice needs an outcome, and at least one choice must always be open to someone with no money. A `cost` is taken from the player by itself. Only give the outcome its own `cash` when the total is something else: it is then the whole amount, and `0` means the money never left their hands. An event with `story` is part of one that runs for years: part 1 has a weight, the rest are `scheduled` and reached by `follow`, and `gone` says which part to skip to if the person it is about has died.
- **Repeated lines:** anything a player can see every year comes from a list (`phrases.json`, or the `done` lists in `activities.json` and `love.json`) through `fresh` in `util.ts`. Run `npm run repeats` after adding events or lines and read `sim/REPEATS.md`.
- **School moment:** an event with `topic` `school` in `events/school.json`, with a `stage` or a `campus` year. They are drawn on their own, one at most a year. Crowds, popularity, professors and roommates are in `social.json`, clubs in `clubs.json`, and things to do at school are `menu: "school"` rows in `activities.json`. No romance, drugs or crime before 18.
- **Sports:** everything up to college is in `sports.json` and `src/engine/systems/sport.ts`. Skill is one 0 to 100 scale from middle school to the pros, so change a bar, never the scale. Meeting every line of a tryout or an offer always gets you in. Talent comes from the seed and is never stored. A college is a row in `colleges.list` (1 is a powerhouse, 5 is Division II, 0 is no team). Events can ask for `team`, `role`, `teamAt`, `stars` or `tier`, move `skill`, `fit` or `scout`, and use `{coach}`, `{team}`, `{sport}`, `{position}` and `{teammate}`. Real schools and teams never do anything wrong. Check balance with `npx tsx sim/sports.ts 40`.
- **Team moment:** an event with `topic` `team` in `events/teams.json`, with `team` or `teamAt`. One at most a year, drawn before school moments, as often as `moments.odds` in `sports.json` says. Check who gets offers, drafted, famous and broke with `npx tsx sim/athletes.ts` and read `sim/SPORTS.md`.
- **Pro athletes:** numbers in `pros.json`, everything else in `src/engine/systems/pro.ts`, the pages in `src/ui/screens/ProScreen.tsx` and `src/ui/DraftCard.tsx`. The state is `life.sport.pro`, with a real job next to it for pay, taxes and history. Never set `job.pay` for a pro: change the deal. Use the same skill scale as school. Leagues, teams and contract rules are real, and everybody in them is made up. Events have `topic` `pro` and `when.play`, are drawn on their own, and can use `{league}`, `{rookie}`, `{kinPay}` and `{habitCost}` too. Check balance with `npx tsx sim/pros.ts 24 60 football` (also `men`, `women`): hard workers always reach a roster, careful spenders never go broke, and about half of the reckless ones do.
- **Old choices:** `habits.json` lists things a player can keep doing for years, stored as `h_<id>`. An event with `cause` says which old choice it comes from, and the card, pop-up and log show it with the age it began. `lives` is the share of lives an event can happen in. Only write a cause that is true for every choice that leads there.
- **Apartment:** areas, sizes, hints, prices and the parents' patience live in `rentals.json`. Neighborhood names are made up. A cheap place always gives something up, and a hint says so.
- **Economy:** trends live in `src/data/economy.json`. `groups` says which fields hire or cut. Events can ask for one with `trend`.
- **Career:** add it to `jobs.json`. Entry and promotion rules are requirements a player can see and meet (`src/engine/req.ts`), never a hidden roll. Only write code in `src/engine/careers` if it needs its own rules, like the CPA exam or the match. Every career also needs a ladder entry in `paths.json`.
- **Specialty:** a row in `tracks` in `tracks.json`: the careers it belongs to, `pay` as a multiple, `hours`, `stress`, `needs`, `near` (cheap to move between) and `exits` (jobs it opens). A `fellow` number makes it a training program. Every one needs two events in `events/tracks.json` with `when.track`. An event effect can also move someone into one (`track`) or bring an offer from a rival (`poach`). `odds` on a top level in `jobs.json` sets how often that seat opens.
- **Aerospace:** employers, titles, pay, programs, clearance, moves and the words we explain are all in `aero.json`, and the rules are in `src/engine/careers/aero.ts`. The page is `AeroScreen.tsx`. Each employer has its own ladder: never show `jobs.json` titles or pay for somebody who works there, use `aeroTitle` and `aeroRow`. Events are in `events/aero.json` with `topic` `aero` and `when.aero` (`kind`, `stage`, `build`, `gate`, `step`, `clear`) or `when.track`, and `terms` lists up to three words the card explains. A crash, a skipped test or a cover-up only happens at `{startup}` or `{supplier}`. After any change run `npm run aero:review`, and check balance with `npx tsx sim/aero.ts 40 hard` (also `steady`, `coast`).
- **School or license exam:** programs are `graduate` in `schools.json` and exams are `exams` in `jobs.json`. Give a program a `goal` and it stays hidden until the player chooses it.
- **Business:** a career with `selfEmployed`, `startCost`, `brand` and `sale` in `jobs.json`, plus a row in `kinds` and a place on one of the `shelves` in `firms.json`. `levels` in `jobs.json` are only the titles, the needs and the first year's pay. What it pays after that comes from `src/engine/firms.ts` (the math, changes nothing) and `src/engine/systems/firm.ts` (the year, openings, family). Never set `job.pay` for an owner: change the business, then `sync`, or use `repay`. There is no cap, so keep big ones rare with `firms.json` and check with `npx tsx sim/firms.ts 40 all hard`. Owner events live in `events/owner.json` and use `places`, `kin` and the `firm` effect.
- **Plate or challenge:** a row in `plates.json`. Plates are worked out from a finished life in `src/engine/plates.ts`, never stored, so old lives earn them too. `how` says exactly what it takes. A new kind of rule needs a fact in `factsOf` and in `facts`. Run `npx tsx sim/plates.ts` to see how often the bots earn it. An ordinary life should earn a few, not a dozen. Only `src/ui/Plates.tsx` looks at the calendar, to pick the week's challenge.
- **Playing on:** `heirs.json` and `src/engine/heir.ts` turn a child or grandchild of a finished life into the next one. Everything they need travels in `setup.from`, so the same setup and seed still give the same life. A new career works by itself if its entry and level rules name the license it needs. Add its major to `majors` if a kid could hold it. Plates count only what came after.
- **Car photo:** a real photo from Wikimedia Commons of the exact generation, listed in `carphotos.json` with its author, license and page, and the edited picture in `public/cars`. Only public domain, CC0, CC BY and CC BY-SA. No good photo means the car keeps its drawing, never a near match.
- **Car:** a row in `catalog.json` and a drawing in `carart.json` (start from a base with `b`, change what is different, `to` is the last model year of that shape). Check it on the art page (add `#art` to the address) with the name covered.
- **Home:** a row in `types` in `homes.json` (say `where` if it only exists in some regions) and four plans under the same id in `homeart.json`.
- **Gender and dating:** everyone new is `she` or `he`, and a player meets the opposite gender. `they` stays in the types only so old saves keep the people they have.
- **People:** personalities, dating, weddings, divorce and kids live in `src/data/love.json`. Things you can do with someone are `people` in `activities.json`, with `roles` and, for kids, `kidAge`. Log lines about two people say "we" where they mean both.
- **News:** anything big that happens to a player without them choosing it stops the year with a card. Write the log line with `tell`, then call `news(life, id, words)` from `util.ts` and give the id a stamp, title and drawing in `src/data/news.json`. Good milestones use `big`. Keep it to things a person would call somebody about, about one card every three or four years.
- **Action:** every decision ends with a pop-up. Give it a `yes` and a `no` in `src/data/results.json` and a case in `verdict` in `src/engine/result.ts`, or a line in `settings` if it only carries over. It also needs a line in the log.
- **Pop-up:** every one is the light card in `.veil`, through `Sheet`, `Outcome` or `Pop`, which all use `Veil` in `parts.tsx`. Pass `strip` for the kind: gold a win, red bad news, blue a choice, green money. On the card `--road` is a dark gold for words and `--sun` is the yellow to fill something with, so never write a color by hand there.
- **Feedback:** `src/ui/feedback.ts` writes the report and `Feedback.tsx` is the card. It never makes a web request and never holds an address. `life.picks` is the last three choices, kept by `perform`.
- **Version:** the publish number counts up by itself. Raise `version` in `package.json` for a new phase. `src/ui/update.ts` finds a new version and never reloads without a tap.
- **Tip:** a row in `tips` in `guide.json`, one or two short sentences, with the age it can start at and what has to be true (`when`). All of them together have to read in under a minute.
- **Screen:** keep it to one thumb, 320 to 430 px wide, tap targets 44 px or more. `src/ui/screen.ts` measures what can really be seen and sets `--seen`, so never size anything with `vh` or `100%` of the page. It also puts `wide` (laptop, two panes), `side` (phone turned sideways) and `mouse` on the page. Anything that slides up is a `Sheet`, with its main button in `foot`. Check a new screen at 390 by 664, 844 by 330 and 1366 by 650.

## Changing the shape of a save

Old saves must keep working. If you change what is stored in `Life`:

1. Raise `SAVE_VERSION` in `src/engine/create.ts`.
2. Add a step to `migrations` in `src/save/format.ts`.
3. Run `npx tsx scripts/make-fixture.ts` to write a new file in `tests/fixtures`. Never edit or delete an old one.

## Before you commit

Commit and push to the working branch after every working step. Leave `main` alone until the phase is done, since a push there publishes the game.

```bash
npm run check:list && npm run build && npm test
```

If balance changed, run `npm run sim` and read `sim/REPORT.md`. What has to hold: someone who meets a requirement always gets in, a player who picks doctor and always studies hard becomes one unless they die first, deaths before 40 stay rare, and no career is tuned to hit a net worth.
