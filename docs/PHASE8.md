# Phase 8: a premium look, real business ownership, people you can see, a world that connects

The request, kept close to the owner's words, then the defaults picked along the way. What is true now lives in `docs/decisions`.

## How to work

- All 8 parts in order, no stop for feedback between them. After each part: tests for what changed, the full publish check, look at changed screens at phone size, publish to main, confirm the live version.
- If usage runs out, leave finished work pushed and write exactly where it stopped in `docs/NEXT.md`.
- Old saves keep working. Test one that owns a business, one with grown kids in the business, one with investors.
- Keep the quick BitLife feel. Simple on the surface, detail one tap down. Few pop-ups, only ones that matter.
- Every new number needs a real source or is marked our estimate. Check tax rules against IRS pages, but don't get bogged down.
- Don't touch car photos or military. Both are on hold.

## Part 1: the look, the spending warning, family history

**A. Look.** Replace the green everywhere with premium navy and gold, in dark and light mode.
- Settings gets Appearance: Match my phone (default), Dark, Light. Applies right away, remembered on the device, not in a life's save.
- Dark: background #0d1526, panels #182540, lines #2b3a5a, text #f5f2e9, soft text #a9b4c9, gold #ecbd52, text on gold #1a1403, good money #7fd9a8.
- Light: background #f7f4ec, panels #ffffff, lines #ddd7c8, text #14203a, soft text #5a6478, gold #e3ae3a, text on gold #1f1700, good money #1c7a4c.
- Green only for good news and money going up. Red only for bad news and danger. Never gold as small text on a light background.
- Every screen: title, setup, menus, tabs, sheets, pop-ups, charts, home and car art backgrounds, crash card, browser bar color, app install color. No green flash while loading.
- Hard-coded colors move to shared theme colors. The contrast test covers both modes.
- Premium: clean spacing, strong numbers, consistent cards, one clear main button per screen. No clutter.

**B. Spending warning.** "You would spend more than you make every year. Even living frugally would not cover it" only looks at yearly income. One shared affordability check in the engine, used everywhere the game judges if you can afford something, including the LifeLog reminder. The warning also feels bare by itself.
- Count all income: job, business, rent, investments, pension, Social Security, spouse.
- Count what is left after the purchase: cash, then investments you can sell after taxes. Retirement money only when reachable, minus any penalty. Home equity and business value are shown as wealth, not treated as cash.
- Separate the one-time price from the yearly cost it adds. Work out how many years the money lasts, compared with your age.
- Income covers it: nothing. Savings easily do: a calm line ("This costs $40,000 a year more than you make. Your savings cover that for 60+ years."). Limited time: yellow with the years. Soon: red, with when it runs out and what would fix it.
- Test: retiree with $5M cash, owner with low salary and high net worth, house rich and cash poor, new grad with loans, high earner with no savings.

**C. Family history.** Each family member's About shows degree, major, school, GPA (or high school and that GPA) and a work history like My Resume: each job, employer, title, promotions, years, why they left. Family in your business show that job and promotions too. Recorded as years happen; for people already in a save, one believable past, made once and kept. Parents, siblings, spouse, grown kids. Kids in school show grade and GPA so far.

## Part 2: more than one business

- A list instead of one. Old saves move over safely.
- "My Business" sits at the top of Career, only if you own one. With more it becomes "My Businesses" with each listed right under it: name, profit last year, a flag if it needs attention. Tapping goes straight to it.
- Same idea anywhere else people dig to reach something they already have: homes, rentals, cars, school, teams.
- A second business needs a holding company. Offer it right then: a fee, a name, one tap, one sentence ("a parent company that owns your businesses, so trouble at one is less likely to sink the others").
- Each business has its own books. The holding company has combined books with money between your own businesses taken out. Everything ties to the dollar.
- Move money between businesses through the holding company, in both sets of books. Withdraw from the company's cash reserve, like BitLife's bonus to yourself.
- Any mix. Related businesses help each other and the game shows how much (dealership plus repair shop: customers both ways, shared costs). Unrelated: small or none.
- Your time is limited. Running several yourself hurts them until you hire people. You can own one and still have a job if somebody runs it. Selling, closing or handing one on only affects that one.

## Part 3: business types and the CPA

