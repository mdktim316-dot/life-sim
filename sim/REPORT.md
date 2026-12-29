# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,573 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $507k | $4.36M | $21.32M | $729k | 60 | 52 | 84 | 599 / 657 / 711 |
| accounting, spender | $56k | $687k | $4.21M | $687k | 61 | 58 | 78 | 501 / 623 / 697 |
| banking, saver | $1.69M | $11.09M | $43.62M | $627k | 57 | 54 | 79 | 556 / 620 / 689 |
| banking, spender | $612k | $3.53M | $13.57M | $641k | 65 | 57 | 79 | 555 / 622 / 684 |
| medicine, saver | -$304k | $4.60M | $27.50M | $911k | 61 | 54 | 82 | 695 / 741 / 792 |
| medicine, spender | -$366k | $1.11M | $7.87M | $925k | 69 | 57 | 81 | 680 / 756 / 790 |
| trade, saver | $592k | $3.53M | $14.74M | $265k | 64 | 44 | 80 | 643 / 724 / 789 |
| trade, spender | $101k | $378k | $1.05M | $186k | 59 | 52 | 76 | 504 / 599 / 710 |
| teaching, saver | $170k | $1.13M | $4.66M | $136k | 67 | 48 | 82 | 707 / 780 / 832 |
| teaching, spender | $9k | $140k | $264k | $140k | 60 | 56 | 80 | 530 / 628 / 747 |
| retail, saver | $328k | $1.68M | $5.41M | $146k | 60 | 48 | 80 | 605 / 675 / 742 |
| retail, spender | $55k | $259k | $708k | $148k | 51 | 56 | 76 | 406 / 510 / 623 |
| military, saver | $378k | $2.11M | $8.00M | $121k | 59 | 48 | 86 | 718 / 777 / 808 |
| military, spender | $140k | $496k | $1.78M | $125k | 69 | 48 | 87 | 724 / 805 / 844 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 94.5% partner or CFO | 99% | $730k | 71 | 53 | 21 | 84 |
| accounting, steady | 0%  | 40% | $188k | 55 | 73 | 75 | 87 |
| accounting, coasts | 0%  | 40% | $162k | 44 | 80 | 96 | 88 |
| banking, works hard | 83.2% managing director or PE partner | 96% | $637k | 76 | 46 | 23 | 81 |
| banking, steady | 0%  | 50% | $333k | 66 | 62 | 57 | 87 |
| banking, coasts | 0%  | 35% | $233k | 56 | 69 | 83 | 87 |
| medicine, works hard | 91% department chief | 96% | $911k | 74 | 56 | 28 | 82 |
| medicine, steady | 0%  | 50% | $795k | 65 | 67 | 61 | 82 |
| medicine, coasts | 0%  | 50% | $728k | 51 | 79 | 96 | 85 |
| trade, works hard | 67.1% superintendent | 99% | $275k | 57 | 62 | 36 | 80 |
| trade, steady | 0%  | 69% | $153k | 43 | 80 | 88 | 83 |
| trade, coasts | 0%  | 62% | $112k | 34 | 82 | 98 | 84 |
| teaching, works hard | 83.9% principal | 95% | $138k | 64 | 66 | 45 | 83 |
| teaching, steady | 0%  | 33% | $100k | 46 | 82 | 89 | 86 |
| teaching, coasts | 0%  | 33% | $94k | 38 | 81 | 96 | 87 |
| retail, works hard | 94.4% district manager | 99% | $146k | 63 | 54 | 50 | 81 |
| retail, steady | 0%  | 72% | $84k | 53 | 62 | 85 | 84 |
| retail, coasts | 0%  | 50% | $60k | 53 | 57 | 91 | 82 |
| military, works hard | 83.4% master sergeant or colonel | 94% | $121k | 62 | 51 | 33 | 87 |
| military, steady | 0%  | 67% | $87k | 49 | 68 | 76 | 87 |
| military, coasts | 0%  | 59% | $82k | 39 | 73 | 90 | 87 |
| law, works hard | 89.7% partner, general counsel or district attorney | 97% | $2.24M | 69 | 55 | 24 | 80 |
| law, steady | 0%  | 25% | $400k | 58 | 73 | 80 | 83 |
| law, coasts | 0%  | 13% | $345k | 49 | 80 | 96 | 82 |
| tech, works hard | 80.4% CTO or distinguished engineer | 96% | $625k | 64 | 64 | 39 | 82 |
| tech, steady | 0%  | 40% | $266k | 48 | 81 | 89 | 82 |
| tech, coasts | 0%  | 36% | $228k | 39 | 85 | 97 | 83 |
| nursing, works hard | 94.8% chief nursing officer | 99% | $332k | 68 | 64 | 33 | 80 |
| nursing, steady | 0%  | 25% | $157k | 54 | 79 | 87 | 84 |
| nursing, coasts | 0%  | 25% | $134k | 44 | 86 | 98 | 86 |
| dental, works hard | 91.5% regional dental director | 97% | $395k | 60 | 70 | 52 | 81 |
| dental, steady | 0%  | 33% | $249k | 47 | 81 | 86 | 83 |
| dental, coasts | 0%  | 31% | $237k | 41 | 82 | 94 | 83 |
| pharmacy, works hard | 84.2% director of pharmacy | 95% | $292k | 62 | 65 | 49 | 84 |
| pharmacy, steady | 0%  | 33% | $197k | 50 | 75 | 84 | 87 |
| pharmacy, coasts | 0%  | 33% | $187k | 43 | 78 | 94 | 87 |
| vet, works hard | 87.3% medical director | 96% | $290k | 61 | 69 | 50 | 84 |
| vet, steady | 0%  | 33% | $196k | 50 | 81 | 86 | 85 |
| vet, coasts | 0%  | 33% | $185k | 43 | 83 | 95 | 86 |
| pilot, works hard | 91.4% chief pilot | 98% | $552k | 61 | 68 | 35 | 85 |
| pilot, steady | 0%  | 60% | $286k | 46 | 87 | 89 | 85 |
| pilot, coasts | 0%  | 59% | $253k | 41 | 88 | 98 | 88 |
| police, works hard | 87.5% chief of police | 97% | $267k | 70 | 56 | 29 | 80 |
| police, steady | 0%  | 40% | $154k | 56 | 74 | 82 | 86 |
| police, coasts | 0%  | 27% | $126k | 46 | 79 | 96 | 83 |
| fire, works hard | 94.6% fire chief | 99% | $248k | 65 | 65 | 31 | 83 |
| fire, steady | 0%  | 40% | $110k | 47 | 82 | 87 | 82 |
| fire, coasts | 0%  | 31% | $95k | 40 | 84 | 96 | 82 |
| sales, works hard | 86% vice president of sales | 97% | $385k | 66 | 58 | 35 | 80 |
| sales, steady | 0%  | 40% | $148k | 48 | 76 | 90 | 85 |
| sales, coasts | 0%  | 35% | $134k | 39 | 78 | 97 | 82 |
| property, works hard | 88.3% managing broker | 96% | $323k | 63 | 62 | 38 | 82 |
| property, steady | 0%  | 33% | $153k | 46 | 80 | 89 | 84 |
| property, coasts | 0%  | 33% | $141k | 38 | 81 | 96 | 84 |
| chef, works hard | 89.5% executive chef | 97% | $166k | 66 | 52 | 19 | 83 |
| chef, steady | 0%  | 50% | $76k | 56 | 66 | 80 | 81 |
| chef, coasts | 0%  | 49% | $71k | 53 | 66 | 92 | 81 |
| engineer, works hard | 91.5% chief engineer | 98% | $397k | 59 | 70 | 57 | 81 |
| engineer, steady | 0%  | 40% | $182k | 41 | 83 | 89 | 84 |
| engineer, coasts | 0%  | 39% | $168k | 32 | 84 | 96 | 86 |
| mba, works hard | 96.5% senior partner or MD | 99% | $1.16M | 68 | 54 | 20 | 78 |
| mba, steady | 0%  | 30% | $249k | 56 | 70 | 65 | 86 |
| mba, coasts | 0%  | 26% | $209k | 47 | 78 | 78 | 86 |
| restaurant, works hard | 86% executive chef, or 14 or more locations | 96% | $304k | 70 | 48 | 21 | 79 |
| restaurant, steady | 0%  | 50% | $81k | 55 | 68 | 85 | 84 |
| restaurant, coasts | 0%  | 50% | $75k | 49 | 72 | 94 | 87 |
| cleaning, works hard | 0% 14 or more crews | 99% | $323k | 58 | 59 | 27 | 79 |
| cleaning, steady | 0%  | 22% | $83k | 56 | 62 | 77 | 79 |
| cleaning, coasts | 0%  | 28% | $56k | 54 | 57 | 92 | 84 |
| carlot, works hard | 0% 14 or more lots | 94% | $759k | 60 | 62 | 29 | 83 |
| carlot, steady | 0%  | 32% | $156k | 54 | 70 | 82 | 87 |
| carlot, coasts | 0%  | 30% | $106k | 51 | 69 | 95 | 87 |
| startup, works hard | 0% 12 or more products | 68% | $739k | 69 | 53 | 26 | 82 |
| startup, steady | 0%  | 39% | $225k | 63 | 59 | 76 | 85 |
| startup, coasts | 0%  | 26% | $165k | 55 | 64 | 90 | 85 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 98.7% | 0% | 1.7 | 96% | $3.94M | $23.99M | 65 | 706 |
| accounting, works hard, no time at home | 98.7% | 35.1% | 1.8 | 96.2% | $3.49M | $18.27M | 57 | 674 |
| teaching, steady, makes time | 97.4% | 0% | 1.5 | 100% | $323k | $2.22M | 85 | 863 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $214k | $948k | 57 | 574 |

