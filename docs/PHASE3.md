# Phase 3: fixes after playing Phase 2

Tim's request, word for word. It wins over anything earlier that conflicts. Progress is at the bottom.

---

I played it. Fix these in order. After each step: test, push, and publish if everything passes. Don't stop to ask me, except where step 6 says to. This overrides anything earlier that conflicts.

1. MAKE IT FEEL SMOOTH
- Every decision gets an instant result pop-up, right where I am: loan approved or denied, car bought, job offer or rejection, school acceptance, raise answer, home offer, investment made, exam result, and everything else like it.
- The pop-up shows the outcome, what changed (cash, monthly payment, stats) and why. A rejection tells me what I was missing.
- After I tap Done, close every menu and go straight back to the main screen, with the new line showing in my log. For rejections, also offer "Keep looking". Just browsing never kicks me out.
- When I age up, the log scrolls smoothly by itself to the new year, and new lines appear one after another. It should feel alive. Tapping skips ahead. I should never have to scroll to find the current year.
- Walk through every action in the game and fix any that end without a clear result.

2. MONEY I CAN UNDERSTAND
- Bring back the lifestyle choice (frugal, normal, comfortable, lavish), easy to find at the top of Assets, with the yearly cost and effect on happiness for each.
- Show a simple yearly breakdown: pay, minus taxes, housing, living costs, car costs, debt payments and savings already set up, equals FREE CASH LEFT. Make that number big.
- On the invest screen, show free cash left and total cash, with a slider and quick buttons for 25%, 50% and max. Update what's left as I move it, and warn me if I'd have no emergency cushion.
- Use the same free cash number everywhere, including when I buy a car or home.

3. HOUSING AND REAL CONSEQUENCES
- I can't live with my parents forever. Most parents ask me to leave at some point, at a different age every life, mostly between 18 and 30. It depends on their personality, money, our relationship, and whether I'm in school, working or helping out. Some charge rent first. A few never kick me out.
- Give a warning first, then a deadline. If I don't rent, buy, or find someone to stay with, I'm homeless. That hits health, happiness, stress, job performance and relationships, with real ways back: shelter, a friend's couch, saving a deposit.
- Every apartment has tradeoffs: rent, neighborhood safety, commute, condition, roommates. Cheap ones usually mean a rough area, a long commute or a bad landlord. Hint at this in the listing so it's a fair choice.
- Those tradeoffs drive events: break-ins, muggings, car theft, being late to work, mold, a neighbor who becomes a friend. Use made-up neighborhood names, not real ones.
- Do this across the whole game. Choices should affect other systems, sometimes years later. Examples: skipping maintenance leads to a breakdown before a big interview, a long commute wears down a marriage, skipping the doctor means something gets caught late, helping a friend leads to a job. Good choices pay off too.
- When something happens because of an old choice, say so in the log.

4. DEEPER CAREERS WITH SPECIALTIES
- Let me pick a specialty after a few years, or pivot later. Each has its own pay, stress, hours, requirements, events and exits. Pivoting early is easy, later it costs time or a level.
- Tax: federal, state and local (SALT), international, M&A tax, private wealth .
- Audit: by industry, IT audit, internal audit, technical accounting, forensic accounting / fraud examiner (CFE). Include moving between tax, audit and advisory.
- Investment banking: pick a group, such as M&A, restructuring, leveraged finance, equity or debt capital markets, or an industry group like tech or healthcare. Different exits: private equity, hedge fund, corporate development.
- Do the same for law, medicine, tech, nursing, engineering, police, military and trades.
- Add realistic work decisions for each specialty: a client pushing an aggressive tax position, a deal falling apart, a nexus study that finds years of unpaid sales tax, a manager who takes credit, a competing offer. Use real terms, explained simply. Choices affect performance, reputation and later options.

5. MORE VARIETY
- I keep getting the same messages, like the stress doctor one. No event text repeats in a life unless it's a follow-up. Common situations like stress need at least 8 different versions with different choices.
- Remember what I saw in recent lives and favor events I haven't seen.
- I loved the four-part restaurant napkin investment story. Add at least 10 more multi-part stories like it, across money, career, family, friends, cars and housing, with different endings each time.
- Simulate 100 lives and report the most repeated events. Fix the worst ones.

6. CARS: START THE ART OVER
- The cars look nothing like the real ones. I want the quality of car art in Forza or GTA menus: detailed illustrations that look almost exactly like the actual car, at a front three-quarter angle.
- Accurate body lines, headlights, grille shape, wheels, mirrors, vents and proportions, plus real paint reflections, shading, glass and shadows. No flat side-view cartoons. Don't trace or copy a photo or another game's art.
- Compare each to the real car's known dimensions and design details and redo it until it's right.

- If drawing them in code can't reach that quality, tell me honestly and give me the best other options, such as 3D models with a license that allows this use, with cost and effort.

When done, tell me what changed, and also try to think of and research how other games like Bitlife make their games addicting and keep their user base. We want to incorporate a lot of that same fluidity and retention and fun that made them blow up.

---

## Progress

| Step | Status |
|---|---|
| 1. Make it feel smooth | done |
| 2. Money I can understand | done |
| 3. Housing and real consequences | done |
| 4. Specialties | done |
| 5. More variety | done, see `sim/REPEATS.md` |
| 6. Car photos (new approach, see below) | the game side is ready. Wikimedia refuses downloads from the cloud machine this was built on, so the photos are still to come. The side-view drawings are live |
| News pop-ups for things that happen to you, female or male only, opposite-gender dating | done |
| Research: what keeps players | plates, weekly challenges, sharing and playing on as your child or grandchild are in |

## Step 6 was replaced

The owner stopped the drawn car art and sent this instead (the last line arrived cut off):

> Stop the 3D car art, cancel any renders, and don't publish it. This replaces step 6. Put back the side-view art that was live before step 6 as a temporary placeholder, using git history. Don't undo steps 1 to 5.
>
> NEW APPROACH: stop drawing cars with code. Use real photos as the base so every car looks exactly like it does in real life.
>
> 1. Source photos from Wikimedia Commons.
> 2. Match the exact model and generation. Front three-quarter view, whole car visible, clean light. Check each one by eye.
> 3. Make them match: remove the background, same angle direction, size, ground shadow and backdrop. Blur license plates and remove people. Add a light illustrated finish like a car select screen in a racing game, but don't change the car's shape or details.
> 4. Colors: make the listing's paint match the photo, or recolor only the body if it looks natural.
> 5. Credits: add a page in About with each photo's author
