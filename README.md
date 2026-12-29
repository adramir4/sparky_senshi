# Sparky Senshi

A personal, privacy-first, zero-build **SparkyFitness** clone styled in the **Limitless Senshi** Dark Starlight (*Jujutsu Kaisen* × *Sailor Moon*) aesthetic (`#0B0D1F`, `#00D4FF`, `#8B5CF6`, `#FFD166`).

Runs 100% offline in any modern browser or installed on iOS/Android as a standalone PWA at **$0 hosting cost** — no Node.js, Docker, or PostgreSQL required.

## Core Modules

- **Today HQ (`dashboard.js`)** — Calorie & macro progress ring, protein/carbs/fat/fiber meters, quick check-in tiles (weight, sleep, steps, mood), water drops, intermittent fasting status, workout quick-launch, and daily medication adherence checklist.
- **Nutrition & Food Diary (`nutrition.js`)** — Breakfast/Lunch/Dinner/Snacks diary, 55+ built-in offline foods with macros & micronutrients (fiber, sugar, sodium, potassium, calcium, iron, vitamin C), optional online **OpenFoodFacts** name & barcode lookup, custom foods, smart offline text **Recipe Builder**, copy-yesterday, and hydration tracker.
- **Workouts & Active HUD (`workouts.js`)** — Active set/rep/weight/RPE session logger with automatic rest countdown timer & audio cues, automatic Epley 1RM Personal Record detection, custom routine builder, 35+ exercise library, **Tabata / EMOM / HIIT Interval HUD**, and workout history.
- **Health Hub (`health.js`)** —
  - *Vitals & Body*: Weight, body fat %, tape measurements, sleep tracker, daily steps, and mood/energy journal.
  - *Intermittent Fasting*: Live circular fasting clock (`14:10`, `16:8`, `18:6`, `20:4`, `24h`) with metabolic stage indicators and fast history.
  - *Medical & Labs*: Medication/supplement schedule with auto-decrementing stock alerts, blood work biomarkers plotted against standard reference ranges (`LOW` / `OPTIMAL` / `HIGH`), and vaccine/checkup history.
  - *Cycle Hub*: Private local-only menstrual flow & symptom logger, automatic phase calculation, predicted next period & fertile window, and interactive monthly calendar (toggleable in Settings).
- **Analytics & Trends (`analytics.js`)** — `7D`, `14D`, `30D`, and `90D` SVG charts for calories vs goal, body weight trend, protein consistency, workout volume, sleep hours, and estimated 1RM PR leaderboard.
- **AI Senshi Coach (`coach.js`)** — 100% offline deterministic smart insights + optional BYO API key chat supporting **Google Gemini**, **OpenAI**, or **Local Ollama / OpenAI-compatible** servers, with live context injection and 1-click meal log proposals.
- **Data Ownership (`store.js`)** — Full JSON Backup & Restore + Nutrition CSV export.

## Run Locally or Deploy ($0 Hosting)

- **Instant local preview**: open `index.html` directly, or run `python -m http.server 8080` inside `sparky-senshi/` and visit `http://localhost:8080`.
- **Deploy free**: push `sparky-senshi/` to **GitHub Pages**, **Netlify**, or **Cloudflare Pages** (no build command needed).
- **iPhone Safari PWA**: open the deployed URL → tap **Share** → **Add to Home Screen**.
