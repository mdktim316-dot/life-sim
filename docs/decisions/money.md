# Money

## Taxes and accounts

- One adult, single filer, standard deduction. A couple files together. State income tax is one simple rate per state. The mortgage deduction is ignored, since the game uses the standard one.
- Investment gains are taxed at a flat 15% when sold. Retirement money is free of penalties from 60, not 59 and a half.
- HSAs and traditional IRAs are not in the game.

## Free cash left

- One number from one place (`src/engine/systems/budget.ts`), and the year itself runs on the same math (`flows` and `spread` in `money.ts`). With no bonus and no repairs it is exactly what lands in the bank. Tests check that.
- It is a yearly number. Total cash is what is in the bank today. The invest screen shows both: Invest once moves cash, Every year sets aside free cash in dollars.
- Mortgage payments sit under Housing. Health insurance and impulse buys sit under Living costs. "What is in each number" has the split.
- **Impulse buys** are a small share taken before saving, so a dollar set aside is exactly a dollar less free cash. Better discipline shrinks them. They are what makes savers and spenders end up in different places.
- The car and home sheets run the real purchase on a copy of your life, so the free cash they show is the free cash you get.
- A cushion is under one month of bills (none), under three (thin) or three and up (fine).

## Living

- **One spending warning, in `systems/afford.ts`.** It says nothing when you can cover it for good, a calm note when savings cover the gap for longer than you will live, and a real warning only when the money runs out in a few years. It counts pay, cash, stocks after tax, retirement money you can reach, a home and a business. Every screen that shows a budget change uses the same note, and the numbers are under `afford` in `balance/normal.json`.
- **One lifestyle setting, at the top of Assets, for every career.** Frugal, normal, comfortable, lavish and star. Each is a base amount plus a share of income up to $400,000. Rent is separate, it is the place you picked.
- **Star** opens at $400,000 a year or a net worth of $4 million, in any job. Once picked it stays open, even after the money is gone.
- **Income past $400,000 turns into habits** ("the good life"), at the same share for each level and 33% for star. They climb 70% of the way in a year, fall 18% a year at most, and go on after the pay stops. Cutting back takes 75% off once a year. Family help sits next to it and goes on until you say stop.
- **Going broke** is the good life still running with nothing in cash or investments after a year that came up short. It can happen to anyone. In the sim about half of the reckless athletes with the friend's fund go broke and none of the careful ones do.
- Lifestyle costs something in school too. Room and board covers a normal life, frugal gives some back and anything above normal is yours to pay.
- Moving to another city costs $3,500.

## Bills, debt and trouble

- Surprise bills use cash first, then investments, then retirement money from 60, then the card, then a loan.
- Lenders cap a car loan at 125% of the car's value, and check income, credit and existing debt. You can always press Apply. The sheet hints when a no is likely, and a no goes in the log.
- Bankruptcy lets you keep the home you live in if you keep paying. Other homes are sold.

## The economy

- Booms, steady years and recessions run all the time. On top of them run **trends** that last one to five years: housing, tech and space booms and busts, high rates, cheap loans, fuel, a credit crunch, hospitals short on staff, a building rush, software taking the paperwork. One at a time, with two quiet years between. A boom ends in a crash about half the time.
- A trend moves home prices, stocks, mortgage rates and gas, and hits only the fields it should: hiring, raises, bonuses and layoffs, for your spouse and kids too. A crash or a credit crunch starts a recession.
- Stocks average about 6.5% a year after inflation over a lifetime, with trends on.
- **Assets, Economy** shows what is going on, which fields are hiring or cutting, this year's numbers and two charts for your whole life. The log gets one line when a trend starts and one when it ends, higher up if it is about your field.
- An investment year makes the news at +14% or better, or -7% or worse, once you have $3,000 invested. Home prices make it at +7.5% or -5.5%.

## Who looks after it

- **529 plans** sit on the investing page: pick a child, put money in once or every year, and see the balance and how much of college it should cover. The yearly amount comes out of free cash after the card and the Roth and before other investing, and a thin year puts in less. It grows 3% a year plus 40% of what stocks do (`love.json`, `plan`). Under 14 the estimate assumes a state school, after that it follows their grades. It stays out of your net worth, because it is theirs. The child's page only links here.
- One investing page, under Assets, for every career. Anybody with $100,000 in cash and investments can hire one of three: a fee-only planner (1% a year, invests spare cash, cuts impulse buys), a wealth manager on commission (no bill, a 5.5% sales charge and 1.8% a year inside the funds), or a family friend whose fund is gone in three to seven years. The page shows what the first two cost last year.
- Company stock from aerospace jobs and money saved in a business show there too. The career pages link to it.

## Showing it

- Payout cards show what came in or went out next to the old and new balance, signed, so color is never the only sign. Gigs show earnings and expenses separately.
- A book and its film rights split the payout three quarters to one quarter. That is a storytelling choice.
- A price on a choice is really taken, unless the outcome says its own amount. A test covers every priced choice.
- Bank, Investments, Loans, Net worth and Goals are under Assets. A brokerage, a Roth and a 401(k) are the ways to save.
- The net worth page starts with total assets and total debts. The full yearly budget is behind Details there.

## How to change it

- All money is in 2027 dollars and the game never shows a calendar year.
- Lifestyle past $400,000, advisers and going broke are in `purse.json` and `systems/purse.ts`, kept on `life.money`. Never put a money setting on a career's own page. `npx tsx sim/pros.ts 24 60` shows who goes broke.
- Taxes are in `taxes.json`, loans in `loans.json`, living costs in `balance/normal.json`, trends in `economy.json`. `groups` says which fields a trend moves. Events can ask for one with `trend`.
- Every pay change goes through `payLine` in `actions.ts`, so they all get the same line in the log.
