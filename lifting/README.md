# Plate a Day

A lifting log you talk to. Every day you move, in any way, puts a plate on the bar.

It lives at <https://bdesbrisay.github.io/lifting/>. Your log stays on your device. Nothing personal is in this repository.

## What it does

- **Say it.** "Squat 225 for 5, 5, 5, then bench 155 three by five and a 20 minute walk" becomes sets and a walk, which you check before saving. Common ways of saying a set are read on the phone with no connection. If you add a Claude API key in Setup, Claude reads the notes the phone cannot.
- **Tap it.** Today's workout shows the weight, the plates for each side and a circle for each set. Tap a circle to log the set. Tap again for one rep fewer.
- **Streak.** Lifting, walks, basketball, bike rides and anything else count the same. Seven days in a row earns a spotter, which covers one missed day. You can hold two.
- **Stats.** You against your 2020 self, records, weekly pounds, push and pull balance, and every day you moved.
- **Plan.** Change lifts, days, sets, reps and jumps in the app.

The starting plan comes from the 2020 page: Monday squat and bench, Wednesday light squat at 75%, Friday squat and bench up 5 lb. That page never recorded reps, so 3 sets of 5 is an assumption. Change it in Plan.

## Put it on your iPhone as a web app

Open the address above in Safari, then choose **Share → Add to Home Screen**. It works offline. Log from the Home Screen icon every time, because iOS keeps a separate log for Safari.

A web page cannot read Apple Health. For that, use the iPhone app.

## Put it on your iPhone with Apple Watch workouts

`ios/` is a small native app that holds this same web app and gives it read access to workouts in Apple Health. A paid developer membership is not needed: Apple lists [HealthKit](https://developer.apple.com/help/account/reference/supported-capabilities-ios/) for free accounts. On a free account the app stops opening [after 7 days](https://developer.apple.com/support/compare-memberships/) until you run it from Xcode again. Your log stays on the phone.

1. Open `lifting/ios/PlateADay.xcodeproj` in Xcode.
2. Select the **PlateADay** target, then **Signing & Capabilities**, and pick your team.
3. Plug in your iPhone, choose it at the top of the window and press **Run**.
4. On the phone, choose **Turn On All** when it asks about Health, then **Allow**.

Each time you open the app it brings in the last 90 days of workouts, with minutes, heart rate, calories and distance. A strength workout joins the sets you logged that day. It never writes to Health.

If you started in the web app, use **Setup → Export backup** there and **Import backup** in the iPhone app.

## Work on it

There is no build step. From the repository root:

```bash
npm start                          # then open http://localhost:8081/lifting/
node --test lifting/tests.mjs      # notes, plan, streak, records
npx builtwright run lifting        # the app in a browser
```

- `core.js` holds the data and all the rules, with no page code. A native app can use the same JSON.
- `parse.js` reads notes on the device. `ai.js` asks Claude.
- `app.js` draws the screens and `charts.js` the pictures.
- `sw.js` keeps a copy for offline use. Add new files to its list, and to the copy step in the Xcode project.

The Claude key is kept in this browser's storage, which other pages on bdesbrisay.github.io could read. Use a key with a spending limit. The iPhone app has storage of its own.

The page this replaced is in [`/legacy/lifting`](../legacy/lifting/).
