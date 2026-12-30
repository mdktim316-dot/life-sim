# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,813 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $495k | $4.18M | $20.94M | $733k | 59 | 52 | 81 | 580 / 641 / 697 |
| accounting, spender | $56k | $677k | $4.24M | $713k | 60 | 58 | 77 | 472 / 600 / 683 |
| banking, saver | $1.65M | $11.36M | $41.60M | $619k | 56 | 54 | 76 | 535 / 603 / 678 |
| banking, spender | $625k | $3.74M | $13.85M | $630k | 64 | 57 | 77 | 529 / 607 / 676 |
| medicine, saver | -$303k | $4.48M | $29.61M | $904k | 60 | 54 | 80 | 680 / 732 / 788 |
| medicine, spender | -$361k | $1.04M | $8.26M | $944k | 68 | 57 | 80 | 660 / 748 / 789 |
| trade, saver | $580k | $3.53M | $14.84M | $267k | 62 | 44 | 77 | 626 / 710 / 772 |
| trade, spender | $100k | $409k | $1.03M | $189k | 59 | 51 | 75 | 499 / 597 / 715 |
| teaching, saver | $164k | $1.09M | $4.77M | $135k | 65 | 48 | 81 | 674 / 770 / 822 |
| teaching, spender | $12k | $145k | $225k | $139k | 59 | 56 | 77 | 516 / 605 / 744 |
| retail, saver | $320k | $1.77M | $5.49M | $146k | 58 | 48 | 79 | 585 / 659 / 721 |
| retail, spender | $52k | $247k | $725k | $147k | 50 | 56 | 76 | 406 / 492 / 628 |
| military, saver | $375k | $2.05M | $8.55M | $121k | 57 | 48 | 85 | 690 / 761 / 804 |
| military, spender | $139k | $508k | $1.78M | $126k | 68 | 49 | 87 | 701 / 795 / 835 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 96.6% partner or CFO | 99% | $736k | 71 | 52 | 21 | 82 |
| accounting, steady | 0%  | 40% | $189k | 56 | 71 | 74 | 86 |
| accounting, coasts | 0%  | 40% | $160k | 45 | 78 | 96 | 86 |
| banking, works hard | 76.7% managing director or PE partner | 94% | $629k | 76 | 45 | 23 | 77 |
| banking, steady | 0%  | 50% | $330k | 66 | 61 | 58 | 82 |
| banking, coasts | 0%  | 33% | $234k | 58 | 67 | 81 | 86 |
| medicine, works hard | 89.5% department chief | 95% | $904k | 74 | 55 | 28 | 81 |
| medicine, steady | 0%  | 50% | $801k | 65 | 66 | 62 | 83 |
| medicine, coasts | 0%  | 50% | $722k | 52 | 78 | 96 | 85 |
| trade, works hard | 66.7% superintendent | 99% | $291k | 58 | 61 | 36 | 78 |
| trade, steady | 0%  | 67% | $154k | 44 | 79 | 88 | 80 |
| trade, coasts | 0%  | 61% | $112k | 35 | 81 | 98 | 82 |
| teaching, works hard | 83.7% principal | 95% | $136k | 64 | 65 | 44 | 82 |
| teaching, steady | 0%  | 33% | $100k | 47 | 80 | 88 | 85 |
| teaching, coasts | 0%  | 33% | $94k | 39 | 79 | 96 | 84 |
| retail, works hard | 94.3% district manager | 99% | $146k | 64 | 52 | 49 | 80 |
| retail, steady | 0%  | 72% | $84k | 55 | 59 | 83 | 82 |
| retail, coasts | 0%  | 50% | $60k | 54 | 55 | 92 | 80 |
| military, works hard | 83.3% master sergeant or colonel | 94% | $121k | 63 | 50 | 33 | 85 |
| military, steady | 1.4%  | 67% | $88k | 50 | 66 | 76 | 86 |
| military, coasts | 0%  | 58% | $81k | 40 | 72 | 90 | 83 |
| law, works hard | 89.3% partner, general counsel or district attorney | 97% | $2.24M | 70 | 54 | 25 | 79 |
| law, steady | 0%  | 25% | $400k | 59 | 71 | 79 | 80 |
| law, coasts | 0%  | 13% | $345k | 50 | 79 | 96 | 83 |
| tech, works hard | 82.1% CTO or distinguished engineer | 96% | $629k | 64 | 62 | 39 | 81 |
| tech, steady | 0%  | 40% | $266k | 48 | 80 | 90 | 82 |
| tech, coasts | 0%  | 36% | $229k | 39 | 83 | 97 | 83 |
| nursing, works hard | 94.7% chief nursing officer | 99% | $335k | 68 | 61 | 32 | 79 |
| nursing, steady | 0%  | 25% | $147k | 55 | 77 | 86 | 87 |
| nursing, coasts | 0%  | 25% | $134k | 46 | 84 | 98 | 87 |
| dental, works hard | 91.5% regional dental director | 97% | $387k | 60 | 69 | 52 | 81 |
| dental, steady | 0%  | 33% | $251k | 47 | 80 | 86 | 81 |
| dental, coasts | 0%  | 29% | $240k | 41 | 82 | 94 | 81 |
| pharmacy, works hard | 82.1% director of pharmacy | 94% | $294k | 62 | 64 | 49 | 82 |
| pharmacy, steady | 0%  | 33% | $197k | 50 | 75 | 85 | 87 |
| pharmacy, coasts | 0%  | 33% | $184k | 43 | 76 | 93 | 87 |
| vet, works hard | 90.6% medical director | 97% | $290k | 62 | 68 | 49 | 82 |
| vet, steady | 0%  | 33% | $197k | 50 | 79 | 86 | 83 |
| vet, coasts | 0%  | 33% | $184k | 44 | 81 | 94 | 84 |
| pilot, works hard | 89.7% chief pilot | 98% | $550k | 62 | 66 | 35 | 81 |
| pilot, steady | 0%  | 60% | $286k | 47 | 86 | 88 | 84 |
| pilot, coasts | 0%  | 59% | $255k | 42 | 87 | 98 | 87 |
| police, works hard | 90.9% chief of police | 98% | $263k | 71 | 54 | 27 | 76 |
| police, steady | 0%  | 40% | $154k | 57 | 72 | 83 | 84 |
| police, coasts | 0%  | 27% | $123k | 48 | 77 | 97 | 83 |
| fire, works hard | 95.7% fire chief | 99% | $252k | 65 | 63 | 30 | 78 |
| fire, steady | 0%  | 40% | $116k | 48 | 81 | 88 | 78 |
| fire, coasts | 0%  | 32% | $99k | 42 | 83 | 96 | 81 |
| sales, works hard | 87.5% vice president of sales | 97% | $397k | 66 | 57 | 34 | 80 |
| sales, steady | 0%  | 40% | $148k | 49 | 74 | 89 | 85 |
| sales, coasts | 0%  | 36% | $138k | 40 | 77 | 96 | 82 |
| property, works hard | 87.9% managing broker | 96% | $320k | 63 | 60 | 37 | 81 |
| property, steady | 0%  | 33% | $153k | 46 | 78 | 89 | 82 |
| property, coasts | 0%  | 33% | $142k | 38 | 81 | 96 | 82 |
| chef, works hard | 89.3% executive chef | 97% | $166k | 67 | 49 | 18 | 79 |
| chef, steady | 0%  | 50% | $76k | 56 | 65 | 80 | 78 |
| chef, coasts | 0%  | 50% | $71k | 53 | 65 | 92 | 80 |
| engineer, works hard | 93.2% chief engineer | 99% | $402k | 60 | 69 | 56 | 80 |
| engineer, steady | 0%  | 40% | $187k | 41 | 82 | 89 | 84 |
| engineer, coasts | 0%  | 39% | $168k | 32 | 83 | 96 | 84 |
| mba, works hard | 94.6% senior partner or MD | 99% | $1.13M | 69 | 52 | 19 | 77 |
| mba, steady | 0%  | 28% | $244k | 57 | 69 | 66 | 86 |
| mba, coasts | 0%  | 26% | $204k | 48 | 76 | 78 | 84 |
| restaurant, works hard | 94.6% executive chef, or 14 or more locations | 99% | $268k | 71 | 46 | 20 | 77 |
| restaurant, steady | 0%  | 50% | $80k | 55 | 67 | 85 | 82 |
| restaurant, coasts | 0%  | 50% | $75k | 50 | 70 | 92 | 83 |
| cleaning, works hard | 0% 14 or more crews | 99% | $352k | 58 | 58 | 28 | 79 |
| cleaning, steady | 0%  | 20% | $87k | 56 | 60 | 76 | 78 |
| cleaning, coasts | 0%  | 30% | $59k | 56 | 54 | 90 | 84 |
| carlot, works hard | 1.9% 14 or more lots | 93% | $744k | 61 | 61 | 30 | 82 |
| carlot, steady | 0%  | 33% | $172k | 55 | 69 | 81 | 87 |
| carlot, coasts | 0%  | 27% | $99k | 53 | 67 | 94 | 86 |
| startup, works hard | 0% 12 or more products | 71% | $762k | 69 | 52 | 26 | 77 |
| startup, steady | 0%  | 40% | $228k | 63 | 57 | 74 | 85 |
| startup, coasts | 0%  | 24% | $164k | 56 | 62 | 87 | 85 |
| aerospace, works hard | 91.5% the top title where they work | 98% | $285k | 64 | 69 | 45 | 80 |
| aerospace, steady | 0%  | 45% | $203k | 49 | 81 | 78 | 80 |
| aerospace, coasts | 0%  | 46% | $185k | 40 | 85 | 94 | 80 |
| rocketeer, works hard | 51.8% founder of a launch company | 87% | $317k | 69 | 57 | 30 | 78 |
| rocketeer, steady | 0%  | 47% | $188k | 57 | 72 | 76 | 80 |
| rocketeer, coasts | 0%  | 40% | $162k | 47 | 77 | 93 | 80 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 98.7% | 1.4% | 1.6 | 98.3% | $3.81M | $20.17M | 64 | 710 |
| accounting, works hard, no time at home | 96% | 30.6% | 1.7 | 96.1% | $3.60M | $21.79M | 56 | 656 |
| teaching, steady, makes time | 97.4% | 0% | 1.5 | 100% | $467k | $1.93M | 85 | 851 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $214k | $1.04M | 56 | 560 |

