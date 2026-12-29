# Balance report

150 lives per row in the first table (60 for the careers added in Phase 2), 5,573 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $507k | $4.26M | $20.99M | $730k | 59 | 52 | 81 | 584 / 641 / 701 |
| accounting, spender | $49k | $690k | $4.60M | $709k | 60 | 58 | 75 | 488 / 598 / 684 |
| banking, saver | $1.64M | $10.92M | $44.11M | $627k | 56 | 54 | 76 | 534 / 603 / 676 |
| banking, spender | $635k | $3.85M | $14.30M | $636k | 64 | 57 | 75 | 532 / 610 / 672 |
| medicine, saver | -$306k | $4.61M | $28.92M | $908k | 60 | 54 | 81 | 681 / 734 / 789 |
| medicine, spender | -$362k | $1.14M | $8.24M | $927k | 68 | 57 | 80 | 674 / 747 / 787 |
| trade, saver | $580k | $3.54M | $14.97M | $267k | 62 | 44 | 77 | 628 / 710 / 773 |
| trade, spender | $101k | $389k | $1.12M | $185k | 59 | 51 | 75 | 478 / 597 / 708 |
| teaching, saver | $167k | $1.17M | $4.70M | $135k | 65 | 48 | 82 | 678 / 764 / 824 |
| teaching, spender | $11k | $143k | $178k | $139k | 59 | 56 | 78 | 518 / 605 / 746 |
| retail, saver | $320k | $1.67M | $5.49M | $146k | 58 | 48 | 80 | 579 / 660 / 736 |
| retail, spender | $49k | $248k | $708k | $146k | 50 | 56 | 75 | 404 / 500 / 616 |
| military, saver | $371k | $2.08M | $7.99M | $120k | 57 | 48 | 85 | 685 / 763 / 800 |
| military, spender | $139k | $504k | $1.67M | $126k | 68 | 48 | 87 | 713 / 795 / 837 |

## Who reaches the top

Top jobs are partner, managing director, department chief, CFO and the like. Counted among people who worked at least three years in the field and lived to 50. Climb is how far up the ladder the average person got.

