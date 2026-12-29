# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,453 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $500k | $4.26M | $19.14M | $723k | 60 | 52 | 85 | 588 / 655 / 709 |
| accounting, spender | $56k | $690k | $3.98M | $734k | 61 | 58 | 78 | 504 / 613 / 703 |
| banking, saver | $1.75M | $11.01M | $40.37M | $604k | 57 | 54 | 78 | 560 / 623 / 705 |
| banking, spender | $616k | $3.58M | $14.21M | $631k | 65 | 57 | 79 | 556 / 624 / 687 |
| medicine, saver | -$308k | $4.48M | $27.03M | $907k | 61 | 54 | 81 | 697 / 744 / 793 |
| medicine, spender | -$363k | $1.23M | $8.14M | $955k | 69 | 56 | 80 | 682 / 759 / 802 |
| trade, saver | $594k | $2.60M | $11.30M | $201k | 62 | 45 | 80 | 627 / 714 / 765 |
| trade, spender | $105k | $427k | $1.10M | $187k | 60 | 52 | 76 | 511 / 601 / 737 |
| teaching, saver | $163k | $1.16M | $4.97M | $134k | 66 | 48 | 82 | 697 / 780 / 835 |
| teaching, spender | $12k | $137k | $321k | $141k | 60 | 56 | 79 | 522 / 629 / 748 |
| retail, saver | $327k | $1.72M | $5.53M | $144k | 59 | 48 | 79 | 581 / 663 / 738 |
| retail, spender | $53k | $260k | $721k | $149k | 52 | 55 | 77 | 406 / 510 / 665 |
| military, saver | $376k | $2.04M | $8.28M | $120k | 59 | 48 | 86 | 717 / 778 / 806 |
| military, spender | $146k | $506k | $1.62M | $127k | 69 | 48 | 87 | 731 / 804 / 846 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 96.6% partner or CFO | 99% | $726k | 71 | 53 | 22 | 85 |
| accounting, steady | 0%  | 40% | $191k | 55 | 72 | 74 | 87 |
| accounting, coasts | 0%  | 38% | $161k | 45 | 79 | 95 | 87 |
| banking, works hard | 78.5% managing director or PE partner | 95% | $624k | 75 | 47 | 24 | 78 |
| banking, steady | 0%  | 50% | $330k | 66 | 62 | 58 | 86 |
| banking, coasts | 0%  | 36% | $235k | 56 | 69 | 84 | 85 |
| medicine, works hard | 91.7% department chief | 96% | $908k | 74 | 56 | 29 | 82 |
| medicine, steady | 0%  | 50% | $806k | 64 | 68 | 62 | 82 |
| medicine, coasts | 0%  | 50% | $722k | 51 | 79 | 95 | 86 |
| trade, works hard | 73.2% superintendent | 99% | $201k | 59 | 61 | 33 | 80 |
| trade, steady | 0%  | 67% | $142k | 43 | 80 | 87 | 83 |
| trade, coasts | 0%  | 59% | $117k | 34 | 81 | 97 | 83 |
| teaching, works hard | 84.1% principal | 95% | $136k | 64 | 67 | 45 | 83 |
| teaching, steady | 0%  | 33% | $100k | 47 | 81 | 88 | 86 |
| teaching, coasts | 0%  | 33% | $94k | 39 | 80 | 95 | 84 |
| retail, works hard | 95% district manager | 99% | $145k | 63 | 54 | 49 | 79 |
| retail, steady | 0%  | 72% | $83k | 53 | 62 | 84 | 83 |
| retail, coasts | 0%  | 50% | $61k | 53 | 57 | 91 | 83 |
| military, works hard | 88.4% master sergeant or colonel | 96% | $121k | 62 | 52 | 35 | 86 |
| military, steady | 0%  | 67% | $88k | 49 | 68 | 77 | 87 |
| military, coasts | 1.4%  | 58% | $82k | 39 | 73 | 90 | 86 |
| law, works hard | 91.4% partner, general counsel or district attorney | 98% | $2.28M | 70 | 55 | 24 | 80 |
| law, steady | 0%  | 25% | $405k | 59 | 73 | 79 | 80 |
| law, coasts | 0%  | 11% | $319k | 49 | 80 | 97 | 83 |
| tech, works hard | 80.4% CTO or distinguished engineer | 96% | $657k | 64 | 64 | 38 | 83 |
| tech, steady | 0%  | 40% | $278k | 48 | 82 | 89 | 85 |
| tech, coasts | 0%  | 36% | $225k | 38 | 85 | 96 | 85 |
| nursing, works hard | 96.6% chief nursing officer | 99% | $332k | 67 | 64 | 36 | 78 |
| nursing, steady | 0%  | 25% | $146k | 54 | 79 | 88 | 84 |
| nursing, coasts | 0%  | 25% | $138k | 46 | 85 | 97 | 87 |
| dental, works hard | 91.5% regional dental director | 97% | $389k | 60 | 70 | 52 | 81 |
| dental, steady | 0%  | 33% | $250k | 47 | 80 | 84 | 81 |
| dental, coasts | 0%  | 31% | $237k | 42 | 81 | 93 | 83 |
| pharmacy, works hard | 87.7% director of pharmacy | 96% | $292k | 62 | 65 | 50 | 84 |
| pharmacy, steady | 0%  | 33% | $198k | 51 | 75 | 84 | 87 |
| pharmacy, coasts | 0%  | 33% | $187k | 44 | 77 | 94 | 89 |
| vet, works hard | 89.1% medical director | 96% | $291k | 62 | 70 | 52 | 85 |
| vet, steady | 0%  | 33% | $196k | 50 | 81 | 87 | 83 |
| vet, coasts | 0%  | 32% | $183k | 43 | 83 | 94 | 87 |
| pilot, works hard | 89.7% chief pilot | 98% | $551k | 61 | 68 | 35 | 84 |
| pilot, steady | 0%  | 60% | $288k | 46 | 87 | 89 | 86 |
| pilot, coasts | 0%  | 59% | $256k | 41 | 88 | 97 | 85 |
| police, works hard | 87.5% chief of police | 97% | $266k | 69 | 56 | 29 | 78 |
| police, steady | 0%  | 40% | $153k | 56 | 74 | 83 | 85 |
| police, coasts | 0%  | 26% | $119k | 46 | 79 | 95 | 83 |
| fire, works hard | 90.7% fire chief | 98% | $241k | 65 | 64 | 31 | 83 |
| fire, steady | 0%  | 40% | $115k | 47 | 82 | 87 | 85 |
| fire, coasts | 0%  | 29% | $94k | 40 | 84 | 95 | 82 |
| sales, works hard | 82.5% vice president of sales | 96% | $381k | 66 | 59 | 35 | 80 |
| sales, steady | 0%  | 40% | $149k | 48 | 77 | 89 | 85 |
| sales, coasts | 0%  | 36% | $136k | 39 | 78 | 96 | 84 |
| property, works hard | 86.4% managing broker | 95% | $317k | 63 | 61 | 37 | 82 |
| property, steady | 0%  | 33% | $156k | 46 | 79 | 89 | 87 |
| property, coasts | 0%  | 33% | $146k | 37 | 81 | 95 | 83 |
| chef, works hard | 89.7% executive chef | 97% | $161k | 66 | 51 | 19 | 81 |
| chef, steady | 0%  | 50% | $75k | 56 | 67 | 82 | 83 |
| chef, coasts | 0%  | 49% | $70k | 53 | 66 | 90 | 84 |
| engineer, works hard | 89.8% chief engineer | 98% | $391k | 59 | 70 | 55 | 80 |
| engineer, steady | 0%  | 40% | $189k | 41 | 83 | 88 | 84 |
| engineer, coasts | 0%  | 39% | $176k | 32 | 85 | 96 | 84 |
| mba, works hard | 98.2% senior partner or MD | 100% | $1.15M | 68 | 55 | 21 | 82 |
| mba, steady | 0%  | 27% | $253k | 56 | 72 | 66 | 84 |
| mba, coasts | 0%  | 25% | $204k | 47 | 78 | 77 | 84 |
| restaurant, works hard | 94.5% no top seat | 100% | $355k | 69 | 51 | 20 | 81 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 68 | 84 | 82 |
| restaurant, coasts | 0%  | 50% | $75k | 50 | 71 | 93 | 87 |
| cleaning, works hard | 1.8% no top seat | 100% | $231k | 61 | 63 | 31 | 79 |
| cleaning, steady | 0%  | 30% | $63k | 56 | 59 | 76 | 84 |
| cleaning, coasts | 0%  | 32% | $60k | 53 | 61 | 93 | 84 |
| startup, works hard | 70.9% public company | 90% | $746k | 69 | 56 | 30 | 82 |
| startup, steady | 0%  | 40% | $228k | 63 | 58 | 73 | 85 |
| startup, coasts | 0%  | 24% | $174k | 54 | 65 | 89 | 86 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 100% | 0% | 1.7 | 98.4% | $3.60M | $18.47M | 66 | 722 |
| accounting, works hard, no time at home | 94.7% | 25.4% | 1.8 | 96.9% | $3.59M | $19.73M | 57 | 686 |
| teaching, steady, makes time | 97.4% | 0% | 1.5 | 100% | $342k | $1.78M | 86 | 853 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $207k | $907k | 56 | 563 |