- Starting one means picking a type. Arcade style: five cards, a tagline, meters for Protection, Taxes, Paperwork, Raising money. Simple but true.
  - General partnership: needs a partner. Cheap and easy. Taxed on the owners' returns. Every partner can lose personal savings and property over the business's debts, even ones another partner caused.
  - Limited partnership: needs a partner. At least one general partner runs it and carries full risk. Limited partners put in money, stay out of running it, usually lose only what they put in.
  - LLC: protects personal money. Alone: taxed on your return, or as an S-corp. With partners: as a partnership or an S-corp.
  - S-corp: taxed on owners' returns, reasonable salary with payroll tax, the rest avoids self-employment tax. 100 owners at most, one class of stock, most companies and funds can't own shares.
  - C-corp: pays its own tax, then owners pay again on dividends. Best for raising big money and any investor.
- No sole proprietorship. Old saves become LLCs taxed the normal way for their owners.
- It matters: taxes, payroll taxes, yearly fees and take-home change by type and the books show it. Lawsuits, injuries and unpaid debts reach personal money in a general partnership or as general partner. Personally guaranteed loans reach you anyway. Risk depends on the industry. Insurance helps. The type limits who can invest, and offers to convert. Convert later for a fee and paperwork; some trigger tax (C-corp to LLC). Cost shown first. Holding company rules follow the same logic.
- CPA wall: one plain line per type is free. Paying unlocks pros, cons, a tax estimate side by side for this business, liability risk for this industry, and a recommendation with the reason. Free for a CPA, with a line saying why. A close friend, relative or former coworker who is one gives a discount. Hire again when things change. If the business outgrows its type, the CPA may bring it up, rarely.

## Part 4: coworkers who are real people

- Every job gives about 3 to 5: a boss, peers, later people under you. Name, title, skill, personality, closeness. They have their own careers and move on, even after you leave.
- Work events use them whenever one fits. A "People I've worked with" list: where they are now, how you know them, one or two actions (catch up, ask for a referral, recruit).
- A strong contact helps with referrals, leads, interviews, customers. The guaranteed path to top jobs stays exactly as it is.
- Keep it light. Distant people fade out so saves stay small.
- Recruiting: closeness, pay, how your business does, how happy they are, how good a boss you have been. Show the reasons. Their field matters (a tax manager fits an accounting firm; at a dealership they run the books, not the sales floor). Employee or partner. Rarely, one reaches out first.

## Part 5: your people, the hierarchy

- **A.** "My people": one org chart for the whole business by level, not location: me, partners and investors, head office leaders, general managers, sales managers, salespeople, other staff. Each shows how many, average pay, how they are doing. Tap opens; tap a person for their page. Second view, By location, with manager, results and staff. The holding company shows who runs each business.
- **B.** Each of the 19 kinds has its own realistic ladder, reconciled with the game's real careers. Professional firms pick specialties where the main jobs have them (tax, audit, advisory; kinds of law; kinds of engineering).
- **C.** Each person: name, age, role, location, years, pay, performance, potential, happiness, how they got here, work history. Tags for family and former coworkers. Raise, promote, move, have a talk, let go.
- **D.** Top performers at the top. Managers recommend people with why and what happens if you wait. Approve, pick someone else, hold off. Once a year, not many pop-ups. Right promotion helps, wrong one hurts, a star passed over too long leaves. Growth needs a bench.
- **E.** Family start at a level that fits degree and experience and climb the same ladder. Promoting a kid over someone better gets noticed. Handing down stays.
- **F.** A competitor's offer is always for a real, tappable person: role, location, years, performance, what that location earns, the offer, the cost of losing them. Match, beat, promote or small share, let go. Name who could step up. The same rule for every staff event.
- **G.** Fast with hundreds of locations. Save the people who matter; make ordinary staff from the seed. Test speed and save size at 300. Lean, full and best stay as the simple control, with "Let my managers handle it". Staff pay agrees with wages in the books.

## Part 6: partners, your own money, seeing what decisions do

