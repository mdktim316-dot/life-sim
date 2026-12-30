# Your own business

## Opening one

- 19 kinds on their own screen, Start a Business, sorted into shelves with Cars first. Each shows what it costs, a normal year and how often they close. Part of the money can be a loan.
- It is named after you, so no real company is ever shown failing.
- A used car lot opens for $45,000, and the years you run it count toward a dealership.

## Running it

- **Sales are what customers pay. Take-home is what is left for you.** Your pay always comes from the business: what one place makes, how many places, word of mouth, staff and who runs it. Events, luck and the economy move one of those.
- **No limit on how many you open at once.** Only the money stops you: your cash, or a bank that wants a credit score of 640 and a normal year that covers the payments 1.9 times, counting half of what the new ones will make. The people to run them come along by themselves: a manager past 3, a head office past 12.
- **The risk is shown before you say yes.** Every business can look after a share of new places a year: about 14% of its size at a middling word of mouth, more with a better one, a bigger name or while it catches on, and never less than one. Past that there is a chance part of the new ones fail, and each one costs 40% of its price to get out of, from savings first and then as debt, plus a real hit to word of mouth.
- **There is no ceiling, but there is a market.** Each kind has a number of places where new ones start taking customers from the old ones (90 dealerships, 250 used lots, 800 coffee shops). Past it, every place still adds something, just less.
- **An owner has no boss.** No promotions, raises or reviews, and nothing about them on any page. The number that grades an employee shows as how the place runs, from Like clockwork to Coming apart. It moves word of mouth, a good or slow year and the odds of closing.
- **Profits.** The first place pays you for being there. Every one after it earns the real margin for its kind on what it sells, on the generous side. 48 used lots sell about $80 million a year and pay about $6 million. Margins, cost of goods and sale prices are per kind in `firms.json`, each with where it came from.
- **The name** goes from nobody, to local name, city favorite, regional brand and national brand. It takes points (word of mouth over 46, and size, a little every year) and places (3, 10, 40). Each step brings customers, cheaper openings, smaller down payments, a better rate, quicker filling and less risk. Below 42 word of mouth it fades.
- **Five habits** raise word of mouth for a share of the profit: honest prices, fair pay, fixing mistakes, sponsoring teams, giving back.
- **Catching on.** From three places up, a business people love has up to a 3% chance a year. For four years it can look after two and a half times as many new ones, and they fill at once.
- Your title follows its size: 1, 3, 8 and 14 places, then a national name at 40. The first time, a card says the business grew.
- **Three settings:** your people (lean, full, the best), who runs it (you, a manager, a head office) and profits (take it home, save some, save most). Saved money pays 25% in business taxes on the way in, then pays for the next place, gets you through a bad year, or comes out free.

## The books

- One page with four views of any of the last six years: the plain one (sales, costs, staff, loans, profit, then what stays in, taxes and what you keep), the income statement, the balance sheet and the cash flow statement. Every line says what it means in one sentence, and gives the accountant's word for it.
- They tie to the dollar. The three statements come from one row a year (`f.books`), the loan matches the bank, and a test checks that they add up. Your own taxes on the plain view are an average, so that line says about.

## Losing it, selling it, handing it on

- Slow years, coasting and recessions can close it. You lose the business and keep the loan. Nobody can fire you.
- **What it is worth** is a normal year times a number for its kind that grows with size, from about 2 to 3 for one place to 7 to 12 for a big one. Word of mouth, the name, whether it runs without you, years open and growth move it. Nothing sells in its first year. It counts in net worth.
- **Selling** starts with asking around, once a year. Buyers: somebody nearby, a competitor, your managers, a private equity firm (70%, and you stay and run it), an investor (30%), or family who work there. Ask each for more once: they raise it, hold or walk. Every offer shows the price, fees (8% small, 2% large), 22% tax on the gain, the loan, and what you keep.
- A business worth $2.5 million or more sometimes gets a call you did not ask for.
- Own less than half and you get a salary for running it plus your share. Investors pay their part of new places.
- **Family.** A grown child who is close to you, done with school and better paid here can come to work for you. A dental office, a vet hospital, a law practice, a CPA firm and an electrical shop take the license first. After three years there, and from your age 50, you can hand it over, loan and all, for 20% of what it makes each year. From 55 that is also your retirement. It lives on in their hands and counts in their net worth.
- **If you die first**, the child who has worked there longest keeps it and the rest of the family splits everything else. If nobody works there, a grown child you play next can keep it by buying out the others, on a loan if it can carry one, or let it be sold.
- One you inherited counts for plates only once you have made it half again as big.

