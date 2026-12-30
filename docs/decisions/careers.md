# Careers

Every career except [aerospace](aerospace.md), [your own business](business.md) and [pro sports](school-and-sports.md).

## Getting in and moving up

- **Meeting a requirement always works.** Every school, job, exam and promotion shows what it needs and where you stand. Just below the line is a close call at 25% to 75%. Below that the button says what is missing, so you never waste a try. You can always improve and try again.
- Promotions need years at the level, performance and any license. Sometimes the boss offers one first (45% the year you are ready, and always the year after). Otherwise you ask. Raises can be asked for once a year, and they slow down near the top of the pay range.
- **Two visible things stand between the middle and the top of every ladder:** a higher performance bar and years of Work Harder (`hard` in `jobs.json`, counted in `life.career.hard`). Accounting, banking and corporate finance count for each other. Manager needs none, senior manager 3, director 5, partner 8. The other ladders have the same shape.
- **The last rung is a seat somebody else hands out.** Once you meet everything you have a 40% to 50% chance a year, shown before you ask. After three misses that employer is done with you, and the same job somewhere else starts you over. Three tries come to about 85%. Everything below the top is guaranteed once you meet it.
- The very top seats in banking, funds and tech ask for more years and a reputation, and open less often. Somebody who always works hard gets there about 85 to 95 times out of 100.
- **Steady work reaches the middle and stops:** manager, senior teacher, sergeant, attending. Coasting stops a step or two earlier.
- Hard work costs stress, happiness and closeness to people. Long weeks also shrink what free time does for you, down to half.
- `sim/REPORT.md` has hard workers, steady workers and coasters side by side under "Who reaches the top".

## The people above you

- `chains.json` says, for every career, who is over each level: 2 to 4 real people from your direct boss to the top. `engine/chain.ts` reads it, and `systems/contacts.ts` keeps the people in the seats. The People tab, My Job, events and interviews all use the same ones.
- A new hire answers to the first level that leads people (`leads`). One time in ten it is somebody a step below that (`rare`).
- **A direct boss is never at or below your level.** Before you are promoted, whoever is in the way moves up, moves to another company, or retires. `meetCrew` runs after every action, so nothing can leave a hole. Going back a level for a new specialty brings in a boss close to that level (`meetCrew` with `lower`).
- Everybody climbs at the usual years for their level, times 1.35, moved by skill, drive and the economy. Peers can pass you, and then they are ahead of you or become your boss.
- When you climb much faster than usual with great reviews, there is a small chance the company offers you the job over your boss. Some of them stay and work for you, some leave, and it depends on who they are.
- **Whoever is above you holds a job you can get.** Managing partner, chief executive, superintendent, general and the rest are steps on the ladder, marked `summit` in `jobs.json`. The old top job leads to them after about five years. One person holds each, so meeting everything gives you about a 2% to 3% chance a year at the very top and 8% to 13% on the way there, and unlike other top jobs a no never closes the door. `plainTop` is where a ladder ended before: parents, friends and the top job plates still go by that.
- Seats that are not a step (`t`: a board chair, an owner, a mayor) each say why in one line (`why`). The ladder page lists them, and so does that person's page. When nobody is above you, the page says so.
- **How to change it:** edit the career's `rungs` in `chains.json`: `l` is the level the seat pays like, `of` the highest level it is over, `from` the lowest. `tests/chain.test.ts` checks every career on every level for thirty years.

## Interviews, boss offers and the fast track

- **Asking for a step to the third rung or higher starts three questions:** a very easy one, a harder one and one about your field. So does applying for a job at that height, or one that pays $100,000 or more. Small steps, raises and jobs you already held skip it.
- **The work record counts most.** Meet everything and you get it whatever you answer. Right on the line (under 3 points over the performance bar) with fewer than two right answers means one more year, once, and it is promised after that. A close call moves by -20 to +20 points. A top seat moves by -5 to +8.
- Three right pays 5% more, or counts as a year at the new level. Skipping goes by the record: 2% more if you are 10 points over the bar.
- No question comes twice in a life. The right answer is never the longest, and the load check fails if it is.
- **A boss offer has no questions.** Take it, ask for 3% to 7% more (never costs the job) or say no, which lowers stress and stops the offers for three years.
- **Every step up pays at least 8% more, and 10% from the third rung up.**
- **The fast track** is once a life at most. It takes Work Harder, performance 80, smarts 75, discipline 65 and reputation 55, then a 1.5% chance a year. About one in ten people who work hard their whole life get it. For six years a level takes one year, the years of Work Harder drop to 40%, seats open more often and each step pays 6% extra. It costs stress every year, or three years without the stress. Slowing down ends it.