- **A. Partners.** Friends, family, coworkers, classmates, money-only investors. Show what they bring, want, and what you know. Agree on split, who runs it, what happens if someone wants out. They have opinions, want buyouts, divorce, retire, die, compete. Rare and meaningful. Everything follows ownership and the books show each owner's part.
- **B. Invest your own money.** Show what is left with the Part 1 check and what the money could do. In the books as owner money put in. Partners match or your share grows.
- **C. See the effect first.** Every business decision shows a normal year now next to after: sales, costs, profit, take home, risk, your hours. Same math as the year. A short "What changed this year" list in the books. Pop-ups like BitLife: one or two for the year, the rest uniform: an owner always gets one showing how the businesses did, the same for investments.

## Part 7: private equity as part of the world

- Work there: build out the current career. Find deals, study, run, sell; the bonus depends on them. The way in stays.
- Sell to them: several firms bid on a good business, clearly better than a neighbor. Price, taxes, loan, what you keep, your role after. Keep a stake for a second payday. Type and running without you move the price.
- Life after: targets, debt, growth. Hit them and the second payday is big. Miss and they can replace you.
- Start your own, earned by a private equity career or building and selling a big business. Raise, buy, put people in charge, grow, sell. Yearly fee and a share of gains. Bad deals lose money and make the next fund harder. Funds are usually limited partnerships.
- Former coworkers can join or bring deals. Real firms only in neutral ways. Light on the phone: a simple page per company.

## Part 8: one connected world

- The rule: before making a new random person or company, use one that already exists in this life if it fits. Don't make up companies. Take the invented starters out of aerospace. The rule goes in CLAUDE.md and docs/decisions.
- Connections: the firm that bids can be one you worked at or a former coworker's. A competitor who takes your manager stays in the world. Someone let go or passed over can come back. Friends, family and coworkers can be your CPA, lawyer, banker, realtor or customer. Your career helps your business and the game says why. A business you sold keeps going. The economy hits job, businesses, people and investments in the same year.
- Finish: balance (one business, three related, three unrelated, a private equity firm). Play four full lives at phone size (CPA firm with a former coworker; dealer who brings in a kid and sells to private equity; three different businesses; never owns one). Dark and light. Count business and staff pop-ups. Update guide, tips, docs, version.

## When done

A short list in plain language: what is live, what was decided, anything not finished, three things to try first.

# Defaults picked

**Part 1.** Dark is navy and gold, light is warm white with the same navy and gold. A new player gets whatever their phone is set to. The spending warning counts stocks after tax and a home or business only as a last note. People in your life get one made-up history when an old save opens, then it only grows.

**Part 2.** The parent company costs $3,000 and $1,200 a year. The business that gets most of your week is your job, and you can switch which one that is. Opening one while you have a job puts a manager in it from day one. Leaving for a job or retiring keeps any business somebody else runs, and sells the ones only you ran. Money moved between businesses is not taxed again. Related kinds add 3% to 7% each, 12% at most.

**Part 3.** A plain LLC costs nothing extra to form. Basic insurance is already in the running costs, so old businesses pay what they did. With a parent company, a claim against a partnership stops at the parent company's cash. Partners are friends or family over 21 who you are close to and who have the money. Splits are 50, 60, 75 or 90%.

**Part 4.** Closeness fades by about 5 a year apart, and one lunch a year adds 9. Coming in as a partner is 10% of the business at today's value. Events at work use the people next to you, and going through one together moves closeness.

**Part 5.** Staff counts per place were lowered for some kinds so pay looks like real pay. First jobs are often part time. A promotion bumps the weakest person in the chair above. The small share you can offer a star is 3%. Family let go remember it (closeness drops 18). Changing the crew this way replaced the old "They offered double" event.

**Part 6.** Up to three partners in a business, and you always keep at least 30% when one joins. An investor calls after the first full year. Partner numbers and what new equipment brings back are our estimates. A partner who leaves angry opens a place nearby and takes some word of mouth along. The yearly card for a business and the one for investments don't count toward the limit on pop-ups.

**Part 7.** The new owners' debt is about one year of profit and gets paid down 20% a year, smaller and faster than real deals, so a normal year stays readable. A new fund is sized from your biggest sale or your years in the business, $25 to $150 million. Deals return about 1.8 times on average, and some lose everything.

**Part 8.** The eight invented rocket companies and the 14 events that needed them are gone. Anybody at one in an old save works at SpaceX or Blue Origin now, keeps their level where that ladder allows it, and got cash for the stock at its value on paper. Suppliers in aerospace stay made up, because a real one can't be the one with the bad part. The same goes for clients in fraud stories.
