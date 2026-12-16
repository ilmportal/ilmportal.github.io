# Open Ilm

**Arabic & Islamic Studies.** *Knowledge begins with curiosity.*

Open Ilm (ʿilm, عِلْم, is Arabic for knowledge) was first called Ilm Portal; the web address and repository name still use the earlier name. It is a free, no-account study tool for Arabic and Islamic studies. It is plain HTML, CSS and JavaScript with no build step. Progress is saved in each learner's own browser (localStorage) and can be exported and imported as a JSON file.

Version: see `APP_VERSION` in `data.js`.

## Purpose and principles
The wording below is quoted from `CHARTER` in `data.js`, which is the single source. The About page, the Home page and the AI-tutor handoff packet read from it, and `tests/regression.js` (X16) checks that they and this README still agree. Change `CHARTER` first, then update this section.

> Open Ilm is a free, self-paced resource for learning Arabic and exploring Islam: its history, beliefs, practices and culture. It is for complete beginners, for people who grew up hearing Arabic at home, and for anyone who is curious, including people still working out what they believe. You don't need to hold any particular belief to learn here, whether or not you are considering conversion.
>
> Open Ilm is not a religious authority and does not try to persuade anyone. What you believe, and whether you believe, is your decision. For religious rulings and the interpretation of scripture, consult qualified scholars. For Arabic language and pronunciation, consult qualified Arabic teachers and fluent speakers.

Guiding principles: Curiosity without judgment · Knowledge without coercion · Disagreement without disrespect · Progress without pressure. Knowledge begins with curiosity. Free to learn. Free to explore. Free to think.

Rules for contributors:
- AI-assisted is a development method. Accuracy is the standard. Accountability is the obligation: say plainly where AI was used, and say what has and has not been reviewed.
- Do not state that content is reviewed, verified or balanced until qualified people have reviewed it. Update `CONTENT_STATUS` when that changes.
- Do not add analytics, accounts, sign-in fields or requests to other sites. The tests check this.
- Log every correction or change to content or wording in `CORRECTIONS` (newest first) when you bump `APP_VERSION`. The newest entry must match the version.
- Corrections are reported at https://github.com/ilmportal/ilmportal.github.io/issues and are checked before they are made.
- The Library has a "Stories and sources" page (`#stories`, data in `STORIES`). Every story says whether it is in the Quran or in later tradition, and every card says it has not been checked by a scholar or speaker until one has. Do not mark a card as checked unless someone actually checked it.
- Native speakers can check the words without an account on the "Check with a speaker" page (`#check`). Answers stay on their device until they press Send, and then arrive as a message. `node tools/parse-check.js < message.txt` reads one strictly and reports anything it cannot understand. Mark content as checked in `CONTENT_STATUS` only for words a speaker actually answered, and credit them as they chose.
- The Arabic tagline from the brand card is not shown until a fluent reader has checked it.

## The daily routine (one source of truth)
`ROUTINE` in `data.js` defines the 35-minute day: Remember 5, Learn 8, Read and listen 8, Apply 9, Reflect 5. Every minute figure in the app is read from it. A tutor, human or AI, is optional and can lead the Learn block.

## Publish with GitHub Pages
1. Create a public repository and upload every file in this folder to the top level (the `tests/` folder is optional).
2. Repository Settings, Pages, deploy from the main branch, root folder.
3. After a minute the site appears at https://ilmportal.github.io/

When you change any shipped file, bump `APP_VERSION` in `data.js` and the cache name `V` in `sw.js` together. The tests check that they match.

## Tests
`node tests/regression.js` starts a local server and drives the app in headless Chromium (needs Node and Playwright). It covers malformed imports, export and import round trips, merge rules, zero minutes, mastery gates, the tutor packet, permanent card ids, time displays, escaping of imported text, recovery, export recording, keyboard access, speech errors, storage failure, the service worker, phone-width overflow and external requests. It does not replace testing on real phones.

## Data and privacy
- No accounts, no analytics. Fonts and code are served from the site itself.
- Progress never leaves the device unless the learner copies or downloads it.
- Online device voices, the share sheet, pasted AI handoff packets and outbound links (for example Quran.com) can send text to other companies. The About page says so.

## Content notes
- Quran text: the Arabic of the six included surahs was compared by machine with the Quran.com Uthmani text and matched. Word meanings, transliteration and English lines were written by an AI and have not been reviewed.
- Study aid, not a religious authority. Nothing here has been reviewed by a qualified teacher, scholar or native speaker. See "Content review status" on the About page, and have the Arabic and Islamic content reviewed by qualified people before relying on it.
- License: not yet chosen. All rights reserved until the owner adds one.
