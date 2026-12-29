# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,453 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $407k | $3.88M | $17.75M | $645k | 59 | 51 | 81 | 586 / 643 / 691 |
| accounting, spender | $56k | $693k | $4.65M | $648k | 59 | 56 | 69 | 462 / 568 / 674 |
| banking, saver | $1.59M | $13.37M | $44.70M | $630k | 56 | 54 | 73 | 524 / 588 / 670 |
| banking, spender | $615k | $4.38M | $15.48M | $637k | 65 | 56 | 72 | 529 / 604 / 666 |
| medicine, saver | -$379k | $3.90M | $22.86M | $848k | 57 | 55 | 78 | 652 / 703 / 768 |
| medicine, spender | -$376k | $1.02M | $7.25M | $887k | 66 | 57 | 77 | 605 / 738 / 779 |
| trade, saver | $568k | $2.39M | $8.79M | $199k | 62 | 44 | 79 | 623 / 694 / 753 |
| trade, spender | $93k | $380k | $1.27M | $163k | 59 | 51 | 68 | 457 / 572 / 697 |
| teaching, saver | $118k | $964k | $4.06M | $133k | 64 | 49 | 83 | 593 / 774 / 827 |
| teaching, spender | $4k | $96k | $41k | $136k | 54 | 56 | 69 | 463 / 548 / 657 |
| retail, saver | $301k | $1.45M | $4.35M | $144k | 58 | 48 | 83 | 529 / 655 / 717 |
| retail, spender | $37k | $211k | $738k | $149k | 48 | 56 | 71 | 369 / 477 / 634 |
| military, saver | $353k | $1.89M | $6.71M | $118k | 59 | 47 | 88 | 688 / 758 / 803 |
| military, spender | $132k | $466k | $1.53M | $124k | 69 | 47 | 88 | 724 / 802 / 840 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 93.8% partner or CFO | 99% | $648k | 69 | 54 | 23 | 81 |
| accounting, steady | 0%  | 40% | $170k | 54 | 71 | 74 | 87 |
| accounting, coasts | 0%  | 37% | $149k | 45 | 77 | 94 | 88 |
| banking, works hard | 100% managing director or PE partner | 100% | $631k | 75 | 47 | 26 | 75 |
| banking, steady | 0%  | 50% | $305k | 65 | 62 | 59 | 81 |
| banking, coasts | 0%  | 31% | $223k | 58 | 68 | 78 | 87 |
| medicine, works hard | 90.9% department chief | 95% | $849k | 75 | 51 | 29 | 78 |
| medicine, steady | 0%  | 50% | $755k | 65 | 62 | 58 | 80 |
| medicine, coasts | 0%  | 50% | $710k | 53 | 73 | 94 | 85 |
| trade, works hard | 77.3% superintendent | 99% | $200k | 58 | 61 | 34 | 79 |
| trade, steady | 0%  | 67% | $129k | 43 | 79 | 88 | 81 |
| trade, coasts | 0%  | 57% | $112k | 35 | 80 | 97 | 82 |
| teaching, works hard | 83.1% principal | 94% | $134k | 65 | 63 | 45 | 84 |
| teaching, steady | 0%  | 33% | $100k | 48 | 77 | 85 | 83 |
| teaching, coasts | 0%  | 33% | $94k | 41 | 77 | 94 | 84 |
| retail, works hard | 94.5% district manager | 99% | $145k | 64 | 52 | 48 | 83 |
| retail, steady | 0%  | 72% | $84k | 57 | 56 | 79 | 83 |
| retail, coasts | 0%  | 50% | $59k | 56 | 51 | 90 | 81 |
| military, works hard | 85.5% master sergeant or colonel | 95% | $118k | 61 | 52 | 36 | 88 |
| military, steady | 0%  | 67% | $85k | 47 | 69 | 80 | 86 |
| military, coasts | 0%  | 45% | $56k | 36 | 72 | 89 | 85 |
| law, works hard | 89.3% partner, general counsel or district attorney | 97% | $2.21M | 70 | 53 | 24 | 78 |
| law, steady | 0%  | 25% | $379k | 59 | 71 | 78 | 83 |
| law, coasts | 0%  | 3% | $267k | 49 | 79 | 95 | 80 |
| tech, works hard | 98.2% CTO or distinguished engineer | 100% | $608k | 61 | 66 | 44 | 84 |
| tech, steady | 0%  | 40% | $234k | 45 | 81 | 88 | 85 |
| tech, coasts | 0%  | 24% | $175k | 35 | 83 | 95 | 85 |
| nursing, works hard | 91.4% chief nursing officer | 98% | $328k | 65 | 66 | 39 | 80 |
| nursing, steady | 0%  | 25% | $140k | 52 | 79 | 87 | 87 |
| nursing, coasts | 0%  | 25% | $131k | 44 | 85 | 98 | 87 |
| dental, works hard | 91.5% regional dental director | 97% | $388k | 61 | 67 | 51 | 81 |
| dental, steady | 0%  | 33% | $251k | 52 | 72 | 82 | 80 |
| dental, coasts | 0%  | 23% | $229k | 48 | 71 | 93 | 81 |
| pharmacy, works hard | 84.2% director of pharmacy | 95% | $292k | 63 | 61 | 46 | 83 |
| pharmacy, steady | 0%  | 33% | $193k | 54 | 69 | 79 | 84 |
| pharmacy, coasts | 0%  | 28% | $180k | 47 | 73 | 92 | 87 |
| vet, works hard | 87% medical director | 96% | $290k | 63 | 66 | 48 | 84 |
| vet, steady | 0%  | 33% | $197k | 51 | 76 | 81 | 84 |
| vet, coasts | 0%  | 26% | $175k | 46 | 78 | 92 | 83 |
| pilot, works hard | 91.4% chief pilot | 98% | $551k | 60 | 68 | 36 | 87 |
| pilot, steady | 0%  | 60% | $285k | 47 | 85 | 88 | 88 |
| pilot, coasts | 0%  | 54% | $228k | 44 | 84 | 98 | 88 |
| police, works hard | 84.2% chief of police | 97% | $254k | 67 | 56 | 29 | 81 |
| police, steady | 0%  | 40% | $147k | 53 | 74 | 87 | 85 |
| police, coasts | 0%  | 24% | $106k | 47 | 75 | 94 | 85 |
| fire, works hard | 90.9% fire chief | 98% | $245k | 64 | 65 | 32 | 82 |
| fire, steady | 0%  | 40% | $114k | 47 | 81 | 88 | 82 |
| fire, coasts | 0%  | 26% | $87k | 43 | 79 | 94 | 82 |
| sales, works hard | 84.2% vice president of sales | 97% | $376k | 65 | 59 | 36 | 79 |
| sales, steady | 0%  | 40% | $148k | 48 | 76 | 89 | 85 |
| sales, coasts | 0%  | 32% | $124k | 39 | 78 | 95 | 82 |
| property, works hard | 87.9% managing broker | 96% | $316k | 62 | 62 | 38 | 82 |
| property, steady | 0%  | 33% | $150k | 45 | 79 | 88 | 83 |
| property, coasts | 0%  | 33% | $138k | 39 | 79 | 95 | 82 |
| chef, works hard | 89.7% executive chef | 97% | $166k | 67 | 50 | 20 | 83 |
| chef, steady | 0%  | 50% | $76k | 58 | 62 | 77 | 82 |
| chef, coasts | 0%  | 48% | $70k | 56 | 60 | 85 | 79 |
| engineer, works hard | 94.9% chief engineer | 99% | $375k | 60 | 71 | 57 | 85 |
| engineer, steady | 0%  | 40% | $180k | 41 | 83 | 87 | 86 |
| engineer, coasts | 0%  | 38% | $166k | 32 | 83 | 95 | 86 |
| mba, works hard | 94.7% senior partner or MD | 99% | $1.05M | 68 | 54 | 21 | 78 |
| mba, steady | 0%  | 27% | $212k | 56 | 71 | 65 | 84 |
| mba, coasts | 0%  | 25% | $199k | 48 | 76 | 77 | 84 |
| restaurant, works hard | 93% no top seat | 100% | $343k | 69 | 50 | 20 | 77 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 65 | 79 | 84 |
| restaurant, coasts | 0%  | 50% | $73k | 53 | 64 | 90 | 84 |
| cleaning, works hard | 0% no top seat | 100% | $231k | 60 | 63 | 30 | 82 |
| cleaning, steady | 0%  | 51% | $67k | 56 | 59 | 76 | 83 |
| cleaning, coasts | 0%  | 37% | $59k | 53 | 60 | 95 | 84 |
| startup, works hard | 71.7% public company | 90% | $758k | 69 | 54 | 28 | 83 |
| startup, steady | 0%  | 40% | $223k | 64 | 54 | 70 | 85 |
| startup, coasts | 0%  | 21% | $161k | 53 | 64 | 87 | 85 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 100% | 0% | 1.7 | 95.2% | $3.22M | $17.71M | 66 | 689 |
| accounting, works hard, no time at home | 96% | 41.7% | 1.8 | 94.5% | $3.37M | $16.52M | 56 | 665 |
| teaching, steady, makes time | 97.4% | 0% | 1.6 | 100% | $382k | $1.47M | 84 | 838 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $186k | $1.11M | 54 | 517 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 91.3%
- banking: 97.3% worked in investment banking
- bankers who made managing director: 80.1%. Private equity: 0%
- best single year of pay in banking: $3.08M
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
- military: 98.7% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 98.3% joined the police
- fire: 95% joined the fire department
- sales: 98.3% worked in sales
- property: 100% sold real estate
- chef: 100% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 81.7% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.2%
- Went bankrupt: 6.5%
- Years in a recession: 17.3%
- First full year of pay: accounting $89k, banking $209k, medicine $68k, trade $55k, teaching $55k, retail $33k, military $32k, law $272k, tech $110k, nursing $106k, dental $182k, pharmacy $162k, vet $146k, pilot $57k, police $79k, fire $66k, sales $153k, property $65k, chef $46k, engineer $92k, mba $98k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $544k, banking $1.82M, medicine $797k, trade $197k, teaching $137k, retail $148k, military $108k, law $1.60M, tech $808k, nursing $332k, dental $369k, pharmacy $277k, vet $280k, pilot $592k, police $241k, fire $272k, sales $627k, property $346k, chef $159k, engineer $281k, mba $1.75M, restaurant $164k, cleaning $202k, startup $203k
- A steady accountant saver passes $1 million at 36 (middle), and 99.3% get there by 60
- Middle life at 30: health 78, happiness 68, stress 62. 45: health 69, happiness 62, stress 62. 60: health 63, happiness 68, stress 29. 75: health 57, happiness 71, stress 25
- Average points: Happiness 153 of 250, Wealth 173 of 200, Health 124 of 150, Relationships 107 of 150, Impact 85 of 150, Goals 40 of 100
- Best score: 938. Worst: 275. Over 900: 0.5%
- Events seen at least once: 313. Least seen: late_again (2), eco_options (5), inventory_breaks (6), guest_list (12), ex_invites (13), cold_feet (14)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
