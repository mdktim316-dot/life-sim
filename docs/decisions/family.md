# Family

## People

- Everyone has one of 12 personalities and a real job on one of the game's own ladders. Their year happens too: promotions, layoffs, retirement, weddings, babies. Only news about people you are close to reaches your log. A friend you drifted from is one line.
- Everyone the game makes up is female or male. Old saves keep the people they have, relationships included. "Same setup" from an old nonbinary life picks one of the two.
- 240 first names and 147 last names, so the same person does not keep turning up.
- **Work and money** on a grown child, their husband or wife, a grown grandchild or a sibling shows pay, savings, debts and net worth. It is an estimate, and the same number that person starts with if you play on as them. A spouse shares your account, and parents keep theirs private.

## Dating and marriage

- A player meets the opposite gender. Kids marry the opposite gender too, because any of them can be the next life. Marriages already in a save stay as they are. A sibling or friend can still marry anyone.
- **Meeting someone** is one of 50 scenes in `meet.json`, each tied to a school, a job, a friend, a city or a time of life, with somebody whose personality fits it and three choices. Asking works more often when the way you ask suits who they are, and when you already are what they look for. Some choices make a friend instead. No scene comes back in a life, and ones from your recent lives wait.
- **At most two of those turn up by themselves in a life**, five years apart. After that you look: People, Dating, then through friends, around campus, around work, something you do, or out in the city. Two looks a year. A switch on the same page turns dating off, and events for single people stop too.
- Dating starts at 18 and only offers adults. Three or four people are around each year, the same ones however often you look. Each says what they look for and how much of it. Meet the number and they say yes. Short by 12 or less is a coin toss, with the odds on the button. A matchmaker ($7,500) brings three who are easier to win over. Some years somebody just turns up.
- **Getting serious** runs on closeness, and the number is always shown: 56 to move in, 66 for a sure yes. Rings and weddings run from free to very expensive, and close parents help pay by how wealthy they are.
- **Marriage** joins both accounts, debts included. You file taxes together and one health plan covers everyone. Living together before a wedding splits the rent.
- A partner is a saver, even or a spender. Big purchases show what they think before you sign, and it moves closeness.
- **Work costs you at home.** Working harder every year with no time for a spouse gets a warning around 32 closeness and the papers under 18. In the sim about a third of marriages with no time in them end, against almost none that get a dinner now and then.
- **Divorce** has three ways out: give, mediate, court. With no prenup, what you built since the wedding is split. With one, each keeps what they earned. Ten years and a big pay gap brings alimony. Custody goes to whoever asks if they are close to the kids, and support follows New York's percentages everywhere.
- Employed spouses get raises of 1.5 to 4.5% inside their pay band, at 62% a year, or 22% in a recession.
- **A spouse never just stops working.** Each has an age in mind, from 59 to about 73, and brings it up 0 to 5 years ahead, different in every life. The card shows your free cash with and without that paycheck. You settle on this year, their year or a few more, or leave it to them. Asking for longer costs closeness. A card tells you the day it happens.
- Romance stays off the page. No scene goes further than dinner.

## Kids

- **Where they study** is picked in `systems/campus.ts` from every four-year school that would take them, weighted in `colleges.json` under `kids`: grades, what they want to study (which also decides the first job), home state or far away by personality, family money, and what the school is known for. A school a sibling went to counts for a twentieth, except for a 9% chance they follow family. Graduate schools work the same way.
- By birth, a fertility clinic, a surrogate, foster care or an agency. You name a baby from four names or type your own. Each costs about $10,600 a year before lifestyle and city, plus child care before school, and takes hours every week. A partner takes some of that.
- Raise them easygoing, steady or push hard. Pushing is better grades and a less happy kid. Part of them is just who they are. At 18 their grades decide between work, a trade and three kinds of college, and you choose how much to pay. A few go on to law, medical, dental or vet school.
- **Staying home.** Working couples with a child under five can talk about it. Both screens show the budget with and without that paycheck. Put it off once, split pickups, or take a year or until kindergarten. The same job and pay are waiting, to keep it simple.
- Sons-in-law, daughters-in-law and every grandchild are people with an age, a job and pay, family by family under the kids. If your child's husband or wife dies, your child can marry again.

