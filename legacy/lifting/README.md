# Lifting (2020)

The original lifting page, kept exactly as it was. It lived at `/lifting` from September 2020 until December 2026, when the new app took over that address.

It is one page with one Chart.js line chart: squat and bench, Monday, Wednesday and Friday, for the six weeks from August 10, 2020. There is no logging. Every number is written into `index.html`, and nothing was ever stored in the browser or a database, so this folder holds the whole history.

| Week of | Squat Mon | Squat Wed | Squat Fri | Bench Mon | Bench Fri |
| --- | --- | --- | --- | --- | --- |
| Aug 10 | 220 | 165 | 230 | 150 | 155 |
| Aug 17 | 230 | 170 | 235 | 155 | 160 |
| Aug 24 | 235 | 175 | 240 | 160 | 165 |
| Aug 31 | 240 | 180 | 245 | 165 | 170 |
| Sep 7 | 245 | 185 | 250 | 170 | 170 |
| Sep 14 | 250 | 190 | 255 | 170 | 175 |

Weights are in pounds. The page did not record sets or reps.

## Open it

Run `npm start` in the repository root and open <http://localhost:8081/legacy/lifting/>. The chart loads Moment and Chart.js from a CDN, so it needs a connection.

## What is in the folder

- `index.html` is the page, the chart and the data.
- `data.js`, `index.js`, `index.css`, `manifest.json` and `pwacompat.js` came along from the Spanish practice and tracker pages this one was copied from. `data.js` is a list of Spanish verbs, and `manifest.json` still says "Spanish".

The new app is in [`/lifting`](../../lifting/). It carries these six weeks forward as the 2020 you to race.
