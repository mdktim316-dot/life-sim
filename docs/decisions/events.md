# Events, health and score

## Events

- **Every event moves something real:** money, career, family, friends, health, school, looks, reputation, a car or a home, or sets up something later. The data check fails if one does not. What changed is listed in a few words, like "Health -4, Parents +3".
- **If the text says it happened to somebody by name, it happens to them.** `start` on a card, or `who` in an outcome's `fx`, changes their job, page, history, home or money through `systems/happen.ts`. `person` in `when` picks somebody it could really happen to. The data check (`scripts/claims.ts`) fails on a card that only says it. The few that are just talk are in `spoken` in `happen.json`, each with a reason.
- **A pop-up is a real decision or big news.** It has to change money, career, family, health, home or a long story. `scripts/stakes.ts` scores every one, and the data check fails below 1 (about $2,000, or a real step in a job, a relationship or a body). Mood alone almost never counts. Anything smaller is an event with `outcomes` and no `choices`: a line in the log that never stops the year.
- **Two choices in a card can never end up the same.** The data check compares what each one does on average (`apart` in `scripts/stakes.ts`) and fails under 4.
- **Before 11 there are two or three cards in all,** at set ages, and only events marked `shapes`. Everything else from those years is a short line. A planned card that comes due waits until 11.
- **The pace falls with age** (`events.pace` in `normal.json`, the chance of a new decision each year): about one a year from 13 to 29, under one every two years from 30 to 49, and about one every three years from 50. Parts of a story and burnout come on top. Log lines are drawn apart (`events.lines`). `npx tsx sim/pace.ts` measures it.
- School, team, pro and aerospace moments share that one pace. They get the year first, then the rest of life.
- Long stories start before 45, except the one about a parent's memory. Every part has to have real stakes by itself.
- Random events can slow you down and never end a path on their own.
- **An event can start once in a life.** Only the planned next part of something may come back to it.
- `topic` groups the same kind of trouble. Each has at least 3 versions, and rests a few years after one shows up (`events.gap` in `normal.json`).
- The phone keeps the last 1,200 events you saw. One from your last life is about 30 times less likely, one from long ago less than half as likely.
- Lines for things you do every year come from lists. A life uses all of them before it says one twice.
- **16 long stories** across money, work, family, friends, cars, housing, sports and aerospace, over 5 to 20 years, with 3 or more endings. A life gets up to 5, new ones first. The card says which story and which part. If the person it is about dies or you split up, it stops or skips to its last part.
- About 80 stories are only for growing up, around 8 in one childhood. Each kind of family and each club has its own.
- Wrongdoing only happens at `{fictional}`, `{client}`, `{fictionalHospital}` or `{supplier}`. Pressure to do something wrong comes from a made-up client.
- `npm run repeats` plays 100 lives and writes `sim/REPEATS.md`.

## Old choices come back

- `habits.json` lists things you can keep doing for years, such as skipping car service or never seeing a doctor. The game remembers the year each began.
- An event with a `cause` says it: "Because I stopped servicing the car at 31". Repairs, theft and evictions say it too.
- `lives` on an event is the share of lives it can happen in.

## Stress and dying early

- Adults with stress above 63 get a decision card when health falls to 40, then a critical warning at 20. Getting back to 50 resets them. Rest, exercise, easing off or keeping on changes the normal settings until you change them again.
- In a warning year the risk of dying is capped at the ordinary one for your age, so there is a chance to answer. Other years use the smooth health curve.
- A year costs 0.022 health per point of stress over 63, and a burnout 1.5. Comfortable and lavish households with no card balance absorb up to 0.35 of that. It can never turn into a gain.

## Score, plates and challenges

- Out of 1,000: happiness 250, wealth 200, health 150, relationships 150, impact 150, goals 100. Over 900 should be very rare, and a teacher can beat a banker. Wealth is on a log scale with a small lift for starting poor. Nobody is steered toward a net worth.
- **56 plates**, earned for how a whole life turned out and kept across lives, even after a life is deleted. Finished lives earn new ones too. Every plate says what it takes. The end screen shows what is new and the two you came closest to. The full scholarship plate is the exception, since old lives never wrote it down.
- **20 challenges**, one picked each week. Everyone who starts it that week is born to the same family. The others are always open.
- The score counts all your money, inherited too. Plates do not count money you were left, or licenses and jobs you started with.
- **Left out on purpose:** streaks you can lose, energy timers, ads, paid extras, notifications and anything that expires. There is no undo.

## How to change it

- **Event:** a file in `src/data/events`. Conditions are in `src/engine/cond.ts`, effects in `applyFx` in `systems/events.ts`. Every choice needs an outcome, and one must always be open to someone with no money. A `cost` is taken by itself. Give the outcome its own `cash` only when the total is something else: it is then the whole amount, and `0` means the money never left.
- **Cutting an event:** old saves may still hold it. Look ids from a save up with `findEvent`, never `eventById`. Remove every `follow` that led to it.
- **Story:** `story` on each part. Part 1 has a weight, the rest are `scheduled` and reached by `follow`. `gone` says which part to skip to if the person has died.
- **Old choice:** a row in `habits.json`, stored as `h_<id>`. Only write a `cause` that is true for every choice that leads there.
- **Repeated line:** a list in `phrases.json`, or `done` in `activities.json` and `love.json`, through `fresh` in `util.ts`. Then `npm run repeats`.
- **Plate or challenge:** a row in `plates.json`, worked out in `src/engine/plates.ts` and never stored. `how` says exactly what it takes. A new kind of rule needs a fact in `factsOf` and in `facts`. Run `npx tsx sim/plates.ts`. An ordinary life should earn a few, not a dozen. Only `src/ui/Plates.tsx` looks at the calendar.
