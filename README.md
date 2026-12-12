# Ilm Portal

A free, no-account study tool for Arabic and Islamic studies. It is plain HTML, CSS and JavaScript with no build step. Progress is saved in each learner's own browser (localStorage) and can be exported and imported as a JSON file.

Version: see `APP_VERSION` in `data.js`.

## The daily routine (one source of truth)
`ROUTINE` in `data.js` defines the 35-minute day: Remember 5, Learn 8, Read and listen 8, Apply 9, Reflect 5. Every minute figure in the app is read from it. A tutor, human or AI, is optional and can lead the Learn block.

## Publish with GitHub Pages
1. Create a public repository and upload every file in this folder to the top level (the `tests/` folder is optional).
2. Repository Settings, Pages, deploy from the main branch, root folder.
3. After a minute the site appears at https://ilmportal.github.io/

When you change any shipped file, bump `APP_VERSION` in `data.js` and the cache name `V` in `sw.js` together. The tests check that they match.

## Tests
`node tests/regression.js` starts a local server and drives the portal in headless Chromium (needs Node and Playwright). It covers malformed imports, export and import round trips, merge rules, zero minutes, mastery gates, the tutor packet, permanent card ids, time displays, escaping of imported text, recovery, export recording, keyboard access, speech errors, storage failure, the service worker, phone-width overflow and external requests. It does not replace testing on real phones.

## Data and privacy
- No accounts, no analytics. Fonts and code are served from the site itself.
- Progress never leaves the device unless the learner copies or downloads it.
- Online device voices, the share sheet, pasted AI handoff packets and outbound links (for example Quran.com) can send text to other companies. The About page says so.

## Content notes
- Quran text: the Arabic of the six included surahs was compared by machine with the Quran.com Uthmani text and matched. Word meanings, transliteration and English lines were written by an AI and have not been reviewed.
- Study aid, not a religious authority. Nothing here has been reviewed by a qualified teacher, scholar or native speaker. See "Content review status" on the About page, and have the Arabic and Islamic content reviewed by qualified people before relying on it.
- License: not yet chosen. All rights reserved until the owner adds one.
