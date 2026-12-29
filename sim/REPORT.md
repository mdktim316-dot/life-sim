# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,453 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $470k | $4.19M | $18.01M | $642k | 59 | 51 | 80 | 582 / 640 / 681 |
| accounting, spender | $60k | $725k | $4.34M | $616k | 60 | 57 | 71 | 468 / 577 / 680 |
| banking, saver | $1.77M | $14.76M | $53.10M | $633k | 55 | 54 | 74 | 527 / 593 / 658 |
| banking, spender | $649k | $4.74M | $16.94M | $631k | 64 | 57 | 69 | 513 / 592 / 650 |
| medicine, saver | -$312k | $4.50M | $26.92M | $848k | 59 | 54 | 78 | 663 / 714 / 764 |
| medicine, spender | -$361k | $1.15M | $7.59M | $879k | 66 | 57 | 77 | 633 / 736 / 780 |
| trade, saver | $618k | $2.59M | $10.20M | $199k | 62 | 45 | 78 | 617 / 689 / 744 |
| trade, spender | $110k | $391k | $1.28M | $162k | 58 | 52 | 71 | 478 / 558 / 687 |
| teaching, saver | $158k | $1.10M | $4.74M | $135k | 65 | 48 | 81 | 678 / 765 / 829 |
| teaching, spender | $12k | $147k | $281k | $140k | 58 | 55 | 70 | 503 / 590 / 736 |
| retail, saver | $331k | $1.68M | $5.62M | $146k | 58 | 48 | 80 | 580 / 656 / 730 |
| retail, spender | $50k | $262k | $728k | $149k | 51 | 55 | 72 | 393 / 495 / 628 |
| military, saver | $374k | $1.99M | $7.40M | $118k | 58 | 47 | 85 | 691 / 762 / 799 |
| military, spender | $141k | $487k | $1.60M | $124k | 69 | 47 | 87 | 701 / 803 / 841 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 91% partner or CFO | 98% | $645k | 69 | 53 | 24 | 80 |
| accounting, steady | 0%  | 40% | $168k | 54 | 72 | 73 | 86 |
| accounting, coasts | 0%  | 37% | $153k | 45 | 79 | 94 | 88 |
| banking, works hard | 100% managing director or PE partner | 100% | $637k | 75 | 46 | 26 | 75 |
| banking, steady | 0%  | 49% | $306k | 66 | 61 | 58 | 82 |
| banking, coasts | 0%  | 33% | $227k | 59 | 67 | 76 | 84 |
| medicine, works hard | 91.5% department chief | 96% | $849k | 74 | 54 | 30 | 80 |
| medicine, steady | 0%  | 50% | $758k | 64 | 65 | 60 | 81 |
| medicine, coasts | 0%  | 49% | $722k | 52 | 76 | 93 | 85 |
| trade, works hard | 72.3% superintendent | 99% | $200k | 59 | 60 | 32 | 78 |
| trade, steady | 0%  | 67% | $129k | 44 | 79 | 88 | 81 |
| trade, coasts | 0%  | 61% | $112k | 35 | 82 | 97 | 82 |
| teaching, works hard | 82.4% principal | 94% | $136k | 64 | 65 | 44 | 82 |
| teaching, steady | 0%  | 33% | $100k | 47 | 80 | 87 | 84 |
| teaching, coasts | 0%  | 33% | $95k | 38 | 80 | 95 | 86 |
| retail, works hard | 95.1% district manager | 99% | $147k | 63 | 53 | 49 | 80 |
| retail, steady | 0%  | 73% | $85k | 54 | 61 | 84 | 81 |
| retail, coasts | 0%  | 50% | $60k | 53 | 56 | 92 | 79 |
| military, works hard | 85.6% master sergeant or colonel | 95% | $118k | 61 | 52 | 35 | 85 |
| military, steady | 0%  | 67% | $85k | 47 | 69 | 80 | 87 |
| military, coasts | 0%  | 52% | $77k | 37 | 72 | 90 | 85 |
| law, works hard | 94.8% partner, general counsel or district attorney | 99% | $2.21M | 70 | 53 | 24 | 78 |
| law, steady | 0%  | 25% | $384k | 59 | 71 | 76 | 80 |
| law, coasts | 0%  | 9% | $279k | 50 | 79 | 95 | 82 |
| tech, works hard | 98.2% CTO or distinguished engineer | 100% | $609k | 62 | 65 | 43 | 82 |
| tech, steady | 0%  | 40% | $236k | 46 | 81 | 89 | 83 |
| tech, coasts | 0%  | 25% | $187k | 35 | 84 | 95 | 83 |
| nursing, works hard | 93.1% chief nursing officer | 98% | $329k | 66 | 64 | 36 | 79 |
| nursing, steady | 0%  | 25% | $138k | 53 | 79 | 88 | 86 |
| nursing, coasts | 0%  | 25% | $135k | 44 | 86 | 97 | 89 |
| dental, works hard | 93.2% regional dental director | 98% | $388k | 60 | 69 | 52 | 81 |
| dental, steady | 0%  | 33% | $250k | 48 | 80 | 86 | 83 |
| dental, coasts | 0%  | 32% | $233k | 43 | 79 | 93 | 80 |
| pharmacy, works hard | 82.5% director of pharmacy | 94% | $293k | 62 | 64 | 49 | 82 |
| pharmacy, steady | 0%  | 33% | $195k | 51 | 75 | 84 | 87 |
| pharmacy, coasts | 0%  | 32% | $187k | 44 | 76 | 92 | 87 |
| vet, works hard | 85.5% medical director | 95% | $284k | 61 | 69 | 49 | 84 |
| vet, steady | 0%  | 33% | $200k | 50 | 80 | 85 | 83 |
| vet, coasts | 0%  | 31% | $189k | 44 | 81 | 92 | 83 |
| pilot, works hard | 91.4% chief pilot | 98% | $550k | 61 | 67 | 34 | 81 |
| pilot, steady | 0%  | 60% | $285k | 47 | 86 | 87 | 88 |
| pilot, coasts | 0%  | 59% | $252k | 42 | 86 | 98 | 88 |
| police, works hard | 80.4% chief of police | 96% | $254k | 67 | 55 | 27 | 80 |
| police, steady | 0%  | 40% | $147k | 53 | 74 | 88 | 86 |
| police, coasts | 0%  | 25% | $114k | 46 | 77 | 96 | 85 |
| fire, works hard | 90.7% fire chief | 98% | $247k | 65 | 64 | 31 | 78 |
| fire, steady | 0%  | 40% | $115k | 48 | 81 | 88 | 78 |
| fire, coasts | 0%  | 31% | $95k | 40 | 83 | 96 | 81 |
| sales, works hard | 89.5% vice president of sales | 98% | $382k | 66 | 58 | 33 | 80 |
| sales, steady | 0%  | 40% | $149k | 49 | 76 | 89 | 82 |
| sales, coasts | 0%  | 38% | $136k | 40 | 77 | 95 | 81 |
| property, works hard | 89.5% managing broker | 96% | $310k | 63 | 61 | 36 | 80 |
| property, steady | 0%  | 33% | $153k | 46 | 79 | 89 | 83 |
| property, coasts | 0%  | 33% | $143k | 38 | 81 | 96 | 83 |
| chef, works hard | 89.7% executive chef | 97% | $166k | 67 | 50 | 20 | 81 |
| chef, steady | 0%  | 50% | $76k | 56 | 66 | 80 | 83 |
| chef, coasts | 0%  | 50% | $73k | 53 | 66 | 88 | 78 |
| engineer, works hard | 94.9% chief engineer | 99% | $375k | 60 | 69 | 55 | 84 |
| engineer, steady | 0%  | 40% | $177k | 42 | 82 | 87 | 86 |
| engineer, coasts | 0%  | 40% | $169k | 33 | 84 | 96 | 84 |
| mba, works hard | 94.7% senior partner or MD | 99% | $1.05M | 69 | 54 | 21 | 74 |
| mba, steady | 0%  | 28% | $211k | 56 | 70 | 66 | 84 |
| mba, coasts | 0%  | 26% | $205k | 48 | 76 | 77 | 88 |
| restaurant, works hard | 92.9% no top seat | 99% | $341k | 69 | 50 | 19 | 77 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 67 | 82 | 83 |
| restaurant, coasts | 0%  | 50% | $75k | 51 | 69 | 92 | 83 |
| cleaning, works hard | 1.8% no top seat | 100% | $234k | 61 | 63 | 29 | 78 |
| cleaning, steady | 0%  | 40% | $64k | 56 | 60 | 78 | 78 |
| cleaning, coasts | 0%  | 31% | $59k | 53 | 59 | 92 | 78 |
| startup, works hard | 68.5% public company | 89% | $755k | 70 | 53 | 28 | 80 |
| startup, steady | 0%  | 40% | $223k | 63 | 57 | 73 | 81 |
| startup, coasts | 0%  | 22% | $162k | 54 | 64 | 90 | 83 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 100% | 1.3% | 1.7 | 94.5% | $3.45M | $19.96M | 66 | 701 |
| accounting, works hard, no time at home | 98.7% | 47.3% | 1.8 | 90.2% | $3.42M | $18.37M | 56 | 662 |
| teaching, steady, makes time | 97.4% | 0% | 1.6 | 100% | $346k | $1.42M | 85 | 852 |
| retail, works hard, makes time | 100% | 0% | 1.5 | 100% | $223k | $928k | 54 | 509 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 89.9%
- banking: 97.3% worked in investment banking
- bankers who made managing director: 81.5%. Private equity: 0%
- best single year of pay in banking: $3.16M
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
- military: 100% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 98.3% joined the police
- fire: 93.3% joined the fire department
- sales: 98.3% worked in sales
- property: 100% sold real estate
- chef: 100% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 95% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.2%
- Went bankrupt: 2.2%
- Were homeless at some point: 2.1%
- Slept on a friend's couch: 8.7%
- Were evicted: 2.7%
- Lines a life that name the old choice behind them: 5.5
- Years in a recession: 17.3%
- First full year of pay: accounting $89k, banking $209k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $32k, law $273k, tech $110k, nursing $106k, dental $183k, pharmacy $162k, vet $146k, pilot $57k, police $80k, fire $66k, sales $152k, property $65k, chef $46k, engineer $92k, mba $98k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $545k, banking $1.70M, medicine $798k, trade $197k, teaching $137k, retail $149k, military $108k, law $1.57M, tech $809k, nursing $322k, dental $372k, pharmacy $282k, vet $280k, pilot $592k, police $249k, fire $272k, sales $634k, property $346k, chef $159k, engineer $281k, mba $1.75M, restaurant $164k, cleaning $196k, startup $207k
- A steady accountant saver passes $1 million at 36 (middle), and 99.3% get there by 60
- Middle life at 30: health 79, happiness 70, stress 62. 45: health 69, happiness 62, stress 63. 60: health 61, happiness 68, stress 29. 75: health 55, happiness 70, stress 25
- Average points: Happiness 155 of 250, Wealth 177 of 200, Health 124 of 150, Relationships 107 of 150, Impact 88 of 150, Goals 41 of 100
- Best score: 933. Worst: 315. Over 900: 0.6%
- Events seen at least once: 383. Least seen: late_again (2), h_interview (3), h_family_sees (8), inventory_breaks (9), emergency_contact (9), first_phone (10)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
