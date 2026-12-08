# Mojo

A calm phone app for logging your daily rhythm (sleep, doses, mood, water, peeing, coffee, meals) as things happen, then sending each day's row to an Excel tracker.

**Live app:** https://sambett.github.io/mojo/

Mojo has no backend and no account. Everything you log stays on your phone, inside the app. Nothing is sent anywhere unless you share it yourself.

## Install it on your phone (Android)

1. Open https://sambett.github.io/mojo/ in **Chrome**.
2. Tap **⋮**, then **Install app** (or "Add to Home screen").
3. Mojo appears in your app drawer. It opens full screen and works offline.
4. On first launch, set your dose times, how late counts as late, your meal pills and your glass size.

## Daily use

| When | What |
|---|---|
| Going to bed | Today › Evening › **Going to bed now** (the last tap of the day). Mojo enters sleeping mode, so night wake-ups and pees go to the next morning's row. |
| Waking up | **I'm up** on the banner. Morning shows last night's bedtime to confirm or edit. |
| During the day | Quick bar: **Water +**, **Pee +**, **Coffee +**, **Note**. Each tap shows **Undo** for 4 seconds. Naps: Through the day › **Naps +**, then pick how long. |
| Doses | **Taken now** marks the time; Mojo marks it **Late** if it is more than your limit after the usual time. **Skip** marks it Missed or None due. |
| As it happens | Anxiety page: **panic attack**, **as-needed dose**, **exposure practice**. |
| Evening | Evening dose, **energy**, **anxiety (average and worst)**, a link to rate the mood, screen time, unusual day, period (optional), note, then **Going to bed now**. |
| Once a day (evening) | Mood page: **life chart** down 0–4 and up 0–4, irritability, sped-up items, unusual experiences, early signs, stress / win, daily rhythm. |
| Weekly / every 2 weeks | **Weekly check**: ASRM weekly; PHQ-9 and GAD-7 every 2 weeks (their questions cover 2 weeks). Today shows a reminder when one is due, and all of them in the 3 days before your next appointment. |
| Night | **Send today's row** › WhatsApp › your own chat. On the laptop, paste it into column A of the next empty row of the **Daily** sheet, then fill in the yes/no warning signs. |
| When reminded | **Back up** on Today › Google Drive (weekly by default, and before each appointment). |
| Any time | **Medications**: add each prescription as written (date, doctor, medication, mg each time, when). **Weight**: add readings with their date. |

A night belongs to the day you wake up, the same way as in the Excel tracker. Past days can be filled in with the calendar. Days filled in 2 or more days later are tagged `[recalled]` in Notes.

## Mood: a daily life chart

Since Dec 2026 the mood is rated **once a day, in the evening**, the way the NIMH life chart psychiatrists use works: **Down 0–4** and **Up 0–4** by how much it got in the way (0 none, 1 mild, 2 low-moderate, 3 high-moderate, 4 severe), with the meaning of each level shown under the buttons. The older "Mood now" check-ins (0–5) still show on every chart. For Excel, 0–4 becomes 0, 2, 3, 4, 5 on the old scale, so column B and the `[mixed: …]` note keep working.

## Mood: down and up, separately (older check-ins)

Depression ("down") and elevation ("up") are rated separately, 0 (none) to 5 (severe), because one −5..+5 number can't show a mixed state. The Excel **Mood** column (B, −5..+5) is still filled in: the stronger side of the day, signed (down 3 / up 1 → −3). When both are 2 or more, the day is a mixed day and Notes starts with `[mixed: down 3, up 2]`. Older days typed as −5..+5 keep working.

## Medications on the charts

The medication bars sit above the Mood chart (Charts) and the weight charts, with a dashed line at each prescription change, so a dose change lines up with what followed. Medications › **Side effects and why stopped** fills columns G and I of the Excel Prescriptions sheet.

## Research-based daily signals

Added after the research in the Project doc *Bipolar and anxiety tracking signals*:

