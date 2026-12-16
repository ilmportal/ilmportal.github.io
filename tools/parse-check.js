#!/usr/bin/env node
/* Reads a message sent from the Open Ilm "Check with a speaker" page and prints it as JSON, so each answer can be
   applied to the content and logged. It is strict on purpose: any line it does not understand is reported under
   "unrecognised", so a garbled or edited message is noticed instead of guessed at.

   Usage:  node tools/parse-check.js < message.txt

   The format (written by chkMessage() in app.js):
     Open Ilm check (VERSION)
     Speaks: free text
     Credit: as a native speaker, no name | use my first name: NAME | do not mention me
     Answered N: A right, B close, C wrong, D skipped
     <blank>
     v049 <Arabic> = RIGHT|CLOSE|WRONG|SKIP | optional note        (one per word)
     <blank>
     From home:                                                    (optional)
     h1 | free text
     <blank>
     Sent from the Open Ilm speaker check. Nothing else is included. */
'use strict';
function parse(text) {
  const out = { version: null, speaks: null, credit: null, answered: null, counts: null, items: [], home: [], unrecognised: [], problems: [] };
  let inHome = false;
  for (const raw of String(text).replace(/\r/g, '').split('\n')) {
    const line = raw.trim(); if (!line) { continue; }
    let m;
    if ((m = line.match(/^Open Ilm check \(([^)]+)\)$/))) { out.version = m[1]; continue; }
    if ((m = line.match(/^Speaks: (.+)$/))) { out.speaks = m[1] === 'not said' ? null : m[1]; continue; }
    if ((m = line.match(/^Credit: (.+)$/))) {
      if (m[1] === 'as a native speaker, no name') out.credit = { kind: 'anonymous', name: null };
      else if (m[1] === 'do not mention me') out.credit = { kind: 'none', name: null };
      else if ((m = m[1].match(/^use my first name: (.+)$/))) out.credit = { kind: 'name', name: m[1] };
      else out.unrecognised.push(line);
      continue;
    }
    if ((m = line.match(/^Answered (\d+): (\d+) right, (\d+) close, (\d+) wrong, (\d+) skipped$/))) { out.answered = +m[1]; out.counts = { right: +m[2], close: +m[3], wrong: +m[4], skip: +m[5] }; continue; }
    if (line === 'From home:') { inHome = true; continue; }
    if (line === 'Sent from the Open Ilm speaker check. Nothing else is included.') { continue; }
    if (!inHome && (m = line.match(/^(v\d{3}) (.+?) = (RIGHT|CLOSE|WRONG|SKIP)(?: \| (.*))?$/))) { out.items.push({ id: m[1], ar: m[2], result: m[3].toLowerCase(), note: m[4] || '' }); continue; }
    if (inHome && (m = line.match(/^(h\d) \| (.+)$/))) { out.home.push({ id: m[1], text: m[2] }); continue; }
    out.unrecognised.push(line);
  }
  if (out.version === null) out.problems.push('no version line');
  if (out.counts) {
    const c = { right: 0, close: 0, wrong: 0, skip: 0 }; out.items.forEach(i => c[i.result]++);
    if (JSON.stringify(c) !== JSON.stringify(out.counts)) out.problems.push('the counts in the header do not match the answers listed');
    if (out.answered !== out.items.length) out.problems.push('"Answered ' + out.answered + '" but ' + out.items.length + ' answers are listed');
  } else out.problems.push('no "Answered" line');
  if (new Set(out.items.map(i => i.id)).size !== out.items.length) out.problems.push('the same word appears twice');
  return out;
}
module.exports = { parse };
if (require.main === module) {
  let s = ''; process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => { s += d; });
  process.stdin.on('end', () => { const r = parse(s); console.log(JSON.stringify(r, null, 2)); process.exit(r.unrecognised.length || r.problems.length ? 1 : 0); });
}