## How often it works out

- accounting: 100% earned the CPA
- public accounting starters who made partner: 96%
- banking: 91.3% worked in investment banking
- bankers who made managing director: 5.8%. Private equity: 0%
- best single year of pay in banking: $3.25M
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
- military: 100% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 96.7% joined the police
- fire: 93.3% joined the fire department
- sales: 98.3% worked in sales
- property: 100% sold real estate
- chef: 98.3% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 96.7% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.2%
- Went bankrupt: 1.4%
- Were homeless at some point: 1.6%
- Slept on a friend's couch: 7.1%
- Were evicted: 3%
- Lines a life that name the old choice behind them: 4.6
- Years in a recession: 17.3%
- First full year of pay: accounting $90k, banking $205k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $33k, law $273k, tech $110k, nursing $106k, dental $183k, pharmacy $162k, vet $147k, pilot $57k, police $80k, fire $65k, sales $157k, property $62k, chef $46k, engineer $92k, mba $96k, restaurant $37k, cleaning $43k, startup $114k
- Income at 40: accounting $527k, banking $897k, medicine $837k, trade $204k, teaching $136k, retail $148k, military $108k, law $1.59M, tech $647k, nursing $320k, dental $368k, pharmacy $281k, vet $280k, pilot $592k, police $238k, fire $267k, sales $635k, property $346k, chef $157k, engineer $245k, mba $1.73M, restaurant $160k, cleaning $211k, startup $211k
- A steady accountant saver passes $1 million at 35 (middle), and 99.3% get there by 60
- Middle life at 30: health 81, happiness 70, stress 62. 45: health 73, happiness 63, stress 63. 60: health 65, happiness 69, stress 29. 75: health 57, happiness 72, stress 25
- Average points: Happiness 160 of 250, Wealth 179 of 200, Health 128 of 150, Relationships 108 of 150, Impact 98 of 150, Goals 41 of 100
- Best score: 949. Worst: 326. Over 900: 1%
- Events seen at least once: 707. Least seen: footnote_fourteen (1), filing_deadline (1), h_interview (1), warning_came_true (2), h_kindness (2), highway_landing (3)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
