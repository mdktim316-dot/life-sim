# Decisions

These carry through every phase and **override `docs/SPEC.md`** where they differ. The newest section wins over older ones.

## Phase 5: updates, one kind of pop-up, aerospace and feedback

The request is in `docs/PHASE5.md`, word for word. Each step goes out on its own.

### Step 1: updates and pop-ups

- **Version.** The first part is `version` in `package.json`, now 0.6. The last part is the number of the publish, which GitHub counts, so it goes up by itself every time. About shows it with the date of that build. A build on a laptop says "test".
- **Finding a new version.** The game asks for `version.json` when it opens and when you come back to it, once a minute at most. If the number is different it downloads the new copy in the background, and only then shows "Update ready". Nothing about the player is sent.
- **Refresh** waits for the last save, reloads, and puts you back in the same life. The bar sits above the page, so every pop-up covers it and it can't be tapped during a choice. Nothing ever reloads by itself.
- **Pop-ups are one light card.** Off-white, near-black text, the game dimmed behind it. The strip on top is gold for a win, red for bad news, blue for a choice and green for money. Titles are 28 px or more, body text 17 px or more, small notes 15 px or more.
- **How the color is picked.** Bad news is always red. A promotion, a degree, a new car or home, a wedding or a birth is gold. Anything else that moved money is green. The rest is blue. The stamp says it in words too, so color is never the only sign.
- **The full-screen moments are the same card now**, with an OK button. They no longer close by themselves after two seconds.
- Menus that slide up are the same card, so there is only one thing to learn.

### Step 2: aerospace engineering

`docs/AERO-REVIEW.md` lists every title, pay range, specialty, problem and word with a box to tick, and starts with what we are least sure about. It is written by `npm run aero:review` from the data, and it won't write over a copy that has ticks in it.

- **Words lost in the paste.** The request had gaps after "Boeing Defense" and "Blue Origin". Defense also has L3Harris, United Launch Alliance, BAE Systems and Teledyne. New space also has Rocket Lab, Relativity, Stoke, Sierra Space, Axiom and Intuitive Machines.
- **Getting in.** Aerospace, mechanical, electrical and computer engineering majors all can. New graduates need a GPA for most employers, and hands-on work (a team, a lab, an internship or a co-op) for new space. After two years in the field nobody asks.
- **Schools.** Purdue, Georgia Tech, Michigan, Embry-Riddle and MIT are on everybody's list, whatever state they are from.
- **Co-op.** Half a year at a time with one employer. It pays, it counts as experience, and you graduate later.
- **Titles.** Each employer has its own ladder and its own pay table in `aero.json`. Lockheed has eight steps, SpaceX five. When the ladder runs out the page says so, and a higher title means another employer. Changing jobs says what your new title means next to the old one, Principal most of all.
- **No PE license** on this path. The old engineering career keeps it.
- **Judgment** is one number from 0 to 100. It grows with years, with Work Harder and with good calls, more slowly the higher it is. It moves performance a little, and it decides design reviews and first flights together with how healthy the program is.
- **A program** runs through six stages: concept, preliminary design, detailed design, build and test, first flight, in service. A failed review costs a year and leaves the program healthier. New space moves about twice as fast as defense.
- **Two ladders.** The choice comes up once, at senior level with five years in, and stays open on the aerospace page. Going to management costs a little performance. Coming back costs more, and a step if you were away four years.
- **Clearance.** Only defense asks, from the fourth step up and for managers. It takes a year, two if something on the form needs a look. Debt, credit under 620, a bankruptcy in seven years, an arrest or a lie can sink it. New debt can put it back under review. It lapses two years after you leave the work.
- **Stock.** SpaceX, Rocket Lab and Intuitive Machines stock can be sold any year. Other private companies open a window now and then. A made-up startup's stock is worth nothing or a lot, and most fold.
- **Four job-only cities:** Los Angeles, Seattle, Houston and Huntsville. You can't be born there or move there without a job, and a kid who plays on starts somewhere else.
- **Astronaut** needs a master's, a PhD or test pilot school, three years in the field and a class that is hiring, which is every four years. Then it is 5 to 14 in a hundred. The real odds are about one in a thousand.
- **Test pilot school** is for flight test engineers, three years into the test specialty.
- **Nothing goes wrong at a real company** beyond a delay, a canceled program or a failed test on a stand. Lost vehicles, skipped tests and cover-ups happen at the made-up startups and suppliers only.
- **Real words** sit under the card that uses them, three at most, and the full list is on the aerospace page under "What the words mean".

### Step 3: tester feedback

- **Send feedback** is in Settings, at the end of a life, and on any past life. You type a note, and "Everything it will say" shows the whole report before anything leaves the game.
- **The report is plain text:** the note, version, device and screen size, age, job and city, the last 10 log lines and the last 3 choices. No save file, no address, no name except what the log says about your character.
- **Share** opens the phone's own menu. If that fails it copies instead, and if copying is blocked the words are shown so they can be pressed and held. A laptop without a share menu gets one Copy button.
- **Nothing is sent by itself.** There is no address in the game and no server to send to. A test checks that the feedback code can't make a web request.
- A half-written note is still there if you close the card. It is forgotten when the game closes.
- **Saves are version 23.** A life remembers its last three choices, whatever kind of card they were on. Old saves fill them in from the log.

## Phase 4: the front of the game, school and sports

The request is in `docs/PHASE4.md`, word for word. Each step went out on its own.

### Step 1: title screen and About

- **Menu.** Continue, New life and This week's challenge are the big buttons. Best lives, Plates, Settings and About sit under them in one block of four, each with one line of its own.
- **Art check page.** The button is gone. Add `#art` to the address to open it.
- **Settings** holds import and export. The profile links to it, so there is one place for saves.
- **About** says what the game is, what makes it different, how it works in three lines, and the version. Everything we had to say before is still there under "The fine print", in plainer words. All of it lives in `src/data/guide.json`.
- The version comes from `package.json`, which is now 0.5.

### Step 2: tips

- Nine tips, about 160 words in all. One shows at a time and at most one a year, the first time the thing it is about matters. The words and ages are `tips` in `guide.json`; when each one shows is `src/ui/tips.ts`.
- **Never in the way.** A tip sits between the log and the buttons, so it covers nothing and everything still works. Opening the thing it points at, or just tapping Age, counts as read.
- **On** for somebody with no save and no past life. **Off** for everybody else, until they turn it on.
- The switch is on the main menu and in Settings. "Show tips again" starts them over. What you have read is kept on the device, next to the saves.
- Tapping the log to hurry a year along used to stop it from scrolling to the newest line. It scrolls now.

### Step 3: the record book

- **Best lives** is a page of its own. Seven all-time records on top, then a card for every finished life. Tap a record or a card to open that life. Coming back lands on the same card.
- **Sort** by score, net worth, peak net worth, age, happiness, kids, cars, homes, top salary or newest. Tap again to flip it. If you sort by something the card does not show, it gets added to the card. **Filter** by career field (the one with the most years), family (once two lives share one) and stars.
- **Happiest** is the average over the whole life, not the last year. **Biggest business** is the best year of sales. Businesses closed before Phase 4A never kept that number, so they do not count.
- **A number a life never kept shows a dash** and sorts last both ways. We never fill one in. Lives from before today have no date, so they are last under Newest.
- **Deleting** a life asks first and is only offered behind Edit, or at the bottom of the life. The plates and challenges it earned stay, since the game promises they do.
- Stars and end dates are stored next to the life, not in it, so old and new saves both work and the save version did not change.
- With 200 lives the page opens in about a twentieth of a second.

### Step 4: high school and college