## Businesses

Whole lives from birth, counting only the ones that opened a business. Sales are the best single year.

| Plan | Opened one | Most places, middle life | $1M in sales | $10M | $100M |
| --- | --- | --- | --- | --- | --- |
| trade, works hard | 74 of 150 | 14 | 97.3% | 37.8% | 0% |
| trade, steady | 37 of 75 | 1 | 40.5% | 0% | 0% |
| trade, coasts | 29 of 75 | 1 | 0% | 0% | 0% |
| restaurant, works hard | 57 of 60 | 3 | 100% | 17.5% | 0% |
| cleaning, works hard | 60 of 60 | 21 | 93.3% | 3.3% | 0% |
| cleaning, steady | 30 of 30 | 2 | 0% | 0% | 0% |
| cleaning, coasts | 30 of 30 | 1 | 0% | 0% | 0% |
| carlot, works hard | 60 of 60 | 11 | 100% | 96.7% | 6.7% |
| carlot, steady | 30 of 30 | 2 | 100% | 0% | 0% |
| carlot, coasts | 30 of 30 | 1 | 100% | 0% | 0% |
| startup, works hard | 60 of 60 | 6 | 93.3% | 36.7% | 10% |
| startup, steady | 30 of 30 | 1 | 0% | 0% | 0% |
| startup, coasts | 30 of 30 | 1 | 0% | 0% | 0% |
| rocketeer, works hard | 59 of 60 | 3 | 88.1% | 22% | 5.1% |
| rocketeer, steady | 29 of 30 | 1 | 0% | 0% | 0% |
| rocketeer, coasts | 28 of 30 | 1 | 0% | 0% | 0% |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 95.3%
- banking: 92% worked in investment banking
- bankers who made managing director: 8.7%. Private equity: 2.9%
- best single year of pay in banking: $3.93M
- medicine: 100% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.3% became a journeyman
- trade lives that earned the master license: 98.7%. Ran their own shop: 49.3%
- teaching: 98.7% taught 20 or more years
- retail: 94.7% made store manager
- military: 98% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 96.7% joined the police
- fire: 78.3% joined the fire department
- sales: 98.3% worked in sales
- property: 100% sold real estate
- chef: 98.3% worked in a kitchen
- engineer: 100% became a professional engineer
- mba: 98.3% worked in consulting
- restaurant: 95% opened a restaurant
- cleaning: 100% opened a cleaning business
- carlot: 100% opened a used car lot
- startup: 100% started a company

