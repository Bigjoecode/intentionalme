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

### Turning on daily reminders

Reminders are real push notifications: they arrive at the chosen times even when the app is closed. Each device turns them on in **My settings → Daily reminders**; no sign-in is needed. On iPhone and iPad they work only once the app is added to the Home Screen (iOS 16.4 or later).

1. Make a key pair once: `node scripts/vapid-keys.mjs`. Keep the private key secret.
2. In the Cloudflare dashboard, open the Pages project → Settings → Variables and secrets. Add `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` (as secrets) for Production, then redeploy. The D1 binding `DB` must be set too.
3. Deploy the sender, a small Worker that runs every five minutes:
   ```
   cd workers/reminders
   npx wrangler deploy
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```
   `workers/reminders/wrangler.toml` points at the same D1 database as the site. Change `SITE_URL` there if the site moves to its own domain.

To try it on your computer, put the two keys in `.dev.vars` (ignored by git) and run `npx wrangler pages dev . --d1 DB=intentionalme-local`.

Until the keys are set, the settings page offers the calendar file instead.

## Where things are

- `js/data.js`: the edition year, colour themes, words of the day, thoughts, Bible verses and reading plans, affirmations, suggested habits, life areas and money categories
- `js/app.js`: the app (sections are listed in `SECTIONS`, home widgets in `WIDGETS` and `WBODY`, pages in `VIEW`, buttons in `ACT`)
- `js/sync.js`: accounts, saving and merging between devices
- `js/push.js`: turning daily reminders on and off on this device
- `functions/api/`: the server side (Cloudflare Pages Functions and D1)
- `lib/webpush.js`: sending push notifications, shared by the API and the reminder worker
- `workers/reminders/`: the Worker that sends reminders on time
- `scripts/vapid-keys.mjs`: makes the keys for reminders
- `css/app.css`: styling, with dark (default) and light colour tokens at the top
- `fonts/`: Onest, used under the SIL Open Font License (`fonts/OFL.txt`)
- `icons/`: logo and app icons
- `images/sections/`: one photo per section, 960×620 WebP. From Unsplash (via Picsum, Unsplash License) and StockSnap (CC0); no credit is required for either
- `sw.js`: offline support. When files change, raise the number in `CACHE` and the `?v=` number on the links in `index.html` together.
- `_headers`: security headers for Cloudflare Pages

Planners saved by the earlier version load unchanged; new sections start empty.

## Selling access codes

A planner of your own needs an access code (₦5,000). Planners made before codes existed keep working, and the sample is
always free. Buyers get a code like `IM27-XXXXX-XXXXX` by email, then choose **Sign in with my access code** in the app.
That makes an account for the code, so the planner saves online and opens on up to 5 devices. Codes bought in December
are for the next year; the same codes renew the planner each later year (see below).

- **Nestuge (automatic):** in Settings → Developer, add a webhook to `https://intentionalme.pages.dev/api/pay/nestuge` for
  `transaction.succeeded`. Set its secret as `NESTUGE_WEBHOOK_SECRET`, and the product's resource ID as `NESTUGE_PRODUCT`
  (without it, any Nestuge sale of ₦5,000 or more gets a code). Each payment gets one code, emailed straight away.
- **Selar (payment link):** set the product's "Redirect after payment" to `https://intentionalme.pages.dev/#paid=<CLAIM_TOKEN>`, and
  put the same link in the PDF buyers receive. Opening it makes that device's own code on screen, signs in with it and starts
  setup. One code per device; each connection can make 30 a day (mobile networks share addresses). The seller is
  emailed when someone is blocked, and at every 50 codes in a day. If the link leaks (far more "Payment link" codes than Selar
  sales on the seller page), set a new `CLAIM_TOKEN` and update Selar and the PDF.
- **Selar (by hand, as a backup):** Selar's Starter plan has no webhooks. When Selar emails you about a sale, open
  `/admin.html`, enter the buyer's email and the order number, and the code is made and emailed. The same order number never
  makes a second code. The page also lists every sale, and can resend or copy a code.
- **After payment** both products redirect to `https://intentionalme.pages.dev/#welcome`, which says the code is on its way and
  shows how to install the app. The link in the email (`/#code=...`) opens the app with the code filled in.
- **Lost codes:** "Email it to me again" in the app resends every code bought with that email (at most every 10 minutes).

Secrets (Cloudflare Pages → Settings → Variables and secrets, as encrypted values):

| Name | What it is |
| --- | --- |
| `RESEND_API_KEY` | sends code emails through Resend (a send-only key is enough) |
| `MAIL_FROM` | who emails come from, e.g. `Intentional ME <codes@yourdomain.com>`. Resend only emails buyers once that domain is verified at resend.com/domains; until then it can only email the Resend account's own address |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | optional: send through Gmail instead (or when Resend refuses), using a Google app password |
| `ADMIN_KEY` | the password for `/admin.html` |
| `CLAIM_TOKEN` | the secret part of the Selar payment link |
| `NESTUGE_WEBHOOK_SECRET`, `NESTUGE_PRODUCT` | from Nestuge, as above |

Replies to code emails go to hello.intentionalme@gmail.com (`REPLY_TO` changes it). Sales and codes are kept in the `orders` and `access_codes` tables.

## Renewing after the year

The planner covers one year (2027). From 1 January of a later year it asks for an access code for that year, with a
7-day grace period. Without a code, people can still read their planner and download a backup, but nothing new is saved.
Sample data is never locked.

1. Make codes: `node scripts/make-codes.mjs 200 2028`. This writes `codes/codes-2028-<batch>.txt` (one code per line,
   the only copy: keep it safe; `codes/` is not committed) and a `.sql` file with only the codes' hashes.
2. Load the hashes: from `workers/reminders`, run the `npx wrangler d1 execute ... --file` command the script prints.
3. Give them out yourself (for example as gifts); sales get codes automatically, as above.
4. Paste the two product links into `RENEW` in `js/data.js`. The price shown is set there too.

Each code works once: it belongs to the first Google account that uses it (or, signed out, the first device).