- School is a hub: grade, GPA, popularity and free hours on top, then what I'm part of, then one next step (never a list). How hard I work and the tutor stay on the page. Everything else is one tap away in a row: popularity, clubs, SAT, after high school, major, internship, roommate, paying for it.
- Popularity runs 0 to 100 and counts from middle school through a four-year college. Every year it moves 45% of the way toward what looks, crowd, club, friends, mood and reputation add up to, and the page shows each of those. A new school mostly starts it over (30% follows you).
- It matters: it moves happiness every year, brings friends when high and stress when very low, opens the popular table (60), student government (45) and greek life (40), adds to your network in college, and decides which school moments you get.
- Who you sit with is a free choice with a price. The honors kids help grades, the kids behind the gym hurt them, the popular table asks for popularity first, and a quiet corner costs popularity and lowers stress. You drift away from a crowd you no longer qualify for.
- School moments are drawn on their own (62% of school years), so homecoming and prom never crowd out the rest of growing up, and a year still never brings more than two new cards. Each life gets its own share of them.
- Prom and homecoming are about friends, a group, helping run it or staying home. No romance before 18.
- A four-year college now always means a dorm, unless you own a home, because the price already covered a room. That is what gives you a roommate. Community college keeps you where you live.
- Professors know you 0 to 100. A full 100 adds 0.12 to your GPA, and 60 at graduation gets a strong letter and 9 points of network.

### Step 5: school teams, recruiting and college ball

- Boys can try out for football or basketball, girls for basketball. The generic school team is gone. Anyone who was on it in an old save is now on one of these two, with the skill those years would have built.
- **One scale.** Skill runs 0 to 100 from middle school to the pros, so a 55 stars in high school and sits at a powerhouse. Every year it moves 55% of the way toward what your work, natural talent and extras add up to. Age decides how much of that has arrived (30% at 11, 81% at 18, all of it at 24).
- **Effort is the big part.** The gap between coasting and practicing harder is 36 points, and each extra (weight room, film, camp) is 3.5. The whole range of talent, from none to the most there is, is worth 20.
- **Athletic** is 40% natural talent (set at birth, worked out from the seed and never stored), 25% health and 35% training, then age. It decides tryouts. It sits on the profile and the team page.
- Tryouts are once a year. Meet every line and you are on the team. Close calls show the odds. Miss, and you can train on your own and come back. Middle school players keep their spot in high school if they meet the high school bar.
- You need a 1.5 GPA in middle school, a 2.0 in high school and junior college, and 1.8 rising to 2.0 in college. Under it you sit the season and scouts hold it against you.
- **Roles** go bench, rotation, starter, captain, star. The bars are on the page. Captain also needs 50 discipline, because teammates vote.
- Playing on a team and joining a club can both happen. The hours add up, and team years count as club years for college applications.
- **Injuries** are the only bad luck: about 1 in 6 football seasons and 1 in 8 in basketball at a normal pace, more if you practice harder or your health is poor. The serious ones wait until 16. None of them ends a career in school.
- **Stars** are what your skill projects to once you are grown, plus your role and camp. They move once a year and the log says why. Offers open at 16. A powerhouse pays in full at four stars, a power conference at three, a mid-major at two. Below that it is partial scholarships and walk-on spots.
- An offer shows the deal, playing time if you keep working the way you do now, the coach, how good the school is and what it costs. You can commit at 16, change your mind, and you sign at graduation. If your stars fall far enough, the school stops calling.
- **College:** five tiers from Division II to powerhouses, 99 real schools. How strong each team is is our own read, not a ranking. Coaches are made up. Each one develops players, wins now, or keeps it fun.
- The transfer portal goes by how you play now. Credits come with you, and you start over on the depth chart. Junior college players can move up the same way.
- **Eligibility** follows the model Division I adopted in June 2026: five years, with the clock starting at 19 or when you enroll. You can come back for another season after your credits are done if you have one left.
- Name-and-likeness money is taxed like any other pay. The team page shows a projected pick, where you rank at your position and the first year you can enter the draft (NFL at 21, NBA at 19, WNBA at 22). Entering it comes with step 6.
- Quitting a team ends the scholarship that year, and the bill goes back to normal.
- Save version 20.

### Step 6: pro athlete

- **Special Careers is open for Pro athlete.** The others still say Later. The page shows the whole road from any age: a school team, college ball, the league's age rule and the skill a roster spot takes.
- **Leagues.** Men play in the NFL or the NBA, women in the WNBA. Women can also play overseas, and a WNBA player can add a winter season. All 32, 30 and 15 teams are real. Coaches and teammates are made up.
- **Who can enter the draft:** 21 for the NFL, 19 for the NBA, 22 for the WNBA, with a college season in the last year. The page says where teams have you, and you can stay in school instead if you have seasons left. Entering ends school. The credits stay.
- **Draft night** is three screens: where they have you, the wait, then the pick, the team and the contract. The pick can land a little before or after the projection. Undrafted players see who called: a camp, a practice squad or the G League, a team overseas, or a year of training and waiting.
- **The same 0 to 100 skill scale as school.** A roster takes 73 in the NFL and 77 in the NBA and WNBA. Starting takes 85 or 87, being a star takes 93. Meet a bar and the spot is yours. Teams cut players who fall under the roster bar.
- **Work gets you there and talent decides how far.** Everybody who practices harder every year from middle school ends up on a roster. Someone with almost no natural talent used to stall a point or two under the NBA bar, so hard practice now makes up part of what they are missing. It gives nothing to anyone with talent of 40 or more. Natural talent past 50 counts for more among pros than it did in school, and that is what separates a backup from a star.
- **Every year** you set how hard you train and pick two things for the offseason: skills coach, film, taking care of your body, time with teammates, rest or fans. Playing through injuries is a switch.
- **Age.** Skill peaks and then slips, sooner for running backs, later for quarterbacks and kickers. Wear from hard training and injuries brings it on: every 25 points ages you a year. Injuries cost games and wear. One can only end a career after eight seasons or at 31.
- **Contracts** use the real rookie scale, league minimums, agent fee limits and the most a team can pay one player, with sources in `pros.json`. Football guarantees part of a deal and can cut you. Basketball guarantees all of it. What a player is worth on the open market is our own curve fitted to published contracts.
- First-round picks who start in the NFL get the fifth-year option. You can ask for a trade once per deal. Trades also just happen.
- **Pros keep the city they live in.** Taxes follow home, not the team. It keeps houses, families and schools in one place.
- **The money.** How you live (like a rookie, well, like a star) turns pay into habits, and habits stay when the pay stops. They fall 18% a year on their own, or 75% at once if you cut back. Family help is a yearly amount that goes on until you say it has to stop. The page always says how many years your savings would last if the pay stopped today.
- **Who looks after it:** nobody, a planner you pay, or a friend of the family whose fund always goes up on paper and is gone within seven years. That friend and every other crook works for a made-up company.
- **Going broke** happens when savings run out with the good life still running. In our test, players who lived like a star with the friend's fund went broke about half the time, usually four to eight years after they stopped. Players who lived modestly with a planner never did. A published study found about 16% of NFL players filed for bankruptcy within twelve years of stopping.
- **Awards, titles and the Hall of Fame.** Points for starting, starring, awards and titles add up to 60 for the Hall. The vote comes five years after you stop in the NFL and three in basketball.
- **After playing:** finish the degree, coach, broadcast, work in a front office or start a business. Coaching jobs count years coaching, not years playing. The top seats (head coach, lead analyst, general manager) open rarely.
- Pros can't hold another job, change careers or go back to school until they stop.
- 26 events only happen to pros and people who used to be. Gambling, doping and fund stories never name a real team.
- Check it with `npx tsx sim/pros.ts 24 60 football` (or `men`, `women`).
- Save version 21.

### Step 7: events and checks

- **73 new events.** 38 for school teams, recruiting and college ball, 12 for pros and people who used to be, 11 for school life, and three stories of four parts each. The 26 pro events from step 6 are on top of that.
- **Three stories.** "The other one" is a rival from high school who keeps turning up for twenty years. "The man with the keys" opens the gym at 5:30 for a middle schooler. "Section 112" is a kid who writes to a pro. Each follows you after the playing stops, and none of them depends on a choice you did not make.
- **Being on a team brings its own year.** A team moment has a 55% chance each year on a team and is drawn before school moments, so a year has one or the other. The rest of life never competes with either.
- **Eight sports plates:** four seasons of high school ball, a full scholarship, getting drafted, making it undrafted, a pro title, the Hall of Fame, keeping your money, and coming back as a head coach. 56 plates in all. Lives already finished earn them too, except the scholarship, which the game did not write down before.
- **Two sports challenges:** make a roster from nothing without going broke, and win a title with a degree. 20 in all.
- **The report** is `sim/SPORTS.md`, 1,260 lives. The casual player never turned pro. Everybody maxed out did, and so did every hard worker. 7 to 18% of them were ever a star. Nobody careful went broke, and neither did anyone who left the settings alone. Of the ones who lived like a star with a friend holding the money, 36% did in football and just over half in basketball.
- **A price on a choice is now really paid.** Some event choices showed a price, checked you could afford it and never took the money. It was about 50 of them, mostly in family events, long stories and the pro events. The engine now takes the price on the button unless the outcome says its own amount, and a test covers every priced choice. A few loans that got paid back were also giving money instead of costing a little.
- The report does not follow the money past five years after the last game, because a bot that works hard in coaching for twenty years can get rich a second time.

