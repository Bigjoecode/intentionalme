# Intentional ME 2027

*Your personal companion for purposeful living.* A personal development and intentional living app for the whole of 2027: dream, plan, grow, reflect and track your progress.

An installable web app in plain HTML, CSS and JavaScript, with no build step. It works offline and saves on the device. People who sign in with Google also have their planner saved to their account.

## What's inside

Five tabs (Home, Vision, Goals, Planner and My Space) and 18 sections, grouped into five experiences:

- **Vision:** My Vision Board (pictures, words, downloadable PNG), My Goals, Boundaries & Priorities
- **Planning:** My 2027 Planner (year, month, week, seasons, important dates), Financial Goals (budget, savings target, expenses), Time Management (timetable, priorities, habit tracker), Monthly Reset, Idea Parking Lot
- **Growth:** My Spiritual Growth (Bible reading plans, prayer journal, prayer requests, gratitude, saved scriptures), Personal Growth (lessons, skills, challenges), Word of the Day, My Reading Corner
- **Living:** Daily Intentions, Health & Wellness (self-care, appointments, fitness goals), Daily Affirmations (with read-aloud)
- **Reflection:** My Journal (daily entry, mood, gratitude), My Progress (overview, reviews, printable monthly report and year-end review), My Achievements

Home is a dashboard of widgets you can add, remove, resize (small, medium, large) and drag into any order: today’s three, a quick to-do with natural-language dates ("call mum tomorrow !high #Family"), habits, today’s timeline, a focus timer, the 2027 countdown, water, Bible reading, goal rings, the vision board, a mini calendar, word, thought and verse of the day, affirmations, mood, a quick journal, money, self-care, achievements, the daily reminder, a habit heatmap and section shortcuts. Press **/** or **Ctrl+K** anywhere to search every page or add a to-do.

The look is dark and cinematic by default, with a light mode and six colour themes.

## Run locally

Serve this folder with any web server (for example XAMPP, or `python -m http.server`) and open it in a browser.

## Deploy on Cloudflare Pages

Framework preset: None. Build command: leave empty. Build output directory: `/`.

### Turning on accounts

In the Pages project settings, for Production:

1. Bind a D1 database with the variable name `DB`. Tables are created automatically.
2. Add `GOOGLE_CLIENT_ID` as a variable and `GOOGLE_CLIENT_SECRET` as an encrypted secret, from a Google "Web application" OAuth client whose redirect address is `https://YOUR-SITE/api/auth/callback`.
3. Redeploy.

Until all three exist, the app hides sign-in and works on-device only. Never commit the secret.

### Turning on booking

Set `BOOKING.url` in `js/data.js`.

## Where things are

- `js/data.js`: the edition year, colour themes, words of the day, thoughts, Bible verses and reading plans, affirmations, suggested habits, life areas and money categories
- `js/app.js`: the app (sections are listed in `SECTIONS`, home widgets in `WIDGETS` and `WBODY`, pages in `VIEW`, buttons in `ACT`)
- `js/sync.js`: accounts, saving and merging between devices
- `functions/api/`: the server side (Cloudflare Pages Functions and D1)
- `css/app.css`: styling, with dark (default) and light colour tokens at the top
- `fonts/`: Onest, used under the SIL Open Font License (`fonts/OFL.txt`)
- `icons/`: logo and app icons
- `sw.js`: offline support. Raise the number in `CACHE` if you add or rename files.
- `_headers`: security headers for Cloudflare Pages

Planners saved by the earlier version load unchanged; new sections start empty.
