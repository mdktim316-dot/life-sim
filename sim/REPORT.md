# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,190 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $406k | $3.87M | $16.34M | $654k | 58 | 51 | 80 | 556 / 625 / 674 |
| accounting, spender | $51k | $737k | $4.76M | $647k | 59 | 56 | 71 | 458 / 573 / 669 |
| banking, saver | $1.60M | $12.97M | $41.40M | $632k | 55 | 54 | 75 | 508 / 577 / 656 |
| banking, spender | $603k | $5.33M | $16.77M | $645k | 64 | 56 | 72 | 505 / 586 / 645 |
| medicine, saver | -$379k | $3.95M | $22.23M | $849k | 57 | 55 | 77 | 638 / 695 / 763 |
| medicine, spender | -$380k | $1.03M | $7.43M | $883k | 66 | 56 | 77 | 603 / 733 / 773 |
| trade, saver | $558k | $2.47M | $9.05M | $197k | 61 | 44 | 78 | 607 / 677 / 738 |
| trade, spender | $84k | $382k | $1.16M | $164k | 58 | 51 | 71 | 458 / 540 / 703 |
| teaching, saver | $120k | $952k | $3.65M | $134k | 63 | 49 | 83 | 571 / 768 / 828 |
| teaching, spender | $5k | $99k | $40k | $137k | 55 | 56 | 66 | 460 / 553 / 688 |
| retail, saver | $294k | $1.39M | $4.38M | $145k | 57 | 49 | 81 | 500 / 646 / 695 |
| retail, spender | $35k | $202k | $649k | $148k | 46 | 56 | 70 | 344 / 432 / 581 |
| military, saver | $344k | $1.82M | $6.38M | $118k | 59 | 46 | 86 | 668 / 748 / 776 |
| military, spender | $127k | $456k | $1.53M | $124k | 69 | 47 | 88 | 713 / 792 / 835 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 92.4% partner or CFO | 98% | $661k | 69 | 52 | 21 | 81 |
| accounting, steady | 0%  | 40% | $171k | 55 | 69 | 71 | 87 |
| accounting, coasts | 0%  | 39% | $157k | 45 | 76 | 94 | 88 |
| banking, works hard | 100% managing director or PE partner | 100% | $637k | 75 | 45 | 24 | 75 |
| banking, steady | 0%  | 50% | $306k | 65 | 60 | 57 | 82 |
| banking, coasts | 0%  | 34% | $225k | 57 | 66 | 77 | 87 |
| medicine, works hard | 90.8% department chief | 95% | $850k | 74 | 50 | 27 | 79 |
| medicine, steady | 0%  | 50% | $754k | 65 | 61 | 56 | 81 |
| medicine, coasts | 0%  | 50% | $718k | 53 | 73 | 94 | 85 |
| trade, works hard | 77.9% superintendent | 99% | $198k | 58 | 60 | 33 | 79 |
| trade, steady | 0%  | 67% | $128k | 42 | 78 | 88 | 80 |
| trade, coasts | 0%  | 58% | $112k | 35 | 79 | 97 | 81 |
| teaching, works hard | 83.1% principal | 94% | $134k | 65 | 62 | 43 | 83 |
| teaching, steady | 0%  | 33% | $100k | 48 | 77 | 84 | 85 |
| teaching, coasts | 0%  | 33% | $94k | 40 | 77 | 94 | 86 |
| retail, works hard | 91.1% district manager | 98% | $146k | 64 | 51 | 48 | 82 |
| retail, steady | 0%  | 72% | $86k | 56 | 57 | 79 | 82 |
| retail, coasts | 0%  | 51% | $60k | 56 | 51 | 90 | 80 |
| military, works hard | 85.6% master sergeant or colonel | 95% | $118k | 60 | 51 | 35 | 87 |
| military, steady | 0%  | 67% | $85k | 46 | 69 | 77 | 86 |
| military, coasts | 0%  | 39% | $56k | 35 | 72 | 88 | 84 |
| law, works hard | 89.7% partner, general counsel or district attorney | 97% | $2.22M | 70 | 52 | 21 | 77 |
| law, steady | 0%  | 25% | $385k | 58 | 70 | 78 | 83 |
| law, coasts | 0%  | 0% | $269k | 49 | 78 | 95 | 83 |
| tech, works hard | 96.4% CTO or distinguished engineer | 99% | $609k | 61 | 65 | 45 | 83 |
| tech, steady | 0%  | 40% | $239k | 44 | 81 | 88 | 85 |
| tech, coasts | 0%  | 23% | $180k | 34 | 82 | 95 | 85 |
| nursing, works hard | 89.7% chief nursing officer | 97% | $327k | 65 | 65 | 39 | 79 |
| nursing, steady | 0%  | 25% | $142k | 51 | 79 | 87 | 86 |
| nursing, coasts | 0%  | 25% | $131k | 43 | 85 | 98 | 86 |
| dental, works hard | 91.5% regional dental director | 97% | $390k | 61 | 66 | 48 | 81 |
| dental, steady | 0%  | 33% | $255k | 52 | 71 | 79 | 80 |
| dental, coasts | 0%  | 23% | $231k | 49 | 70 | 91 | 81 |
| pharmacy, works hard | 85.7% director of pharmacy | 95% | $292k | 63 | 59 | 45 | 80 |
| pharmacy, steady | 0%  | 33% | $197k | 53 | 69 | 78 | 87 |
| pharmacy, coasts | 0%  | 31% | $182k | 46 | 73 | 92 | 84 |
| vet, works hard | 87% medical director | 96% | $287k | 63 | 65 | 47 | 84 |
| vet, steady | 0%  | 33% | $202k | 51 | 76 | 81 | 83 |
| vet, coasts | 0%  | 24% | $178k | 46 | 77 | 92 | 85 |
| pilot, works hard | 91.4% chief pilot | 98% | $553k | 60 | 67 | 36 | 86 |
| pilot, steady | 0%  | 60% | $289k | 46 | 86 | 87 | 89 |
| pilot, coasts | 0%  | 53% | $227k | 45 | 83 | 98 | 88 |
| police, works hard | 82.5% chief of police | 96% | $255k | 67 | 55 | 26 | 78 |
| police, steady | 0%  | 40% | $146k | 53 | 74 | 87 | 84 |
| police, coasts | 0%  | 22% | $108k | 46 | 75 | 96 | 85 |
| fire, works hard | 91.1% fire chief | 98% | $248k | 64 | 64 | 31 | 82 |
| fire, steady | 0%  | 40% | $114k | 46 | 82 | 86 | 81 |
| fire, coasts | 0%  | 26% | $87k | 42 | 80 | 95 | 82 |
| sales, works hard | 84.2% vice president of sales | 97% | $372k | 65 | 58 | 35 | 78 |
| sales, steady | 0%  | 40% | $148k | 47 | 76 | 88 | 82 |
| sales, coasts | 0%  | 27% | $108k | 38 | 76 | 95 | 82 |
| property, works hard | 86.2% managing broker | 95% | $317k | 62 | 61 | 38 | 81 |
| property, steady | 0%  | 33% | $149k | 45 | 77 | 87 | 82 |
| property, coasts | 0%  | 33% | $137k | 38 | 78 | 93 | 80 |
| chef, works hard | 89.8% executive chef | 97% | $166k | 66 | 49 | 17 | 80 |
| chef, steady | 0%  | 50% | $77k | 58 | 60 | 74 | 81 |
| chef, coasts | 0%  | 47% | $71k | 57 | 58 | 87 | 78 |
| engineer, works hard | 94.9% chief engineer | 99% | $375k | 59 | 70 | 58 | 84 |
| engineer, steady | 0%  | 40% | $177k | 41 | 81 | 88 | 84 |
| engineer, coasts | 0%  | 35% | $162k | 31 | 82 | 96 | 86 |
| mba, works hard | 94.7% senior partner or MD | 99% | $1.05M | 68 | 52 | 18 | 80 |
| mba, steady | 0%  | 29% | $213k | 56 | 69 | 62 | 88 |
| mba, coasts | 0%  | 26% | $202k | 47 | 76 | 75 | 87 |
| restaurant, works hard | 96.4% no top seat | 100% | $330k | 69 | 49 | 17 | 77 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 64 | 80 | 82 |
| restaurant, coasts | 0%  | 49% | $74k | 52 | 65 | 92 | 82 |
| cleaning, works hard | 0% no top seat | 100% | $235k | 60 | 62 | 28 | 83 |
| cleaning, steady | 0%  | 51% | $68k | 55 | 59 | 77 | 82 |
| cleaning, coasts | 0%  | 38% | $60k | 52 | 61 | 95 | 84 |
| startup, works hard | 77.4% public company | 92% | $753k | 69 | 53 | 26 | 82 |
| startup, steady | 0%  | 40% | $221k | 63 | 56 | 71 | 84 |
| startup, coasts | 0%  | 21% | $160k | 55 | 61 | 88 | 86 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 90.5%
- banking: 94.7% worked in investment banking
- bankers who made managing director: 78.2%. Private equity: 0%
- best single year of pay in banking: $2.85M
- medicine: 100% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.3% became a journeyman
- trade lives that earned the master license: 98.7%. Ran their own shop: 49.3%
- teaching: 98.7% taught 20 or more years
- retail: 96.7% made store manager
- military: 99.3% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 98.3% joined the police
- fire: 96.7% joined the fire department
- sales: 98.3% worked in sales
- property: 100% sold real estate
- chef: 100% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 81.7% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.3%
- Went bankrupt: 8%
- Years in a recession: 15.3%
- First full year of pay: accounting $89k, banking $211k, medicine $68k, trade $55k, teaching $55k, retail $33k, military $32k, law $272k, tech $111k, nursing $108k, dental $183k, pharmacy $162k, vet $146k, pilot $57k, police $79k, fire $66k, sales $156k, property $66k, chef $46k, engineer $91k, mba $97k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $547k, banking $1.47M, medicine $797k, trade $197k, teaching $137k, retail $147k, military $108k, law $1.63M, tech $809k, nursing $335k, dental $370k, pharmacy $279k, vet $280k, pilot $592k, police $241k, fire $270k, sales $618k, property $342k, chef $163k, engineer $281k, mba $1.78M, restaurant $162k, cleaning $212k, startup $209k
- A steady accountant saver passes $1 million at 36 (middle), and 99.3% get there by 60
- Middle life at 30: health 78, happiness 68, stress 62. 45: health 70, happiness 61, stress 62. 60: health 64, happiness 67, stress 28. 75: health 58, happiness 70, stress 25
- Average points: Happiness 151 of 250, Wealth 173 of 200, Health 124 of 150, Relationships 106 of 150, Impact 78 of 150, Goals 40 of 100
- Best score: 921. Worst: 243. Over 900: 0.2%
- Events seen at least once: 202. Least seen: inventory_breaks (16), trust_opens (17), trust_opens_small (17), inventory_count (25), b_plus (33), trust_papers (34)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