## Checks

- Died before 40: 1.5%
- Went bankrupt: 1.5%
- Were homeless at some point: 1.9%
- Slept on a friend's couch: 7.1%
- Were evicted: 3.1%
- Lines a life that name the old choice behind them: 4.4
- Years in a recession: 17.1%
- First full year of pay: accounting $90k, banking $206k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $33k, law $273k, tech $111k, nursing $109k, dental $183k, pharmacy $162k, vet $147k, pilot $57k, police $79k, fire $69k, sales $153k, property $65k, chef $46k, engineer $92k, mba $96k, restaurant $37k, cleaning $42k, carlot $158k, startup $108k, aerospace $102k, rocketeer $106k
- Income at 40: accounting $522k, banking $938k, medicine $843k, trade $162k, teaching $137k, retail $147k, military $108k, law $1.58M, tech $692k, nursing $312k, dental $370k, pharmacy $275k, vet $280k, pilot $592k, police $233k, fire $275k, sales $627k, property $340k, chef $157k, engineer $264k, mba $1.78M, restaurant $133k, cleaning $102k, carlot $220k, startup $102k, aerospace $245k, rocketeer $117k
- A steady accountant saver passes $1 million at 35 (middle), and 98% get there by 60
- Middle life at 30: health 71, happiness 69, stress 63. 45: health 67, happiness 62, stress 63. 60: health 60, happiness 68, stress 29. 75: health 54, happiness 71, stress 25
- Average points: Happiness 156 of 250, Wealth 178 of 200, Health 121 of 150, Relationships 108 of 150, Impact 97 of 150, Goals 41 of 100
- Best score: 941. Worst: 258. Over 900: 0.6%
- Events seen at least once: 936. Least seen: footnote_fourteen (1), filing_deadline (1), corp_provision (1), h_interview (1), go_live (1), eco_options (1)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
