# Intentional ME

A private planner for goals, habits, money and days. *Become the best version of you.*

It is a static, installable web app: plain HTML, CSS and JavaScript, with no build step. Everything a user enters stays in their own browser; nothing is sent to a server.

## Run locally

Serve this folder with any web server (for example XAMPP, or `python -m http.server`) and open it in a browser.

## Deploy on Cloudflare Pages

Framework preset: None. Build command: leave empty. Build output directory: `/`.

## Where things are

- `js/data.js`: palettes, Bible verses, suggested habits, life areas and money categories
- `js/app.js`: the app
- `css/app.css`: styling
- `icons/`: logo and app icons
- `sw.js`: offline support. Raise the number in `CACHE` if you add or rename files.
- `_headers`: security headers for Cloudflare Pages