## What kind it is on paper

- Five kinds in `forms.json`: general partnership, limited partnership, LLC, S-corporation, C-corporation. No form on a firm means an LLC, so every old save is one.
- `payOut` in `firms.ts` splits a year: salary owes payroll tax, `dist` is taxed as income only, `div` is a dividend at the game's 15%. A C-corporation pays 21% first. The real 20% deduction for pass-through owners is left out.
- The owner of a corporation takes a fair salary: half of a normal year if they run it, less if somebody else does, between $30,000 and $280,000. Our estimate.
- Claims come from their own random stream (`claimYear`): insurance pays first, then the business, then a loan on it. Past that, an LLC or a corporation stops it. In a partnership it comes out of your own money, or out of the parent company if there is one.
- Funds can't buy into an S-corporation or a general partnership, so they don't bid until you change.
- One change a year. Leaving a corporation is taxed as if you sold everything. After giving up S-corp taxes you wait 5 years.
- The CPA costs $650, half if you are close to one, free if you are one. The advice lasts 2 years. They call at most once every 6 years, and only if changing is worth $9,000 a year.

## The people in it

- `staff.json` holds a ladder for each kind. A rung with `c` takes its pay from that rung in `jobs.json`. `crew.ts` builds everybody from the seed (`madeUp`), so 300 places cost nothing in the save. Only people you raised, promoted, talked to or hired yourself are in `firm.crew`, 60 at most.
- A person's seat is `place.rung.number`, `hq.n` for the head office, `d.n` for a desk made for somebody whose field is not this business. Seats turn over every 2 to 9 years. `firm.turned` counts the ones you emptied.
- `payTable` fits pay to the wages in the books, so they always agree. Past the first place the books always cover a full crew at 88% of the going rate (`fairWages`), which raised sales at big sizes and left your part alone.
- People you put in place move a normal year by 6% at most (`crewFx`). What you pay over the going rate comes out of it.
- One card a year at most, over everything you own (`crewYear`): an open chair with who your managers would pick, or a rival's offer for one of your best. The rival is from the made-up list. "Let my managers handle it" stops the first kind.
- Opening more places than you have people ready for costs word of mouth.
- Kids in the business sit on a rung that fits their degree and years. `tellKin` keeps their own page the same.

## People from work

- `contacts.json` and `systems/contacts.ts`. The people above you come from `chains.json` (see careers.md), with two or three beside you and one or two under you. 14 stay in the save after you leave, the closest ones.
- A referral is a normal opening at their employer with one interview question already answered. It never replaces what a job asks for.
- Somebody you recruit moves from `life.contacts` into `firm.crew`, and back again if they leave.

## Partners, your own money and previews

- `partners.json`, `engine/partners.ts` (reads only) and `systems/partners.ts`. A partner's money goes into `firm.fund`, not to you. They pay their part of every new place.
- What you agree at the start sets what it costs to part: a fair price, 6% more paid over time, or 25% more after a handshake.
- `owner.mood` moves with the years and with whether the business is run the way they want. One card at most a year, five years apart for the same person.
- Money you put in: fixing it up returns about 16% a year and can be done every 3 years, up to 35% of what the places cost to open. Partners in a good mood match it. If one doesn't, your part grows.
- `preview.ts` shows now next to after by running the real action on a copy. Every new business action gets a `NowAfter` for free, so use it.
- `book.parts` holds what a year was made of, and `changesOf` turns two of them into reasons that add up to the difference.
- An owner gets one yearly card (`biz_*`), all businesses together. Anybody with over $3,000 invested gets one (`inv_*`). They look the same every year on purpose.

## Private equity

- `work.size` and `work.carry` in `equity.json` need one entry per level of the career. A missing one gives a fund with no price.
- `equity.json`, `engine/equity.ts` (reads only), `systems/equity.ts`, `FundScreen.tsx`. `life.fund` holds the companies you look after. Without `own` it belongs to the job and goes away with it.
- At work: three companies for sale a year, two looks at the books, one purchase. The gain on a sale pays a slice with the bonus, and the last four deals move the yearly bonus from 0.7 to 1.35 times. The way into the career did not change.
- Companies you look after at work belong to the employer. They show only under My Job, on "Deals at {employer}" (`open('fund', 'work')`), and stay behind when you leave. A sale not paid out yet comes to you on the way out, less 20% tax.
- "Private equity firm" on the Career tab and in Start a Business is only ever your own firm: what it takes to start one, then the firm. It is always there, gray until you qualify.
- Your own firm is the same career with `job.own`, at the top level, so nobody can fire you, promote you or give you a raise (`promotionStanding` and `raiseStanding` return null), and cards about a boss or losing the job stay away. My Job has Run {firm} and Close your firm. It takes six years in private equity or a business sold for $5 million. 2% yearly fee, 20% of gains, and 60% of that is yours.
- Selling to them: two firms bid for most of it and one for all of it, with real names from the `private_equity` list. Ones you or a former coworker worked at come first.
- After a sale `firm.pe` holds the number to hit. It grows 4% a year. Three years far behind and you are out, and your stake waits in `life.sold`. The line about being replaced never names the firm.
- `life.sold` also remembers every business you sold.

