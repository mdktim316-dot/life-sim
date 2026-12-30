# Your own business

## Opening one

- 19 kinds on their own screen, Start a Business, sorted into shelves with Cars first. Each shows what it costs, a normal year and how often they close. Part of the money can be a loan.
- It is named after you, so no real company is ever shown failing.
- A used car lot opens for $45,000, and the years you run it count toward a dealership.

## Running it

- **Sales are what customers pay. Take-home is what is left for you.** Your pay always comes from the business: what one place makes, how many places, word of mouth, staff and who runs it. Events, luck and the economy move one of those.
- **No ceiling.** Every place adds pay at any size, and the last step on each ladder says "and up". Big ones are rare because of the price of the next place, one opening at a time, a year or two to settle in (one more for a dealership), word of mouth that gets harder to keep, places that close, and now and then a year that takes back a fifth to a half of a chain.
- **An owner has no boss.** No promotions, raises or reviews, and nothing about them on any page. The number that grades an employee shows as how the place runs, from Like clockwork to Coming apart. It moves word of mouth, a good or slow year and the odds of closing, and never decides whether you may grow.
- **Opening another place** is your call. The checklist is only what it really takes: word of mouth of 58, the money, somebody to run it past 3 places and a head office past 12. Pay in full or put 30% down. All business borrowing is one loan.
- **Catching on.** From three places up, a business people love has up to a 3% chance a year. For four years it can open four times as many. Most giants come from that.
- Your title follows its size: 1, 3, 8 and 14 places, then a national name at 40. The first time, a card says the business grew.
- **Three settings:** your people (lean, full, the best), who runs it (you, a manager, a head office) and profits (take it home, save some, save most). Saved money pays for the next place, gets you through a bad year, and can come out any time with 25% to taxes.

## Losing it, selling it, handing it on

- Slow years, coasting and recessions can close it. You lose the business and keep the loan. Nobody can fire you.
- A buyer pays a multiple of a normal year once it has three years behind it. That value counts in net worth. Selling pays the bank first, and about 20% goes to taxes and fees.
- **Family.** A grown child who is close to you, done with school and better paid here can come to work for you. A dental office, a vet hospital, a law practice, a CPA firm and an electrical shop take the license first. After three years there, and from your age 50, you can hand it over, loan and all, for 20% of what it makes each year. From 55 that is also your retirement. It lives on in their hands and counts in their net worth.
- **If you die first**, the child who has worked there longest keeps it and the rest of the family splits everything else. If nobody works there, a grown child you play next can keep it by buying out the others, on a loan if it can carry one, or let it be sold.
- One you inherited counts for plates only once you have made it half again as big.

## How often it gets big

- In a test that opens at 30 with the money in hand and plays every year right until 66, small shops pass $10 million in yearly sales from 1 time in 10 (cleaning) to 3 in 4 (used cars), and almost never $100 million. A dealership opened at 30 usually passes $100 million, since one sells about $9.6 million a year. Opened at 45, about 1 in 20 does. At a normal pace people end up with one to five places.
- Sales, price and staff of each kind are our estimates, listed in `NEEDS_CHECKING.md`.

## How to change it

- A career with `selfEmployed`, `startCost`, `brand` and `sale` in `jobs.json`, plus a row in `kinds` and a place on a shelf in `firms.json`. `levels` in `jobs.json` are only titles and the first year's pay, so no `needs` or `ready` on them. The owner's words are `runs` in `firms.json`. After that it comes from `src/engine/firms.ts` (the math) and `src/engine/systems/firm.ts` (the year, openings, family).
- Never set `job.pay` for an owner. Change the business, then `sync`, or use `repay`.
- Owner events are in `events/owner.json` and use `places`, `kin` and the `firm` effect.
- Keep big ones rare with `firms.json` and check with `npx tsx sim/firms.ts 40 all hard`.