## Businesses

Whole lives from birth, counting only the ones that opened a business. Sales are the best single year.

| Plan | Opened one | Most places, middle life | $1M in sales | $10M | $100M |
| --- | --- | --- | --- | --- | --- |
| trade, works hard | 74 of 150 | 13 | 100% | 36.5% | 0% |
| trade, steady | 37 of 75 | 1 | 43.2% | 0% | 0% |
| trade, coasts | 29 of 75 | 1 | 0% | 0% | 0% |
| restaurant, works hard | 59 of 60 | 4 | 100% | 20.3% | 0% |
| cleaning, works hard | 60 of 60 | 21 | 96.7% | 5% | 0% |
| cleaning, steady | 30 of 30 | 2 | 0% | 0% | 0% |
| cleaning, coasts | 30 of 30 | 1 | 0% | 0% | 0% |
| carlot, works hard | 60 of 60 | 11 | 100% | 96.7% | 6.7% |
| carlot, steady | 30 of 30 | 2 | 100% | 0% | 0% |
| carlot, coasts | 30 of 30 | 1 | 100% | 0% | 0% |
| startup, works hard | 60 of 60 | 6 | 91.7% | 38.3% | 8.3% |
| startup, steady | 30 of 30 | 1 | 0% | 0% | 0% |
| startup, coasts | 30 of 30 | 1 | 0% | 0% | 0% |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 94.6%
- banking: 92.7% worked in investment banking
- bankers who made managing director: 8.6%. Private equity: 2.2%
- best single year of pay in banking: $3.77M
- medicine: 100% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.3% became a journeyman
- trade lives that earned the master license: 98.7%. Ran their own shop: 49.3%
- teaching: 98.7% taught 20 or more years
- retail: 97.3% made store manager
- military: 98.7% served 20 or more years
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
- chef: 98.3% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 98.3% opened a restaurant
- cleaning: 100% opened a cleaning business
- carlot: 100% opened a used car lot
- startup: 100% started a company

