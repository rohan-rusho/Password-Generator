# Password Generator

A free, fast password generator that runs entirely in your browser. Pick a length, pick your character sets, and get a strong, random password in one click — nothing is sent anywhere and nothing is stored on any server.

**Try it live:** https://rohan-rusho.github.io/Password-Generator/

## Features

- **Length slider** — 4 to 64 characters, live-regenerates as you drag
- **Character-type toggles** — uppercase, lowercase, digits, symbols
- **Strength meter** — real entropy calculation (bits), with a plain-English label
- **Copy button** — one tap to the clipboard, with a fallback for older browsers
- **Regenerate** — a fresh password on every change or button press
- **Extras** — exclude look-alike characters (0 O 1 l I), memorable mode (letters & digits only), and a session-only history of your last 5 passwords

Passwords are generated with `crypto.getRandomValues()` (rejection sampling, so every character is equally likely) and each selected character set is guaranteed to appear at least once.

## Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Or just open `index.html` in a browser — there is no build step and no dependency beyond Google Fonts.

## Deploy

Static site — drop the folder on any static host (GitHub Pages, Netlify, Vercel) and it works.

## Tech

Plain HTML, CSS and JavaScript. Zero dependencies except Google Fonts.