| Plan | Reached a top job | Climb | Top salary | Stress, 25 to 54 | Happiness, 25 to 54 | Closeness to people at 45 | Age at death |
| --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard | 95.2% partner or CFO | 99% | $736k | 71 | 52 | 21 | 81 |
| accounting, steady | 0%  | 40% | $193k | 55 | 71 | 74 | 85 |
| accounting, coasts | 0%  | 40% | $157k | 45 | 78 | 96 | 86 |
| banking, works hard | 81.5% managing director or PE partner | 95% | $636k | 76 | 45 | 23 | 78 |
| banking, steady | 0%  | 50% | $328k | 66 | 61 | 58 | 84 |
| banking, coasts | 0%  | 35% | $233k | 57 | 68 | 83 | 87 |
| medicine, works hard | 91.6% department chief | 96% | $911k | 74 | 55 | 29 | 81 |
| medicine, steady | 0%  | 50% | $802k | 65 | 66 | 62 | 81 |
| medicine, coasts | 0%  | 50% | $723k | 52 | 77 | 96 | 85 |
| trade, works hard | 66.7% superintendent | 99% | $290k | 57 | 61 | 36 | 79 |
| trade, steady | 0%  | 68% | $152k | 44 | 78 | 88 | 81 |
| trade, coasts | 0%  | 62% | $114k | 35 | 80 | 98 | 83 |
| teaching, works hard | 83.7% principal | 95% | $138k | 64 | 65 | 45 | 83 |
| teaching, steady | 0%  | 33% | $99k | 47 | 80 | 88 | 85 |
| teaching, coasts | 0%  | 33% | $94k | 39 | 79 | 96 | 86 |
| retail, works hard | 94.4% district manager | 99% | $146k | 64 | 52 | 49 | 80 |
| retail, steady | 0%  | 73% | $84k | 54 | 61 | 85 | 80 |
| retail, coasts | 0%  | 49% | $60k | 54 | 55 | 91 | 83 |
| military, works hard | 83.9% master sergeant or colonel | 95% | $120k | 63 | 49 | 33 | 85 |
| military, steady | 1.4%  | 67% | $87k | 50 | 66 | 76 | 86 |
| military, coasts | 0%  | 59% | $81k | 40 | 72 | 90 | 84 |
| law, works hard | 87.7% partner, general counsel or district attorney | 97% | $2.22M | 70 | 54 | 24 | 78 |
| law, steady | 0%  | 25% | $401k | 59 | 71 | 79 | 82 |
| law, coasts | 0%  | 14% | $345k | 50 | 79 | 96 | 82 |
| tech, works hard | 82.1% CTO or distinguished engineer | 96% | $632k | 64 | 62 | 39 | 81 |
| tech, steady | 0%  | 40% | $267k | 48 | 80 | 90 | 82 |
| tech, coasts | 0%  | 36% | $228k | 39 | 83 | 97 | 82 |
| nursing, works hard | 94.7% chief nursing officer | 99% | $329k | 68 | 62 | 32 | 79 |
| nursing, steady | 0%  | 25% | $148k | 55 | 77 | 86 | 82 |
| nursing, coasts | 0%  | 25% | $135k | 46 | 84 | 98 | 86 |
| dental, works hard | 91.5% regional dental director | 97% | $395k | 60 | 69 | 51 | 81 |
| dental, steady | 0%  | 33% | $249k | 47 | 80 | 86 | 81 |
| dental, coasts | 0%  | 31% | $236k | 41 | 82 | 94 | 81 |
| pharmacy, works hard | 78.9% director of pharmacy | 93% | $292k | 62 | 64 | 48 | 83 |
| pharmacy, steady | 0%  | 33% | $195k | 51 | 74 | 85 | 87 |
| pharmacy, coasts | 0%  | 33% | $184k | 44 | 76 | 93 | 87 |
| vet, works hard | 88.7% medical director | 96% | $290k | 62 | 68 | 50 | 83 |
| vet, steady | 0%  | 33% | $197k | 50 | 80 | 86 | 85 |
| vet, coasts | 0%  | 33% | $188k | 43 | 82 | 95 | 83 |
| pilot, works hard | 91.4% chief pilot | 98% | $551k | 61 | 66 | 35 | 85 |
| pilot, steady | 0%  | 60% | $286k | 47 | 86 | 88 | 84 |
| pilot, coasts | 0%  | 59% | $254k | 42 | 87 | 99 | 87 |
| police, works hard | 89.1% chief of police | 98% | $263k | 71 | 54 | 27 | 77 |
| police, steady | 0%  | 40% | $154k | 57 | 72 | 83 | 84 |
| police, coasts | 0%  | 26% | $123k | 48 | 77 | 97 | 83 |
| fire, works hard | 95.5% fire chief | 99% | $245k | 65 | 63 | 30 | 80 |
| fire, steady | 0%  | 40% | $114k | 48 | 81 | 87 | 78 |
| fire, coasts | 0%  | 33% | $99k | 41 | 83 | 96 | 81 |
| sales, works hard | 83.9% vice president of sales | 97% | $388k | 66 | 57 | 34 | 80 |
| sales, steady | 0%  | 40% | $148k | 49 | 74 | 89 | 84 |
| sales, coasts | 0%  | 35% | $138k | 40 | 77 | 96 | 82 |
| property, works hard | 89.5% managing broker | 96% | $322k | 64 | 60 | 36 | 81 |
| property, steady | 0%  | 33% | $153k | 46 | 78 | 89 | 83 |
| property, coasts | 0%  | 33% | $142k | 38 | 81 | 96 | 83 |
| chef, works hard | 89.5% executive chef | 97% | $166k | 67 | 50 | 18 | 81 |
| chef, steady | 0%  | 50% | $76k | 57 | 64 | 80 | 79 |
| chef, coasts | 0%  | 50% | $72k | 53 | 65 | 93 | 81 |
| engineer, works hard | 93.2% chief engineer | 99% | $404k | 60 | 69 | 56 | 80 |
| engineer, steady | 0%  | 40% | $181k | 41 | 82 | 89 | 84 |
| engineer, coasts | 0%  | 39% | $167k | 33 | 83 | 97 | 84 |
| mba, works hard | 96.4% senior partner or MD | 99% | $1.20M | 69 | 53 | 19 | 80 |
| mba, steady | 0%  | 29% | $247k | 57 | 69 | 65 | 81 |
| mba, coasts | 0%  | 26% | $206k | 48 | 77 | 78 | 84 |
| restaurant, works hard | 93% executive chef, or 14 or more locations | 98% | $276k | 70 | 47 | 20 | 77 |
| restaurant, steady | 0%  | 50% | $80k | 56 | 67 | 85 | 82 |
| restaurant, coasts | 0%  | 50% | $72k | 50 | 70 | 92 | 83 |
| cleaning, works hard | 0% 14 or more crews | 100% | $368k | 58 | 58 | 28 | 79 |
| cleaning, steady | 0%  | 20% | $80k | 55 | 61 | 78 | 84 |
| cleaning, coasts | 0%  | 31% | $58k | 56 | 55 | 90 | 84 |
| carlot, works hard | 1.9% 14 or more lots | 95% | $682k | 61 | 61 | 30 | 81 |
| carlot, steady | 0%  | 30% | $153k | 56 | 68 | 81 | 85 |
| carlot, coasts | 0%  | 28% | $99k | 52 | 68 | 94 | 86 |
| startup, works hard | 0% 12 or more products | 69% | $750k | 69 | 52 | 26 | 77 |
| startup, steady | 0%  | 40% | $220k | 63 | 58 | 75 | 83 |
| startup, coasts | 0%  | 23% | $165k | 56 | 63 | 89 | 85 |

