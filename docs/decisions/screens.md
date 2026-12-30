# Screens, saves and publishing

BitLife is the model for the speed of the menus only. The look, writing and icons are our own: deep navy, warm white and gold, set in Barlow, in dark and light. Settings has Dark, Light and Match my phone.

## Title, settings and About

- Continue, New life and This week's challenge are the big buttons. Best lives, Plates, Settings and About sit under them.
- The start screen asks for name, gender, city, family wealth and four stats, each 0 to 100, with no budget and no penalty. Random Life fills it all in, and each field has its own reroll.
- Settings holds import, export, tips and feedback. About has the version, how it works and the fine print, from `guide.json`. It says the game is fiction and not affiliated with anyone in it.
- **Nine tips**, one at a time and one a year at most, between the log and the buttons. Opening the thing or tapping Age counts as read. On for a brand new player, off for everybody else.

## Main screen

- Name, age, job and city on the left, cash and net worth on the right. The name opens Profile and the cash opens Assets.
- The log runs oldest to newest. Ageing up tells the year one line at a time, biggest news first (1 life changes, 2 work, 3 pay, 4 big money, 5 the rest). A tap shows the rest at once. Decisions wait until it has been told. What you do yourself goes after, in order.
- The engine writes "you" and `voice.ts` turns the log into "I", so old saves read the same. Words in quotes are left alone. Cards and buttons say "you".
- One entry per thing, always shown in full: the story, your choice and what it changed. Nothing hides behind a tap. Up to two reminders sit at the end of the log, and it always ends above the Age button.
- Cash, net worth and the four bars roll to their new numbers once you are back on the main screen. Reduced motion gets everything at once.
- The four bars stack, and go two by two on very short phones. Discipline, Reputation and Stress live on the profile.
- Activities holds Shopping, Mind and Body, Fun, Home and city, and Give back. Each thing can be done once a year for hours or cash.
- Every page has an X straight back to the main screen, and a back arrow once you are deeper.
- **Nothing hides until you qualify.** What you can't use yet is gray with a lock, and says how to unlock it. A tap explains what it is. Only things that can't open again (cartoons at 40) go away.
- **Pace:** by our own estimate a middle life takes about 23 minutes and a year with no decision about 4 seconds.

## Cards

- **Pop-ups use the same colors as the pages**, dark or light. Gold for wins and main buttons, red for bad news, green for money, blue for a choice.
- **Every color lives in `src/ui/theme.css`**, once for dark and once for light. `styles.css` and the components only use the names. `tests/look.test.ts` fails on a color written anywhere else, and checks that text is readable in both.
- **A decision** answers with a card: what happened, what changed, what was missing if it was a no, and why. Done goes back to the log. A no also has Keep looking. Being short on cash grays the button, since there is nothing to ask. **A setting** that carries over shows one line at the bottom and never kicks you out.
- **News** you did not choose stops the year with a card that waits for a tap, about one every three and a half years. Tapping ahead never skips one. A card ignores taps for its first half second, because the Age button sits under it. No card closes by itself.
- Nothing about a result is saved. It is worked out from the life before and after (`src/engine/result.ts`).

## Phones and laptops

- The game measures what is really on screen and ends there. It follows toolbars, the keyboard and a turn of the phone. If a browser gives two numbers, the smaller wins.
- A phone on its side has the log on the left and buttons on the right. A window at least 900 by 520 has two panes, with Assets on the right when nothing is open. Esc goes back one step.

## Sorting and filters

- Every sort and filter lives in `src/ui/sorts.ts`, away from the pages, and `tests/sorts.test.ts` proves each one changes the list. Best lives has its own in `records.ts`.
- A new choice goes back to the top of the list, and the choice is kept when you leave the page. When two choices really give the same order, one short line says why (`whySame`).
- **Internships** sort by best fit (in sections), best chance or best pay (one list, with a tag for the major). Best chance goes by the real odds, then by how far past the bar you are, since many are a sure thing at once.

## Best lives

- Seven records, then a card for every finished life. Sort by anything, tap again to flip it, and filter by career field (the one with the most years), family and stars. Coming back lands on the same card. Happiest is the average over the whole life. Biggest business is the best year of sales, for businesses kept since Phase 4A. A number a life never kept shows a dash and sorts last. We never fill one in.
- Deleting asks first and is behind Edit or at the bottom of a life. Stars and end dates are stored next to the life, not in it.
- Sharing a life copies or sends a few words. The end screen starts the same setup, the same challenge or a random life with one tap.

