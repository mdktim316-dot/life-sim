# Cars

## Buying

- 263 models and more than 500 trims, including seven kinds of C8. Used averages come from CarGurus, KBB, classic.com and 2026 auctions. A model with no published price sits next to similar cars and says so in `NEEDS_CHECKING.md`.
- Six dealers: Private Sellers, CarMax, AutoNation, Hendrick Automotive, J&S Autohaus and duPont Registry. Each has 8 to 15 listings, new every year. No dealer has a status or job rule.
- Listings come from the seed, the year and the dealer, so they cost nothing to save. Only what you did to one is stored.
- "Great deal" is judged only on what the listing says. An inspection can show hidden damage, a crash nobody mentioned or worse condition, and that helps when you negotiate. One try per car. Inspecting and negotiating are part of shopping, so they go back to the listing.
- Only private sellers hide accidents. A named dealer tells you what it knows, because real companies never do anything wrong here.
- Buying starts at 16, cash only until 18.
- The model year on a listing never moves with your age. Once a car is yours it goes by its name and age, except classics, which keep their year.

## Owning and selling

- Plain cars slide down the same price curve the dealers use. Collector cars hold their value or gain a little. Selling in the year you bought pays less, so flipping is a hobby and not a money printer.
- Your home sets how many cars you can keep. Extra ones go into storage for $2,400 a year each.
- The first car at 16 depends on family wealth, grades, behavior and how close you are to your parents. Rich kids with a strong record can get a brand new one.
- Learning to fix cars as a kid cuts upkeep by a quarter for life.
- Small repairs go in the car's own history, not the year's story.

## Drawings

- Every model has its own drawing, most have one per generation (467 shapes). A 2005 Civic and a 2027 Civic do not share one. Trims that look different (Raptor, Type R, GT3 RS, convertibles) change it again.
- Drawn by eye from sizes and known shapes. No photos, no tracing, no logos or badges. Red taillights and round lamps are fine.
- Paint is the factory's own name for it, per maker or per model. An F40 only comes in Rosso Corsa. The names are marked to be checked. Everyday cars are mostly white, gray, silver and black. Fast ones come in anything.
- Wear follows condition: dust under 78, scratches under 62, rust around the wheels under 48 and through the doors under 40. A crash that was never fixed leaves a primer front end. New wheels show.
- Add `#art` to the address for the art page: every car with its name covered, tap to check yourself. Two current models of the same kind should be told apart by lights, grille edge, window line and creases.

## Real photos (paused)

The owner paused this. The code is in and no photo is. Do not work on it until asked.

- Wikimedia Commons only: public domain, CC0, CC BY and CC BY-SA. The data check refuses anything else.
- One photo per model and generation, and an extra one for a trim that looks different. It must be the exact generation. No good one means the car keeps its drawing. Never a near match.
- A listing's paint becomes the paint in the photo, in old saves too.
- Edits: background removed, plates blurred, people removed, light evened out, a light illustrated finish. The shape never changes. Edited CC BY-SA photos keep that license, and the credits page says so, with author, link and license.
- Photos are not part of the first download. The phone keeps each one after it is seen. Downloads from Commons go one at a time, at the pace their robots.txt asks for.

## How to change it

- **Car:** a row in `catalog.json` and a drawing in `carart.json`. Start from a base with `b`, change what is different, `to` is the last model year of that shape. `src/ui/art/carshape.ts` turns measurements into outlines. Check it on the art page.
- **Photo:** a row in `carphotos.json` with author, license and page, and the picture in `public/cars`.
