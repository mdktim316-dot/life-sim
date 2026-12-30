# Homes

## Living with your parents

- Parents have a style for the whole life: strict, firm, easy or open. Each has an age when they start to mean it. Being close, in school, working, paying rent or helping out pushes it later. Being home with no job or school pulls it closer. About one in ten never ask.
- It always goes in order: sometimes rent first, then a talk, then a date, then the boxes by the door. You are never put out in the middle of a degree.

## Renting

- A yearly list of eight apartments per city. Neighborhood names are made up, and each city keeps the same six for a whole life. Rent, block, commute, building, landlord and roommates are real numbers behind the listing. It shows block, commute and building, and only hints at the landlord and roommates.
- Moving in takes the first month and a deposit. Decent landlords give it back. Bad ones keep it.
- A long commute costs free hours, stress, a little performance and closeness with whoever you live with. A rough block adds stress and makes car theft several times likelier. A bad building costs health. Homes you own have a block and a commute too.
- A cheap place always gives something up, and a hint says so.

## Losing your place

- Two years behind on rent is an eviction. If your parents are close enough they take you in for two years. Otherwise you pick between a room you can pay for, a friend's couch, your car or a shelter.
- **Homelessness is serious, not a joke and not a dead end.** It hits health, mood, stress, work and the people you know. Ways back: saving a deposit, a housing program that pays it, a friend, family, starting school, or a job in another city.

## Buying

- Five agents: RE/MAX (mobile homes, studios, first houses), Redfin (condos, lofts, townhouses), Coldwell Banker (family houses), Compass (lake houses, penthouses, mansions) and Sotheby's (estates). Each has 8 to 10 listings a year, only for the city you live in.
- Prices start from the typical home in the city. Cheap homes follow the city closely. Very expensive ones cost closer to the same everywhere. The economy moves them at a distance, then they drift back.
- Mortgages are 15 or 30 years at about 7.2%, moved by credit, the year and the economy. The least down is 3.5%, 10% with weak credit, 20% on a home you won't live in, and more past the jumbo line. Lenders stop when all your debts reach 43% of income.
- An inspection can find a bad roof, a cracked foundation and the like. Skip it and the problem is still there after you move in, and gets worse each year.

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
- **Apartments:** areas, sizes, hints, prices and the parents' patience are in `rentals.json`.