## Losing a job and coming back

- A level you held before is always open to you after a layoff. A record or a long gap lowers the pay you are offered instead of blocking the job.
- More than a year out of work lowers the odds of a close call for career jobs until you are back in one. Retail and office jobs do not care.
- After a layoff you also see steadier jobs a level down, so there is always a way back to a paycheck.
- A finance ban after a securities case lasts five years.

## The Career menu

- Rows never move. Something you can't use yet is grayed with the reason ("From 14") instead of hidden, so your thumb learns the list.
- **Jobs** has 12 to 20 openings a year from 16, longer in a boom and shorter in a recession. What you trained for comes first, then close ones, then a spread you can't get yet. Students see them grayed until they finish or leave. Applying is two taps, and the filters stay how you left them.
- **Career Ladders** has every career by field, open from birth, with title, pay, years and rules on every rung.
- **Part-time jobs** are 19 named jobs by the hour, 10 or 20 hours, on top of school or a full-time job. Taking a full-time job ends it, and you can take one again after. From year two with the same employer, each year has a 35% chance of a 25 cent raise, up to $1.50. Changing hours keeps that progress and leaving resets it. An adult with 60 discipline has a 4% chance a year of an offer near the top of a related entry job. It shows what both jobs pay together, and replaces both only if you accept.
- **Gigs** can each be done once a year if you have the free hours, from age 6.
- **Recruiter** takes one call a year after two years of full-time work. You say pay, a bigger job, better hours or a new city, and only jobs you would get come back. It does not use up an application. Better pay needs a different employer and a real raise. A current chief can move to the same level and specialty at another hospital. A first-time chief still needs a promotion.
- **Military** and the electrician apprenticeship start straight from their own page.
- **Special Careers:** pro athlete is open. Actor, musician, creator, author and politician still say Later.
- Screens ask `src/engine/paths.ts` which path a life is on before they show anything that belongs to one career.

## Accounting

- The CPA license needs 150 credits and a year of experience, or two years without the extra credits, following the newer state rules. Each section passes or fails on its own, with a study plan that costs stress and time with people.
- CPA shows with an accounting job, an accounting degree and no other job, or once you have started. Anyone else who could sit for it finds it on the accounting ladder.
- Partner needs the CPA, 12 years, 8 of them hard, and a reputation of 60.
- Tax, audit and advisory are three sides of one firm. Moving across costs nothing in the first few years and one step back later.
- The fraud examiner certificate (CFE) and the IT audit certificate (CISA) only show for people in those specialties.

## Medicine

- **Pick doctor, study hard every year and you become one** unless you die first. No card can undo that, and an event that could cost you your job waits until training is done.
- It starts from one line in Education, "I want to be a doctor", from age 14. After that My School shows the MCAT, the schools and the road ahead. "I changed my mind" hides it and keeps your classes and score. Picking it after college costs $6,000 for the science classes.
- Four years of school, then the match into one of five specialties. An unmatched year goes to research or a leftover spot in family medicine or pediatrics.

  | Specialty | Average pay | Residency |
  |---|---|---|
  | Pediatrics | $266,000 | 3 years |
  | Family medicine | $288,000 | 3 years |
  | OB-GYN | $390,000 | 4 years |
  | Anesthesiology | $543,000 | 4 years |
  | Plastic surgery | $554,000 | 6 years |

- Each asks for more than the one before. Plastic surgery needs a 254 board score and two research years, and both can always be reached. Family medicine takes nearly everyone. There are no other base specialties.
- A fellowship on top takes one to three years at about $85,000, then pays more, or trades pay for a calmer week.

## The other ladders

