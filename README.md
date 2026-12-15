# Intentional ME

A private planner for goals, habits, money and days. *Become the best version of you.*

An installable web app in plain HTML, CSS and JavaScript, with no build step. It works offline and saves on the device. People who sign in with Google also have their planner saved to their account.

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

Set `BOOKING.url` in `js/data.js`. Also replace `CONTACT_EMAIL` in `privacy.html`.

## Where things are

- `js/data.js`: palettes, Bible verses, suggested habits, life areas and money categories
- `js/app.js`: the app
- `js/sync.js`: accounts, saving and merging between devices
- `functions/api/`: the server side (Cloudflare Pages Functions and D1)
- `css/app.css`: styling
- `icons/`: logo and app icons
- `sw.js`: offline support. Raise the number in `CACHE` if you add or rename files.
- `_headers`: security headers for Cloudflare Pages