## With a family

Everyone above stays single. These date from 24, marry, and try for two kids.

| Plan | Married | Later divorced | Kids | Kids with a degree | Net worth at 45 | At 65 | Happiness, 25 to 54 | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, works hard, makes time | 98.7% | 1.4% | 1.7 | 96.6% | $3.88M | $20.98M | 64 | 704 |
| accounting, works hard, no time at home | 94.7% | 33.8% | 1.7 | 94.5% | $3.51M | $20.73M | 55 | 661 |
| teaching, steady, makes time | 97.4% | 0% | 1.5 | 100% | $484k | $2.83M | 85 | 840 |
| retail, works hard, makes time | 100% | 0% | 1.6 | 100% | $193k | $1.05M | 54 | 564 |

## Businesses

Whole lives from birth, counting only the ones that opened a business. Sales are the best single year.

| Plan | Opened one | Most places, middle life | $1M in sales | $10M | $100M |
| --- | --- | --- | --- | --- | --- |
| trade, works hard | 74 of 150 | 13 | 100% | 39.2% | 0% |
| trade, steady | 37 of 75 | 1 | 37.8% | 0% | 0% |
| trade, coasts | 30 of 75 | 1 | 0% | 0% | 0% |
| restaurant, works hard | 57 of 60 | 3 | 100% | 15.8% | 0% |
| cleaning, works hard | 60 of 60 | 22 | 96.7% | 5% | 0% |
| cleaning, steady | 30 of 30 | 2 | 0% | 0% | 0% |
| cleaning, coasts | 30 of 30 | 1 | 0% | 0% | 0% |
| carlot, works hard | 60 of 60 | 12 | 100% | 96.7% | 6.7% |
| carlot, steady | 30 of 30 | 2 | 100% | 0% | 0% |
| carlot, coasts | 30 of 30 | 1 | 100% | 0% | 0% |
| startup, works hard | 60 of 60 | 6 | 95% | 38.3% | 8.3% |
| startup, steady | 30 of 30 | 1 | 0% | 0% | 0% |
| startup, coasts | 30 of 30 | 1 | 0% | 0% | 0% |

## How often it works out

- accounting: 99.3% earned the CPA
- public accounting starters who made partner: 95.3%
- banking: 91.3% worked in investment banking
- bankers who made managing director: 6.6%. Private equity: 2.9%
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
- retail: 96% made store manager
- military: 97.3% served 20 or more years
- law: 100% passed the bar
- tech: 100% worked in software
- nursing: 100% became a nurse
- dental: 100% became a dentist
- pharmacy: 100% became a pharmacist
- vet: 98.3% became a vet
- pilot: 100% got the commercial license
- police: 96.7% joined the police
- fire: 75% joined the fire department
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
- Went bankrupt: 1.6%
- Were homeless at some point: 1.5%
- Slept on a friend's couch: 6.7%
- Were evicted: 2.9%
- Lines a life that name the old choice behind them: 4.5
- Years in a recession: 17.3%
- First full year of pay: accounting $90k, banking $204k, medicine $68k, trade $55k, teaching $56k, retail $33k, military $33k, law $273k, tech $110k, nursing $109k, dental $184k, pharmacy $162k, vet $147k, pilot $57k, police $81k, fire $69k, sales $157k, property $65k, chef $46k, engineer $92k, mba $96k, restaurant $37k, cleaning $42k, carlot $161k, startup $108k
- Income at 40: accounting $538k, banking $931k, medicine $841k, trade $162k, teaching $138k, retail $148k, military $108k, law $1.53M, tech $699k, nursing $312k, dental $369k, pharmacy $276k, vet $280k, pilot $592k, police $240k, fire $275k, sales $627k, property $346k, chef $157k, engineer $268k, mba $1.78M, restaurant $152k, cleaning $112k, carlot $235k, startup $105k
- A steady accountant saver passes $1 million at 35 (middle), and 98.7% get there by 60
- Middle life at 30: health 71, happiness 68, stress 63. 45: health 67, happiness 61, stress 63. 60: health 60, happiness 68, stress 29. 75: health 54, happiness 71, stress 25
- Average points: Happiness 156 of 250, Wealth 178 of 200, Health 121 of 150, Relationships 108 of 150, Impact 97 of 150, Goals 41 of 100
- Best score: 969. Worst: 256. Over 900: 0.8%
- Events seen at least once: 767. Least seen: c_alone (1), corp_provision (1), late_again (1), h_kindness (3), guest_list (3), leave_after (4)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. Unless a row says steady or coasts, everyone works harder until 55 and eases off when stress gets dangerous. Savers live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