## Phase 4A: owning a business

The request: income from your own business should have no cap, more locations should push it higher, and seven, eight and nine figures should stay rare. Also hiring, expansion, handing it to your kids, and a car dealership. It should be realistic, fun and simple.

- **Two numbers, not one.** Sales are what customers pay. Take-home is what is left for you. Your pay always comes from the business itself: what one place makes, how many places, word of mouth, how you staff it and who runs it. Events, luck and the economy move one of those.
- **No ceiling.** Every place you add pays more, at any size. The last step on each business ladder says "and up". What makes a big one rare is the price of the next place, one opening at a time until you are bigger, a year or two for each new place to settle in (one more for a dealership, since the factory has to sign off), word of mouth that gets harder to keep, places that close, and now and then a year that takes back a fifth to a half of a chain.
- **Opening another place** has a checklist, like every job. Meet it and it always works. It asks for word of mouth of 58, your performance, the money (your cash plus what you saved in the business), somebody to run it past 3 places, and a head office past 12. Pay in full or put 30% down. All business borrowing is one loan.
- **Catching on.** From three places up, a business people love has up to a 3% chance a year of catching on. For four years it can open four times as many. That is where most of the giants come from.
- **Your title follows its size**: 1, 3, 8 and 14 places, then a national name at 40. It is a promotion the first time only.
- **Three simple settings:** your people (lean, full, the best), who runs it (you, a manager, a head office) and profits (take it home, save some, save most). Saved money pays for the next place, gets the business through a year that would have closed it, and can come out any time with 25% to taxes.
- **Family.** A grown child who is close to you, finished with school and better paid here than where they are can come to work for you. A dental office, a vet hospital, a law practice, a CPA firm and an electrical shop take the license first. After three years there, and from your age 50, you can hand it over, loan and all. They send you 20% of what it makes each year. From 55 that is also your retirement. Your child then runs it on their own: it can grow, shrink or close, and it counts in their net worth.
- **If you die first**, the child who has worked there longest keeps the business and the rest of the family splits everything else. If nobody works there, a grown child you play next can keep it by buying out the others, on a loan if the business can carry one, or let it be sold. This replaces the older rule that a business is always sold.
- **Car dealership.** It was already in the game but hard to reach and easy to miss. Now there is a used car lot that opens for $45,000, and the years you run it count toward a dealership. Start a Business is sorted into shelves, with Cars first.
- Fifteen events only happen to owners. Three plates and two challenges are about owning something. A business you inherited only counts once you have made it half again as big.
- How often it happens: run `npx tsx sim/firms.ts 40 all hard`, and see Businesses in `sim/REPORT.md`. In a test that opens at 30 with the money in hand and plays every year right until 66, small shops pass $10 million in yearly sales anywhere from 1 time in 10 (cleaning) to 3 in 4 (used cars), and almost never $100 million. A dealership opened at 30 usually passes $100 million by then, since one sells about $9.6 million a year. Opened at 45, about 1 in 20 does. Someone who works at a normal pace ends up with one to five places. The sales, price and staff of each kind of business are our estimates and are listed in `NEEDS_CHECKING.md`.
- Save version 18. An old business gets the size its title says and keeps about the same pay.

## Recruiter transfers

- A recruiter can move a current chief to the same level in the same medical specialty at another hospital. First-time chiefs still need a promotion. Checks for contracts, training and industry bars stay in place. Only ready openings appear on the recruiter screen. A new Better pay search with a current job requires a different employer and a real raise.

## Stress and early death

- Adult players with stress above 63 get a decision card when health falls to 40, then a critical warning at 20. Recovery to 50 resets the warnings. Players can choose rest, switch from rest to exercise, ease off high effort and rest, or keep their routine. These change the normal settings until the player changes them again.
- Warning years cap mortality at the ordinary age-based risk so the player has a chance to respond. Other years use the existing continuous health curve even at zero health. The old 60-fold spike at health 1 after age 40 could turn a series of hard years into an abrupt end.
- Annual stress damage is 0.022 per point over 63. A burnout costs 1.5 health. Comfortable and lavish households without a credit card balance absorb up to 0.35 of the annual stress damage. This cannot create a health gain. Pay, bills and the underlying age tables stay the same.

## Household work and payout cards

- Results show the amount gained or lost alongside the old and new balances. Gigs show earnings and expenses separately. The successful book and film outcome assigns three quarters of the existing payout to book sales and the rest to film rights. This split is a storytelling choice. The total stays the same.
- Amounts on pop-ups are signed so color alone never has to signal a gain or loss.
- Employed spouses can get raises of 1.5–4.5% within their current pay band. The yearly chance drops from 62% to 22% in a recession. Promotions still follow the existing career rules. Both make the news.
- Working couples with a child under five can talk about staying home. Listening builds closeness and looking at numbers lowers stress. Both show the bank screen's annual budget with and without that paycheck. Defer once, split pickups, or take a year or until kindergarten at home. Returning to the same job and salary is guaranteed for simplicity.
- From year two with the same part-time employer, each year has a 35% chance of a 25-cent hourly raise, capped at $1.50 extra. Changing hours preserves progress. Leaving resets it. Eligible adults with discipline of 60 or more have a 4% chance in a free year of an offer near the top of a related entry pay band. Qualifications still apply. The offer compares gross pay across both jobs and replaces both only on acceptance.
- Save v16 adds optional leave and part-time progress. Older saves start tracking tenure on the next working year because there is no reliable start date.

## Grandkids and in-laws

- Sons-in-law and daughters-in-law are people now, with an age, a personality, a job and pay. They sit under the kids on the People screen with every grandchild, family by family. You can spend time with them, call them and give them gifts. Before this only their names were kept, and grandkids past the sixth were left out.
- Older saves get the people their names stood for. Ages, jobs and personalities that were never recorded are filled in once and stay the same after that.
- **Work and money** on a grown child, their husband or wife, a grown grandchild or a sibling shows pay, net worth, savings and debts. Net worth is an estimate from pay, years of work, saving habits and known student loans. It is the same number that person starts with if you play on as them. A spouse shares your account, and parents keep theirs private.
- Playing on as a married child keeps the real husband or wife: same name, age, job, pay and savings.
- Kids marry the opposite gender, the same rule the player has, because any of them can be the next life. Marriages already in a save stay as they are.
- If a son-in-law or daughter-in-law dies, your child can marry again.
- The net worth page starts with total assets and total debts.
- Save version 17.

## Continue as your kid

