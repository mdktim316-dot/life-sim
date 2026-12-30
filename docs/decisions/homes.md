# Homes

## Living with your parents

- Parents have a style for the whole life: strict, firm, easy or open. Each has an age when they start to mean it. Being close, in school, working, paying rent or helping out pushes it later. Being home with no job or school pulls it closer. About one in ten never ask.
- It always goes in order: sometimes rent first, then a talk, then a date, then the boxes by the door. You are never put out in the middle of a degree.

## Renting

- You pick a neighborhood first, then see its apartments and its homes for sale on one page. Every neighborhood has 2 to 5 places to rent each year, matched to what stands there: no studios in a suburb of houses. Rent, block, commute, building, landlord and roommates are real numbers behind the listing. It only hints at the landlord.
- Moving in takes the first month and a deposit. Decent landlords give it back. Bad ones keep it.
- A long commute costs free hours, stress, a little performance and closeness with whoever you live with. A rough block adds stress and makes car theft several times likelier. A bad building costs health. Homes you own have a block and a commute too.
- A cheap place always gives something up, and a hint says so.

## Neighborhoods

- 16 cities have 9 or 10 real neighborhoods and suburbs in `hoods.json`: at least 2 cheap, 3 or 4 in the middle, 2 or 3 expensive. Cities from older saves have six plain ones without names.
- Safety is a score from violent crimes per 100,000 people a year. With no number of its own, a place uses the city's and the page says it is not confirmed.
- Safety moves break-ins, muggings, car theft, car insurance (15% lower to 30% higher than the rest of the city) and stress. Schools nudge how your kids do.
- Each one can get better or slip, twice in a life, worked out from the seed. Safety, rent and home values move together, and the log says so when it is your street.
- Family money picks the neighborhood you are born in, and that is where home is while you live with your parents.

## Losing your place

- Two years behind on rent is an eviction. If your parents are close enough they take you in for two years. Otherwise you pick between a room you can pay for, a friend's couch, your car or a shelter.
- **Homelessness is serious, not a joke and not a dead end.** It hits health, mood, stress, work and the people you know. Ways back: saving a deposit, a housing program that pays it, a friend, family, starting school, or a job in another city.

## Buying

- Five agents: RE/MAX (mobile homes, studios, first houses), Redfin (condos, lofts, townhouses), Coldwell Banker (family houses), Compass (lake houses, penthouses, mansions) and Sotheby's (estates). Each has 8 to 10 listings a year, only for the city you live in.
- Prices start from the typical home in the city. Cheap homes follow the city closely. Very expensive ones cost closer to the same everywhere. Prices for everyone rise about 1.25% a year (`HOMES.market.trend`), with booms and drops around it, held to a band near the trend instead of under one ceiling. That is slow enough that a normal family can still buy a starter home at 65, or as the next generation.
- Mortgages are 15 or 30 years at about 7.2%, moved by credit, the year and the economy. The least down is 3.5%, 10% with weak credit, 20% on a home you won't live in, and more past the jumbo line. Lenders stop when all your debts reach 43% of income.
- An inspection can find a bad roof, a cracked foundation and the like. Skip it and the problem is still there after you move in, and gets worse each year.

## Growth

- **A home you keep up averages about 2.75% a year**, which is our own choice and a little better than real history after inflation. The market gives 1.25% and looking after it gives the rest (`HOMES.market.own`). Just basics grows slower, and ignoring it usually loses money.
- The city matters (`quick` and `slow`), so do the neighborhood, the condition and the luck of that one house. Bigger homes swing more in both directions.
- Tax, insurance and upkeep follow the value. Rent follows `home.market`, which leaves out what your own upkeep added. Stocks still win most of the time over 35 years, against one home and against five rentals.
- The home page shows what you paid, what it is worth, the gain, the average a year and a chart from `home.values`, one row a year.
- Saves from before version 38 got one new appraisal by years owned (`reappraise`), and `world.homesFrom` starts their price trend from that year.
- The shape of booms and busts follows Case-Shiller and FHFA. `tests/homegrowth.test.ts` holds all of this, and `npx tsx sim/links.ts 100 homes` prints the growth.

## Owning

- With upkeep on "Keep it up", whatever breaks is fixed and paid for that year. On the other settings it waits for you.
- Missing a year of payments brings a warning. Two in a row is a foreclosure. A paid-off house can be lost after three years of unpaid taxes and bills.
- Each home gives you its garage plus the driveway. One you rent out gives none. Up to 12 at once.
- Moving away does not sell your house. You can rent it out or sell it from anywhere.
- There is a goal to own a home worth a set amount.

## Cities

- Twelve to start in, two or more per cost tier, checked against the C2ER index. Very low is Oklahoma City and Toledo. Low is Wichita and Indianapolis. Then Charlotte, Dallas, Atlanta and Detroit, Denver and Chicago, New York and San Francisco.
- Detroit is cheap to buy in and expensive to own in: a 3% property tax, the highest car insurance in the country and a 2.4% city income tax with its own line on the money page. It is the only city tax in the game so far. New York, Toledo and Indianapolis really have one too.
- Los Angeles, Seattle, Houston and Huntsville are for a job only. You can't be born there, move there without one, or start there as a kid who plays on.
- Cities from older saves still work and can't be picked anymore.

## What they look like

- 35 kinds of home, each with four floor plans, four roofs, six colors, four yards and four garages, and it can be mirrored. Garage doors match the listing. A backdrop shows the city.
- Kinds are limited to places that have them. Brownstones and co-ops only come up in New York and Chicago, and nobody sells a horse ranch there.
- **Repeats:** every life goes through all the combinations of a kind in its own order, and agents take turns with kinds. The phone remembers the last 400 homes it showed, across lives, and a new life starts with others. That list is saved with the life at birth, so the same life replays the same way.
- Wear shows: stains, a patched roof, tall grass, a boarded window. A home remembers its own look.

## How to change it

- **Kind of home:** a row in `types` in `homes.json` (say `where` if it only exists in some regions) and four plans under the same id in `homeart.json`. `src/ui/art/house.tsx` draws the parts and `src/ui/HomeArt.tsx` puts it in a yard, a street or a lake.
- **Neighborhoods:** a row in `hoods.json`. `kinds` says which homes stand there, `crime` needs a source and a year, and a cheap one needs an `up`. The load check wants somewhere for every kind of home the city sells. The code is `systems/hoods.ts`. `Place.hood` and `Home.hood` hold the name, so renaming one needs a migration.
- **Apartments:** sizes, hints, prices and the parents' patience are in `rentals.json`.
