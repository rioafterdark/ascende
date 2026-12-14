# ASCENDE

A workout app for iPhone (a PWA, a web app that installs to the home screen). The friend builds his own routines. Everything is stored on his phone, and the app works offline.

The app itself is in European Portuguese. These instructions are for you (Rui).

---

## 1. Put the app on GitHub Pages (about 5 min)

1. On github.com, create a new **public** repository, e.g. `ascende`.
2. Click **Add file › Upload files** and drag in **everything inside this folder**: `index.html`, `sw.js`, `manifest.webmanifest` and the `css/`, `js/`, `icons/` and `worker/` folders. `index.html` must be at the top level, not inside another folder. Commit.
3. Go to **Settings › Pages**. Under *Build and deployment*, choose **Deploy from a branch**, then **main** and **/ (root)**, and Save.
4. After a minute or two the app is live at `https://<your-user>.github.io/ascende/`.

## 2. Install it on your friend's iPhone

1. Open the link in **Safari** (not Chrome).
2. Tap **Share › Add to Home Screen › Add**.
3. From then on, he opens it from the icon. It runs full screen, works offline, and keeps his data.

## 3. Lock-screen rest notifications (one-time setup, about 10 min)

When the app is open, the end of a rest is always signalled with sound and a screen flash. For a notification **with the phone locked**, iPhone needs a server to send it. The `worker/` folder holds that server. It runs on Cloudflare for free, and **your friend doesn't install anything**.

1. Create a free account at **dash.cloudflare.com**.
2. Go to **Workers & Pages › Create application › Import a repository**, connect GitHub and choose the `ascende` repository.
3. In the setup screen:
   - **Project name:** `ascende-push`. It must be exactly this, because it matches `worker/wrangler.toml`.
   - **Root directory** (under advanced settings): `worker`
   - Leave the deploy command as `npx wrangler deploy`, then **Save and Deploy**.
4. When it finishes, copy the address it gives you (`https://ascende-push.<something>.workers.dev`). Opening it should show `ASCENDE push: ok`.
5. On the iPhone, **open the app from the home-screen icon**, then go to **⚙︎ Definições**. Paste the address into *Endereço do servidor*, tap **Ativar notificações** and allow.
6. Tap **Testar (5 s)** and lock the phone. The notification should arrive.

Requirements: iOS 16.4 or newer, mobile data or Wi-Fi at the gym, and the app opened from the home screen (not from Safari).

*Without Git:* if you have Node installed, you can instead run `npx wrangler deploy` from inside the `worker` folder and log in when it asks.

## 4. Updating the app

Edit or replace the files in the GitHub repository. On the iPhone, the update arrives the next time the app is opened. If something looks old, close the app and open it a second time.

## 5. Data and backups

- Data lives **only on that iPhone** (IndexedDB).
- **Removing the icon from the home screen deletes the data.** Export first.
- Go to **Definições › Exportar** and save the file to iCloud Drive. **Importar** restores it.

---

## What's in it

| Area | What it does |
|---|---|
| Routines | His own routines: sets, rep range, rest, target RIR/RPE, supersets, cardio blocks |
| Workout | Previous values per set, RIR or RPE per set (optional), automatic PRs with a power-up screen, rest timer (±15 s, skip) |
| Finish | Session effort 1–10, notes, XP earned |
| Cards (1080×1920) | Plain card with front/back muscle map. Photo card with live camera and 3 layouts (Completo, Canto, Só mapa). Saves to Photos via the share sheet |
| Cardio | Machines (treadmill, bike, rower…), outdoor, intervals (HIIT, Tabata), circuits (EMOM, AMRAP, For Time) with beeps. Time, km, pace, kcal, heart rate, incline/level |
| Analytics | Estimated 1RM, max weight and volume per exercise, records, weekly sets per muscle (heat map), 12-week consistency, monthly cardio |
| Body | Bodyweight with 7-day average, measurements with difference from the previous ones |
| Ascension | Power level, 8 levels (Base → Ultra Instinct) by XP, 24 achievements |
| Library | 251 strength exercises in PT-PT (≈70 % upper body) + 12 cardio, filters by muscle and equipment, favourites, his own exercises |

**Power level** = best estimated 1RM in 5 patterns (horizontal push, vertical push, pull, squat, hinge) ÷ bodyweight × 100. It needs his weight logged under Corpo.

**XP:** workout +40 · record +25 (max 5 per workout) · weekly target hit +60.
Levels unlock at 0, 300, 900, 2000, 3500, 5500, 8000 and 12000 XP.