- Every living child is playable, even after 60. The earlier limit of 60 still applies to grandchildren. Stop here goes to the main menu. Past lives let you come back and pick another branch.
- The child keeps the five stats the parent saw, their personality, schooling, work, family and personal savings. The game still estimates details it never tracked, including working savings and years on a job. New saves remember the job a child retired from. Older saves use the retirement status shown on the People screen and estimate any missing history.
- A minor starts in the right grade with the surviving parent or an aunt. The aunt is the existing guardian in the log and on the profile. She has no separate relationship meter. An unused college fund goes to the child's trust, or their bank account at 18 and up. Later inheritances received as a minor also wait until 18. The trust moves with the market and opens with a news card.
- Profile → My will previews the split today. Pick 0%, 25%, 50%, 75% or 100% for the spouse. The default stays at half. The children split the rest equally. A deceased child's children share that branch. With only a spouse or only children, that group gets everything. Otherwise surviving parents and siblings split it. Odd dollars go to earlier branches in family order.
- Debts come out first. Nobody inherits a shortfall. A business is sold at the value already used in net worth, so the heir keeps their own career. Retirement accounts and other assets count toward the proceeds. Adults can keep their share of brokerage investments with a fresh cost basis instead of taking cash. This uses the same one-item choice as a paid-off car from age 16 or the paid-off family home when no spouse remains. The kept value comes out of the share.
- The family tree follows the lives you played. Each new entry carries the life ID, final net worth and first earned plate alongside the existing age, name and best job. There are no character portraits. Past lives use the founder's name. Richest compares final net worth, and longest-lived compares age at death across the family's finished lives on this device. Old entries without IDs use name, age and score to find a saved life. Missing amounts stay unknown.
- Sixteen events require a continued life. Childhood closeness is remembered before adulthood, with current closeness as the fallback for old saves. A close bond can bring advice back. A distant one can bring resentment. Easygoing parenting combined with low discipline opens spending temptations. Other stories depend on siblings and the family home.
- Save version 15 gives older lives the original 50% will. Existing endings stay on file. The extra family details are optional so an old continuation still opens.

## Phase 3 (this wins over everything below)

The full request is in `docs/PHASE3.md`. These are the defaults chosen while building it.

### Where you live

- Parents have a style that is set for the whole life: strict, firm, easy or open. Each has an age when they start to mean it. Being close, being in school, working, paying rent and helping out all push it later. Being home with no job or school pulls it closer. About one in ten never ask.
- It always goes in order: sometimes rent first, then a talk, then a date, then the boxes by the door. You are never put out in the middle of a degree.
- Apartments are a yearly list of eight per city. Neighborhood names are made up and each city keeps the same six for a whole life. Rent, block, commute, building, landlord and roommates are all real numbers behind the listing. The listing shows block, commute and building, and only hints at the landlord and the roommates.
- Moving in takes the first month and a deposit. Decent landlords give the deposit back. Bad ones keep it.
- Rent is now the place you picked. Lifestyle no longer changes it.
- A long commute costs free hours, adds stress, lowers performance a little and wears on whoever you live with. A rough block adds stress and makes car theft several times likelier. A bad building costs health.
- Two years behind on rent is an eviction. If your parents are close enough they take you in for two years. Otherwise you pick between a room you can pay for, a friend's couch, your car or a shelter.
- Homelessness is serious, not a joke and not a dead end. It hits health, mood, stress, work and the people you know. Ways back: saving a deposit, a housing program that pays it, a friend, family, starting school, or a job in another city.
- Homes you own have a block and a commute too, shown on the listing.

### Specialties

- 101 specialties across accounting, banking, funds, law, medicine, tech, nursing, engineering, police, military and trades. Each one has its own pay, hours, stress, requirements and jobs it leads to, and at least two decisions of its own. They live in `src/data/tracks.json`, under Specialty in My Job.
- The game asks what you want to be known for once you have the years. It asks twice at most. The Specialty page is always there.
- The first two years in a specialty are free to change. After that a move costs performance and the time you had toward the next promotion. After five years it costs a level. A close neighbor (state tax to international tax) costs less, and going back to something you know is quick.
- A specialty that pays more starts at 40% of the difference and gets there over two years.
- Doctors keep the five base specialties. A fellowship on top takes one to three years at about $85,000, then pays more, or trades pay for a calmer week.
- Tax, audit and advisory are three sides of one firm. Moving across costs nothing in the first few years and one step back later. Advisory is a new career.
- Hedge funds and corporate security are new careers, because deals, forensic work, police and military needed somewhere real to go next.
- Years in the right specialty can open a job that normally asks for more. The job's checklist shows it.
- The fraud examiner certificate (CFE) and the IT audit certificate (CISA) only show up for people in those specialties.
- The very top seats in banking, funds and tech now ask for more years of hard work and a reputation, and open less often. Somebody who always works hard still gets there about 85 to 95 times out of 100.
- Pressure to do something wrong comes from made-up clients, never from a real firm.

### Old choices come back

- `src/data/habits.json` lists things you can keep doing for years, such as skipping car service, never seeing a doctor or always working late. The game remembers the year each one started.
- Events can have a `cause`. The card, the pop-up and the log then say it: "Because I stopped servicing the car at 31". Car repairs, car theft and evictions say it too.
- `lives` on an event is the share of lives it can happen in, so the big ones do not find everybody.

### Every tap gets an answer

- A **decision** (loan, job, school, raise, exam, investment, sale, date, event choice) answers with a pop-up: a stamp, what happened, what changed, what was missing if it was a no, and why. Done closes every menu and goes back to the log. A no also has Keep looking, which goes back to the list you were shopping from.
- A **setting** that carries over (effort, study, savings rate, upkeep, insurance) shows one line at the bottom saying what it is set to and where that takes you. It never kicks you out.
- Inspecting and negotiating are part of shopping, so the main button there is Back to the listing.
- You can always press Apply for a loan. The sheet hints when the answer is likely no, and a no goes in the log. Being short on cash still grays the button, since there is nothing to apply for.
- The pop-up is worked out from the life before and after (`src/engine/result.ts`), with the words in `src/data/results.json`. Nothing about it is saved.
- `tests/results.test.ts` presses every kind of button and fails if one ends without an answer or without a line in the log.

### The log tells the year

- Ageing up tells the new year one line at a time, biggest news first, and the page follows it down. The heading never scrolls off while it is being told. A tap anywhere shows the rest at once. Decisions wait until the year has been told.
- Promotions, births and net worth marks stop the telling for a moment when their line lands. If you skip ahead they stay in the log and don't pop up.
- What you do or decide after that goes at the end, in the order you did it. New lines glow for a moment.
- Cash, net worth and the four bars roll to their new numbers, with a small +3 or -2 next to each bar. They wait until you are back on the main screen, so you see them move.
- Phones set to reduce motion get everything at once.

### Money

- **Free cash left** is one number from one place (`src/engine/systems/budget.ts`), and the year itself runs on the same math (`flows` and `spread` in `money.ts`). With no bonus and no repairs, it is exactly what lands in the bank. Tests check that.
- It is a yearly number. Total cash is what is in the bank today. The invest screen shows both: Invest once moves cash, Every year sets aside free cash.
- Mortgage payments sit under Housing, health insurance and impulse buys under Living costs. Tap "What is in each number" for the split.
- Impulse buys used to be a share of whatever was left at the end, and automatic saving dodged them. Now they are a smaller share taken before saving, so a dollar set aside is exactly a dollar less free cash. Better discipline still shrinks them.
- Lifestyle now costs something in school too. Room and board covers a normal life, frugal gives some back and anything above normal is yours to pay.
- The car and home sheets run the real purchase on a copy of your life, so the free cash they show is the free cash you get.
- A cushion is under one month of bills (none), under three (thin) or three and up (fine).
- The yearly investing slider moved from a percent of pay to dollars out of free cash.

### Nothing repeats

- An event can start once in a life. The old `repeat` gap is gone. Only the planned next part of something may come back to it.
- `topic` groups events that are the same kind of trouble (stress, no money, car trouble, a quiet year, retirement, busy season and more). Each topic has at least 8 versions with their own choices, and the data check fails if one drops below that. After one shows up, the topic rests for a few years (`events.gap` in `normal.json`).
- Burning out for three years used to print the same line every time. Now it always brings a card you have not read, and says why it came.
- The phone keeps the last 1,200 events you saw across lives. An event from your last life is about 30 times less likely to come up, and one from long ago less than half as likely.
- Lines for things you do every year (calling a parent, the gym, a raise, a recession) come from lists. A life uses all of them once before it says one twice.
- There were only 52 first names for partners and friends, so the same person kept turning up. There are 240 now, and 147 last names.
- **16 long stories**, 12 of them new, across money, work, family, friends, cars and housing. Each has 3 to 13 endings, and a life gets up to 5 of them, new ones first.
- An event that could cost you your job waits until a doctor in training is done. A card can never undo "pick doctor, study hard, become one".
- `npm run repeats` plays 100 lives (10 players, 10 lives each) and writes `sim/REPEATS.md`.

