(()=>{
'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad2=n=>String(n).padStart(2,'0');
const fmt=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>fmt(new Date());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return fmt(d)};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const niceDate=s=>parse(s).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
/* Display spelling for the Quran companion when vowel marks are off: drop tatweel and marks, turn the dagger alif into a real alif
   (standard spelling) except where standard spelling leaves it out, and turn hamzat al-waṣl into alif. */
const NO_ALIF=new Set(['ٱلرحمن','إله']);
const STRIP=/[ؐ-ًؚ-ٰٟۖ-ۭ]/g;

/* ---------- state ---------- */
/* Storage keys and the export's app id are stable data identifiers, not the brand name: renaming them would orphan saved progress and old backups. */
const KEY='ilm-portal-share-v1',KEY_PREV=KEY+'-previous',KEY_DMG=KEY+'-damaged',KEY_PRE2=KEY+'-before-v2';
let S, storageOK=true, loadNote='', prevMem=null;
const blank=()=>({v:SCHEMA,start:today(),settings:{newPerDay:8,src:'both',skin:'manuscript',track:'beginner'},log:{},cards:{},newCount:{},quiz:[],cando:{},imm:{},journal:[],lessons:[],letters:{},custom:[],trace:{},lastExport:null,dirty:0,texts:{notes:{},custom:[],qa:{}}});

/* ---------- validation, migration, merge ----------
   Every piece of data that enters the app from storage or from an import goes through normalize(). It returns a clean,
   typed copy and never touches the live state. With strict=true (imports) the first invalid record throws, so a bad
   file is rejected whole. With strict=false (loading saved data) bad records are dropped and counted. */
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const okDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='2000-01-01'&&s<='2100-12-31'&&fmt(parse(s))===s;
const clamp=(x,lo,hi,def)=>{x=(typeof x==='string'&&x.trim()==='')||x===null||typeof x==='boolean'||typeof x==='object'?NaN:Number(x);return Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):def};
const cint=(x,lo,hi,def)=>Math.round(clamp(x,lo,hi,def));
const cstr=(x,max)=>typeof x==='string'?x.slice(0,max):'';
const okKey=k=>typeof k==='string'&&k!=='__proto__'&&k!=='constructor'&&k!=='prototype'&&k.length>0&&k.length<=60;
const ID_RE=/^[A-Za-z][A-Za-z0-9_-]{0,40}$/;
const hasOwn=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function normalize(d,strict){
  const warn=[];const bad=m=>{if(strict)throw new Error(m);warn.push(m)};
  if(!isObj(d))throw new Error('This is not an Open Ilm export. It should be one JSON object.');
  if(d.v!==1&&d.v!==2)throw new Error('This is not an Open Ilm export (missing or unknown version).');
  if(!isObj(d.cards))throw new Error('This is not a usable Open Ilm export: "cards" is missing or is not an object.');
  const coll=(k,arr)=>{const v=d[k];if(v===undefined)return arr?[]:{};if(arr?Array.isArray(v):isObj(v))return v;bad('"'+k+'" has the wrong shape.');return arr?[]:{}};
  const o=blank();
  if(okDate(d.start))o.start=d.start;else if(strict||d.start!==undefined)bad('"start" is not a valid date (expected YYYY-MM-DD).');
  const s=isObj(d.settings)?d.settings:{};if(d.settings!==undefined&&!isObj(d.settings))bad('"settings" has the wrong shape.');
  const st=o.settings;
  st.newPerDay=[4,6,8,10,15,20].includes(+s.newPerDay)?+s.newPerDay:8;
  st.src=['both','letters','vocab'].includes(s.src)?s.src:'both';
  st.skin=SKINS.some(x=>x[0]===s.skin)?s.skin:'manuscript';
  st.track=s.track==='heritage'?'heritage':'beginner';
  if(typeof s.voice==='string'&&s.voice.length<=300)st.voice=s.voice;
  if(s.voiceSet===true)st.voiceSet=true;
  if(s.rate!==undefined&&clamp(s.rate,.4,1.5,0)>0)st.rate=clamp(s.rate,.4,1.5,.75);
  if(typeof s.holdWords==='boolean')st.holdWords=s.holdWords;
  /* cards: old position-based ids (L0, V12) become permanent ids */
  for(const [id0,c] of Object.entries(coll('cards'))){
    if(!okKey(id0)||!ID_RE.test(id0)){bad('A card id is not valid: "'+String(id0).slice(0,24)+'".');continue}
    const id=hasOwn(LEGACY_IDS,id0)?LEGACY_IDS[id0]:id0;
    if(!isObj(c)||!okDate(c.due)){bad('Card '+id0+' has no valid due date.');continue}
    const r={ef:clamp(c.ef,1.3,4,2.5),int:cint(c.int,0,3650,0),reps:cint(c.reps,0,1000,0),lapses:cint(c.lapses,0,1000,0),due:c.due};
    if(okDate(c.first))r.first=c.first;if(okDate(c.last))r.last=c.last;
    const m=o.cards[id];if(!m||(r.last||'')>(m.last||''))o.cards[id]=r;
  }
  for(const [k,l] of Object.entries(coll('log'))){
    if(!okKey(k)||!okDate(k)||!isObj(l)){bad('A log entry is not valid: "'+String(k).slice(0,12)+'".');continue}
    const r={tutor:cint(l.tutor!==undefined?l.tutor:l.chat,0,1440,0),portal:cint(l.portal,0,1440,0),rev:cint(l.rev,0,100000,0)};
    if(l.lesson!==undefined&&l.lesson!==null&&l.lesson!==''&&clamp(l.lesson,0,1e5,-1)>=0)r.lesson=cint(l.lesson,0,1e5,0);
    if(isObj(l.conf)){const c={};['islam','script','speak'].forEach(x=>{if(l.conf[x]!==undefined)c[x]=cint(l.conf[x],1,5,3)});if(Object.keys(c).length)r.conf=c}
    if(typeof l.note==='string')r.note=l.note.slice(0,400);
    o.log[k]=r;
  }
  for(const [k,v] of Object.entries(coll('newCount'))){if(okKey(k)&&okDate(k))o.newCount[k]=cint(v,0,1000,0);else bad('A daily new-card count is not valid.')}
  for(const q of coll('quiz',1).slice(-5000)){
    if(!isObj(q)||!/^[A-Za-z0-9_-]{1,30}$/.test(q.k||'')||!okDate(q.ts)||!(clamp(q.n,1,500,0)>=1)||!(clamp(q.s,0,500,-1)>=0)){bad('A quiz result is not valid.');continue}
    const n=cint(q.n,1,500,1);o.quiz.push({k:q.k,s:cint(q.s,0,n,0),n,ts:q.ts})}
  for(const [k,v] of Object.entries(coll('cando'))){if(/^m([0-9]|1[01])-[0-4]$/.test(k)){if(v===true)o.cando[k]=true}else bad('A can-do key is not valid: "'+String(k).slice(0,12)+'".')}
  for(const [k,v] of Object.entries(coll('imm'))){
    if(!okKey(k)||!ID_RE.test(k)||!isObj(v)){bad('A Dearborn tracker entry is not valid.');continue}
    o.imm[k]={done:v.done===true,ver:okDate(v.ver)?v.ver:'',note:cstr(v.note,500)}}
  for(const j of coll('journal',1).slice(0,5000)){
    if(!isObj(j)||!okDate(j.d)||typeof j.t!=='string'||!j.t.trim()){bad('A journal entry is not valid.');continue}
    o.journal.push({d:j.d,p:cstr(j.p,200),t:j.t.slice(0,6000),c:cint(j.c,0,10,5),r:cint(j.r,0,10,5),q:cint(j.q,0,999,0),g:cstr(j.g,30)||'Question'})}
  for(const l of coll('lessons',1).slice(0,5000)){
    if(!isObj(l)||!okDate(l.d)||!(clamp(l.n,0,1e5,-1)>=0)){bad('A lesson record is not valid.');continue}
    o.lessons.push({n:cint(l.n,0,1e5,0),topics:cstr(l.topics,200),d:l.d})}
  for(const [k,v] of Object.entries(coll('letters'))){
    if(!LETTERS.some(x=>x[0]===k)||!isObj(v)){bad('A letter record is not valid.');continue}
    const r={rec:v.rec===true,wrote:cint(v.wrote,0,1e5,0)};if(v.last==='good'||v.last==='redo')r.last=v.last;o.letters[k]=r}
  const seen=new Set();
  for(const c of coll('custom',1).slice(0,5000)){
    if(!isObj(c)||typeof c.id!=='string'||!ID_RE.test(c.id)||typeof c.ar!=='string'||!c.ar.trim()||typeof c.en!=='string'){bad('A custom card is not valid.');continue}
    if(seen.has(c.id))continue;seen.add(c.id);
    o.custom.push({id:c.id,ar:c.ar.slice(0,200),tr:cstr(c.tr,200),en:c.en.slice(0,300),reg:cstr(c.reg,60)||'Custom',note:cstr(c.note,300)})}
  for(const [k,v] of Object.entries(coll('trace'))){
    if(!okKey(k)||k.length>40||!isObj(v)){bad('A trace record is not valid.');continue}
    o.trace[k]={n:cint(v.n,0,1e5,0),best:cint(v.best,0,100,0)}}
  const tx=isObj(d.texts)?d.texts:{};if(d.texts!==undefined&&!isObj(d.texts))bad('"texts" has the wrong shape.');
  for(const [k,v] of Object.entries(isObj(tx.notes)?tx.notes:{}))if(okKey(k)&&ID_RE.test(k)&&typeof v==='string')o.texts.notes[k]=v.slice(0,600);
  for(const [k,v] of Object.entries(isObj(tx.qa)?tx.qa:{}))if(okKey(k)&&ID_RE.test(k)&&typeof v==='string')o.texts.qa[k]=v.slice(0,800);
  const tseen=new Set();
  for(const t of (Array.isArray(tx.custom)?tx.custom:[]).slice(0,2000)){
    if(!isObj(t)||typeof t.id!=='string'||!ID_RE.test(t.id)||typeof t.ar!=='string'||!t.ar.trim()){bad('A saved text is not valid.');continue}
    if(tseen.has(t.id))continue;tseen.add(t.id);
    const w=(Array.isArray(t.w)?t.w:[]).filter(x=>Array.isArray(x)&&x.length>=3&&typeof x[0]==='string').slice(0,60).map(x=>[cstr(x[0],80),cstr(x[1],80),cstr(x[2],120),['sure','likely','unsure'].includes(x[3])?x[3]:'unsure']);
    o.texts.custom.push({id:t.id,who:cstr(t.who,40)||'Speaker',ar:t.ar.slice(0,300),en:cstr(t.en,300)||'Not provided.',w,read:cstr(t.read,300)||'Added by you. Ask a native speaker.',q:cstr(t.q,300)||'What does this mean, and how do you say it?'})}
  o.lastExport=okDate(d.lastExport)?d.lastExport:null;o.dirty=cint(d.dirty,0,1e6,0);o.v=SCHEMA;
  return {state:o,warn};
}
/* Merge rules (also shown to the learner on the Backup page). inc is already normalized. cur is changed in place.
   Settings, plan start date and last-export date always stay as they are on this device. */
function mergeInto(cur,inc){
  const R={};const cnt=(k,f)=>{R[k]=R[k]||{add:0,upd:0};R[k][f]++};
  for(const [id,c] of Object.entries(inc.cards)){const m=cur.cards[id];
    if(!m){cur.cards[id]=c;cnt('cards','add')}
    else{const a=m.last||'',b=c.last||'';if(b>a||(b===a&&c.reps>m.reps)){cur.cards[id]=c;cnt('cards','upd')}}}
  for(const [k,l] of Object.entries(inc.log)){const m=cur.log[k];if(!m){cur.log[k]=l;cnt('log','add');continue}
    let ch=false;['tutor','portal','rev'].forEach(f=>{if(l[f]>m[f]){m[f]=l[f];ch=true}});
    if(m.lesson===undefined&&l.lesson!==undefined){m.lesson=l.lesson;ch=true}
    if(!m.conf&&l.conf){m.conf=l.conf;ch=true}
    if(!m.note&&l.note){m.note=l.note;ch=true}
    if(ch)cnt('log','upd')}
  for(const [k,v] of Object.entries(inc.newCount)){if((cur.newCount[k]||0)<v){cur.newCount[k]=v}}
  const qk=q=>[q.k,q.ts,q.s,q.n].join('|');const qs=new Set(cur.quiz.map(qk));
  inc.quiz.forEach(q=>{if(!qs.has(qk(q))){cur.quiz.push(q);qs.add(qk(q));cnt('quiz','add')}});cur.quiz.sort((a,b)=>a.ts<b.ts?-1:a.ts>b.ts?1:0);
  for(const k of Object.keys(inc.cando)){if(!cur.cando[k]){cur.cando[k]=true;cnt('cando','add')}}
  for(const [k,v] of Object.entries(inc.imm)){const m=cur.imm[k];if(!m){cur.imm[k]=v;cnt('imm','add');continue}
    let ch=false;if(v.done&&!m.done){m.done=true;ch=true}if(v.ver>m.ver){m.ver=v.ver;ch=true}if(!m.note&&v.note){m.note=v.note;ch=true}if(ch)cnt('imm','upd')}
  const jk=j=>[j.d,j.g,j.t].join('|');const js=new Set(cur.journal.map(jk));
  inc.journal.forEach(j=>{if(!js.has(jk(j))){cur.journal.push(j);js.add(jk(j));cnt('journal','add')}});cur.journal.sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0);
  const lk=l=>l.n+'|'+l.d;const ls=new Set(cur.lessons.map(lk));
  inc.lessons.forEach(l=>{if(!ls.has(lk(l))){cur.lessons.push(l);ls.add(lk(l));cnt('lessons','add')}});
  for(const [k,v] of Object.entries(inc.letters)){const m=cur.letters[k];if(!m){cur.letters[k]=v;cnt('letters','add');continue}
    let ch=false;if(v.rec&&!m.rec){m.rec=true;ch=true}if(v.wrote>m.wrote){m.wrote=v.wrote;ch=true}if(!m.last&&v.last){m.last=v.last;ch=true}if(ch)cnt('letters','upd')}
  inc.custom.forEach(c=>{if(!cur.custom.some(x=>x.id===c.id||(x.ar===c.ar&&x.en===c.en))){cur.custom.push(c);cnt('custom','add')}});
  for(const [k,v] of Object.entries(inc.trace)){const m=cur.trace[k];if(!m){cur.trace[k]=v;cnt('trace','add')}else if(v.n>m.n||v.best>m.best){m.n=Math.max(m.n,v.n);m.best=Math.max(m.best,v.best);cnt('trace','upd')}}
  inc.texts.custom.forEach(t=>{if(!cur.texts.custom.some(x=>x.id===t.id)){cur.texts.custom.push(t);cnt('texts','add')}});
  ['notes','qa'].forEach(f=>{for(const [k,v] of Object.entries(inc.texts[f])){if(v&&!cur.texts[f][k]){cur.texts[f][k]=v;cnt('texts','add')}}});
  return R;
}
const MERGE_LABEL={cards:'cards',log:'daily logs',quiz:'quiz results',cando:'can-do ticks',imm:'tracker items',journal:'journal entries',lessons:'lessons',letters:'letters',custom:'custom cards',trace:'trace records',texts:'texts and notes'};
const mergeSummary=R=>{const p=Object.entries(R).map(([k,v])=>{const a=[];if(v.add)a.push(v.add+' added');if(v.upd)a.push(v.upd+' updated');return a.length?MERGE_LABEL[k]+': '+a.join(', '):''}).filter(Boolean);return p.length?p.join('; ')+'.':'Nothing new: this device already had everything in that file.'};

/* ---------- storage ---------- */
function persist(){const was=storageOK;try{localStorage.setItem(KEY,JSON.stringify(S));storageOK=true}catch(e){storageOK=false;if(was)toast('Your progress could not be saved. Export a backup before you leave.')}badge();return storageOK}
function save(){S.dirty=(S.dirty||0)+1;persist()}
/* A recoverable copy of current progress, kept before an import replaces or merges anything (and before a restore). */
function keepPrevious(reason){
  const rec={at:new Date().toISOString(),reason,data:JSON.parse(JSON.stringify(S))};prevMem=rec;
  try{localStorage.setItem(KEY_PREV,JSON.stringify(rec));return true}catch(e){return false}}
function readPrevious(){if(prevMem)return prevMem;try{const r=JSON.parse(localStorage.getItem(KEY_PREV)||'null');return r&&isObj(r)&&isObj(r.data)?r:null}catch(e){return null}}
function load(){
  let raw=null;
  try{raw=localStorage.getItem(KEY);if(raw===null){localStorage.setItem(KEY+'-probe','1');localStorage.removeItem(KEY+'-probe')}}catch(e){storageOK=false}
  if(raw){
    try{
      const d=JSON.parse(raw),n=normalize(d,false);S=n.state;
      if(d.v!==SCHEMA){try{if(localStorage.getItem(KEY_PRE2)===null)localStorage.setItem(KEY_PRE2,raw)}catch(e){}persist()}
      if(n.warn.length){loadNote='repaired';try{localStorage.setItem(KEY_DMG,raw)}catch(e){}persist()}
      return}
    catch(e){loadNote='damaged';try{localStorage.setItem(KEY_DMG,raw)}catch(_){}}
  }
  S=blank();
}
const SKINS=[["manuscript", "Classic", ["#E8ECE9", "#A32E1C", "#23495C"]], ["yemen", "Yemen", ["#ECEDEB", "#B01E2B", "#2B3A42"]], ["islam", "Islam", ["#E8EEEA", "#1E6A4B", "#8C6A12"]], ["egypt", "Egypt", ["#F0ECE0", "#0B6B73", "#8A5A00"]], ["lebanon", "Lebanon", ["#F3F2EC", "#2B6A3C", "#A3262D"]], ["iraq", "Iraq", ["#ECEFF3", "#1D4F91", "#8F6A10"]], ["levant", "Levant", ["#EFEEE5", "#5C6B14", "#9C4326"]]];
function badge(){
  const sb=$('#storebar');
  if(sb){const m=[];
    if(!storageOK)m.push('<b>Your progress is not being saved.</b> This browser is blocking storage (private browsing or a privacy setting). Anything you do now will be lost when you close this page. Open <a href="#backup">Backup and handoff</a> and use Download before you leave.');
    if(loadNote==='damaged')m.push('<b>Your saved progress could not be read.</b> A copy of it was kept. Open <a href="#backup">Backup and handoff</a>, Recovery, to see it.');
    if(loadNote==='repaired')m.push('<b>Some saved records were damaged and were left out.</b> A copy of the original was kept. See <a href="#backup">Backup and handoff</a>, Recovery.');
    sb.hidden=!m.length;sb.innerHTML=m.join('<br>')}
  const b=$('#savebadge');if(!b)return;const sk=S.settings.skin||'manuscript';
  b.innerHTML='<label class="skin-sel">Theme<select data-ch="skin" aria-label="Colour theme">'+SKINS.map(x=>`<option value="${x[0]}" ${sk===x[0]?'selected':''}>${x[1]}</option>`).join('')+'</select></label>'+(storageOK?'Saved in this browser only.':'<b>Browser storage unavailable.</b>')+'<br>'+(S.dirty?S.dirty+' change'+(S.dirty>1?'s':'')+' since last export. ':'')+'<a href="#backup">Export a backup</a>.'}
