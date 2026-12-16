/* Open Ilm regression tests.
   Run from the project folder:   node tests/regression.js
   Needs Node and Playwright (npm i playwright, then npx playwright install chromium; or any machine where require('playwright') works).
   The script starts its own tiny web server on a random local port, opens the portal in headless Chromium, and drives it the way a
   learner would (clicking, typing, pasting). It never contacts the internet. Exit code 0 means every test passed.
   Set RESULTS_OUT=/path/file.json to also save the results. Set ONLY=R1,R5 to run only some tests. */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const KEY = 'ilm-portal-share-v1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };

function serve() {
  return new Promise(res => {
    const srv = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('nf'); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
    }).listen(0, '127.0.0.1', () => res({ srv, base: 'http://127.0.0.1:' + srv.address().port + '/' }));
  });
}

/* ---------- helpers ---------- */
let browser, BASE;
const results = [];
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1000, height: 900 }, acceptDownloads: true, serviceWorkers: opts.sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  page.errs = []; page.reqs = [];
  page.on('pageerror', e => page.errs.push(String(e.message || e)));
  page.on('request', r => page.reqs.push(r.url()));
  page.on('dialog', d => d.accept());
  if (opts.init) await page.addInitScript(opts.init);
  await page.goto(BASE + 'index.html');
  if (opts.state !== undefined) await setState(page, opts.state);
  return page;
}
async function setState(page, obj) {
  await page.evaluate(([k, v]) => { localStorage.clear(); if (v !== null) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [KEY, obj]);
  await page.reload();
}
const getRaw = page => page.evaluate(k => localStorage.getItem(k), KEY);
const getState = async page => JSON.parse((await getRaw(page)) || '{}');
const go = async (page, h) => { await page.evaluate(h => { location.hash = '#' + h; }, h); await page.waitForTimeout(90); };
const today = page => page.evaluate(() => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); });
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number), x = new Date(y, m - 1, d + n), p = k => String(k).padStart(2, '0'); return x.getFullYear() + '-' + p(x.getMonth() + 1) + '-' + p(x.getDate()); };
const mainText = page => page.evaluate(() => document.querySelector('#main').innerText);
const noDirty = s => { const c = JSON.parse(JSON.stringify(s)); delete c.dirty; return c; };
async function importText(page, text, mode) {
  await go(page, 'backup');
  await page.fill('#imp', text);
  await page.click(mode === 'merge' ? '[data-a=imp-merge]' : '[data-a=imp-replace]');
  await page.waitForTimeout(100);
  return { msg: (await page.textContent('#impmsg')) || '', cls: (await page.getAttribute('#impmsg', 'class')) || '' };
}
const ALL_VIEWS = ['home', 'today', 'roadmap', 'alphabet', 'review', 'quiz', 'quran', 'compare', 'timeline', 'sunnishia', 'dearborn', 'journal', 'assess', 'sources', 'backup', 'voice', 'about', 'start', 'trace', 'texts', 'practice', 'library', 'plan', 'settings', 'check', 'stories'];

/* A valid saved state with something in every persistent collection. */
function rich() {
  return {
    v: 2, start: '2026-11-20',
    settings: { newPerDay: 10, src: 'both', skin: 'egypt', track: 'heritage', holdWords: false, rate: 0.9, voiceSet: true, voice: 'Test Voice' },
    log: { '2026-12-01': { tutor: 12, portal: 20, rev: 15, lesson: 3, conf: { islam: 4, script: 2, speak: 3 }, note: 'Hard: the letter ض' }, '2026-12-02': { tutor: 0, portal: 0, rev: 0 } },
    cards: {
      'l-alif': { ef: 2.6, int: 6, reps: 2, lapses: 1, due: '2027-01-20', first: '2026-11-21', last: '2026-12-14' },
      'l-ba': { ef: 2.3, int: 1, reps: 0, lapses: 2, due: '2026-12-15', first: '2026-11-22', last: '2026-12-14' },
      'v007': { ef: 2.5, int: 21, reps: 4, lapses: 0, due: '2027-02-01', first: '2026-11-25', last: '2026-12-10' },
      'Cabc12': { ef: 2.5, int: 3, reps: 2, lapses: 0, due: '2026-12-30', first: '2026-12-01', last: '2026-12-02' }
    },
    newCount: { '2026-12-01': 8 },
    quiz: [{ k: 'letters', s: 9, n: 10, ts: '2026-12-01' }, { k: 'evidence', s: 7, n: 10, ts: '2026-12-02' }],
    cando: { 'm0-0': true, 'm0-1': true, 'm1-3': true },
    imm: { mosque: { done: true, ver: '2026-12-03', note: 'Visited on a Friday' } },
    journal: [{ d: '2026-12-03', p: 'What surprised you?', t: 'Entry text', c: 7, r: 6, q: 3, g: 'Question' }],
    lessons: [{ n: 3, topics: 'letters and greetings', d: '2026-12-01' }],
    letters: { 'ا': { rec: true, wrote: 4, last: 'good' }, 'ب': { rec: false, wrote: 1, last: 'redo' } },
    custom: [{ id: 'Cabc12', ar: 'سَلَام', tr: 'salām', en: 'peace', reg: 'Custom', note: 'a note' }],
    trace: { 'ا': { n: 3, best: 80 } },
    texts: { notes: { tx1: 'note one' }, qa: { tx1: 'answer one' }, custom: [{ id: 'tx1', who: 'Speaker', ar: 'مرحبا', en: 'hello', w: [['مرحبا', 'marhaba', 'hello', 'sure']], read: 'my reading', q: 'a question' }] },
    lastExport: '2026-12-04', dirty: 0
  };
}
const COLLECTIONS = ['log', 'cards', 'newCount', 'quiz', 'cando', 'imm', 'journal', 'lessons', 'letters', 'custom', 'trace'];

async function test(name, fn) {
  if (process.env.ONLY && !process.env.ONLY.split(',').some(p => name.startsWith(p + ' '))) return;
  const t0 = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); console.log('PASS  ' + name); }
  catch (e) { results.push({ name, ok: false, ms: Date.now() - t0, err: String(e && e.message || e).split('\n').slice(0, 6).join(' | ') }); console.log('FAIL  ' + name + '\n      ' + String(e && e.message || e).split('\n').slice(0, 6).join('\n      ')); }
}
const noPageErrors = (page, where) => assert.deepStrictEqual(page.errs, [], 'JavaScript errors on ' + where + ': ' + page.errs.join('; '));

