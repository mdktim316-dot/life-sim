# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,453 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $486k | $4.37M | $19.53M | $709k | 58 | 52 | 80 | 578 / 625 / 691 |
| accounting, spender | $52k | $558k | $4.44M | $644k | 57 | 58 | 68 | 444 / 540 / 662 |
| banking, saver | $1.67M | $11.37M | $39.12M | $626k | 54 | 54 | 73 | 520 / 579 / 662 |
| banking, spender | $583k | $3.93M | $13.98M | $631k | 63 | 57 | 69 | 528 / 589 / 638 |
| medicine, saver | -$312k | $4.16M | $28.23M | $893k | 58 | 54 | 77 | 674 / 716 / 761 |
| medicine, spender | -$361k | $1.22M | $8.12M | $946k | 66 | 57 | 75 | 626 / 733 / 778 |
| trade, saver | $634k | $2.70M | $11.09M | $207k | 61 | 45 | 76 | 627 / 695 / 752 |
| trade, spender | $110k | $398k | $1.06M | $178k | 58 | 52 | 70 | 495 / 566 / 703 |
| teaching, saver | $158k | $1.11M | $4.77M | $136k | 65 | 48 | 83 | 679 / 770 / 826 |
| teaching, spender | $12k | $139k | $249k | $138k | 58 | 56 | 69 | 482 / 585 / 745 |
| retail, saver | $334k | $1.68M | $5.21M | $146k | 58 | 48 | 80 | 572 / 652 / 729 |
| retail, spender | $53k | $252k | $786k | $149k | 50 | 56 | 69 | 383 / 486 / 641 |
| military, saver | $385k | $2.10M | $7.42M | $120k | 58 | 48 | 85 | 702 / 767 / 800 |
| military, spender | $140k | $493k | $1.57M | $127k | 68 | 49 | 87 | 701 / 795 / 842 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 95.9% partner or CFO | 99% | $711k | 71 | 52 | 22 | 81 |
| accounting, steady | 0%  | 40% | $186k | 55 | 72 | 74 | 87 |
| accounting, coasts | 0%  | 39% | $162k | 45 | 79 | 96 | 88 |
| banking, works hard | 82.7% managing director or PE partner | 95% | $631k | 76 | 44 | 24 | 73 |
| banking, steady | 0%  | 50% | $323k | 66 | 61 | 57 | 82 |
| banking, coasts | 0%  | 37% | $241k | 58 | 68 | 82 | 84 |
| medicine, works hard | 89.5% department chief | 95% | $885k | 75 | 53 | 29 | 77 |
| medicine, steady | 0%  | 50% | $795k | 65 | 64 | 61 | 81 |
| medicine, coasts | 0%  | 49% | $727k | 52 | 76 | 94 | 83 |
| trade, works hard | 70.7% superintendent | 99% | $208k | 59 | 60 | 30 | 78 |
| trade, steady | 0%  | 67% | $141k | 44 | 79 | 87 | 81 |
| trade, coasts | 0%  | 61% | $121k | 34 | 81 | 97 | 84 |
| teaching, works hard | 82.4% principal | 94% | $139k | 64 | 65 | 44 | 84 |
| teaching, steady | 0%  | 33% | $100k | 47 | 80 | 87 | 85 |
| teaching, coasts | 0%  | 33% | $95k | 38 | 80 | 95 | 86 |
| retail, works hard | 93.8% district manager | 98% | $146k | 63 | 53 | 48 | 81 |
| retail, steady | 0%  | 73% | $83k | 54 | 61 | 83 | 83 |
| retail, coasts | 0%  | 49% | $60k | 53 | 55 | 90 | 80 |
| military, works hard | 87.6% master sergeant or colonel | 96% | $120k | 62 | 50 | 33 | 86 |
| military, steady | 0%  | 67% | $88k | 50 | 67 | 76 | 86 |
| military, coasts | 0%  | 55% | $80k | 39 | 72 | 90 | 86 |
| law, works hard | 93.1% partner, general counsel or district attorney | 98% | $2.31M | 70 | 53 | 25 | 77 |
| law, steady | 0%  | 25% | $394k | 59 | 71 | 76 | 83 |
| law, coasts | 0%  | 12% | $295k | 50 | 79 | 96 | 80 |
| tech, works hard | 82.1% CTO or distinguished engineer | 96% | $654k | 64 | 63 | 37 | 82 |
| tech, steady | 0%  | 40% | $270k | 49 | 80 | 88 | 85 |
| tech, coasts | 0%  | 36% | $220k | 39 | 84 | 96 | 85 |
| nursing, works hard | 93.1% chief nursing officer | 98% | $346k | 67 | 63 | 36 | 79 |
| nursing, steady | 0%  | 25% | $150k | 55 | 79 | 86 | 82 |
| nursing, coasts | 0%  | 25% | $144k | 45 | 86 | 98 | 87 |
| dental, works hard | 93.2% regional dental director | 98% | $394k | 60 | 69 | 52 | 80 |
| dental, steady | 0%  | 33% | $254k | 47 | 80 | 85 | 83 |
| dental, coasts | 0%  | 32% | $233k | 43 | 79 | 93 | 83 |
| pharmacy, works hard | 87.5% director of pharmacy | 96% | $298k | 62 | 63 | 48 | 84 |
| pharmacy, steady | 0%  | 33% | $205k | 51 | 75 | 85 | 87 |
| pharmacy, coasts | 0%  | 32% | $188k | 44 | 77 | 94 | 87 |
| vet, works hard | 85.5% medical director | 95% | $285k | 61 | 69 | 50 | 83 |
| vet, steady | 0%  | 33% | $198k | 50 | 80 | 85 | 85 |
| vet, coasts | 0%  | 31% | $191k | 44 | 81 | 93 | 83 |
| pilot, works hard | 91.4% chief pilot | 98% | $551k | 61 | 67 | 34 | 84 |
| pilot, steady | 0%  | 60% | $285k | 47 | 86 | 88 | 84 |
| pilot, coasts | 0%  | 59% | $259k | 43 | 86 | 98 | 85 |
| police, works hard | 86% chief of police | 97% | $263k | 70 | 54 | 27 | 78 |
| police, steady | 0%  | 40% | $150k | 57 | 73 | 84 | 84 |
| police, coasts | 0%  | 26% | $122k | 45 | 79 | 95 | 84 |
| fire, works hard | 90.7% fire chief | 98% | $248k | 65 | 64 | 31 | 80 |
| fire, steady | 0%  | 40% | $113k | 47 | 82 | 87 | 78 |
| fire, coasts | 0%  | 32% | $95k | 40 | 83 | 96 | 81 |
| sales, works hard | 83.9% vice president of sales | 97% | $382k | 66 | 58 | 34 | 78 |
| sales, steady | 0%  | 40% | $149k | 49 | 76 | 88 | 85 |
| sales, coasts | 0%  | 36% | $132k | 40 | 77 | 95 | 81 |
| property, works hard | 89.5% managing broker | 96% | $317k | 63 | 61 | 36 | 81 |
| property, steady | 0%  | 33% | $152k | 46 | 79 | 89 | 84 |
| property, coasts | 0%  | 33% | $145k | 38 | 80 | 96 | 82 |
| chef, works hard | 89.7% executive chef | 97% | $167k | 67 | 50 | 20 | 79 |
| chef, steady | 0%  | 50% | $76k | 56 | 66 | 80 | 83 |
| chef, coasts | 0%  | 50% | $72k | 53 | 65 | 88 | 80 |
| engineer, works hard | 94.8% chief engineer | 99% | $384k | 59 | 70 | 55 | 83 |
| engineer, steady | 0%  | 40% | $181k | 41 | 82 | 88 | 86 |
| engineer, coasts | 0%  | 39% | $171k | 32 | 84 | 96 | 84 |
| mba, works hard | 98.2% senior partner or MD | 100% | $1.07M | 69 | 53 | 21 | 77 |
| mba, steady | 0%  | 25% | $238k | 56 | 71 | 67 | 87 |
| mba, coasts | 0%  | 25% | $205k | 47 | 77 | 78 | 86 |
| restaurant, works hard | 93% no top seat | 99% | $344k | 70 | 49 | 19 | 79 |
| restaurant, steady | 0%  | 50% | $78k | 56 | 66 | 81 | 79 |
| restaurant, coasts | 0%  | 50% | $75k | 52 | 68 | 91 | 83 |
| cleaning, works hard | 0% no top seat | 100% | $234k | 61 | 63 | 29 | 83 |
| cleaning, steady | 0%  | 38% | $64k | 56 | 60 | 78 | 78 |
| cleaning, coasts | 0%  | 32% | $61k | 53 | 60 | 92 | 77 |
| startup, works hard | 66.7% public company | 89% | $733k | 70 | 54 | 27 | 80 |
| startup, steady | 0%  | 40% | $234k | 62 | 58 | 75 | 81 |
| startup, coasts | 0%  | 27% | $181k | 54 | 65 | 89 | 85 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 100% | 0% | 1.7 | 96% | $3.76M | $22.55M | 65 | 698 |
| accounting, works hard, no time at home | 93.3% | 44.3% | 1.9 | 94.8% | $3.58M | $18.79M | 56 | 655 |
| teaching, steady, makes time | 97.4% | 0% | 1.6 | 100% | $346k | $1.89M | 85 | 853 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $221k | $1.07M | 55 | 509 |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 93.3%
- banking: 92% worked in investment banking
- bankers who made managing director: 13%. Private equity: 0.7%
- best single year of pay in banking: $3.36M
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
- restaurant: 93.3% opened a restaurant
- cleaning: 100% opened a cleaning business
- startup: 100% started a company