const dayNum=()=>Math.floor((parse(today())-parse(S.start))/864e5)+1;
const monthIdx=()=>Math.max(0,Math.min(11,Math.floor((dayNum()-1)/30.42)));
const dayLog=(d=today())=>S.log[d]||(S.log[d]={tutor:0,portal:0,rev:0});
let toastT; function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3600)}
const SP={key:null,n:0};
const arVoices=()=>{try{return speechSynthesis.getVoices().filter(v=>v.lang&&/^ar/i.test(v.lang))}catch(e){return[]}};
function pickVoice(){try{const vs=speechSynthesis.getVoices(),id=S.settings.voice;return vs.find(v=>v.voiceURI===id)||arVoices()[0]||null}catch(e){return null}}
function spUI(){document.querySelectorAll('[data-a="speak"]').forEach(b=>{if(!b.dataset.lab)b.dataset.lab=b.textContent;const on=SP.key!==null&&b.dataset.t===SP.key;b.classList.toggle('on',on);b.textContent=on?'■ Stop':b.dataset.lab});document.querySelectorAll('[data-a="speak-row"]').forEach(r=>r.classList.toggle('speaking',SP.key!==null&&r.dataset.t===SP.key))}
function spStop(){SP.n++;SP.key=null;try{speechSynthesis.cancel()}catch(e){}spUI()}
function speak(t,voiceURI){try{
  if(SP.key===t&&!voiceURI){spStop();return}
  spStop();const id=SP.n;
  const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';u.rate=+S.settings.rate||.75;
  const vs=speechSynthesis.getVoices(),v=(voiceURI&&vs.find(x=>x.voiceURI===voiceURI))||pickVoice();
  if(v){u.voice=v;if(v.lang)u.lang=v.lang}else toast('No Arabic voice found on this device. Open Voice and audio for help, or use a native speaker or Quran.com audio.');
  const done=()=>{if(SP.n===id){SP.key=null;spUI()}};u.onend=done;u.onerror=done;
  SP.key=voiceURI?null:t;spUI();speechSynthesis.speak(u)}catch(e){toast('Speech is not available here.')}}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);toast('Copied.');return true}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,t.length);const ok=document.execCommand('copy');ta.remove();if(ok){toast('Copied.');return true}}catch(e){}
  toast('Copy blocked. Tap Select all, copy the text yourself, or use Download.');return false}

