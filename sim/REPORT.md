# Balance report

1,000 lives per row, 14,000 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $388k | $3.74M | $16.19M | $651k | 62 | 49 | 81 | 596 / 674 / 734 |
| accounting, spender | $49k | $865k | $4.38M | $662k | 64 | 54 | 73 | 487 / 613 / 710 |
| banking, saver | $1.46M | $12.85M | $53.03M | $639k | 57 | 53 | 77 | 539 / 608 / 687 |
| banking, spender | $552k | $6.12M | $18.65M | $651k | 67 | 55 | 75 | 547 / 627 / 682 |
| medicine, saver | -$395k | $3.90M | $19.03M | $850k | 60 | 53 | 78 | 646 / 739 / 803 |
| medicine, spender | -$399k | $926k | $6.22M | $888k | 69 | 55 | 75 | 579 / 760 / 817 |
| trade, saver | $533k | $2.18M | $7.06M | $196k | 66 | 43 | 75 | 650 / 739 / 800 |
| trade, spender | $85k | $373k | $1.10M | $164k | 62 | 48 | 67 | 489 / 594 / 738 |
| teaching, saver | $109k | $859k | $3.24M | $142k | 67 | 48 | 80 | 533 / 820 / 875 |
| teaching, spender | $2k | $101k | $120k | $146k | 55 | 55 | 68 | 469 / 561 / 689 |
| retail, saver | $436k | $1.77M | $5.20M | $152k | 62 | 44 | 78 | 562 / 703 / 770 |
| retail, spender | $63k | $285k | $876k | $153k | 56 | 50 | 69 | 388 / 540 / 701 |
| military, saver | $344k | $1.79M | $6.23M | $119k | 66 | 44 | 87 | 765 / 825 / 861 |
| military, spender | $131k | $497k | $1.54M | $125k | 76 | 44 | 88 | 789 / 868 / 904 |

## How often it works out

- accounting: 98.5% earned the CPA
- public accounting starters who made partner: 97.2%
- banking: 97.1% worked in investment banking
- bankers who made managing director: 89.7%. Private equity: 0.7%
- best single year of pay in banking: $4.02M
- medicine: 99.2% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.7% became a journeyman
- trade lives that earned the master license: 99.4%. Ran their own shop: 50.7%
- teaching: 97.7% taught 20 or more years
- retail: 57.9% made store manager
- military: 97.6% served 20 or more years

## Checks

- Died before 40: 1.5%
- Went bankrupt: 10.3%
- Years in a recession: 15.2%
- First full year of pay: accounting $86k, banking $210k, medicine $68k, trade $54k, teaching $57k, retail $49k, military $33k
- Income at 40: accounting $569k, banking $2.16M, medicine $798k, trade $197k, teaching $145k, retail $167k, military $113k
- A steady accountant saver passes $1 million at 36 (middle), and 99.1% get there by 60
- Middle life at 30: health 74, happiness 67, stress 68. 45: health 57, happiness 58, stress 67. 60: health 53, happiness 70, stress 43. 75: health 52, happiness 74, stress 25
- Average points: Happiness 153 of 250, Wealth 170 of 200, Health 117 of 150, Relationships 103 of 150, Impact 95 of 150, Goals 42 of 100
- Best score: 950. Worst: 254. Over 900: 1%
- Events seen at least once: 203. Least seen: inventory_breaks (7), inventory_count (14), trust_opens (66), trust_opens_small (72), trust_papers (138), field_side_project (201)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. They also work the longest hours on offer until 35 (banking excepted), live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
