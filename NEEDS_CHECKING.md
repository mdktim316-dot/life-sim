# Numbers that need checking

Built from the `check` notes in `src/data` by `npm run check:list`. Fix a number in its data file, delete its `check` line, and run that again.

A source of `tuning` means the number is ours, picked for balance, and is not a claim about the real world.

## activities.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Prices are our own round numbers, not looked up | tuning |

## aero.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | BLS, May 2025: median $134,960, tenth percentile $86,700, ninetieth $205,890. Everything in 2027 dollars or close to it. | [link](https://www.bls.gov/ooh/architecture-and-engineering/aerospace-engineers.htm) |
| employers[spacex] | What is not confirmed is listed in unsure. | [link](https://job-boards.greenhouse.io/spacex/jobs/7959408002) |
| employers[blue_origin] | What is not confirmed is listed in unsure. | [link](https://www.levels.fyi/jobs/company/blue-origin) |
| employers[lockheed] | What is not confirmed is listed in unsure. | [link](https://www.levels.fyi/companies/lockheed-martin/salaries/mechanical-engineer) |
| employers[rtx] | What is not confirmed is listed in unsure. | [link](https://www.resumeadapter.com/companies/rtx-raytheon/levels) |
| employers[northrop] | What is not confirmed is listed in unsure. | [link](https://northropgrumman.com/jobs/Engineering/General/United-States-of-America/California/Palmdale/R10186303/principal-sr-principal-survivability-engineer-level-3-or-4) |
| employers[boeing_defense] | What is not confirmed is listed in unsure. | [link](https://jobs.boeing.com/job/everett/lead-or-senior-project-engineer-pim-seat-integration-team/185/90968934176) |
| employers[boeing] | What is not confirmed is listed in unsure. | [link](https://jobs.boeing.com/job/everett/lead-or-senior-project-engineer-pim-seat-integration-team/185/90968934176) |
| employers[ge] | What is not confirmed is listed in unsure. | [link](https://www.dice.com/job-detail/004aaaff-2833-4c07-8e70-d1d55c6292b7) |
| employers[rolls] | What is not confirmed is listed in unsure. | [link](https://www.rolls-royce.com/media/our-stories/discover/2019/meet-the-brilliant-minds-in-the-fellowship.aspx) |
| employers[nasa] | What is not confirmed is listed in unsure. | [link](https://www.nasa.gov/sacd-civil-servant-application-guide/) |
| clear | Average days for early 2026: 238 for Secret, 276 for Top Secret. We only use Secret. | [link](https://fsotools.ai/clearance/timelines/) |
| moves.night | Paying for a master's is common at the big employers. The rules differ. | [link](https://zerogtalent.com/blog/entry-level-aerospace-engineer-salary-2026) |
| moves.tps | Civilians can apply as flight test engineers. The age range and scores are ours. | [link](https://www.edwards.af.mil/Test-Pilot-School/TPS-Student-Application/) |
| moves.astronaut | The real odds are about one in a thousand. A player who meets everything here gets 5 to 14 in a hundred, because one life is short. | [link](https://www.nasa.gov/humans-in-space/astronauts/astronaut-candidates) |
| schools | Order follows the 2026 U.S. News lists as the schools report them. | [link](https://ae.gatech.edu/news/2025/09/aerospace-engineering-ranks-no-2-2026-undergraduate-rankings) |
| intern | NASA Pathways asks for a 3.0. Pay is our estimate. | [link](https://nasa.gov/learning-resources/internship-programs/intern-frequently-asked-questions) |

## balance/normal.json

| Where | What to check | Source |
| --- | --- | --- |
| living | One person spent $48,794 in 2024 including rent. The split across lifestyle levels is our own. | [link](https://fred.stlouisfed.org/data/CXUTOTALEXPLB0502M) |
| housing | The national one-bedroom average was $1,665 a month. The other shares are our own. | [link](https://www.credaily.com/?p=223535) |
| healthInsurance | Premiums and the out-of-pocket cap are estimates. | tuning |
| carInsurance | National averages are $2,357 full and $650 minimum. Age steps are our own, using reports that 18 year olds pay nearly three times a 30 year old. | [link](https://www.nerdwallet.com/insurance/auto/average-car-insurance-cost) |
| economy | Shaped so the stock index compounds near 7% a year after inflation over long stretches. | tuning |
| death | Ages 18, 25, 35, 45, 55, 65, 75, 80 and 100+ are filled in between confirmed rows. | [link](https://www.ssa.gov/oact/STATS/table4c6.html) |

## cars.json

| Where | What to check | Source |
| --- | --- | --- |
| models[civic_2005] | Price is from the brief. Running costs start from RepairPal's $368 a year average, raised for age. | tuning |
| models[corolla_2012] | Price is from the brief. Running costs start from RepairPal's $362 a year average, raised for age. | tuning |
| models[grand_cherokee_2016] | Price is from the brief. Running costs start from RepairPal's $666 a year average, raised for age. | tuning |
| models[bmw3_2020] | Private-party values run $17,000 to $20,000, with dealers higher. Upkeep is an estimate. | [link](https://www.kbb.com/bmw/3series/2020/330i-sedan-4d) |
| models[c43_2023] | Asking prices ran $41,000 to $55,000. Upkeep is an estimate. | [link](https://www.kbb.com/cars-for-sale/vehicle/745632365) |
| models[c8_2021] | Listing average was $61,919. Upkeep and depreciation are estimates. | [link](https://www.cars.com/shopping/chevrolet-corvette-2021/) |
| models[z06_2027] | Cars.com lists $121,395 and Chevrolet has shown $122,800. Upkeep and depreciation are estimates. | [link](https://www.cars.com/articles/how-much-is-the-2027-chevrolet-corvette-526691/) |

## catalog.json

| Where | What to check | Source |
| --- | --- | --- |
| kinds | Running costs start from RepairPal averages by brand and are raised for fast and rare cars. fade is what a car older than the earliest price loses for each extra year. | tuning |
| horsepower | Horsepower and the spread between trims are from published specs as remembered, not looked up one by one. | tuning |
| models[focus] | No price found for this one. It is placed next to similar cars. | tuning |
| models[cobalt] | No price found for this one. It is placed next to similar cars. | tuning |
| models[sentra] | No price found for this one. It is placed next to similar cars. | tuning |
| models[lesabre] | No price found for this one. It is placed next to similar cars. | tuning |
| models[taurus] | No price found for this one. It is placed next to similar cars. | tuning |
| models[caravan] | No price found for this one. It is placed next to similar cars. | tuning |
| models[ptcruiser] | No price found for this one. It is placed next to similar cars. | tuning |
| models[escape] | No price found for this one. It is placed next to similar cars. | tuning |
| models[crownvic] | No price found for this one. It is placed next to similar cars. | tuning |
| models[jetta] | No price found for this one. It is placed next to similar cars. | tuning |
| models[s10] | No price found for this one. It is placed next to similar cars. | tuning |
| models[cherokee_xj] | No price found for this one. It is placed next to similar cars. | tuning |
| models[mazda3] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/mazda/mazda3/) |
| models[elantra] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/hyundai/elantra/2027/) |
| models[prius] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[altima] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/Cars/l-Used-Nissan-Altima-d237) |
| models[fusion] | The 2014 average is from the source. The 2020 value is an estimate. | [link](https://www.cargurus.com/Cars/l-Used-2014-Honda-Accord-c23865) |
| models[impala] | The 2010 value is from the source. Later years are estimates. | [link](https://www.kbb.com/chevrolet/impala/2010/) |
| models[sonata] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/hyundai/) |
| models[k5] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/kia/k5/) |
| models[crv] | The new price is from the source. Used values are estimates. | [link](https://automobiles.honda.com/tools/current-offers) |
| models[cx5] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/mazda/cx-5/) |
| models[tucson] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/best-cars-trucks/brand-korean/) |
| models[outback] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/subaru/outback/2027/) |
| models[equinox] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/articles/how-much-is-the-2027-chevrolet-equinox-2-525933/) |
| models[trax] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/car-news/2027-chevy-trax-starting-price-jumps-2000-to-25495/) |
| models[explorer] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/ford/?scid=3186) |
| models[pilot] | The new price is from the source. Used values are estimates. | [link](https://automobiles.honda.com/tools/current-offers) |
| models[highlander] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[telluride] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/kia/telluride/) |
| models[tahoe] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/articles/how-much-is-the-2027-chevrolet-tahoe-531676/) |
| models[sienna] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[odyssey] | No price found for this one. It is placed next to similar cars. | tuning |
| models[grand_cherokee] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/Cars/l-Used-Jeep-Grand-Cherokee-d490) |
| models[wrangler] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/research/price-trends/Jeep-Wrangler-d494) |
| models[bronco] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/ford/?scid=3186) |
| models[4runner] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[land_cruiser] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/car-news/toyota-announces-pricing-for-the-2027-land-cruiser/) |
| models[ranger] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/ford/?scid=3186) |
| models[colorado] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/articles/how-much-is-the-2027-chevrolet-colorado-531575/) |
| models[maverick] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/ford/?scid=3186) |
| models[silverado] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/chevrolet/silverado-1500-regular-cab/2027/) |
| models[ram1500] | The new price is from the source. Used values are estimates. | [link](https://www.cargurus.com/Cars/articles/2027-ram-1500-pricing-specs-release-date) |
| models[tundra] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/toyota/tundra-/) |
| models[modely] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/tesla/electric-cars/?vehicleclass=newcar) |
| models[cybertruck] | The new price is from the source. Used values are estimates. | [link](https://tesla.com/compare) |
| models[ioniq5] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/articles/how-much-is-the-2027-hyundai-ioniq-5-528243/) |
| models[r1s] | The new price is from the source. Used values are estimates. | [link](https://www.edmunds.com/car-news/2027-rivian-pricing.html) |
| models[lucid] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/tesla-model-x-2026/) |
| models[gr86] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[frs] | No price found for this one. It is placed next to similar cars. | tuning |
| models[wrx] | No price found for this one. It is placed next to similar cars. | tuning |
| models[nissan_z] | No price found for this one. It is placed next to similar cars. | tuning |
| models[gti] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/best-cars-trucks/cars/shortest/) |
| models[golf_r] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/best-cars-trucks/cars/shortest/) |
| models[type_r] | The new price is from the source. Used values are estimates. | [link](https://automobiles.honda.com/tools/current-offers) |
| models[gr_corolla] | Used averages are from the source. The new price is an estimate. | [link](https://edmunds.com/car-reviews/features/best-used-sport-cars.html) |
| models[elantra_n] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/hyundai/) |
| models[supra_new] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/toyota/) |
| models[335i] | Placed under the $18,983 classic.com benchmark for the 335is. | tuning |
| models[integra_s] | No price found for this one. It is placed next to similar cars. | tuning |
| models[s2000] | No price found for this one. It is placed next to similar cars. | tuning |
| models[boxster] | No price found for this one. It is placed next to similar cars. | tuning |
| models[camaro] | City averages from the source. The 2010 and 2024 values are estimates. | [link](https://www.cargurus.com/Cars/l-Used-Chevrolet-Camaro-Denver-d606_L3898) |
| models[zl1] | The source gives one average of $41,540. The spread by year is an estimate. | [link](https://www.cargurus.com/Cars/t-Used-Chevrolet-Camaro-ZL1-Coupe-RWD-t39186) |
| models[gto] | No price found for this one. It is placed next to similar cars. | tuning |
| models[ctsv] | No price found for this one. It is placed next to similar cars. | tuning |
| models[c6] | No price found for this one. It is placed next to similar cars. | tuning |
| models[c7] | No price found for this one. It is placed next to similar cars. | tuning |
| models[c8] | The 1LT price and the 2021 average are sourced. Other trims are scaled. | [link](https://gmauthority.com/blog/2026/10/2027-corvette-receives-a-small-price-increase/) |
| models[c8zr1] | The new price is from the source. Used values are estimates. | [link](https://gmauthority.com/blog/2026/11/2027-corvette-gets-second-price-increase-across-the-lineup/) |
| models[c8zr1x] | The new price is from the source. Used values are estimates. | [link](https://gmauthority.com/blog/2026/11/2027-corvette-gets-second-price-increase-across-the-lineup/) |
| models[bmw3] | The new price is from the source. Used values are estimates. | [link](https://thenextweb.com/news/bmw-electric-3-series-i3-us-price-m350) |
| models[bmw7] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/bmw/?r=94) |
| models[x5] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/Cars/l-Used-BMW-X5-d393) |
| models[x7] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/bmw/?r=94) |
| models[eclass] | The new price is from the source. Used values are estimates. | [link](https://www.mbusa.com/en/vehicles/build?csref=mbcom_w246_pc) |
| models[glc] | The new price is from the source. Used values are estimates. | [link](https://www.iseecars.com/car/2026-mercedes__benz-glc__class-price) |
| models[gclass] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/research/price-trends/Mercedes-Benz-G-Class-d78) |
| models[a5] | The new price is from the source. Used values are estimates. | [link](https://www.automotiveaddicts.com/125846/2027-audi-a5-invoice-price-dealer-cost-what-you-should-pay) |
| models[q5] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/audi/q5/2026/) |
| models[q7] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/audi/?scid=3145) |
| models[s8] | The new price is from the source. Used values are estimates. | [link](https://www.clubalfa.it/en/audis-2027-lineup-drops-the-sales-figures-and-pumps-up-the-price-tags-41069) |
| models[is] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/lexus/is/2027/) |
| models[es] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/lexus/es/lease/) |
| models[rx] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/lexus/rx/2027/) |
| models[gx] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/lexus/gx/) |
| models[lc] | No price found for this one. It is placed next to similar cars. | tuning |
| models[tl] | No price found for this one. It is placed next to similar cars. | tuning |
| models[mdx] | No price found for this one. It is placed next to similar cars. | tuning |
| models[g70] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/genesis/g70/) |
| models[g80] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/genesis/g80/) |
| models[escalade] | The new price is from the source. Used values are estimates. | [link](https://gmauthority.com/blog/2026/11/2027-cadillac-escalade-already-getting-a-price-increase/) |
| models[escalade_v] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/cadillac/escalade/) |
| models[rr_sport] | No price found for this one. It is placed next to similar cars. | tuning |
| models[defender] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/land-rover/defender-110/) |
| models[xc90] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/land-rover/defender-110/) |
| models[macan] | The new price is from the source. Used values are estimates. | [link](https://www.autoguide.com/auto/s-here-s-how-much-more-2026-porsches-cost-44622778) |
| models[panamera] | The new price is from the source. Used values are estimates. | [link](https://www.autoguide.com/auto/s-here-s-how-much-more-2026-porsches-cost-44622778) |
| models[taycan] | The new price is from the source. Used values are estimates. | [link](https://www.autoguide.com/auto/s-here-s-how-much-more-2026-porsches-cost-44622778) |
| models[continental_l] | No price found for this one. It is placed next to similar cars. | tuning |
| models[m2] | No price found for this one. It is placed next to similar cars. | tuning |
| models[m5] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/bmw/m5/) |
| models[c63] | The new price is from the source. Used values are estimates. | [link](https://www.mbusa.com/en/vehicles/build?csref=mbcom_w246_pc) |
| models[e53] | The new price is from the source. Used values are estimates. | [link](https://tflcar.com/2025/09/mercedes-amg-e53-wagon-pricing/) |
| models[amg_gt] | No price found for this one. It is placed next to similar cars. | tuning |
| models[gt63] | The new price is from the source. Used values are estimates. | [link](https://www.mbusa.com/en/vehicles/model/gt/amg-gt-4-door/gt63c4se) |
| models[sl63] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/best-cars-trucks/cars/performance/segment-fullsize/) |
| models[g63] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/mercedes-benz/mercedes-amg-g-class/2026/specs) |
| models[rs3] | No price found for this one. It is placed next to similar cars. | tuning |
| models[rs6] | The source only says how far it sits above the E 53. | [link](https://www.aol.com/articles/mercedes-amg-e53-wagon-604-140000659.html) |
| models[rs7] | No price found for this one. It is placed next to similar cars. | tuning |
| models[rsetron] | The new price is from the source. Used values are estimates. | [link](https://www.audiusa.com/en/models/e-tron-gt/rs-e-tron-gt/2026/overview/) |
| models[ct4v] | The new price is from the source. Used values are estimates. | [link](https://www.cadillac.com/content/cadillac/na/us/en/index/v-series-performance.html) |
| models[ct5v] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/cadillac-ct5_v-2026/specs/471101) |
| models[cayman] | The new price is from the source. Used values are estimates. | [link](https://www.autoguide.com/auto/s-here-s-how-much-more-2026-porsches-cost-44622778) |
| models[gt4rs] | The source gives the $173,395 list price. Resale is an estimate. | [link](https://www.motor1.com/features/767529/how-much-is-a-porsche/) |
| models[911_997] | The classic.com average of $102,050 mixes in GT3 and Turbo cars. This is set lower for a plain Carrera. | tuning |
| models[911turbo] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/porsche-911-2026/specs/) |
| models[gt3] | The new price is from the source. Used values are estimates. | [link](https://www.aol.com/porsche-911-prices-climb-2026-155700447.html) |
| models[gt3rs] | No price found for this one. It is placed next to similar cars. | tuning |
| models[granturismo] | No price found for this one. It is placed next to similar cars. | tuning |
| models[nsx2] | No price found for this one. It is placed next to similar cars. | tuning |
| models[vantage] | The new price is from the source. Used values are estimates. | [link](https://www.aol.com/articles/cheapest-aston-martin-buy-now-190000298.html) |
| models[db9] | No price found for this one. It is placed next to similar cars. | tuning |
| models[db12] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/750535/how-much-is-an-aston-martin/) |
| models[ftype] | No price found for this one. It is placed next to similar cars. | tuning |
| models[765lt] | No price found for this one. It is placed next to similar cars. | tuning |
| models[artura] | No price found for this one. It is placed next to similar cars. | tuning |
| models[750s] | No price found for this one. It is placed next to similar cars. | tuning |
| models[temerario] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/344294/how-much-is-a-lamborghini/) |
| models[revuelto] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/344294/how-much-is-a-lamborghini/) |
| models[urus] | The new price is from the source. Used values are estimates. | [link](https://www.iseecars.com/car/lamborghini-urus-price) |
| models[360] | No price found for this one. It is placed next to similar cars. | tuning |
| models[california] | No price found for this one. It is placed next to similar cars. | tuning |
| models[roma] | No price found for this one. It is placed next to similar cars. | tuning |
| models[296] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/ferrari/296-gtb/2026/) |
| models[812] | No price found for this one. It is placed next to similar cars. | tuning |
| models[12cilindri] | No price found for this one. It is placed next to similar cars. | tuning |
| models[purosangue] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/Ferrari/) |
| models[849] | The new price is from the source. Used values are estimates. | [link](https://luxe.digital/garage/ferrari-price-list/) |
| models[sf90] | No price found for this one. It is placed next to similar cars. | tuning |
| models[fordgt] | No price found for this one. It is placed next to similar cars. | tuning |
| models[gtd] | The new price is from the source. Used values are estimates. | [link](https://autofinder.com/cars/ford/mustang/2026) |
| models[bentley_gt] | Used averages are from the source. The new price is an estimate. | [link](https://www.cargurus.com/Cars/l-Used-Bentley-Continental-GT-d35) |
| models[bentayga] | The new price is from the source. Used values are estimates. | [link](https://carsfrenzy.net/?p=8148) |
| models[flying_spur] | No price found for this one. It is placed next to similar cars. | tuning |
| models[dbx] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/750535/how-much-is-an-aston-martin/) |
| models[vanquish] | The new price is from the source. Used values are estimates. | [link](https://www.cars.com/research/aston_martin-vanquish-2026/specs) |
| models[ghost] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/Rolls-Royce) |
| models[wraith] | No price found for this one. It is placed next to similar cars. | tuning |
| models[cullinan] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/Rolls-Royce) |
| models[phantom] | The new price is from the source. Used values are estimates. | [link](https://www.kbb.com/Rolls-Royce) |
| models[spectre] | The new price is from the source. Used values are estimates. | [link](https://www.truecar.com/overview/rolls-royce/spectre/) |
| models[rx7] | No price found for this one. It is placed next to similar cars. | tuning |
| models[grand_national] | No price found for this one. It is placed next to similar cars. | tuning |
| models[delorean] | No price found for this one. It is placed next to similar cars. | tuning |
| models[defender_90] | No price found for this one. It is placed next to similar cars. | tuning |
| models[bronco_classic] | No price found for this one. It is placed next to similar cars. | tuning |
| models[mustang65] | No price found for this one. It is placed next to similar cars. | tuning |
| models[camaro69] | The source only averages every Camaro year together at $55,636. | [link](https://www.classic.com/m/chevrolet/?page=1646) |
| models[chevelle] | No price found for this one. It is placed next to similar cars. | tuning |
| models[belair] | No price found for this one. It is placed next to similar cars. | tuning |
| models[c2] | The source only averages every Corvette year together at $68,781. | [link](https://www.classic.com/m/chevrolet/?page=1646) |
| models[240z] | No price found for this one. It is placed next to similar cars. | tuning |
| models[beetle] | No price found for this one. It is placed next to similar cars. | tuning |
| models[280sl] | No price found for this one. It is placed next to similar cars. | tuning |
| models[cobra] | The classic.com average of about $130,000 is mostly replicas. This is for an original car. | tuning |
| models[countach] | Built from two 2026 auction sales, not an average. | [link](https://www.magnetomagazine.com/articles/monterey-2026-auctions-deliver-record-prices-and-mixed-fortunes-across-car-week-sales/) |
| models[miura] | Built from two 2026 auction sales, not an average. | [link](https://collectorscarworld.com/?p=454036) |
| models[300sl] | Built from individual 2026 auction sales, not an average. | [link](https://collectorscarworld.com/?p=454036) |
| models[f40] | Reported as often selling around $3 million or more. | [link](https://collectorscarworld.com/?p=454036) |
| models[959] | Built from individual 2026 auction sales, not an average. | [link](https://collectorscarworld.com/?p=454036) |
| models[sls] | Roadster and Black Series sales are from the source. The Gullwing value is an estimate. | [link](https://www.classic.com/m/mercedes-benz/sls/year-2014/) |
| models[carrera_gt] | Built from individual 2026 auction sales, not an average. | [link](https://www.timeslive.co.za/motoring/2026-12-08-modern-supercars-surge-in-value-as-collector-car-tastes-change/) |
| models[p1] | The source is from 2024. Values have likely moved since. | [link](https://hagerty.com/media/?p=398339) |
| models[laferrari] | Built from individual sales, not an average. | [link](https://www.sothebys.com/en/articles/the-seven-most-expensive-ferrari-laferraris) |
| models[senna] | No price found for this one. It is placed next to similar cars. | tuning |
| models[speedtail] | This is the new price, not a resale value. | [link](https://www.motor1.com/features/308149/most-expensive-new-cars-ever/) |
| models[daytona_sp3] | It cost about $2.3 million new. Resale is an estimate. | tuning |
| models[w1] | No price found for this one. It is placed next to similar cars. | tuning |
| models[chiron] | Built from individual 2026 sales, not an average. | [link](https://news.dupontregistry.com/blogs/industry-reports/the-registry-report-hypercars-and-amg-led-strength-across-the-modern-collector-market) |
| models[tourbillon] | Sources differ between 4.3 million euros and $5.2 million. | [link](https://automonitor.io/blog/what-new-hypercars-are-coming-in-2026/) |
| models[huayra] | Built from individual 2026 auction sales, not an average. | [link](https://collectorscarworld.com/?p=454036) |
| models[utopia] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/308149/most-expensive-new-cars-ever/) |
| models[regera] | Built from one 2026 auction sale. | [link](https://www.carwhere.com/koenigsegg/price) |
| models[jesko] | The new price is from the source. Used values are estimates. | [link](https://www.supercars.net/blog/current-car-lists/current-hypercars/) |
| models[nevera] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/308149/most-expensive-new-cars-ever/) |
| models[valkyrie] | The new price is from the source. Used values are estimates. | [link](https://www.motor1.com/features/308149/most-expensive-new-cars-ever/) |

## chains.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Who answers to whom is how these jobs are normally set up, put together by us. Not confirmed employer by employer. Pay for seats above a ladder is our estimate. | tuning |

## cities.json

| Where | What to check | Source |
| --- | --- | --- |
| cities[oklahoma_city] | Index is C2ER, early 2026. Home value is Zillow, August 2026. Rent is the HUD fair market one-bedroom. Pay level and property tax are estimates. | [link](https://www.greateroklahomacity.com/news/2026/06/05/accolade/oklahoma-city-ranked-lowest-cost-large-city-in-u.s.-in-new-c2er-report/) |
| cities[toledo] | Home value is Zillow, June 2026. Index is a C2ER-based 87 from AreaVibes. One-bedroom rent is estimated from a $1,125 average for all sizes. Pay level and property tax are estimates. | [link](https://www.zillow.com/toledo-oh/home-values/) |
| cities[wichita] | Index is C2ER 2024 (88.8). Home value is Zillow, September 2026. Rent, pay level and property tax are estimates. | [link](https://greaterwichitapartnership.org/live-work/cost-of-living) |
| cities[indianapolis] | Index is C2ER 2024 (88.8). Home value is Zillow, August 2026. One-bedroom rent is estimated from a $1,411 average for all sizes. Pay level and property tax are estimates. | [link](https://www.grpva.com/wp-content/uploads/2025/08/Richmond_VA_COLI_2024_Annual_Average.pdf) |
| cities[charlotte] | Index is C2ER 2024 (98.9). Home value is Zillow, August 2026. One-bedroom rent is estimated from a $1,721 average for all sizes. Pay level and property tax are estimates. | [link](https://www.grpva.com/wp-content/uploads/2025/08/Richmond_VA_COLI_2024_Annual_Average.pdf) |
| cities[dallas] | Index is between C2ER 2024 (101.7) and 2025 (98.4). Home value is Zillow, August 2026. One-bedroom rent is estimated from a $1,630 average for all sizes. Pay level and property tax are estimates. | [link](https://www.grpva.com/wp-content/uploads/2025/08/Richmond_VA_COLI_2024_Annual_Average.pdf) |
| cities[denver] | Home value is Zillow, August 2026. No C2ER figure was found for Denver, so the index is an estimate. One-bedroom rent is estimated from an $1,858 average for all sizes. Pay level and property tax are estimates. | [link](https://www.zillow.com/denver-co/home-values) |
| cities[chicago] | Index is C2ER 2024 (115.1). Home value is Zillow, August 2026. Rent is Apartments.com for a one-bedroom. Pay level and property tax are estimates. | [link](https://www.grpva.com/wp-content/uploads/2025/08/Richmond_VA_COLI_2024_Annual_Average.pdf) |
| cities[new_york] | Index is C2ER for Manhattan, early 2026 (227.6). Home value is Zillow for the whole city, September 2026. Rent is Zumper, October 2026. Everyday costs outside rent, pay level and property tax are estimates. | [link](https://www.coli.org/press-release-for-immediate-release-2026-coli-q1/) |
| cities[san_francisco] | Home value is Zillow, June 2026. Rent is Zumper, March 2026. The index, everyday costs, pay level and property tax are estimates. | [link](https://www.zillow.com/sf-ca/home-values/) |
| cities[los_angeles] | Home value is Zillow. The index is C2ER, near 152. Rent is our estimate. | [link](https://www.zillow.com/home-values/12447/los-angeles-ca/) |
| cities[seattle] | Home value is the Zillow metro figure. The index is C2ER, near 144.5. Property tax is our estimate. | [link](https://www.zillow.com/research/november-2026-market-report/) |
| cities[atlanta] | Home value is Zillow, June 2026. Rent is a one-bedroom on Apartments.com, May 2026. Index is the 99.9 the Atlanta Journal-Constitution quotes from C2ER, with no date. Property tax is one listing for Fulton County. Pay and car insurance are estimates. | [link](https://www.zillow.com/atlanta-ga/home-values/) |
| cities[houston] | Home value is the Zillow metro figure. The index is C2ER, near 93. Rent and property tax are our estimates. | [link](https://www.zillow.com/research/november-2026-market-report/) |
| cities[detroit] | Home value is Zillow, August 2026. Rent is a one-bedroom on Zumper. Index is the 100.6 the Detroit Regional Chamber quotes for the whole area, with no date. Pay is the May 2025 BLS average of $33.27 an hour against $33.54 for the country. Property tax is the Lincoln Institute rate for a typical Detroit home in 2024. Car insurance is Bankrate's $5,687 a year against about $2,500 for the country. | [link](https://www.zillow.com/detroit-mi/home-values) |
| cities[huntsville] | Home value is Zillow. Rent is Apartments.com. The index and property tax are our estimates. | [link](https://www.zillow.com/home-values/73621/huntsville-al-35808/) |

## coaching.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Pay by level is pieced together from reported salaries and our own estimates. Nobody publishes averages for assistants. Win and firing odds are our own. | tuning |
| pay | College head coaches are set near the averages reported for the big conferences ($8.1 million SEC, $6.8 million Big Ten, $5.8 million ACC, $4.9 million Big 12), and top college coordinators near $1.5 million to $2.5 million. NFL head coaches are reported up to $20 million. Everything else is our estimate. | [link](https://www.cbssports.com/college-football/news/college-football-coaching-salaries-sec-leads-10-million-club-dan-lanning-matt-campbell-among-undervalued) |

## colleges.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Reputations are common knowledge, not a ranking. GPA and SAT bars are our own simplified tiers, not published cutoffs. | tuning |
| list[20] | Tuition only, 30 hours at $306. The article does not say clearly which year it means. | [link](https://patch.com/georgia/atlanta/amp/33961138/tuition-increases-hit-ga-colleges-universities-heres-what-students-could-pay) |
| list[21] | Two semesters at $5,017, without fees. | [link](https://patch.com/georgia/atlanta/amp/33961138/tuition-increases-hit-ga-colleges-universities-heres-what-students-could-pay) |
| list[22] | $12,002 for 2025-26 plus the 1% the regents approved. | [link](https://www.ajc.com/education/2026/04/regents-raise-tuition-for-all-public-georgia-colleges/) |
| list[46] | The 3.99% raise is confirmed. The dollar amount is our estimate. | [link](https://statenews.com/article/2026/06/board-approves-399-tuition-increase) |
| list[47] | The 3% raise is confirmed. The dollar amount is our estimate. | [link](https://bluewaterhealthyliving.com/news/local-news/michigan/university-of-michigan-raises-tuition-for-students-amid-cost-pressures/) |
| list[48] | The 4% raise is confirmed. The dollar amount is our estimate. | [link](https://www.cbsnews.com/detroit/news/michigan-public-university-tuition-on-the-rise-due/) |
| list[49] | $192 an hour for 30 hours and $594 in fees each semester. | [link](https://campus.kennesaw.edu/offices-services/fiscal-services/bursar/tuition-fees/docs/fy27-undergraduate-tuitionandfees.pdf) |
| kids | States and what each private school is known for are common knowledge, not a ranking. Tiers are ours. | tuning |

## dealers.json

| Where | What to check | Source |
| --- | --- | --- |
| pricing | A UK guide puts the hit at about 20% of value for every 20,000 extra miles. No source gave a fixed number for accidents. | tuning |
| longLoans | Exotic car lenders advertise terms this long. The exact cutoffs are ours. | tuning |
| issues | Repair costs scale with what the car costs to keep up. | tuning |
| upgrades | Prices are typical shop quotes, not researched one by one. | tuning |

## economy.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Every number here is ours. The shapes are loosely based on how long housing, tech and credit swings have tended to last, not on any one year. | tuning |

## equity.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Deal prices, growth, how often a deal goes wrong, what a team is paid from its deals and how fast a buyer replaces somebody are our estimates. Two percent a year and a fifth of the gain is the usual custom. We did not confirm it on a page. Real buyers borrow more than this and pay it back slower. | tuning |

## firms.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Sales, cost, staff and profit for each kind of business are our estimates, set near the sources named on each row. The rest of the rules are ours. | tuning |
| sale | Fees, tax and what each kind of buyer pays are our estimates. | tuning |
| several | What it costs to set up and keep a parent company, and how much related businesses help each other, are our estimates. | tuning |
| kin | About 30% of family firms reach a second owner in the studies people quote, and those counted every sale as a failure. We make it a choice instead. | tuning |
| kinds.electrical_contractor | Read from a search summary that listed this page with others, not from the page itself. Contractors sold for about 4.5 to 7.5 times profit in the middle, and 9 to 13 for regional groups. The margin is our estimate. | [link](https://www.acquirecalc.com/industry-multiples/hvac) |
| kinds.cleaning | Read from a search summary that listed this page with others, not from the page itself. Commercial cleaning listings showed owners earning about 25% of sales and asking about 2.5 times that. We lower the margin for places somebody else runs. | [link](https://bigideasdb.com/is-a-cleaning-business-profitable) |
| kinds.landscaping | Read from a search summary that listed this page with others, not from the page itself. Net margins of 10 to 15% for commercial landscaping. Small ones sell for about 2.6 times earnings. | [link](https://www.youraspire.com/blog/average-landscaping-business-profit-margin) |
| kinds.online_store | Read from a search summary that listed this page with others, not from the page itself. Online stores sold for about 3.3 to 4 times profit. The margin is our estimate. | [link](https://flippa.com/blog/ecommerce-valuation-multiples/) |
| kinds.coffee_shop | Read from a search summary that listed this page with others, not from the page itself. Independent shops net from 2.5% to 20%. Chains run about 12 to 15%, which is what each extra shop gets here. | [link](https://www.7shifts.com/blog/coffee-shop-profitability/) |
| kinds.gym | Read from a search summary that listed this page with others, not from the page itself. Health clubs averaged about 22 to 24% before interest, taxes and wear. | [link](https://www.healthandfitness.org/?p=4228) |
| kinds.auto_shop | Read from a search summary that listed this page with others, not from the page itself. Shops net 6 to 20% of sales. One shop sells for about 2 to 3.6 times earnings, and groups for 4 to 8. | [link](https://soferadvisors.com/insights/blog/auto-repair-shop-valuation-multiples-and-value-drivers/) |
| kinds.used_lot | Read from a search summary that listed this page with others, not from the page itself. Used lots net 1 to 3% after everything, and the best more. Ours is on purpose generous, and is before loans and wear. Automotive businesses sold for about 2.96 times earnings. | [link](https://vantainsights.com/insights/used-car-dealership-profit-margins) |
| kinds.car_dealership | Read from a search summary that listed this page with others, not from the page itself. New-car brands sold for 5 to 12 times profit in the Haig reports. An independent store of ours is smaller, and its margin is our estimate. | [link](https://www.businesswire.com/news/home/20260317422672/en) |
| kinds.food_truck | Read from a search summary that listed this page with others, not from the page itself. The average small business sold for about 2.6 times earnings. Trucks are worth less, which is our estimate. | [link](https://www.bizbuysell.com/learning-center/industry-valuation-multiples) |
| kinds.restaurant | Read from a search summary that listed this page with others, not from the page itself. 10 to 15% before interest, taxes and wear is called healthy. Restaurants net about 3 to 4% after it. The multiple is our estimate. | [link](https://pos.toasttab.com/blog/on-the-line/what-is-a-good-ebitda-for-a-restaurant) |
| kinds.startup | Read from a search summary that listed this page with others, not from the page itself. Private software companies sold for about 9 to 12 times profit. Ours goes wider on both ends. | [link](https://firstpagesage.com/business/saas-valuation-multiples/) |
| kinds.space_startup | Nobody publishes this for small launch companies, so the margin and the price are our estimates. | tuning |
| kinds.aero_consulting | Margin and price are our estimates, set near other professional firms. | tuning |
| kinds.cpa_firm | Read from a search summary that listed this page with others, not from the page itself. Accounting firms sold for about 3 to 6 times profit, and more to private equity. The margin is our estimate. | [link](https://jakenequities.com/articles/ebitda-multiple-industry-2025-valuation-benchmarks.html) |
| kinds.law_practice | Only lawyers can own a law firm in most states, so buyers are few. Margin and price are our estimates. | tuning |
| kinds.dental_practice | Read from a search summary that listed this page with others, not from the page itself. Overhead of 60 to 67% before the dentist is paid. Big groups sold for 9 to 11 times profit, single offices for 3 to 6. | [link](https://focusbankers.com/dental-practice-valuation/) |
| kinds.vet_practice | Read from a search summary that listed this page with others, not from the page itself. Veterinary hospitals sold for about 5 to 12 times profit. The margin is our estimate. | [link](https://jakenequities.com/articles/ebitda-multiple-industry-2025-valuation-benchmarks.html) |
| kinds.brokerage | Agent commissions are the cost of the sale. Margin and price are our estimates. | tuning |
| taxes | A flat estimate of federal and state tax on business profit that stays inside. | tuning |

## forms.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Fees, meters, wage shares, insurance prices, claim odds and claim sizes are our estimates. The tax on turning a corporation into an LLC follows the general rule for closing a corporation and has not been checked against an IRS page. | [link](https://www.irs.gov/businesses/small-businesses-self-employed/business-structures) |

## homes.json

| Where | What to check | Source |
| --- | --- | --- |
| types[mobile] | A new double-wide averaged $162,100. The low end and the lot rent are estimates. | [link](https://fred.stlouisfed.org/series/SPDNSAUS) |
| mortgageRules | The 580 score with 3.5% down and the 500 score with 10% down are the FHA rules. The rate steps by credit, the 43% debt limit, the 15-year discount and the extra for a second home are estimates. | [link](https://www.bankrate.com/mortgages/what-credit-score-do-you-need-to-buy-a-house/) |
| jumbo | The $832,750 limit is the 2026 number for most of the country. The 2027 number was not confirmed. | tuning |
| costs | Closing costs, selling costs, upkeep and mortgage insurance are common rules of thumb, not one source. | tuning |
| insurance | Averages for $300,000 of coverage. Oklahoma and Kansas have their own number here. Michigan and Georgia are from Insurify, 2026. | [link](https://www.bankrate.com/insurance/homeowners-insurance/homeowners-insurance-cost/?pr=1) |
| market | Shape only, not the average. After inflation, the Case-Shiller series fell from 198 in early 2006 to 114 in early 2012. FHFA's metro tables show some cities far ahead of others since 1991, with Miami near the top and Chicago and Cleveland near the bottom. Which other cities are quick or slow here is our own guess. | tuning |
| issues | Shares of the home price, based on common repair quotes. | tuning |
| renovations[kitchen_small] | JLC says a minor kitchen remodel earns back about 113%. The cost is our estimate. | tuning |
| renovations[suite] | The cost is from the source. The share you get back is an estimate. | [link](https://www.jlconline.com/cost-vs-value/2025/national/) |
| renovations[bay] | Our estimate for one attached bay. | tuning |
| renovations[barn] | Our estimate for a six-car outbuilding. | tuning |
| renovations[pool] | Our estimate for an in-ground pool. | tuning |

## hoods.json

| Where | What to check | Source |
| --- | --- | --- |
| risk.steep | How much likelier trouble is in a high-crime neighborhood. Our curve. | tuning |
| risk.breakin | 230 burglaries reported per 100,000 people in 2024 is about 0.6% of homes a year. We double it, because around half are never reported. | [link](https://bjs.ojp.gov/document/ckle24.pdf) |
| risk.mugging | Robberies per person, reported and not. Close to national surveys, not confirmed. | tuning |
| insurance | Insurers price by ZIP code. The size of the difference is our estimate. | tuning |
| cities.indianapolis.hoods[haughville] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.indianapolis.hoods[martindale_brightwood] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.indianapolis.hoods[irvington] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.apartments.com/local-guide/irvington-indianapolis-in/) |
| cities.indianapolis.hoods[fountain_square] | The rent is an average, and sizes differ by page. | [link](https://www.rentcafe.com/average-rent-market-trends/us/in/indianapolis/fountain-square/) |
| cities.indianapolis.hoods[greenwood] | The rent is our estimate. | [link](https://www.zillow.com/Indianapolis-IN/) |
| cities.indianapolis.hoods[broad_ripple] | The rent is an average, and sizes differ by page. | [link](https://www.rentcafe.com/average-rent-market-trends/us/in/indianapolis/broad-ripple/) |
| cities.indianapolis.hoods[mass_ave] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.indianapolis.hoods[fishers] | The rent is our estimate. | [link](https://www.zillow.com/Indianapolis-IN/) |
| cities.indianapolis.hoods[carmel] | The rent is our estimate. | [link](https://www.zillow.com/Indianapolis-IN/) |
| cities.indianapolis.hoods[zionsville] | The rent is our estimate. | [link](https://www.zillow.com/Indianapolis-IN/) |
| cities.detroit.hoods[brightmoor] | The rent is our estimate. | [link](https://www.zillow.com/detroit-mi/rent/) |
| cities.detroit.hoods[brightmoor].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/detroit-mi/brightmoor/crime/) |
| cities.detroit.hoods[warrendale] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.detroit.hoods[warrendale].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/detroit-mi/warrendale/crime/) |
| cities.detroit.hoods[mexicantown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.detroit.hoods[dearborn] | The rent is our estimate. | [link](https://www.zillow.com/home-values/24336/dearborn-mi/) |
| cities.detroit.hoods[midtown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.detroit.hoods[midtown].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/detroit-mi/midtown/crime/) |
| cities.detroit.hoods[corktown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.detroit.hoods[corktown].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/detroit-mi/corktown/crime/) |
| cities.detroit.hoods[royal_oak] | The rent is our estimate. | [link](https://www.zillow.com/home-values/6855/royal-oak-mi/) |
| cities.detroit.hoods[grosse_pointe] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.detroit.hoods[birmingham] | The rent is our estimate. | [link](https://www.zillow.com/home-values/78903/birmingham-mi-48012/) |
| cities.detroit.hoods[bloomfield_hills] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[grove_park] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[grove_park].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-atlanta-neighborhoods/) |
| cities.atlanta.hoods[west_end] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[west_end].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/atlanta-ga/west+end/crime/) |
| cities.atlanta.hoods[east_point] | The rent is our estimate. | [link](https://www.zillow.com/home-values/71094/east-point-ga-30385/) |
| cities.atlanta.hoods[east_atlanta] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[east_atlanta].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-atlanta-neighborhoods/) |
| cities.atlanta.hoods[marietta] | The rent is our estimate. | [link](https://www.zillow.com/home-values/131115/powers-ferry%20vantage-marietta-ga/) |
| cities.atlanta.hoods[old_fourth_ward] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[old_fourth_ward].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/atlanta-ga/old+fourth+ward/crime/) |
| cities.atlanta.hoods[decatur] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[midtown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[midtown].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-atlanta-neighborhoods/) |
| cities.atlanta.hoods[alpharetta] | The rent is our estimate. | [link](https://www.zillow.com/home-values/16733/roswell-ga/) |
| cities.atlanta.hoods[buckhead] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.atlanta.hoods[buckhead].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-atlanta-neighborhoods/) |
| cities.chicago.hoods[englewood] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/north-side-chicago/) |
| cities.chicago.hoods[englewood].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/chicago-il/englewood/crime/) |
| cities.chicago.hoods[austin] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/rogers-park/) |
| cities.chicago.hoods[austin].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/chicago-il/austin/crime/) |
| cities.chicago.hoods[rogers_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/rogers-park/) |
| cities.chicago.hoods[rogers_park].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/chicago-il/rogers+park/crime/) |
| cities.chicago.hoods[pilsen] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.chicago.hoods[pilsen].crime | HomeSnacks estimates part of its neighborhood numbers from city data. It is the figure for the Lower West Side, which includes Pilsen. | [link](https://www.homesnacks.com/these-are-the-10-worst-chicago-neighborhoods/) |
| cities.chicago.hoods[hyde_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/hyde-park/) |
| cities.chicago.hoods[hyde_park].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/chicago-il/hyde+park/crime/) |
| cities.chicago.hoods[logan_square] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/logan-square/) |
| cities.chicago.hoods[logan_square].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/these-are-the-10-worst-chicago-neighborhoods/) |
| cities.chicago.hoods[naperville] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.chicago.hoods[lincoln_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/cook-county/chicago/lincoln-park/) |
| cities.chicago.hoods[lincoln_park].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/these-are-the-10-worst-chicago-neighborhoods/) |
| cities.chicago.hoods[gold_coast] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/il/chicago/rogers-park/) |
| cities.chicago.hoods[gold_coast].crime | HomeSnacks estimates part of its neighborhood numbers from city data. It is the figure for the Near North Side, which includes the Gold Coast. | [link](https://www.homesnacks.com/these-are-the-10-worst-chicago-neighborhoods/) |
| cities.charlotte.hoods[hidden_valley] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/nc/charlotte/) |
| cities.charlotte.hoods[westerly_hills] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.charlotte.hoods[westerly_hills].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/charlotte-nc/westerly+hills/crime/) |
| cities.charlotte.hoods[enderly_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/nc/charlotte/uptown-charlotte/) |
| cities.charlotte.hoods[university_city] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.charlotte.hoods[university_city].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/charlotte-nc/university+city+north/crime/) |
| cities.charlotte.hoods[noda] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.charlotte.hoods[plaza_midwood] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/nc/charlotte/plaza-midwood/) |
| cities.charlotte.hoods[huntersville] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.charlotte.hoods[south_end] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.zumper.com/rent-research/charlotte-nc/the-south-end) |
| cities.charlotte.hoods[ballantyne] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/nc/charlotte/ballantyne/) |
| cities.charlotte.hoods[myers_park] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.dallas.hoods[south_dallas] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.dallas.hoods[south_dallas].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/dallas-tx/south+dallas/crime/) |
| cities.dallas.hoods[pleasant_grove] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[pleasant_grove].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. It is the figure for Southeast Dallas, which includes Pleasant Grove. | [link](https://www.areavibes.com/dallas-tx/southeast+dallas/crime/) |
| cities.dallas.hoods[lake_highlands] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[lake_highlands].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-neighborhoods-in-dallas-tx/) |
| cities.dallas.hoods[garland] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[deep_ellum] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[deep_ellum].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. It is the figure for Near East Dallas, which includes Deep Ellum. | [link](https://www.areavibes.com/dallas-tx/near+east/crime/) |
| cities.dallas.hoods[plano] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[uptown] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[frisco] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/dallas/) |
| cities.dallas.hoods[highland_park] | The rent is our estimate. | [link](https://www.zillow.com/home-values/396599/highland-park-tx/) |
| cities.denver.hoods[westwood] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.zumper.com/rent-research/denver-co/westwood) |
| cities.denver.hoods[westwood].crime | HomeSnacks estimates part of its neighborhood numbers from city data. It is the figure for Southwestern Denver, which includes Westwood. | [link](https://www.homesnacks.com/worst-denver-neighborhoods/) |
| cities.denver.hoods[montbello] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/co/denver/) |
| cities.denver.hoods[aurora] | The rent is our estimate. | [link](https://www.zillow.com/home-values/989/denver-county-co/) |
| cities.denver.hoods[capitol_hill] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/co/denver-county/denver/capitol-hill/) |
| cities.denver.hoods[capitol_hill].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/denver-co/most-dangerous-neighborhoods/) |
| cities.denver.hoods[lakewood] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.denver.hoods[highland] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/co/denver/highland/) |
| cities.denver.hoods[highland].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/denver-co/most-dangerous-neighborhoods/) |
| cities.denver.hoods[washington_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.zumper.com/rent-research/denver-co/westwood) |
| cities.denver.hoods[washington_park].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/co/washington-park-denver-neighborhood/) |
| cities.denver.hoods[cherry_creek] | The rent is an average, and sizes differ by page. | [link](https://www.rentcafe.com/average-rent-market-trends/us/co/denver-county/denver/cherry-creek/) |
| cities.denver.hoods[cherry_hills_village] | The rent is our estimate. | [link](https://www.zillow.com/home-values/37852/cherry-hills-village-co/) |
| cities.oklahoma_city.hoods[capitol_hill] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[northeast_okc] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[del_city] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[del_city].crime | The page does not say which year. | [link](https://www.homesnacks.com/most-dangerous-cities-in-oklahoma/) |
| cities.oklahoma_city.hoods[moore] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[norman] | The rent is our estimate. | [link](https://www.zillow.com/home-values/33136/norman-ok/) |
| cities.oklahoma_city.hoods[plaza_district] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[midtown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[deep_deuce] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.oklahoma_city.hoods[edmond] | The rent is our estimate. | [link](https://www.zillow.com/home-values/89912/edmond-ok-73083/) |
| cities.oklahoma_city.hoods[nichols_hills] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[lagrange] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[lagrange].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/oh/la-grange-toledo-neighborhood/) |
| cities.toledo.hoods[east_toledo] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[old_west_end] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[old_west_end].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/toledo-oh/old+west+end/crime/) |
| cities.toledo.hoods[point_place] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[point_place].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/oh/point-place-toledo-neighborhood/) |
| cities.toledo.hoods[downtown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.toledo.hoods[downtown].crime | HomeSnacks estimates part of its neighborhood numbers from city data. It is the figure for City Center. | [link](https://www.homesnacks.com/safest-neighborhoods-in-toledo-oh/) |
| cities.toledo.hoods[maumee] | The rent is our estimate. | [link](https://www.zillow.com/home-values/43407/maumee-oh/) |
| cities.toledo.hoods[sylvania] | The rent is our estimate. | [link](https://www.zillow.com/home-values/43098/sylvania-oh/) |
| cities.toledo.hoods[perrysburg] | The rent is our estimate. | [link](https://www.zillow.com/home-values/19911/perrysburg-oh/) |
| cities.toledo.hoods[ottawa_hills] | The rent is our estimate. | [link](https://www.zillow.com/home-values/46938/toledo-oh/) |
| cities.wichita.hoods[planeview] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[hilltop] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[hilltop].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ks/hilltop-wichita-neighborhood/) |
| cities.wichita.hoods[delano] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[riverside] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[old_town] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[derby] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[derby].crime | The page also gives 228 in its text. | [link](https://www.areavibes.com/derby-ks/crime/) |
| cities.wichita.hoods[college_hill] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[college_hill].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/wichita-ks/college+hill/crime/) |
| cities.wichita.hoods[andover] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[eastborough] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.wichita.hoods[eastborough].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/eastborough-ks/crime/) |
| cities.new_york.hoods[brownsville] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ny/brooklyn/) |
| cities.new_york.hoods[brownsville].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. HomeSnacks says 1,264. | [link](https://www.areavibes.com/new+york-ny/most-dangerous-neighborhoods/) |
| cities.new_york.hoods[mott_haven] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.new_york.hoods[mott_haven].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. HomeSnacks says 2,039. | [link](https://www.areavibes.com/new+york-ny/mott+haven/crime/) |
| cities.new_york.hoods[kingsbridge] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.new_york.hoods[kingsbridge].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ny/kings-bridge-new-york-neighborhood/) |
| cities.new_york.hoods[east_harlem] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.new_york.hoods[east_harlem].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ny/east-harlem-new-york-neighborhood/) |
| cities.new_york.hoods[washington_heights] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ny/manhattan/harlem/) |
| cities.new_york.hoods[jackson_heights] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ny/queens/) |
| cities.new_york.hoods[jackson_heights].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/new+york-ny/most-dangerous-neighborhoods/) |
| cities.new_york.hoods[astoria] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ny/queens/) |
| cities.new_york.hoods[park_slope] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ny/brooklyn/) |
| cities.new_york.hoods[upper_west_side] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.new_york.hoods[upper_west_side].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ny/upper-west-side-new-york-neighborhood/) |
| cities.new_york.hoods[carnegie_hill] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.new_york.hoods[carnegie_hill].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ny/carnegie-hill-new-york-neighborhood/) |
| cities.san_francisco.hoods[bayview] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[bayview].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/san+francisco-ca/bayview/crime/) |
| cities.san_francisco.hoods[oakland] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[visitacion_valley] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[visitacion_valley].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ca/visitacion-valley-san-francisco-neighborhood/) |
| cities.san_francisco.hoods[mission_district] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ca/san-francisco/) |
| cities.san_francisco.hoods[mission_district].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/san+francisco-ca/mission/crime/) |
| cities.san_francisco.hoods[inner_sunset] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[inner_sunset].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ca/inner-sunset-san-francisco-neighborhood/) |
| cities.san_francisco.hoods[the_castro] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[the_castro].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ca/castro-upper-market-san-francisco-neighborhood/) |
| cities.san_francisco.hoods[daly_city] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[noe_valley] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.san_francisco.hoods[noe_valley].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/safest-neighborhoods-in-san-francisco-ca/) |
| cities.san_francisco.hoods[pacific_heights] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ca/san-francisco/) |
| cities.san_francisco.hoods[pacific_heights].crime | HomeSnacks estimates part of its neighborhood numbers from city data. The page is a few years old. | [link](https://www.homesnacks.com/ca/pacific-heights-san-francisco-neighborhood/) |
| cities.san_francisco.hoods[palo_alto] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.los_angeles.hoods[watts] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.los_angeles.hoods[watts].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-los-angeles-neighborhoods/) |
| cities.los_angeles.hoods[compton] | The rent is our estimate. | [link](https://www.zillow.com/home-values/24174/compton-ca/) |
| cities.los_angeles.hoods[koreatown] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ca/los-angeles/koreatown/) |
| cities.los_angeles.hoods[van_nuys] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ca/los-angeles/van-nuys/) |
| cities.los_angeles.hoods[van_nuys].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-los-angeles-neighborhoods/) |
| cities.los_angeles.hoods[highland_park] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/ca/los-angeles-county/los-angeles/highland-park/) |
| cities.los_angeles.hoods[highland_park].crime | HomeSnacks estimates part of its neighborhood numbers from city data. | [link](https://www.homesnacks.com/worst-los-angeles-neighborhoods/) |
| cities.los_angeles.hoods[torrance] | The rent is our estimate. | [link](https://www.zillow.com/learn/what-are-the-best-neighborhoods-in-los-angeles/) |
| cities.los_angeles.hoods[santa_monica] | The rent is our estimate. | [link](https://www.zillow.com/home-values/96155/santa-monica-ca-90408/) |
| cities.los_angeles.hoods[manhattan_beach] | The rent is our estimate. | [link](https://www.zillow.com/home-values/96117/manhattan-beach-ca-90266/) |
| cities.los_angeles.hoods[beverly_hills] | The rent is our estimate. | [link](https://www.zillow.com/home-values/10389/beverly-hills-ca/) |
| cities.seattle.hoods[rainier_beach] | The rent is our estimate. | [link](https://www.zillow.com/region-insights/seattle-wa/rainier-beach/251704/) |
| cities.seattle.hoods[kent] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/wa/seattle/) |
| cities.seattle.hoods[beacon_hill] | The rent is our estimate. | [link](https://www.zillow.com/region-insights/seattle-wa/rainier-beach/251704/) |
| cities.seattle.hoods[beacon_hill].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/seattle-wa/beacon+hill/crime/) |
| cities.seattle.hoods[capitol_hill] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/wa/seattle/capitol-hill/) |
| cities.seattle.hoods[capitol_hill].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/seattle-wa/capitol+hill/crime/) |
| cities.seattle.hoods[west_seattle] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.seattle.hoods[west_seattle].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/seattle-wa/west+seattle/crime/) |
| cities.seattle.hoods[renton] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/wa/seattle/) |
| cities.seattle.hoods[queen_anne] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/wa/seattle/queen-anne/) |
| cities.seattle.hoods[bellevue] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/wa/seattle/) |
| cities.seattle.hoods[medina] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.seattle.hoods[medina].crime | The page also lists zero in its table. | [link](https://www.areavibes.com/medina-wa/crime/) |
| cities.houston.hoods[sunnyside] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/) |
| cities.houston.hoods[gulfton] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/) |
| cities.houston.hoods[east_end] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.houston.hoods[east_end].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/houston-tx/east+end/crime/) |
| cities.houston.hoods[montrose] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/) |
| cities.houston.hoods[montrose].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/houston-tx/montrose/crime/) |
| cities.houston.hoods[clear_lake] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/clear-lake/) |
| cities.houston.hoods[katy] | The rent is our estimate. | [link](https://www.zillow.com/home-values/18800/katy-tx/) |
| cities.houston.hoods[the_heights] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/greater-heights/) |
| cities.houston.hoods[the_heights].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/houston-tx/greater+heights/crime/) |
| cities.houston.hoods[river_oaks] | The rent is the average on that page, and pages disagree. The home price is our estimate. | [link](https://www.rentcafe.com/average-rent-market-trends/us/tx/houston/) |
| cities.houston.hoods[river_oaks].crime | AreaVibes estimates this from city data. The FBI does not publish neighborhoods. | [link](https://www.areavibes.com/houston-tx/river+oaks/crime/) |
| cities.houston.hoods[the_woodlands] | The rent is our estimate. | [link](https://www.redfin.com/city/26049/TX/The-Woodlands/housing-market) |
| cities.huntsville.hoods[terry_heights] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[west_huntsville] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[lowe_mill] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[five_points] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[harvest] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[downtown] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[madison] | The rent is our estimate. | [link](https://www.zillow.com/home-values/25704/huntsville-al/) |
| cities.huntsville.hoods[blossomwood] | Rent and home price are our estimates next to the rest of the city. | tuning |
| cities.huntsville.hoods[hampton_cove] | Rent and home price are our estimates next to the rest of the city. | tuning |

## internships.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | NACE puts the average for a college intern near $23.35 an hour, computer science near $24.76 and engineering near $23.87. A 2025 posting for an investment banking summer analyst prorates $110,000 a year. The spread around those by field and employer is our estimate. | [link](https://naceweb.org/job-market/compensation/average-hourly-wage-for-interns-exceeds-23-dollars) |

## jobs.json

| Where | What to check | Source |
| --- | --- | --- |
| careers[public_tax].levels[partner] | Partner pay is the range from the brief, without a link. | tuning |
| careers[public_tax].levels[managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[public_audit].levels[director] | The Robert Half 2027 audit director range could not be found. | tuning |
| careers[public_audit].levels[partner] | Partner pay is the range from the brief, without a link. | tuning |
| careers[public_audit].levels[managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[public_advisory].levels[associate] | Advisory pay is set a little above tax and audit. Mergers & Inquisitions puts deal teams 10 to 20 percent above audit, which the deal advisory specialty adds. | tuning |
| careers[public_advisory].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[public_advisory].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[public_advisory].levels[senior_manager] | Pay for this step is our estimate. | tuning |
| careers[public_advisory].levels[director] | Pay for this step is our estimate. | tuning |
| careers[public_advisory].levels[partner] | Pay for this step is our estimate. | tuning |
| careers[public_advisory].levels[managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[industry_accounting].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[investment_banking].levels[head_of_investment_banking] | Pay and years for this seat are our own estimate. | tuning |
| careers[investment_banking].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[corporate_finance].levels[analyst] | Only the $83,000 midpoint is confirmed. The low and high ends are estimates. | [link](https://www.roberthalf.com/us/en/insights/research/finance-and-accounting-salary-trends) |
| careers[corporate_finance].levels[senior] | Midpoint is the BLS median for all analysts. The low and high ends are estimates. | [link](https://www.bls.gov/ooh/business-and-financial/financial-analysts.htm) |
| careers[corporate_finance].levels[manager] | Robert Half finance manager range could not be found. | tuning |
| careers[corporate_finance].levels[director] | Robert Half director of finance range could not be found. | tuning |
| careers[corporate_finance].levels[vp] | Robert Half VP finance range could not be found. | tuning |
| careers[corporate_finance].levels[chief_financial_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[corporate_finance].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[corporate_development].levels[associate] | Corporate development pay could not be confirmed. | tuning |
| careers[corporate_development].levels[director] | Corporate development pay could not be confirmed. | tuning |
| careers[corporate_development].levels[head] | Corporate development pay could not be confirmed. | tuning |
| careers[corporate_development].levels[chief_financial_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[corporate_development].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[private_equity].levels[associate] | Totals are set near self-reported averages of $229,000 to $272,000 on a forum. | tuning |
| careers[private_equity].levels[vp] | Private equity VP pay could not be confirmed. | tuning |
| careers[private_equity].levels[partner] | Private equity partner pay could not be confirmed. | tuning |
| careers[private_equity].levels[managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[hedge_fund].levels[analyst] | Hedge fund pay swings with results, and we could not confirm a range. This is our estimate. | tuning |
| careers[hedge_fund].levels[senior] | Hedge fund pay swings with results, and we could not confirm a range. This is our estimate. | tuning |
| careers[hedge_fund].levels[pm] | Hedge fund pay swings with results, and we could not confirm a range. This is our estimate. | tuning |
| careers[hedge_fund].levels[chief_investment_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[medicine].levels[attending] | New attendings start near 80% of the specialty average. | tuning |
| careers[medicine].levels[chief] | Chief premium is an estimate. | tuning |
| careers[medicine].levels[chief_medical_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[medicine].levels[hospital_chief_executive] | Pay and years for this seat are our own estimate. | tuning |
| careers[electrician].levels[apprentice] | First-year pay matches one union local ($20.86 an hour) and the BLS 10th percentile. | [link](https://hirevets.shrm.org/jobs/63f39a26932fba001d600797) |
| careers[electrician].levels[journeyman] | Built around the $63,190 median and $83,940 75th percentile. | [link](https://www.bls.gov/OOH/construction-and-extraction/electricians.htm) |
| careers[electrician].levels[superintendent] | Superintendent pay is an estimate. | tuning |
| careers[electrician].levels[operations_manager] | Pay and years for this seat are our own estimate. | tuning |
| careers[electrical_contractor].levels[owner] | Self-employed electrician income is our estimate. | tuning |
| careers[electrical_contractor].levels[crew] | Self-employed electrician income is our estimate. | tuning |
| careers[retail].levels[district] | District manager pay is an estimate. | tuning |
| careers[retail].levels[regional_vice_president] | Pay and years for this seat are our own estimate. | tuning |
| careers[retail].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[retail].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[office].levels[assistant] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[administrator] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[manager] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[operations] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[vice_president_of_operations] | Pay and years for this seat are our own estimate. | tuning |
| careers[office].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[teacher].levels[assistant_principal] | Assistant principal pay is an estimate. | tuning |
| careers[teacher].levels[assistant_superintendent_of_schools] | Pay and years for this seat are our own estimate. | tuning |
| careers[teacher].levels[superintendent_of_schools] | Pay and years for this seat are our own estimate. | tuning |
| careers[field].levels[division_director] | Pay and years for this seat are our own estimate. | tuning |
| careers[field].levels[vice_president] | Pay and years for this seat are our own estimate. | tuning |
| careers[field].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[military].levels[junior] | Base pay for 2026 plus an assumed raise. Only the first-year figure of $2,225.70 a month is confirmed. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military].levels[sergeant] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military].levels[senior_sergeant] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military].levels[master_sergeant] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military].levels[command_sergeant_major] | Pay and years for this seat are our own estimate. | tuning |
| careers[military_officer].levels[lieutenant] | New officer pay of about $4,150 a month is confirmed for 2026. The rest is estimated. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military_officer].levels[captain] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military_officer].levels[major] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military_officer].levels[lt_colonel] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military_officer].levels[colonel] | Estimated from the 2026 chart. | [link](https://www.military.com/benefits/military-pay/charts) |
| careers[military_officer].levels[brigadier_general] | Pay and years for this seat are our own estimate. | tuning |
| careers[military_officer].levels[major_general] | Pay and years for this seat are our own estimate. | tuning |
| careers[military_officer].levels[lieutenant_general] | Pay and years for this seat are our own estimate. | tuning |
| careers[military_officer].levels[general] | Pay and years for this seat are our own estimate. | tuning |
| careers[big_law].levels[associate] | First-year pay of $235,000 is the 2027 scale. The rest of the range is our estimate. | [link](https://taxprofblog.aals.org/2026/12/05/bonus-season-is-underway-for-biglaw-associates-in-2026/) |
| careers[big_law].levels[midlevel] | Set between the first-year and eighth-year figures on the 2026 to 2027 scale. | [link](https://taxprofblog.aals.org/2026/12/05/bonus-season-is-underway-for-biglaw-associates-in-2026/) |
| careers[big_law].levels[senior] | The $455,000 top is the eighth-year figure. | [link](https://taxprofblog.aals.org/2026/12/05/bonus-season-is-underway-for-biglaw-associates-in-2026/) |
| careers[big_law].levels[counsel] | Pay for this step is our estimate. | tuning |
| careers[big_law].levels[partner] | Pay for this step is our estimate. | tuning |
| careers[big_law].levels[practice_group_leader] | Pay and years for this seat are our own estimate. | tuning |
| careers[big_law].levels[managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[law_firm].levels[associate] | Entry pay is our estimate. The BLS median for all lawyers is $151,160. | tuning |
| careers[law_firm].levels[senior] | Built around the $151,160 median for all lawyers. | [link](https://www.bls.gov/ooh/legal/lawyers.htm) |
| careers[law_firm].levels[junior_partner] | Pay for this step is our estimate. | tuning |
| careers[law_firm].levels[partner] | Pay for this step is our estimate. | tuning |
| careers[law_firm].levels[managing] | Pay for this step is our estimate. | tuning |
| careers[public_law].levels[assistant] | Pay for this step is our estimate. | tuning |
| careers[public_law].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[public_law].levels[chief_deputy] | Pay for this step is our estimate. | tuning |
| careers[public_law].levels[district] | Pay for this step is our estimate. | tuning |
| careers[in_house].levels[counsel] | Built around the $151,160 median for all lawyers. | [link](https://www.bls.gov/ooh/legal/lawyers.htm) |
| careers[in_house].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[in_house].levels[deputy] | Pay for this step is our estimate. | tuning |
| careers[in_house].levels[general] | Pay for this step is our estimate. | tuning |
| careers[in_house].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[software].levels[junior] | Entry pay is set near the $87,000 the New York Fed gives new computer science graduates. | tuning |
| careers[software].levels[engineer] | Built around the $135,980 median. | [link](https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm) |
| careers[software].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[software].levels[staff] | Pay for this step is our estimate. | tuning |
| careers[software].levels[principal] | Pay for this step is our estimate. | tuning |
| careers[software].levels[distinguished] | Pay for this step is our estimate. | tuning |
| careers[tech_management].levels[manager] | Built around the $175,140 median for computer and information systems managers. | [link](https://www.bls.gov/ooh/management/computer-and-information-systems-managers.htm) |
| careers[tech_management].levels[director] | The top tenth of these managers earn more than $297,510. | [link](https://www.bls.gov/ooh/management/computer-and-information-systems-managers.htm) |
| careers[tech_management].levels[vp] | Pay for this step is our estimate. | tuning |
| careers[tech_management].levels[cto] | Pay for this step is our estimate. | tuning |
| careers[tech_management].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[it_support].levels[help] | Pay for this step is our estimate. | tuning |
| careers[it_support].levels[sysadmin] | Pay for this step is our estimate. | tuning |
| careers[it_support].levels[network] | Pay for this step is our estimate. | tuning |
| careers[it_support].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[it_support].levels[director] | Pay for this step is our estimate. | tuning |
| careers[it_support].levels[chief_information_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[it_support].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[nursing].levels[nurse] | Built around the $93,600 median. | [link](https://www.bls.gov/ooh/healthcare/registered-nurses.htm) |
| careers[nursing].levels[charge] | Pay for this step is our estimate. | tuning |
| careers[nursing].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[nursing].levels[director] | Pay for this step is our estimate. | tuning |
| careers[nursing].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[nursing].levels[hospital_chief_executive] | Pay and years for this seat are our own estimate. | tuning |
| careers[nurse_practitioner].levels[np] | Pay for this step is our estimate. | tuning |
| careers[nurse_practitioner].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[nurse_practitioner].levels[lead] | Pay for this step is our estimate. | tuning |
| careers[nurse_practitioner].levels[director] | Pay for this step is our estimate. | tuning |
| careers[nurse_practitioner].levels[chief_nursing_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[nurse_practitioner].levels[hospital_chief_executive] | Pay and years for this seat are our own estimate. | tuning |
| careers[dentist].levels[associate] | Built around the $170,950 median for general dentists. | [link](https://www.bls.gov/ooh/healthcare/dentists.htm) |
| careers[dentist].levels[senior] | Built around the $170,950 median for general dentists. | [link](https://www.bls.gov/ooh/healthcare/dentists.htm) |
| careers[dentist].levels[lead] | Pay for this step is our estimate. | tuning |
| careers[dentist].levels[director] | Pay for this step is our estimate. | tuning |
| careers[dentist].levels[chief_dental_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[dentist].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[pharmacist].levels[staff] | BLS lists $140,910 for pharmacists. We could not confirm which year that covers. | [link](https://www.bls.gov/ooh/healthcare/) |
| careers[pharmacist].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[pharmacist].levels[district] | Pay for this step is our estimate. | tuning |
| careers[pharmacist].levels[director] | Pay for this step is our estimate. | tuning |
| careers[pharmacist].levels[vice_president_of_pharmacy] | Pay and years for this seat are our own estimate. | tuning |
| careers[pharmacist].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[veterinarian].levels[associate] | Built around the $125,510 median. | [link](https://www.bls.gov/ooh/healthcare/veterinarians.htm) |
| careers[veterinarian].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[veterinarian].levels[lead] | Pay for this step is our estimate. | tuning |
| careers[veterinarian].levels[director] | Pay for this step is our estimate. | tuning |
| careers[veterinarian].levels[regional_medical_director] | Pay and years for this seat are our own estimate. | tuning |
| careers[veterinarian].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[pilot].levels[instructor] | Pay for this step is our estimate. | tuning |
| careers[pilot].levels[regional_fo] | One regional airline pays $102 an hour with 75 hours guaranteed each month. That is the middle of this range. | [link](https://psaairlines.com/how-much-does-a-first-officer-pilot-make/) |
| careers[pilot].levels[regional_captain] | Pay for this step is our estimate. | tuning |
| careers[pilot].levels[major_fo] | Built around the BLS airline pilot figures of $198,100 and $226,600. | [link](https://www.bls.gov/ooh/transportation-and-material-moving/airline-and-commercial-pilots.htm) |
| careers[pilot].levels[captain] | Pay for this step is our estimate. | tuning |
| careers[pilot].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[pilot].levels[director_of_flight_operations] | Pay and years for this seat are our own estimate. | tuning |
| careers[pilot].levels[vice_president_of_flight_operations] | Pay and years for this seat are our own estimate. | tuning |
| careers[pilot].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[police].levels[officer] | Set a little under the $77,270 median for police and detectives. | [link](https://www.bls.gov/ooh/protective-service/police-and-detectives.htm) |
| careers[police].levels[detective] | Set above the $77,270 median for police and detectives. | [link](https://www.bls.gov/ooh/protective-service/police-and-detectives.htm) |
| careers[police].levels[sergeant] | Pay for this step is our estimate. | tuning |
| careers[police].levels[lieutenant] | Pay for this step is our estimate. | tuning |
| careers[police].levels[captain] | Pay for this step is our estimate. | tuning |
| careers[police].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[firefighter].levels[probationary] | Pay for this step is our estimate. | tuning |
| careers[firefighter].levels[firefighter] | Built around the $59,530 median. | [link](https://www.bls.gov/ooh/protective-service/firefighters.htm) |
| careers[firefighter].levels[engineer] | Pay for this step is our estimate. | tuning |
| careers[firefighter].levels[captain] | Pay for this step is our estimate. | tuning |
| careers[firefighter].levels[battalion] | Pay for this step is our estimate. | tuning |
| careers[firefighter].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[corporate_security].levels[investigator] | Corporate security pay is our estimate. | tuning |
| careers[corporate_security].levels[manager] | Corporate security pay is our estimate. | tuning |
| careers[corporate_security].levels[director] | Corporate security pay is our estimate. | tuning |
| careers[corporate_security].levels[cso] | Corporate security pay is our estimate. | tuning |
| careers[corporate_security].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[corporate_security].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[sales].levels[rep] | Pay for this step is our estimate. | tuning |
| careers[sales].levels[account] | Pay for this step is our estimate. | tuning |
| careers[sales].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[sales].levels[manager] | Pay plus a normal bonus lands near the $148,270 median. | [link](https://www.bls.gov/ooh/management/sales-managers.htm) |
| careers[sales].levels[director] | The top tenth of sales managers earn more than $290,540. | [link](https://www.bls.gov/ooh/management/sales-managers.htm) |
| careers[sales].levels[vp] | Pay for this step is our estimate. | tuning |
| careers[sales].levels[chief_revenue_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[sales].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[real_estate].levels[agent] | Built around the $52,830 median. | [link](https://www.bls.gov/ooh/sales/real-estate-brokers-and-sales-agents.htm) |
| careers[real_estate].levels[top] | Pay for this step is our estimate. | tuning |
| careers[real_estate].levels[team] | Pay for this step is our estimate. | tuning |
| careers[real_estate].levels[broker] | Pay for this step is our estimate. | tuning |
| careers[real_estate].levels[regional_vice_president] | Pay and years for this seat are our own estimate. | tuning |
| careers[real_estate].levels[president_of_the_brokerage] | Pay and years for this seat are our own estimate. | tuning |
| careers[chef].levels[prep] | Pay for this step is our estimate. | tuning |
| careers[chef].levels[line] | Pay for this step is our estimate. | tuning |
| careers[chef].levels[sous] | Pay for this step is our estimate. | tuning |
| careers[chef].levels[head] | Built around the $60,990 median for chefs and head cooks. | [link](https://www.bls.gov/ooh/food-preparation-and-serving/chefs-and-head-cooks.htm) |
| careers[chef].levels[executive] | Pay for this step is our estimate. | tuning |
| careers[chef].levels[food_and_beverage_director] | Pay and years for this seat are our own estimate. | tuning |
| careers[mechanical_engineer].levels[junior] | Entry pay is set near the New York Fed figure for new graduates in this major. | tuning |
| careers[mechanical_engineer].levels[project] | Built around the $104,110 median for May 2025. | [link](https://www.bls.gov/ooh/architecture-and-engineering/mechanical-engineers.htm) |
| careers[mechanical_engineer].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[mechanical_engineer].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[mechanical_engineer].levels[director] | Pay for this step is our estimate. | tuning |
| careers[mechanical_engineer].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[mechanical_engineer].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[mechanical_engineer].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[civil_engineer].levels[junior] | Entry pay is set near the New York Fed figure for new graduates in this major. | tuning |
| careers[civil_engineer].levels[project] | Built around the $100,840 median for May 2025. | [link](https://www.bls.gov/ooh/architecture-and-engineering/civil-engineers.htm) |
| careers[civil_engineer].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[civil_engineer].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[civil_engineer].levels[director] | Pay for this step is our estimate. | tuning |
| careers[civil_engineer].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[civil_engineer].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[civil_engineer].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[electrical_engineer].levels[junior] | Entry pay is set near the New York Fed figure for new graduates in this major. | tuning |
| careers[electrical_engineer].levels[project] | Built around the $125,040 median for electrical and electronics engineers, May 2025. | [link](https://www.bls.gov/ooh/architecture-and-engineering/) |
| careers[electrical_engineer].levels[senior] | Pay for this step is our estimate. | tuning |
| careers[electrical_engineer].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[electrical_engineer].levels[director] | Pay for this step is our estimate. | tuning |
| careers[electrical_engineer].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[electrical_engineer].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[electrical_engineer].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[hardware_engineer].levels[junior] | Entry pay is set near the New York Fed figure for new graduates in this major. | tuning |
| careers[hardware_engineer].levels[project] | Set a little under the BLS median of $161,740, which covers every level. | tuning |
| careers[hardware_engineer].levels[senior] | Set above the $161,740 median for computer hardware engineers, May 2025. | [link](https://www.bls.gov/ooh/architecture-and-engineering/) |
| careers[hardware_engineer].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[hardware_engineer].levels[director] | Pay for this step is our estimate. | tuning |
| careers[hardware_engineer].levels[chief] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[analyst] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[consultant] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[manager] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[associate_partner] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[partner] | Pay for this step is our estimate. | tuning |
| careers[consulting].levels[office_managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[consulting].levels[global_managing_partner] | Pay and years for this seat are our own estimate. | tuning |
| careers[cleaning] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[cleaning].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[cleaning].levels[crew] | Pay for this step is our estimate. | tuning |
| careers[cleaning].levels[regional] | Pay for this step is our estimate. | tuning |
| careers[landscaping] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[landscaping].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[landscaping].levels[crew] | Pay for this step is our estimate. | tuning |
| careers[landscaping].levels[regional] | Pay for this step is our estimate. | tuning |
| careers[online_store] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[online_store].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[online_store].levels[brand] | Pay for this step is our estimate. | tuning |
| careers[online_store].levels[national] | Pay for this step is our estimate. | tuning |
| careers[coffee_shop] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[coffee_shop].levels[one] | Pay for this step is our estimate. | tuning |
| careers[coffee_shop].levels[three] | Pay for this step is our estimate. | tuning |
| careers[coffee_shop].levels[chain] | Pay for this step is our estimate. | tuning |
| careers[gym] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[gym].levels[one] | Pay for this step is our estimate. | tuning |
| careers[gym].levels[two] | Pay for this step is our estimate. | tuning |
| careers[gym].levels[chain] | Pay for this step is our estimate. | tuning |
| careers[auto_shop] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[auto_shop].levels[one] | Pay for this step is our estimate. | tuning |
| careers[auto_shop].levels[two] | Pay for this step is our estimate. | tuning |
| careers[auto_shop].levels[chain] | Pay for this step is our estimate. | tuning |
| careers[used_lot] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[used_lot].levels[one] | Pay for this step is our estimate. | tuning |
| careers[used_lot].levels[few] | Pay for this step is our estimate. | tuning |
| careers[used_lot].levels[region] | Pay for this step is our estimate. | tuning |
| careers[car_dealership] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[car_dealership].levels[one] | Pay for this step is our estimate. | tuning |
| careers[car_dealership].levels[group] | Pay for this step is our estimate. | tuning |
| careers[car_dealership].levels[empire] | Pay for this step is our estimate. | tuning |
| careers[food_truck] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[food_truck].levels[one] | Pay for this step is our estimate. | tuning |
| careers[food_truck].levels[two] | Pay for this step is our estimate. | tuning |
| careers[restaurant] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[restaurant].levels[one] | Pay for this step is our estimate. | tuning |
| careers[restaurant].levels[two] | Pay for this step is our estimate. | tuning |
| careers[restaurant].levels[group] | Pay for this step is our estimate. | tuning |
| careers[startup] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[startup].levels[founder] | Pay for this step is our estimate. | tuning |
| careers[startup].levels[funded] | Pay for this step is our estimate. | tuning |
| careers[startup].levels[growth] | Pay for this step is our estimate. | tuning |
| careers[startup].levels[public] | Pay for this step is our estimate. | tuning |
| careers[cpa_firm] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[cpa_firm].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[cpa_firm].levels[firm] | Pay for this step is our estimate. | tuning |
| careers[cpa_firm].levels[partners] | Pay for this step is our estimate. | tuning |
| careers[law_practice] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[law_practice].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[law_practice].levels[firm] | Pay for this step is our estimate. | tuning |
| careers[law_practice].levels[partners] | Pay for this step is our estimate. | tuning |
| careers[dental_practice] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[dental_practice].levels[one] | Set above the $170,950 median for general dentists. | [link](https://www.bls.gov/ooh/healthcare/dentists.htm) |
| careers[dental_practice].levels[two] | Pay for this step is our estimate. | tuning |
| careers[dental_practice].levels[group] | Pay for this step is our estimate. | tuning |
| careers[vet_practice] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[vet_practice].levels[one] | Pay for this step is our estimate. | tuning |
| careers[vet_practice].levels[two] | Pay for this step is our estimate. | tuning |
| careers[brokerage] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[brokerage].levels[one] | Pay for this step is our estimate. | tuning |
| careers[brokerage].levels[regional] | Pay for this step is our estimate. | tuning |
| careers[coaching].levels[assistant] | Pay by level and league is in coaching.json. | tuning |
| careers[coaching].levels[position] | Pay by level and league is in coaching.json. | tuning |
| careers[coaching].levels[game] | Pay by level and league is in coaching.json. | tuning |
| careers[coaching].levels[coordinator] | Pay by level and league is in coaching.json. | tuning |
| careers[coaching].levels[head] | Pay by level and league is in coaching.json. | tuning |
| careers[broadcasting].levels[radio] | Pay for this step is our estimate. | tuning |
| careers[broadcasting].levels[studio] | Pay for this step is our estimate. | tuning |
| careers[broadcasting].levels[game] | Pay for this step is our estimate. | tuning |
| careers[broadcasting].levels[lead] | A few lead football analysts are reported at $18 million a year or more. The rest of the range is our estimate. | tuning |
| careers[front_office].levels[scout] | Pay for this step is our estimate. | tuning |
| careers[front_office].levels[director] | Pay for this step is our estimate. | tuning |
| careers[front_office].levels[assistant_gm] | Pay for this step is our estimate. | tuning |
| careers[front_office].levels[gm] | Pay for this step is our estimate. | tuning |
| careers[front_office].levels[team_president] | Pay and years for this seat are our own estimate. | tuning |
| careers[aerospace].levels[s1] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s2] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s3] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s4] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s5] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s6] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s7] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace].levels[s8] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt] | There is no public pay table for these jobs. The ranges are our estimate, set above the technical step they usually come from. | tuning |
| careers[aerospace_mgmt].levels[lead] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[manager] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[senior] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[associate_director] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[chief] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[senior_director] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[vp] | The employer's own pay table in aero.json is what you are paid. This row is only for looking the ladder up. | tuning |
| careers[aerospace_mgmt].levels[chief_operating_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[aerospace_mgmt].levels[chief_executive_officer] | Pay and years for this seat are our own estimate. | tuning |
| careers[professor] | The AAUP average for an assistant professor was $93,116 in 2021 to 2022. Engineering pays more, and the rest is our estimate. | [link](https://www.aaup.org/sites/default/files/AAUP-2022-SurveyTables.pdf) |
| careers[professor].levels[assistant] | Pay for this step is our estimate. | tuning |
| careers[professor].levels[associate] | Pay for this step is our estimate. | tuning |
| careers[professor].levels[full] | Pay for this step is our estimate. | tuning |
| careers[professor].levels[chair] | Pay for this step is our estimate. | tuning |
| careers[professor].levels[department_chair] | Pay and years for this seat are our own estimate. | tuning |
| careers[professor].levels[dean_of_engineering] | Pay and years for this seat are our own estimate. | tuning |
| careers[professor].levels[provost] | Pay and years for this seat are our own estimate. | tuning |
| careers[professor].levels[university_president] | Pay and years for this seat are our own estimate. | tuning |
| careers[space_startup] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[space_startup].levels[founder] | Pay for this step is our estimate. | tuning |
| careers[space_startup].levels[funded] | Pay for this step is our estimate. | tuning |
| careers[space_startup].levels[growth] | Pay for this step is our estimate. | tuning |
| careers[space_startup].levels[public] | Pay for this step is our estimate. | tuning |
| careers[aero_consulting] | Start-up cost, income, sale price and the odds of closing are our estimates. | tuning |
| careers[aero_consulting].levels[solo] | Pay for this step is our estimate. | tuning |
| careers[aero_consulting].levels[small] | Pay for this step is our estimate. | tuning |
| careers[aero_consulting].levels[group] | Pay for this step is our estimate. | tuning |
| special[astronaut] | Pay is a little over $150,000 for the 2025 class. Later steps are our estimate. | [link](https://www.nasa.gov/humans-in-space/astronauts/astronaut-candidates) |
| special[astronaut].levels[candidate] | Two years of training. | [link](https://www.nasa.gov/humans-in-space/astronauts/astronaut-candidates) |
| special[astronaut].levels[astronaut] | Pay for this step is our estimate. | tuning |
| special[astronaut].levels[senior] | Pay for this step is our estimate. | tuning |
| special[astronaut].levels[deputy_chief_of_the_astronaut_office] | Pay and years for this seat are our own estimate. | tuning |
| special[astronaut].levels[chief_of_the_astronaut_office] | Pay and years for this seat are our own estimate. | tuning |
| special[astronaut].levels[center_director] | Pay and years for this seat are our own estimate. | tuning |
| specialties[pediatrics] | Pay is from the brief. The board score and research needed are our own bars, set so the higher-paid fields ask for more. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[family] | Pay is from the brief. The board score and research needed are our own bars, set so the higher-paid fields ask for more. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[obgyn] | Pay is from the brief. The board score and research needed are our own bars, set so the higher-paid fields ask for more. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[anesthesiology] | Pay is from the brief. The board score and research needed are our own bars, set so the higher-paid fields ask for more. | [link](https://www.nrmp.org/wp-content/uploads/2026/07/MD-Senior_Charting-Outcomes_FINAL.pdf) |
| specialties[plastic] | Pay is from the brief. The board score and research needed are our own bars, set so the higher-paid fields ask for more. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| residentPay | Years 5 and 6 come from a secondary article. | [link](https://ama-assn.org/medical-residents/residency-life/resident-physician-pay-still-rising-growth-trails-inflation) |
| apprenticeship | Yearly steps are based on one union local at about 53%, 58% and 60% of journeyman pay. | tuning |
| cpa | Pass rates are the 2026 AICPA figures from the brief. The section fee is an estimate. The 30-month credit window is what most states use. | tuning |
| partnership | Buy-in amounts are estimates. | tuning |
| malpractice | Extra cover cost is an estimate. | tuning |
| exams | The bar passing score of 266 is what many states use. The other exams report pass or fail, so 70 is our own practice score. Fees are estimates. | tuning |

## loans.json

| Where | What to check | Source |
| --- | --- | --- |
| student | The $31,000 dependent undergraduate total is the long-standing cap; confirm it for 2026-27 at studentaid.gov. | [link](https://www.usu.edu/financial-support/loan-limits.php) |
| tieredStandard | The 10, 15, 20 and 25 year terms are confirmed. The $50,000 and $100,000 cutoffs were not visible in the source. | [link](https://www.sofi.com/learn/content/tiered-standard-repayment-plan/) |
| privateStudent | Private student loan rates by credit band could not be confirmed. | tuning |
| personal | The 11.9% average is from a secondary dataset built on the Fed's G.19. | [link](https://datahub.io/core/us-credit-card-interest-rates) |

## love.json

| Where | What to check | Source |
| --- | --- | --- |
| rings[stone] | The Knot's 2025 average was $4,600, moved to 2027 dollars. | [link](https://www.theknot.com/content/engagement-ring-price-cost) |
| weddings[court] | License and ceremony fees run about $60 to $250. | [link](https://paperlust.co/blog/courthouse-wedding-cost/) |
| weddings[hall] | The Knot's 2025 average was $34,200, moved to 2027 dollars and scaled by city. | [link](https://www.theknot.com/content/average-wedding-cost) |
| prenup | Lawyers for both sides, our own estimate. | tuning |
| divorce | Averages from a 2019 Martindale-Nolo survey ($4,100 without a fight, $10,600 settled, $20,400 at trial), moved to 2027 dollars. | [link](https://www.fool.com/money/research/average-cost-of-divorce) |
| alimony | States differ a lot. Ours starts after ten years of marriage when one side earns twice the other. | tuning |
| support | New York's percentages of the paying parent's income, used everywhere. | [link](https://childsupport.ny.gov/order/establish) |
| kids | USDA's figure in 2025 dollars is $18,761 a year. Housing and child care are counted separately in the game, so they are taken out here. | [link](https://www.creditkarma.com/cash-flow/i/how-much-does-it-cost-to-raise-a-child) |
| care | The 2025 national average was $13,184, moved to 2027 dollars. After-school care is our own share of that. | [link](https://info.childcareaware.org/price-and-supply-2025) |
| credit | The phase-out is simplified to a straight cut. | [link](https://www.kiplinger.com/taxes/irs-increases-2027-tax-credits-for-families) |
| birth | $2,743 out of pocket and $20,416 in total on employer plans, 2021 to 2023, moved to 2027 dollars. Chances by age are our own rounding of common clinic figures. | [link](https://www.healthsystemtracker.org/spending/health-costs-associated-with-pregnancy-childbirth-and-postpartum-care/) |
| clinic | One round at a clinic runs about $12,000 to $14,000 plus $3,000 to $6,000 in medication. Success by age and the surrogate price are our own. | [link](https://www.kiplinger.com/personal-finance/finances-of-fertility-choices-and-adoption) |
| adopt | Private adoption estimates run from $20,000 to $65,000. Foster adoption averages $2,744. The credit is the 2026 maximum, reported by Kiplinger. | [link](https://adoption.com/domestic-adoption) |
| plan | A 529 moves with part of the market, because most families use the mix that gets safer as the child gets older. expect is what we show for the years ahead, from the 7% a year our stock index compounds at. | tuning |

## majors.json

| Where | What to check | Source |
| --- | --- | --- |
| majors[aerospace_engineering] | New York Fed numbers for 2026, read from a page that quotes them. | [link](https://thecollegeinvestor.com/93172/highest-paying-college-degrees/) |
| majors[electrical_engineering] | New York Fed numbers for 2026, read from a page that quotes them. | [link](https://floridapoly.edu/news/072726-florida-poly-degrees-match-nations-highest-paying-majors/) |
| majors[marketing] | The New York Fed marketing row could not be read. | tuning |
| majors[communications] | Mid-career $88,000 is from an article quoting the New York Fed. Early pay is an estimate. | [link](https://majormatch.us/blog/easiest-college-majors-that-pay-well/) |
| majors[biology] | The New York Fed biology row could not be read. | tuning |
| majors[criminal_justice] | The New York Fed criminal justice row could not be read. | tuning |
| majors[english] | The New York Fed English pay row could not be read. | tuning |
| majors[psychology] | Early pay is from an article quoting the New York Fed. Mid-career pay is an estimate. | [link](https://thecollegeinvestor.com/93172/highest-paying-college-degrees/) |
| majors[fine_arts] | Early pay is from an article quoting the New York Fed. Mid-career pay is an estimate. | [link](https://wisevoter.com/world/us/2026/12/02/ny-fed-flags-11-college-majors-weak-job-outcomes) |
| majors[education] | The New York Fed elementary education row could not be read. Early childhood education is $45,000 and $52,000. | tuning |

## paints.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | Names are from memory and not every one was sold in every model year. | tuning |

## partners.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | How much a working partner adds, what new equipment brings back and how often partners want something are our estimates. | tuning |

## paths.json

| Where | What to check | Source |
| --- | --- | --- |
| partTime | Hourly pay for part-time jobs is our estimate of typical listings, not a published figure. | tuning |

## pros.json

| Where | What to check | Source |
| --- | --- | --- |
| leagues.nfl.rookie | Four-year totals for the 2026 class from CBS Sports, FanSided and other trackers, which differ by up to 5% at the top. Picks between them are drawn as a line. | [link](https://www.profootballnetwork.com/nfl-draft-rookie-scale-contracts-april-23-2026/) |
| leagues.nba.twoWay | The two-way salary for 2026-27, half the rookie minimum, from published cap trackers. | [link](https://pr.nba.com/2026-27-salary-cap/) |
| leagues.nba.rookie | First-year pay at 120% of the 2026-27 rookie scale. Picks 1, 8, 18 and 27 are published figures and the rest is a line between them. Later years use the usual raises. | [link](https://www.spotrac.com/nba/cba/rookie-scale) |
| leagues.wnba.winter | Unrivaled reported an average of about $222,000 for 2026. The overseas figure is our estimate. | [link](https://frontofficesports.com/article/wnba-project-b-salaries-unrivaled-cba/) |
| overseas | Teams in Europe pay imports about $60,000 to $500,000 a season, with housing. The top end and the women's figures are our estimates. | [link](https://europrobasket.com/overseas-basketball-salaries/) |
| prime | Average careers run from about 2.6 years for running backs to 4.4 for quarterbacks. The ages here are for players who stay good enough to keep a job, and are ours. | [link](https://runrepeat.com/nfl-player-career-length) |
| fans | Reported shoe deals run from nothing for most players to about $5 million a year in the NFL and $14 million in the NBA. The curve between is ours. | [link](https://sports.yahoo.com/news/why-odell-beckham-apos-nike-185700857.html) |

## purse.json

| Where | What to check | Source |
| --- | --- | --- |
| star | A study of players drafted from 1996 to 2003 found 15.7% had filed for bankruptcy 12 years after they stopped, no matter how much they had made. The shares here are ours. | [link](https://www.nber.org/papers/w21085) |
| helpers | Fees are typical ones: about 1% a year for a fee-only planner, a sales charge of up to 5.75% and a fund cost near 1.8% for funds sold on commission. Not confirmed against a source yet. | tuning |

## schools.json

| Where | What to check | Source |
| --- | --- | --- |
| types[out_state] | The 2026-27 full budget was not found. 2025-26 was $50,920; this adds about 3%. Net cost is an estimate. | [link](https://research.collegeboard.org/trends/college-pricing/highlights) |
| types[ivy] | The GPA and SAT needed at every school are our own round numbers, set so better-known schools ask for more. | [link](https://penntoday.upenn.edu/news/penn-trustees-approve-2026-2027-undergraduate-charges-and-financial-aid-budget) |
| graduate[macc] | One-year master's cost is an estimate. | tuning |
| graduate[med] | Accepted students average about a 3.77 GPA and a 512 MCAT (AAMC). We ask for a little less at the easier schools and more at the famous ones. | [link](https://www.kaptest.com/study/mcat/whats-the-real-cost-of-medical-school/) |
| graduate[law] | Average public in-state tuition is about $30,000. Living costs are our estimate, and so is the GPA and LSAT each school asks for. | [link](https://lawblog.law.stetson.edu/how-much-does-law-school-cost-in-2025) |
| graduate[aero_ms] | The pay difference is quoted from NACE. Tuition is our estimate. | [link](https://zerogtalent.com/blog/entry-level-aerospace-engineer-salary-2026) |
| graduate[aero_phd] | Engineering PhDs are usually funded. The stipend is our estimate. | tuning |
| graduate[mba] | Cost is our estimate. | tuning |
| graduate[dental] | Tuition and total cost are one public school in 2024 to 2025. The GPA and DAT needed are our own. | [link](https://uab.edu/cost-aid/resources/first-professional/cost-of-attendance-and-disbursement-dates) |
| graduate[pharmacy] | Cost is our estimate. | tuning |
| graduate[vet] | Tuition is one public school in 2025 to 2026. Living costs and the GPA needed are our estimates. | [link](https://education.vetmed.ufl.edu/admissions/financial-aid-information/budgets-cost-of-attendance-dvm) |
| graduate[msn] | Cost is our estimate. | tuning |
| graduate[nursing] | Cost is our estimate. | tuning |
| graduate[flight] | Tuition is one national school starting from zero hours. Living costs are our estimate. | [link](https://atpflightschool.com/airline-career-pilot-program/cost/) |
| graduate[culinary] | Cost is our estimate. | tuning |
| ged | GED test fees vary by state. | tuning |
| exams | SAT, MCAT, LSAT, GMAT and DAT scores are our own formulas from smarts, grades and study. Test fees are estimates. | tuning |

## sports.json

| Where | What to check | Source |
| --- | --- | --- |
| eligible | Division I moved to an age-based model in June 2026: up to five years, with the clock starting the school year after you turn 19 or when you enroll full time, whichever comes first. Court cases about older classes were still open. The grade floors are the ones Division I has used for years (2.3 to enter, then 1.8, 1.9 and 2.0), and we did not find a 2026 page that confirms them. | [link](https://www.ncaa.org/news/division-i-adopts-age-based-eligibility-model/) |
| nil | Published 2025-26 figures: half of power-conference quarterbacks on revenue share made at least $230,000, and the 90th percentile was $1.61 million. Linemen at the 90th percentile made $512,000. We found no clear averages for basketball, so those are our own. | [link](https://frontofficesports.com/article/the-year-schools-paid-their-players/) |
| draft.nba | We found no 2026 report of a change to the 19-year-old rule in the 2023 agreement. | [link](https://www.nba.com/news/report-adam-silver-michele-roberts-discuss-one-and-done-rule-cba) |
| draft.wnba | Reported as unchanged in the 2026 agreement. We did not read the new text itself. | [link](https://www.cbssports.com/wnba/news/2025-wnba-draft-explaining-the-current-eligibility-rules-for-domestic-and-international-players) |
| colleges | Tiers are our own read of recent seasons, not a ranking, and programs move. | tuning |

## staff.json

| Where | What to check | Source |
| --- | --- | --- |
| whole file | The titles follow the real ladders in jobs.json where the game has one, and c points at that rung, so its pay is the pay there. The other pays are our estimates of a national middle. per is our estimate too. | tuning |

## taxes.json

| Where | What to check | Source |
| --- | --- | --- |
| capitalGains | Simplified to one 15% long-term rate for everyone. The real rate is 0%, 15% or 20% by income. | tuning |
| socialSecurity | Bend points are the 2026 figures; the 2027 ones could not be confirmed. Everyone claims at 67. | tuning |
| states.NY | Blended rate, not the real brackets | tuning |
| states.CA | Blended rate, not the real brackets | tuning |
| states.MA | Flat 5%, not confirmed for 2027 | tuning |
| states.AL | The top rate is 5%. The lower number is what a middle income really pays, and it is our estimate. | [link](https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/) |
| states.NJ | Blended rate, not the real brackets | tuning |
| states.IL | Flat rate, not confirmed for 2027 | tuning |
| states.PA | Flat rate, not confirmed for 2027 | tuning |
| states.GA | The flat rate for 2026. A cut for 2027 depends on state revenue | [link](https://gov.georgia.gov/press-releases/2026-05-11/gov-kemp-signs-legislation-lowering-taxes-and-supporting-economic-growth) |
| states.AZ | Flat rate, not confirmed for 2027 | tuning |
| states.MN | Blended rate, not the real brackets | tuning |
| states.OR | Blended rate, not the real brackets | tuning |
| states.UT | Flat rate, not confirmed for 2027 | tuning |
| states.VA | Blended rate, not the real brackets | tuning |
| states.KS | Two brackets blended into one rate | tuning |
| states.OK | The 4.5% top rate is confirmed. The lower rate is a blend | [link](https://www.cbsnews.com/news/nine-states-cutting-income-taxes-2026) |
| states.MO | Blended rate, not the real brackets | tuning |
| states.MI | The flat rate for 2026. Not confirmed for 2027 | [link](https://www.countrytaxcalc.com/tax-guides/usa/michigan-income-tax-guide-2026/) |
| states.WI | Blended rate, not the real brackets | tuning |
| states.LA | Flat rate, not confirmed for 2027 | tuning |
| cities.detroit | 2.4% for residents and 1.2% for people who only work there. The $600 exemption comes from a calculator site, not the city. | [link](https://www.michigan.gov/taxes/citytax/detroit/key-changes/key-changes-for-individual) |

## tracks.json

| Where | What to check | Source |
| --- | --- | --- |
| fellow | Fellow pay follows the later resident steps. It is our estimate. | tuning |
| tracks[fed_tax] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[salt] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[intl_tax] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mna_tax] | Deal teams pay 10% to 20% more than audit by a poster on a forum, so the exact figure is our estimate. | [link](https://mergersandinquisitions.com/big-4-transaction-services/) |
| tracks[wealth_tax] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[audit_tech] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[audit_banks] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[audit_health] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[it_audit] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[internal_audit] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[tech_accounting] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[forensic] | Certified examiners earn about 12% more than uncertified ones in the 2026 guide. The split between the job and the license is ours. | [link](https://acfe.com/CompGuide) |
| tracks[deal_advisory] | The pay difference, stress and hours are our own estimates. | [link](https://mergersandinquisitions.com/big-4-transaction-services/) |
| tracks[valuation] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[risk_advisory] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[corp_tax] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[sec_reporting] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mna] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[restructuring] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[levfin] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[ecm] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[dcm] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[tech_group] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[health_group] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[energy_group] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[hf_equity] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[hf_credit] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[hf_macro] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[deal_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[litigation] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[tax_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[ip_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[property_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[employment_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[family_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[estate_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[injury_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[defense_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[violent_crimes] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[white_collar] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[juvenile] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[compliance_law] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[neonatal] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[ped_heart] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[ped_clinic] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[sports_med] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[geriatrics] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[hospitalist] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[high_risk] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[fertility] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[gyn_clinic] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[heart_anes] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[pain_med] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[icu_doc] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[hand_surgery] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[cosmetic] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[craniofacial] | Fellowship length is typical for the field. The pay difference is our own estimate. | tuning |
| tracks[web_apps] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[backend] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[machine_learning] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[security] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[games] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[data_eng] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[cloud_ops] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[hospital_it] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[er_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[icu_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[surgery_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[newborn_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mental_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[home_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[travel_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[flight_nurse] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[np_family] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[np_mental] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[np_acute] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_aerodynamics] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_structures] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_propulsion] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_gnc] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_systems] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aero_test] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[structures] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[machines] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[aerospace] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[energy_eng] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[water] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[controls_eng] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[chip_design] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[board_design] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[car_design] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[patrol_k9] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[swat] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[homicide] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[narcotics] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[money_crimes] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[missing_persons] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[internal_affairs] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[infantry] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mil_medic] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mil_cyber] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mil_aviation] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mil_intel] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[mil_logistics] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[house_wiring] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[commercial_wire] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[factory_controls] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[line_work] | Line workers earn about 48% more than electricians at the median. We use less of a gap since foremen are included. | [link](https://www.bls.gov/ooh/installation-maintenance-and-repair/line-installers-and-repairers.htm) |
| tracks[data_centers] | The pay difference, stress and hours are our own estimates. | tuning |
| tracks[solar] | The pay difference, stress and hours are our own estimates. | tuning |