## Phase 2 (this wins over everything below)

The full request is in `docs/PHASE2.md`. The goal is BitLife's speed on the surface with our depth one tap down. These are the defaults chosen while building it.

### Main screen

- Name, age, job or school, and city on the left. Cash on the right with net worth under it. The name opens Profile and the cash opens Assets.
- The log runs oldest to newest, the way a story does. Ageing up shows the whole new year at the bottom, or starts at its heading when it is a long one.
- The band above the bottom row is as tall as the part of the + button that sticks out, so the log always ends above the button.
- Up to two reminders ("College applications are open") sit at the end of the log instead of floating over it.
- The four stat bars stack on normal phones and go two by two on very short ones (under 640 px tall).
- Every page has an X that goes straight back to the main screen, plus a back arrow once you are more than one page deep.
- The old Money page is now Bank, Investments, Loans, Net worth and Goals under Assets. The full yearly budget is behind a Details tap on Net worth.
- Activities holds Shopping, Mind and Body, Fun, Home and city, and Give back. Fun is new and has its own list.

### Career menu and quick play

- The rows never move. Something you can't use yet is grayed with the reason ("From 14") instead of hidden, so your thumb learns the list.
- **Jobs** has 13 to 20 openings a year from age 16. Every kind of job you qualify for is always there, then close ones, then a spread you can't get yet. Students see them all grayed until they finish or leave.
- Applying is two taps: the row, then Apply. The filters stay how you left them.
- **Career Ladders** is a separate row with every career by field, open from birth. Every rung shows title, pay, years and rules.
- **Part-time jobs** are 19 named jobs by the hour, on top of school or a full-time job. Two sizes, 10 or 20 hours. A full-time job ends the part-time one, and you can take one again after.
- **Gigs** can each be done once a year if you have the free hours, from age 6.
- **Recruiter** takes one call a year after two years of full-time work. You say whether you want pay, a bigger job, better hours or a new city, and they only bring jobs you would get. It does not use up an application.
- **Military** and the electrician apprenticeship start straight from their own page.
- Special careers (acting, music, content, writing, politics) are marked as coming later. Pro athlete opened in Phase 4. So are the schools whose careers come with step 6.
- Big moments (promotion, new license, graduation, car, home, net worth milestones from $100k) stop for about two seconds and go away on a tap. At most three in a row. They hold still for anyone with reduced motion on.
- **Pace.** Fewer decisions a year than before. By our own estimate (reading at four words a second plus taps), the middle life takes about 23 minutes and a year with no decision takes about 4 seconds. This is an estimate, not a stopwatch.

### Only what applies to you

- `src/engine/paths.ts` decides which path a life is on. Screens ask it before showing anything that belongs to one career.
- **Medicine** starts from one line in the Education menu: Medical school, "I want to be a doctor", from age 14. After that My School shows the MCAT, the medical schools and the road ahead. "I changed my mind" hides it again and keeps your classes and score. Picking it after college still costs $6,000 for the science classes.
- **CPA** shows with an accounting job, an accounting degree and no other job, or once you have started the exams. Anyone else who could sit for it finds it on the accounting ladder.
- Medical schools and the accounting master's are left out of the general school list until you are on that path. The Education menu always has them.
- Major and internship are one line each in My School, with the choices behind a tap. Grades, stress and free time numbers moved behind Details.

### Yearly recap

- Every line the year brings has a rank: 1 life changes, 2 work, 3 pay, 4 big money, 5 the rest. The log shows them in that order. Things you do yourself after that stay in the order you did them.
- Every pay change is written in one place (`payLine` in `actions.ts`), so a raise, a cut, a promotion, a new job and an event that changes your pay all get the same line. Your own business gets a line for a slow, steady or big year instead.
- The engine still writes "you". `src/engine/voice.ts` turns the log into "I" when it is shown, so old saves read the same way. Words inside quotation marks are left alone. Decision cards and buttons still say "you".
- One line per thing. A line with more to it says More and opens on a tap. After a choice, a card shows what came of it and what changed, and the log keeps the headline.
- An investment year makes the news at +14% or better, or -7% or worse, once you have $3,000 invested. Home prices make it at +7.5% or -5.5%.
- Choices turn green when everything about them went your way and red when nothing did.
- Pop-ups now also cover births. Weddings are drawn and wait for step 9.

### Top jobs take real effort

- Two visible things now stand between the middle and the top of every ladder: a higher performance bar and **years of Work Harder** (`hard` in `jobs.json`, counted in `life.career.hard`). Accounting, banking and corporate finance count for each other. Manager needs none, senior manager 3, director 5, partner 8, and the other ladders follow the same shape.
- The last rung of each ladder is a **seat** that somebody else hands out. Once you meet everything you have a 40% to 50% chance each year, shown before you ask. After three misses that employer is done with you, and the same job somewhere else starts you over. Three tries come to about 85%, which is the 10% to 15% of luck asked for. Everything below the top is still guaranteed once you meet it.
- Steady work reaches the middle and stops: manager, senior teacher, sergeant, attending. Coasting stops a step or two earlier.
- Hard work costs stress, happiness and closeness to people through the effort setting, and long weeks also shrink what your free time does for you (down to half). Money fields with 70 hour weeks feel it most.
- `sim/REPORT.md` has a table called "Who reaches the top" with hard workers, steady workers and coasters side by side.
- Saves moved to version 4. An older save guesses its years of hard work from its latest performance.

### Real names

- Companies, schools, hospitals, stores and dealers use their real names. No logos, no real people. The About sheet says the game is fiction and is not affiliated with anyone in it.
- Fraud, crime, malpractice, lawsuits and scandals only ever happen at made-up places: `{fictional}`, `{client}` and `{fictionalHospital}`. The data check fails if one of those names is also a real one. The fake vendor story now happens at a client, so your real employer has no part in it.
- For the same reason, only private sellers hide a car's accidents now. A named dealer tells you what it knows. The inspection still finds worn parts anywhere.
- `src/data/colleges.json` has the main public universities in all 50 states, two or three each, with what each is known for. Indiana University is known for business and Purdue for engineering. Studying what your school is known for adds 2 points of network a year and 3% to early pay.
- Public schools come in three tiers: 3.00 GPA and 1080 SAT, 3.35 and 1220, 3.75 and 1370. Every state you can live in has at least one from the first tier.
- In-state prices apply where you live now, and where you grew up until you turn 25.
- Your list outside your state always has one public school from each tier, three private ones and three elite ones.
- Employers lean local: Eli Lilly and IU Health in Indianapolis, Northwestern Memorial in Chicago, and so on. Some names sit in our own simplified groups, so a pay range is for the kind of company, not that company.
- Part-time jobs and gigs name real places too.
- Saves moved to version 5. Old parody names are swapped for the real ones, in past lives as well (`src/data/oldnames.json`).

### Step 6: more careers (defaults chosen while building)

- **21 new career ladders and 16 kinds of business.** Law is four ladders (big law, a regular firm, prosecutor, company lawyer). Tech is three (software, management, IT). Nursing has its own nurse practitioner ladder. Dentist, pharmacist, veterinarian, airline pilot, police, firefighter, sales, real estate agent, chef, engineer and management consulting have one each. Every one has visible requirements and a top seat, with the same rules as step 4.
- **You choose the school, then the game shows it.** Law, business, dental, pharmacy, veterinary, nursing, flight and culinary school are one line each in Education until you tap "I want to be a lawyer". Only then does My School show the LSAT, the schools and the road ahead. "I changed my mind" takes it all away again.
- **Three schools per program:** the public one your state has (cheapest), a private one and a famous one.
- **License exams work like the CPA, but on their own.** You sit for the bar, the nursing exam or the boards the day you graduate. Grades, smarts and earlier tries set the score, and the score and the line you need are on screen the whole time. Miss it and you retake it every year. Engineers sit for the PE after three years of work.
- **Nursing, flight and culinary school do not need college.** Two-year nurses top out as charge nurse. The manager jobs ask for a bachelor's degree.
- **Pilots move employers as they move up:** flight school, regional airline, major airline. Airlines retire pilots at 65, which is the real rule.
- **Police and firefighters** have age limits, a health bar and need a clean record. The pension follows years of service.
- **Businesses are not job openings.** They have their own screen, Start a Business, with what it costs to open, a normal year, how big it can get and how often they close. Half of the money can come from a loan.
- **A business is worth something.** A buyer pays a multiple of a normal year once it has three years behind it. That value counts in net worth and in Assets. Selling pays the bank first, and about 20% goes to taxes and fees.
- **Businesses can fail.** Slow years, coasting and recessions raise the odds. You lose the business and keep the loan. Nobody can fire you.
- **The business is named after you** ("{last} Fitness", "The Law Office of {first} {last}"), so no real company is ever shown failing.
- **Openings put what you trained for first,** so a new teacher always sees teaching jobs even with this many careers.
- **The balance report** now plays 24 plans. The newer ones and the easygoing ones get fewer lives each, so it finishes in a few minutes.