## Checks

- Died before 40: 1.3%
- Went bankrupt: 1.3%
- Were homeless at some point: 1.7%
- Slept on a friend's couch: 6.7%
- Were evicted: 3%
- Lines a life that name the old choice behind them: 4.6
- Years in a recession: 17.3%
- First full year of pay: accounting $90k, banking $204k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $33k, law $273k, tech $110k, nursing $106k, dental $184k, pharmacy $162k, vet $147k, pilot $57k, police $78k, fire $65k, sales $157k, property $64k, chef $46k, engineer $92k, mba $96k, restaurant $37k, cleaning $42k, carlot $160k, startup $108k
- Income at 40: accounting $539k, banking $933k, medicine $845k, trade $160k, teaching $138k, retail $148k, military $108k, law $1.53M, tech $702k, nursing $312k, dental $369k, pharmacy $279k, vet $280k, pilot $592k, police $242k, fire $267k, sales $635k, property $349k, chef $157k, engineer $269k, mba $1.78M, restaurant $133k, cleaning $108k, carlot $205k, startup $104k
- A steady accountant saver passes $1 million at 35 (middle), and 98.7% get there by 60
- Middle life at 30: health 81, happiness 70, stress 62. 45: health 74, happiness 63, stress 63. 60: health 65, happiness 69, stress 29. 75: health 57, happiness 72, stress 25
- Average points: Happiness 160 of 250, Wealth 179 of 200, Health 128 of 150, Relationships 108 of 150, Impact 99 of 150, Goals 41 of 100
- Best score: 942. Worst: 283. Over 900: 1%
- Events seen at least once: 769. Least seen: filing_deadline (1), footnote_fourteen (1), corp_provision (1), go_live (2), late_again (2), h_interview (3)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
