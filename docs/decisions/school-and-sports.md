# School and sports

## Growing up

- Every life starts at birth. No jumping in at 18 or 22.
- Family wealth has five levels: poor, working class, middle class, upper middle, rich. It shapes childhood, college help, the first car and what is left to you. It can move a level while you grow up. It never touches your own choices or closes a career.
- Savings start at zero, and student loans only exist if you borrow. A bad year for your parents can halve the college account. Grants and loans still cover any school you get into.
- Children hear about a recession through what changes at home.

## School

- Every year from middle school: study harder, coast or slack off. It starts at coast. A tutor, clubs, teams and part-time work sit on top.
- **The hub:** grade, GPA, popularity and free hours, then what I'm part of, then one next step. How hard I work and the tutor stay on the page. Everything else is a row.
- **Popularity** runs 0 to 100, middle school through a four-year college. It moves 45% of the way each year toward what looks, crowd, club, friends, mood and reputation add up to, and the page shows each. A new school keeps 30% of it. It moves happiness, friends and stress, opens the popular table (60), student government (45) and greek life (40), and adds to your network.
- Who you sit with is free and has a price. You drift away from a crowd you no longer qualify for.
- **School moments** are drawn on their own (62% of school years), so prom never crowds out the rest. Prom is about friends, a group, helping run it or staying home.
- **Nothing about romance, drugs or crime before 18.**

## College

- At 17 or 18: college, community college, trade, military or work. You can drop out earlier. Studying hard every year lands around a 3.7 for anyone, so med school is always reachable. The SAT and MCAT can be retaken. Graduates can take classes for $6,000 to raise an old GPA. A college whose bar you meet at 18 takes you even if you forgot to apply.
- `colleges.json` has the main public universities in all 50 states and what each is known for. Studying that adds 2 points of network a year and 3% to early pay.
- Public schools come in three tiers: 3.00 and 1080, 3.35 and 1220, 3.75 and 1370. Your list outside your state has one from each tier, three private and three elite. In-state prices apply where you live, and where you grew up until 25.
- A four-year college means a dorm and a roommate, unless you own a home. Community college keeps you where you live.
- Professors know you 0 to 100. A full 100 adds 0.12 to your GPA, and 60 at graduation gets a strong letter and 9 points of network.

## School teams and recruiting

- Boys try out for football or basketball, girls for basketball, once a year. Meet every line and you are on the team. Middle school players keep their spot if they meet the high school bar.
- **One skill scale, 0 to 100, from middle school to the pros.** It moves 55% of the way each year toward what work, talent and extras add up to, and age decides how much has arrived (30% at 11, 81% at 18, all at 24).
- **Effort is the big part.** Coasting to practicing harder is 36 points, each extra 3.5, and all of talent is worth 20. Talent comes from the seed and is never stored. Athletic is 40% talent, 25% health and 35% training, then age.
- GPA to play: 1.5 in middle school, 2.0 in high school and junior college, 1.8 rising to 2.0 in college.
- Roles go bench, rotation, starter, captain, star. Captain also needs 50 discipline.
- **Injuries** are the only bad luck, about 1 in 6 football seasons and 1 in 8 in basketball. Serious ones wait until 16, and none ends a career in school.
- **Stars** are what your skill projects to once grown, plus role and camp. They move once a year and the log says why. Offers open at 16. A powerhouse pays in full at four stars, a power conference at three, a mid-major at two. If your stars fall far enough, the calls stop.
- Five college tiers, 99 real schools. How strong each is is our own read. Coaches are made up.
- An offer shows the deal, playing time if you keep working the way you do, the coach, the school and the cost. You can commit at 16, change your mind, and sign at graduation. A team and a club can both happen, and team years count as club years.
- The transfer portal goes by how you play now. Credits come with you and you start over on the depth chart.
- **Eligibility** is the model Division I adopted in June 2026: five years, starting at 19 or when you enroll. You can come back for another season after your credits are done if you have one left. Name-and-likeness money is taxed like pay. Quitting a team ends the scholarship.
- A team moment has a 55% chance each year on a team and is drawn before school moments, so a year has one or the other.

## Pro athlete

- Men play in the NFL or NBA, women in the WNBA, overseas, or both. All the teams are real. Coaches, teammates and agents are made up.
- The draft opens at 21 (NFL), 19 (NBA) or 22 (WNBA), with a college season in the last year. Entering ends school. Undrafted players see who called: a camp, a practice squad or the G League, overseas, or a year of training.
- A roster takes 73 in the NFL and 77 in basketball. Starting takes 85 or 87, being a star 93. Meet a bar and the spot is yours. Fall under the roster bar and you are cut.
- **Work gets you there and talent decides how far.** Everybody who practices harder every year from middle school reaches a roster. Hard practice makes up part of what low talent is missing.
- Skill peaks and slips, by position. Wear brings it on: every 25 points ages you a year. An injury can only end a career after eight seasons or at 31.
- **Contracts** use the real rookie scale, minimums, agent fees and maximums, with sources in `pros.json`. Football guarantees part and can cut you. Basketball guarantees all of it. What you are worth on the open market is our own curve.
- Each year you set how hard you train, pick two things for the offseason and say if you play hurt. You can ask for a trade once per deal, and trades also just happen. First-round picks who start in the NFL get the fifth-year option.
- Pros keep the city they live in, and taxes follow home.
- **How you live turns pay into habits, and habits stay when the pay stops.** They fall 18% a year, or 75% at once if you cut back. Family help goes on until you say stop. The page says how many years the savings would last.
- A planner you pay, nobody, or a friend's fund that is gone within seven years. Every crook works for a made-up company. In the test, careful players never go broke and about half of the reckless ones with that fund do.
- The Hall of Fame takes 60 points, voted five years after the NFL and three after basketball. After playing: a degree, coaching, broadcasting, a front office or a business. A pro can't hold another job or go to school until they stop.
- `sim/SPORTS.md` has who gets offers, drafted, famous and broke. It stops following the money five years after the last game, since a second career can make somebody rich again.

## How to change it

- **School moment:** `events/school.json` with `topic` `school` and a `stage` or `campus` year. Crowds, popularity, professors and roommates are in `social.json`, clubs in `clubs.json`, things to do are `menu: "school"` rows in `activities.json`.
- **Sports:** up to college is `sports.json` and `systems/sport.ts`. Change a bar, never the scale. A college is a row in `colleges.list` (1 is a powerhouse, 5 is Division II, 0 is no team). Events can ask for `team`, `role`, `teamAt`, `stars` or `tier`, move `skill`, `fit` or `scout`, and use `{coach}`, `{team}`, `{sport}`, `{position}` and `{teammate}`. Check with `npx tsx sim/sports.ts 40`.
- **Team moment:** `events/teams.json` with `topic` `team`. How often is `moments.odds` in `sports.json`. Check with `npx tsx sim/athletes.ts`.
- **Pros:** `pros.json`, `systems/pro.ts`, `ProScreen.tsx`, `DraftCard.tsx`. The state is `life.sport.pro` with a real job next to it. Never set `job.pay` for a pro, change the deal. Events have `topic` `pro` and `when.play`, and can use `{league}`, `{rookie}`, `{kinPay}` and `{habitCost}`. Check with `npx tsx sim/pros.ts 24 60 football` (also `men`, `women`).