## Phase 3: news you cannot miss, and who you can be

- **News cards.** The owner lost a car and only the log said so. Now 37 kinds of news stop the year with a card that waits for a tap: a stolen, totaled, scrapped or repossessed car, a crash, a new relationship, a breakup, a divorce, moving in together, a death, an inheritance, a layoff or firing, an eviction, a foreclosure, exam results, a kid's graduation or wedding, a grandchild, a met goal and more. They average about one every three and a half years.
- Tapping ahead no longer skips anything. The rest of the year appears at once, and each card still gets its turn. A card ignores taps for its first half second, because the Age button sits under it.
- A friend you had drifted away from is still only a line in the log.
- **Gender.** The owner asked to remove the nonbinary option and same-gender dating. New lives are female or male, everyone the game makes up is one or the other, and a player only meets the opposite gender. The setting for who you want to meet is gone.
- Saves from before this keep every person as they were, relationships included. Starting "same setup" from an old nonbinary life picks female or male.
- Left alone: a sibling, friend or grown kid can still marry someone of the same gender now and then, since that is not the player dating.

## Phase 3: reasons to play another life

The owner asked for the pull that keeps people in games like BitLife, without the parts that annoy them.

- What the research says works: things to collect that last longer than one life (BitLife's ribbons), a themed challenge that changes every week, passing the family on, sessions of a few minutes, a result people like to compare, and goals that are nearly in reach. What players complain about is ads and paywalls.
- **Plates.** 45 vanity plates, earned for how a whole life turned out. They are kept across lives, and lives that are already finished earn them too. Every plate says what it takes. The end screen shows what is new and the two you came closest to.
- **Playing on after you die.** The end screen offers every living child and grandchild up to 60, so there is a real stretch of life left. They start at the age, job, pay, schooling, student debt, marriage and kids the last life gave them, in the same city and the same economy. Savings, a car, credit and past raises are filled in from their pay, years of work and habits, since the last life never tracked those (`heirs.json`, our own numbers).
- **What they inherit.** Half to a spouse and the rest split between the kids, as the end screen already said. The share of a child who died first now goes to that child's own kids. Someone under 18 gets theirs from a trust at 18. One thing can be kept in place of money: a car, or the house if no spouse lives in it. A grandchild with no share can be left a car worth up to a quarter of the estate.
- **Playing on and plates.** Money you were left, licenses and top jobs you started with do not count toward a plate. The score does count all your money, the same way being born rich already does. Two plates ask for a third and a fifth generation. Playing on never carries a challenge.
- **Playing on and home prices.** The economy carries over, but home prices drop back to where a life of that age would normally find them. Without that, every generation would start with houses further out of reach.
- **Challenges.** 16 of them, one picked each week. Everyone who starts it that week is born to the same family. The others are always open.
- **Share.** Copies or sends a few words about a life. Nothing leaves the phone until the player sends it.
- **Another life right away.** The end screen starts the same setup, the same challenge or a random life with one tap, and says how close the score was to your best.
- Left out on purpose: streaks you can lose, energy timers, ads, paid extras, notifications and anything that expires.
- Next: play on as your child after you die. The save already keeps what it needs.

## Phase 3: phone and laptop

The owner could not reach the yellow button on the buy and negotiate boxes on a phone. The game was sized to the whole page, and the browser's toolbar covered the last part of it.

- The game now measures the part of the page that is on screen and ends there. It follows the toolbars, the keyboard and a turn of the phone. If a browser gives two different numbers, the smaller one wins: a thin empty strip is better than a hidden button.
- Boxes that slide up sit outside the page behind them, so a swipe only moves the box. A shadow at the edge means there is more to scroll.
- A phone on its side has the log on the left and the buttons on the right.
- A laptop, or any window at least 900 wide and 520 tall, has two panes. The log and the Age button stay on the left, menus open on the right, and Assets shows there when nothing else is open. Boxes open in the middle. Esc goes back one step.

## Phase 3, step 6: real car photos

This replaces the drawn cars. The side-view drawings stay as the placeholder for any car that has no photo, or when a photo will not load.

- Photos come from Wikimedia Commons only. Allowed licenses: public domain, CC0, CC BY and CC BY-SA. The data check refuses anything else.
- One photo per model and generation, and an extra one for a trim that looks different. A photo must be the exact generation. If there is no good one, the car keeps its drawing and goes on the list of missing photos. We never use a near match.
- A listing's paint is the paint in the photo, so the words and the picture agree. Cars in old saves show their photo's paint too.
- Photos are edited: background removed, plates blurred, people removed, light evened out, a light illustrated finish. The shape is never changed. Edited CC BY-SA photos keep that license, and the credits page says so.
- The credits page shows the photo, its author, a link to the original and its license.
- Photos are not part of the first download. The phone keeps each one after it has been seen once.
- Downloads from Commons go one at a time at the pace their robots.txt asks for.

## Phase 2, step 7: cars that look like the real car

- Every one of the 263 models has its own drawing, and most have one per generation (467 shapes). A 2005 Civic and a 2027 Civic do not share a shape.
- One set of tools draws all of them from side: `src/ui/art/carshape.ts` turns measurements into outlines and `src/data/carart.json` holds the measurements. Sixteen shared bodies, then each model changes its own roofline, windows, lights, vents, wheels and spoiler. Trims that look different (Raptor, Type R, GT3 RS, convertibles) change it again.
- Drawn by eye from sizes and known shapes. No photos, no tracing, no logos or badges. Red taillights and round lamps are fine, emblems are not.
- Paint is the factory's own name for it (Guards Red, Nardo Gray, Rosso Corsa). Lists are per maker, or per model for cars known for certain colors. An F40 only comes in Rosso Corsa. The names are marked to be checked.
- Everyday cars are mostly white, gray, silver and black, like a real parking lot. Fast ones come in anything.
- Wear follows condition: dust under 78, scratches under 62, rust around the wheels under 48 and through the doors under 40. A crash that was never fixed leaves a primer front end. New wheels show up on the car.
- Colors in older saves keep working.
- A second pass went over about 60 current models after the whole page was checked with names covered. Everyday and luxury sedans, family SUVs and pickups had correct sizes but looked too much alike. They now carry what people know them by: headlight and taillight graphics, the edge of the grille, window kinks, chrome lines, bumpers and body creases. Comparing every pair of drawings in one color, cars with a near twin went from 58 to about 30, and nearly all of those are versions of the same car.
- The title screen has "Cars and homes": every car with its name covered, tap to check yourself. This is also the art check page.

## Phase 2, step 8: houses

- 35 kinds of home, up from 12: mobile, tiny, studio, walk-up, condo, high-rise, prewar co-op, loft, duplex, starter, bungalow, Cape Cod, ranch, split-level, townhouse, brownstone, suburban, colonial, craftsman, Spanish revival, mid-century, Victorian, Tudor, modern, farmhouse, modern farmhouse, log cabin, A-frame, lake house, penthouse, mansion, glass house, French chateau, horse ranch, estate.
- Each has four floor plans, four roofs, six colors, four yards and four garages, and can be mirrored. That is over 12,000 pictures per kind. Garage doors match the number of spaces in the listing.
- `src/data/homeart.json` holds the plans as short lists of parts. `src/ui/art/house.tsx` draws the parts. `src/ui/HomeArt.tsx` puts the house in a yard, on a street or on a lake, with the city's own backdrop: mountains in Denver, a grain elevator in Wichita, towers in New York and Chicago, hills in San Francisco.
- Kinds are limited to places that have them. Brownstones and co-ops only come up in New York and Chicago, and no one sells a horse ranch there.
- Prices for the new kinds are our own multiples of the city's typical home, like the old ones.
- Repeats: every life goes through all the plan, roof and color combinations of a kind in its own order, and agents take turns with kinds from year to year. The phone also remembers the last 400 homes it showed, across lives, and a new life starts with ones that are not on that list. The list is saved with the life at birth, so the same life still replays the same way.
- Wear shows here too: stains, a patched roof, tall grass, a boarded window.
- Save version 7: a home remembers its own look. Homes from older saves get one and keep it.

## Phase 2, step 9: relationships and kids

- Everyone has one of 12 personalities and a real job on one of the game's own ladders. Their year happens too: promotions, layoffs, retirement, weddings, babies. Only news about people you are close to reaches your log.
- **Dating** starts at 18 and only ever offers adults. Three or four people are around each year, the same ones however often you look. Each says what they look for (happy, sharp, follows through, takes care of themselves, trusted, good-looking) and how much of it. Meet the number and they say yes. Short by 12 or less is a coin toss, and the odds are on the button. A matchmaker ($7,500) brings three people who are easier to win over. You pick women, men or anyone. Some years somebody just turns up.
- **Getting serious** runs on closeness, and the number you need is always shown: 56 to move in, 66 for a sure yes to a proposal. Rings and weddings run from free to very expensive, and close parents help pay by how wealthy they are.
- **Marriage** puts both bank accounts together, their debts included. Their pay lands in your account, you file taxes together, and one health plan covers everyone. Living together before a wedding splits the rent.
- **Opinions on spending:** a partner is a saver, even or a spender. Big purchases show what they think before you sign, and it moves closeness.
- **Work costs you at home.** Working harder every year with no time for a spouse gets a warning around 32 closeness and the papers under 18. In the sim about a third of marriages with no time in them end, against almost none that get a dinner now and then.
- **Divorce** has three ways out (give, mediate, court). With no prenup, what you built since the wedding is split. With one, each keeps the share they earned. Ten years of marriage and a big pay gap brings alimony. Custody goes to whoever asks if they are close to the kids, and support follows New York's percentages everywhere.
- **Kids** come by birth, a fertility clinic, a surrogate, foster care or an agency. You name a baby from four names or type your own. Each costs about $10,600 a year before lifestyle and city, plus child care before school, and takes hours every week. A partner takes some of that.
- **Raising them:** easygoing, steady or push hard, plus the time you spend. Push hard is better grades and a less happy kid. Part of them is just who they are. At 18 their grades decide between work, a trade, community college, a state school and a famous one, and you choose how much to pay. A few go on to law, medical, dental or vet school.
- **Ready for "continue as my kid":** a grown kid is saved whole, with the same five stats you have, a degree, debts, savings and a share of the estate. Past lives keep them too.
- An estate goes half to a spouse and half to the kids. With neither, to parents and siblings.
- Fertility goes by the pronouns you picked, since the game never asks for anything else. "They" keeps every door open.
- Romance stays off the page. No scene goes further than dinner.
- Save version 8: everyone in an old save gets a personality and a job, and you can start dating.

## Phase 2, step 10: economy and events

- Booms, steady years and recessions were already there. On top of them now run **trends** that last one to five years: housing boom, housing crash, tech boom, tech bust, high interest rates, cheap loans, fuel spike, credit crunch, hospitals short on staff, a building rush, and software taking the paperwork. One at a time, with at least two quiet years between them. A housing or tech boom ends in a crash about half the time. All of it is in `src/data/economy.json`.
- A trend moves home prices, stocks, mortgage rates and gas, and hits only the fields it should: hiring, raises, bonuses and layoffs. It reaches your spouse's and kids' jobs too. A crash or a credit crunch starts a recession.
- The Jobs list is longer in a boom and shorter in a recession, always between 12 and 20.
- **Assets, Economy** shows what is going on, which fields are hiring or cutting, this year's numbers and two charts for your whole life. The log gets one line when a trend starts and one when it ends, moved up the list if it is about your field.
- Stocks still average about 6.5% a year after inflation over a lifetime, the same as before trends.
- **111 new events:** 43 about partners, kids, exes and in-laws, 33 for the careers from step 6 and the older ones, 11 about the economy, and 24 that make up four long stories.
- **The four stories:** The car in the barn, The company on the napkin, The same story twice, A close match. Each has three to five parts over 5 to 15 years, and what you pick decides which parts you get. A life gets two of them. The card says which story it is and which part. Finish the barn car and it is really in your garage. Meet the match and they are really in your family.
- If the person a story is about dies, or you split up, that story stops or skips to its last part instead of carrying on as if nothing happened.
- The phone remembers the events of the last life or two. The next life is about a third as likely to repeat them, and gets the other two stories first.
- Wrongdoing in these events (a memo from a client's lawyer, bad bolts, fake customer numbers) only ever happens at made-up companies.
- Save version 9: the economy's trend and its price history. Charts in an old life start from the year you open it.

## Changes after playing Phase 1 (these win over everything below)

The game is called **Odometer**.

1. **Start at birth.** Every life starts at age 0. No New Grad, no Start at 18, no jump in. The start screen only asks for name, gender, city, family wealth and four stats (Happiness, Health, Smarts, Looks), each 0 to 100, with no point budget and no score penalty. Random Life fills everything in and each field has its own reroll. Discipline, Reputation and Stress live on the profile.
2. **Any path is attainable.** Effort decides careers, not dice. Every school, job, exam and promotion shows what it needs and where you stand. Meet it and you get in. Luck only decides close calls just below the line, and you can always improve and try again. Random events can slow you down but never end a path on their own. Nobody is steered toward a net worth. Fun comes first.
3. **Work harder.** Every school year from middle school on: Study Harder, coast or slack off, plus a tutor, clubs or sports, and part-time work. Every job: Work Harder, coast, ask for a raise, ask for a promotion, look for a new job. The effect shows right away and the choice carries over until changed.
4. **Actions menu.** One big Actions button opens categories, and anything you are too young for stays hidden. Shopping always works the same way: pick a dealer or agent, browse, tap for details, pay cash or finance. Everything owned lives in Assets.
5. **Cars.** The fixed 11-car ladder is gone. At least six dealers, 8 to 15 random listings each, new every year, built from 120+ real models. The big used lot is the most fun one to browse and names no real person.
6. **Homes** move up from Phase 2: four or more agents by level, mortgages, renovating, renting out, owning several, foreclosure. Your home sets your garage size.
7. **Family wealth** has five levels: poor, working class, middle class, upper middle, rich. It shapes childhood, college help, the first car and inheritance. Savings start at zero and student loans only exist if you borrow.
8. **School choices.** At 17 or 18: college, community college, trade, military or work. You can drop out earlier. Colleges are compared side by side, you pick from your acceptances, then choose a major you can change.
9. **Ten cities, two per cost tier**, with a compare view.
10. **Events** have to matter: career, money, family, relationships, health, school, home, cars, or something later. Quiet years get one line.
11. BitLife is the model for the menu flow only. The look, writing and icons are our own.

### Defaults chosen for this change

- **City tiers.** Checked against the C2ER cost of living index. Oklahoma City (81.0, the cheapest large city in the country in early 2026) and Wichita (88.8) traded places, so Very low is Oklahoma City and Toledo, and Low is Wichita and Indianapolis. The ten cities are the ones asked for.
- Cities from older saves still work. They just can't be picked anymore.
- **Close calls** cover a narrow band just under each requirement. Below that the button says what is missing instead of letting you waste a try.

Effort and requirements:

- **Meeting a requirement always works.** Just below it is a close call at 25% to 75%. A college whose bar you meet at 18 takes you even if you forgot to apply.
- Studying hard every year lands around a 3.7 GPA or better for anyone, so med school is always reachable. The MCAT and SAT can be retaken and go up with study. Graduates can take more classes for $6,000 to raise an old GPA.
- Plastic surgery asks for a 254 board score and two research years. Both can always be reached. Family medicine takes nearly everyone.
- Promotions need years at the level, performance and any license. You can ask and get it at once, or it comes by itself a year later. Raises can be asked for once a year. Partner also needs the CPA, 12 years and a reputation of 60.
- A level you held before is always open to you after a layoff. A record or a long gap lowers the pay you are offered instead of blocking the job. A finance ban after a securities case lasts five years.
- Military is a four-year contract with housing in the barracks, school money afterward and a pension after 20 years.
- School effort starts at coast, and you choose it from middle school on. Nobody dies before 12.
- Children hear about a recession through what changes at home, not as market news.

Actions menu by age: Mind and Body 4, School 5, Money 9, Give Back 11, Work 14, Shopping 16, Home and City 18. Each activity can be done once a year and uses free hours or cash.

Cars:

- 263 models and more than 500 trims, including seven kinds of C8. Used averages come from CarGurus, KBB, classic.com and 2026 auction results. Models with no published price are placed next to similar cars and say so in `NEEDS_CHECKING.md`.
- The dealers are Private Sellers, CarMacks Outlet, AutoNotion, Hendrik Euro, J&Yes Autohaus and duPond Collector Cars.
- The model year on a listing never moves with your age, because the game never shows a calendar year. Once a car is yours it is called by its name and its age, except for classics, which keep their year.
- Listings come from the seed, the year and the dealer, so they cost nothing to save. Only what you did to a listing is stored.
- "Great deal" is judged only on what the listing says. An inspection can show hidden damage, a crash nobody mentioned or worse condition, and that helps when you negotiate. You get one try per car.
- Buying starts at 16, cash only until 18. No dealer has a status or job rule.
- Plain cars slide down the same price curve the dealers use. Collector cars hold their value or gain a little. Selling in the same year you bought pays less, so flipping cars is a hobby and not a money printer.
- Your home sets how many cars you can keep. If you move somewhere smaller, the extra cars go into storage for $2,400 a year each.
- The first car at 16 depends on family wealth, grades, behavior and how close you are to your parents. Rich kids with a strong record can get a brand new one.

Homes:

- Five agents: RE/MIN (mobile homes, studios, first houses), Redfinn (condos, lofts, townhouses), Coldwell Bunker (family houses), Compassed (lake houses, penthouses, mansions) and Southerby's International (estates). Each has 8 to 10 listings, new every year, only for the city you live in.
- Prices start from the typical home value in the city. Cheap homes follow the city closely. Very expensive homes cost closer to the same everywhere.
- Mortgages are 15 or 30 years at about 7.2%, moved by your credit score, the year and the economy. The least down is 3.5%, 10% with weak credit, 20% on a home you won't live in, and more past the jumbo line. Lenders stop when all your debts reach 43% of income.
- Income tax ignores the mortgage deduction, since the game uses the standard deduction.
- An inspection can find a bad roof, a cracked foundation and similar. If you skip it, the problem is still there after you move in and gets worse each year.
- With upkeep set to "Keep it up", whatever breaks is fixed and paid for that year. On the other settings it waits for you.
- Missing a year of payments brings a warning. Missing two in a row means foreclosure. A paid-off house can also be lost after three years of unpaid taxes and bills.
- Bankruptcy lets you keep the home you live in if you keep paying. Other homes are sold.
- Each home gives you its garage plus the driveway. A home you rent out gives none. Up to 12 homes at once.
- Moving to another city does not sell your house. It stays yours and you can rent it out or sell it from anywhere.
- Home prices follow the economy at a distance: up in a boom, down in a recession, and slowly back to normal.
- New goal: own a home worth a set amount.

Events:

- Every event has to move something real: money, career, family, friends, health, school, looks, reputation, a car or a home, or set up something later. The data check fails the build if one does not.
- What changed is listed in a few words under each story, like "Health -4, Parents +3".
- About 100 stories are only for growing up. Around 20 happen in one childhood. Each kind of family has its own, and each club has one.
- Some come back years later: the kid you sat with at lunch, a teacher who noticed you, money your parents borrowed.
- Your family's money can move a level while you grow up, when a parent loses or gets a job. It never touches your own choices or closes a career.
- A bad year for your parents can cut the college account in half. Grants and loans still cover any school you get into.
- Learning to fix cars as a kid cuts your upkeep costs by a quarter for life.
- Events never say anything about dating, drugs or crime before 18.
- A quiet year gets one line: what came in and which way your net worth moved, or the grade you were in.
- Small car repairs go in the car's own history instead of the year's story.

## From the owner, Phase 1

1. **Doctors.** Five specialties only, all in Phase 1, as a ladder from lowest to highest pay. Each asks for more than the one before.

   | Specialty | Average pay | Residency |
   |---|---|---|
   | Pediatrics | $266,000 | 3 years |
   | Family medicine | $288,000 | 3 years |
   | OB-GYN | $390,000 | 4 years |
   | Anesthesiology | $543,000 | 4 years |
   | Plastic surgery | $554,000 | 6 years |

   Cardiology, orthopedics and all the others are cut.

2. **Names.** Real names, see "Real names" under Phase 2. The parody names from Phase 1 are gone.
3. **Publishing.** Merge to `main` and publish on GitHub Pages at the end of each phase.
4. **Dying young without warning:** yes, but rare.
5. **Undoing a year:** no. You can start a new life with the same setup.
6. Raises slow down near the top of a job's pay range.
7. Dating and marriage start in Phase 2.
8. **Working style.** For small choices, pick a sensible default and note it here. Only stop if blocked or if something would change the game in a big way. End each phase with the phone link and five things to try.
9. **Push often.** Commit and push to the working branch after every working step, even if a phase is unfinished. `main` only changes at the end of a phase, because a push there publishes the game.

## Defaults chosen while building

Small calls made without asking. Any of these can change.

### Phase 1, money

- One adult, single filer, standard deduction. State income tax is a simple rate per state.
- Investment gains are taxed at a flat 15% when sold. Retirement money is free of penalties from 60, not 59 and a half.
- Money that is not saved on purpose partly leaks away as unplanned spending. More discipline means a smaller leak. Automatic saving into the 401(k), Roth and brokerage is safe from it. This is what makes savers and spenders end up in different places.
- Four spending levels: frugal, normal, comfortable, lavish. Past $150,000 or so, lifestyle grows with income.
- Lenders cap a car loan at 125% of the car's value, and check income, credit and existing debt.
- Moving to another city costs $3,500.
- Surprise bills use cash first, then investments, then retirement money from age 60, then the card, then a loan.

### Phase 1, work and school

- The CPA license needs 150 credits and one year of experience, or two years without the extra credits, following the newer state rules. Each exam section passes or fails on its own, with a study plan that costs stress and time with people.
- Openings refresh every year.
- More than a year out of work lowers your odds for career jobs until you are back in one. Retail and office jobs do not care.
- After a layoff you also see steadier jobs a level down, so there is always a way back to a paycheck.
- Majors without a full career yet use "Work in your field", with real pay by major.
- Electricians can open their own shop. Real business ownership comes in Phase 4.
- Medical school is four years, then the match into one of the five specialties. An unmatched year can be spent on research or a leftover family medicine or pediatrics spot.

### Phase 1, life and scoring

- Two events a year at most. Most events wait 8 to 25 years before they can repeat, and many happen only once.
- The score is out of 1,000: happiness 250, wealth 200, health 150, relationships 150, impact 150, goals 100. Over 900 should be very rare. A teacher can beat a banker.
- Wealth counts on a log scale, with a small lift for starting poor.
- There is no undo. The summary screen offers a new life with the same setup and a new roll of the dice.

### Phase 1, app

- Dark racing green, warm white and road-line yellow, set in Barlow, a typeface based on California highway signs and plates.
- Past lives are a simple list for now. The full Hall of Lives comes later, as planned in the spec.

### Left for later phases on purpose

Dating, marriage and kids; HSAs and traditional IRAs; more careers and long storylines; ribbons and achievements; owning businesses beyond the electrical shop.