/* ====================================================================== */
async function main() {
  const { srv, base } = await serve(); BASE = base;
  browser = await chromium.launch();

  /* ---------------- The eight required tests ---------------- */
  await test('R1 malformed imports cannot damage existing progress', async () => {
    const seed = rich(); const page = await newPage({ state: seed });
    const before = await getRaw(page);
    const bad = [
      ['{"v":1,"cards":null}', 'cards null (the reported crash)'],
      ['{"v":2}', 'no cards'],
      ['[]', 'array'], ['null', 'null'], ['"text"', 'string'], ['42', 'number'],
      ['{"v":2,"cards":', 'truncated JSON'], ['not json at all', 'not JSON'],
      ['{"v":3,"cards":{}}', 'unknown version'],
      ['{"cards":{}}', 'no version'],
      ['{"v":2,"cards":[]}', 'cards is an array'],
      ['{"v":2,"cards":{"l-alif":{"due":"banana"}}}', 'card with bad date'],
      ['{"v":2,"cards":{"l-alif":{"due":"2026-02-30"}}}', 'card with impossible date'],
      ['{"v":2,"cards":{"l-alif":5}}', 'card is a number'],
      ['{"v":2,"cards":{"__proto__":{"due":"2026-01-01"}}}', 'prototype key'],
      ['{"v":2,"cards":{},"log":[]}', 'log is an array'],
      ['{"v":2,"cards":{},"log":{"2026-12-01":{"tutor":5},"oops":{}}}', 'one bad log record among good ones'],
      ['{"v":2,"cards":{},"quiz":"x"}', 'quiz is a string'],
      ['{"v":2,"cards":{},"quiz":[{"k":"letters","s":"a","n":10,"ts":"2026-12-01"}]}', 'quiz result with bad score'],
      ['{"v":2,"cards":{},"cando":{"hello":true}}', 'bad can-do key'],
      ['{"v":2,"cards":{},"journal":[{"d":"2026-12-01"}]}', 'journal entry with no text'],
      ['{"v":2,"cards":{},"settings":5}', 'settings is a number'],
      ['{"v":2,"cards":{},"start":"yesterday"}', 'bad start date'],
      ['{"v":2,"cards":{},"custom":[{"id":"bad id","ar":"x","en":"y"}]}', 'custom card with bad id'],
      ['x'.repeat(4000001), 'over 4 MB']
    ];
    for (const mode of ['replace', 'merge']) {
      for (const [txt, label] of bad) {
        const r = await importText(page, txt, mode);
        assert(/err-msg/.test(r.cls), `${mode}: "${label}" was not reported as an error (msg="${r.msg.slice(0, 80)}")`);
        assert(/Nothing was changed/i.test(r.msg), `${mode}: "${label}" did not say nothing was changed (msg="${r.msg.slice(0, 80)}")`);
        assert.strictEqual(await getRaw(page), before, `${mode}: "${label}" changed the saved progress`);
        const prev = await page.evaluate(k => localStorage.getItem(k + '-previous'), KEY);
        assert.strictEqual(prev, null, `${mode}: "${label}" created a recovery copy although nothing was imported`);
      }
    }
    // the page is still alive and the data is still the data
    await go(page, 'today');
    assert((await mainText(page)).length > 200);
    noPageErrors(page, 'malformed imports');
    // a damaged saved file at load time is kept, not erased
    for (const raw of ['{"v":1,"cards":null}', '{"v":2,"cards":{"l-alif":{"due":"nope"}}', 'garbage']) {
      const p2 = await newPage({ state: raw });
      const dmg = await p2.evaluate(k => localStorage.getItem(k + '-damaged'), KEY);
      assert.strictEqual(dmg, raw, 'the unreadable saved data was not kept as a recoverable copy: ' + raw.slice(0, 30));
      assert(await p2.isVisible('#storebar'), 'no visible warning for unreadable saved data');
      assert(/could not be read/i.test(await p2.textContent('#storebar')));
      noPageErrors(p2, 'unreadable saved data');
      await p2.context().close();
    }
    // one bad record in an otherwise good saved file: good records kept, original kept
    const mixed = rich(); mixed.cards['l-tha'] = { due: 'nope' }; const rawMixed = JSON.stringify(mixed);
    const p3 = await newPage({ state: rawMixed });
    const s3 = await getState(p3);
    assert(s3.cards['l-alif'] && s3.cards['v007'], 'good records were lost while repairing');
    assert(!s3.cards['l-tha'], 'the bad record was not left out');
    assert.strictEqual(await p3.evaluate(k => localStorage.getItem(k + '-damaged'), KEY), rawMixed, 'original not kept');
    assert(/left out/i.test(await p3.textContent('#storebar')));
    await p3.context().close(); await page.context().close();
  });

  await test('R2 export then import preserves all persistent learner data', async () => {
    const page = await newPage({ state: rich() });
    await go(page, 'backup');
    const exported0 = JSON.parse(await page.inputValue('#exp'));
    const original = noDirty(exported0); for (const k of ['app', 'schema', 'appVersion', 'exportedAt']) delete original[k];
    assert.deepStrictEqual(original, noDirty(rich()), 'loading a valid saved file changed or dropped something');
    for (const k of COLLECTIONS) assert(Object.keys(original[k]).length > 0, 'test seed has nothing in ' + k);
    for (const k of ['notes', 'qa', 'custom']) assert(Object.keys(original.texts[k]).length > 0, 'test seed has nothing in texts.' + k);
    const exported = exported0;
    for (const k of Object.keys(original)) if (k !== 'dirty') assert(k in exported, 'export is missing "' + k + '"');
    assert.strictEqual(exported.app, 'ilm-portal'); assert.strictEqual(exported.schema, 2);
    // a second, empty browser
    const blank = await newPage();
    const r = await importText(blank, JSON.stringify(exported), 'replace');
    assert(/ok-msg/.test(r.cls), 'import failed: ' + r.msg);
    assert.deepStrictEqual(noDirty(await getState(blank)), original, 'imported state differs from the exported state');
    // and it survives a reload
    await blank.reload();
    assert.deepStrictEqual(noDirty(await getState(blank)), original, 'state changed after reload');
    // the same through the Download path
    await go(page, 'backup');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=exp-dl]')]);
    const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    const b2 = await newPage();
    const r2 = await importText(b2, JSON.stringify(file), 'replace');
    assert(/ok-msg/.test(r2.cls), 'file import failed: ' + r2.msg);
    const got = noDirty(await getState(b2)); delete got.lastExport; const exp = noDirty(original); delete exp.lastExport;
    assert.deepStrictEqual(got, exp, 'downloaded file did not restore the same data');
    noPageErrors(blank, 'round trip'); await page.context().close(); await blank.context().close(); await b2.context().close();
  });

  await test('R3 merge preserves distinct records and resolves documented conflicts', async () => {
    const A = {
      v: 2, start: '2026-11-01', settings: { newPerDay: 8, src: 'both', skin: 'islam', track: 'beginner' },
      log: { '2026-12-01': { tutor: 10, portal: 5, rev: 3 }, '2026-12-02': { tutor: 0, portal: 30, rev: 0, note: 'A note' } },
      cards: {
        'l-alif': { ef: 2.5, int: 6, reps: 2, lapses: 0, due: '2026-12-20', last: '2026-12-10' },
        'l-ba': { ef: 2.5, int: 3, reps: 2, lapses: 0, due: '2026-12-20', last: '2026-12-10' },
        'l-ta': { ef: 2.5, int: 20, reps: 5, lapses: 0, due: '2027-01-01', last: '2026-12-12' },
        'l-tha': { ef: 2.5, int: 3, reps: 1, lapses: 0, due: '2026-12-15', last: '2026-12-12' }
      },
      newCount: { '2026-12-01': 4 },
      quiz: [{ k: 'letters', s: 5, n: 10, ts: '2026-12-01' }],
      cando: { 'm0-0': true }, imm: { mosque: { done: false, ver: '2026-12-01', note: '' } },
      journal: [{ d: '2026-12-01', p: 'p', t: 'Entry A', c: 5, r: 5, q: 0, g: 'Question' }],
      lessons: [{ n: 1, topics: 'a', d: '2026-12-01' }],
      letters: { 'ا': { rec: true, wrote: 2 } },
      custom: [{ id: 'Ca1', ar: 'كتاب', tr: 'kitab', en: 'book', reg: 'Custom', note: '' }],
      trace: { 'ا': { n: 2, best: 50 } },
      texts: { notes: { t1: 'A note' }, qa: {}, custom: [] }, lastExport: '2026-12-05', dirty: 0
    };
    const B = {
      v: 2, start: '2026-10-01', settings: { newPerDay: 20, src: 'letters', skin: 'egypt', track: 'heritage' },
      log: { '2026-12-01': { tutor: 4, portal: 25, rev: 1, lesson: 2, conf: { islam: 4, script: 4, speak: 4 } }, '2026-12-03': { tutor: 7, portal: 7, rev: 7 } },
      cards: {
        'l-alif': { ef: 2.6, int: 15, reps: 3, lapses: 0, due: '2027-01-01', last: '2026-12-11' },
        'l-ba': { ef: 2.5, int: 1, reps: 1, lapses: 1, due: '2026-12-01', last: '2026-12-01' },
        'l-ta': { ef: 2.5, int: 3, reps: 3, lapses: 0, due: '2026-12-15', last: '2026-12-12' },
        'l-tha': { ef: 2.5, int: 6, reps: 2, lapses: 0, due: '2026-12-18', last: '2026-12-12' },
        'l-jim': { ef: 2.5, int: 1, reps: 1, lapses: 0, due: '2026-12-13', last: '2026-12-12' }
      },
      newCount: { '2026-12-01': 8, '2026-12-03': 2 },
      quiz: [{ k: 'letters', s: 5, n: 10, ts: '2026-12-01' }, { k: 'evidence', s: 8, n: 10, ts: '2026-12-02' }],
      cando: { 'm0-0': true, 'm0-1': true }, imm: { mosque: { done: true, ver: '2026-12-03', note: 'B note' }, museum: { done: true, ver: '', note: '' } },
      journal: [{ d: '2026-12-01', p: 'p', t: 'Entry A', c: 5, r: 5, q: 0, g: 'Question' }, { d: '2026-12-04', p: 'p', t: 'Entry B', c: 6, r: 6, q: 1, g: 'Question' }],
      lessons: [{ n: 1, topics: 'a', d: '2026-12-01' }, { n: 2, topics: 'b', d: '2026-12-03' }],
      letters: { 'ا': { rec: false, wrote: 5, last: 'good' }, 'ب': { rec: true, wrote: 1 } },
      custom: [{ id: 'Cb9', ar: 'كتاب', tr: 'kitab', en: 'book', reg: 'Custom', note: '' }, { id: 'Cb2', ar: 'بيت', tr: 'bayt', en: 'house', reg: 'Custom', note: '' }],
      trace: { 'ا': { n: 1, best: 90 }, 'ب': { n: 4, best: 60 } },
      texts: { notes: { t1: 'B note', t2: 'B2' }, qa: { t2: 'qa B' }, custom: [{ id: 'txB', who: 'S', ar: 'نعم', en: 'yes', w: [], read: 'r', q: 'q' }] }, lastExport: '2026-12-09', dirty: 0
    };
    const page = await newPage({ state: A });
    const r = await importText(page, JSON.stringify(B), 'merge');
    assert(/ok-msg/.test(r.cls), 'merge failed: ' + r.msg);
    const s = await getState(page);
    // untouched device settings
    assert.strictEqual(s.settings.skin, 'islam'); assert.strictEqual(s.settings.track, 'beginner'); assert.strictEqual(s.start, '2026-11-01'); assert.strictEqual(s.lastExport, '2026-12-05');
    // cards: newer review wins; tie goes to more reps; distinct cards from both sides kept
    assert.strictEqual(s.cards['l-alif'].last, '2026-12-11', 'newer B card (alif) should win');   // A last 12-10, B last 12-11
    assert.strictEqual(s.cards['l-alif'].reps, 3);
    assert.strictEqual(s.cards['l-ba'].last, '2026-12-10', 'older B card (ba) must not overwrite A');
    assert.strictEqual(s.cards['l-ta'].reps, 5, 'same-day tie: A has more reps and should stay');
    assert.strictEqual(s.cards['l-tha'].reps, 2, 'same-day tie: B has more reps and should win');
    assert(s.cards['l-jim'], 'card only in B was lost');
    assert.strictEqual(Object.keys(s.cards).length, 5);
    // logs: larger value of each minutes field; distinct days kept; lesson/conf/note filled when missing
    assert.deepStrictEqual([s.log['2026-12-01'].tutor, s.log['2026-12-01'].portal, s.log['2026-12-01'].rev], [10, 25, 3]);
    assert.strictEqual(s.log['2026-12-01'].lesson, 2); assert.deepStrictEqual(s.log['2026-12-01'].conf, { islam: 4, script: 4, speak: 4 });
    assert.strictEqual(s.log['2026-12-02'].note, 'A note'); assert.strictEqual(s.log['2026-12-02'].portal, 30);
    assert.deepStrictEqual(s.log['2026-12-03'], { tutor: 7, portal: 7, rev: 7 });
    // counts and sets
    assert.strictEqual(s.newCount['2026-12-01'], 8); assert.strictEqual(s.newCount['2026-12-03'], 2);
    assert.strictEqual(s.quiz.length, 2, 'duplicate quiz result should not be added twice, distinct one should');
    assert.deepStrictEqual(Object.keys(s.cando).sort(), ['m0-0', 'm0-1']);
    assert.strictEqual(s.imm.mosque.done, true); assert.strictEqual(s.imm.mosque.ver, '2026-12-03'); assert.strictEqual(s.imm.mosque.note, 'B note'); assert(s.imm.museum);
    assert.strictEqual(s.journal.length, 2); assert.strictEqual(s.lessons.length, 2);
    assert.strictEqual(s.letters['ا'].rec, true); assert.strictEqual(s.letters['ا'].wrote, 5); assert.strictEqual(s.letters['ب'].rec, true);
    assert.strictEqual(s.custom.length, 2, 'a custom card with the same Arabic and English should not be duplicated'); assert(s.custom.some(c => c.id === 'Cb2'));
    assert.deepStrictEqual(s.trace['ا'], { n: 2, best: 90 }); assert(s.trace['ب']);
    assert.strictEqual(s.texts.notes.t1, 'A note'); assert.strictEqual(s.texts.notes.t2, 'B2'); assert.strictEqual(s.texts.qa.t2, 'qa B'); assert.strictEqual(s.texts.custom.length, 1);
    // merging the same file again changes nothing (idempotent)
    const after1 = noDirty(s);
    const r2 = await importText(page, JSON.stringify(B), 'merge');
    assert(/ok-msg/.test(r2.cls));
    assert.deepStrictEqual(noDirty(await getState(page)), after1, 'merging the same data twice changed the result');
    // and the recovery copy holds the pre-merge data
    const prev = JSON.parse(await page.evaluate(k => localStorage.getItem(k + '-previous'), KEY));
    assert(prev && prev.data && prev.data.cards, 'no recovery copy after merge');
    noPageErrors(page, 'merge'); await page.context().close();
  });

  await test('R4 zero logged minutes remain zero after rendering and reloading', async () => {
    const page = await newPage({ state: null });
    const t = await today(page);
    await go(page, 'today');
    assert.strictEqual(await page.inputValue('#lg-portal'), '0', 'portal minutes did not default to 0');
    assert.strictEqual(await page.inputValue('#lg-tutor'), '0', 'tutor minutes did not default to 0');
    for (const v of ['home', 'review', 'assess', 'backup', 'today']) await go(page, v);
    assert.strictEqual(((await getState(page)).log || {})[t], undefined, 'merely viewing pages created a log entry');
    // save explicit zeros
    await page.click('[data-a=log-save]'); await page.waitForTimeout(60);
    let s = await getState(page);
    assert.strictEqual(s.log[t].portal, 0); assert.strictEqual(s.log[t].tutor, 0);
    await page.reload(); await go(page, 'today');
    assert.strictEqual(await page.inputValue('#lg-portal'), '0'); assert.strictEqual(await page.inputValue('#lg-tutor'), '0');
    assert(/Nothing logged/i.test(await page.textContent('#lg-status')), 'status should say nothing logged');
    // explicit zero beside a non-zero value must stay zero
    await page.fill('#lg-tutor', '20'); await page.fill('#lg-portal', '0'); await page.click('[data-a=log-save]'); await page.waitForTimeout(60);
    await page.reload(); await go(page, 'today');
    assert.strictEqual(await page.inputValue('#lg-portal'), '0', 'explicit zero portal minutes came back as something else');
    assert.strictEqual(await page.inputValue('#lg-tutor'), '20');
    // the other order
    await page.fill('#lg-tutor', '0'); await page.fill('#lg-portal', '12'); await page.click('[data-a=log-save]'); await page.waitForTimeout(60);
    await page.reload(); await go(page, 'today');
    assert.strictEqual(await page.inputValue('#lg-tutor'), '0', 'explicit zero tutor minutes came back as something else'); assert.strictEqual(await page.inputValue('#lg-portal'), '12');
    // zero survives export and import
    await page.fill('#lg-portal', '0'); await page.fill('#lg-tutor', '0'); await page.click('[data-a=log-save]'); await page.waitForTimeout(60);
    await go(page, 'backup'); const exp = await page.inputValue('#exp');
    const p2 = await newPage(); await importText(p2, exp, 'replace'); await go(p2, 'today');
    assert.strictEqual(await p2.inputValue('#lg-portal'), '0'); assert.strictEqual(await p2.inputValue('#lg-tutor'), '0');
    // a state saved with explicit zeros on a past day also reads as zero
    const old = rich(); old.log[t] = { tutor: 0, portal: 0, rev: 0 }; const p3 = await newPage({ state: old }); await go(p3, 'today');
    assert.strictEqual(await p3.inputValue('#lg-portal'), '0'); assert.strictEqual(await p3.inputValue('#lg-tutor'), '0');
    // the old default must not reappear anywhere in the log form
    const body = await mainText(p3); assert(!/Logged 35 min/.test(body));
    noPageErrors(page, 'zero minutes'); for (const p of [page, p2, p3]) await p.context().close();
  });

  await test('R5 four completed can-do statements without a quiz do not pass a gate', async () => {
    const page = await newPage({ state: null });
    const req = await page.evaluate(() => GATES[0].req);
    assert(req.length >= 1, 'month 1 has no required assessments');
    await go(page, 'assess');
    for (let j = 0; j < 4; j++) await page.check(`#cd-0-${j}`);
    await page.waitForTimeout(60);
    let tag = (await page.textContent('#gate-tag')).trim();
    assert(!/passed/i.test(tag), 'gate passed with four can-do ticks and no quiz: "' + tag + '"');
    assert(/not taken yet/i.test(await page.textContent('#gate-req')));
    // workMonth is inside the app closure, so check the visible effect on the Today page instead
    await go(page, 'today');
    assert(/Gate for month 1:/i.test(await mainText(page)), 'Today moved past month 1 although its gate was not passed');
    // all five ticks, still no quiz
    await go(page, 'assess'); await page.check('#cd-0-4'); await page.waitForTimeout(60);
    assert(!/passed/i.test(await page.textContent('#gate-tag')), 'gate passed with five ticks and no quiz');
    // a failing attempt at every required quiz still does not pass
    const t = await today(page);
    let s = await getState(page);
    s.quiz = req.map(k => ({ k, s: 5, n: 10, ts: t })); await setState(page, s); await go(page, 'assess');
    assert(!/passed/i.test(await page.textContent('#gate-tag')), 'gate passed with 50% quiz scores');
    // one pass but another required quiz missing/failing -> still not passed (only if month 1 needs two)
    if (req.length > 1) {
      s.quiz = [{ k: req[0], s: 9, n: 10, ts: t }, { k: req[1], s: 5, n: 10, ts: t }]; await setState(page, s); await go(page, 'assess');
      assert(!/passed/i.test(await page.textContent('#gate-tag')), 'gate passed with only one of the required quizzes passed');
    }
    // all required quizzes at 80% or more and four ticks -> passes, and the working month moves on
    s.quiz = req.map(k => ({ k, s: 8, n: 10, ts: t })); await setState(page, s); await go(page, 'assess');
    assert(/Month 2:/.test(await page.textContent('#main')), 'the working month did not advance after month 1 passed');
    await page.click('[data-a=as-month][data-m="0"]'); await page.waitForTimeout(60);
    assert(/passed/i.test(await page.textContent('#gate-tag')), 'gate did not pass with 4+ ticks and all quizzes at 80%');
    // only the LATEST attempt counts: a later failing retake un-passes it
    s.quiz.push({ k: req[0], s: 3, n: 10, ts: addDays(t, 0) }); await setState(page, s); await go(page, 'assess');
    assert(/Month 1:/.test(await page.textContent('#main')), 'the working month did not fall back after a failing retake');
    assert(!/passed/i.test(await page.textContent('#gate-tag')), 'a failing latest attempt did not override an earlier pass');
    // three ticks with perfect quizzes does not pass either
    s = await getState(page); s.quiz = req.map(k => ({ k, s: 10, n: 10, ts: t })); delete s.cando['m0-3']; delete s.cando['m0-4']; await setState(page, s); await go(page, 'assess');
    assert(!/passed/i.test(await page.textContent('#gate-tag')), 'gate passed with only 3 ticks');
    // the mastery month does not advance on elapsed time alone: start date a year ago
    s = await getState(page); s.start = addDays(t, -200); s.quiz = []; s.cando = {}; await setState(page, s); await go(page, 'today');
    const txt = await mainText(page);
    assert(/calendar|ahead of your gates|Stay on month 1/i.test(txt), 'Today does not distinguish calendar time from mastery');
    assert(/Stay on month 1/i.test(txt), 'Today advanced past month 1 on calendar time alone');
    noPageErrors(page, 'gates'); await page.context().close();
  });

  await test('R6 a heritage learner is not described as an absolute beginner in the tutor packet', async () => {
    const seed = rich(); seed.settings.track = 'heritage';
    const page = await newPage({ state: seed }); await go(page, 'backup');
    const pk = await page.inputValue('#hand');
    assert(/Heritage learner/i.test(pk), 'packet does not name the heritage track');
    assert(/NOT an absolute beginner/.test(pk), 'packet does not say the learner is not an absolute beginner');
    assert(!/(?<!NOT an )absolute beginner/i.test(pk), 'packet calls a heritage learner an absolute beginner somewhere');
    assert(!/complete beginner|zero Arabic|no Arabic|starting from zero/i.test(pk), 'packet implies the learner knows no Arabic');
    assert(/DAILY ROUTINE \(35 min\)/.test(pk), 'packet does not carry the routine');
    // switching the track in Settings changes the packet
    await page.selectOption('#trk', 'beginner'); await page.waitForTimeout(80);
    const pk2 = await page.inputValue('#hand');
    assert(/Beginner/i.test(pk2) && !/NOT an absolute beginner/.test(pk2), 'beginner packet still carries heritage wording');
    assert(/absolute beginner|beginner/i.test(pk2));
    await page.selectOption('#trk', 'heritage'); await page.waitForTimeout(80);
    assert(/NOT an absolute beginner/.test(await page.inputValue('#hand')), 'packet did not follow the switch back to heritage');
    // the packet does not assume a religious background
    assert(!/learner is (a )?(non-?Muslim|Muslim|Christian)/i.test(pk), 'packet assumes a religion');
    assert(/religious background is not assumed/i.test(pk));
    noPageErrors(page, 'handoff'); await page.context().close();
  });

  await test('R7 reordering vocabulary does not change the meaning of existing review records', async () => {
    const t0 = new Date(); const pad = n => String(n).padStart(2, '0'); const t = `${t0.getFullYear()}-${pad(t0.getMonth() + 1)}-${pad(t0.getDate())}`;
    const seed = { v: 2, start: '2026-11-20', settings: { newPerDay: 4, src: 'vocab', skin: 'manuscript', track: 'heritage' }, cards: { 'v007': { ef: 2.5, int: 3, reps: 3, lapses: 0, due: '2026-01-01', first: '2026-01-01', last: '2026-01-01' } } };
    const page = await newPage({ state: seed });
    const front = async () => { await go(page, 'review'); await page.click('[data-a=rev-start]'); await page.waitForTimeout(60); return (await page.textContent('.fc .ar')).replace(/[ً-ٰٟ]/g, ''); };
    const first = await front();
    assert.strictEqual(first, 'باب', 'v007 should be the word door before any reordering');
    await page.click('[data-a=rev-end]');
    // reorder the starter list in the running page, add a new word at the front
    await page.evaluate(() => { VOCAB.reverse(); VOCAB.unshift(['زَيْد', 'zayd', 'test word', 'MSA', '', 'v999']); VOCAB.splice(7, 0, VOCAB.shift()); });
    const second = await front();
    assert.strictEqual(second, 'باب', 'after reordering, the existing record for v007 now shows a different word: ' + second);
    // rating it must update the same permanent id
    await page.click('[data-a=rev-show]'); await page.click('[data-a=rev-rate][data-q="2"]'); await page.waitForTimeout(60);
    const s = await getState(page);
    assert(s.cards['v007'] && s.cards['v007'].last === t, 'the review was recorded on a different card id');
    // permanent ids exist, are unique, are not positions
    const ids = await page.evaluate(() => [...LETTERS.map(l => l[6]), ...VOCAB.map(v => v[5])].filter(Boolean));
    assert.strictEqual(new Set(ids).size, ids.length, 'duplicate permanent ids'); assert(ids.every(i => /^(l-[a-z]+|v\d{3})$/.test(i)), 'an id is not in the permanent format');
    // legacy position-based progress (older exports) is migrated to permanent ids, nothing is lost
    const legacy = { v: 1, start: '2026-11-20', settings: { newPerDay: 8, src: 'both', skin: 'manuscript' }, cards: { L0: { ef: 2.5, int: 6, reps: 2, lapses: 0, due: '2026-12-20', last: '2026-12-10' }, V6: { ef: 2.5, int: 9, reps: 3, lapses: 1, due: '2026-12-25', last: '2026-12-11' }, V48: { ef: 2.5, int: 1, reps: 1, lapses: 0, due: '2026-12-13', last: '2026-12-12' }, C1abc: { ef: 2.5, int: 1, reps: 1, lapses: 0, due: '2026-12-13', last: '2026-12-12' } }, custom: [{ id: 'C1abc', ar: 'سلام', tr: 'salam', en: 'peace', reg: 'Custom' }], log: { '2026-12-01': { chat: 15, portal: 10, rev: 4 } }, quiz: [], cando: {}, imm: {}, journal: [], lessons: [], letters: {}, trace: {}, texts: { notes: {}, qa: {}, custom: [] } };
    const rawLegacy = JSON.stringify(legacy);
    const p2 = await newPage({ state: rawLegacy });
    const m = await getState(p2);
    assert(m.cards['l-alif'] && m.cards['l-alif'].int === 6, 'L0 did not become l-alif with its progress');
    assert(m.cards['v007'] && m.cards['v007'].int === 9, 'V6 (door) did not become v007 with its progress');
    assert(m.cards['C1abc'], 'custom card progress lost'); assert(!m.cards.L0 && !m.cards.V6, 'old ids still present');
    assert.strictEqual(m.v, 2); assert.strictEqual(m.log['2026-12-01'].tutor, 15, 'legacy "chat" minutes were not carried to "tutor"');
    assert.strictEqual(await p2.evaluate(k => localStorage.getItem(k + '-before-v2'), KEY), rawLegacy, 'the pre-migration copy was not kept');
    await go(p2, 'review'); await go(p2, 'today'); noPageErrors(p2, 'legacy migration');
    // an old export imported through the Import box is migrated too
    const p3 = await newPage(); const r = await importText(p3, rawLegacy, 'replace'); assert(/ok-msg/.test(r.cls), r.msg);
    const m3 = await getState(p3); assert(m3.cards['v007'] && m3.cards['v007'].int === 9 && m3.cards['l-alif']);
    // beginner "readable words" rule: with only alif and ba met, only words made of those letters are offered
    const seed2 = { v: 2, start: '2026-11-20', settings: { newPerDay: 4, src: 'both', skin: 'manuscript', track: 'beginner' }, cards: { 'l-alif': { ef: 2.5, int: 9, reps: 3, lapses: 0, due: '2027-06-01', last: '2026-12-10' }, 'l-ba': { ef: 2.5, int: 9, reps: 3, lapses: 0, due: '2027-06-01', last: '2026-12-10' } } };
    const p4 = await newPage({ state: seed2 }); await go(p4, 'review'); await p4.click('[data-a=rev-start]');
    const seen = [];
    for (let i = 0; i < 6; i++) { const el = await p4.$('.fc .ar'); if (!el) break; seen.push((await el.textContent()).replace(/[ً-ٰٟ]/g, '')); await p4.click('[data-a=rev-show]'); await p4.click('[data-a=rev-rate][data-q="2"]'); await p4.waitForTimeout(40); }
    const words = seen.filter(x => x.length > 1);
    assert(words.length >= 1, 'no word was offered although its letters were known: ' + seen.join(','));
    for (const w of words) assert(/^[ابأآإٱ]+$/.test(w), 'an unreadable word was offered to a beginner: ' + w);
    for (const p of [page, p2, p3, p4]) await p.context().close();
  });

  await test('R8 all daily study-time displays agree with the 35-minute model', async () => {
    const page = await newPage({ state: rich() });
    const model = await page.evaluate(() => ({ DAY_MIN, PLAN_HOURS, blocks: ROUTINE.map(r => [r.n, r.min]) }));
    assert.strictEqual(model.DAY_MIN, 35); assert.strictEqual(model.blocks.reduce((a, b) => a + b[1], 0), 35);
    assert.deepStrictEqual(model.blocks.map(b => b[1]), [5, 8, 8, 9, 5]);
    assert.strictEqual(model.PLAN_HOURS, Math.round(365 * 35 / 60));
    // the Today page
    await go(page, 'today');
    const today = await mainText(page);
    assert(/Today's session · suggested 35 minutes/.test(today));
    for (const [n, m] of model.blocks) assert(new RegExp(n + ' · ' + m + ' min').test(today), 'Today block missing: ' + n + ' ' + m);
    const btns = await page.$$eval('[data-a=tm-set]', els => els.map(e => +e.dataset.m));
    assert(btns.includes(35), 'no 35-minute timer preset'); assert.deepStrictEqual([...new Set(btns)].sort((a, b) => a - b), [5, 8, 9, 35]);
    assert.strictEqual((await page.textContent('#tmv')).trim(), '35:00', 'the timer does not start at 35:00');
    assert(new RegExp('about ' + model.PLAN_HOURS).test(today)); assert(new RegExp('/' + model.PLAN_HOURS).test(today));
    // scan every view for any statement of total minutes per day, and any hour totals for the plan
    const claims = [];
    for (const v of ALL_VIEWS) {
      await go(page, v); const txt = await mainText(page);
      for (const m of txt.matchAll(/(\d+)\s*(?:-|–|to)?\s*(\d+)?\s*(?:minutes?|min)\s+(?:a|per|each|every)\s+day/gi)) claims.push([v, m[0], +(m[2] || m[1])]);
      for (const m of txt.matchAll(/(\d+)[-\s]minute\s+(?:day|daily|session|routine)/gi)) claims.push([v, m[0], +m[1]]);
      for (const m of txt.matchAll(/(\d+)\s*hours?\s+(?:in total|for the year|over the year|a year|for a year)/gi)) claims.push([v, m[0], 'h' + m[1]]);
      for (const m of txt.matchAll(/about\s+(\d+)\s+hours/gi)) if (+m[1] > 100) claims.push([v, m[0], 'h' + m[1]]);
      for (const m of txt.matchAll(/(\d+)\s+hours?\s+logged of about\s+(\d+)/gi)) claims.push([v, m[0], 'h' + m[2]]);
      assert(!/\b(45|10|12|15|20|25|30)\s*(?:minutes?|min)\s+(?:a|per|each|every)\s+day/i.test(txt), v + ' states a different daily total: ' + (txt.match(/\b(45|10|12|15|20|25|30)\s*(?:minutes?|min)\s+(?:a|per|each|every)\s+day/i) || [''])[0]);
    }
    assert(claims.length >= 4, 'expected several daily-time statements, found ' + claims.length);
    for (const [v, s, n] of claims) { if (typeof n === 'number') assert.strictEqual(n, 35, `${v}: "${s}" disagrees with 35`); else assert.strictEqual(n, 'h' + model.PLAN_HOURS, `${v}: "${s}" disagrees with ${model.PLAN_HOURS} hours`); }
    // benchmark table hours are derived from 35 min a day
    await go(page, 'assess');
    const rows = await page.$$eval('table tr', trs => trs.map(tr => [...tr.children].map(c => c.textContent.trim())));
    const hrs = rows.filter(r => /^(3|6|9|12)$/.test(r[0])).map(r => +r[1]);
    assert.deepStrictEqual(hrs, [3, 6, 9, 12].map(k => Math.round(k * 30.4 * 35 / 60)), 'benchmark hours are not computed at 35 minutes a day');
    // the tutor packet and the start page quote the same routine
    await go(page, 'backup'); const pk = await page.inputValue('#hand');
    assert(/DAILY ROUTINE \(35 min\): Remember 5, Learn 8, Read and listen 8, Apply 9, Reflect 5/.test(pk), 'handoff routine line is wrong');
    assert(/about 35 minutes a day/.test(pk));
    await go(page, 'start'); assert(/A suggested full day is 35 minutes in five blocks \(Remember 5, Learn 8, Read and listen 8, Apply 9, Reflect 5\)/.test(await mainText(page)));
    // static source scan: no leftover hard-coded alternatives in the shipped files
    for (const f of ['data.js', 'app.js', 'index.html', 'README.md']) { const src = fs.readFileSync(path.join(ROOT, f), 'utf8'); assert(!/\b(45|10)[- ]minute (day|session|block)|35\s*\+\s*10|10 minutes of text chat/i.test(src), f + ' still contains an old time model'); }
    // the printable summary, if any, also uses the model
    noPageErrors(page, 'time displays'); await page.context().close();
  });

  /* ---------------- Additional checks ---------------- */
  await test('X1 imported text is escaped everywhere it is shown (no script runs)', async () => {
    const bad = rich(); const P = '<img src=x onerror="window.__xss=(window.__xss||0)+1">';
    bad.custom = [{ id: 'Cx1', ar: P, tr: '<b>t</b>' + P, en: '<script>window.__xss=9</script>' + P, reg: P, note: P }];
    bad.cards = { Cx1: { ef: 2.5, int: 1, reps: 1, lapses: 0, due: '2026-01-01', last: '2026-01-01' } };
    bad.journal = [{ d: '2026-12-03', p: P, t: P + ' journal', c: 7, r: 6, q: 3, g: P }];
    bad.lessons = [{ n: 1, topics: P, d: '2026-12-01' }]; bad.imm = { mosque: { done: true, ver: '2026-12-03', note: P } };
    bad.log['2026-12-01'].note = P; bad.texts = { notes: { tx1: P }, qa: { tx1: P }, custom: [{ id: 'tx1', who: P, ar: P + ' x', en: P, w: [[P, P, P, 'sure']], read: P, q: P }] };
    bad.settings.voice = '"><img src=x onerror="window.__xss=77">';
    const page = await newPage(); const r = await importText(page, JSON.stringify(bad), 'replace'); assert(/ok-msg/.test(r.cls), r.msg);
    for (const v of ALL_VIEWS) { await go(page, v); }
    await go(page, 'review'); await page.click('[data-a=rev-start]'); await page.waitForTimeout(80); await page.click('[data-a=rev-show]'); await page.waitForTimeout(80);
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#main img[src="x"]').length), 0, 'markup became an element in the review card (Arabic to meaning)');
    await page.click('[data-a=rev-dir]'); await page.waitForTimeout(80); await page.click('[data-a=rev-show]'); await page.waitForTimeout(80);
    assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#main img[src="x"]').length), 0, 'markup became an element in the review card (meaning to Arabic)');
    await page.reload(); for (const v of ['journal', 'dearborn', 'texts', 'review', 'today', 'voice', 'backup', 'timeline']) await go(page, v);
    assert.strictEqual(await page.evaluate(() => window.__xss), undefined, 'imported markup executed');
    for (const v of ALL_VIEWS) { await go(page, v); assert.strictEqual(await page.evaluate(() => document.querySelectorAll('#main img[src="x"], #main script, #savebadge img[src="x"], #storebar img').length), 0, 'imported markup became real elements on ' + v); }
    await go(page, 'journal'); assert(/<img src=x/.test(await mainText(page)), 'the text should appear literally, escaped');
    noPageErrors(page, 'escaping'); await page.context().close();
  });

  await test('X2 a replace or merge is undoable from Recovery', async () => {
    const A = rich(); const page = await newPage({ state: A }); const before = noDirty(await getState(page));
    const B = rich(); B.cards = { 'l-jim': { ef: 2.5, int: 1, reps: 1, lapses: 0, due: '2026-12-13', last: '2026-12-12' } }; B.journal = []; B.log = {};
    await importText(page, JSON.stringify(B), 'replace');
    assert.strictEqual(Object.keys((await getState(page)).cards).length, 1);
    await go(page, 'backup'); assert(await page.isVisible('#recovery [data-a=prev-restore]'), 'no Restore button after a replace');
    await page.click('[data-a=prev-restore]'); await page.waitForTimeout(100);
    const restored = noDirty(await getState(page)); assert.deepStrictEqual(restored.cards, before.cards); assert.deepStrictEqual(restored.journal, before.journal); assert.deepStrictEqual(restored.log, before.log);
    // restoring again swaps back (the undo can be undone)
    await go(page, 'backup'); await page.click('[data-a=prev-restore]'); await page.waitForTimeout(100);
    assert.strictEqual(Object.keys((await getState(page)).cards).length, 1);
    // the recovery copy survives a reload
    await page.reload(); await go(page, 'backup'); assert(await page.isVisible('#recovery [data-a=prev-restore]'));
    noPageErrors(page, 'recovery'); await page.context().close();
  });

  await test('X3 an export is recorded only after the copy or download actually succeeds', async () => {
    const page = await newPage({ state: (() => { const s = rich(); s.lastExport = null; return s; })() });
    await go(page, 'backup');
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true }); document.execCommand = () => false; });
    await page.click('[data-a=exp-copy]'); await page.waitForTimeout(150);
    assert.strictEqual((await getState(page)).lastExport, null, 'export recorded although the copy failed');
    assert(/not exported yet/i.test(await page.textContent('#lastexp')));
    assert(/Copy blocked/i.test(await page.textContent('#toast')), 'no clear message when the copy fails');
    await page.evaluate(() => { window.__copied = null; Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__copied = t; return Promise.resolve(); } }, configurable: true }); });
    await page.click('[data-a=exp-copy]'); await page.waitForTimeout(150);
    const t = await today(page); assert.strictEqual((await getState(page)).lastExport, t, 'export not recorded after a successful copy');
    assert.strictEqual(JSON.parse(await page.evaluate(() => window.__copied)).app, 'ilm-portal');
    // download failure does not count either
    const s = await getState(page); s.lastExport = null; await setState(page, s); await go(page, 'backup');
    await page.evaluate(() => { URL.createObjectURL = () => { throw new Error('blocked'); }; });
    await page.click('[data-a=exp-dl]'); await page.waitForTimeout(150);
    assert.strictEqual((await getState(page)).lastExport, null, 'export recorded although the download failed');
    // standard browser download of a real .json file
    await page.reload(); await go(page, 'backup');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a=exp-dl]')]);
    assert(/^open-ilm-\d{4}-\d{2}-\d{2}\.json$/.test(dl.suggestedFilename()), 'unexpected file name ' + dl.suggestedFilename());
    const j = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); assert.strictEqual(j.app, 'ilm-portal'); assert(j.cards);
    assert((await page.isVisible('#dlb')), 'Download button is not visible in a normal browser');
    assert.strictEqual((await getState(page)).lastExport, t);
    noPageErrors(page, 'export'); await page.context().close();
  });

  await test('X4 Quran words and flashcards work from the keyboard', async () => {
    const page = await newPage({ state: null }); await go(page, 'quran');
    const kinds = await page.$$eval('.word', els => [...new Set(els.map(e => e.tagName))]); assert.deepStrictEqual(kinds, ['BUTTON'], 'Quran words are not buttons: ' + kinds);
    const w = (await page.$$('.word'))[1]; const k = await w.getAttribute('data-k');
    await w.focus(); assert.strictEqual(await w.getAttribute('aria-pressed'), 'false');
    await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    assert.strictEqual(await page.getAttribute(`.word[data-k="${k}"]`, 'aria-pressed'), 'true', 'Enter did not open the word');
    assert((await page.textContent(`.word[data-k="${k}"] .g`)).trim().length > 0, 'no meaning shown');
    assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.dataset && document.activeElement.dataset.k), k, 'focus was lost after opening a word');
    await page.keyboard.press('Space'); await page.waitForTimeout(80);
    assert.strictEqual(await page.getAttribute(`.word[data-k="${k}"]`, 'aria-pressed'), 'false', 'Space did not close the word');
    // reading lab words
    const p2 = await newPage({ state: rich() }); await go(p2, 'texts'); const tw = await p2.$$('button.word'); assert(tw.length > 0, 'Reading-lab words are not buttons');
    assert.strictEqual(await p2.evaluate(() => document.querySelectorAll('span.word').length), 0); await p2.focus('button.word'); await p2.keyboard.press('Enter'); await p2.waitForTimeout(80);
    assert.strictEqual(await p2.getAttribute('button.word', 'aria-pressed'), 'true', 'Enter did not open a Reading-lab word'); await p2.context().close();
    // flashcard
    await go(page, 'review'); await page.click('[data-a=rev-start]'); await page.waitForTimeout(60);
    assert.strictEqual(await page.getAttribute('.fc', 'role'), 'button'); assert.strictEqual(await page.getAttribute('.fc', 'tabindex'), '0');
    await page.focus('.fc'); await page.keyboard.press('Enter'); await page.waitForTimeout(80);
    assert(await page.isVisible('[data-a=rev-rate][data-q="2"]'), 'Enter did not reveal the answer');
    await page.keyboard.press('3'); await page.waitForTimeout(80);
    assert((await page.$('.fc')) !== null);
    noPageErrors(page, 'keyboard'); await page.context().close();
  });

  const speechInit = mode => `(()=>{const ss=window.speechSynthesis;const mode=${JSON.stringify(mode)};
    window.__spoken=0;ss.getVoices=()=>[];ss.cancel=()=>{};
    ss.speak=u=>{window.__spoken++;
      if(mode==='error')setTimeout(()=>u.onerror&&u.onerror({error:'synthesis-failed'}),30);
      else if(mode==='interrupted')setTimeout(()=>{u.onerror&&u.onerror({error:'interrupted'});setTimeout(()=>{u.onstart&&u.onstart();setTimeout(()=>u.onend&&u.onend(),20)},20)},30);
      else if(mode==='ok')setTimeout(()=>{u.onstart&&u.onstart();setTimeout(()=>u.onend&&u.onend(),20)},20);
      /* mode silent: nothing ever happens */};})();`;
  await test('X5 Quran follow-along stops on speech errors and on silence', async () => {
    for (const mode of ['error', 'silent']) {
      const page = await newPage({ state: null, init: speechInit(mode) }); await go(page, 'quran');
      const label = await page.textContent('#qplay'); await page.click('#qplay');
      await page.waitForTimeout(mode === 'error' ? 500 : 6600);
      const now = await page.textContent('#qplay');
      assert(!/Stop/.test(now), mode + ': the button still says Stop (' + now.trim() + ')'); assert.strictEqual(now.trim(), label.trim());
      assert(/Follow-along stopped/i.test(await page.textContent('#toast')), mode + ': no explanation shown');
      assert.strictEqual(await page.evaluate(() => document.querySelectorAll('.word.now').length), 0, mode + ': a word is still highlighted');
      assert.strictEqual(await page.evaluate(() => window.__spoken), 1, mode + ': it kept trying after the failure');
      noPageErrors(page, 'speech ' + mode); await page.context().close();
    }
    // a normal run reaches the end by itself; an "interrupted" event is not treated as a failure
    for (const mode of ['ok', 'interrupted']) {
      const page = await newPage({ state: null, init: speechInit(mode) }); await go(page, 'quran');
      const n = await page.evaluate(() => document.querySelectorAll('#qcard .word').length); await page.click('#qplay'); await page.waitForTimeout(n * 260 + 700);
      assert(!/Stop/.test(await page.textContent('#qplay')), mode + ': did not finish'); assert.strictEqual(await page.evaluate(() => window.__spoken), n, mode + ': did not speak every word');
      assert(!/Follow-along stopped/i.test(await page.textContent('#toast')) || mode === 'ok', mode + ': reported a failure');
      await page.context().close();
    }
  });

  await test('X6 a storage failure shows a prominent warning on a phone', async () => {
    const page = await newPage({ viewport: { width: 390, height: 844 }, init: `Storage.prototype.setItem=function(){throw new DOMException('blocked','QuotaExceededError')};` });
    await page.waitForTimeout(100);
    assert(await page.isVisible('#storebar'), 'no banner'); assert.strictEqual(await page.getAttribute('#storebar', 'role'), 'alert');
    assert(/not being saved/i.test(await page.textContent('#storebar')));
    let box = await (await page.$('#storebar')).boundingBox(); assert(box.y <= 1 && box.width >= 380, 'banner is not at the top of the screen: ' + JSON.stringify(box));
    await go(page, 'review'); await page.click('[data-a=rev-start]'); await page.click('[data-a=rev-show]'); await page.click('[data-a=rev-rate][data-q="2"]'); // keeps working
    await page.evaluate(() => window.scrollTo(0, 800)); await page.waitForTimeout(60);
    box = await (await page.$('#storebar')).boundingBox(); assert(box.y >= -1 && box.y <= 2, 'banner scrolled out of view');
    await go(page, 'backup'); await page.click('[data-a=exp-select]');
    noPageErrors(page, 'storage failure'); await page.context().close();
    // a healthy browser shows no banner
    const ok = await newPage({ viewport: { width: 390, height: 844 } }); assert(!(await ok.isVisible('#storebar'))); await ok.context().close();
  });

  await test('X7 service worker: precaches, works offline, removes old caches, version matches', async () => {
    const page = await newPage({ sw: true, state: null });
    const version = await page.evaluate(() => APP_VERSION);
    const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert(swSrc.includes("const V='ilm-" + version + "'"), 'sw.js cache name is not tied to APP_VERSION ' + version);
    await page.evaluate(async () => { const rs = await navigator.serviceWorker.getRegistrations(); for (const r of rs) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); await caches.open('ilm-v1'); await caches.open('ilm-v2'); await caches.open('some-other-app'); });
    await page.reload();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1));
    let names = [], n = 0;
    for (let i = 0; i < 40; i++) { await page.waitForTimeout(150); names = await page.evaluate(() => caches.keys()); if (names.includes('ilm-' + version)) { n = await page.evaluate(v => caches.open('ilm-' + v).then(c => c.keys()).then(k => k.length), version); if (n >= 26) break; } }
    assert(names.includes('ilm-' + version), 'cache not created: ' + names); assert(n >= 26, 'only ' + n + ' files cached');
    assert(!names.includes('ilm-v1') && !names.includes('ilm-v2'), 'old caches were not removed: ' + names); assert(names.includes('some-other-app'), 'another app\'s cache was deleted');
    const files = await page.evaluate(v => caches.open('ilm-' + v).then(c => c.keys()).then(k => k.map(r => new URL(r.url).pathname)), version);
    for (const f of ['/index.html', '/app.js', '/data.js', '/style.css', '/fonts.css', '/fonts/f06.woff2', '/manifest.webmanifest']) assert(files.includes(f), 'not precached: ' + f);
    await page.reload(); await page.waitForTimeout(300);
    await page.context().setOffline(true);
    await page.reload(); await page.waitForTimeout(500);
    assert((await mainText(page)).length > 300, 'offline reload did not render the app');
    await go(page, 'today'); assert(/Today's session/.test(await mainText(page)), 'app does not navigate offline');
    const off = await page.evaluate(async () => { const r = await fetch('fonts/f06.woff2'); return r.ok; }); assert(off, 'cached font not served offline');
    const missing = await page.evaluate(async () => { const r = await fetch('nope.txt'); return r.status; }); assert.strictEqual(missing, 503, 'unknown file offline should be a clean 503');
    await page.context().setOffline(false);
    // a failed response is not cached
    const before = await page.evaluate(v => caches.open('ilm-' + v).then(c => c.keys()).then(k => k.length), version);
    await page.evaluate(() => fetch('missing-file.txt').catch(() => 0)); await page.waitForTimeout(200);
    const after = await page.evaluate(v => caches.open('ilm-' + v).then(c => c.keys()).then(k => k.length), version); assert.strictEqual(after, before, 'a 404 response was cached');
    noPageErrors(page, 'service worker'); await page.context().close();
  });

  await test('X8 no horizontal overflow on phone widths, and tap targets are large enough', async () => {
    for (const w of [390, 360]) {
      const page = await newPage({ viewport: { width: w, height: 800 }, state: rich() });
      const bad = [];
      for (const v of ALL_VIEWS) { await go(page, v); const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })); if (o.sw > o.iw + 1) bad.push(v + ':' + o.sw); }
      await go(page, 'review'); await page.click('[data-a=rev-start]'); await page.click('[data-a=rev-show]'); const o2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (o2 > 1) bad.push('review-active');
      await go(page, 'quran'); const small = await page.$$eval('.main button, .main a.btn', els => els.filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 30 || r.width < 30); }).map(e => (e.textContent || e.className).trim().slice(0, 20)));
      assert.deepStrictEqual(bad, [], w + 'px overflow: ' + bad.join(', ')); assert.deepStrictEqual(small, [], w + 'px small tap targets on Quran page: ' + small.join(', '));
      await go(page, 'timeline'); const hit = await page.evaluate(() => { const b = document.querySelector('.tl-strip button'); if (!b) return null; const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; return [[0, -12], [0, 12], [-12, 0]].map(([dx, dy]) => { const e = document.elementFromPoint(cx + dx, cy + dy); return e === b; }); });
      assert(hit && hit.every(Boolean), w + 'px: the timeline dot has no 36px tap area: ' + JSON.stringify(hit));
      noPageErrors(page, w + 'px'); await page.context().close();
    }
  });

  await test('X9 the app makes no requests to other sites', async () => {
    const page = await newPage({ state: rich() });
    for (const v of ALL_VIEWS) await go(page, v);
    await page.waitForTimeout(300);
    const origin = new URL(BASE).origin; const ext = page.reqs.filter(u => !u.startsWith(origin) && !/^(data|blob|about):/.test(u));
    assert.deepStrictEqual(ext, [], 'external requests: ' + ext.join(', '));
    for (const f of ['index.html', 'style.css', 'fonts.css', 'app.js', 'data.js']) assert(!/https?:\/\/(fonts\.googleapis|fonts\.gstatic|cdn|unpkg|ajax)/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ' references a third-party host');
    // personal material must not be in the shipped copy
    if (process.env.PRIVACY_PATTERNS) { const re = new RegExp(process.env.PRIVACY_PATTERNS); for (const f of fs.readdirSync(ROOT).filter(f => /\.(html|js|css|md|webmanifest)$/.test(f))) { assert(!re.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), f + ' contains text matching PRIVACY_PATTERNS'); } } else console.log('      (PRIVACY_PATTERNS not set: the personal-names scan was skipped)');
    noPageErrors(page, 'network'); await page.context().close();
  });

  await test('X10 "learned" needs two good reviews in a row; Hard does not count', async () => {
    const t = new Date(); const p2 = n => String(n).padStart(2, '0'); const td = `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`;
    const card = (reps, int) => ({ ef: 2.5, int, reps, lapses: 0, due: td, first: '2026-11-01', last: '2026-12-01' });
    const seed = { v: 2, start: '2026-11-20', settings: { newPerDay: 4, src: 'letters', skin: 'manuscript', track: 'beginner' }, cards: { 'l-alif': card(1, 1), 'l-ba': card(1, 1), 'l-ta': card(0, 0), 'l-tha': card(1, 1) }, newCount: { [td]: 4 } };
    const page = await newPage({ state: seed }); await go(page, 'review'); await page.click('[data-a=rev-start]');
    const plan = { 'ا': 2, 'ب': 1, 'ت': 3, 'ث': 0 }; const seenN = {};
    for (let i = 0; i < 8; i++) { const el = await page.$('.fc .ar'); if (!el) break; const ch = (await el.textContent()).trim(); seenN[ch] = (seenN[ch] || 0) + 1; let q = plan[ch]; if (ch === 'ث' && seenN[ch] > 1) q = 2; await page.click('[data-a=rev-show]'); await page.click(`[data-a=rev-rate][data-q="${q}"]`); await page.waitForTimeout(30); }
    const s = await getState(page);
    assert.strictEqual(s.cards['l-alif'].reps, 2); assert(s.cards['l-alif'].int >= 3);
    assert.strictEqual(s.cards['l-ba'].reps, 1, 'Hard increased the success count'); assert.strictEqual(s.cards['l-ta'].reps, 1);
    await go(page, 'today'); const txt = await mainText(page);
    assert(/1\/28\s*\n?\s*letters learned/i.test(txt), 'Today should show exactly 1 letter learned. Page said: ' + (txt.match(/\d+\/28[^\n]*\n?[^\n]*/) || [''])[0]);
    noPageErrors(page, 'learned'); await page.context().close();
  });

  await test('X13 Quran companion with vowel marks off shows clean standard spelling', async () => {
    const page = await newPage({ state: null }); await go(page, 'quran');
    const seen = []; const surahs = await page.$$eval('[data-a=q-sur]', els => els.map(e => e.dataset.k)); assert(surahs.length >= 6, 'surah buttons missing');
    await page.click('[data-a=q-opt][data-k=vow]'); await page.waitForTimeout(80);
    for (const s of surahs) { await page.click(`[data-a=q-sur][data-k="${s}"]`); await page.waitForTimeout(80); seen.push(...await page.$$eval('#qcard .word > span[lang=ar]', els => els.map(e => e.textContent))); }
    assert(seen.length > 60, 'too few words read: ' + seen.length);
    const bad = seen.filter(w => /[\u0640\u064B-\u065F\u0670\u06D6-\u06ED\u0671]/.test(w)); assert.deepStrictEqual(bad, [], 'marks, tatweel or hamzat al-wasl left in: ' + bad.join(' '));
    for (const w of ['العالمين', 'الرحمن', 'الله', 'مالك', 'أحد', 'كفوا', 'له']) assert(seen.includes(w), 'expected the plain spelling ' + w + ' but saw: ' + [...new Set(seen)].join(' '));
    assert(!seen.some(w => /^ا?لرحمن$/.test(w) && w.includes('ا') && w.indexOf('ا', 1) > 0 && w.length > 6), 'Rahman gained an extra alif');
    noPageErrors(page, 'vowels off'); await page.context().close();
  });

  await test('X14 focus timer follows the clock (a locked phone does not slow it) and focus moves to the page on navigation', async () => {
    const page = await newPage({ state: null }); await page.clock.install({ time: new Date('2026-12-12T10:00:00') });
    await go(page, 'today'); assert.strictEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), 'main', 'focus did not move to the page content after navigating');
    assert.strictEqual((await page.textContent('#tmv')).trim(), '35:00');
    await page.click('[data-a=tm-toggle]'); await page.clock.runFor(2000); assert.strictEqual((await page.textContent('#tmv')).trim(), '34:58');
    // the screen locks: ten minutes pass on the clock but the page's timers do not run
    await page.clock.setSystemTime(new Date('2026-12-12T10:10:02')); await page.clock.runFor(1000);
    assert.strictEqual((await page.textContent('#tmv')).trim(), '24:57', 'the timer lost the time the page was asleep: ' + (await page.textContent('#tmv')));
    await page.click('[data-a=tm-toggle]'); const paused = (await page.textContent('#tmv')).trim(); await page.clock.runFor(5000); assert.strictEqual((await page.textContent('#tmv')).trim(), paused, 'the timer kept running while paused');
    await page.click('[data-a=tm-set][data-m="8"]'); assert.strictEqual((await page.textContent('#tmv')).trim(), '08:00');
    noPageErrors(page, 'timer'); await page.context().close();
  });

  await test('X15 choosing a letter on a short desktop window brings its lesson into view; a tall window does not jump', async () => {
    const short = await newPage({ viewport: { width: 1510, height: 710 }, state: null }); await go(short, 'alphabet');
    assert.strictEqual(await short.evaluate(() => window.scrollY), 0);
    const before = await short.evaluate(() => document.getElementById('lt-detail').getBoundingClientRect().top); assert(before > 710 * 0.55, 'test setup: the lesson should start below the fold, it starts at ' + before);
    await short.click('.lt button[data-i="2"]'); await short.waitForTimeout(900);
    const top = await short.evaluate(() => document.getElementById('lt-detail').getBoundingClientRect().top); assert(top >= 0 && top < 120, 'the lesson was not brought into view (top=' + top + ')');
    assert((await short.textContent('#main .card h2')).trim().length > 0); assert.strictEqual(await short.$eval('.lt button.sel', e => e.dataset.i), '2');
    const lessonLetter = await short.$eval('#main .card .ar.xl', e => e.textContent.trim()); assert.strictEqual(lessonLetter, 'ت');
    // stepping with Next stays put (the lesson is already in view)
    const y1 = await short.evaluate(() => window.scrollY); await short.click('[data-a=let-step][data-d="1"]'); await short.waitForTimeout(500); const y2 = await short.evaluate(() => window.scrollY); assert(Math.abs(y2 - y1) < 5, 'Next moved the page by ' + (y2 - y1));
    noPageErrors(short, 'short desktop'); await short.context().close();
    const tall = await newPage({ viewport: { width: 1510, height: 1500 }, state: null }); await go(tall, 'alphabet');
    await tall.click('.lt button[data-i="2"]'); await tall.waitForTimeout(700); assert.strictEqual(await tall.evaluate(() => window.scrollY), 0, 'a tall window scrolled although the lesson was already visible');
    noPageErrors(tall, 'tall desktop'); await tall.context().close();
  });

  await test('X11 every page renders with no script errors on a fresh and a rich state', async () => {
    for (const st of [null, rich()]) { const page = await newPage({ state: st }); for (const v of ALL_VIEWS) { await go(page, v); assert((await mainText(page)).length > 80, 'empty page ' + v); } noPageErrors(page, 'all pages'); await page.context().close(); }
  });

  await test('X12 content checks: corrected claims are present, retired claims are gone', async () => {
    const page = await newPage({ state: null });
    const all = []; for (const v of ALL_VIEWS) { await go(page, v); all.push(await mainText(page)); } const txt = all.join('\n');
    const data = fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert(!/only to the previous letter/i.test(data), 'old joining wording remains');
    assert(/never to the letter after it/i.test(txt), 'corrected joining wording missing');
    assert(!/ChatGPT/.test(txt + data), 'ChatGPT-specific wording remains');
    assert(!/Yemeni[^.\n]{0,60}(always|all|never) (say|pronounce)/i.test(txt), 'generalized Yemeni pronunciation claim');
    assert(/mainstream/i.test(txt) && /Nicene/i.test(txt), 'Nicene qualifier missing');
    const qb = await page.evaluate(() => JSON.stringify(QB)); assert(!/2027|2026|Ramadan 20/.test(qb), 'a quiz answer depends on a calendar year');
    assert(/10 to 11 days earlier/.test(qb), 'the durable Ramadan-shift question is missing');
    const plan = await page.evaluate(() => DB_ITEMS.filter(x => /2027/.test(x.t + x.d)).map(x => x.tag)); assert(plan.length > 0 && plan.every(x => /2027 dates/.test(x)), 'a year-specific item is not labelled with its year');
    await go(page, 'roadmap'); assert(/plan year/.test(await mainText(page)) && /another year/.test(await mainText(page)), 'the calendar-facts card does not say it is year-specific');
    const ev = await page.evaluate(() => JSON.stringify(EVENTS));
    assert(/Grand National Assembly/.test(ev) && /3 Mar 1924/.test(ev) && /1 November 1922/.test(ev), 'caliphate/sultanate abolition wording missing from the timeline');
    assert(!/Ottoman (sultanate|empire|caliphate)[^"]{0,30}(abolished|ends|ended)[^"]{0,20}1924/i.test(ev), 'the 1924 event still says the Ottoman state ended then');
    assert(/Mur[a-zāī]+ghān/i.test(ev) && /c\. 552/.test(ev), 'the Abraha/Murayghān inscription is not dated c. 552');
    assert(/AI-written, not yet checked/i.test(data), 'timeline review status missing'); assert(/not reviewed|not independently validated/i.test(txt), 'the portal does not state its review status');
    for (const m of txt.matchAll(/reviewed by/gi)) assert(/\bnot\b/i.test(txt.slice(Math.max(0, m.index - 20), m.index)), 'a "reviewed by" claim without a reviewer: ' + txt.slice(Math.max(0, m.index - 30), m.index + 40).replace(/\s+/g, ' '));
    const dd = await page.evaluate(() => ({ al: VOCAB.some(v => /الضالين|ٱلضَّآلِّينَ/.test(v[0])), s1: JSON.stringify(SURAHS['1']) })); assert(/aḍ-ḍāllīn/.test(dd.s1), 'al-Fātiḥa note on aḍ-ḍāllīn missing');
    noPageErrors(page, 'content'); await page.context().close();
  });

  await test('X16 purpose statement: one source, shown where promised, claims checked, corrections logged', async () => {
    const page = await newPage({ state: rich() });
    const norm = t => t.replace(/\s+/g, ' ').trim();
    const C = await page.evaluate(() => ({ c: CHARTER, url: CORRECTIONS_URL, log: CORRECTIONS, ver: APP_VERSION }));
    // 1 the About page shows every part of the charter, the principles, the tagline, the corrections link and every logged change
    await go(page, 'about'); const about = norm(await mainText(page));
    for (const k of ['purpose', 'knowledge', 'freedom', 'privacy']) assert(about.includes(norm(C.c[k])), 'About is missing the charter ' + k);
    for (const pr of C.c.principles) assert(about.includes(pr), 'About is missing the principle: ' + pr);
    assert(about.includes(C.c.tagline), 'About is missing the English tagline');
    const link = await page.$eval('#main a[href="' + C.url + '"]', a => ({ t: a.target, r: a.rel })); assert.strictEqual(link.t, '_blank'); assert(/noopener/.test(link.r));
    for (const e of C.log) assert(about.includes(e.d) && about.includes(e.v) && about.includes(norm(e.t).slice(0, 40)), 'a logged change is not shown: ' + e.v);
    // a version bump must come with a log entry
    assert.strictEqual(C.log[0].v, C.ver, 'the newest CORRECTIONS entry is not for APP_VERSION ' + C.ver);
    // 2 Home shows the principles and points to the full text
    await go(page, 'home'); const home = norm(await mainText(page));
    for (const pr of C.c.principles) assert(home.includes(pr), 'Home is missing the principle: ' + pr);
    assert(await page.$('#main a[href="#about"]'), 'Home does not link to the full purpose statement');
    // 3 the AI-tutor packet carries the charter's tutor rule (the same text, not a copy that can drift)
    await go(page, 'backup'); const pk = norm(await page.inputValue('#hand'));
    assert(pk.includes(norm(C.c.tutor)), 'the tutor packet does not carry CHARTER.tutor');
    assert((pk.match(/steer/gi) || []).length === 1, 'the tutor packet states the neutrality rule more than once or in another wording');
    // 4 the README quotes the charter
    const readme = norm(fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8'));
    assert(readme.includes(norm(C.c.purpose)), 'README does not quote the purpose'); assert(readme.includes(norm(C.c.freedom)), 'README does not quote the freedom paragraph');
    for (const pr of C.c.principles) assert(readme.includes(pr), 'README is missing the principle: ' + pr);
    // 5 claims that must stay true: no promise of balance or verification, no analytics code, no sign-in fields
    for (const k of ['purpose', 'knowledge', 'freedom', 'privacy']) assert(!/\b(balanced|unbiased|impartial|verified|guaranteed|authoritative)\b/i.test(C.c[k]), 'the charter makes a claim the portal cannot back: ' + k);
    for (const f of ['index.html', 'app.js', 'data.js', 'sw.js']) assert(!/googletagmanager|google-analytics|gtag\(|plausible\.io|matomo|mixpanel|segment\.(com|io)|hotjar|fullstory|posthog|sentry\.io/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), 'analytics code found in ' + f);
    for (const f of ['app.js', 'data.js', 'README.md']) assert(!/nothing (you study )?(is )?sent anywhere/i.test(fs.readFileSync(path.join(ROOT, f), 'utf8')), 'an absolute "nothing is sent" claim is back in ' + f + ' (speech services and AI tutors can send text)');
    for (const v of ALL_VIEWS) { await go(page, v); assert.strictEqual(await page.$$eval('#main input[type=password],#main input[type=email]', e => e.length), 0, 'a sign-in style field on ' + v); }
    // 6 the plan reads as a suggestion: the day count is "Plan day N", and no page presents it as a bare "Day N of 365"
    await go(page, 'today'); const td = await mainText(page); assert(/Plan day \d+ of 365/i.test(td), 'Today does not say "Plan day"');
    for (const [v, txt] of [['home', home], ['today', td], ['backup', pk]]) assert(!/(?<!Plan )\bday \d+ of 365/i.test(txt), 'a bare "Day N of 365" is back on ' + v);
    assert(/not a deadline|rather than a deadline/.test(td) || /not a deadline/.test(pk), 'the plan is not described as a suggestion');
    noPageErrors(page, 'charter'); await page.context().close();
  });

  await test('X17 phone header: the Arabic brand mark is never cut off by the header border', async () => {
    // Measures the real drawn ink (screenshot pixels), not just box sizes: the lam's tail runs below the line box,
    // and an overflow clip on the header once sliced it off flush with the border (reported on an iPhone).
    const reader = await newPage({ viewport: { width: 400, height: 400 } });
    for (const w of [360, 390, 430, 600, 820]) for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, colorScheme: scheme, serviceWorkers: 'block' });
      const page = await ctx.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(String(e.message || e)));
      await page.goto(BASE + 'index.html#home'); await page.waitForSelector('.brand-ar'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(150);
      const m = await page.evaluate(() => { const s = document.querySelector('.side'), a = document.querySelector('.brand-ar'), sr = s.getBoundingClientRect(), ar = a.getBoundingClientRect(), cs = getComputedStyle(s);
        const bg = getComputedStyle(document.body).backgroundColor; return { sideBottom: sr.bottom, border: parseFloat(cs.borderBottomWidth), x0: ar.left, x1: ar.right, ov: cs.overflowY, scrollH: s.scrollHeight, clientH: s.clientHeight, rub: getComputedStyle(a).color, bg, font: getComputedStyle(a).fontFamily, size: getComputedStyle(a).fontSize }; });
      const where = w + 'px ' + scheme;
      assert(/Amiri|Scheherazade|Noto|serif|Arab/i.test(m.font), 'unexpected font for the mark at ' + where + ': ' + m.font);
      assert(m.ov === 'visible', 'the phone header clips its contents (overflow-y is ' + m.ov + ') at ' + where);
      assert(m.scrollH <= m.clientH + 1, 'the phone header scrolls internally (' + m.scrollH + ' > ' + m.clientH + ') at ' + where);
      const png = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: Math.ceil(m.sideBottom) + 8 } }); // stop short of the page title below, which is drawn in the same red
      const ink = await reader.evaluate(async ({ b64, m, w }) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const k = img.width / w, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
        const num = s => s.match(/[\d.]+/g).slice(0, 3).map(Number); const rub = num(m.rub), bg = num(m.bg);
        const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), full = d(rub, bg);
        const x0 = Math.max(0, Math.floor((m.x0 - 4) * k)), x1 = Math.min(img.width, Math.ceil((m.x1 + 4) * k)), data = g.getImageData(x0, 0, x1 - x0, img.height).data;
        let top = -1, bottom = -1;
        for (let y = 0; y < img.height; y++) { let hit = false; for (let x = 0; x < x1 - x0; x++) { const i = (y * (x1 - x0) + x) * 4; if (data[i + 3] && d([data[i], data[i + 1], data[i + 2]], rub) < 0.55 * full) { hit = true; break; } } if (hit) { if (top < 0) top = y; bottom = y; } }
        return { top: top / k, bottom: (bottom + 1) / k };
      }, { b64: png.toString('base64'), m, w });
      assert(ink.top >= 0 && ink.bottom > 20, 'no Arabic mark was drawn at ' + where + ' (ink ' + JSON.stringify(ink) + ')');
      assert(ink.top >= 2, 'the Arabic mark sits against the top edge of the page at ' + where + ' (ink top ' + ink.top.toFixed(1) + 'px)');
      const borderTop = m.sideBottom - m.border;
      assert(ink.bottom <= borderTop - 1, 'the Arabic mark runs into the header border at ' + where + ': ink ends at ' + ink.bottom.toFixed(1) + 'px, border starts at ' + borderTop.toFixed(1) + 'px');
      assert.deepStrictEqual(page.errs, [], 'JS errors at ' + where); await ctx.close();
    }
    await reader.context().close();
  });

  await test('X18 brand: Open Ilm identity, stable data ids, wordmark contrast in every theme, icons, pronunciation button', async () => {
    const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
    const rgb = str => str.match(/[\d.]+/g).slice(0, 3).map(Number);
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const png = f => { const b = fs.readFileSync(path.join(ROOT, f)); assert.strictEqual(b.slice(1, 4).toString(), 'PNG', f + ' is not a PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
    const capture = `(()=>{const ss=window.speechSynthesis;window.__said=[];window.__cancel=0;ss.getVoices=()=>[];ss.cancel=()=>{window.__cancel++};ss.speak=u=>{window.__said.push({text:u.text,lang:u.lang})};})();`;
    const page = await newPage({ state: null, viewport: { width: 1100, height: 800 }, init: capture });
    // 1 the name, wordmark and descriptor
    assert(/^Open Ilm/.test(await page.title()), 'document title does not start with Open Ilm: ' + await page.title());
    const desc = await page.getAttribute('meta[name=description]', 'content'); assert(/Open Ilm/.test(desc) && /Arabic & Islamic Studies/.test(desc), 'meta description: ' + desc);
    assert(/Open Ilm/.test(await page.getAttribute('meta[name=apple-mobile-web-app-title]', 'content')));
    assert(/^Open Ilm/.test(await page.getAttribute('.brand', 'aria-label')), 'the header link has no accessible name');
    assert.strictEqual(await page.$eval('.brand .wm', e => e.innerText.trim()), 'open ilm', 'the wordmark is not lowercase "open ilm"');
    assert(/Arabic & Islamic Studies/i.test(await page.$eval('.brand small', e => e.textContent)), 'descriptor missing from the header');
    assert.strictEqual(await page.$eval('.brand-ar', e => e.textContent.trim()), 'عِلْم', 'the Arabic brand mark is not عِلْم');
    assert.strictEqual(await page.$eval('h1.wm-h', e => e.innerText.trim()), 'open ilm', 'Home heading is not the wordmark');
    const T = await page.evaluate(() => ({ tag: CHARTER.tagline, alt: CHARTER.taglineAlt }));
    T.skins = [...(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/const SKINS=\[(.*)\];/) || ['', ''])[1].matchAll(/\["(\w+)",\s*"/g)].map(m => m[1]);
    const share = (fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/SHARE_TEXT='([^']*)'/) || [])[1] || '';
    assert.strictEqual(T.tag, 'Knowledge begins with curiosity.'); assert.strictEqual(T.alt, 'Free to learn. Free to explore. Free to think.');
    assert(/^Open Ilm:/.test(share) && !/Ilm Portal/i.test(share), 'share text still uses the old name: ' + share);
    assert((await mainText(page)).includes(T.tag), 'Home does not show the primary tagline');
    // 2 the old name appears only where the history is told (About name card and the corrections log); generic "the portal" wording is gone
    let oldName = 0;
    for (const v of ALL_VIEWS) { await go(page, v); const t = await mainText(page);
      if (v === 'about') { oldName = (t.match(/Ilm Portal/gi) || []).length; continue; }
      assert(!/Ilm Portal/i.test(t), 'the old name is still shown on ' + v); assert(!/\b(the|this) portal\b/i.test(t), 'generic "portal" wording is still on ' + v); }
    assert(oldName >= 1 && oldName <= 3, 'About should mention the old name only in its history lines (found ' + oldName + ')');
    await go(page, 'backup'); assert(/LEARNER PACKET \(from Open Ilm /.test(await page.inputValue('#hand')), 'the tutor packet does not say Open Ilm');
    // 3 data identifiers did not change with the brand
    const keys = await page.evaluate(() => Object.keys(localStorage)); assert(keys.length && keys.every(k => /^ilm-/.test(k)), 'unexpected storage keys: ' + keys.join(', '));
    assert(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').includes("const KEY='ilm-portal-share-v1'") && fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').includes("app:'ilm-portal'"), 'a stored-data identifier was renamed');
    assert(T.skins.length >= 7 && ['manuscript', 'yemen', 'islam', 'egypt', 'lebanon', 'iraq', 'levant'].every(k => T.skins.includes(k)), 'the cultural themes were changed: ' + T.skins.join(','));
    // 4 the wordmark keeps its brand colours and stays readable in every theme, light and dark
    await go(page, 'home');
    const BR = { light: { open: '#142E3E', ilm: '#235C50', mark: '#235C50' }, dark: { open: '#F3EFE5', ilm: '#F3EFE5', mark: '#DEBB73' } };
    for (const skin of T.skins) for (const th of ['light', 'dark']) {
      const m = await page.evaluate(([skin, th]) => { document.documentElement.setAttribute('data-skin', skin); document.documentElement.setAttribute('data-theme', th);
        const c = sel => getComputedStyle(document.querySelector(sel)).color; return { open: c('.brand .wm'), ilm: c('.brand .wm .ilm'), mark: c('.brand-ar'), bg: getComputedStyle(document.body).backgroundColor }; }, [skin, th]);
      for (const k of ['open', 'ilm', 'mark']) {
        assert.deepStrictEqual(rgb(m[k]), hex(BR[th][k]), `${skin}/${th}: wordmark ${k} is not the brand colour ${BR[th][k]} (got ${m[k]})`);
        const r = ratio(rgb(m[k]), rgb(m.bg)); assert(r >= 4.5, `${skin}/${th}: wordmark ${k} contrast ${r.toFixed(2)} is below 4.5 on ${m.bg}`); }
    }
    // the same, when the theme is left on automatic and the phone's own light or dark setting decides
    for (const scheme of ['light', 'dark']) { await page.emulateMedia({ colorScheme: scheme });
      for (const skin of T.skins) {
        const m = await page.evaluate(skin => { document.documentElement.removeAttribute('data-theme'); document.documentElement.setAttribute('data-skin', skin);
          const c = sel => getComputedStyle(document.querySelector(sel)).color; return { open: c('.brand .wm'), ilm: c('.brand .wm .ilm'), mark: c('.brand-ar'), bg: getComputedStyle(document.body).backgroundColor }; }, skin);
        for (const k of ['open', 'ilm', 'mark']) { assert.deepStrictEqual(rgb(m[k]), hex(BR[scheme][k]), `${skin}/auto-${scheme}: wordmark ${k} is not the brand colour ${BR[scheme][k]} (got ${m[k]})`);
          const r = ratio(rgb(m[k]), rgb(m.bg)); assert(r >= 4.5, `${skin}/auto-${scheme}: wordmark ${k} contrast ${r.toFixed(2)} is below 4.5`); } } }
    await page.emulateMedia({ colorScheme: 'light' });
    // 5 the pronunciation button speaks the Arabic word, and stops on a second press
    await go(page, 'home'); const btn = '.namenote [data-a=speak][data-t="عِلْم"]'; assert(await page.$(btn), 'Hear it button missing on Home');
    await page.click(btn); await page.waitForTimeout(60);
    const said = await page.evaluate(() => window.__said); assert.strictEqual(said.length, 1, 'pressing Hear it did not speak once'); assert.strictEqual(said[0].text, 'عِلْم'); assert(/^ar/i.test(said[0].lang), 'the utterance is not Arabic: ' + said[0].lang);
    assert(/Stop/.test(await page.textContent(btn)), 'the button does not change to Stop while speaking'); await page.click(btn); await page.waitForTimeout(40);
    assert(/Hear it/.test(await page.textContent(btn)), 'the button did not return to Hear it'); assert((await page.evaluate(() => window.__cancel)) >= 1, 'a second press did not cancel the speech');
    await go(page, 'about'); assert(await page.$('#main [data-a=speak][data-t="عِلْم"]'), 'Hear it button missing on About'); const ab = await mainText(page);
    assert(/film/i.test(ab) && /ʿayn/.test(ab) && /Arabic for knowledge/i.test(ab), 'About does not explain how to say and what ilm means');
    const nameCardText = await page.evaluate(() => (document.querySelector('#main .namecard') || { innerText: '' }).innerText);   // the card itself, not the changelog further down the page
    assert(/vowel is short/i.test(nameCardText) && /kasra/.test(nameCardText) && /no English word matches exactly/i.test(nameCardText) && /fīl/.test(nameCardText), 'The name card should say the vowel is short (kasra, no yāʾ), that no English word is exact, and contrast fīl');
    // 6 icons, manifest and cards exist at the declared sizes
    const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    assert.strictEqual(man.name, 'Open Ilm'); assert.strictEqual(man.short_name, 'Open Ilm'); assert.strictEqual(man.theme_color, '#142E3E'); assert.strictEqual(man.background_color, '#142E3E');
    for (const ic of man.icons) { const [w, h] = png(ic.src); assert.deepStrictEqual([w, h], ic.sizes.split('x').map(Number), ic.src + ' is not ' + ic.sizes); }
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    for (const [href, wh] of [['icon-180.png', [180, 180]], ['favicon-32.png', [32, 32]], ['favicon-16.png', [16, 16]]]) { assert(html.includes(href), 'index.html does not link ' + href); assert.deepStrictEqual(png(href), wh, href + ' has the wrong size'); }
    const ico = fs.readFileSync(path.join(ROOT, 'favicon.ico')); assert(html.includes('favicon.ico')); assert.strictEqual(ico.readUInt16LE(4), 3, 'favicon.ico should hold 16, 32 and 48 px images');
    assert.deepStrictEqual([0, 1, 2].map(i => ico[6 + i * 16] || 256).sort((a, b) => a - b), [16, 32, 48]);
    for (const f of ['quick-card.png', 'invitation-card.png']) assert.strictEqual(png(f)[0], 2200, f + ' is not the expected width');
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8'); assert(/^# Open Ilm/m.test(readme) && readme.includes(T.tag) && readme.includes(T.alt), 'README does not carry the new name and taglines');
    noPageErrors(page, 'brand'); await page.context().close();
  });


  await test('X19 speaker check: reachable, answers kept apart from learner data, the message round-trips, nothing is sent automatically', async () => {
    const { parse } = require(path.join(ROOT, 'tools', 'parse-check.js'));
    const init = `window.__shared=[];window.__copied=null;window.__shareMode='ok';
      Object.defineProperty(navigator,'share',{configurable:true,get(){return window.__shareMode==='none'?undefined:async d=>{if(window.__shareMode==='abort'){const e=new Error('x');e.name='AbortError';throw e}window.__shared.push(d)}}});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__copied=t;return Promise.resolve()}},configurable:true});
      window.speechSynthesis.getVoices=()=>[];window.speechSynthesis.speak=u=>{(window.__said=window.__said||[]).push(u.text)};`;
    const page = await newPage({ state: rich(), init, viewport: { width: 390, height: 844 } });
    const learnerBefore = await getRaw(page);
    const noOverflow = async where => { const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })); assert(o.sw <= o.iw + 1, 'sideways scrolling on ' + where + ' (' + o.sw + ' > ' + o.iw + ')'); };
    const total = await page.evaluate(() => VOCAB.filter(v => !RETIRED_IDS.includes(v[5])).length);
    const lbl = () => page.textContent('#main .eyebrow');
    // the order words are offered in: words marked verify first, then the rest in deck order (new vocabulary changes this, so it is read from the app)
    const order = await page.evaluate(() => { const a = VOCAB.filter(v => !RETIRED_IDS.includes(v[5])); return [...a.filter(v => /verify/i.test(v[3])), ...a.filter(v => !/verify/i.test(v[3]))].map(v => v[5]); });
    // 1 reachable from Settings and by link; says what it is and what it does not do
    await go(page, 'settings'); assert(/Check with a speaker/.test(await mainText(page)), 'not listed under Settings');
    await go(page, 'check'); const intro = await mainText(page);
    assert(/no native speaker has checked it yet/i.test(intro) && /Your answers stay on this phone until you press Send/.test(intro) && /not religious content/.test(intro), 'intro does not say what this is');
    await noOverflow('intro');
    // 2 the words most in need of a native speaker come first
    await page.click('[data-a=chk-begin]');
    assert(/Word 1 of 10/i.test(await lbl()), 'round is not ten words');
    const first = await page.evaluate(() => document.querySelector('#main [data-a=speak]').dataset.t); assert.strictEqual(first, await page.evaluate(() => VOCAB.find(v => v[5] === 'v049')[0]), 'a "verify" word should come first');
    await page.click('#main [data-a=speak]'); assert.strictEqual((await page.evaluate(() => window.__said))[0], first, 'Hear it does not say the word');
    for (const b of ['right', 'close', 'wrong']) { const h = (await (await page.$('[data-a=chk-ans][data-r=' + b + ']')).boundingBox()).height; assert(h >= 44, b + ' button is too small to tap (' + h + 'px)'); }
    assert(!(await page.$('#chk-note')), 'the note box should only appear for Close or Wrong');
    // 3 Close asks what it should be, and Next keeps the note
    await page.click('[data-a=chk-ans][data-r=close]'); await page.fill('#chk-note', 'yisallimak'); await noOverflow('close'); await page.click('[data-a=chk-next]');
    assert(/Word 2 of 10/.test(await lbl())); await page.click('[data-a=chk-ans][data-r=right]');          // v050 right, advances at once
    assert(/Word 3 of 10/.test(await lbl()));
    await page.click('[data-a=chk-ans][data-r=wrong]'); await page.fill('#chk-note', 'line one\nline two'); await page.click('[data-a=chk-next]');   // third word
    await page.click('[data-a=chk-skip]');                                                                    // fourth word
    assert(/Word 5 of 10/.test(await lbl()));
    await page.click('[data-a=chk-back]'); await page.click('[data-a=chk-back]');                            // back to the third word
    assert.strictEqual(await page.inputValue('#chk-note'), 'line one\nline two', 'Back lost the note'); assert.strictEqual(await page.getAttribute('[data-a=chk-ans][data-r=wrong]', 'aria-pressed'), 'true');
    await page.click('[data-a=chk-stop]');
    // 4 summary, credit and the exact message
    let sum = await mainText(page); assert(new RegExp('You answered 4 of ' + total + ': 1 right, 1 close, 1 wrong, 1 skipped').test(sum), 'summary is wrong: ' + sum.slice(0, 200)); await noOverflow('summary');
    await page.fill('#chk-dial', 'Yemeni, Ibb area'); await page.check('input[name=chk-credit][value=name]'); await page.fill('#chk-name', 'Sam');
    const msg = await page.inputValue('#chk-msg'); const ver = await page.evaluate(() => APP_VERSION);
    const p = parse(msg); assert.deepStrictEqual(p.unrecognised, [], 'the message has lines nothing can read: ' + p.unrecognised.join(' / ')); assert.deepStrictEqual(p.problems, [], p.problems.join('; '));
    assert.strictEqual(p.version, ver); assert.strictEqual(p.speaks, 'Yemeni, Ibb area'); assert.deepStrictEqual(p.credit, { kind: 'name', name: 'Sam' }); assert.strictEqual(p.answered, 4);
    assert.deepStrictEqual(p.items.map(i => [i.id, i.result, i.note]), [[order[0], 'close', 'yisallimak'], [order[1], 'right', ''], [order[2], 'wrong', 'line one line two'], [order[3], 'skip', '']]);
    assert(p.items.every(i => /[؀-ۿ]/.test(i.ar)), 'each answer should carry the Arabic so the message stands alone');
    // 5 only a button press sends anything; Send uses the share sheet, falls back to copying, and a cancelled share does nothing
    assert.deepStrictEqual(await page.evaluate(() => [window.__shared.length, window.__copied]), [0, null], 'something was sent before Send was pressed');
    await page.click('[data-a=chk-send]'); await page.waitForTimeout(60); let sh = await page.evaluate(() => window.__shared); assert.strictEqual(sh.length, 1); assert.strictEqual(sh[0].text, msg, 'shared text differs from the preview');
    await page.evaluate(() => { window.__shareMode = 'abort'; }); await page.click('[data-a=chk-send]'); await page.waitForTimeout(60); assert.strictEqual(await page.evaluate(() => window.__copied), null, 'a cancelled share should not copy');
    await page.evaluate(() => { window.__shareMode = 'none'; }); await page.click('[data-a=chk-send]'); await page.waitForTimeout(60); assert.strictEqual(await page.evaluate(() => window.__copied), msg, 'without a share sheet the message should be copied');
    // 6 kept apart from learner progress and from the learner's backup
    assert.strictEqual(await getRaw(page), learnerBefore, 'learner data changed during the check');
    const stored = JSON.parse(await page.evaluate(() => localStorage.getItem('ilm-check-v1'))); assert.strictEqual(Object.keys(stored.ans).length, 4);
    await go(page, 'backup'); const bk = await page.evaluate(() => [...document.querySelectorAll('#main textarea')].map(t => t.value).join('\n')); assert(!/yisallimak|ilm-check|line one/.test(bk), 'check answers leaked into the learner backup');
    // 7 it remembers where you stopped
    await page.reload(); await go(page, 'check'); assert(new RegExp('Continue \\(4 of ' + total + ' done\\)').test(await mainText(page))); await page.click('[data-a=chk-begin]');
    assert.strictEqual(await page.evaluate(() => document.querySelector('#main [data-a=speak]').dataset.t), await page.evaluate(id => VOCAB.find(v => v[5] === id)[0], order[4]), 'Continue should offer the next unanswered word');
    // 8 words from home
    await page.click('[data-a=chk-stop]'); await page.click('[data-a=chk-homeopen]'); await noOverflow('home'); await page.fill('#chk-h-h1', 'قال'); await page.click('[data-a=chk-home-save]');
    const p2 = parse(await page.inputValue('#chk-msg')); assert.deepStrictEqual(p2.unrecognised, []); assert.deepStrictEqual(p2.home, [{ id: 'h1', text: 'قال' }]);
    // 9 a finished round offers the next ten; credit choices are honoured
    await page.check('input[name=chk-credit][value=none]'); assert.deepStrictEqual(parse(await page.inputValue('#chk-msg')).credit, { kind: 'none', name: null });
    await page.check('input[name=chk-credit][value=anon]'); assert.deepStrictEqual(parse(await page.inputValue('#chk-msg')).credit, { kind: 'anonymous', name: null });
    assert(/Check 10 more words/.test(await mainText(page)));
    // 10 start over clears it, and nothing left the device
    await page.click('[data-a=chk-reset]'); assert.strictEqual(await page.evaluate(() => localStorage.getItem('ilm-check-v1')), null); assert(/\bStart\b/.test(await mainText(page)));
    const origin = new URL(BASE).origin; const ext = page.reqs.filter(u => !u.startsWith(origin) && !/^(data|blob|about):/.test(u)); assert.deepStrictEqual(ext, [], 'external requests: ' + ext.join(', '));
    // 11 a damaged saved check cannot break the page
    await page.evaluate(() => localStorage.setItem('ilm-check-v1', '{"ans":{"v001":{"r":"<img src=x>"},"zzz":1,"v002":{"r":"right","note":' + JSON.stringify('x'.repeat(900)) + '}},"home":{"h9":"x"},"credit":"<b>"}'));
    await page.reload(); await go(page, 'check'); await page.click('[data-a=chk-begin]'); await page.click('[data-a=chk-stop]'); const bad = parse(await page.inputValue('#chk-msg'));
    assert.deepStrictEqual(bad.unrecognised, []); assert.deepStrictEqual(bad.items.map(i => i.id), ['v002']); assert(bad.items[0].note.length <= 300); assert.strictEqual(bad.credit.kind, 'anonymous');
    noPageErrors(page, 'speaker check'); await page.context().close();
  });

  await test('X20 stories and sources: sorted by where each story comes from, honest tags, words speak, nothing sent, learner data untouched', async () => {
    const init = `window.__said=[];window.speechSynthesis.getVoices=()=>[];window.speechSynthesis.speak=u=>{window.__said.push(u.text)};`;
    const page = await newPage({ state: rich(), init, viewport: { width: 390, height: 844 } });
    const learnerBefore = await getRaw(page);
    const noOverflow = async where => { const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })); assert(o.sw <= o.iw + 1, 'sideways scrolling on ' + where + ' (' + o.sw + ' > ' + o.iw + ')'); };
    // 1 reachable from the Library page, says what it is
    await go(page, 'library'); assert(/Stories and sources/.test(await mainText(page)), 'not listed under Library');
    await go(page, 'stories'); const intro = await mainText(page);
    assert(/Stories and where they come from/.test(intro) && /three-question test/i.test(intro) && /reasons for revelation/i.test(intro), 'intro missing');
    assert(/not about whose version is right/i.test(intro), 'tone line missing');
    assert(/Is there a surah and verse number/.test(intro) && /check the tag/i.test(intro), 'the three-question test is incomplete');
    // 2 the data is sound
    const d = await page.evaluate(() => ({
      st: STORIES, voc: VOCAB.filter(v => /^v0(5[1-9]|60)$/.test(v[5])), v009: VOCAB.find(v => v[5] === 'v009'), tags: Object.keys(TAGS), quiz: QB.stories, ids: VOCAB.map(v => v[5])
    }));
    assert.strictEqual(d.st.length, 6, 'six stories expected');
    assert.deepStrictEqual(d.st.map(s => s.id), ['elephant', 'crow', 'cow', 'spider', 'cave', 'birds']);
    const hasArabic = s => /[؀-ۿ]/.test(s);
    for (const s of d.st) {
      assert(s.says.length && s.says.every(l => l.length > 10), s.id + ': says');
      assert(s.verses.length && s.verses.every(v => /^\d+:\d+$/.test(v[0]) && +v[0].split(':')[0] === s.surah && hasArabic(v[1])), s.id + ': verse refs must match the surah and carry Arabic');
      assert(s.words.length >= 2 && s.words.every(w => hasArabic(w[0]) && w[1] && w[2]), s.id + ': words');
      assert(s.notes.length >= 3 && s.notes.every(n => d.tags.includes(n[0]) || 'LRK'.includes(n[0])), s.id + ': notes need a known tag');
      assert(s.notes.some(n => d.tags.includes(n[0])), s.id + ': needs at least one evidence tag');
      assert(/^AI-written\. Not yet checked/.test(s.rev), s.id + ': review status must say it is not checked');
      assert(/not checked|Not checked/.test(s.occ) || /^None is needed/.test(s.occ), s.id + ': occasion of revelation line');
      { const { rev, ...rest } = s; assert(!/\b(verified by|reviewed by|approved by|checked by (a )?(scholar|native))\b/i.test(JSON.stringify(rest)), s.id + ': must not claim a review that has not happened'); }
    }
    const by = Object.fromEntries(d.st.map(s => [s.id, s]));
    assert.strictEqual(by.spider.kind, 'p'); assert(/parable/.test(by.spider.src), 'the spider card must say parable');
    assert(/later tradition/.test(by.cave.src) && by.cave.adds && by.cave.notes.some(n => n[0] === 'X' && /not in the Quran/.test(n[1])), 'the cave card must separate the Quran from later tradition and mark the dispute');
    assert(/pigeon is not/.test(by.birds.src), 'the pigeon must be marked as not in the Quran');
    assert(!/spider|dove|pigeon/i.test(by.cave.says.join(' ')), 'the cave "what the Quran says" must not mention a spider or doves');
    for (const k of ['elephant', 'crow', 'cow']) assert.strictEqual(by[k].kind, 'q');
    // 3 vocabulary cards: ten new, unique, each one is a word on a story card
    assert.deepStrictEqual(d.voc.map(v => v[5]), ['v051', 'v052', 'v053', 'v054', 'v055', 'v056', 'v057', 'v058', 'v059', 'v060']);
    assert.strictEqual(new Set(d.ids).size, d.ids.length, 'duplicate vocabulary ids');
    const storyWords = new Set(d.st.flatMap(s => s.words.map(w => w[0])));
    for (const v of d.voc) assert(storyWords.has(v[0]), v[1] + ' is not on a story card');
    assert(storyWords.has(d.v009[0]), 'bayt on the spider card should match v009');
    assert.strictEqual(d.voc.find(v => v[5] === 'v060')[3], 'Cross-dialect, verify', 'the pigeon word must stay marked verify');
    // 4 quiz set
    assert.strictEqual(d.quiz.q.length, 8); for (const q of d.quiz.q) { assert(q.o.length === 4 && q.a >= 0 && q.a < 4 && q.w, 'quiz question shape: ' + q.q); assert.strictEqual(new Set(q.o).size, 4, 'duplicate options: ' + q.q); }
    // 5 each story renders fully, fits a phone, and the tabs work
    const seen = new Set();
    for (let i = 0; i < d.st.length; i++) {
      await page.click(`.tabs [data-a=st-sel][data-i="${i}"]`); const tx = await mainText(page), s = d.st[i];
      assert(tx.includes(s.title) && tx.includes(s.src) && /What the Quran says/.test(tx) && /The Arabic/.test(tx) && /Words to learn/.test(tx) && /Notes by evidence type/.test(tx) && /Review status/.test(tx), s.id + ': card incomplete');
      assert(await page.evaluate(() => document.querySelectorAll('#main .tag').length) >= 2, s.id + ': tags not shown');
      assert(!seen.has(tx), s.id + ': identical to another card'); seen.add(tx);
      await noOverflow(s.id);
    }
    // 6 only the cave card has the "later narrations" box
    await page.click('.tabs [data-a=st-sel][data-i="4"]'); assert(/What later narrations add \(not in the Quran\)/.test(await mainText(page)));
    await page.click('.tabs [data-a=st-sel][data-i="3"]'); assert(!/What later narrations add/.test(await mainText(page)));
    { const glance = await page.evaluate(() => document.querySelector('#main table').innerText); for (const s of d.st) assert(glance.includes(s.src), 'the at-a-glance table should say where ' + s.id + ' comes from'); }
    await page.click('.tabs [data-a=st-sel][data-i="1"]'); assert(/The crow and the first burial/.test(await mainText(page)));
    // 7 Hear it speaks the word
    await page.evaluate(() => { window.__said.length = 0; }); await page.click('#main [data-a=speak]');
    assert.strictEqual((await page.evaluate(() => window.__said))[0], d.st[1].words[0][0], 'Hear should say the first word of the card');
    // 8 the quiz opens
    await page.click('[data-a=quiz-start][data-k=stories]'); await page.waitForTimeout(120); const qt = await mainText(page); assert(/stories and sources · question 1 of 8/i.test(qt), 'quiz did not open: ' + qt.slice(0, 80));
    // 9 nothing changed in learner data, nothing left the device, no errors
    assert.strictEqual(await getRaw(page), learnerBefore, 'visiting the stories changed learner data');
    const origin = new URL(BASE).origin; const ext = page.reqs.filter(u => !u.startsWith(origin) && !/^(data|blob|about):/.test(u)); assert.deepStrictEqual(ext, [], 'external requests: ' + ext.join(','));
    noPageErrors(page, 'stories'); await page.context().close();
  });

  await browser.close(); srv.close();
  const pass = results.filter(r => r.ok).length, fail = results.length - pass;
  console.log('\n' + pass + ' passed, ' + fail + ' failed, ' + results.length + ' total');
  if (process.env.RESULTS_OUT) fs.writeFileSync(process.env.RESULTS_OUT, JSON.stringify({ ranAt: new Date().toISOString(), pass, fail, results }, null, 1));
  process.exit(fail ? 1 : 0);
}
main().catch(e => { console.error(e); process.exit(2); });
