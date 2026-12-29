# Sports report

60 lives per group, 1,260 in all, played from birth to 60. Run `npx tsx sim/athletes.ts` to rebuild this.

The casual player joins the team in high school and practices like everyone else. The hard worker picks practice harder from middle school on. The maxed-out athlete also trains from age 10, takes every extra, studies hard and stays fit. All of them answer events at random, and nobody restarts for better talent.

## How far they get

Share of all lives in the group. An offer is a scholarship of any size. A star is somebody picked as one of the best in the league at least once.

| Sport | Player | High school team | College offer | Full scholarship | Played in college | Drafted | Played as a pro | Pro starter | Star | Hall of Fame |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Football | Casual | 80% | 28% | 0% | 70% | 0% | 0% | 0% | 0% | 0% |
| Football | Hard worker | 100% | 95% | 88% | 100% | 73% | 100% | 38% | 7% | 3% |
| Football | Maxed out | 100% | 100% | 100% | 100% | 100% | 100% | 70% | 18% | 8% |
| Men's basketball | Casual | 80% | 28% | 0% | 72% | 0% | 0% | 0% | 0% | 0% |
| Men's basketball | Hard worker | 100% | 93% | 90% | 100% | 40% | 100% | 25% | 8% | 5% |
| Men's basketball | Maxed out | 100% | 100% | 100% | 100% | 97% | 100% | 47% | 17% | 10% |
| Women's basketball | Casual | 80% | 28% | 0% | 72% | 0% | 0% | 0% | 0% | 0% |
| Women's basketball | Hard worker | 100% | 93% | 90% | 100% | 18% | 100% | 25% | 8% | 5% |
| Women's basketball | Maxed out | 100% | 100% | 100% | 100% | 93% | 100% | 48% | 17% | 8% |

## Who goes broke

Hard workers and maxed-out athletes who played at least one season as a pro, by what they do with the money. Money is the middle life in 2027 dollars. Earned is before taxes and the agent. The last column is five years after the last game, before a second career has had time to change much.

| Sport | With money | Pros | Seasons | Earned | Went broke | Net worth 5 years later |
| --- | --- | --- | --- | --- | --- | --- |
| Football | Careful: lives small, pays a planner | 120 | 12 | $59.6M | 0% | $48.0M |
| Football | Leaves the settings alone | 120 | 12 | $60.6M | 0% | $27.2M |
| Football | Lives like a star, trusts a friend | 120 | 12 | $59.7M | 36% | $3.2M |
| Men's basketball | Careful: lives small, pays a planner | 120 | 10 | $101.3M | 0% | $85.1M |
| Men's basketball | Leaves the settings alone | 120 | 10 | $101.3M | 0% | $46.3M |
| Men's basketball | Lives like a star, trusts a friend | 120 | 10 | $101.3M | 53% | $2.3M |
| Women's basketball | Careful: lives small, pays a planner | 120 | 10 | $5.6M | 0% | $5.3M |
| Women's basketball | Leaves the settings alone | 120 | 10 | $5.6M | 0% | $3.7M |
| Women's basketball | Lives like a star, trusts a friend | 120 | 10 | $5.6M | 57% | $1.7M |
