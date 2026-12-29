# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,453 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $453k | $4.20M | $20.07M | $645k | 60 | 51 | 82 | 581 / 645 / 691 |
| accounting, spender | $53k | $719k | $4.53M | $632k | 59 | 56 | 70 | 462 / 567 / 678 |
| banking, saver | $1.78M | $14.97M | $48.72M | $631k | 56 | 54 | 74 | 526 / 591 / 682 |
| banking, spender | $633k | $4.93M | $16.45M | $635k | 65 | 56 | 72 | 520 / 609 / 661 |
| medicine, saver | -$337k | $4.39M | $27.17M | $848k | 58 | 54 | 78 | 655 / 713 / 765 |
| medicine, spender | -$375k | $1.02M | $7.35M | $886k | 66 | 57 | 77 | 597 / 739 / 780 |
| trade, saver | $599k | $2.56M | $9.44M | $199k | 62 | 44 | 78 | 624 / 694 / 750 |
| trade, spender | $96k | $351k | $1.12M | $162k | 58 | 51 | 70 | 461 / 555 / 688 |
| teaching, saver | $148k | $1.01M | $3.87M | $134k | 65 | 48 | 83 | 622 / 774 / 828 |
| teaching, spender | $4k | $95k | $44k | $139k | 55 | 56 | 68 | 465 / 551 / 657 |
| retail, saver | $312k | $1.53M | $4.99M | $144k | 58 | 48 | 82 | 531 / 655 / 720 |
| retail, spender | $37k | $205k | $780k | $149k | 48 | 56 | 71 | 373 / 460 / 606 |
| military, saver | $370k | $2.03M | $7.11M | $118k | 59 | 47 | 88 | 690 / 759 / 803 |
| military, spender | $141k | $492k | $1.64M | $124k | 69 | 47 | 88 | 724 / 806 / 840 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 93.8% partner or CFO | 99% | $648k | 69 | 54 | 24 | 82 |
| accounting, steady | 0%  | 40% | $167k | 54 | 72 | 75 | 87 |
| accounting, coasts | 0%  | 36% | $149k | 45 | 78 | 94 | 87 |
| banking, works hard | 100% managing director or PE partner | 100% | $633k | 74 | 48 | 26 | 75 |
| banking, steady | 0%  | 50% | $305k | 65 | 62 | 60 | 84 |
| banking, coasts | 0%  | 30% | $222k | 58 | 68 | 78 | 85 |
| medicine, works hard | 89.5% department chief | 95% | $849k | 74 | 53 | 29 | 78 |
| medicine, steady | 0%  | 50% | $754k | 64 | 64 | 59 | 82 |
| medicine, coasts | 0%  | 50% | $713k | 53 | 75 | 95 | 86 |
| trade, works hard | 76.6% superintendent | 99% | $200k | 58 | 61 | 34 | 79 |
| trade, steady | 0%  | 67% | $127k | 43 | 79 | 88 | 81 |
| trade, coasts | 0%  | 59% | $112k | 35 | 80 | 97 | 82 |
| teaching, works hard | 83.1% principal | 94% | $134k | 65 | 65 | 45 | 85 |
| teaching, steady | 0%  | 33% | $100k | 48 | 79 | 86 | 85 |
| teaching, coasts | 0%  | 33% | $93k | 39 | 79 | 95 | 86 |
| retail, works hard | 94.5% district manager | 99% | $145k | 63 | 52 | 48 | 83 |
| retail, steady | 0%  | 72% | $85k | 57 | 56 | 78 | 84 |
| retail, coasts | 0%  | 50% | $60k | 56 | 51 | 90 | 81 |
| military, works hard | 85.5% master sergeant or colonel | 95% | $118k | 61 | 52 | 36 | 88 |
| military, steady | 0%  | 67% | $85k | 47 | 69 | 80 | 86 |
| military, coasts | 0%  | 45% | $56k | 36 | 72 | 89 | 84 |
| law, works hard | 89.5% partner, general counsel or district attorney | 97% | $2.20M | 69 | 55 | 25 | 79 |
| law, steady | 0%  | 25% | $384k | 58 | 73 | 79 | 83 |
| law, coasts | 0%  | 4% | $267k | 49 | 81 | 96 | 80 |
| tech, works hard | 98.2% CTO or distinguished engineer | 100% | $608k | 61 | 66 | 44 | 86 |
| tech, steady | 0%  | 40% | $240k | 44 | 82 | 88 | 85 |
| tech, coasts | 0%  | 24% | $174k | 35 | 83 | 95 | 85 |
| nursing, works hard | 91.4% chief nursing officer | 98% | $328k | 65 | 67 | 40 | 81 |
| nursing, steady | 0%  | 25% | $140k | 51 | 80 | 88 | 87 |
| nursing, coasts | 0%  | 25% | $131k | 43 | 85 | 97 | 86 |
| dental, works hard | 91.4% regional dental director | 97% | $389k | 60 | 69 | 53 | 81 |
| dental, steady | 0%  | 33% | $251k | 50 | 75 | 84 | 80 |
| dental, coasts | 0%  | 22% | $229k | 46 | 75 | 92 | 80 |
| pharmacy, works hard | 80.7% director of pharmacy | 94% | $291k | 62 | 63 | 48 | 87 |
| pharmacy, steady | 0%  | 33% | $192k | 52 | 71 | 81 | 87 |
| pharmacy, coasts | 0%  | 27% | $180k | 45 | 74 | 92 | 88 |
| vet, works hard | 85.7% medical director | 95% | $289k | 62 | 68 | 50 | 85 |
| vet, steady | 0%  | 33% | $196k | 50 | 79 | 84 | 85 |
| vet, coasts | 0%  | 25% | $175k | 44 | 81 | 92 | 84 |
| pilot, works hard | 91.4% chief pilot | 98% | $551k | 60 | 68 | 37 | 87 |
| pilot, steady | 0%  | 60% | $285k | 46 | 86 | 88 | 88 |
| pilot, coasts | 0%  | 53% | $225k | 44 | 84 | 98 | 88 |
| police, works hard | 84.2% chief of police | 97% | $254k | 67 | 56 | 29 | 81 |
| police, steady | 0%  | 40% | $147k | 53 | 75 | 87 | 85 |
| police, coasts | 0%  | 24% | $106k | 46 | 75 | 94 | 85 |
| fire, works hard | 90.9% fire chief | 98% | $245k | 64 | 65 | 32 | 83 |
| fire, steady | 0%  | 40% | $114k | 47 | 81 | 87 | 81 |
| fire, coasts | 0%  | 26% | $87k | 42 | 80 | 95 | 82 |
| sales, works hard | 84.2% vice president of sales | 97% | $385k | 65 | 59 | 36 | 78 |
| sales, steady | 0%  | 40% | $148k | 48 | 76 | 89 | 85 |
| sales, coasts | 0%  | 31% | $122k | 39 | 78 | 96 | 82 |
| property, works hard | 87.9% managing broker | 96% | $316k | 62 | 62 | 39 | 81 |
| property, steady | 0%  | 33% | $150k | 45 | 80 | 88 | 84 |
| property, coasts | 0%  | 33% | $138k | 38 | 80 | 95 | 83 |
| chef, works hard | 89.5% executive chef | 97% | $166k | 67 | 51 | 21 | 83 |
| chef, steady | 0%  | 50% | $75k | 58 | 63 | 79 | 82 |
| chef, coasts | 0%  | 47% | $70k | 57 | 59 | 85 | 80 |
| engineer, works hard | 94.9% chief engineer | 99% | $375k | 60 | 71 | 58 | 84 |
| engineer, steady | 0%  | 40% | $177k | 41 | 83 | 88 | 84 |
| engineer, coasts | 0%  | 37% | $163k | 32 | 84 | 95 | 88 |
| mba, works hard | 94.7% senior partner or MD | 99% | $1.05M | 68 | 54 | 21 | 77 |
| mba, steady | 0%  | 27% | $210k | 55 | 71 | 66 | 78 |
| mba, coasts | 0%  | 25% | $199k | 47 | 77 | 77 | 84 |
| restaurant, works hard | 91.2% no top seat | 100% | $355k | 69 | 50 | 19 | 78 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 65 | 79 | 83 |
| restaurant, coasts | 0%  | 50% | $73k | 53 | 64 | 90 | 84 |
| cleaning, works hard | 1.9% no top seat | 100% | $231k | 61 | 63 | 30 | 84 |
| cleaning, steady | 0%  | 49% | $66k | 56 | 59 | 78 | 84 |
| cleaning, coasts | 0%  | 36% | $59k | 53 | 60 | 95 | 84 |
| startup, works hard | 70.4% public company | 90% | $758k | 69 | 55 | 29 | 84 |
| startup, steady | 0%  | 40% | $223k | 63 | 58 | 73 | 83 |
| startup, coasts | 0%  | 23% | $160k | 54 | 65 | 88 | 86 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 100% | 0% | 1.7 | 95.2% | $3.50M | $20.41M | 68 | 696 |
| accounting, works hard, no time at home | 94.7% | 35.2% | 1.7 | 94.3% | $3.65M | $19.37M | 56 | 655 |
| teaching, steady, makes time | 97.4% | 0% | 1.6 | 100% | $462k | $1.42M | 84 | 834 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $184k | $1.10M | 53 | 517 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 91.3%
- banking: 96.7% worked in investment banking
- bankers who made managing director: 78.6%. Private equity: 0.7%
- best single year of pay in banking: $3.68M
- medicine: 100% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.3% became a journeyman
- trade lives that earned the master license: 98.7%. Ran their own shop: 49.3%
- teaching: 98.7% taught 20 or more years
- retail: 95.3% made store manager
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
- restaurant: 83.3% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.3%
- Went bankrupt: 5.8%
- Years in a recession: 17.3%
- First full year of pay: accounting $89k, banking $209k, medicine $68k, trade $55k, teaching $55k, retail $33k, military $32k, law $273k, tech $110k, nursing $106k, dental $183k, pharmacy $162k, vet $146k, pilot $57k, police $79k, fire $66k, sales $153k, property $65k, chef $46k, engineer $92k, mba $97k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $550k, banking $1.49M, medicine $798k, trade $197k, teaching $137k, retail $148k, military $108k, law $1.58M, tech $808k, nursing $332k, dental $369k, pharmacy $277k, vet $280k, pilot $592k, police $241k, fire $272k, sales $627k, property $346k, chef $157k, engineer $281k, mba $1.78M, restaurant $165k, cleaning $202k, startup $203k
- A steady accountant saver passes $1 million at 36 (middle), and 99.3% get there by 60
- Middle life at 30: health 78, happiness 69, stress 62. 45: health 70, happiness 62, stress 62. 60: health 64, happiness 68, stress 29. 75: health 58, happiness 71, stress 25
- Average points: Happiness 154 of 250, Wealth 174 of 200, Health 125 of 150, Relationships 107 of 150, Impact 85 of 150, Goals 40 of 100
- Best score: 949. Worst: 285. Over 900: 0.4%
- Events seen at least once: 313. Least seen: eco_options (2), late_again (2), inventory_breaks (6), ex_invites (9), guest_list (11), emergency_contact (11)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