- Law is four: big law, a regular firm, prosecutor, company lawyer. Tech is three: software, management, IT. Nursing has its own nurse practitioner ladder. Hedge funds and corporate security give deals, forensic work, police and military somewhere real to go next.
- **You choose the school, then the game shows it.** Law, business, dental, pharmacy, veterinary, nursing, flight and culinary school are one line each in Education until you say you want it. Each has three schools: your state's public one (cheapest), a private one and a famous one.
- **License exams** (the bar, nursing, the boards) are sat the day you graduate. Grades, smarts and earlier tries set the score, and the score you need is on screen the whole time. Miss it and you retake it every year. Civil engineers sit for the PE after three years of work and need it for the senior job. No other engineer needs one.
- Nursing, flight and culinary school do not need college. Two-year nurses top out as charge nurse, and manager jobs ask for a bachelor's.
- Pilots change employers as they move up: flight school, regional, major. Airlines retire them at 65, which is the real rule.
- Police and firefighters have age limits, a health bar and need a clean record. The pension follows years of service.
- Military is a four-year contract with housing in the barracks, school money afterward and a pension after 20 years.
- Majors without a career of their own share one ladder with real titles and pay by major. It goes by what they studied (`work` in `majors.json`): Marketing, Laboratory science, Social services and so on. The words "work in your field" are never shown. Majors that lead somewhere (all engineering, accounting, finance, economics, education, information systems, nursing, computer science) never see it.
- **A trained person is not shown office jobs** on the board or by a recruiter, unless they have worked in an office (`suited` in `ladder.ts`).

## Engineering

- One Engineering group holds mechanical, civil, electrical, computer hardware and [aerospace](aerospace.md). Each has its own six rungs, titles, employers and specialties.

  | Kind | Second rung pays about | Top | Who gets in |
  |---|---|---|---|
  | Mechanical | $104,000 | Vice president of engineering | Mechanical or aerospace |
  | Civil | $100,000 | Chief engineer | Civil |
  | Electrical | $125,000 | Chief electrical engineer | Electrical or computer |
  | Computer hardware | $146,000 | Distinguished hardware engineer | Computer or electrical |

- Pay is built around the BLS medians for May 2025. Years in one kind count in the others you have the degree for.
- At least six work problems each, in `events/engineering.json` and `events/fields.json`, plus two for each specialty.
- Old saves had one engineering career. `careerById` still reads it, and a save moves to the kind that fits the specialty or the major.

## Specialties

- 115 of them in `src/data/tracks.json`, each with its own pay, hours, stress, needs and exits, and at least two decisions of its own.
- The game asks what you want to be known for once you have the years, twice at most. The Specialty page is always there.
- The first two years in one are free to change. After that a move costs performance and time toward the next promotion, and after five years a level. A close neighbor costs less, and going back to something you know is quick.
- One that pays more starts at 40% of the difference and gets there over two years.
- Years in the right one can open a job that normally asks for more. The checklist shows it.

## Internships and the resume

- The board has three groups: best fit for your major, related, and open to anyone. Every line has a real company, a city, hourly pay, hours, what it asks for and the jobs it helps you get.
- Meet what it asks for and it is yours. One each summer, and each is kept in `edu.interned` with its company. `edu.internships` still holds the plain kinds, because job requirements read them.
- One that helps your first job raises the offer, and sometimes the same company calls.
- My Resume shows school, then every internship, part-time job and full-time job newest first, then licenses and awards.

## How to change it

- **Internships:** a row in `internships.json`, the rules in `systems/intern.ts`. Every major needs two of its own. **Resume lines:** `resume.json`, two for each career and one for each part-time job. A new career needs its two lines or the data check stops you. The page is built in `engine/resume.ts`.

- **Interviews:** numbers, words and all 561 questions are in `interviews.json`, the rules in `systems/interview.ts` and `settle` in `systems/career.ts`. `use` says which list a career or group gets, and field jobs use the major. Add questions at the end of a list, because a life remembers them by place.
- **Career:** a row in `jobs.json` and a ladder in `paths.json`. Rules are requirements a player can see (`src/engine/req.ts`), never a hidden roll. `odds` on a top level sets how often that seat opens. Only write code in `src/engine/careers` if it needs its own rules, like the CPA or the match.
- **Specialty:** a row in `tracks`: the careers it belongs to, `pay` as a multiple, `hours`, `stress`, `needs`, `near` (cheap to move between) and `exits`. A `fellow` number makes it a training program. It needs two events in `events/tracks.json` with `when.track`. An event can move someone into one (`track`) or bring an offer from a rival (`poach`).
- **School or license exam:** programs are `graduate` in `schools.json`, exams are `exams` in `jobs.json`. Give a program a `goal` and it stays hidden until the player chooses it.
- **Special career** with no ladder of its own, like astronaut, still needs a row in `ladders` in `paths.json`, or My Job can't open it.
