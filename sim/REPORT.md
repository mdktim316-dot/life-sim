# Balance report

1,000 lives per row, 12,000 in all. Same luck for the saver and the spender in each career. Run `npm run sim` to rebuild this.

Money is in 2027 dollars and is the middle life in each group. Score is the bottom 10% / middle / top 10%.

| Plan | Net worth at 30 | At 45 | At 65 | Top salary | Happiness | Stress | Age at death | Score |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| accounting, saver | $236k | $1.26M | $4.82M | $183k | 60 | 58 | 81 | 570 / 680 / 729 |
| accounting, spender | $12k | $167k | $632k | $178k | 48 | 71 | 71 | 282 / 409 / 606 |
| banking, saver | $304k | $1.49M | $5.60M | $274k | 69 | 48 | 81 | 660 / 748 / 786 |
| banking, spender | $7k | $204k | $587k | $282k | 59 | 62 | 77 | 419 / 509 / 684 |
| medicine, saver | -$344k | $2.53M | $11.89M | $696k | 60 | 60 | 75 | 560 / 689 / 750 |
| medicine, spender | -$361k | $614k | $4.63M | $633k | 63 | 65 | 74 | 370 / 670 / 812 |
| trade, saver | $396k | $1.34M | $4.23M | $128k | 66 | 47 | 79 | 653 / 757 / 805 |
| trade, spender | $56k | $145k | $530k | $113k | 60 | 58 | 75 | 434 / 564 / 696 |
| teaching, saver | $50k | $319k | $1.44M | $95k | 67 | 56 | 82 | 593 / 794 / 861 |
| teaching, spender | -$22k | $52k | $102k | $95k | 51 | 69 | 75 | 380 / 527 / 665 |
| retail, saver | $64k | $138k | $576k | $77k | 48 | 59 | 79 | 331 / 499 / 697 |
| retail, spender | $10k | $67k | $258k | $77k | 37 | 66 | 76 | 275 / 393 / 534 |

## How often it works out

- accounting: 99.6% earned the CPA
- public accounting starters who made partner: 4.4%
- banking: 22.1% worked in investment banking
- bankers who made managing director: 10.4%. Private equity: 2.3%
- best single year of pay in banking: $2.38M
- medicine: 90.1% finished residency
  - pediatrics: 9.3% of doctors
  - family: 12.2% of doctors
  - obgyn: 3.3% of doctors
  - anesthesiology: 52.8% of doctors
  - plastic: 22.3% of doctors
- trade: 99.9% became a journeyman
- trade lives that earned the master license: 99.6%. Ran their own shop: 58.4%
- teaching: 97.2% taught 20 or more years
- retail: 66.6% made store manager

## Checks

- Died before 40: 1.7%
- Went bankrupt: 21.9%
- Years in a recession: 15.1%
- First full year of pay: accounting $79k, banking $120k, medicine $77k, trade $53k, teaching $55k, retail $29k
- Income at 40: accounting $147k, banking $203k, medicine $551k, trade $112k, teaching $86k, retail $57k
- A steady accountant saver passes $1 million at 42 (middle), and 96.1% get there by 60
- Middle life at 30: health 66, happiness 51, stress 69. 45: health 60, happiness 58, stress 59. 60: health 54, happiness 65, stress 52. 75: health 46, happiness 69, stress 29
- Average points: Happiness 128 of 250, Wealth 145 of 200, Health 109 of 150, Relationships 91 of 150, Impact 82 of 150, Goals 39 of 100
- Best score: 897. Worst: 125. Over 900: 0%
- Events seen at least once: 114. Least seen: no_friends_left (65), insider_inquiry (127), inventory_breaks (168), closing_dinner (198), cancel_trip (220), model_error (221)

## Who the bots are

Savers live cheaply until 25, then normally, then comfortably past $150,000. They put 8% in the 401(k), half the limit in a Roth, pay cash for a used Corolla and retire once they can afford it. They also work the longest hours on offer until 35 (banking excepted), live at home until 24 if they start at 18, and share an apartment until 28, so their numbers are what discipline can do, not what is typical. Spenders pick the comfortable or lavish lifestyle, save almost nothing and finance the nicest car a lender will approve every six years. Both answer events at random. Banking starts from an Ivy or private school with a 3.75 GPA. Medicine starts pre-med with a 3.75. Trade and retail start at 18.