## Checks

- Died before 40: 1.2%
- Went bankrupt: 2.1%
- Were homeless at some point: 2.1%
- Slept on a friend's couch: 8.6%
- Were evicted: 2.9%
- Lines a life that name the old choice behind them: 5.3
- Years in a recession: 17.3%
- First full year of pay: accounting $90k, banking $204k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $33k, law $273k, tech $110k, nursing $106k, dental $183k, pharmacy $162k, vet $146k, pilot $57k, police $80k, fire $66k, sales $152k, property $65k, chef $46k, engineer $92k, mba $96k, restaurant $37k, cleaning $44k, startup $113k
- Income at 40: accounting $517k, banking $899k, medicine $805k, trade $201k, teaching $137k, retail $148k, military $108k, law $1.59M, tech $721k, nursing $312k, dental $373k, pharmacy $280k, vet $280k, pilot $592k, police $236k, fire $272k, sales $627k, property $325k, chef $159k, engineer $270k, mba $1.73M, restaurant $164k, cleaning $197k, startup $203k
- A steady accountant saver passes $1 million at 35 (middle), and 99.3% get there by 60
- Middle life at 30: health 79, happiness 69, stress 63. 45: health 69, happiness 61, stress 63. 60: health 61, happiness 68, stress 29. 75: health 55, happiness 71, stress 25
- Average points: Happiness 154 of 250, Wealth 177 of 200, Health 123 of 150, Relationships 107 of 150, Impact 92 of 150, Goals 41 of 100
- Best score: 964. Worst: 276. Over 900: 0.8%
- Events seen at least once: 545. Least seen: corp_provision (1), go_live (1), cloud_bill (2), late_again (2), h_interview (3), eco_options (5)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