## Feedback and crashes

- **Send feedback** is in Settings, at the end of a life and on past lives. The report is the note, version, device, screen size, age, job, city, the last 10 log lines and the last 3 choices. "Everything it will say" shows all of it first. No save file.
- Share opens the phone's own menu. If that fails it copies, and if copying is blocked the words are shown. **Nothing is ever sent by itself.** There is no address in the game, and a test checks that the code can't make a web request.
- **When something breaks** a card says "Something broke. Your life is saved." with Back to my life, Send feedback and Reload. It covers a page that can't be drawn and a tap that fails in the engine, and the life stays as it was before that tap.
- If the main screen breaks too, the card offers the title screen and Export my saves. The title screen shows even when the life itself is damaged. If the card breaks there is a plain one behind it with Reload and Export.
- A crash report adds the page, the last action and the error, and needs no note.
- **Export my saves** is one file with the life in progress and every finished one. Import reads it, adds the past lives you don't have, and still reads a file with one life.

## Lives that can't be opened

- A life in progress that will not open is copied to its own place, untouched, before anything else is allowed in its slot. The title screen and Settings show it with Export a copy and Delete, and New life works next to it.
- It is tried again every time the game opens, so an update that fixes it brings back an Open it button. A life in progress trades places with it.
- A life that opens but breaks the main screen is kept the same way when another one takes its place. A damaged finished life stays where it is and can be exported from Settings.
- If the copy can't be made, nothing is saved over the old one.

## Versions and saves

- The first part of the version is in `package.json`. The last part is the number of the publish, so it goes up by itself. About shows it with the date of the build, and a build on a laptop says "test". The game asks for `version.json` when it opens and when you come back, downloads in the background, then shows "Update ready". It never reloads without a tap, and the bar works on the crash card too.
- Saves are version 39. Every old one still opens. What an old save never kept is filled in once and stays the same after that, or shown as unknown. Old parody names turn into the real ones, in past lives too.

- **A pop-up's page button wins.** `onward` in `store.ts` opens the page and holds the rest of the line: `due` keeps the cards and `held` counts the questions. `resume` starts it again once no page is open. The engine lets you act while a question waits, and only refuses to age. `tests/queue.test.ts` tries every card that has a page button.
- **The menu** at the top left has Main menu, Settings and Send feedback. The life is saved before it leaves the page.

## How to change it

- **Screen:** one thumb, 320 to 430 px wide, tap targets 44 px or more. `src/ui/screen.ts` sets `--seen` and puts `wide`, `side` and `mouse` on the page, so never size anything with `vh` or `100%` of the page. Anything that slides up is a `Sheet` with its main button in `foot`. Check at 390 by 664, 844 by 330 and 1366 by 650.
- **Something that opens later:** a row in `locks.json` with what it is and what opens it, a rule in `OPEN` in `engine/locks.ts` if age is not enough, and `<Locked id>` next to the real row. `LockRow` and `LockItem` take their own words. Never `{ready && <MenuRow>}` alone. `tests/locks.test.ts` draws the pages for a baby and checks every row is there.
- **Pop-up:** through `Sheet`, `Outcome` or `Pop`, which use `Veil`. Pass `strip`. On the card `--road` is a dark gold for words and `--sun` is the yellow to fill with, so never write a color by hand there.
- **Action:** a `yes` and a `no` in `results.json` and a case in `verdict` in `result.ts`, or a line in `settings` if it only carries over. Also a line in the log and a move in `tests/mash.ts`.
- **News:** write the line with `tell`, call `news(life, id, words)`, and give the id a stamp, title and drawing in `news.json`. Good milestones use `big`. Keep it to things a person would call somebody about.
- **Tip:** a row in `tips` in `guide.json`, with the age it can start at and `when`. All of them together have to read in under a minute.
- **Feedback and crashes:** `report.ts` writes the report, `broken.ts` says where and what broke, `Crash.tsx` is the card. `broke` in `store.ts` is the one way in. `life.picks` is the last three choices, kept by `perform`.
- **Damaged saves:** `src/save/db.ts`. Nothing writes to the slot until `known` says what is in it. Kept ones sit in the same store under `kept|`. `tests/kept.test.ts` runs the real database code.
- **Save:** see `CLAUDE.md`.