## One connected world

- The rule: use a person or company that is already in this life before making a new one.
- `world.json` and `engine/world.ts` (reads only). `firm.rival` is one competitor for good: a business you sold in the same line, then somewhere you worked, then a real company, then "the other shop across town". It hires your people away and may bid for the business. Hiring somebody is neutral, so a real name is fine.
- `firm.help` is set in `sync`. One person for each kind of help: books, leases, loans, locations, customers. Your own old job counts after 3 years. It is worth a few thousand a year, on purpose.
- Anybody you knew by name who leaves or is let go goes back to `life.contacts`, works somewhere, and may call to come back.
- Businesses in `life.sold` keep opening and closing places for 20 years, and one can turn up for sale in your private equity firm.
- `npx tsx sim/world.ts 40` plays one business, three related, three unrelated and a private equity firm, and counts the cards. At the last run staff cards came about once in 5 years and calls to sell once in 17.

## More than one

- Your main business is your job (`career.job.firm`). Any others are in `life.firms`, each with its own job, firm and how well it runs. Every firm has an `id`, and its loan points at it.
- The second one needs a holding company (`life.holding`): $3,000 to set up and $1,200 a year, our estimates. It holds cash, keeps a yearly book, and closes by itself when nothing is left under it.
- `combined` in `books.ts` adds every set of books and the parent company. Money sent from one to another is `moved` in both, so it cancels. Books of a sold one stay in `holding.gone` so old years still add up.
- With a regular job, or retired, a new one opens with a manager. You can't run one yourself while you work somewhere else. Leave a business somebody else runs and it stays yours. One you run yourself gets sold.
- Every other business you run yourself takes 16 hours a week and pulls down how all of them run. Managers settle a side business at 60, a head office at 65.
- Related kinds help each other (`several.links`), 12% at most. The page says how much and why. Unrelated ones do nothing.
- Each one goes to the grown child who works there. If nobody works in any of them, one child can be offered the biggest.

## How often it gets big

- In a test that opens at 30 with the money in hand, an owner who works a normal week, saves some and never outgrows what they can look after ends up with 1 to 40 places. About 1 in 10 used car owners passes $100 million in yearly sales, and coffee shops and restaurants almost never do. Somebody who gives it every hour, every dollar and every habit for 36 years usually builds a national chain. Rushing past what it can look after ends up smaller than that.
- Sales, price, staff and margin of each kind are our estimates near the sources on each row, listed in `NEEDS_CHECKING.md`.

## How to change it

- A career with `selfEmployed`, `startCost`, `brand` and `sale` in `jobs.json`, plus a row in `kinds` and a place on a shelf in `firms.json`. `levels` in `jobs.json` are only titles and the first year's pay, so no `needs` or `ready` on them. The owner's words are `runs` in `firms.json`. After that it comes from `src/engine/firms.ts` (the math) and `src/engine/systems/firm.ts` (the year, openings, selling, family) and `src/engine/books.ts` (the statements).
- `salesOf`, `takeOf` and `splitOf` have to agree, so change margins in `firms.json`, not in code. Anything that moves the business's cash, shelves or equipment has to go in the ledger (`f.open`) or the books stop adding up.
- Never set `job.pay` for an owner. Change the business, then `sync`, or use `repay`.
- Owner events are in `events/owner.json` and use `places`, `kin` and the `firm` effect.
- Keep big ones rare with `firms.json` and check with `npx tsx sim/firms.ts 40 <kind> hard`, `steady`, `coast` or `rush`.
- Several businesses: `viewAs(life, id)` shows a life from one business and changes nothing. `withFirm(life, id, run)` runs a change on it and puts your job back. Every firm action takes `firm: id`. Never look a business loan up by name alone, use `loanOf`. Tests are in `tests/several.test.ts`.
