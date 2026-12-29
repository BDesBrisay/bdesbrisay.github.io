# Plate a Day

A lifting log you talk to. Every day you move, in any way, puts a plate on the bar.

It lives at <https://bdesbrisay.github.io/lifting/>. Your log stays on your device. Nothing personal is in this repository.

## What it does

- **Start in one tap.** The first screen picks days, lifts, sets and reps for you. Change what is wrong and go.
- **One button.** Today shows the weight, the plates for each side, warm-up sets and one button to log each set. Tap a finished set to change it.
- **Say it.** "Squat 225 for 5, 5, 5, then bench 155 three by five and a 20 minute walk" turns into sets while you talk. "Did everything", "same as Friday", "missed the last rep" and "yesterday" work too. This happens on the phone, free, with no connection. Turning speech into text is done by the phone's own speech service.
- **Streak.** Lifting, walks, basketball, bike rides and anything else count the same. Seven days in a row earns a spotter, which covers one missed day. You can hold two.
- **Stats.** You against your 2020 self, records, weekly pounds, push and pull balance, and every day you moved.

The first plan comes from the 2020 page: Monday squat and bench, Wednesday light squat at 75%, Friday squat and bench up 5 lb. That page never recorded reps, so 3 sets of 5 is an assumption. The Plan tab changes sets and reps for every lift at once.

A Claude API key is optional and costs money to use. With one saved in Setup, Claude reads the notes the phone cannot.

## Put it on your iPhone

Open the address above in Safari, then choose **Share → Add to Home Screen**. It is free, works offline and never needs reinstalling. Log from the Home Screen icon every time, because iOS keeps a separate log for Safari.

## Apple Watch workouts

A web page cannot read Apple Health. Most days the quickest thing is to tap Walk or Basketball. To have heart rate and calories too, pick one:

| Way | Cost | Upkeep | What comes in |
| --- | --- | --- | --- |
| A shortcut, then Paste | Free, needs iOS 26 and the free [Actions](https://apps.apple.com/app/id1586435171) app | Two taps each time | Type, time, minutes, calories |
| Health's **Export All Health Data** file | Free | Now and then | Your whole history, with heart rate and distance |
| The iPhone app on a free Apple account | Free | [Reinstall from Xcode every 7 days](https://developer.apple.com/support/compare-memberships/) | Everything, by itself |
| The iPhone app on a paid account | [$99 a year](https://developer.apple.com/programs/whats-included/) | Reinstall about once a year | Everything, by itself |

Setup → **Bring in Watch workouts** has the steps for the first two. The same workout arriving two ways is counted once. The shortcut and the export have been tested with sample data, not with a real phone's.

Apple's pages give the 7 days for free accounts. The year for paid accounts is [what developers report](https://flaviocopes.com/apple-developer-free-vs-paid.md). TestFlight is the other paid route, and [each build there lasts 90 days](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/).

### Install the iPhone app

`ios/` is a small native app that holds this same web app and gives it read access to workouts in Apple Health.

1. Open `lifting/ios/PlateADay.xcodeproj` in Xcode.
2. Select the **PlateADay** target, then **Signing & Capabilities**, and pick your team.
3. Plug in your iPhone, choose it at the top of the window and press **Run**.
4. On the phone, choose **Turn On All** when it asks about Health, then **Allow**.

Each time you open the app it brings in the last 90 days of workouts. A strength workout joins the sets you logged that day. It never writes to Health. To move your log over from the web app, use **Setup → Export backup** there and **Import backup** in the iPhone app.

## Work on it

There is no build step. From the repository root:

```bash
npm start                          # then open http://localhost:8081/lifting/
node --test lifting/tests.mjs      # notes, plan, streak, records
npx builtwright run lifting        # the app in a browser
```

- `core.js` holds the data and all the rules, with no page code. A native app can use the same JSON.
- `parse.js` reads notes on the device. `ai.js` asks Claude.
- `health.js` reads workouts from the shortcut and from a Health export.
- `app.js` draws the screens and `charts.js` the pictures.
- `sw.js` keeps a copy for offline use. Add new files to its list, and to the copy step in the Xcode project.

The Claude key is kept in this browser's storage, which other pages on bdesbrisay.github.io could read. Use a key with a spending limit. The iPhone app has storage of its own.

The page this replaced is in [`/legacy/lifting`](../legacy/lifting/).