- **Energy** (−3..+3) and **anxiety** (0..10) once a day, in the mood card.
- **My early signs** (Evening): a yes/no list you edit in Settings. The first four are the Excel warning signs and now fill columns **I–L** with `Y` / `N` (empty if not logged, so you can still fill them in Excel). Defaults also include three depression signs and an optional "spent more than usual"; add your own (up / down / either).
- **Stress or conflict** (none / some / a lot) fills column **P** (`Y` when some or a lot), and a separate **exciting win or big new project** yes/no, since the two point in opposite directions.
- **Walk** is a minute range; column **M** (Walk?) still gets `Y` / `N`. **Daylight** is typed as a number in minutes or hours (`30` min, `1.5` h, or None); column **O** (Daylight outdoors) gets hours, like sleep (30 min → 0.5).
- Every change silently records when it was made (`at`, in the restore column), for later analysis of logging times and gaps.

The CSV header and its 32 columns are unchanged.

## Colours and feel

- **The whole app takes Mo's colour** (Settings › You): Sage, Sky, Lilac, Clay or Sand, each with its own evening dark mode. All pass WCAG AA contrast. Mood colours (down blue, up warm, mixed terracotta) never change.
- **Fresh look:** Off / Every day / Every week: Mo changes colour by itself, starting from yours. Picking a colour turns it off.
- **Feedback:** buttons press in, a short vibration on tap (Settings › Vibrate on tap), a drawn check when a dose is taken, Mo nods at the top of Today when you log something, and the picked mood number shows its word (mild, strong...). All motion stops when the phone's "reduce motion" is on.
- **This week:** dots for the days logged Monday to Sunday. Nothing resets and nothing is "lost".
- **Tap areas** are at least 48 px.

## Shortcuts, missed days, lock and languages

- **Home-screen shortcuts:** long-press the Mojo icon for **Mood now**, **Water +** and **Took my dose**. "Took my dose" marks the dose not logged yet whose usual time is closest to now. If the shortcuts don't show, remove Mojo from the home screen and install it again (Android reads them at install).
- **Missed days:** Today asks "You haven't logged Tue and Wed. Fill them in now?" (Settings › How days are counted: 3, 7 or 14 days, or off). Days filled in from there are tagged `[recalled]`, and "Next missing day" walks you through the rest.
- **App lock:** Settings › App lock: a 4 to 6 digit PIN, optional fingerprint, and how soon it locks again (every time, 1, 5 or 15 min). The PIN is stored only on the phone, never in the CSV. Forgot the PIN: erase Mojo on the lock screen, then restore your Drive CSV. It's a screen lock, not encryption.
- **Languages:** Settings › Language: English, Français, تونسي (right to left). Only the screens change: statuses, the Excel row and the CSV stay in English. The questionnaires stay in their validated English wording.

## Excel compatibility

The row Mojo sends follows the **Daily** sheet of `simple_mood_tracker_v11.xlsx`, columns **A to AF**. Values are always in English (`Taken`, `Missed`, `All taken`...) so they match the Excel dropdowns. If decimals show as text or dates in Excel, switch Settings › *Your Excel writes decimals as* to 7,5 (comma).

## Welcome screen

