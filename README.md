# Odometer

A text-based life simulator about careers, money and cars, made to be played on a phone. You are born, you make a few choices, you tap **Age up**, and you live with it. School, work, cars and homes all happen as you go.

**Play it:** https://mdktim316-dot.github.io/life-sim/

On an iPhone, open the link in Safari, tap Share, then **Add to Home Screen**. On Android, open it in Chrome and pick **Install app**. After the first visit it works with no signal. Your life saves on your device after every tap. Export a copy from your **Profile** (tap your name) if you want a backup or want to move it to another phone.

## Run it on a computer

You need [Node](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints.

## Change the game without touching code

Everything the game says and every number it uses is in `src/data`.

| File | What is in it |
| --- | --- |
| `names.json` | Every employer, school and dealer name, plus the made-up companies used in fraud and malpractice stories |
| `family.json` | The five family wealth levels, allowance, college help and the first car |
| `cities.json` | The twelve cities you can start in, and a few you can only work in, their rent, home prices and pay |
| `jobs.json` | Careers, titles, pay, and what each job and promotion asks for |
| `schools.json`, `majors.json`, `clubs.json` | Tuition, what each school asks for, majors, medical specialties, CPA rules, clubs |
| `activities.json` | Everything under Mind and Body and Give back |
| `catalog.json`, `dealers.json`, `cars.json` | Real car models with prices by year, the six dealers and what they stock, repairs and upgrades |
| `homes.json` | Home types, the five agents, mortgages, renovations and upkeep |
| `taxes.json`, `loans.json` | Brackets, limits and interest rates |
| `events/*.json` | Every event, choice and outcome |
| `balance/normal.json` | Living costs, the economy, health, luck, scoring |

Every number has a `source`: a link, or the word `tuning` if we picked it for balance. Anything not fully confirmed is listed in [NEEDS_CHECKING.md](NEEDS_CHECKING.md).

After an edit, run this. It catches typos, missing sources and broken links between files.

```bash
npm run check:data
```

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Unit tests |
| `npm run sim` | Plays 5,813 lives and rewrites [sim/REPORT.md](sim/REPORT.md) |
| `npm run sim -- 40` | A quick version, written to `sim/report-quick.md` |
| `npm run check:list` | Rebuilds NEEDS_CHECKING.md from the notes in the data files |
| `npm run build` | Checks everything and builds the site into `dist` |

## Publishing

Every push to `main` runs the tests, builds the game and publishes it to GitHub Pages. The only setting it needs is **Settings → Pages → Source: GitHub Actions**.

## How it is put together

- `src/engine` is the whole game in plain TypeScript. It knows nothing about the screen.
- `src/ui` is the phone app, in React.
- `src/save` handles saving, exporting and upgrading old saves.
- `sim` plays thousands of lives to check the balance.
- `docs/DECISIONS.md` is a short index of what was decided, with one file per topic in `docs/decisions`. `docs/NEXT.md` says what is live and what is next. `docs/SPEC.md` is the original plan.
