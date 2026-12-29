# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,190 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $387k | $3.84M | $16.33M | $651k | 59 | 51 | 81 | 560 / 629 / 681 |
| accounting, spender | $54k | $772k | $4.59M | $644k | 59 | 56 | 70 | 452 / 574 / 664 |
| banking, saver | $1.55M | $13.36M | $41.53M | $636k | 55 | 55 | 74 | 512 / 572 / 664 |
| banking, spender | $598k | $5.35M | $16.44M | $644k | 64 | 56 | 72 | 513 / 589 / 646 |
| medicine, saver | -$381k | $3.88M | $22.15M | $849k | 57 | 55 | 77 | 639 / 696 / 760 |
| medicine, spender | -$380k | $1.01M | $7.15M | $883k | 66 | 56 | 76 | 589 / 729 / 773 |
| trade, saver | $562k | $2.40M | $8.30M | $197k | 61 | 44 | 78 | 614 / 684 / 735 |
| trade, spender | $87k | $384k | $1.09M | $163k | 58 | 51 | 69 | 442 / 540 / 691 |
| teaching, saver | $119k | $852k | $3.11M | $134k | 64 | 49 | 83 | 623 / 779 / 830 |
| teaching, spender | $4k | $93k | $36k | $137k | 54 | 56 | 66 | 457 / 553 / 688 |
| retail, saver | $289k | $1.34M | $3.78M | $144k | 57 | 49 | 80 | 498 / 646 / 693 |
| retail, spender | $38k | $203k | $654k | $147k | 46 | 56 | 69 | 346 / 431 / 575 |
| military, saver | $344k | $1.82M | $6.38M | $118k | 59 | 46 | 86 | 668 / 748 / 776 |
| military, spender | $127k | $456k | $1.53M | $124k | 69 | 47 | 88 | 713 / 792 / 835 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 91.7% partner or CFO | 98% | $652k | 69 | 52 | 21 | 82 |
| accounting, steady | 0%  | 40% | $171k | 55 | 69 | 71 | 85 |
| accounting, coasts | 0%  | 39% | $155k | 46 | 76 | 94 | 87 |
| banking, works hard | 100% managing director or PE partner | 100% | $638k | 75 | 45 | 23 | 75 |
| banking, steady | 0%  | 50% | $305k | 65 | 60 | 57 | 84 |
| banking, coasts | 0%  | 35% | $225k | 57 | 66 | 78 | 87 |
| medicine, works hard | 91.5% department chief | 96% | $849k | 74 | 51 | 26 | 77 |
| medicine, steady | 0%  | 50% | $754k | 65 | 61 | 56 | 81 |
| medicine, coasts | 0%  | 50% | $715k | 53 | 73 | 93 | 85 |
| trade, works hard | 77.1% superintendent | 99% | $198k | 58 | 60 | 32 | 80 |
| trade, steady | 0%  | 67% | $128k | 43 | 78 | 87 | 80 |
| trade, coasts | 0%  | 59% | $108k | 35 | 78 | 97 | 80 |
| teaching, works hard | 83.2% principal | 94% | $134k | 65 | 63 | 42 | 83 |
| teaching, steady | 0%  | 33% | $100k | 48 | 77 | 84 | 85 |
| teaching, coasts | 0%  | 33% | $94k | 40 | 77 | 94 | 86 |
| retail, works hard | 92.4% district manager | 98% | $144k | 64 | 51 | 48 | 81 |
| retail, steady | 0%  | 72% | $85k | 56 | 56 | 78 | 80 |
| retail, coasts | 0%  | 51% | $60k | 56 | 50 | 90 | 80 |
| military, works hard | 85.6% master sergeant or colonel | 95% | $118k | 60 | 51 | 35 | 87 |
| military, steady | 0%  | 67% | $85k | 46 | 69 | 77 | 86 |
| military, coasts | 0%  | 39% | $56k | 35 | 72 | 88 | 84 |
| law, works hard | 89.7% partner, general counsel or district attorney | 97% | $2.22M | 70 | 52 | 22 | 79 |
| law, steady | 0%  | 25% | $384k | 58 | 70 | 77 | 83 |
| law, coasts | 0%  | 0% | $269k | 49 | 78 | 95 | 83 |
| tech, works hard | 98.2% CTO or distinguished engineer | 100% | $611k | 61 | 65 | 45 | 83 |
| tech, steady | 0%  | 40% | $239k | 44 | 80 | 87 | 85 |
| tech, coasts | 0%  | 24% | $179k | 34 | 82 | 94 | 85 |
| nursing, works hard | 89.7% chief nursing officer | 97% | $327k | 65 | 65 | 38 | 79 |
| nursing, steady | 0%  | 25% | $142k | 52 | 79 | 86 | 82 |
| nursing, coasts | 0%  | 25% | $135k | 44 | 84 | 97 | 84 |
| dental, works hard | 91.5% regional dental director | 97% | $391k | 61 | 66 | 48 | 81 |
| dental, steady | 0%  | 33% | $255k | 52 | 71 | 79 | 80 |
| dental, coasts | 0%  | 23% | $235k | 49 | 70 | 90 | 80 |
| pharmacy, works hard | 85.7% director of pharmacy | 95% | $292k | 64 | 59 | 44 | 83 |
| pharmacy, steady | 0%  | 33% | $196k | 53 | 69 | 78 | 87 |
| pharmacy, coasts | 0%  | 30% | $182k | 47 | 72 | 92 | 87 |
| vet, works hard | 87% medical director | 96% | $287k | 63 | 65 | 47 | 84 |
| vet, steady | 0%  | 33% | $202k | 52 | 75 | 81 | 83 |
| vet, coasts | 0%  | 23% | $175k | 46 | 77 | 92 | 84 |
| pilot, works hard | 91.4% chief pilot | 98% | $552k | 60 | 66 | 35 | 84 |
| pilot, steady | 0%  | 60% | $289k | 46 | 86 | 87 | 88 |
| pilot, coasts | 0%  | 53% | $227k | 45 | 83 | 99 | 88 |
| police, works hard | 82.1% chief of police | 96% | $256k | 67 | 55 | 26 | 78 |
| police, steady | 0%  | 40% | $147k | 53 | 73 | 87 | 84 |
| police, coasts | 0%  | 22% | $109k | 46 | 75 | 95 | 85 |
| fire, works hard | 91.1% fire chief | 98% | $248k | 64 | 64 | 30 | 82 |
| fire, steady | 0%  | 40% | $117k | 46 | 82 | 86 | 82 |
| fire, coasts | 0%  | 27% | $91k | 42 | 81 | 95 | 85 |
| sales, works hard | 84.2% vice president of sales | 97% | $372k | 65 | 58 | 36 | 78 |
| sales, steady | 0%  | 40% | $149k | 48 | 75 | 88 | 81 |
| sales, coasts | 0%  | 29% | $117k | 38 | 76 | 95 | 82 |
| property, works hard | 86.2% managing broker | 95% | $315k | 62 | 60 | 38 | 82 |
| property, steady | 0%  | 33% | $149k | 45 | 77 | 86 | 82 |
| property, coasts | 0%  | 33% | $137k | 39 | 78 | 93 | 80 |
| chef, works hard | 89.8% executive chef | 97% | $166k | 66 | 49 | 17 | 81 |
| chef, steady | 0%  | 50% | $76k | 58 | 60 | 74 | 82 |
| chef, coasts | 0%  | 47% | $70k | 58 | 57 | 86 | 78 |
| engineer, works hard | 94.9% chief engineer | 99% | $375k | 59 | 70 | 56 | 84 |
| engineer, steady | 0%  | 40% | $177k | 41 | 81 | 87 | 84 |
| engineer, coasts | 0%  | 35% | $166k | 33 | 82 | 94 | 84 |
| mba, works hard | 94.7% senior partner or MD | 99% | $1.05M | 68 | 52 | 17 | 78 |
| mba, steady | 0%  | 29% | $213k | 56 | 69 | 62 | 87 |
| mba, coasts | 0%  | 25% | $200k | 47 | 76 | 74 | 86 |
| restaurant, works hard | 96.4% no top seat | 100% | $338k | 69 | 49 | 17 | 78 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 65 | 79 | 81 |
| restaurant, coasts | 0%  | 49% | $74k | 52 | 65 | 91 | 82 |
| cleaning, works hard | 0% no top seat | 100% | $237k | 60 | 62 | 28 | 79 |
| cleaning, steady | 0%  | 48% | $68k | 58 | 55 | 73 | 84 |
| cleaning, coasts | 0%  | 38% | $60k | 52 | 60 | 95 | 84 |
| startup, works hard | 77.8% public company | 92% | $777k | 69 | 53 | 26 | 83 |
| startup, steady | 0%  | 40% | $219k | 65 | 52 | 68 | 83 |
| startup, coasts | 0%  | 21% | $160k | 55 | 60 | 87 | 86 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 89.9%
- banking: 95.3% worked in investment banking
- bankers who made managing director: 83.9%. Private equity: 0%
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
- retail: 96% made store manager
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
- restaurant: 78.3% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.3%
- Went bankrupt: 8.2%
- Years in a recession: 15.3%
- First full year of pay: accounting $89k, banking $211k, medicine $68k, trade $55k, teaching $55k, retail $33k, military $32k, law $272k, tech $111k, nursing $108k, dental $183k, pharmacy $162k, vet $146k, pilot $57k, police $79k, fire $66k, sales $156k, property $66k, chef $46k, engineer $91k, mba $97k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $550k, banking $2.06M, medicine $797k, trade $197k, teaching $137k, retail $148k, military $108k, law $1.62M, tech $809k, nursing $323k, dental $370k, pharmacy $279k, vet $280k, pilot $592k, police $241k, fire $270k, sales $618k, property $342k, chef $163k, engineer $281k, mba $1.79M, restaurant $165k, cleaning $211k, startup $218k
- A steady accountant saver passes $1 million at 36 (middle), and 99.3% get there by 60
- Middle life at 30: health 78, happiness 67, stress 62. 45: health 70, happiness 61, stress 62. 60: health 64, happiness 67, stress 30. 75: health 57, happiness 71, stress 26
- Average points: Happiness 151 of 250, Wealth 172 of 200, Health 124 of 150, Relationships 105 of 150, Impact 78 of 150, Goals 42 of 100
- Best score: 915. Worst: 243. Over 900: 0.2%
- Events seen at least once: 202. Least seen: inventory_breaks (16), trust_opens (17), trust_opens_small (17), inventory_count (24), b_plus (33), trust_papers (34)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