## School and work history

- Everyone grown in your life has a page of their own: schools with a degree, major and GPA, and every employer with titles, promotions and why they left. It is made up once in `systems/past.ts`, saved in `person.past`, and added to as their years go by. Ages in it are theirs. Kids in school show a grade, a school and a GPA.
- `keepPasts` runs after every action and compares their job to the last line, so nothing else has to write to it. The numbers and the reasons people leave are `past` in `love.json`. Playing on as a child turns the same page into their resume.

## Dying and playing on

- Dying young without warning can happen and is rare. Nobody dies before 12. See [events](events.md) for health.
- **Any living child can be played**, whatever their age. Grandchildren up to 60. Past lives let you come back and pick another branch.
- They keep the stats you saw, their personality, school, work, marriage, kids, debts and savings, in the same city and the same economy. What was never tracked is filled in from pay, years and habits (`heirs.json`, our own numbers). Home prices drop back to normal, or every generation would start further behind.
- A minor starts in the right grade with the surviving parent or an aunt, who is only a name. Their share waits in a trust that moves with the market and opens at 18 with a card. An unused college fund goes in too.
- **My will**, in Profile, previews the split today: 0, 25, 50, 75 or 100% to the spouse, half unless you change it. The kids split the rest, and a dead child's kids share that part. With only a spouse or only kids, they get everything. Otherwise parents and siblings.
- Debts come out first and nobody inherits a shortfall. A business follows [its own rule](business.md). One thing can be kept in place of money: a paid-off car from 16, brokerage investments with a fresh cost basis, or the paid-off house if no spouse lives in it. A grandchild with no share can be left a car worth up to a quarter of the estate.
- The family tree follows the lives you played, with age, best job, net worth and first plate. Missing amounts stay unknown. Records compare across the family's finished lives on this device.
- 16 events need a continued life. A close parent's advice comes back. A distant one leaves resentment. An easygoing childhood with low discipline opens spending temptations.
- Playing on never carries a challenge, and plates count only what came after.

## Your parents

- **Two parents have real careers.** Raises, promotions paced by the usual years at each step, layoffs, and a new job within two years. Staying home with the kids and retiring are their own status, never Between jobs. The log says so when a parent's year brings news.
- **Any kind of work is as likely as any other** that fits the family you picked. At birth the game picks the work first and then how far along they are.
- **Family money is what they earn and save** (`life.folks`). It follows real pay slowly, moves one level at a time and at most every two years, and stops moving when they retire. The lines rise as parents age, so an average career stays put. Layoffs in events change the job, and the job changes the money, so nothing counts twice.
- They have a home in a real neighborhood and one or two cars, shown under Homes and Cars. The car you are handed at 16 is theirs. What they leave is their savings and the paid-off part of the house, less their last years.
- **A parent in the same field** lowers the network and grades a job or internship asks for. It never replaces a degree or a license, and the list of needs says so.

## How to change it

- Parents' money is `folks` in `family.json` and `systems/folks.ts`. `systems/people.ts` runs everybody's work year. `systems/past.ts` keeps the page: `leaveWork` and `startWork` are the only ways to end or start a job by hand.

- Personalities, dating, weddings, divorce and kids are in `love.json`, with three ways to bring up each big talk in `cards`. Scenes are in `meet.json`: `place` is where you find it, `when` who can get it, `who` the personalities that fit, and an `ask` needs `likes` and a `no`. Things to do with someone are `people` in `activities.json`, with `roles` and, for kids, `kidAge`. Log lines about two people say "we" where they mean both.
- Spouse retirement is `retire` in `love.json` and `systems/retireTalk.ts`. The ages sit in `memory.flags`, so the save did not change shape.
- Playing on is `heirs.json` and `src/engine/heir.ts`. Everything the next life needs travels in `setup.from`, so the same setup and seed give the same life. A new career works by itself if its rules name the license it needs. Add its major to `majors` if a kid could hold it.
