# Balance report

1,000 lives per row, 14,000 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $372k | $3.68M | $16.31M | $654k | 63 | 49 | 80 | 603 / 679 / 738 |
| accounting, spender | $45k | $905k | $4.47M | $664k | 65 | 54 | 74 | 497 / 620 / 719 |
| banking, saver | $1.42M | $12.48M | $48.28M | $637k | 58 | 53 | 76 | 545 / 612 / 696 |
| banking, spender | $526k | $5.70M | $17.73M | $649k | 67 | 54 | 75 | 531 / 628 / 692 |
| medicine, saver | -$412k | $3.76M | $18.66M | $849k | 61 | 52 | 77 | 648 / 741 / 810 |
| medicine, spender | -$433k | $833k | $6.21M | $886k | 69 | 54 | 75 | 582 / 762 / 820 |
| trade, saver | $510k | $2.08M | $6.93M | $194k | 67 | 42 | 75 | 650 / 740 / 802 |
| trade, spender | $81k | $374k | $1.12M | $164k | 63 | 48 | 69 | 493 / 598 / 740 |
| teaching, saver | $95k | $828k | $3.06M | $142k | 67 | 48 | 81 | 524 / 816 / 876 |
| teaching, spender | -$3k | $99k | $115k | $145k | 56 | 55 | 70 | 472 / 564 / 682 |
| retail, saver | $419k | $1.68M | $4.60M | $151k | 63 | 44 | 77 | 555 / 700 / 776 |
| retail, spender | $63k | $292k | $854k | $153k | 56 | 50 | 69 | 396 / 548 / 698 |
| military, saver | $333k | $1.73M | $6.11M | $118k | 66 | 44 | 87 | 762 / 826 / 860 |
| military, spender | $122k | $478k | $1.55M | $124k | 76 | 44 | 88 | 798 / 871 / 906 |

## How often it works out

- accounting: 99.5% earned the CPA
- public accounting starters who made partner: 99.3%
- banking: 93.6% worked in investment banking
- bankers who made managing director: 89.5%. Private equity: 0.9%
- best single year of pay in banking: $3.92M
- medicine: 99.2% finished residency
  - pediatrics: 0% of doctors
  - family: 0% of doctors
  - obgyn: 0% of doctors
  - anesthesiology: 0% of doctors
  - plastic: 100% of doctors
- trade: 99.7% became a journeyman
- trade lives that earned the master license: 99.5%. Ran their own shop: 48.6%
- teaching: 97.7% taught 20 or more years
- retail: 58.7% made store manager
- military: 98.9% served 20 or more years

## Checks

- Died before 40: 1.5%
- Went bankrupt: 10.2%
- Years in a recession: 15.2%
- First full year of pay: accounting $86k, banking $209k, medicine $68k, trade $54k, teaching $57k, retail $49k, military $32k
- Income at 40: accounting $576k, banking $2.16M, medicine $798k, trade $197k, teaching $145k, retail $166k, military $113k
- A steady accountant saver passes $1 million at 36 (middle), and 99% get there by 60
- Middle life at 30: health 74, happiness 67, stress 68. 45: health 57, happiness 59, stress 67. 60: health 52, happiness 71, stress 44. 75: health 50, happiness 75, stress 24
- Average points: Happiness 155 of 250, Wealth 169 of 200, Health 118 of 150, Relationships 102 of 150, Impact 96 of 150, Goals 42 of 100
- Best score: 940. Worst: 261. Over 900: 1%
- Events seen at least once: 117. Least seen: inventory_count (3), inventory_breaks (3), field_side_project (154), no_friends_left (541), unpaid_invoice (635), model_error (640)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. They also work the longest hours on offer until 35 (banking excepted), live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