/* ---------- deck and scheduling ---------- */
function deck(){
  const L=LETTERS.map(l=>({id:l[6],kind:'letter',ar:l[0],tr:l[1],en:l[2],reg:'Alphabet',note:l[4]+'. '+(LETTER_TIPS[l[0]]||'')}));
  const V=VOCAB.map(v=>({id:v[5],kind:'vocab',ar:v[0],tr:v[1],en:v[2],reg:v[3],note:v[4]}));
  return [...L,...V,...S.custom.map(c=>({...c,kind:'vocab'}))];
}
function dueIds(){const t=today(),ids=new Set(deck().map(c=>c.id));return Object.entries(S.cards).filter(([id,c])=>ids.has(id)&&c.due<=t).sort((a,b)=>a[1].due<b[1].due?-1:1).map(e=>e[0])}
const MAP_BASE={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ؤ':'و','ئ':'ي','ة':'ه'};
function baseLetters(ar){const out=new Set();for(const c0 of ar.replace(STRIP,'')){const ch=MAP_BASE[c0]||c0,L=LETTERS.find(l=>l[0]===ch);if(L)out.add(L[6])}return out}
const holdOn=()=>S.settings.holdWords!==undefined?S.settings.holdWords:S.settings.track!=='heritage';
/* A starter word is offered as a new card only after the learner has met every letter in it (unless held-back words are turned off). */
function readable(c){if(c.kind!=='vocab'||!/^v\d/.test(c.id)||!holdOn())return true;for(const id of baseLetters(c.ar))if(!S.cards[id])return false;return true}
function newIds(){
  const t=today(),dk=deck(),left=Math.max(0,S.settings.newPerDay-(S.newCount[t]||0)),src=S.settings.src;
  const nl=dk.filter(c=>!S.cards[c.id]&&c.kind==='letter'&&src!=='vocab').map(c=>c.id);
  const nv=dk.filter(c=>!S.cards[c.id]&&c.kind==='vocab'&&src!=='letters'&&readable(c)).map(c=>c.id);
  const out=[];for(let i=0;out.length<left&&(i<nl.length||i<nv.length);i++){if(i<nl.length&&out.length<left)out.push(nl[i]);if(i<nv.length&&out.length<left)out.push(nv[i])}
  return out;
}
function rate(id,q){
  const t=today(),isNew=!S.cards[id];
  const c=S.cards[id]||(S.cards[id]={ef:2.5,int:0,reps:0,lapses:0,due:t,first:t});
  if(isNew)S.newCount[t]=(S.newCount[t]||0)+1;
  if(q===0){c.reps=0;c.int=0;c.lapses++;c.ef=Math.max(1.3,c.ef-.2);c.due=t}
  else if(q===1){c.int=Math.max(1,Math.round((c.int||1)*1.2));c.ef=Math.max(1.3,c.ef-.15);c.due=addDays(t,c.int)}  /* Hard: recalled with effort. Does not count as a success. */
  else{
    if(q===2)c.int=c.reps===0?1:c.reps===1?3:Math.round(c.int*c.ef);
    else{c.int=c.reps===0?3:c.reps===1?6:Math.round(c.int*c.ef*1.3);c.ef+=.1}
    c.reps++;c.due=addDays(t,c.int);
  }
  c.last=t;dayLog().rev=(dayLog().rev||0)+1;save();
}
/* Learned: recalled with Good or Easy on two reviews in a row, and the next review is at least 3 days away. Mature: next review 21+ days away. */
const isLearned=c=>!!c&&c.reps>=2&&c.int>=3;
const stat=()=>{const dk=deck(),L=dk.filter(c=>c.kind==='letter'),V=dk.filter(c=>c.kind==='vocab');
  const lrn=a=>a.filter(c=>isLearned(S.cards[c.id])).length, mat=a=>a.filter(c=>S.cards[c.id]&&S.cards[c.id].int>=21).length;
  return {L:L.length,V:V.length,Ll:lrn(L),Vl:lrn(V),Lm:mat(L),Vm:mat(V),due:dueIds().length,fresh:newIds().length}};
function streak(){let n=0,d=today();const act=x=>{const l=S.log[x];return l&&(l.tutor+l.portal>0||l.rev>0)};if(!act(d))d=addDays(d,-1);while(act(d)){n++;d=addDays(d,-1)}return n}
const quizAvg=()=>{const q=S.quiz.slice(-5);return q.length?q.reduce((a,x)=>a+x.s/x.n,0)/q.length:null};
const latestQuiz=k=>{for(let i=S.quiz.length-1;i>=0;i--)if(S.quiz[i].k===k)return S.quiz[i];return null};
const quizTitle=k=>(quizSets().find(s=>s.k===k)||{}).title||k;
/* A month's gate passes only with at least 4 of 5 can-do ticks AND the latest attempt at every required assessment at GATE_PASS or more. */
function gate(m){const c=CANDO[m].filter((_,j)=>S.cando['m'+m+'-'+j]).length,G=GATES[m];
  const req=G.req.map(k=>{const q=latestQuiz(k),p=q?q.s/q.n:null;return {k,title:quizTitle(k),q,pct:p,ok:p!==null&&p>=GATE_PASS}});
  const quizOk=req.every(r=>r.ok);return {m,c,req,quizOk,partial:!!G.partial,passed:c>=4&&quizOk}}
function workMonth(){for(let m=0;m<12;m++)if(!gate(m).passed)return m;return 11}
const allGates=()=>[...Array(12).keys()].every(m=>gate(m).passed);
const canTotal=()=>Object.values(S.cando).filter(Boolean).length;
const hours=()=>Object.values(S.log).reduce((a,l)=>a+(l.tutor||0)+(l.portal||0),0)/60;

/* ---------- ui state ---------- */
const UI={tx:{open:{}},rev:{active:false,q:[],cur:null,shown:false,dir:'ar',showTr:false,done:0},quiz:null,letter:0,guide:true,quran:{s:'112',vow:true,tr:true,gl:false,open:{}},cmp:0,st:0,tl:{era:0,cat:'All',sel:null},month:null,timer:{left:DAY_MIN*60,run:false,id:null,endAt:0}};
const ERAS=[[540,800,'540–800'],[800,1300,'800–1300'],[1300,2030,'1300–today'],[540,2030,'All']];
const tag=g=>`<span class="tag ${g}" title="${esc(TAGS[g][1])}">${TAGS[g][0]}</span>`;
const legend=()=>`<details class="legend-d"><summary>${Object.keys(TAGS).map(k=>tag(k)).join(' ')}<span class="lgh">What the tags mean</span></summary><div class="legend">${Object.keys(TAGS).map(k=>'<span>'+tag(k)+' '+esc(TAGS[k][1].split('.')[0])+'</span>').join('')}</div></details>`;
const meter=(l,v,max,txt)=>`<div class="meter"><span>${l}</span><div class="bar"><i style="width:${Math.min(100,max?v/max*100:0)}%"></i></div><span class="muted">${txt??v+'/'+max}</span></div>`;

/* ---------- navigation ---------- */
const NAV_OLD=[['Overview',[['start','Start here'],['today','Today'],['roadmap','Roadmap']]],
 ['Practice',[['review','Review cards'],['alphabet','Alphabet lab'],['trace','Trace and write'],['texts','Your texts'],['quran','Quran companion'],['quiz','Quizzes']]],
 ['Library',[['compare','Abrahamic comparison'],['stories','Stories and sources'],['timeline','Timeline'],['sunnishia','Sunni and Shia'],['sources','Sources']]],
 ['Life',[['dearborn','Dearborn tracker'],['journal','Journal'],['assess','Monthly gates']]],
 ['Data',[['voice','Voice and audio'],['backup','Backup and handoff'],['check','Check with a speaker'],['about','About and license']]]];
const NAV_LABEL=Object.fromEntries(NAV_OLD.flatMap(g=>g[1]));NAV_LABEL.home='Home';if(NAV_LABEL.start)NAV_LABEL.start='Getting started';
const NAV=[['Home',['home','start','today']],['Practice',['review','alphabet','trace','texts','quran','quiz']],['Library',['compare','stories','timeline','sunnishia','sources']],['Plan',['roadmap','assess','journal','dearborn']],['Settings',['voice','backup','check','about']]].map(([g,ids])=>[g,ids.filter(id=>NAV_LABEL[id]).map(id=>[id,NAV_LABEL[id]])]);
const NAV_ICON={Home:'M3 11l9-8 9 8M5 10v10h14V10',Practice:'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',Library:'M4 5h6v14H4zM12 5h8v14h-8z',Plan:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',Settings:'M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M8 15v4'};
UI.navOpen={};
const GID={Home:'home',Practice:'practice',Library:'library',Plan:'plan',Settings:'settings'};
const GL={Home:'Where to begin.',Practice:'Daily practice: reading, writing, listening and testing yourself.',Library:'Background reading and reference, with the sources behind it.',Plan:'Your roadmap, progress checks, journal and local places.',Settings:'Voice, backups and information about Open Ilm.'};
const DESC={stories:'Which stories are in the Quran and which come from later tradition.',start:'Five-minute setup, step by step.',today:'Your dashboard: streak, cards due and the day\'s session.',home:'Welcome and where things are.',review:'Spaced-repetition cards that are due now.',alphabet:'Learn the letters, forms and sounds.',trace:'Trace letters and words on screen and check your attempt.',texts:'Words and phrases from your own texts, turned into cards.',quran:'Short surahs word by word, with follow-along audio.',quiz:'Test yourself and see what stuck.',compare:'Judaism, Christianity and Islam side by side.',timeline:'Key events across the history.',sunnishia:'The two main branches, described fairly.',sources:'Books, articles and links behind the content.',roadmap:'The twelve months at a glance.',assess:'Monthly can-do checks.',journal:'Notes on what you studied and how it felt.',dearborn:'Local places and community resources.',voice:'Pick a voice and check sound reaches your headphones.',backup:'Export, import and the handoff packet for a tutor.',about:'Credits, sources and license.'};
const groupOf=id=>Object.keys(GID).find(g=>GID[g]===id)||(NAV.find(g=>g[1].some(x=>x[0]===id))||[])[0];
function vGroup(g){const items=(NAV.find(x=>x[0]===g)||[,[]])[1];
  return `<p class="eyebrow">Section</p><h1>${g}</h1><p class="lede">${GL[g]}</p><div class="grid w2 ggrid">${items.map(([id,l])=>`<a class="card gcard" href="#${id}"><h3>${l}${id==='review'&&stat().due?` <span class="pill">${stat().due} due</span>`:''}</h3><p class="small muted">${DESC[id]||''}</p></a>`).join('')}</div>`}
const navLink=(id,l)=>`<a href="#${id}" data-cur="${id}">${l}${id==='review'&&stat().due?`<span class="dot">${stat().due}</span>`:''}</a>`;
const seenStart=()=>{try{return localStorage.getItem('ilm-seen-start')==='1'}catch(e){return true}};
const sideOn=()=>{try{return localStorage.getItem('ilm-side')==='1'}catch(e){return false}};
function applySide(){const c=sideOn(),a=document.querySelector('.app'),b=$('#sidetoggle');if(a)a.classList.toggle('collapsed',c);if(b){b.textContent=c?'»':'«';b.setAttribute('aria-expanded',String(!c));b.setAttribute('aria-label',c?'Expand menu':'Collapse menu');b.title=c?'Expand menu':'Collapse menu'}}
function renderNav(cur){
  const cg=groupOf(cur);
  $('#nav').innerHTML=NAV.map(([g,items])=>{const open=UI.navOpen[g]!==undefined?UI.navOpen[g]:g===cg;
    return `<div class="ngr"><a class="ng${GID[g]===cur?' on':''}" href="#${GID[g]}">${g}</a><button class="chev" data-a="ng-toggle" data-g="${g}" aria-label="${open?'Collapse':'Expand'} ${g}" aria-expanded="${open}">${open?'▾':'▸'}</button></div><div class="gl" ${open?'':'hidden'}>${items.map(([id,l])=>navLink(id,l).replace('<a ',`<a class="${id===cur?'on':''}" `)).join('')}</div>`}).join('');
  const tb=$('#tabbar');if(tb)tb.innerHTML=NAV.map(([g])=>`<a href="#${GID[g]}" class="${g===cg?'on':''}" ${g===cg?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV_ICON[g]}"/></svg><span>${g}</span>${g==='Practice'&&stat().due?'<i class="dot"></i>':''}</a>`).join('');
  const rl=$('#rail');if(rl)rl.innerHTML=NAV.map(([g])=>`<a href="#${GID[g]}" class="${g===cg?'on':''}" title="${g}" aria-label="${g}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${NAV_ICON[g]}"/></svg></a>`).join('');
  applySide();
}

/* ---------- views ---------- */
const SITE_URL='https://ilmportal.github.io/',SHARE_TEXT='Open Ilm: Knowledge begins with curiosity. A free study tool for Arabic and Islamic studies. No account needed. Works on phones, iPads and computers.';
function principlesList(){return `<ul class="prin">${CHARTER.principles.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`}
function shareCard(){return `<div class="card" style="margin-top:14px"><h3>Share Open Ilm</h3><p class="small">Send the link to someone who might find it useful. It is free, needs no account, and Open Ilm itself does not send what you study anywhere.</p><p class="small"><code>${SITE_URL}</code></p><div class="row"><button class="btn pri" data-a="share-site">Share</button><button class="btn" data-a="copy-link">Copy link</button><a class="btn" href="invitation-card.png" target="_blank" rel="noopener">Invitation card</a></div></div>`}
/* The name, explained and spoken. The Arabic is read by the learner's own device voice (see speak()). */
function hearBtn(){return `<button class="btn" data-a="speak" data-t="عِلْم" aria-label="Hear the word ilm in Arabic">▶ Hear it</button>`}
function nameNote(){return `<div class="namenote"><p class="small"><b>ʿilm</b> <span class="nm-ar" lang="ar">عِلْم</span> is Arabic for knowledge. The vowel is short, as in “bit”, not the long “ee” of “eel”. <a href="#about">How to say it</a></p>${hearBtn()}</div>`}
function nameCard(){return `<div class="card namecard"><h3>The name</h3>
  <p class="small"><b>Ilm</b> (<span class="nm-ar" lang="ar">عِلْم</span>, written ʿilm) is Arabic for knowledge. <b>Open</b> means free, with no account, and open to anyone, whatever they believe.</p>
  <p class="small">The vowel is short: the mark under the letter is a kasra, and a long ī would need a yāʾ (<span class="nm-ar" lang="ar">ي</span>) after it. So it is nearer the “i” of “bit” than the “ee” of “eel”. The English word “film” is close if you drop the f and say it as one syllable (many Americans say “film” as two, “fil-um”). But no English word matches exactly, because the Arabic begins with the letter ʿayn (<span class="nm-ar" lang="ar">ع</span>), a throat sound English does not have, and it can make the vowel after it sound different to an English ear. The Alphabet lab covers ʿayn.</p>
  <p class="small">For comparison, fīl (<span class="nm-ar" lang="ar">فِيل</span>, “elephant”) is written with a yāʾ and does have a long ī, like “feel”. The button uses your device’s Arabic voice at your chosen speed, so how it sounds depends on that voice, and some voices stretch a vowel when they say a single word. A fluent speaker is the best guide.</p>
  <div class="row">${hearBtn()}<a class="btn" href="#alphabet">Alphabet lab</a></div>
  <p class="small muted">Open Ilm was first called Ilm Portal, which is why the web address still says ilmportal.</p></div>`}
function vHome(){
  const n=dayNum(),st=stat(),m=workMonth(),road=ROAD[m],hasStart=!!VIEWS.start;
  const fresh=Object.keys(S.log).length===0&&st.Ll===0&&!S.quiz.length;
  const onboarded=seenStart()||!fresh;
  const age=S.lastExport?Math.floor((parse(today())-parse(S.lastExport))/864e5):null;
  const stale=S.dirty>0&&(age===null||age>=6);
  const hero=!onboarded&&hasStart
   ?`<div class="card ind"><h3>New here? Start with five minutes of setup</h3><p class="small">Save the link, pick a voice, choose your track and take a short first check. No account and no cost.</p><div class="row"><a class="btn pri" href="#start">Get started</a><button class="btn" data-a="skip-setup">Skip to today</button></div></div>`
   :`<div class="card ind"><h3>${n<1?'Starts '+niceDate(S.start):'Plan day '+n+' · Month '+(m+1)+': '+esc(road.m)}</h3><p class="small">${st.due?st.due+' card'+(st.due===1?'':'s')+' due for review.':'No cards due right now.'} ${streak()?streak()+'-day streak. ':''}Letters ${st.Ll}/${st.L} · words ${st.Vl}. A suggested full day is about ${DAY_MIN} minutes, and less still counts.</p><div class="row"><a class="btn pri" href="#today">Open today</a><a class="btn" href="#review">Review cards</a>${hasStart?'<a class="btn" href="#start">Setup guide</a>':''}</div></div>`;
  const remind=stale?`<div class="card rub" style="margin-top:12px"><h3>Back up your progress</h3><p class="small">Your progress is saved only in this browser. Browsers can clear saved site data, and Safari may do so after about a week without a visit. Copying a backup takes about ten seconds.</p><div class="row"><a class="btn pri" href="#backup">Back up now</a></div></div>`:'';
  const gc=(h,t,d)=>`<a class="card gcard" href="${h}"><h3>${t}</h3><p class="small muted">${d}</p></a>`;
  return `<p class="eyebrow">Welcome</p>
  <div class="hero-id"><span class="hero-ar" lang="ar" dir="rtl" aria-hidden="true">عِلْم</span><div><h1 class="wm wm-h">Open <span class="ilm">Ilm</span></h1><p class="desc">Arabic &amp; Islamic Studies</p></div></div>
  <p class="tagline">${esc(CHARTER.tagline)}</p>
  <p class="lede">A calm place to study Arabic and Islamic teachings, a little each day. Your progress stays in this browser on this device, so it is private to you.</p>
  ${nameNote()}
  ${hero}${remind}
  <h2>Where things are</h2>
  <div class="grid w2 ggrid">
   ${gc('#practice','Practice','Review cards, the alphabet, tracing, Quran companion and quizzes.')}
   ${gc('#library','Library','Comparison, stories, timeline, Sunni and Shia, and sources.')}
   ${gc('#plan','Plan','Roadmap, monthly gates, journal and local places.')}
   ${gc('#settings','Settings','Voice and audio, backup, and about Open Ilm.')}
  </div>
   <div class="card" style="margin-top:14px"><h3>Guiding principles</h3>${principlesList()}<p class="small" style="margin-bottom:0">${esc(CHARTER.tagline)} <a href="#about">Read the full purpose statement</a>.</p></div>
   ${shareCard()}
   <p class="muted small" style="margin-top:18px">A study aid, not a religious authority. Check Quran text and rulings with qualified people.</p>`;
}
function paceCard(m){const cal=monthIdx(),g=gate(m),done=allGates(),ln=[];
  ln.push(`Working month by mastery: <b>${m+1} of 12</b>${done?' (all gates passed)':''}. Calendar month by date: <b>${cal+1}</b>, a suggestion rather than a deadline.`);
  if(!done&&cal>m)ln.push(`The calendar is ahead of your gates. Stay on month ${m+1} until its gate is met: the plan follows what you can do, not the date.`);
  else if(cal<m)ln.push('You are ahead of the calendar.');
  ln.push(`Gate for month ${m+1}: ${g.c}/5 can-do (need 4) and ${g.req.filter(r=>r.ok).length}/${g.req.length} required assessments at ${Math.round(GATE_PASS*100)}% or more. <a href="#assess">Open the gate</a>.`);
  return `<div class="card ind" style="margin-bottom:14px"><p class="small" style="margin:0">${ln.join('<br>')}</p></div>`}
function vToday(){
  const n=dayNum(),st=stat(),L=S.log[today()]||{},m=workMonth(),road=ROAD[m],avg=quizAvg(),prior=n<1,her=S.settings.track==='heritage';
  const days=[];for(let i=13;i>=0;i--){const d=addDays(today(),-i),l=S.log[d];days.push([d,l?(l.tutor||0)+(l.portal||0):0])}
  const mx=Math.max(DAY_MIN,...days.map(x=>x[1])),W=560,H=110,bw=W/14;
  const chart=`<svg viewBox="0 0 ${W} ${H+22}" width="100%" role="img" aria-label="Minutes studied per day, last 14 days">${[0,.5,1].map(f=>`<line x1="0" x2="${W}" y1="${H-f*H}" y2="${H-f*H}" style="stroke:var(--line)" stroke-width="1"/>`).join('')}${days.map((d,i)=>`<rect x="${i*bw+5}" y="${H-d[1]/mx*H}" width="${bw-10}" height="${d[1]/mx*H}" rx="3" style="fill:${i===13?'var(--rub)':'var(--ind)'}"/>`).join('')}<text x="0" y="${H+16}" font-size="11" style="fill:var(--mute)">${niceDate(days[0][0])}</text><text x="${W}" y="${H+16}" font-size="11" text-anchor="end" style="fill:var(--mute)">today</text><text x="${W}" y="10" font-size="11" text-anchor="end" style="fill:var(--mute)">${mx} min</text></svg>`;
  const baseline=!S.quiz.some(q=>q.k==='lesson1');
  return `<p class="eyebrow">${prior?'Starts '+niceDate(S.start):'Plan day '+n+' of 365 · '+niceDate(today())}</p>
  <h1>${esc(road.m)}</h1><p class="lede">${esc(ROAD[m].ph)} phase. ${esc(road.is)}</p>
  ${paceCard(m)}
  ${S.settings.track==='heritage'?`<div class="card ind" style="margin-bottom:14px"><h3>Heritage learner notes</h3><ul class="small">${HERITAGE_NOTES.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>`:''}
  <div class="tiles">
   <div class="tile"><div class="big">${streak()}</div><div class="lab">day streak</div></div>
   <div class="tile"><div class="big">${st.due}</div><div class="lab">cards due · ${st.fresh} new available</div></div>
   <div class="tile"><div class="big">${st.Ll}/${st.L}</div><div class="lab">letters learned</div></div>
   <div class="tile"><div class="big">${st.Vl}</div><div class="lab">words learned</div></div>
   <div class="tile"><div class="big">${hours().toFixed(1)}</div><div class="lab">hours logged of about ${PLAN_HOURS}</div></div>
   <div class="tile"><div class="big">${avg==null?'–':Math.round(avg*100)+'%'}</div><div class="lab">recent quiz average</div></div>
  </div>
  ${S.settings.voiceSet?'':`<div class="card ind" style="margin-bottom:14px"><h3>Choose a voice</h3><p class="small">Pick the device voice for the Listen buttons, and check that sound reaches your headphones.</p><div class="row"><a class="btn pri" href="#voice">Voice and audio</a><button class="btn sm" data-a="voice-skip">Keep the default</button></div></div>`}
  ${baseline?`<div class="card rub"><h3>Baseline not taken</h3><p>Take the ten-question foundations check cold, with no studying first, so the plan starts from what you actually know. Guessing is fine.</p><div class="row"><button class="btn pri" data-a="quiz-start" data-k="lesson1">Take the foundations check</button><button class="btn" data-a="quiz-start" data-k="letters">Letter check</button></div></div>`:''}
  <div class="grid w2" style="margin-top:14px">
   <div class="card"><h3>Today's session · suggested ${DAY_MIN} minutes</h3>
    <div class="stack small" id="routine">${ROUTINE.map(r=>`<div class="ck"><div><b>${esc(r.n)} · ${r.min} min</b><br><span class="muted">${esc(her&&r.h?r.h:r.d)}${r.k==='remember'?' '+st.due+' due.':''} <a href="#${r.go}">${esc(r.gl)}</a></span></div></div>`).join('')}</div>
    <p class="small muted" style="margin-top:8px">A human tutor or an AI assistant is optional. If you use one, it can lead the Learn block: give it your handoff packet (Backup and handoff). Open Ilm works the same without one.</p>
    <div class="row" style="margin-top:10px"><button class="btn pri" data-a="go" data-h="review">Start with Remember</button></div>
   </div>
   <div class="card"><h3>Focus timer</h3><div class="timer" id="tmv">${tmFmt()}</div>
    <div class="row">${[...new Set([...ROUTINE.map(r=>r.min),DAY_MIN])].sort((a,b)=>a-b).map(x=>`<button class="btn sm" data-a="tm-set" data-m="${x}">${x}</button>`).join('')}<button class="btn pri sm" data-a="tm-toggle" id="tmb">${UI.timer.run?'Pause':'Start'}</button></div></div>
  </div>
  <h2>Log today</h2>
  <div class="card"><p class="small muted" style="margin-top:0">Log what you actually did. Zero is a valid answer and is saved as zero.</p><div class="row">
   <div><label for="lg-portal">Minutes in Open Ilm</label><input id="lg-portal" type="number" inputmode="numeric" min="0" max="1440" value="${L.portal??0}" style="width:90px"></div>
   <div><label for="lg-tutor">Minutes with a tutor or AI (optional)</label><input id="lg-tutor" type="number" inputmode="numeric" min="0" max="1440" value="${L.tutor??0}" style="width:90px"></div>
   <div><label for="lg-les">Tutor lesson # (optional)</label><input id="lg-les" type="number" inputmode="numeric" min="0" value="${L.lesson??''}" style="width:90px"></div>
   ${[['islam','Islamic studies'],['script','Script'],['speak','Speaking']].map(([k,l])=>`<div><label for="lg-${k}">${l} (1–5)</label><select id="lg-${k}">${[1,2,3,4,5].map(v=>`<option ${((L.conf||{})[k]||3)===v?'selected':''}>${v}</option>`).join('')}</select></div>`).join('')}
  </div>
  <label for="lg-note" style="margin-top:10px">What was hard or unclear?</label><input id="lg-note" style="width:100%" value="${esc(L.note||'')}">
  <div class="row" style="margin-top:10px"><button class="btn pri" data-a="log-save">Save today's log</button><span class="muted small" id="lg-status">${(L.tutor||0)+(L.portal||0)?'Logged '+((L.tutor||0)+(L.portal||0))+' min.':'Nothing logged yet today.'} Reviews today: ${L.rev||0}.</span></div></div>
  <h2>Last 14 days</h2><div class="card">${chart}</div>
  <h2>Mastery</h2><div class="card">
   ${meter('Letters learned',st.Ll,st.L)}${meter('Words learned',st.Vl,st.V)}${meter('Cards mature (21+ days)',st.Lm+st.Vm,st.L+st.V)}${meter('Can-do statements',canTotal(),60)}${meter('Hours banked',+hours().toFixed(1),PLAN_HOURS,hours().toFixed(0)+'/'+PLAN_HOURS)}
   <p class="muted small" style="margin-top:10px">"Learned" means you answered Good or Easy on two reviews in a row and the next review is at least 3 days away. Hard and Again do not count. "Mature" means the next review is 21 or more days away. The hours target is ${DAY_MIN} minutes a day for a year, about ${PLAN_HOURS} hours. Missed days lower it.</p></div>
  <h2>Dialect target: ${DIALECT.name}</h2>
  <div class="grid w2"><div class="card ind"><h3>${esc(DIALECT.group)}</h3><p class="small muted">I do not have a reliable reference for every dialect, so treat these as questions to check with a native speaker, not facts.</p><ul class="small">${DIALECT.hypotheses.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>
  <div class="card"><h3>Phrase collector</h3><ol class="small">${DIALECT.protocol.map(h=>`<li>${esc(h)}</li>`).join('')}</ol><div class="row"><button class="btn sm" data-a="go" data-h="review">Add cards</button></div></div></div>
  <div class="card" style="margin-top:14px"><h3>If your speakers change</h3><ul class="small">${DIALECT.fallback.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>
  <h2>Reading the language correctly</h2>
  <div class="grid">${REGISTERS.map(r=>`<div class="card"><h3>${esc(r[0])}</h3><p class="small">${esc(r[1])}</p><p class="small muted"><b>Plan:</b> ${esc(r[2])}</p></div>`).join('')}</div>`;
}
const tmFmt=()=>pad2(Math.floor(UI.timer.left/60))+':'+pad2(UI.timer.left%60);

function vRoad(){
  const m=workMonth(),cal=monthIdx();
  return `<p class="eyebrow">Revised plan</p><h1>Twelve-month roadmap</h1>
  <p class="lede">The original arc is intact: discovery, practice, intellect, ethics, synthesis. I reordered months to fit the calendar and to put history before law, and I made progress depend on the gates in Monthly gates, not on dates. Each card says how it differs from the original. Target dates show the calendar pace at about 30.4 days a month; your gates decide where you actually are.</p>
  <div class="road">${ROAD.map((r,i)=>{const s=addDays(S.start,Math.round(i*365/12));
   const g=gate(i);return `<div class="m ${g.passed?'done':i===m?'now':''}"><div class="eyebrow">Month ${i+1} · target ${niceDate(s)} · ${r.ph}${i===m?' · you are here':''}${i===cal?' · calendar is here':''}</div><h3 style="font-size:18px">${esc(r.m)}</h3>
   <div class="grid w2" style="margin:8px 0"><div class="card"><b class="small">Islamic studies</b><p class="small">${esc(r.is)}</p></div><div class="card"><b class="small">Arabic</b><p class="small">${esc(r.ar)}</p></div></div>
   <p class="small muted"><b>Vs. original:</b> ${esc(r.chg)}${r.cal?' <b>Calendar:</b> '+esc(r.cal):''}</p>
   <p class="small"><a href="#assess" data-a="as-month" data-m="${i}">Gate: ${g.c}/5 can-do, ${g.req.filter(r=>r.ok).length}/${g.req.length} assessments · ${g.passed?'passed':'not yet'}</a></p></div>`}).join('')}</div>
  <div class="card rub"><h3>Calendar facts for the 2026–27 plan year</h3><p class="small">Ramadan 2027 begins about 8 February, Eid al-Fiṭr about 9–10 March, Eid al-Aḍḥā about 16–17 May, Islamic New Year about 6 June, Ashura about 15 June. These are astronomical estimates. Many communities decide by moon sighting, so dates can differ by a day. Confirm with your local mosque. If your plan starts in another year, look up the dates for that year: Islamic dates move about 11 days earlier each year.</p></div>`;
}

function formsOf(l){const c=l[0],nc=l[3];return [['isolated',c],['initial',nc?c:c+'‍'],['medial',nc?'‍'+c:'‍'+c+'‍'],['final','‍'+c]]}
function vAlpha(){
  const i=UI.letter,l=LETTERS[i],rec=Object.values(S.letters).filter(x=>x.rec).length;
  return `<p class="eyebrow">Alphabet lab</p><h1>28 letters, grouped by shape</h1>
  <p class="lede">Learn the skeleton first, then count and place the dots. Tap a letter, listen, trace it. A green mark means you marked it as recognized. <span id="rec-n">${rec}</span>/28 recognized.</p>
  <div id="lt-grid"></div>${FAMILIES.map((f,fi)=>`<h3 style="margin-top:12px;color:var(--mute)">${esc(f)}</h3><div class="lt">${LETTERS.map((x,j)=>x[5]===fi?`<button class="${j===i?'sel':''} ${S.letters[x[0]]&&S.letters[x[0]].rec?'rec':''}" data-a="let-sel" data-i="${j}" lang="ar" aria-label="${esc(x[1])}">${x[0]}</button>`:'').join('')}</div>`).join('')}
  <div id="lt-detail" class="row lt-nav" style="margin-top:18px;justify-content:space-between"><button class="btn sm" data-a="let-step" data-d="-1">‹ Previous</button><button class="btn sm" data-a="go-grid">↑ All letters</button><button class="btn sm" data-a="let-step" data-d="1">Next ›</button></div>
  <div class="grid w2" style="margin-top:10px">
   <div class="card"><div class="row" style="justify-content:space-between"><div><div class="ar xl" lang="ar">${l[0]}</div></div><div style="flex:1;min-width:180px"><h2 style="margin:0">${l[1]}</h2><p class="small"><b>Sound:</b> ${esc(l[2])}</p><p class="small"><b>Dots:</b> ${esc(l[4])}. <b>Joins:</b> ${l[3]?'to the letter before it (on its right), never to the letter after it (on its left)':'to the letter before it and to the letter after it'}.</p>${LETTER_TIPS[l[0]]?`<p class="small muted">${esc(LETTER_TIPS[l[0]])}</p>`:''}</div></div>
    <div class="forms" style="margin-top:10px">${formsOf(l).map(f=>`<div><span class="ar" lang="ar">${f[1]}</span><small>${f[0]}</small></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn" data-a="speak" data-t="${l[0]}">Listen (device voice)</button><button class="btn ${S.letters[l[0]]&&S.letters[l[0]].rec?'on':''}" data-a="let-rec">${S.letters[l[0]]&&S.letters[l[0]].rec?'Marked recognized':'Mark as recognized'}</button></div>
    <p class="muted small">Device voices say letter names crudely. Treat them as a rough guide and confirm with a native speaker.</p></div>
   <div class="card"><h3>Write it</h3>
    <div class="pad"><div class="ghost" lang="ar" style="${UI.guide?'':'display:none'}">${l[0]}</div><div class="base"></div><canvas id="pad"></canvas></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="pad-clear">Clear</button><button class="btn sm" data-a="pad-guide">${UI.guide?'Hide guide':'Show guide'}</button><button class="btn sm" data-a="pad-rate" data-r="good">Looks right</button><button class="btn sm" data-a="pad-rate" data-r="redo">Needs work</button></div>
    ${UI.rated&&UI.rated.k===l[0]?`<div class="okbox" role="status"><b>Logged.</b> Written ${UI.rated.n} time${UI.rated.n===1?'':'s'}. ${UI.rated.r==='good'?'Try it without the guide next.':'Trace it again, slowly.'} <button class="btn sm pri" data-a="let-step" data-d="1">Next letter ›</button></div>`:''}
    <p class="muted small">Write the skeleton first, then the dots. Arabic goes right to left, and most letters sit on a shared baseline. Written ${((S.letters[l[0]]||{}).wrote)||0} time${((S.letters[l[0]]||{}).wrote)===1?'':'s'}. Rate yourself honestly. Compare with a printed model.</p></div>
  </div>
  <h2>Two signs you will meet right away</h2><div class="grid w2">${EXTRA_SIGNS.map(x=>`<div class="card"><div class="row" style="align-items:center"><div class="ar lg" lang="ar">${x[0]}</div><h3 style="margin:0">${esc(x[1])}</h3></div><p class="small">${esc(x[2])}</p></div>`).join('')}</div>
  <div class="row" style="margin-top:14px"><button class="btn pri" data-a="quiz-start" data-k="letters">Letter quiz</button><button class="btn" data-a="go" data-h="review">Review cards</button></div>`;
}

function vReview(){
  const R=UI.rev,st=stat();
  if(R.active){
    if(!R.cur){return `<p class="eyebrow">Review</p><h1>Session complete</h1><div class="card"><p>You reviewed ${R.done} card${R.done===1?'':'s'}. Next reviews are scheduled automatically.</p><div class="row"><button class="btn pri" data-a="rev-end">Back to deck</button><button class="btn" data-a="go" data-h="today">Today</button></div></div>`}
    const c=deck().find(x=>x.id===R.cur),sc=S.cards[c.id],mature=sc&&sc.int>=21,left=R.q.length+1;
    const front=R.dir==='ar'?`<div class="ar ${c.kind==='letter'?'xl':'lg'}" lang="ar">${esc(c.ar)}</div>`:`<div class="en">${esc(c.kind==='letter'?c.tr:c.en)}</div>`;
    let back='';
    if(R.shown){
      back=`<div style="width:100%;border-top:1px solid var(--line);padding-top:10px">${R.dir==='en'?`<div class="ar lg" lang="ar">${esc(c.ar)}</div>`:''}
      ${mature&&!R.showTr?`<button class="btn sm" data-a="rev-tr">Show transliteration</button>`:`<div class="tr">${esc(c.tr)}</div>`}
      <div class="en" style="font-size:24px">${esc(c.en)}</div><div class="small muted">${esc(c.reg)}${c.note?' · '+esc(c.note):''}</div>
      <div class="row" style="justify-content:center;margin-top:6px"><button class="btn sm" data-a="speak" data-t="${esc(c.ar)}">Listen</button></div></div>`;
    }
    return `<p class="eyebrow">${left} left · ${sc?'review':'new'} · ${esc(c.reg)}</p>
    <div class="card fc" data-a="rev-show" ${R.shown?'':'role="button" tabindex="0" aria-label="Show the answer"'}>${front}${back}${R.shown?'':'<div class="muted small">Say it aloud, then tap or press space to reveal.</div>'}</div>
    ${R.shown?`<div class="rates"><button class="btn" data-a="rev-rate" data-q="0">Again<br><small>1</small></button><button class="btn" data-a="rev-rate" data-q="1">Hard<br><small>2</small></button><button class="btn" data-a="rev-rate" data-q="2">Good<br><small>3</small></button><button class="btn" data-a="rev-rate" data-q="3">Easy<br><small>4</small></button></div>`:''}
    <div class="row" style="margin-top:12px"><button class="btn sm" data-a="rev-dir">Direction: ${R.dir==='ar'?'Arabic → meaning':'Meaning → Arabic'}</button><button class="btn sm" data-a="rev-end">End session</button></div>`;
  }
  const dk=deck();
  return `<p class="eyebrow">Spaced repetition</p><h1>Review cards</h1>
  <p class="lede">Cards you answer well come back later and later. Cards you miss come back today. ${st.due} due now, ${st.fresh} new available today. ${holdOn()?'New words are offered only after you have met every letter in them, so you can read what you are learning. Heritage learners can turn this off.':''}</p>
  <div class="row"><button class="btn pri" data-a="rev-start" ${st.due+st.fresh?'':'disabled'}>Start session (${st.due+st.fresh})</button>
  <div><label for="np">New cards a day</label><select id="np" data-ch="np">${[4,6,8,10,15,20].map(v=>`<option ${S.settings.newPerDay===v?'selected':''}>${v}</option>`).join('')}</select></div>
  <div class="hold"><label for="hold" style="display:flex;gap:8px;align-items:center;margin-top:20px"><input type="checkbox" id="hold" data-ch="hold" ${holdOn()?'checked':''}> Hold back words until I have met their letters</label></div>
  <div><label for="srcsel">New card source</label><select id="srcsel" data-ch="src">${[['both','Letters and words'],['letters','Letters only'],['vocab','Words only']].map(o=>`<option value="${o[0]}" ${S.settings.src===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div></div>
  <h2>Add cards from your lessons</h2>
  <div class="card"><p class="small">Add one card, or paste several lines in the form <span class="mono">Arabic | transliteration | English | register</span>.</p>
   <textarea id="bulk" placeholder="Arabic | transliteration | English | register (for example Levantine or Yemeni)"></textarea>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-a="card-bulk">Add cards</button></div></div>
  <h2>Deck (${dk.length})</h2><p class="small muted" style="margin:-4px 0 10px">Tap any row to hear it. Tap again to stop. Device voices are a rough guide, so confirm with a native speaker.</p><div class="card scroll"><table><tr><th>Arabic</th><th>Say</th><th>Meaning</th><th class="hide-m">Register</th><th>State</th><th></th></tr>
  ${dk.map(c=>{const s=S.cards[c.id];return `<tr data-a="speak-row" data-t="${esc(c.ar)}" class="tapr"><td class="ar md" lang="ar"><button class="tbtn" aria-label="Hear ${esc(c.tr)}">${esc(c.ar)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"/></svg></button></td><td>${esc(c.tr)}</td><td>${esc(c.en.length>60?c.en.slice(0,57)+'…':c.en)}</td><td class="small hide-m">${esc(c.reg)}</td><td class="small">${s?(s.int>=21?'mature':'learning')+' · due '+(s.due<=today()?'now':niceDate(s.due)):'new'}</td><td>${S.custom.find(x=>x.id===c.id)?`<button class="btn sm" data-a="card-del" data-id="${c.id}">Remove</button>`:''}</td></tr>`}).join('')}</table></div>`;
}

function genLetterQs(){
  const idx=shuffle([...Array(28).keys()]).slice(0,12);
  return idx.map((i,k)=>{const l=LETTERS[i];
    const same=shuffle(LETTERS.map((x,j)=>j).filter(j=>j!==i&&LETTERS[j][5]===l[5])),oth=shuffle(LETTERS.map((x,j)=>j).filter(j=>j!==i&&LETTERS[j][5]!==l[5]));
    const d=same.concat(oth).slice(0,3);
    return k%2===0?{ar:l[0],q:'Which name matches this letter?',o:[l[1],...d.map(j=>LETTERS[j][1])],a:0,w:`${l[0]} is ${l[1]}: ${l[2]}.`}
                  :{q:`Which letter is ${l[1]}?`,arOpts:1,o:[l[0],...d.map(j=>LETTERS[j][0])],a:0,w:`${l[1]} is ${l[0]}: ${l[4]}.`}});
}
function genVocabQs(){
  const v=shuffle(VOCAB.filter(x=>x[3]!=='Yemeni, verify'&&x[3]!=='Cross-dialect, verify')).slice(0,10),all=VOCAB.map(x=>x[2]);
  return v.map(x=>{const d=shuffle(all.filter(e=>e!==x[2])).slice(0,3);return {ar:x[0],q:'What does this mean?',o:[x[2],...d],a:0,w:`${x[1]}: ${x[2]}. ${x[4]}`}});
}
function quizSets(){return [
  ...Object.entries(QB).map(([k,v])=>({k,title:v.title,desc:v.desc,n:v.q.length})),
  {k:'letters',title:'Letter recognition',desc:'Names and shapes, with look-alike distractors.',n:12},
  {k:'vocab',title:'Vocabulary check',desc:'Ten random words from your deck.',n:10}]}
function vQuiz(){
  const Q=UI.quiz;
  if(Q&&!Q.done){
    const q=Q.qs[Q.i],pick=Q.pick;
    return `<p class="eyebrow">${esc(Q.title)} · question ${Q.i+1} of ${Q.qs.length}</p>
    <div class="card">${q.ar?`<div class="ar xl" lang="ar" style="text-align:center">${esc(q.ar)}</div>`:''}<h2 style="margin-top:0;font-size:24px">${esc(q.q)}</h2>
    ${q.opts.map((o,j)=>`<button class="opt ${pick!=null?(o.ok?'right':j===pick?'wrong':''):''}" data-a="quiz-pick" data-i="${j}" ${pick!=null?'disabled':''}>${q.arOpts?`<span class="ar" lang="ar">${esc(o.t)}</span>`:esc(o.t)}</button>`).join('')}
    ${pick!=null?`<p class="small" style="margin-top:10px"><b>${q.opts[pick].ok?'Correct.':'Not quite.'}</b> ${esc(q.w)}</p><button class="btn pri" data-a="quiz-next">${Q.i+1<Q.qs.length?'Next':'See result'}</button>`:''}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-a="quiz-quit">Quit</button></div>`;
  }
  if(Q&&Q.done){const p=Math.round(Q.score/Q.qs.length*100);
    return `<p class="eyebrow">Result</p><h1>${Q.score} / ${Q.qs.length} · ${p}%</h1><div class="card"><p>${p>=80?'Gate level. Keep reviewing the items you missed on schedule.':p>=60?'Partly there. Put the missed ideas into cards, then retake in a few days.':'This is useful information, not a failure. Review the explanations, add cards, and retake later.'}</p>
    ${Q.miss.length?`<h3>Missed</h3><ul class="small">${Q.miss.map(m=>`<li>${esc(m)}</li>`).join('')}</ul>`:''}<div class="row"><button class="btn pri" data-a="quiz-start" data-k="${Q.k}">Retake</button><button class="btn" data-a="quiz-quit">All quizzes</button></div></div>`}
  const hist=S.quiz.slice(-8).reverse();
  return `<p class="eyebrow">Quizzes</p><h1>Check what you know</h1><p class="lede">Every question has a reason attached. Answers that fall in the "Belief" category say what a tradition claims, not what is true.</p>
  <div class="grid">${quizSets().map(s=>{const last=[...S.quiz].reverse().find(q=>q.k===s.k);return `<div class="card"><h3>${esc(s.title)}</h3><p class="small muted">${esc(s.desc)}</p><p class="small">${s.n} questions${last?` · last ${last.s}/${last.n} on ${niceDate(last.ts)}`:''}</p><button class="btn pri sm" data-a="quiz-start" data-k="${s.k}">Start</button></div>`}).join('')}</div>
  ${hist.length?`<h2>History</h2><div class="card scroll"><table><tr><th>Date</th><th>Set</th><th>Score</th></tr>${hist.map(h=>`<tr><td>${niceDate(h.ts)}</td><td>${esc((quizSets().find(s=>s.k===h.k)||{}).title||h.k)}</td><td>${h.s}/${h.n}</td></tr>`).join('')}</table></div>`:''}`;
}

function plainAr(w){let s=w.replace(/\u0640/g,'');const bare=s.replace(STRIP,'');if(!NO_ALIF.has(bare))s=s.replace(/\u0670/g,'ا');return s.replace(STRIP,'').replace(/\u0671/g,'ا').replace(/ءا/g,'آ')}
function qWords(sr){const o=UI.quran;return sr.verses.map((v,vi)=>`<div class="verse"><div class="muted small">Verse ${vi+1}</div>
  <div class="ar md" lang="ar" style="display:flex;flex-wrap:wrap;direction:rtl">${v.w.map((w,wi)=>{const k=vi+'-'+wi,open=o.gl||o.open[k];return `<button type="button" class="word ${open?'on':''}" data-a="q-word" data-k="${k}" data-v="${esc(w[0])}" aria-pressed="${open?'true':'false'}"><span lang="ar">${o.vow?w[0]:plainAr(w[0])}</span><span class="g" dir="ltr">${open?esc(w[2]):''}</span></button>`}).join('')}</div>
  ${o.tr?`<div class="small" style="color:var(--ind)">${esc(v.w.map(w=>w[1]).join(' '))}</div>`:''}${o.en!==false?`<div class="small muted">${esc(v.t)}</div>`:''}</div>`).join('')}
function vQuran(){
  const o=UI.quran,sr=SURAHS[o.s];
  return `<p class="eyebrow">Quran reading companion</p><h1>Surah ${sr.n}, ${esc(sr.name)}</h1><p class="lede">${esc(sr.en)} · ${esc(sr.meccan)}. Standard Ḥafṣ text. Tap any word for its meaning. Turn off vowel marks once you know a verse, as readers of printed Arabic do.</p>
  <div class="row">${Object.entries(SURAHS).map(([k,s])=>`<button class="btn ${o.s===k?'on':''}" data-a="q-sur" data-k="${k}">${s.n} · ${s.name}</button>`).join('')}
   <button class="btn sm ${o.vow?'on':''}" data-a="q-opt" data-k="vow">Vowel marks</button><button class="btn sm ${o.tr?'on':''}" data-a="q-opt" data-k="tr">Transliteration</button><button class="btn sm ${o.gl?'on':''}" data-a="q-opt" data-k="gl">All meanings</button><button class="btn sm ${o.en!==false?'on':''}" data-a="q-opt" data-k="en">English line</button><button class="btn pri sm" id="qplay" data-a="q-play">▶ Follow along</button></div>
   <div class="row" style="margin-top:6px"><span class="muted small">Focus:</span><button class="btn sm" data-a="q-mode" data-k="lang">Learn the language</button><button class="btn sm" data-a="q-mode" data-k="mean">Understand the meaning</button><span class="muted small">Presets for the switches above. Mix them as you like.</span></div>
  <div class="card" id="qcard" style="margin-top:12px">${qWords(sr)}</div>
   <p class="small" style="margin-top:8px"><a href="https://quran.com/${sr.n}" target="_blank" rel="noopener">Read Surah ${sr.n} on Quran.com</a> (choose a translation and a reciter in its settings). Best for comparing with a printed copy: Abdel Haleem for readable English, Sahih International for a plain literal one, The Study Quran for commentary.</p>
  <p class="muted small">Follow-along says one word at a time, so it cannot show how words join in recitation (for example the way al- joins the next word). Use it to connect sound and spelling, then listen to a reciter for the real thing. English lines are my own plain-language translations for orientation. Compare published translations (Abdel Haleem, Sahih International, The Study Quran). For recitation, listen to a qualified reciter on Quran.com; a synthetic voice does not apply tajwīd. The Quran is read aloud from memory by millions of people who do not understand every word, so recite first, then study.</p>
  <h2>Notes by evidence type</h2><div class="stack">${sr.notes.map(n=>`<div class="card">${tag(n[0])} <span class="small">${esc(n[1])}</span></div>`).join('')}</div>
  <h2>Jesus in the Quran: where to look</h2><p class="small muted">References only. Read them in two translations and with a commentary.</p>
  <div class="card scroll"><table>${JESUS_REFS.map(r=>`<tr><td><b>${r[0]}</b></td><td class="small">${esc(r[1])}</td></tr>`).join('')}</table></div>
  <h2>Next surahs to learn</h2><p class="small">109 (al-Kāfirūn), 110 (al-Naṣr), 111 (al-Masad), 105 (al-Fīl). The Arabic text of the surahs above matches the Quran.com Uthmani text (compared by machine on 12 Dec 2026, not read by a qualified reciter). The word meanings, transliteration and English lines were written by an AI for orientation. They are not a published translation and have not been reviewed.</p>`;
}

function vCompare(){
  const t=COMPARE[UI.cmp];
  return `<p class="eyebrow">Comparative library</p><h1>Judaism, Christianity and Islam</h1>
  <p class="lede">Each tradition is described in its own terms first. The tag on each box says what kind of claim it is. Where scholars or traditions disagree, I say so.</p>${legend()}
  <div class="tabs">${COMPARE.map((c,i)=>`<button class="btn ${i===UI.cmp?'on':''}" data-a="cmp-sel" data-i="${i}">${esc(c.t)}</button>`).join('')}</div>
  <h2 style="margin-top:0">${esc(t.t)}</h2><p class="lede">${esc(t.intro)}</p>
  <div class="cmp">${t.col.map(c=>`<div class="col"><h3>${c.h}</h3><p>${esc(c.x)}</p>${c.g.map(tag).join(' ')}</div>`).join('')}</div>
  <div class="card ind" style="margin-top:12px">${tag(t.note[0])} <span class="small">${esc(t.note[1])}</span></div>
  <div class="row" style="margin-top:12px"><button class="btn" data-a="quiz-start" data-k="compare">Take the comparison quiz</button></div>`;
}

/* ---------- Stories and sources ---------- */
const ST_LAB={L:'Language note',R:'Plain reading',K:'Checked'};
const stNote=n=>`<div class="card">${TAGS[n[0]]?tag(n[0]):`<span class="small"><b>${ST_LAB[n[0]]||''}</b></span>`} <span class="small">${esc(n[1])}</span></div>`;
function vStories(){
  const i=Math.max(0,Math.min(UI.st|0,STORIES.length-1)),s=STORIES[i];
  return `<p class="eyebrow">Stories</p><h1>Stories and where they come from</h1>
  <p class="lede">Many families tell stories about the Quran. Some are in the Quran itself. Some come from later tradition. A few mix the two. Each story below says which parts are which, so you can tell what the Quran says from what was added later. This is not about whose version is right. It is about showing where each piece comes from.</p>
  <div class="card ind"><h3>A three-question test for any story you hear</h3>
   <ol class="small"><li>Is there a surah and verse number? If not, ask where it came from.</li><li>Does that verse actually say the detail you heard? Read it. Quran.com has the Arabic and several translations.</li><li>If it does not, the detail comes from hadith, commentary (tafsīr) or storytelling. That is not worthless, but it is a different kind of source. Check the tag.</li></ol></div>
  <details class="card" style="margin-top:12px"><summary><b>What “reasons for revelation” means</b> (asbāb al-nuzūl)</summary>
   <p class="small" style="margin-top:8px">For some verses, hadith or commentary reports an event that prompted them. Not every verse has one. The reports vary in strength, and scholars debate them. The verse says what it says whether or not a reported occasion is accepted. Where a card has nothing to say about an occasion, it says “not checked”.</p></details>
  ${legend()}
  <h2>At a glance</h2>
  <div class="card scroll"><table>${STORIES.map((x,j)=>`<tr><td><b>${esc(x.t)}</b></td><td class="small">${esc(x.src)}</td></tr>`).join('')}</table></div>
  <div class="tabs" style="margin-top:14px" role="group" aria-label="Choose a story">${STORIES.map((x,j)=>`<button class="btn ${j===i?'on':''}" data-a="st-sel" data-i="${j}" aria-pressed="${j===i?'true':'false'}">${esc(x.t)}</button>`).join('')}</div>
  <h2 style="margin-top:6px">${esc(s.title)}</h2>
  <p><span class="srcpill st-${s.kind}">${esc(s.src)}</span></p>
  <p class="small muted">${esc(s.ref)}</p>
  <h3>What the Quran says (in my words)</h3>
  <div class="card">${s.says.map(l=>`<p class="small" style="margin:0 0 8px">${esc(l)}</p>`).join('')}</div>
  ${s.adds?`<h3>What later narrations add (not in the Quran)</h3><div class="card rub"><p class="small" style="margin:0">${esc(s.adds)}</p></div>`:''}
  ${s.refs?`<h3>Other birds in the Quran</h3><div class="card scroll"><table>${s.refs.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td class="small">${esc(r[1])}</td></tr>`).join('')}</table></div>`:''}
  <h3>The Arabic</h3>
  <div class="card">${s.verses.map(v=>`<div class="verse"><div class="muted small">Quran ${esc(v[0])}</div><div class="ar md" lang="ar" dir="rtl">${esc(v[1])}</div></div>`).join('')}
   <p class="small muted" style="margin:8px 0 0">Quran.com Uthmani text. For recitation, listen to a reciter. <a href="https://quran.com/${s.surah}" target="_blank" rel="noopener">Read Surah ${s.surah} on Quran.com</a>.</p></div>
  <h3>Words to learn</h3>
  <div class="card scroll"><table>${s.words.map(w=>`<tr><td style="white-space:nowrap"><span class="ar md" lang="ar">${esc(w[0])}</span></td><td><b>${esc(w[1])}</b></td><td class="small">${esc(w[2])}</td><td><button class="btn sm" data-a="speak" data-t="${esc(w[0])}" aria-label="Hear ${esc(w[1])}">▶ Hear</button></td></tr>`).join('')}</table></div>
  <h3>Notes by evidence type</h3><div class="stack">${s.notes.map(stNote).join('')}</div>
  <p class="small" style="margin-top:12px"><b>Reported occasion of revelation:</b> ${esc(s.occ)}</p>
  <p class="small muted"><b>Review status:</b> ${esc(s.rev)}</p>
  <div class="row" style="margin-top:12px"><button class="btn" data-a="quiz-start" data-k="stories">Take the Stories quiz</button></div>
  <p class="muted small" style="margin-top:12px">English lines are my own plain wording, not a published translation. Read each story in a published translation too (Abdel Haleem, Sahih International, The Study Quran). The new vocabulary cards for these stories are in Review cards.</p>`;
}

function vTimeline(){
  const T=UI.tl,[a,b]=ERAS[T.era],pos=y=>((y-a)/(b-a)*96+2).toFixed(1);
  const evs=EVENTS.map((e,i)=>({e,i})).filter(x=>x.e[0]>=a&&x.e[0]<=b&&(T.cat==='All'||x.e[3]===T.cat)).sort((p,q)=>p.e[0]-q.e[0]);
  const ticks=[0,.25,.5,.75,1].map(f=>Math.round(a+f*(b-a)));
  const sel=T.sel!=null?EVENTS[T.sel]:null;
  return `<p class="eyebrow">Timeline</p><h1>Islamic history, with confidence levels</h1><p class="lede">Dots are to scale within the chosen period. Each event carries an evidence tag so you can see where the record is solid and where it rests on tradition.</p>${legend()}
  <div class="tabs">${ERAS.map((e,i)=>`<button class="btn sm ${T.era===i?'on':''}" data-a="tl-era" data-i="${i}">${e[2]}</button>`).join('')}</div>
  <div class="tabs">${['All',...CATS].map(c=>{const n=EVENTS.filter(e=>e[0]>=a&&e[0]<=b&&(c==='All'||e[3]===c)).length,off=!n&&c!=='All';return `<button class="btn sm ${T.cat===c?'on':''}${off?' dim':''}" data-a="tl-cat" data-c="${esc(c)}" ${off?'disabled aria-disabled="true" title="No events in this period"':''}>${esc(c)} <span class="n">${n}</span></button>`}).join('')}</div>
  <div class="tl-strip">${evs.map(x=>`<button style="left:${pos(x.e[0])}%" class="${T.sel===x.i?'sel':''}" data-a="tl-sel" data-i="${x.i}" aria-label="${esc(x.e[1]+' '+x.e[2])}"></button>`).join('')}${ticks.map((y,i)=>`<span style="left:${2+i*24}%">${y}</span>`).join('')}</div>
  ${sel?`<div class="card rub" style="margin:26px 0 12px"><div class="eyebrow">${esc(sel[1])} CE · ${esc(sel[3])}</div><h3 style="font-size:20px;font-family:var(--disp);font-weight:400">${esc(sel[2])}</h3>${tag(sel[4])} <p class="small" style="margin-top:6px">${esc(sel[5])}</p><p class="small muted" style="margin-top:6px"><b>Reference:</b> ${esc(sel[6]||'not yet added')}. <b>Review:</b> AI-written, not yet checked by a qualified historian.</p></div>`:'<div style="height:26px"></div>'}
  ${evs.length?evs.map(x=>`<button class="ev ${T.sel===x.i?'sel':''}" data-a="tl-sel" data-i="${x.i}"><div class="y">${esc(x.e[1])}</div><div><b>${esc(x.e[2])}</b> ${tag(x.e[4])}<div class="small muted">${esc(x.e[3])}</div></div></button>`).join(''):'<p class="muted">No events in this filter.</p>'}`;
}

function vSS(){
  return `<p class="eyebrow">Sunni and Shia</p><h1>Three voices on each question</h1><p class="lede">Each row gives the Sunni tradition's account, the Shia tradition's account, and what historians say, so none is presented as the neutral default. Within each tradition there is wide variety. Nothing here tells you who is right.</p>${legend()}
  ${SS_ROWS.map(r=>`<h2 style="font-size:22px">${esc(r.t)}</h2><div class="cmp">${r.c.map(c=>`<div class="col"><h3>${esc(c[0])}</h3><p>${esc(c[1])}</p>${tag(c[2])}</div>`).join('')}</div>`).join('')}
  <h2>Branches and schools</h2><div class="grid">${SS_BRANCHES.map(b=>`<div class="card"><h3>${esc(b[0])}</h3><p class="small">${esc(b[1])}</p></div>`).join('')}</div>
  <div class="card rub" style="margin-top:14px"><h3>In Dearborn</h3><p class="small">Dearborn has both Sunni and Shia congregations, and people of both traditions among its Lebanese, Iraqi, Yemeni and other communities. Do not guess someone's tradition from their name, country or accent. Ask only if the relationship supports it.</p></div>
  <div class="row" style="margin-top:12px"><button class="btn" data-a="quiz-start" data-k="sunnishia">Take the Sunni and Shia quiz</button></div>`;
}

function vDearborn(){
  const done=DB_ITEMS.filter(i=>(S.imm[i.id]||{}).done).length;
  return `<p class="eyebrow">Local immersion</p><h1>Dearborn tracker</h1><p class="lede">${done} of ${DB_ITEMS.length} done. Details were gathered from public web listings in December 2026 and I have not confirmed them. Call or check each place before you go, and record the date you verified.</p>
  ${DB_ITEMS.map(i=>{const s=S.imm[i.id]||{};return `<div class="card" style="margin-bottom:10px"><div class="ck" style="border:0;padding:0"><input type="checkbox" id="im-${i.id}" data-ch="imm" data-id="${i.id}" ${s.done?'checked':''} aria-label="Done"><div style="flex:1"><label for="im-${i.id}" style="font-size:15px;color:var(--ink);font-weight:600">${esc(i.t)}</label> <span class="tag C">${esc(i.tag)}</span><p class="small muted" style="margin:4px 0 8px">${esc(i.d)}</p>
   <div class="row"><div><label for="imv-${i.id}">Verified on</label><input type="date" id="imv-${i.id}" data-ch="immv" data-id="${i.id}" value="${esc(s.ver||'')}"></div><div style="flex:1;min-width:200px"><label for="imn-${i.id}">What I learned</label><input id="imn-${i.id}" style="width:100%" data-ch="immn" data-id="${i.id}" value="${esc(s.note||'')}"></div></div></div></div></div>`}).join('')}
  <h2>Etiquette</h2><div class="card"><ul class="small">${ETIQUETTE.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`;
}

function vJournal(){
  const p=PROMPTS[(dayNum()+PROMPTS.length*50)%PROMPTS.length],last=S.journal[0];
  return `<p class="eyebrow">Reflection</p><h1>Journal</h1><p class="lede">Private to this browser unless you export it. Separate what you learned from what you feel. The sliders are for you to notice change over time. They are not progress toward any outcome.</p>
  <div class="card"><label for="j-p">Prompt</label><div id="j-p" style="font-family:var(--disp);font-size:22px;margin-bottom:10px">${esc(p)}</div>
  <textarea id="j-t" placeholder="Write freely."></textarea>
  <div class="row" style="margin-top:8px"><div><label for="j-c">Curiosity (0–10)</label><input id="j-c" type="range" min="0" max="10" value="${last?last.c:5}"></div><div><label for="j-r">Spiritual resonance (0–10)</label><input id="j-r" type="range" min="0" max="10" value="${last?last.r:5}"></div><div><label for="j-q">Open questions</label><input id="j-q" type="number" min="0" style="width:80px" value="${last?last.q:0}"></div>
  <div><label for="j-g">Tag</label><select id="j-g">${['Intellectual','Spiritual','Ethical','Linguistic','Social','Doubt','Question'].map(x=>`<option>${x}</option>`).join('')}</select></div></div>
  <div class="row" style="margin-top:10px"><button class="btn pri" data-a="j-save">Save entry</button></div></div>
  <h2>Entries (${S.journal.length})</h2>${S.journal.length?S.journal.map((j,i)=>`<div class="card" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><span class="eyebrow" style="margin:0">${niceDate(j.d)} · ${esc(j.g)}</span><button class="btn sm" data-a="j-del" data-i="${i}">Delete</button></div><p class="small muted" style="margin:4px 0">${esc(j.p)}</p><p style="white-space:pre-wrap">${esc(j.t)}</p><p class="muted small">Curiosity ${esc(j.c)} · Resonance ${esc(j.r)} · Open questions ${esc(j.q)}</p></div>`).join(''):'<p class="muted">No entries yet.</p>'}`;
}

function vAssess(){
  const m=UI.month??workMonth(),g=gate(m),items=CANDO[m],pct=Math.round(GATE_PASS*100);
  const bm=[3,6,9,12].map(k=>[k,(k*30.4*DAY_MIN/60).toFixed(0),['Pre-A1: script, about 150 words, greetings','A1: read vowelled words, about 350 words, short dialogue','A1+: 600 words, 5-minute small talk in one dialect','A1+ to A2 reading of vowelled text, about 600–900 words, survival speaking in one dialect'][k/3-1]]);
  const bad=[];if(g.c<4)bad.push('Needs '+(4-g.c)+' more can-do statement'+(4-g.c>1?'s':'')+'.');const nq=g.req.filter(r=>!r.ok).length;if(nq)bad.push('Needs '+nq+' assessment'+(nq>1?'s':'')+' at '+pct+'% or more.');
  return `<p class="eyebrow">Mastery gates</p><h1>Monthly proficiency check</h1><p class="lede">The plan moves on when you can do the things, not when the date arrives. A month's gate passes only when <b>at least 4 of its 5 can-do statements are ticked</b> and <b>the latest attempt at each required assessment scores ${pct}% or more</b>. Four ticks with no assessment do not pass. Tick a can-do only when you can do it without help, ideally in front of a person or recorded. Self-assessment tends to run high, so ask a tutor or a native speaker to check one item a month. If the gate is not met, spend a week consolidating, then try again.</p>
  <div class="tabs">${ROAD.map((r,i)=>`<button class="btn sm ${i===m?'on':''}" data-a="as-month" data-m="${i}" aria-label="Month ${i+1}${gate(i).passed?', passed':''}">M${i+1}${gate(i).passed?' ✓':''}</button>`).join('')}</div>
  <div class="card"><h3>Month ${m+1}: ${esc(ROAD[m].m)}</h3>
  <h4 style="margin:10px 0 4px">Can-do statements</h4>${items.map((t,j)=>`<div class="ck"><input type="checkbox" id="cd-${m}-${j}" data-ch="cando" data-k="m${m}-${j}" ${S.cando['m'+m+'-'+j]?'checked':''}><label for="cd-${m}-${j}" style="font-size:15px;color:var(--ink)">${esc(t)}</label></div>`).join('')}
  <p class="small"><b>${g.c}/5 met</b> (4 needed).</p>
  <h4 style="margin:10px 0 4px">Required assessments</h4>
  <ul class="small" id="gate-req">${g.req.map(r=>`<li style="margin-bottom:6px"><b>${esc(r.title)}</b>: ${r.q?(r.ok?'passed':'not yet')+', latest '+r.q.s+'/'+r.q.n+' ('+Math.round(r.pct*100)+'%) on '+niceDate(r.q.ts):'not taken yet'} <button class="btn sm" data-a="quiz-start" data-k="${esc(r.k)}">${r.q?'Retake':'Take it'}</button></li>`).join('')}</ul>
  ${g.partial?'<p class="small muted">No quiz has been written for this month\'s topic yet, so the closest available assessments are used. Ask a tutor or a knowledgeable person to check one can-do in person as well.</p>':''}
  <p style="margin-top:10px"><span class="tag ${g.passed?'D':'X'}" id="gate-tag">${g.passed?'Gate passed':'Not yet'}</span> <span class="small">${g.passed?'':bad.join(' ')}</span></p></div>
  <h2>Realistic benchmarks</h2><div class="card scroll"><table><tr><th>Month</th><th>Total hours at ${DAY_MIN} min every day</th><th>Realistic outcome</th></tr>${bm.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td class="small">${esc(r[2])}</td></tr>`).join('')}</table>
  <p class="muted small">Estimates, not measurements. They rest on the FSI classification of Arabic as one of the hardest languages for English speakers (about 2,200 class hours to professional proficiency) and on my own judgment of what a few dozen hours of mixed-skill study can produce. Missed days lower the hours. Your pace may differ.</p></div>`;
}

function vSources(){
  return `<p class="eyebrow">Sources</p><h1>Reading list and methods evidence</h1><p class="lede">Chosen to cover Muslim, non-Muslim, sympathetic and critical voices. Popular books are labelled. I have not checked current prices or availability. Check your library first (Dearborn Public Library, or the Arab American National Museum's resource library).</p>
  ${SOURCES.map(([g,items])=>`<h2>${g}</h2><div class="card scroll"><table>${items.map(r=>`<tr><td>${esc(r[0])}</td><td class="small"><span class="tag C">${esc(r[1])}</span></td><td class="small muted">${esc(r[2])}</td></tr>`).join('')}</table></div>`).join('')}
  <p class="muted small" style="margin-top:12px">Free online tools worth checking: <a href="https://quran.com" target="_blank" rel="noopener">quran.com</a>, <a href="https://corpus.quran.com" target="_blank" rel="noopener">corpus.quran.com</a>, <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a>, <a href="https://dearbornlibrary.org" target="_blank" rel="noopener">dearbornlibrary.org</a>, <a href="https://arabamericanmuseum.org" target="_blank" rel="noopener">arabamericanmuseum.org</a>.</p>`;
}

function handoff(){
  const st=stat(),m=workMonth(),cal=monthIdx(),n=dayNum(),g=gate(m),her=S.settings.track==='heritage';
  const weak=Object.entries(S.cards).map(([id,c])=>({c,k:deck().find(x=>x.id===id)})).filter(x=>x.k&&x.c.lapses>0).sort((a,b)=>b.c.lapses-a.c.lapses).slice(0,8);
  const unmet=CANDO[m].filter((_,j)=>!S.cando['m'+m+'-'+j]);
  const rec=LETTERS.filter(l=>(S.letters[l[0]]||{}).rec).map(l=>l[0]).join(' ');
  const lastQ=S.quiz.slice(-5).map(q=>`${q.k} ${q.s}/${q.n}`).join('; ');
  const lastL=S.lessons[S.lessons.length-1];
  const learner=her?'LEARNER TRACK: Heritage learner. Understands or speaks some Arabic (often a family dialect: ask which) but reads and writes little. NOT an absolute beginner. Do not teach spoken words they already use as if new. Start from the script and from reading and writing what they already say, and check listening and speaking with a few quick questions first.':'LEARNER TRACK: Beginner in Arabic. Assume no prior Arabic unless the learner tells you otherwise.';
  return `LEARNER PACKET (from Open Ilm ${APP_VERSION}, ${today()}). You do not remember this learner. Use only this packet.
${learner}
GOAL: Islamic studies and Arabic over 12 months, about ${DAY_MIN} minutes a day. The learner's religious background is not assumed, so ask. ${CHARTER.tutor} Do not ask for the learner's real name or contact details.
DAILY ROUTINE (${DAY_MIN} min): ${ROUTINE.map(r=>r.n+' '+r.min).join(', ')}. The learner can study alone. You are optional help, most useful in the Learn block.
TUTOR RULES: Attribute every claim ("Muslims believe", "the Quran says", "historians argue") and tag it Consensus, Traditional, Disputed, Belief or Cultural. Treat Sunni and Shia fairly. Say which Arabic you are teaching (MSA, Quranic, or a named dialect). Do not present any Arabic dialect as uniform. Dialect target: the learner's chosen dialect (ask which). Do not invent dialect features; ask the learner for phrases from native speakers and mark anything unverified. Prefer script over transliteration. Quiz old items before new ones.
STATUS: Plan day ${n} of 365 on the suggested calendar (calendar month ${cal+1}), which is a guide and not a deadline. Working month by mastery: ${m+1} (${ROAD[m].m}). Mastery decides what to teach, not the date. Gate for this month: ${g.c}/5 can-do met, ${g.req.filter(r=>r.ok).length}/${g.req.length} required assessments passed. Streak ${streak()}. Hours logged ${hours().toFixed(1)}.${lastL?' Last tutor lesson logged: #'+lastL.n+' ('+lastL.topics+').':''}
LETTERS: learned ${st.Ll}/28. Marked recognized: ${rec||'none yet'}.
WORDS: learned ${st.Vl}. Cards due today ${st.due}.
WEAKEST CARDS: ${weak.length?weak.map(x=>`${x.k.ar} (${x.k.tr}) = ${x.k.en}, missed ${x.c.lapses}x`).join('; '):'none recorded yet'}.
RECENT QUIZZES: ${lastQ||'none'}.
UNMET CAN-DO THIS MONTH: ${unmet.length?unmet.join(' | '):'all met'}.
TODAY: Spend the first ${ROUTINE[0].min} minutes quizzing the weakest cards (the Remember block), then teach the next item of the month's plan (Islamic studies ${ROAD[m].is} / Arabic ${ROAD[m].ar}).
AT THE END, output this block exactly so I can paste it into Open Ilm:
RECEIPT
LESSON: <number>
TOPICS: <short list>
CONF: islam=<1-5> script=<1-5> speak=<1-5>
NEW: <Arabic with vowels> | <transliteration> | <English> | <register: MSA/Quranic/Yemeni (city)/Islamic term>
(one NEW line per new word, up to 12)
NOTE: <anything I found hard>`;
}
const niceStamp=iso=>{try{return new Date(iso).toLocaleString('en-US',{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'})}catch(e){return iso}};
function impMsg(text,ok){const e=$('#impmsg');if(e){e.textContent=text;e.className='small '+(ok?'ok-msg':'err-msg')}toast(text.length>90?text.slice(0,87)+'…':text)}
function vBackup(){
  const json=JSON.stringify(exportObj()),prev=readPrevious(),dmg=(()=>{try{return localStorage.getItem(KEY_DMG)}catch(e){return null}})();
  return `<p class="eyebrow">Portability</p><h1>Backup and handoff</h1>
  <p class="lede">Open Ilm stores progress in your browser only. That storage can be cleared, is not shared across devices, and no one else can read it. The export below is the real record. Save it somewhere you control, and do it weekly. <span id="lastexp">${S.lastExport?'Last export '+niceDate(S.lastExport)+'.':'You have not exported yet.'}</span> ${storageOK?'':'<b>Browser storage is not available in this view, so changes are kept only until you close the page.</b>'}</p>
  <div class="card"><h3>1. Export everything</h3><p class="small">One JSON file with all of your progress: cards, schedule, quizzes, logs, journal, tracker, texts and settings. Plain text, readable by any program. Copy it, or download it as a file. The export is only counted as done after the copy or the download starts. On iPhone, if the file opens as text instead of saving, tap Share and choose Save to Files.</p>
   <textarea id="exp" readonly class="mono" style="min-height:90px" aria-label="Your export">${esc(json)}</textarea>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-a="exp-copy">Copy</button><button class="btn" data-a="exp-dl" id="dlb">Download file</button><button class="btn" data-a="exp-select">Select all</button></div></div>
  <div class="card" style="margin-top:12px"><h3>2. Import</h3><p class="small">Paste a previous export. The whole file is checked first; a file that is damaged or is not an Open Ilm export is refused and nothing changes. Before any import, your current progress is kept as a recovery copy (section 5).</p>
   <p class="small"><b>Replace</b> overwrites this browser's data with the file. <b>Merge</b> keeps both, with these rules: a card keeps the version reviewed most recently (a tie goes to the one with more successful reviews); a day's log keeps the larger minutes and review counts; can-do ticks, recognized letters and finished tracker items count if ticked on either side; quiz results, journal entries, lessons, custom cards and saved texts are added when they are not already here; notes and answers keep what is already here and fill gaps. Settings, plan start date and last-export date always stay as they are on this device.</p>
   <textarea id="imp" class="mono" placeholder="Paste exported JSON here" aria-label="Paste exported JSON"></textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="imp-replace">Replace</button><button class="btn" data-a="imp-merge">Merge</button></div><p class="small" id="impmsg" role="status"></p></div>
  <div class="card ind" style="margin-top:12px"><h3>3. Handoff to an AI tutor (optional)</h3><p class="small">Paste this at the start of a session with a tutor or AI assistant. It gives them your status without relying on their memory, matches your learner track, and asks for a receipt at the end. You never need this to use Open Ilm.</p>
   <p class="small"><b>Privacy:</b> pasting it into an AI service sends it to that company, which handles it under its own policy. The packet holds your study progress and the cards and notes you typed, not your name unless you typed it. Read it first and delete anything you would not want shared.</p>
   <textarea id="hand" readonly class="mono" style="min-height:240px" aria-label="Handoff packet">${esc(handoff())}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="hand-copy">Copy packet</button></div></div>
  <div class="card" style="margin-top:12px"><h3>4. Import a lesson receipt</h3><p class="small">Paste the RECEIPT block your tutor or AI gives you. New words become cards. Confidence goes in today's log.</p>
   <textarea id="rec" class="mono" placeholder="RECEIPT&#10;LESSON: 2&#10;..." aria-label="Paste a lesson receipt"></textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="rec-import">Import receipt</button></div></div>
  <div class="card" style="margin-top:12px" id="recovery"><h3>5. Recovery</h3>${prev?`<p class="small">A recovery copy of your progress from <b>${esc(niceStamp(prev.at))}</b> (${esc(prev.reason||'kept before a change')}) is kept in this browser. Restoring it swaps it with your current progress, so you can switch back.</p><div class="row"><button class="btn" data-a="prev-restore">Restore recovery copy</button><button class="btn sm" data-a="prev-drop">Discard it</button></div>`:'<p class="small">No recovery copy yet. One is made automatically before every import and every restore.</p>'}
   ${dmg?`<p class="small" style="margin-top:10px"><b>Unreadable saved data was kept.</b> Copy it if you want to keep it or ask someone to look at it.</p><textarea readonly class="mono" style="min-height:70px" aria-label="Damaged saved data">${esc(dmg)}</textarea><div class="row" style="margin-top:6px"><button class="btn sm" data-a="dmg-copy">Copy it</button><button class="btn sm" data-a="dmg-drop">Discard it</button></div>`:''}</div>
  <div class="card" style="margin-top:12px"><h3>Settings</h3><div class="row"><div><label for="trk">Learner track</label><select id="trk" data-ch="track"><option value="beginner" ${S.settings.track!=='heritage'?'selected':''}>Beginner</option><option value="heritage" ${S.settings.track==='heritage'?'selected':''}>Heritage learner (you speak or understand Arabic but read and write little)</option></select></div><div><label for="sd">Plan start date</label><input type="date" id="sd" data-ch="sd" value="${esc(S.start)}"></div><div><label>&nbsp;</label><button class="btn sm" data-a="restart-today">Restart day 1 today</button></div></div>
   <p class="small muted" style="margin-top:10px">To erase everything in this browser, including recovery copies, type RESET.</p><div class="row"><input id="rs" style="width:120px" aria-label="Type RESET"><button class="btn" data-a="reset">Erase</button></div></div>`;
}
function exportObj(){return Object.assign({app:'ilm-portal',schema:SCHEMA,appVersion:APP_VERSION,exportedAt:new Date().toISOString()},S)}
function markExported(){S.lastExport=today();S.dirty=0;persist();const e=$('#lastexp');if(e)e.textContent='Last export '+niceDate(S.lastExport)+'.'}
function blobDownload(name,text){const u=URL.createObjectURL(new Blob([text],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}

const CONF={sure:['D','Sure'],likely:['T','Likely'],unsure:['X','Unsure']};
function vTexts(){
  const all=[...TEXTS,...S.texts.custom];
  return `<p class="eyebrow">Texts from your own chats</p><h1>Reading lab</h1>
  <p class="lede">Add messages you receive, with the sender\'s permission and without names. Tap a word for its meaning. Dialect spelling is not standardized, so spelling here is the writer\'s, not a dictionary\'s.</p>
  ${all.map(t=>{const op=UI.tx.open;return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="eyebrow" style="margin:0">${esc(t.who)}</span>${t.custom?`<button class="btn sm" data-a="tx-del" data-id="${t.id}">Remove</button>`:''}</div>
   ${t.ar?`<div class="ar lg" lang="ar" style="display:flex;flex-wrap:wrap;direction:rtl;gap:2px 10px">${t.ar.split(/\s+/).map((w,i)=>{const k=t.id+'-'+i,known=(t.w||[]).find(x=>x[0].replace(STRIP,'')===w.replace(/[،,.]/g,''));return `<button type="button" class="word ${op[k]?'on':''}" data-a="tx-word" data-k="${k}" data-w="${esc(w)}" data-id="${t.id}" aria-pressed="${op[k]?'true':'false'}"><span lang="ar">${esc(w)}</span><span class="g" dir="ltr">${op[k]&&known?esc(known[2]):op[k]?'?':''}</span></button>`}).join('')}</div>`:`<div style="font-family:var(--disp);font-size:26px">${esc(t.en)}</div>`}
   <p class="small" style="margin-top:6px"><b>My reading.</b> ${esc(t.read)}</p>
   ${(t.w||[]).length?`<p class="small">${t.w.map(w=>`<span class="tag ${CONF[w[3]][0]}">${esc(w[1])}: ${CONF[w[3]][1]}</span>`).join(' ')}</p>`:''}
   ${t.ar&&t.en&&!/^Not provided|^\(no/.test(t.en)?`<p class="small muted">English: ${esc(t.en)}</p>`:''}
   <p class="small muted"><b>Ask:</b> ${esc(t.q)}</p>
   <label for="tn-${t.id}">Native-speaker note</label><input id="tn-${t.id}" style="width:100%" data-ch="txn" data-id="${t.id}" value="${esc(S.texts.notes[t.id]||'')}" placeholder="What your contact says it means, and how they say it">
   ${(t.w||[]).some(w=>w[3]!=='unsure')?`<div class="row" style="margin-top:8px"><button class="btn sm" data-a="tx-cards" data-id="${t.id}">Add the Sure and Likely words to Review</button></div>`:''}</div>`}).join('')}
  <h2>Add a text</h2><div class="card"><p class="small">Type or paste a message. Use "Speaker A" labels, not names.</p>
   <div class="row"><div style="flex:1;min-width:240px"><label for="nt-ar">Arabic</label><input id="nt-ar" class="ar" style="width:100%;font-size:22px" dir="rtl"></div><div style="flex:1;min-width:200px"><label for="nt-en">What it means (if known)</label><input id="nt-en" style="width:100%"></div><div><label for="nt-who">Speaker</label><input id="nt-who" value="Speaker A" style="width:130px"></div></div>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-a="tx-add">Add text</button></div></div>
  <p class="small muted">Texts you add stay in this browser only. They are never uploaded.</p>
  <h2>Questions to ask a native speaker</h2><p class="small muted">You do not need to ask any of these. These are the ones whose answers would improve the plan most. Start with the first five, spread them over weeks, and ask each as a favour, not a task. Save their answers here.</p>
  ${['Start here','If they enjoy it','Optional and sensitive'].map(t=>`<h3 style="margin-top:12px">${t}</h3>${ASK.filter(x=>x.tier===t).map(x=>`<div class="card" style="margin-bottom:8px"><b class="small">${esc(x.q)}</b><p class="small muted" style="margin:4px 0">${esc(x.why)}</p><input style="width:100%" aria-label="Their answer" data-ch="qa" data-id="${x.id}" value="${esc(S.texts.qa[x.id]||'')}" placeholder="Their answer, in your words"></div>`).join('')}`).join('')}`;
}

function vAbout(){
  return `<p class="eyebrow">Data</p><h1>About and license</h1>
  <p class="lede">Open Ilm: Arabic &amp; Islamic Studies. It runs in your browser and stores progress only in this browser. Version ${esc(APP_VERSION)}.</p>
  <div class="stack" style="margin-bottom:14px">${nameCard()}</div>
  <div class="grid w2"><div class="card"><h3>Credits</h3><p class="small">Built by an independent learner with AI assistance (Claude, by Anthropic). No qualified teacher, scholar or native speaker has reviewed it yet.</p></div>
  <div class="card"><h3>License</h3><p class="small">Not yet chosen. All rights are reserved until the owner adds a license.</p></div></div>
   <h2>Purpose and principles</h2><div class="stack">
   <div class="card"><h3>Purpose</h3><p class="small">${esc(CHARTER.purpose)}</p></div>
   <div class="card"><h3>How Open Ilm approaches knowledge</h3><p class="small">${esc(CHARTER.knowledge)}</p></div>
   <div class="card"><h3>Your freedom to explore</h3><p class="small">${esc(CHARTER.freedom)}</p></div>
   <div class="card"><h3>Your privacy</h3><p class="small">${esc(CHARTER.privacy)}</p></div>
   <div class="card"><h3>Guiding principles</h3>${principlesList()}<p class="small" style="margin-bottom:0">${esc(CHARTER.tagline)} ${esc(CHARTER.taglineAlt)}</p></div></div>
   ${shareCard()}
   <h2>What stays on your device, and what can leave it</h2><div class="stack">
  <div class="card"><p class="small"><b>Stays on your device:</b> your progress, cards, logs, journal, notes and settings. There are no accounts and no analytics, and the site loads its fonts and code from its own address, not from other companies.</p></div>
  <div class="card"><p class="small"><b>Can leave your device only when you do it or your system does it:</b> text you paste into an AI assistant or send to someone (the share sheet and any AI service handle it under their own policies); Arabic text spoken by an “online” device voice (see Voice and audio); and pages you open on other sites, such as Quran.com. GitHub Pages stores visitor IP addresses for security purposes, and the copy shared through Claude sits on Claude\'s servers, which keep their own ordinary logs. Open Ilm cannot see or control either.</p></div></div>
  <h2>Please read</h2><div class="stack">
  <div class="card"><p class="small">This is not a scholarly authority. Everything here was drafted by an AI and has not been reviewed by a qualified teacher, scholar or native speaker. It is not independently validated. Check anything that matters with qualified people.</p></div>
  <div class="card"><p class="small">Quran text, word meanings and transliterations were not checked against a printed mushaf by a qualified reader. Verify them.</p></div>
  <div class="card"><p class="small">Dialect cards are marked verify. Dialects vary by place and speaker; ask a native speaker.</p></div>
  <div class="card"><p class="small">Local information (institutions, phone numbers, hours) came from public listings and may be outdated. Confirm before you go.</p></div>
  <div class="card"><p class="small">Progress lives in this browser only. Export a backup from Backup and handoff, and import it to move devices.</p></div></div>
  <h2>Content review status</h2><p class="small muted">Where each kind of content came from, and whether anyone qualified has reviewed it. “AI-checked” means an AI compared it with online reference descriptions. That is not expert review.</p>
  <div class="card scroll"><table><tr><th>Content</th><th>Basis</th><th>Review status</th><th>Open items</th></tr>${CONTENT_STATUS.map(c=>`<tr><td><b>${esc(c.a)}</b></td><td class="small">${esc(c.basis)}</td><td class="small">${esc(c.review)}</td><td class="small muted">${esc(c.open)}</td></tr>`).join('')}</table></div>
   <h2>Help check the Arabic</h2><div class="card"><p class="small">If you speak Arabic, you can help fix the words in Open Ilm in about five minutes. No account. Your answers stay on your device unless you press Send.</p><div class="row"><a class="btn" href="#check">Check with a speaker</a></div></div>
   <h2>Corrections and changes</h2><p class="small">Found a mistake? <a href="${CORRECTIONS_URL}" target="_blank" rel="noopener">Report it on GitHub</a> (a free GitHub account is needed) and include a source if you can. Reports are checked, and confirmed corrections are made and logged here, not quietly changed.</p>
   <div class="card scroll"><table><tr><th>Date</th><th>Version</th><th>What changed</th></tr>${CORRECTIONS.map(c=>`<tr><td class="small" style="white-space:nowrap">${esc(c.d)}</td><td class="small" style="white-space:nowrap">${esc(c.v)}</td><td class="small">${esc(c.t)}</td></tr>`).join('')}</table></div>`;
}
function vVoice(){
  const _ua=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(_ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),AND=/Android/.test(_ua);
  const vs=arVoices(),cur=pickVoice(),sample='مَرْحَبًا، كَيْفَ حَالُك؟',rate=+S.settings.rate||.75;
  return `<p class="eyebrow">Audio</p><h1>Voice and audio</h1>
  <p class="lede">Pick the device voice used by every Listen button. Press Listen again to stop. Device voices are a rough guide to pronunciation; they do not apply tajwīd and they say hard sounds crudely. A native speaker or a trained reciter is better.</p>
  <div class="card ind"><h3>Where the speech is made</h3><p class="small">Voices marked “on device” run on your own device. Voices marked “online” may send the text being spoken, for example the Arabic word you tap, to the company that provides the voice (such as Apple, Google or Microsoft) so it can make the audio. This depends on your browser and system, and this page cannot see which it is. Open Ilm never sends your progress, notes or settings anywhere. If that matters to you, pick an “on device” voice.</p></div>
  <h2>On a phone or tablet</h2>
  <details class="card dv" ${IOS?'open':''}><summary><b>iPhone and iPad</b></summary><ol class="small">
   <li>Open this site in <b>Safari</b> or Chrome, not inside another app's viewer (a chat app, a mail preview or the Claude app). Those viewers can block speech.</li>
   <li>Turn the volume up with a sound playing. Set the side switch to ring, not silent, if your device has one.</li>
   <li>Go to <b>Settings, Accessibility, Spoken Content, Voices, Arabic</b>. Tap a voice and download it. An Enhanced or Premium version sounds better if one is offered.</li>
   <li>Come back to this site and reload the page. Open <b>Voice and audio</b> and the voice should appear below. Press <b>Play voice sample</b>.</li>
   <li>Bluetooth headphones: connect them first. iPhone then sends the sound to them. If it does not, open Control Center, touch the audio card and choose them.</li></ol></details>
  <details class="card dv" ${AND?'open':''} style="margin-top:8px"><summary><b>Android</b></summary><ol class="small">
   <li>Use <b>Chrome</b> and open this site in the browser itself, not inside another app.</li>
   <li>Go to <b>Settings, System (or General management), Languages and input, Text-to-speech output</b>. Choose <b>Speech Recognition and Synthesis from Google</b> as the engine. On Samsung phones you can also use the Samsung engine.</li>
   <li>Tap the gear next to the engine, then <b>Install voice data</b>, and download <b>Arabic</b>. Pick the variety offered, such as Saudi Arabia, Egypt or standard Arabic.</li>
   <li>Press a volume button and raise the <b>Media</b> volume, not just the ringer. Do Not Disturb usually does not mute media, but check it too.</li>
   <li>Reload this site, open <b>Voice and audio</b>, and press <b>Play voice sample</b>. For Bluetooth, check that Media audio is switched on for your headphones in the Bluetooth settings.</li></ol></details>
  <div class="card" style="margin-top:8px"><h3>Still no sound?</h3><ul class="small">
   <li>Press <b>Play test tone</b> at the bottom of this page. If you hear the beep but no voice, the device has no Arabic voice installed or the page is inside a viewer that blocks speech.</li>
   <li>If the voice list says no Arabic voice was found, wait a few seconds and reload, since phones load voices late.</li>
   <li>Close the browser fully and reopen it, or try a second browser.</li>
   <li>Without a voice, you can still learn: Quran.com has recitation audio for every surah, and a native speaker is better than any device voice.</li></ul></div>
  <h2>Arabic voices on this device</h2>
  ${vs.length?`<div class="stack">${vs.map(v=>`<div class="card"><div class="row" style="justify-content:space-between"><div><b>${esc(v.name)}</b> <span class="muted small">${esc(v.lang)}${v.localService?' · on device':' · online'}</span>${cur&&cur.voiceURI===v.voiceURI?' <span class="tag D">In use</span>':''}</div><div class="row"><button class="btn sm" data-a="voice-prev" data-u="${esc(v.voiceURI)}">Preview</button><button class="btn sm pri" data-a="voice-use" data-u="${esc(v.voiceURI)}">Use this voice</button></div></div></div>`).join('')}</div>`
  :`<div class="card rub"><p class="small"><b>No Arabic voice was found.</b> The list may still be loading, so wait a moment and reload. On a Mac you can add one in System Settings, Accessibility, Spoken Content, System Voice, Manage Voices (look for Arabic). On iPhone: Settings, Accessibility, Spoken Content, Voices, Arabic. Voice names and menus vary by system version.</p><button class="btn sm" data-a="refresh">Check again</button></div>`}
  <div class="card" style="margin-top:12px"><h3>Speed</h3><div class="row"><label for="spd" style="margin:0">Speech speed</label><select id="spd" data-ch="rate">${[[.55,'Very slow'],[.75,'Slow (default)'],[.9,'Natural'],[1,'Fast']].map(([r,l])=>`<option value="${r}" ${Math.abs(rate-r)<.01?'selected':''}>${l}</option>`).join('')}</select><button class="btn sm" data-a="voice-prev" data-u="">Preview</button></div><p class="small muted">Preview says: ${esc(sample)} (marḥaban, kayfa ḥāluk? "Hello, how are you?")</p></div>
  <h2>Appearance</h2><div class="card"><p class="small">Colour theme for the whole site. Themes change colours only; the content is the same.</p><div class="swatches">${SKINS.map(x=>`<button class="swb ${(S.settings.skin||'manuscript')===x[0]?'on':''}" data-a="skin" data-k="${x[0]}" aria-pressed="${(S.settings.skin||'manuscript')===x[0]}"><span class="dots" aria-hidden="true">${x[2].map(c=>`<i style="background:${c}"></i>`).join('')}</span>${x[1]}</button>`).join('')}</div></div>
  <h2>Headphones and Bluetooth</h2>
  <div class="card"><p class="small">A web page cannot choose where spoken voices play. The browser hands them to the operating system, so they go wherever the system sends them. If the voice comes out of the laptop speaker while your headphones are connected, try these in order:</p>
  <ol class="small"><li>Connect the headphones, then choose them in System Settings, Sound, Output (Mac) or in the device's audio menu.</li><li>Press the test tone below. If the beep reaches your headphones but the voice does not, the system may send spoken voices to a different output. On a Mac, check System Settings, Sound, Sound Effects, "Play sound effects through". I am not certain this is the cause, so treat it as something to try.</li><li>Try another browser. Safari, Chrome and Firefox route speech differently.</li></ol>
  <div class="row"><button class="btn" data-a="tone">Play test tone</button><button class="btn" data-a="voice-prev" data-u="">Play voice sample</button></div></div>`;
}
function vStart(){
  return `<p class="eyebrow">Five minutes</p><h1>Getting started</h1>
  <p class="lede">No account, no download, no cost. Follow the steps below once, then use Today each day.</p>
  <div class="stack">
  <div class="card"><h3>1. Save the link</h3><p class="small">Bookmark this page, or add it to your phone's home screen so it opens like an app. On iPhone, open it in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, tap the menu, then Add to Home screen or Install app. On a computer, press Ctrl+D (Cmd+D on Mac) to bookmark. Menu names vary by version. <b>On iPhone and iPad, add it to your Home Screen before you start studying.</b> The Home Screen version keeps its own separate saved data, and Safari can clear a website\'s saved data after about a week without a visit. If you already studied in Safari, export a backup first (Backup and handoff) and import it into the Home Screen version.</p></div>
  <div class="card"><h3>2. Use the same browser each time</h3><p class="small">Your progress is saved in this browser on this device only. There is no account. Clearing browser data, using private mode, or switching browsers or devices starts you fresh.</p></div>
  <div class="card"><h3>3. Set up your voice</h3><p class="small">Open <a href="#voice">Voice and audio</a>, preview the Arabic voices and pick one. Press a Listen button again to stop it. If sound plays from the wrong speaker, that page has steps for headphones.</p></div>
  <div class="card"><h3>4. Pick your track</h3><p class="small">In <a href="#backup">Backup and handoff</a>, settings, choose Beginner or Heritage learner (you speak or understand Arabic but read and write little).</p></div>
  <div class="card"><h3>5. First session</h3><ol class="small"><li>Take the foundations check on the Today page, cold, with no studying first. Guessing is fine.</li><li>Open <a href="#alphabet">Alphabet lab</a>. Learn 3 letters and write each one.</li><li>Open <a href="#review">Review cards</a> and do what is due.</li><li>Log your day on Today. A suggested full day is ${DAY_MIN} minutes in five blocks (${ROUTINE.map(r=>r.n+' '+r.min).join(', ')}). On your first day, the first two blocks are enough.</li></ol></div>
  <div class="card"><h3>6. Every week</h3><p class="small">Open Backup and handoff, press Copy, and paste the text into Notes or a message to yourself. That text is your real backup. Paste it into Import to restore it on another device.</p></div>
  <div class="card"><h3>7. Optional tutor</h3><p class="small">A human tutor, a native-speaking relative or any AI assistant can teach alongside Open Ilm. Copy the handoff packet from Backup and handoff and paste it at the start of a session so the tutor knows where you are. To get an AI tutor, go to chatgpt.com, claude.ai or gemini.google.com (or install the app from your app store), create a free account, and start a chat. Free plans may have daily limits and age rules, so check the terms, especially for under-18s. You do not need any of them to use Open Ilm. For pronunciation, a real speaker beats any device voice.</p></div>

  <div class="card"><h3>Good to know</h3><p class="small">Nothing you type leaves your browser. This is a study aid, not a religious authority. Check Quran text and rulings with qualified people. See <a href="#about">About and license</a>.</p></div></div>
  <details class="qc" style="margin-top:16px"><summary>Show the printable quick card</summary><figure class="flow" style="max-width:none"><img src="quick-card.png" alt="Open Ilm quick card: getting started, the daily 35-minute lesson, the weekly backup, how to add an optional AI tutor, and an English and Arabic summary. The same steps are written out below." style="width:100%;height:auto;border-radius:12px"><figcaption class="small muted">The quick card. <a href="quick-card.png" download="open-ilm-quick-card.png">Download the image</a> to text or print it.</figcaption></figure></details>`;
}
function qStop(){SP.n++;SP.key=null;try{speechSynthesis.cancel()}catch(e){};const c=$('#qcard');if(c){c.classList.remove('following');c.querySelectorAll('.word').forEach(w=>w.classList.remove('now','said'))};const b=$('#qplay');if(b){b.textContent='▶ Follow along';b.classList.remove('on')}}
function qPlay(){
  if(SP.key==='__q'){qStop();return}
  const c=$('#qcard'),b=$('#qplay');if(!c)return;spStop();
  const ws=[...c.querySelectorAll('.word')];if(!ws.length)return;
  c.classList.add('following');ws.forEach(w=>w.classList.remove('now','said'));b.textContent='■ Stop';b.classList.add('on');
  SP.key='__q';const id=++SP.n;let i=0;
  const v=pickVoice();
  const fail=m=>{if(SP.n!==id)return;qStop();toast(m)};
  const next=()=>{
    if(SP.n!==id)return;
    if(i>=ws.length){qStop();return}
    const w=ws[i],u=new SpeechSynthesisUtterance(w.dataset.v||w.firstElementChild.textContent);let started=false;
    u.lang=(v&&v.lang)||'ar-SA';u.rate=+S.settings.rate||.75;if(v)u.voice=v;
    const wd=setTimeout(()=>{if(!started)fail('Follow-along stopped: the device did not start speaking. Open Voice and audio for help, or listen on Quran.com.')},6000);
    u.onstart=()=>{started=true;clearTimeout(wd);if(SP.n!==id)return;if(i>0)ws[i-1].classList.replace('now','said')||ws[i-1].classList.add('said');w.classList.add('now');try{w.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}};
    u.onend=()=>{clearTimeout(wd);if(SP.n!==id)return;w.classList.remove('now');w.classList.add('said');i++;setTimeout(next,120)};
    u.onerror=ev=>{clearTimeout(wd);if(SP.n!==id)return;const er=ev&&ev.error;if(er==='interrupted'||er==='canceled')return;fail('Follow-along stopped: this device could not speak the text'+(er?' ('+er+')':'')+'. Open Voice and audio for help, or listen on Quran.com.')};
    try{speechSynthesis.speak(u)}catch(e){clearTimeout(wd);fail('Speech is not available here.')}
  };
  if(!v)toast('No Arabic voice found. Open Voice and audio for help.');
  next();
}

/* ---------- trace and write ---------- */
UI.tr={src:'words',i:0,lvl:2,vow:false,custom:''};
function trList(){const o=UI.tr;if(o.src==='letters')return LETTERS.map(l=>({ar:l[0],tr:l[1],en:l[2]}));if(o.src==='mine'){const c=(o.custom||'').trim();return c?[{ar:c,tr:'',en:'Your word'}]:[]}return VOCAB.map(v=>({ar:v[0],tr:v[1],en:v[2]}))}
function trModel(){const it=trList()[UI.tr.i];if(!it)return'';let t=it.ar;if(!UI.tr.vow)t=t.replace(STRIP,'');return t}
function vTrace(){const o=UI.tr,L=trList();if(o.i>=L.length)o.i=0;const it=L[o.i];
  return `<p class="eyebrow">Trace and write</p><h1>Trace it, then write it from memory</h1>
  <p class="lede">Trace over a model of a letter or word. When that feels easy, fade the model, then write from memory. Tap Check to compare where you drew against the shape. This is a rough check of position only. It cannot judge stroke order or direction, so compare with a printed model or ask a teacher.</p>
  <div class="row">${[['letters','Letters'],['words','Words'],['mine','My word']].map(x=>`<button class="btn sm ${o.src===x[0]?'on':''}" data-a="tr-src" data-k="${x[0]}">${x[1]}</button>`).join('')}</div>
  ${o.src==='mine'?`<div class="row" style="margin-top:8px"><input id="tr-my" class="ar" dir="rtl" lang="ar" style="font-size:22px;width:240px" value="${esc(o.custom)}" aria-label="Type an Arabic word" placeholder="اكتب كلمة"><button class="btn sm" data-a="tr-set">Use this word</button></div><p class="small muted">Tip: use a word you say at home. Type it with an Arabic keyboard, or ask a relative to type it for you.</p>`:`<div class="row" style="margin-top:8px"><select id="tr-pick" data-ch="trpick" aria-label="Choose what to trace" style="max-width:100%">${L.map((x,j)=>`<option value="${j}" ${j===o.i?'selected':''}>${esc(x.ar.replace(STRIP,''))} · ${esc(x.tr)} · ${esc((x.en||'').slice(0,36))}</option>`).join('')}</select></div>`}
  ${it?`<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><div><b>${esc(it.tr||'')}</b> <span class="muted small">${esc(it.en||'')}</span></div><div class="row"><button class="btn sm" data-a="speak" data-t="${esc(it.ar)}">Listen (device voice)</button><button class="btn sm ${o.vow?'on':''}" data-a="tr-vow">Vowel marks</button></div></div>
   <div class="trbox" id="trbox"><canvas id="trg"></canvas><canvas id="trp"></canvas></div>
   <div class="row" style="margin-top:8px"><span class="muted small">Model:</span>${[[2,'Full'],[1,'Faint'],[0,'From memory']].map(x=>`<button class="btn sm ${o.lvl===x[0]?'on':''}" data-a="tr-lvl" data-k="${x[0]}">${x[1]}</button>`).join('')}<button class="btn sm" data-a="tr-clear">Clear</button><button class="btn sm pri" data-a="tr-check">Check</button><button class="btn sm" data-a="tr-next">Next</button></div>
   <p class="small" id="trres" role="status" aria-live="polite" style="margin-top:8px"></p></div>`:`<p class="small muted" style="margin-top:12px">Type a word above to begin.</p>`}
  <p class="small muted">Write right to left. For most letters draw the main body first, then add the dots. Models come from a font, which does not show stroke order.</p>`;
}
async function initTrace(){
  const box=$('#trbox');if(!box)return;const w=box.clientWidth,h=box.clientHeight,gc=$('#trg'),pc=$('#trp'),dpr=Math.min(2,window.devicePixelRatio||1),W=Math.round(w*dpr),H=Math.round(h*dpr);
  gc.width=pc.width=W;gc.height=pc.height=H;
  try{await document.fonts.load('100px Amiri')}catch(e){}
  const t=trModel(),ink=getComputedStyle(document.body).color;
  const draw=(ctx,color)=>{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);if(!t)return;ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';let fs=Math.min(150,h*.62);ctx.font=fs+'px Amiri, serif';const mw=ctx.measureText(t).width;if(mw>w*.88){fs=fs*w*.88/mw;ctx.font=fs+'px Amiri, serif'}ctx.fillStyle=color;ctx.fillText(t,w/2,h*.52)};
  draw(gc.getContext('2d'),ink);gc.style.opacity=UI.tr.lvl===2?.3:UI.tr.lvl===1?.1:0;
  const g=pc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--ind').trim()||ink;
  let on=false,lx=0,ly=0;const pt=e=>{const b=pc.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  pc.addEventListener('pointerdown',e=>{on=true;[lx,ly]=pt(e);pc.setPointerCapture(e.pointerId);g.beginPath();g.arc(lx,ly,4.5,0,7);g.fillStyle=g.strokeStyle;g.fill()});
  pc.addEventListener('pointermove',e=>{if(!on)return;const[x,y]=pt(e);g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();lx=x;ly=y});
  const up=()=>{on=false};pc.addEventListener('pointerup',up);pc.addEventListener('pointercancel',up);
  box.api={clear:()=>{g.save();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.restore()},reveal:()=>{gc.style.opacity=.3},
   score(){const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'),'#000');const m=c.getContext('2d').getImageData(0,0,W,H).data,p=g.getImageData(0,0,W,H).data;
    const C=Math.max(2,Math.round(4*dpr)),gw=Math.ceil(W/C),gh=Math.ceil(H/C),mk=new Uint8Array(gw*gh),ik=new Uint8Array(gw*gh);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=(y*W+x)*4+3,gi=(y/C|0)*gw+(x/C|0);if(m[a]>128)mk[gi]=1;if(p[a]>128)ik[gi]=1}
    const near=(arr,gx,gy)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=gx+dx,y=gy+dy;if(x>=0&&y>=0&&x<gw&&y<gh&&arr[y*gw+x])return true}return false};
    let mt=0,mc=0,it=0,io=0;for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){const i=gy*gw+gx;if(mk[i]){mt++;if(near(ik,gx,gy))mc++}if(ik[i]){it++;if(!near(mk,gx,gy))io++}}
    return{cov:mt?Math.round(mc/mt*100):0,out:it?Math.round(io/it*100):100,ink:it}}};
}
const TRA={
  'tr-src':b=>{UI.tr.src=b.dataset.k;UI.tr.i=0;render(true)},
  'tr-lvl':b=>{UI.tr.lvl=+b.dataset.k;const g=$('#trg');if(g){g.style.opacity=UI.tr.lvl===2?.3:UI.tr.lvl===1?.1:0;$$('[data-a="tr-lvl"]').forEach(x=>x.classList.toggle('on',+x.dataset.k===UI.tr.lvl))}else render(true)},
  'tr-vow':()=>{UI.tr.vow=!UI.tr.vow;render(true)},
  'tr-next':()=>{const n=trList().length;if(n){UI.tr.i=(UI.tr.i+1)%n;render(true)}},
  'tr-set':()=>{UI.tr.custom=($('#tr-my').value||'').trim().slice(0,40);UI.tr.i=0;render(true)},
  'tr-clear':()=>{const b=$('#trbox');b&&b.api&&b.api.clear();const r=$('#trres');if(r)r.textContent=''},
  'tr-check':()=>{const b=$('#trbox');if(!b||!b.api)return;const s=b.api.score(),r=$('#trres');if(UI.tr.lvl===0)b.api.reveal();
    if(s.ink<6){r.textContent='Draw something first.';return}
    const msg=s.cov>=80&&s.out<=20?'Good trace.':s.cov<60?'Part of the shape is not covered. Check the tails, the loops and the dots.':s.out>30?'Many strokes fall outside the shape. Slow down and stay on the line.':'Close. Try once more.';
    r.textContent=msg+' Covered '+s.cov+'% of the shape; '+s.out+'% of your ink was outside it.'+(UI.tr.lvl===0?' The model is now shown for comparison.':'');
    S.trace=S.trace||{};const k=trModel(),o=S.trace[k]||(S.trace[k]={n:0,best:0});o.n++;o.best=Math.max(o.best,Math.max(0,Math.min(s.cov,100-s.out)));save()}
};

/* ---------- speaker check ----------
   A native speaker looks at the words in Open Ilm and says Right, Close or Wrong. The answers are kept on this device only,
   under their own storage key so they never mix with a learner's progress or backup. The page itself sends nothing: at the end
   the person presses Send, which opens their own share sheet (or copies a message). */
const CHK_KEY='ilm-check-v1',CHK_ROUND=10;
const CHK_HOME=[['h1','How do you say “he said” (قال) at home?'],['h2','What words do you use for “what?”, “why?” and “how?”'],['h3','What do you say when someone comes into the house?'],['h4','How do you say thank you, and what do people answer?']];
const CHK_WORD={right:'RIGHT',close:'CLOSE',wrong:'WRONG',skip:'SKIP'};
const chkFresh=()=>({ans:{},home:{},dialect:'',credit:'anon',name:''});
function chkLoad(){const d=chkFresh();try{const o=JSON.parse(localStorage.getItem(CHK_KEY)||'null');if(o&&typeof o==='object'){
  if(o.ans&&typeof o.ans==='object')for(const [k,v] of Object.entries(o.ans)){if(/^v\d{3}$/.test(k)&&v&&CHK_WORD[v.r])d.ans[k]={r:v.r,note:typeof v.note==='string'?v.note.slice(0,300):''}}
  if(o.home&&typeof o.home==='object')for(const [k] of CHK_HOME){if(typeof o.home[k]==='string')d.home[k]=o.home[k].slice(0,300)}
  if(typeof o.dialect==='string')d.dialect=o.dialect.slice(0,80);if(['anon','name','none'].includes(o.credit))d.credit=o.credit;if(typeof o.name==='string')d.name=o.name.slice(0,40)}}catch(e){}return d}
const chk=()=>UI.chk||(UI.chk={d:chkLoad(),stage:'intro',round:[],i:0});
const chkPut=()=>{try{localStorage.setItem(CHK_KEY,JSON.stringify(chk().d))}catch(e){}};
/* The words most in need of a native speaker come first (the ones already marked "verify"), then the rest in order. */
function chkItems(){const all=VOCAB.filter(v=>!RETIRED_IDS.includes(v[5])).map(v=>({id:v[5],ar:v[0],tr:v[1],en:v[2],reg:v[3]}));
  return [...all.filter(x=>/verify/i.test(x.reg)),...all.filter(x=>!/verify/i.test(x.reg))]}
const chkLeft=()=>chkItems().filter(x=>!chk().d.ans[x.id]);
function chkStart(){const C=chk();C.round=chkLeft().slice(0,CHK_ROUND).map(x=>x.id);C.i=0;C.stage=C.round.length?'item':'sum'}
function chkMessage(){
  const d=chk().d,items=chkItems(),got=items.filter(x=>d.ans[x.id]),c={right:0,close:0,wrong:0,skip:0};got.forEach(x=>c[d.ans[x.id].r]++);
  const flat=s=>String(s||'').replace(/\s*[\r\n]+\s*/g,' ').trim();
  const credit=d.credit==='name'&&flat(d.name)?'use my first name: '+flat(d.name):d.credit==='none'?'do not mention me':'as a native speaker, no name';
  const home=CHK_HOME.filter(h=>flat(d.home[h[0]]));
  const L=['Open Ilm check ('+APP_VERSION+')','Speaks: '+(flat(d.dialect)||'not said'),'Credit: '+credit,'Answered '+got.length+': '+c.right+' right, '+c.close+' close, '+c.wrong+' wrong, '+c.skip+' skipped',''];
  got.forEach(x=>{const a=d.ans[x.id],n=flat(a.note);L.push(x.id+' '+x.ar+' = '+CHK_WORD[a.r]+(n?' | '+n:''))});
  if(home.length){L.push('','From home:');home.forEach(h=>L.push(h[0]+' | '+flat(d.home[h[0]])))}
  L.push('','Sent from the Open Ilm speaker check. Nothing else is included.');return L.join('\n')}
function vCheck(){
  const C=chk(),d=C.d,total=chkItems().length,done=Object.keys(d.ans).length;
  if(C.stage==='item'&&C.round[C.i]){
    const x=chkItems().find(y=>y.id===C.round[C.i]),a=d.ans[x.id],bad=a&&(a.r==='close'||a.r==='wrong');
    const btn=(r,t)=>`<button class="btn chk-${r}" data-a="chk-ans" data-r="${r}" aria-pressed="${a&&a.r===r?'true':'false'}">${t}</button>`;
    return `<p class="eyebrow" role="status">Word ${C.i+1} of ${C.round.length}</p>
    <div class="card chk"><div class="ar lg" lang="ar">${esc(x.ar)}</div>
    <div class="row chk-c"><button class="btn sm" data-a="speak" data-t="${esc(x.ar)}">▶ Hear it</button></div>
    ${C.i===0?'<p class="small muted chk-c">The voice is your phone’s computer voice and may sound odd (some phone voices work online). Judge the word, not the voice.</p>':''}
    <dl class="chk-f"><dt>How we wrote the sounds</dt><dd>${esc(x.tr)}</dd><dt>What we say it means</dt><dd>${esc(x.en)}</dd></dl>
    <p class="small muted">${esc(x.reg)}</p>
    <p class="chk-q">Is this right: the Arabic, the sounds and the meaning?</p>
    <div class="chk-btns">${btn('right','Right')}${btn('close','Close')}${btn('wrong','Wrong')}</div>
    ${bad?`<label for="chk-note" style="margin-top:12px;display:block">What should it be? Arabic or English, either is fine (optional)</label><textarea id="chk-note" rows="3" maxlength="300">${esc(a.note)}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="chk-next">Next</button></div>`:''}
    </div>
    <div class="row" style="margin-top:12px"><button class="btn sm" data-a="chk-back" ${C.i?'':'disabled'}>Back</button><button class="btn sm" data-a="chk-skip">Not sure, skip</button><button class="btn sm" data-a="chk-stop">Stop for now</button></div>`}
  if(C.stage==='home'){
    return `<p class="eyebrow">Optional</p><h1>Words from home</h1><p class="lede">Open Ilm wants to teach the way people really talk. Answer any of these in your own words, the way you would say it at home. Arabic script is best. Skip any you like.</p>
    <div class="stack">${CHK_HOME.map(h=>`<div class="card"><label for="chk-h-${h[0]}"><b>${h[1]}</b></label><textarea id="chk-h-${h[0]}" rows="2" maxlength="300" lang="ar" dir="auto">${esc(d.home[h[0]]||'')}</textarea></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn pri" data-a="chk-home-save">Save</button><button class="btn" data-a="chk-sum">Back</button></div>`}
  if(C.stage==='sum'){
    const c={right:0,close:0,wrong:0,skip:0};Object.values(d.ans).forEach(a=>c[a.r]++);
    return `<p class="eyebrow">Almost done</p><h1>${done?'Thank you':'Nothing answered yet'}</h1>
    <p class="lede">${done?`You answered ${done} of ${total}: ${c.right} right, ${c.close} close, ${c.wrong} wrong, ${c.skip} skipped.`:'Go back and answer a few words, or stop here.'} Your answers are saved on this phone only.</p>
    <div class="card"><h3>A little about you (optional)</h3>
    <label for="chk-dial">Which Arabic do you speak at home? For example: Yemeni, Ibb area</label><input id="chk-dial" data-ch="chkmeta" maxlength="80" value="${esc(d.dialect)}" style="width:100%">
    <p style="margin:14px 0 6px"><b>How should we credit you?</b></p>
    <div class="stack"><label><input type="radio" name="chk-credit" data-ch="chkmeta" value="anon" ${d.credit==='anon'?'checked':''}> As “a native speaker”, no name</label>
    <label><input type="radio" name="chk-credit" data-ch="chkmeta" value="name" ${d.credit==='name'?'checked':''}> With my first name</label>
    <label><input type="radio" name="chk-credit" data-ch="chkmeta" value="none" ${d.credit==='none'?'checked':''}> Do not mention me at all</label></div>
    <label for="chk-name" style="margin-top:10px;display:block">First name, only if you chose that</label><input id="chk-name" data-ch="chkmeta" maxlength="40" value="${esc(d.name)}"></div>
    <div class="card"><h3>This is exactly what will be sent</h3><p class="small muted">Nothing else is included. You choose who gets it.</p>
    <textarea id="chk-msg" readonly rows="10" lang="ar" dir="auto">${esc(chkMessage())}</textarea>
    <div class="row" style="margin-top:10px"><button class="btn pri" data-a="chk-send" ${done?'':'disabled'}>Send my answers</button><button class="btn" data-a="chk-copy" ${done?'':'disabled'}>Copy the message</button></div></div>
    <div class="row" style="margin-top:12px">${chkLeft().length?`<button class="btn" data-a="chk-more">Check ${Math.min(CHK_ROUND,chkLeft().length)} more words</button>`:''}<button class="btn" data-a="chk-homeopen">Words from home (optional)</button><button class="btn sm" data-a="chk-reset">Start over and clear this phone</button></div>`}
  return `<p class="eyebrow">Native-speaker check</p><h1>Check this Arabic</h1>
  <p class="lede">The Arabic in Open Ilm was written with AI help, and no native speaker has checked it yet. If you speak Arabic, you can help fix that in about five minutes. You do not need to be an expert, and you can skip anything you are not sure about.</p>
  <div class="card"><h3>How it works</h3><ol class="small"><li>You see a word, how we wrote its sounds, and what we say it means.</li><li>Tap Right, Close or Wrong. If it is not right, say what it should be.</li><li>At the end you press Send, and your answers go in a message to whoever you choose.</li></ol>
  <p class="small muted">Your answers stay on this phone until you press Send, and then they go only where you choose. Nothing is posted anywhere. This checks the language only, not religious content.</p>
  <div class="row"><button class="btn pri" data-a="chk-begin">${done?`Continue (${done} of ${total} done)`:'Start'}</button>${done?`<button class="btn" data-a="chk-sum">See my answers</button>`:''}</div></div>`}

const VIEWS={home:vHome,practice:()=>vGroup('Practice'),library:()=>vGroup('Library'),plan:()=>vGroup('Plan'),settings:()=>vGroup('Settings'),trace:vTrace,start:vStart,voice:vVoice,about:vAbout,check:vCheck,texts:vTexts,today:vToday,roadmap:vRoad,alphabet:vAlpha,review:vReview,quiz:vQuiz,quran:vQuran,compare:vCompare,stories:vStories,timeline:vTimeline,sunnishia:vSS,dearborn:vDearborn,journal:vJournal,assess:vAssess,sources:vSources,backup:vBackup};
let curView='home';
function focusSig(){const a=document.activeElement,m=$('#main');if(!a||a===document.body||!m||!m.contains(a))return null;if(a.id)return '#'+CSS.escape(a.id);const at=['data-a','data-k','data-i','data-id','data-m','data-c','data-r','data-d','data-t','data-q','data-u'].filter(x=>a.hasAttribute(x)).map(x=>'['+x+'="'+CSS.escape(a.getAttribute(x))+'"]').join('');return at?'#main '+a.tagName.toLowerCase()+at:null}
function render(keepScroll){
  const id=(location.hash||'#home').slice(1);curView=VIEWS[id]?id:'home';
  const sig=keepScroll?focusSig():null;
  document.documentElement.dataset.skin=S.settings.skin||'manuscript';const y=window.scrollY;$('#main').innerHTML=VIEWS[curView]();renderNav(curView);badge();if(curView==='start'){try{localStorage.setItem('ilm-seen-start','1')}catch(e){}}
  if(curView==='alphabet')initPad();
  if(curView==='trace')initTrace();
  if(curView==='backup')initDl();
  if(!keepScroll){window.scrollTo(0,0);const mm=$('#main');if(mm)mm.focus({preventScroll:true})}
  else{window.scrollTo(0,y);if(sig){try{const el=$(sig);if(el)el.focus({preventScroll:true})}catch(e){}}}
}

/* ---------- handwriting pad ---------- */
/* After a letter is chosen, bring its lesson into view. Phones always scroll. On a larger screen it scrolls only when the lesson would otherwise be mostly below the fold (a short laptop window), so a tall monitor does not jump. */
function showLetter(){const el=document.getElementById('lt-detail');if(!el)return;const phone=window.matchMedia('(max-width:820px)').matches;if(phone||el.getBoundingClientRect().top>window.innerHeight*.55)el.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
function initPad(){
  const cv=$('#pad');if(!cv)return;const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;cv.width=r.width*dpr;cv.height=r.height*dpr;
  const g=cv.getContext('2d');g.scale(dpr,dpr);g.lineWidth=7;g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(document.body).color;
  let on=false,lx=0,ly=0;const pt=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  cv.addEventListener('pointerdown',e=>{on=true;[lx,ly]=pt(e);cv.setPointerCapture(e.pointerId);g.beginPath();g.arc(lx,ly,3.5,0,7);g.fillStyle=g.strokeStyle;g.fill()});
  cv.addEventListener('pointermove',e=>{if(!on)return;const [x,y]=pt(e);g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();lx=x;ly=y});
  const up=()=>{on=false};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.clearPad=()=>g.clearRect(0,0,cv.width,cv.height);
}
/* Inside a Claude artifact the page cannot start a normal download, so use the host's download capability there. Everywhere else a standard Blob download is used. */
async function initDl(){try{const d=window.claude&&await window.claude.use('downloads');if(d)UI.dl=d}catch(e){}}

/* ---------- quiz engine ---------- */
function startQuiz(k){
  let src,title;
  if(k==='letters'){src=genLetterQs();title='Letter recognition'}
  else if(k==='vocab'){src=genVocabQs();title='Vocabulary check'}
  else{src=shuffle(QB[k].q);title=QB[k].title}
  const qs=src.map(q=>({...q,opts:shuffle(q.o.map((t,i)=>({t,ok:i===q.a})))}));
  UI.quiz={k,title,qs,i:0,pick:null,score:0,miss:[],done:false};
}

/* ---------- actions ---------- */
const A={
  skin:b=>{S.settings.skin=b.dataset.k;save();render(true)},
  'ng-toggle':b=>{const g=b.dataset.g,cur=groupOf(curView),open=UI.navOpen[g]!==undefined?UI.navOpen[g]:g===cur;UI.navOpen[g]=!open;renderNav(curView)},
  go:b=>{location.hash=b.dataset.h},
  refresh:()=>render(true),
  'tm-set':b=>{UI.timer.left=+b.dataset.m*60;UI.timer.run=false;clearInterval(UI.timer.id);render(true)},
  'tm-toggle':()=>{const T=UI.timer;if(T.run){T.left=Math.max(0,Math.round((T.endAt-Date.now())/1000));T.run=false;clearInterval(T.id);const e=$('#tmv');if(e)e.textContent=tmFmt()}else{T.run=true;T.endAt=Date.now()+T.left*1000;T.id=setInterval(()=>{T.left=Math.max(0,Math.round((T.endAt-Date.now())/1000));const e=$('#tmv');if(e)e.textContent=tmFmt();if(T.left<=0){T.run=false;clearInterval(T.id);toast('Time is up. Log your session.');render(true)}},500)}const b=$('#tmb');if(b)b.textContent=T.run?'Pause':'Start'},
  'log-save':()=>{const L=dayLog(),iv=(id,hi)=>{const v=$(id).value.trim();return v===''?0:cint(v,0,hi,0)};L.portal=iv('#lg-portal',1440);L.tutor=iv('#lg-tutor',1440);const les=$('#lg-les').value.trim();if(les==='')delete L.lesson;else L.lesson=cint(les,0,1e5,0);L.conf={islam:+$('#lg-islam').value,script:+$('#lg-script').value,speak:+$('#lg-speak').value};L.note=$('#lg-note').value.slice(0,400);save();toast('Saved to this browser. Export weekly.');render(true)},
  'side-toggle':()=>{try{localStorage.setItem('ilm-side',sideOn()?'0':'1')}catch(e){}applySide()},
  'share-site':async()=>{const d={title:'Open Ilm',text:SHARE_TEXT,url:SITE_URL};try{if(navigator.share){await navigator.share(d);return}}catch(e){if(e&&e.name==='AbortError')return}try{await navigator.clipboard.writeText(SHARE_TEXT+' '+SITE_URL);toast('Link copied. Paste it into a message.')}catch(e){toast('Copy blocked. Select the link above and copy it.')}},
  'copy-link':async()=>{try{await navigator.clipboard.writeText(SITE_URL);toast('Link copied.')}catch(e){toast('Copy blocked. Select the link above and copy it.')}},
  speak:b=>speak(b.dataset.t),
  'speak-row':b=>speak(b.dataset.t),
  'skip-setup':()=>{try{localStorage.setItem('ilm-seen-start','1')}catch(e){}location.hash='#today'},
  'voice-use':b=>{S.settings.voice=b.dataset.u;S.settings.voiceSet=true;save();toast('Voice saved.');render(true);speak('مَرْحَبًا',b.dataset.u)},
  'voice-prev':b=>speak('مَرْحَبًا، كَيْفَ حَالُك؟',b.dataset.u||pickVoice()&&pickVoice().voiceURI||''),
  tone:()=>{try{const C=new(window.AudioContext||window.webkitAudioContext)(),o=C.createOscillator(),g=C.createGain();o.frequency.value=440;g.gain.value=.08;o.connect(g);g.connect(C.destination);o.start();o.stop(C.currentTime+.6)}catch(e){toast('Audio test is not available here.')}},
  'voice-skip':()=>{S.settings.voiceSet=true;save();render(true)},
  'let-sel':b=>{UI.letter=+b.dataset.i;UI.rated=null;render(true);showLetter()},
  'let-step':b=>{UI.letter=(UI.letter+(+b.dataset.d)+LETTERS.length)%LETTERS.length;UI.rated=null;render(true);showLetter()},
  'go-grid':()=>{const g=document.getElementById('lt-grid');if(g)g.scrollIntoView({behavior:'smooth',block:'start'})},
  'let-rec':b=>{const k=LETTERS[UI.letter][0];const o=S.letters[k]||(S.letters[k]={});o.rec=!o.rec;save();b.classList.toggle('on',!!o.rec);b.textContent=o.rec?'Marked recognized':'Mark as recognized';const gb=$('#main .lt button[data-i="'+UI.letter+'"]');if(gb)gb.classList.toggle('rec',!!o.rec);const rn=$('#rec-n');if(rn)rn.textContent=Object.values(S.letters).filter(x=>x.rec).length},
  'pad-clear':()=>{const c=$('#pad');c&&c.clearPad&&c.clearPad()},
  'pad-guide':()=>{UI.guide=!UI.guide;const g=$('.ghost');if(g)g.style.display=UI.guide?'':'none';const b=$('[data-a="pad-guide"]');if(b)b.textContent=UI.guide?'Hide guide':'Show guide'},
  'pad-rate':b=>{const k=LETTERS[UI.letter][0],o=S.letters[k]||(S.letters[k]={});o.wrote=(o.wrote||0)+1;o.last=b.dataset.r;save();UI.rated={k,r:b.dataset.r,n:o.wrote};render(true)},
  'rev-start':()=>{const q=[...dueIds(),...newIds()];UI.rev={active:true,q:q.slice(1),cur:q[0]||null,shown:false,dir:UI.rev.dir||'ar',showTr:false,done:0};render(true)},
  'rev-show':()=>{if(!UI.rev.shown){UI.rev.shown=true;render(true)}},
  'rev-tr':e=>{UI.rev.showTr=true;render(true)},
  'rev-rate':b=>revRate(+b.dataset.q),
  'rev-dir':()=>{UI.rev.dir=UI.rev.dir==='ar'?'en':'ar';render(true)},
  'rev-end':()=>{UI.rev.active=false;render(true)},
  'card-bulk':()=>{const lines=$('#bulk').value.split('\n').map(x=>x.trim()).filter(Boolean);let n=0;lines.forEach(l=>{const p=l.split('|').map(x=>x.trim());if(p.length>=3&&p[0]&&p[2]){addCard(p[0],p[1]||'',p[2],p[3]||'Custom');n++}});if(n){save();toast(n+' card'+(n>1?'s':'')+' added.');render(true)}else toast('No cards found. Use: Arabic | transliteration | English | register')},
  'card-del':b=>{S.custom=S.custom.filter(c=>c.id!==b.dataset.id);delete S.cards[b.dataset.id];save();render(true)},
  'quiz-start':b=>{startQuiz(b.dataset.k);if(curView!=='quiz')location.hash='quiz';else render()},
  'quiz-pick':b=>{const Q=UI.quiz;if(Q.pick!=null)return;Q.pick=+b.dataset.i;const q=Q.qs[Q.i];if(q.opts[Q.pick].ok)Q.score++;else Q.miss.push(q.w);render(true)},
  'quiz-next':()=>{const Q=UI.quiz;if(Q.i+1<Q.qs.length){Q.i++;Q.pick=null}else{Q.done=true;S.quiz.push({k:Q.k,s:Q.score,n:Q.qs.length,ts:today()});save()}render()},
  'quiz-quit':()=>{UI.quiz=null;render()},
  'q-sur':b=>{qStop();UI.quran.s=b.dataset.k;UI.quran.open={};render(true)},
  'q-play':()=>qPlay(),
  'q-mode':b=>{qStop();const o=UI.quran;if(b.dataset.k==='lang'){o.vow=true;o.tr=true;o.gl=false;o.en=false}else{o.vow=true;o.tr=false;o.gl=true;o.en=true}render(true)},
  'q-opt':b=>{qStop();UI.quran[b.dataset.k]=!UI.quran[b.dataset.k];render(true)},
  'q-word':b=>{qStop();const o=UI.quran.open;o[b.dataset.k]=!o[b.dataset.k];render(true)},
  'tx-word':b=>{UI.tx.open[b.dataset.k]=!UI.tx.open[b.dataset.k];render(true)},
  'tx-cards':b=>{const t=[...TEXTS,...S.texts.custom].find(x=>x.id===b.dataset.id);let n=0;(t.w||[]).filter(w=>w[3]!=='unsure').forEach(w=>{addCard(w[0],w[1],w[2],'Dialect, verify');n++});save();toast(n+' cards added to Review.')},
  'tx-add':()=>{const ar=$('#nt-ar').value.trim();if(!ar){toast('Add the Arabic first.');return}S.texts.custom.push({id:'x'+Date.now().toString(36),who:($('#nt-who').value||'Speaker').slice(0,40),ar:ar.slice(0,300),en:$('#nt-en').value.trim().slice(0,300)||'Not provided.',w:[],read:'Added by you. Ask a native speaker.',q:'What does this mean, and how do you say it?'});save();render(true)},
  'tx-del':b=>{S.texts.custom=S.texts.custom.filter(t=>t.id!==b.dataset.id);save();render(true)},
  'cmp-sel':b=>{UI.cmp=+b.dataset.i;render(true)},
  'st-sel':b=>{UI.st=Math.max(0,Math.min(STORIES.length-1,+b.dataset.i||0));render(true)},
  'tl-era':b=>{UI.tl.era=+b.dataset.i;UI.tl.sel=null;const[a_,b_]=ERAS[UI.tl.era];if(UI.tl.cat!=='All'&&!EVENTS.some(e=>e[0]>=a_&&e[0]<=b_&&e[3]===UI.tl.cat))UI.tl.cat='All';render(true)},
  'tl-cat':b=>{UI.tl.cat=b.dataset.c;render(true)},
  'tl-sel':b=>{UI.tl.sel=+b.dataset.i;render(true)},
  'as-month':b=>{UI.month=+b.dataset.m;if(curView!=='assess')location.hash='assess';else render(true)},
  'j-save':()=>{const t=$('#j-t').value.trim();if(!t){toast('Write something first.');return}S.journal.unshift({d:today(),p:$('#j-p').textContent,t:t.slice(0,6000),c:+$('#j-c').value,r:+$('#j-r').value,q:+$('#j-q').value||0,g:$('#j-g').value});save();toast('Saved.');render(true)},
  'j-del':b=>{S.journal.splice(+b.dataset.i,1);save();render(true)},
  'exp-copy':async()=>{const ok=await copyText(JSON.stringify(exportObj()));if(ok)markExported()},
  'exp-select':()=>{const x=$('#exp');if(x){x.focus();x.select();x.setSelectionRange(0,x.value.length)}},
  'exp-dl':async()=>{const name='open-ilm-'+today()+'.json',data=JSON.stringify(exportObj(),null,1);try{if(UI.dl)await UI.dl.save({filename:name,data});else blobDownload(name,data);markExported();toast('Download started. Look in your Downloads folder, or the Files app on iPhone.')}catch(e){toast('The download did not start. Use Copy instead.')}},
  'imp-replace':()=>doImport(false),
  'imp-merge':()=>doImport(true),
  'prev-restore':()=>{const p=readPrevious();if(!p){toast('No recovery copy found.');return}if(!confirm('Restore the recovery copy from '+niceStamp(p.at)+'? Your current progress is kept as a new recovery copy, so you can switch back.'))return;let n;try{n=normalize(p.data,false)}catch(e){toast('The recovery copy cannot be read.');return}keepPrevious('before restoring the earlier copy');S=n.state;S.dirty=Math.max(1,S.dirty);persist();toast('Recovery copy restored.');render()},
  'prev-drop':()=>{prevMem=null;try{localStorage.removeItem(KEY_PREV)}catch(e){}render(true)},
  'dmg-copy':async()=>{let r=null;try{r=localStorage.getItem(KEY_DMG)}catch(e){}if(r)await copyText(r)},
  'dmg-drop':()=>{try{localStorage.removeItem(KEY_DMG)}catch(e){}loadNote='';badge();render(true)},
  'hand-copy':()=>{copyText($('#hand').value)},
  'rec-import':()=>importReceipt($('#rec').value),
  'restart-today':()=>{if(confirm('Make today Day 1 of the 365-day plan? Your cards, logs and quiz results are kept; only the day count and roadmap dates move.')){S.start=today();save();toast('Day 1 is now today.');render(true)}},
  reset:()=>{if($('#rs').value.trim()==='RESET'){S=blank();prevMem=null;loadNote='';[KEY,KEY_PREV,KEY_DMG,KEY_PRE2].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});persist();toast('Erased.');render()}else toast('Type RESET first.')}
};
function addCard(ar,tr,en,reg){if(S.custom.some(c=>c.ar===ar&&c.en===en))return;S.custom.push({id:'C'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ar,tr,en,reg,note:''})}
function revRate(q){
  const R=UI.rev;if(!R.cur)return;rate(R.cur,q);R.done++;
  if(q===0)R.q.push(R.cur);
  R.cur=R.q.shift()||null;R.shown=false;R.showTr=false;render(true);
}
function doImport(merge){
  const raw=$('#imp').value;
  if(!raw.trim()){impMsg('Paste an export first.',false);return}
  if(raw.length>4e6){impMsg('That text is too large to be an Open Ilm export. Nothing was changed.',false);return}
  let d;try{d=JSON.parse(raw)}catch(e){impMsg('That is not valid JSON. Paste the whole export. Nothing was changed.',false);return}
  let n;try{n=normalize(d,true)}catch(e){impMsg(e.message+' Nothing was changed.',false);return}
  const kept=keepPrevious(merge?'before a merge':'before a replace');
  let msg;
  if(!merge){S=n.state;S.dirty=0;msg='Replaced. '+Object.keys(S.cards).length+' cards and '+Object.keys(S.log).length+' daily logs loaded.'}
  else{const copy=JSON.parse(JSON.stringify(S)),R=mergeInto(copy,n.state);S=copy;S.dirty=(S.dirty||0)+1;msg='Merged. '+mergeSummary(R)}
  persist();render();impMsg(msg+(kept?' A recovery copy of what you had is kept (section 5).':' The recovery copy could only be kept for this visit.'),true)
}
function importReceipt(txt){
  const lines=txt.split('\n').map(x=>x.trim()).filter(Boolean);let n=0,les=null,top='';
  lines.forEach(l=>{
    let m;
    if((m=l.match(/^LESSON:\s*(\d+)/i)))les=+m[1];
    else if((m=l.match(/^TOPICS:\s*(.+)/i)))top=m[1];
    else if((m=l.match(/^CONF:\s*(.+)/i))){const o={};m[1].replace(/(islam|script|speak)\s*=\s*([1-5])/gi,(_,k,v)=>{o[k.toLowerCase()]=+v});if(Object.keys(o).length)dayLog().conf=Object.assign({islam:3,script:3,speak:3},o)}
    else if((m=l.match(/^NOTE:\s*(.+)/i)))dayLog().note=m[1].slice(0,400);
    else if((m=l.match(/^NEW:\s*(.+)/i))){const p=m[1].split('|').map(x=>x.trim());if(p.length>=3&&p[0]){addCard(p[0],p[1],p[2],p[3]||'Custom');n++}}
  });
  if(les!=null){S.lessons.push({n:les,topics:top.slice(0,200),d:today()});dayLog().lesson=les}
  if(les==null&&!n){toast('No RECEIPT lines found.');return}
  save();toast('Imported'+(les!=null?' lesson '+les:'')+', '+n+' new card'+(n===1?'':'s')+'.');render(true)
}

const CH={
  skin:el=>{S.settings.skin=el.value;save();render(true)},
  qa:el=>{S.texts.qa[el.dataset.id]=el.value.slice(0,800);save()},
  txn:el=>{S.texts.notes[el.dataset.id]=el.value.slice(0,600);save()},
  np:el=>{S.settings.newPerDay=+el.value;save();render(true)},
  src:el=>{S.settings.src=el.value;save();render(true)},
  imm:el=>{const o=S.imm[el.dataset.id]||(S.imm[el.dataset.id]={});o.done=el.checked;save();render(true)},
  immv:el=>{const o=S.imm[el.dataset.id]||(S.imm[el.dataset.id]={});o.ver=el.value;save()},
  immn:el=>{const o=S.imm[el.dataset.id]||(S.imm[el.dataset.id]={});o.note=el.value.slice(0,500);save()},
  cando:el=>{S.cando[el.dataset.k]=el.checked;save();render(true)},
  track:el=>{S.settings.track=el.value;save();render(true)},
  trpick:el=>{UI.tr.i=+el.value;render(true)},
  rate:el=>{S.settings.rate=+el.value;save();speak('مَرْحَبًا، كَيْفَ حَالُك؟',pickVoice()&&pickVoice().voiceURI||'')},
  hold:el=>{S.settings.holdWords=el.checked;save();render(true)},
  sd:el=>{if(okDate(el.value)){S.start=el.value;save();toast('Start date updated.');render(true)}else toast('That is not a valid date.')}
};
Object.assign(A,TRA);
function chkAdvance(){const C=chk();if(C.i+1<C.round.length){C.i++;render()}else{C.stage='sum';render()}}
function chkReadNote(){const C=chk(),n=$('#chk-note');if(n&&C.round[C.i]&&C.d.ans[C.round[C.i]])C.d.ans[C.round[C.i]].note=n.value.slice(0,300)}
Object.assign(A,{
  'chk-begin':()=>{chkStart();render()},
  'chk-ans':b=>{const C=chk(),id=C.round[C.i];if(!id)return;chkReadNote();const r=b.dataset.r,old=C.d.ans[id];C.d.ans[id]={r,note:r==='close'||r==='wrong'?(old&&old.note)||'':''};chkPut();if(r==='right')chkAdvance();else render(true)},
  'chk-skip':()=>{const C=chk(),id=C.round[C.i];if(!id)return;C.d.ans[id]={r:'skip',note:''};chkPut();chkAdvance()},
  'chk-next':()=>{chkReadNote();chkPut();chkAdvance()},
  'chk-back':()=>{const C=chk();chkReadNote();chkPut();if(C.i>0){C.i--;render()}},
  'chk-stop':()=>{const C=chk();chkReadNote();chkPut();C.stage='sum';render()},
  'chk-sum':()=>{chk().stage='sum';render()},
  'chk-more':()=>{chkStart();render()},
  'chk-homeopen':()=>{chk().stage='home';render()},
  'chk-home-save':()=>{const C=chk();CHK_HOME.forEach(h=>{const t=$('#chk-h-'+h[0]);if(t){const v=t.value.trim().slice(0,300);if(v)C.d.home[h[0]]=v;else delete C.d.home[h[0]]}});chkPut();C.stage='sum';render()},
  'chk-send':async()=>{const t=chkMessage();try{if(navigator.share){await navigator.share({title:'Open Ilm check',text:t});return}}catch(e){if(e&&e.name==='AbortError')return}await copyText(t)},
  'chk-copy':()=>copyText(chkMessage()),
  'chk-reset':()=>{if(!confirm('Clear all your answers from this phone?'))return;try{localStorage.removeItem(CHK_KEY)}catch(e){}UI.chk=null;render()}
});
Object.assign(CH,{chkmeta:el=>{const d=chk().d;if(el.id==='chk-dial')d.dialect=el.value.slice(0,80);else if(el.id==='chk-name')d.name=el.value.slice(0,40);else if(el.name==='chk-credit')d.credit=el.value;chkPut();const m=$('#chk-msg');if(m)m.value=chkMessage()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=A[b.dataset.a];if(f){if(b.tagName==='A'&&b.dataset.a==='as-month'){f(b);return}f(b)}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.ch;if(k&&CH[k])CH[k](e.target)});
/* The speaker check's message preview follows each keystroke, so what is shown is always exactly what Send will send. */
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.ch==='chkmeta')CH.chkmeta(t)});
document.addEventListener('keydown',e=>{
  if(curView!=='review'||!UI.rev.active||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.target.closest&&e.target.closest('button,a'))return;
  if(e.key===' '||e.key==='Enter'){e.preventDefault();A['rev-show']()}
  else if(UI.rev.shown&&'1234'.includes(e.key)&&e.key.length===1)revRate(+e.key-1);
});
window.addEventListener('hashchange',()=>render());
load();render();
if(window.speechSynthesis){speechSynthesis.getVoices();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',()=>{if(location.hash==='#voice')render(true)})}
window.addEventListener('hashchange',()=>{spStop();qStop()});

if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});

})();
