# Numbers that need checking

Built from the `check` notes in `src/data` by `npm run check:list`. Fix a number in its data file, delete its `check` line, and run that again.

A source of `tuning` means the number is ours, picked for balance, and is not a claim about the real world.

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

## jobs.json

| Where | What to check | Source |
| --- | --- | --- |
| careers[public_tax].levels[partner] | Partner pay is the range from the brief, without a link. | tuning |
| careers[public_audit].levels[director] | The Robert Half 2027 audit director range could not be found. | tuning |
| careers[public_audit].levels[partner] | Partner pay is the range from the brief, without a link. | tuning |
| careers[corporate_finance].levels[analyst] | Only the $83,000 midpoint is confirmed. The low and high ends are estimates. | [link](https://www.roberthalf.com/us/en/insights/research/finance-and-accounting-salary-trends) |
| careers[corporate_finance].levels[senior] | Midpoint is the BLS median for all analysts. The low and high ends are estimates. | [link](https://www.bls.gov/ooh/business-and-financial/financial-analysts.htm) |
| careers[corporate_finance].levels[manager] | Robert Half finance manager range could not be found. | tuning |
| careers[corporate_finance].levels[director] | Robert Half director of finance range could not be found. | tuning |
| careers[corporate_finance].levels[vp] | Robert Half VP finance range could not be found. | tuning |
| careers[corporate_development].levels[associate] | Corporate development pay could not be confirmed. | tuning |
| careers[corporate_development].levels[director] | Corporate development pay could not be confirmed. | tuning |
| careers[corporate_development].levels[head] | Corporate development pay could not be confirmed. | tuning |
| careers[private_equity].levels[associate] | Totals are set near self-reported averages of $229,000 to $272,000 on a forum. | tuning |
| careers[private_equity].levels[vp] | Private equity VP pay could not be confirmed. | tuning |
| careers[private_equity].levels[partner] | Private equity partner pay could not be confirmed. | tuning |
| careers[medicine].levels[attending] | New attendings start near 80% of the specialty average. | tuning |
| careers[medicine].levels[chief] | Chief premium is an estimate. | tuning |
| careers[electrician].levels[apprentice] | First-year pay matches one union local ($20.86 an hour) and the BLS 10th percentile. | [link](https://hirevets.shrm.org/jobs/63f39a26932fba001d600797) |
| careers[electrician].levels[journeyman] | Built around the $63,190 median and $83,940 75th percentile. | [link](https://www.bls.gov/OOH/construction-and-extraction/electricians.htm) |
| careers[electrician].levels[superintendent] | Superintendent pay is an estimate. | tuning |
| careers[electrical_contractor].levels[owner] | Self-employed electrician income is an estimate. Phase 4 adds full business ownership. | tuning |
| careers[electrical_contractor].levels[crew] | Self-employed electrician income is an estimate. Phase 4 adds full business ownership. | tuning |
| careers[retail].levels[district] | District manager pay is an estimate. | tuning |
| careers[office].levels[assistant] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[administrator] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[manager] | Office pay is an estimate until Phase 2. | tuning |
| careers[office].levels[operations] | Office pay is an estimate until Phase 2. | tuning |
| careers[teacher].levels[assistant_principal] | Assistant principal pay is an estimate. | tuning |
| specialties[pediatrics] | The average match rate is an estimate. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[family] | Pay is from the brief. The average match rate is an estimate, set just below pediatrics as decided. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[obgyn] | Pay is from the brief. The average match rate is an estimate. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| specialties[anesthesiology] | The match rate (1,518 matched, 219 did not) is NRMP. Pay is from the brief and could not be re-confirmed. | [link](https://www.nrmp.org/wp-content/uploads/2026/07/MD-Senior_Charting-Outcomes_FINAL.pdf) |
| specialties[plastic] | Pay is from the brief. The match rate is an estimate. | [link](https://www.beckershospitalreview.com/compensation-issues/29-physician-specialties-ranked-by-annual-compensation-medscape/) |
| residentPay | Years 5 and 6 come from a secondary article. | [link](https://ama-assn.org/medical-residents/residency-life/resident-physician-pay-still-rising-growth-trails-inflation) |
| apprenticeship | Yearly steps are based on one union local at about 53%, 58% and 60% of journeyman pay. | tuning |
| cpa | Pass rates are the 2026 AICPA figures from the brief. The section fee is an estimate. The 30-month credit window is what most states use. | tuning |
| partnership | Buy-in amounts are estimates. | tuning |
| malpractice | Extra cover cost is an estimate. | tuning |

## loans.json

| Where | What to check | Source |
| --- | --- | --- |
| student | The $31,000 dependent undergraduate total is the long-standing cap; confirm it for 2026-27 at studentaid.gov. | [link](https://www.usu.edu/financial-support/loan-limits.php) |
| tieredStandard | The 10, 15, 20 and 25 year terms are confirmed. The $50,000 and $100,000 cutoffs were not visible in the source. | [link](https://www.sofi.com/learn/content/tiered-standard-repayment-plan/) |
| privateStudent | Private student loan rates by credit band could not be confirmed. | tuning |
| personal | The 11.9% average is from a secondary dataset built on the Fed's G.19. | [link](https://datahub.io/core/us-credit-card-interest-rates) |

## majors.json

| Where | What to check | Source |
| --- | --- | --- |
| majors[marketing] | The New York Fed marketing row could not be read. | tuning |
| majors[communications] | Mid-career $88,000 is from an article quoting the New York Fed. Early pay is an estimate. | [link](https://majormatch.us/blog/easiest-college-majors-that-pay-well/) |
| majors[biology] | The New York Fed biology row could not be read. | tuning |
| majors[criminal_justice] | The New York Fed criminal justice row could not be read. | tuning |
| majors[english] | The New York Fed English pay row could not be read. | tuning |
| majors[psychology] | Early pay is from an article quoting the New York Fed. Mid-career pay is an estimate. | [link](https://thecollegeinvestor.com/93172/highest-paying-college-degrees/) |
| majors[fine_arts] | Early pay is from an article quoting the New York Fed. Mid-career pay is an estimate. | [link](https://wisevoter.com/world/us/2026/12/02/ny-fed-flags-11-college-majors-weak-job-outcomes) |
| majors[education] | The New York Fed elementary education row could not be read. Early childhood education is $45,000 and $52,000. | tuning |

## schools.json

| Where | What to check | Source |
| --- | --- | --- |
| types[out_state] | The 2026-27 full budget was not found. 2025-26 was $50,920; this adds about 3%. Net cost is an estimate. | [link](https://research.collegeboard.org/trends/college-pricing/highlights) |
| graduate[macc] | One-year master's cost is an estimate. | tuning |
| ged | GED test fees vary by state. | tuning |
| medSchool | Acceptance odds are shaped on the AAMC MCAT and GPA grid (about 45% of applicants overall, 60% to 75% for strong scores), but the exact cells could not be confirmed. | tuning |

## taxes.json

| Where | What to check | Source |
| --- | --- | --- |
| capitalGains | Simplified to one 15% long-term rate for everyone. The real rate is 0%, 15% or 20% by income. | tuning |
| socialSecurity | Bend points are the 2026 figures; the 2027 ones could not be confirmed. Everyone claims at 67. | tuning |
| states.NY | Blended rate, not the real brackets | tuning |
| states.CA | Blended rate, not the real brackets | tuning |
| states.MA | Flat 5%, not confirmed for 2027 | tuning |
| states.NJ | Blended rate, not the real brackets | tuning |
| states.IL | Flat rate, not confirmed for 2027 | tuning |
| states.PA | Flat rate, not confirmed for 2027 | tuning |
| states.GA | Flat rate, not confirmed for 2027 | tuning |
| states.AZ | Flat rate, not confirmed for 2027 | tuning |
| states.MN | Blended rate, not the real brackets | tuning |
| states.OR | Blended rate, not the real brackets | tuning |
| states.UT | Flat rate, not confirmed for 2027 | tuning |
| states.VA | Blended rate, not the real brackets | tuning |
| states.MO | Blended rate, not the real brackets | tuning |
| states.MI | Flat rate, not confirmed for 2027 | tuning |
| states.WI | Blended rate, not the real brackets | tuning |
| states.LA | Flat rate, not confirmed for 2027 | tuning |