- Every time you open Mojo, **Mo** (Mojo's companion) floats in and greets you for the time of day: *Good morning / Good afternoon / Good evening, Sam*, or *Hey Sam* late at night, with one calm line about today. **Open today** goes to Today.
- Coming back after a minute away shows it again and then returns you to the page you were on (a quick switch to WhatsApp and back doesn't).
- Mo's face follows the day: bright eyes by day, relaxed in the evening, asleep at night.
- Settings › **You**: your name, Mo's style (Headset, Antenna, Beanie, Shades, Orbit), Mo's colour (Sage, Sky, Lilac, Clay, Sand), or skip the welcome screen.

## Full-screen charts

- Tap **Open full screen** under any chart. Bars keep a fixed width, so months of data never squash: the chart opens at today and you **swipe right to go back in time**.
- **Week / Month / Year (weekly)** zoom. Year shows one bar per Monday-to-Sunday week (the average).
- Tap a bar to see its date and values. ✕ or the phone's back button closes it.
- Turn the phone sideways for a wider view (auto-rotate on), or tap the rotate button to force landscape in the installed app.

## Weight

- Tap a weight in the list to **edit** it (date, kg, note): **Save changes**, **Cancel**, or **Delete this weight**, which asks "Are you sure?" first. Deleting a prescription asks too.
- Tap the chart (or **Open full screen**) for the full-screen curve: **Month / 3 months / Year / All**, pinch with two fingers to zoom, swipe to move, tap a point for its date, change since the previous weight and note. The rotate button or turning the phone gives a wide view.

## Medications and weight

- **Prescriptions in, history out.** Enter each paper prescription; Mojo works out when every medication started, changed dose or schedule, and stopped (it stops when a later prescription no longer lists it). A prescription marked **Stopped all medication** starts a gap.
- **Doses:** type the mg taken each time and tick when (Morning, Noon, Evening, Night, before/after meals). The daily total is worked out (200 mg × Morning + Evening = 400 mg a day). A different dose morning and evening = add the medication twice.
- **History chart:** one bar per medication across the years, mg a day inside the bar, colour = did it help (one tap per medication).
- **Weight:** readings with dates, a chart, change since the previous and the first reading.
- Both can be sent to the Excel **Prescriptions** (A..J) and **Weight** (A..D) sheets, and both are included in the CSV backup.

## Backup and restore

- **Save backup (CSV):** one complete file with every day logged so far, one row per day, in the Excel column order. It opens in Excel. The newest file contains everything, so keep the latest one (on Google Drive). The header and the 32 columns are the same as before; mood check-ins live in the last column, and prescriptions, weights, side effects (`#mednotes`) and questionnaires (`#scale`) are extra rows at the bottom. Older backups still restore.
- **Reminders:** Today shows **Back up to Google Drive** when the last backup is older than your interval (Settings: 3, 7 or 14 days) and before your appointment.
- **Automatic copies:** Mojo saves a copy of everything on the phone each day and keeps 14 days (Settings › Automatic copies, tap one to go back). This undoes a wrong edit; it does not replace the Drive backup if the phone is lost.
- **Restore from CSV:** brings every day back into Mojo; Charts fill in again. Days in the file replace the same days in the app.

## What differs between bipolar and anxiety

From the research report in the Project (*What the bipolar and anxiety profiles should track*):

| | Bipolar | Anxiety |
|---|---|---|
| Core daily rating | Life chart down / up 0–4 (evening), energy −3..+3 | Anxiety average and worst 0–10 (evening) |
| Profile-specific daily items | Irritability 0–3; sped up (racing thoughts, talking, plans, restless, spending, risks) 0–3; unusual experiences yes/no; early signs; daily rhythm (first contact, start of the day, dinner) | Fear of another attack (panic); avoidance with what was avoided; safety behaviours; worry time and body symptoms (worry); social situations faced / avoided and going over it (social); how much it got in the way |
| As it happens | — | Panic attack (13 symptoms, out of the blue?, trigger, what you did), exposure practice (distress start / peak / end) |
| Medicines | Lithium body checks (thirst, tremor, stomach, unsteady 0–3) next to water and peeing; **Blood tests** page (level, hours after dose, next date) | As-needed doses with anxiety before and after (also on for bipolar) |
| Questionnaires | ASRM weekly, PHQ-9 and GAD-7 every 2 weeks | GAD-7 and PHQ-9 every 2 weeks |
| Charts | Life chart with medications and daily marks, energy, sped-up heatmap, early signs, daily rhythm, body checks, blood tests | Anxiety average → worst band with coffee / sleep / as-needed rows, panic attacks by time of day, as-needed doses, facing vs avoiding, body symptoms |

Settings › What Mojo is for › **Which kind of anxiety** (worry, panic, social) picks which anxiety items show. The charts show raw values only: no severity bands, cut-offs or warnings (EU MDR: a record-and-display tool).

**Summary chart** (top of Charts): smooth curves over a soft gradient in the app colour, one column per day. Tabs: Mood (mood line, down↔up band, energy), Anxiety (average line, band up to the worst moment, panic dots), Sleep (night sleep, with naps, your usual). Curves never overshoot the logged values and break on days not logged. Tap a day for its values.

## Profiles: bipolar, anxiety or both

Settings › **What Mojo is for** picks one or both. Everything on screen follows it:

| | Bipolar | Anxiety | Both |
|---|---|---|---|
| Menu page | Mood: check-ins (down / up), energy, early signs, stress, win | Anxiety: check-ins 0–10, panic attacks, avoided, worry time, stress | both pages |
| Quick bar | Water +, Pee +, Coffee +, Note | Coffee +, Panic, Note | all |
| Weekly questionnaires | ASRM, PHQ-9, GAD-7 | GAD-7, PHQ-9 | all three |
| Charts | mood, energy, early signs, stress and wins, sleep, doses, meals, water/pee, walk and daylight, coffee, screen, naps | anxiety (daily highest + panic dots), panic attacks (count, peak, length, symptoms, time of day, avoidance, worry), stress, sleep, doses, meals, walk and daylight, coffee, screen, naps | all |

A panic attack records its start time, peak (1–10, the only required field), how long it lasted, symptoms, where you were and whether you left. Severity words: 0 none, 1–3 mild, 4–6 moderate, 7–9 severe, 10 extreme.

**What to track** switches optional trackers on or off by hand (water and peeing, coffee, naps, walk, daylight, screen time, meals, weight). The rule lives in one place, `domain/profile.ts` (`isOn(settings, id)`); screens never check the profile directly.

Hiding something never deletes it. Older entries stay on the phone and in every backup, and come back if you switch the tracker on again.

## Meals and medicines

Settings › **Meals and medicines**: up to 5 meals and 10 doses, as two lists. Tap one to change it, or add your own: a name, then a time (shortcuts for morning, noon, afternoon, evening, or any time you type) or before / after one of your meals, and every day or only some days (Today then asks "… today?"). Today places each dose in Morning (before 11:00), Through the day (or next to its meal), or Evening (from 17:00).

The Excel row follows the time of day, so any schedule fills it: doses before 11:00 → Morning meds (G, U), 11:00–17:00 → Noon meds (AB, AC), from 17:00 → Evening meds (H, V), meal-tied doses → AD, the first two meals in your list → Q, R. With several doses in one part of the day, Excel gets the worst status (Missed, then Late, then Taken) and the first time.

Today only has Morning / Through the day / Evening. Mood and anxiety check-ins are on their own pages in the menu. Settings are folding cards, one file each.

## Data and backup

The backup is still one CSV with the same 32 Excel columns (A..AF) plus the "Mojo data (used by Restore)" column. New things (anxiety check-ins, panic attacks, avoided, worry time, your own doses and meals, the profile and schedule) go only in that last column, so the Excel row and older backups are unchanged. For an anxiety-only profile the mood-related Excel columns simply stay empty.

## Project structure

```
src/
  domain/        pure rules, no UI: profile + trackers, schedule (meals and doses), anxiety and panic, mood check-ins,
                 Excel row mapping (A..AF), CSV backup, durations, medication timeline, chart stats
  storage/       Repository interface + phone storage implementation (swap for a database later)
  state/         app state (React context): data, selected day, sheets, toast/undo
  platform/      share / download / copy through the phone's own menus
  ui/            reusable pieces: controls, DurationInput, bottom sheets (time picker, calendar, lists), drawer, quick bar
  features/      one folder per screen:
                   today/     TodayPage composes MorningBody, DayBody, EveningBody, MoodCard, DoseSlotRow, MealsBlock…
                   mood/      Mood page (energy, early signs)
                   anxiety/   AnxietyCard, Anxiety page, PanicForm
                   shared/    DayPicker, CheckInList, YesNo, StressField, AnxietyLevel
                   charts/    ChartsPage + one file per card in charts/cards/
                   settings/  ProfileSettings, ScheduleSettings, SignsSettings, …
                   scales, send, history, medications, weight, lock, backup
  theme/         colours (light + evening dark mode)
public/          manifest, service worker (offline), icons
tests/           Vitest: Excel row order, CSV round trip, profiles, schedule, anxiety, dose and night rules, medication timeline
.github/workflows/deploy.yml   test, build and publish to GitHub Pages on every push to main
```

Stack: React 18, TypeScript, Vite, Vitest. Data is stored under the browser storage key `mojo.v1`. It's the same key as the first single-file version, so earlier entries carry over.

## Development

```bash
npm install
npm run dev        # local server
npm test           # unit tests
npm run build      # production build into dist/
```

Every push to `main` runs the tests, builds the app and deploys it to GitHub Pages (Settings › Pages › Source: **GitHub Actions**). When you change files that the phone caches, bump `VERSION` in `public/sw.js` so installed apps pick up the update.

## Roadmap

- Android app with Capacitor: automatic screen time, steps, reliable reminders
- Database (Supabase) behind the same `Repository` interface, for phone and laptop sync
- Optional French screens (data stays in English)
- Analysis and personal models built on the logged data

Every feature is free, with no account.

Mojo is a personal tool to support conversations with a psychiatrist. It does not give medical advice.
