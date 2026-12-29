# Phase 2, as asked

The owner's request, word for word. It overrides anything earlier that conflicts. Progress is tracked at the bottom.

## How to work

- Go in order. After each numbered step: test, push, and if every test passes, merge to main and publish. Never publish anything broken.
- Pick sensible defaults and note them in DECISIONS.md. Keep my saves and past lives working.
- No scheduled check-ins needed. If usage runs low, finish the current step instead of starting another.

GOAL: BitLife's speed on the surface, our depth one tap down. Take inspiration from how simple its menus are, but keep our own look, icons and writing.

## Main layout (first, before step 1. It replaces the home screen line in step 1)

Rebuild the main screen in this order, top to bottom:

1. Top bar: my name, age, job title or school, and city on the left. Cash on the right, with net worth in smaller text under it. Tapping my name opens my Profile, so Profile is no longer a bottom tab.
2. Life log: fills the middle and scrolls. Each year has an "Age 24" heading with short lines under it. It jumps to the newest year after I age up.
3. Bottom row, five spots:
   - Career (shows as School while I'm a student)
   - Assets (cars, homes, bank, investments, loans)
   - AGE: a big round + button in the center, larger than the rest and raised above the row
   - People
   - Activities (shopping, mind and body, fun, and everything else from the old Actions menu)
4. Stat bars under the bottom row: Happiness, Health, Smarts, Looks, each with an icon, a colored bar and the number.

Rules:

- Remove the old Actions tab and the separate Age Up bar. Nothing should be lost, just moved to the right tab.
- The bottom row and stat bars stay visible on the main screen. Tapping a tab opens a full-screen list with a close button that brings me right back.
- Every tab is a simple list: icon, title, one short line, arrow.
- The + button is easy to reach with one thumb and never covers text. If a choice is waiting on me, it shows that first.
- Fit all of this on small and large iPhones, including the space around the bottom home bar.
- Keep our own colors, icons and style. Same idea as BitLife's layout, not a copy of its look.

## 1. Career menu and quick play (top priority)

- Career menu is one simple list with an icon and one line each: My Job or My School, Education, Jobs, Part-Time Jobs, Gigs, Recruiter, Military, Special Careers. Mark anything not built as coming later.
- Jobs shows 12 to 20 openings a year across many fields and levels. Each row: icon, exact title, employer, pay. Gray out jobs I can't get, and show what I'm missing on tap. Two taps to apply. Filter by "I qualify", field and pay.
- Every profession has a ladder screen with every level: real title, pay range, typical years, requirements, where I am and what's next. Examples: Associate, Senior Associate, Manager, Senior Manager, Director, Partner. Or Med Student, Intern, Resident, Chief Resident, Attending, Department Chief. Show branches too, like public accounting to controller.
- I can browse any ladder from childhood on.
- Education is one list: community college, university, graduate, business, law, medical, dental, nursing, pharmacy, vet, trade school. Show years, cost and jobs each opens. Gray out what I can't enter, with the reason.
- Home screen: big Age Up button in the center, main tabs around it, four stat bars always visible.
- Common actions take three taps or fewer. Put math behind a Details tap. Quiet years take under 5 seconds. An average life takes 15 to 25 minutes.
- Quick, satisfying animations for promotions, graduations, new cars, homes and net worth milestones.

## 2. Hide what doesn't apply to me

- Med school currently shows up even when I'm not on that path. Remove it from the main screens. Only show med school, the MCAT, Match Day and residency once I'm pre-med or have chosen medicine. Until then it's just one line in the Education menu.
- Same rule for every career: no CPA panel unless I'm in accounting, no bar exam unless I'm in law, no apprenticeship unless I'm in a trade. Check every screen.

## 3. Yearly recap, biggest news first

- After I age up, the year's log goes in this order:
  1. Major life events: deaths, births, marriage, divorce, serious illness, graduation
  2. Promotions, new jobs, layoffs
  3. Raises, with old and new pay: "I got a 4% raise. My salary went from $75,750 to $78,780."
  4. Big money news: a home or car bought, a loan paid off, a strong or bad investment year
  5. Everything else
- Every raise or pay cut gets its own line. Skip it in years with no change.
- One short, first-person sentence per line. Wins and raises in green, losses in red.
- Big moments like a promotion, wedding or birth get a quick pop-up first, then stay in the log.

## 4. Top jobs take real effort

- 97% of public accountants making partner is too easy. Top jobs in every career (partner, managing director, department chief, CFO) should be almost guaranteed if I work hard for years and meet the visible requirements, maybe 10-15% luck needed.
- Coasting or steady effort should stall around the middle, like manager. Working hard costs stress, free time and relationships.
- Report results separately for hard workers, steady workers and coasters.

## 5. Real names

- Use real names for companies, schools, hospitals, stores and dealers: Deloitte, PwC, EY, KPMG, Goldman Sachs, JPMorgan, Google, Mayo Clinic, Harvard and so on. J&Yes Autohaus becomes J&S Autohaus.
- INDIANA UNIVERSITY is the main Indiana school, known for business. Keep Purdue as the other big one, known for engineering. Both get in-state tuition if I grew up in Indiana. Do the same for other states: the main public universities and what they're known for.
- No logos and no real people. Add a line in About saying the game is fictional and not affiliated with any company or school.
- Fraud, crime, malpractice, lawsuits and scandals always use fully made-up organizations. Never show a real one doing something wrong.

## 6. More careers

- Add law, tech, nursing, dentist, pharmacist, pilot, police, firefighter, military, sales, real estate agent, chef, engineer, and owning a business. Same rules: full ladders, visible requirements, Work Harder.

## 7. Cars that look like the real car

- No generic shapes. I should know what a car is with its name covered. Clean SVG illustrations in one consistent style and one side view. Not photos, not traced, no logos or badges.
- Get each model and generation right: proportions, roofline, ride height, windows, lights, vents, wheels, spoiler.
- Cover the whole catalog evenly. Don't center it on any cars I've named before, those were just examples. Make shared body bases, then customize each model. Start with the most recognizable car in every category: economy, sedan, SUV, truck, van, sports, luxury, EV, classic, supercar, hypercar.
- Show real paint colors, trims and wear, everywhere cars appear.

## 8. Houses

- Same art style. Consistent templates with lots of variety: at least 25 categories from mobile homes, studios and condos to craftsman, colonial, ranch, brownstone, lake house, penthouse, mansion and estate.
- At least 4 variations each in layout, color, roof, landscaping and garage. Match the city.
- Track what I've seen lately, even across lives, so the same ones don't keep showing up.

## 9. Relationships and kids

- Dating, engagement, weddings on any budget, prenups, marriage, divorce, kids, adoption, siblings, in-laws, friends. Everyone has a name, personality, job and own life.
- I can spend time, talk, gift, argue, make up or ask for money. A spouse brings income, debts and opinions on my spending.
- Kids cost money and time, and grow up based on how I raise them, ready for "continue as my kid" later.
- Keep romance non-graphic and adults only.

## 10. Economy and events

- Booms, recessions, and housing and market swings that affect jobs, home prices and investments.
- At least 60 new events tied to relationships, kids and the new careers, plus four storylines that play out over years. No filler.

## Check the art

- Make one page with every car and one with every house, names hidden. Redraw anything you can't identify. If short on time, do fewer well instead of all of them badly.

## Hand off

When done or out of time, leave a short summary: what's finished, what isn't, screenshots of both art pages, and five things to try.

## Progress

| Step | State |
| --- | --- |
| Main layout | done and published |
| 1. Career menu and quick play | done and published |
| 2. Hide what doesn't apply | done and published |
| 3. Yearly recap | done and published |
| 4. Top jobs take real effort | done and published |
| 5. Real names | done and published |
| 6. More careers | done and published |
| 7. Cars that look like the real car | done and published |
| 8. Houses | not started |
| 9. Relationships and kids | not started |
| 10. Economy and events | not started |
| Art check pages | cars done (Name that car on the title screen), homes not started |
