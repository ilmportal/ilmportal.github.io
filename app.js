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
const STRIP=/[ؐ-ًؚ-ٰٟۖ-ۭ]/g;

/* ---------- state ---------- */
const KEY='ilm-portal-share-v1';
let S, storageOK=true;
const blank=()=>({v:1,start:today(),settings:{newPerDay:8,src:'both',skin:'manuscript',track:'beginner'},log:{},cards:{},newCount:{},quiz:[],cando:{},imm:{},journal:[],lessons:[],letters:{},custom:[],lastExport:null,dirty:0,texts:{notes:{},custom:[],qa:{}}});
function load(){try{const r=localStorage.getItem(KEY);if(r){S=Object.assign(blank(),JSON.parse(r));S.settings=Object.assign(blank().settings,S.settings);S.texts=S.texts||{notes:{},custom:[]};S.texts.qa=S.texts.qa||{};return}}catch(e){storageOK=false}S=blank()}
function save(){S.dirty=(S.dirty||0)+1;try{localStorage.setItem(KEY,JSON.stringify(S));storageOK=true}catch(e){storageOK=false}badge()}
const SKINS=[["manuscript", "Classic", ["#E8ECE9", "#A32E1C", "#23495C"]], ["yemen", "Yemen", ["#ECEDEB", "#B01E2B", "#2B3A42"]], ["islam", "Islam", ["#E8EEEA", "#1E6A4B", "#8C6A12"]], ["egypt", "Egypt", ["#F0ECE0", "#0B6B73", "#8A5A00"]], ["lebanon", "Lebanon", ["#F3F2EC", "#2B6A3C", "#A3262D"]], ["iraq", "Iraq", ["#ECEFF3", "#1D4F91", "#8F6A10"]], ["levant", "Levant", ["#EFEEE5", "#5C6B14", "#9C4326"]]];
function badge(){const b=$('#savebadge');if(!b)return;const sk=S.settings.skin||'manuscript';b.innerHTML='<label class="skin-sel">Theme<select data-ch="skin" aria-label="Colour theme">'+SKINS.map(x=>`<option value="${x[0]}" ${sk===x[0]?'selected':''}>${x[1]}</option>`).join('')+'</select></label>'+(storageOK?'Saved in this browser only.':'<b>Browser storage unavailable.</b>')+'<br>'+(S.dirty?S.dirty+' change'+(S.dirty>1?'s':'')+' since last export. ':'')+'<a href="#backup">Export a backup</a>.'}
const dayNum=()=>Math.floor((parse(today())-parse(S.start))/864e5)+1;
const monthIdx=()=>Math.max(0,Math.min(11,Math.floor((dayNum()-1)/30.42)));
const dayLog=(d=today())=>S.log[d]||(S.log[d]={chat:0,portal:0,rev:0});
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
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('Copied.')}catch(e){toast('Copy blocked. Select the text and copy it manually.')}}

/* ---------- deck and scheduling ---------- */
function deck(){
  const L=LETTERS.map((l,i)=>({id:'L'+i,kind:'letter',ar:l[0],tr:l[1],en:l[2],reg:'Alphabet',note:l[4]+'. '+(LETTER_TIPS[l[0]]||'')}));
  const V=VOCAB.map((v,i)=>({id:'V'+i,kind:'vocab',ar:v[0],tr:v[1],en:v[2],reg:v[3],note:v[4]}));
  return [...L,...V,...S.custom.map(c=>({...c,kind:'vocab'}))];
}
function dueIds(){const t=today(),ids=new Set(deck().map(c=>c.id));return Object.entries(S.cards).filter(([id,c])=>ids.has(id)&&c.due<=t).sort((a,b)=>a[1].due<b[1].due?-1:1).map(e=>e[0])}
function newIds(){
  const t=today(),dk=deck(),left=Math.max(0,S.settings.newPerDay-(S.newCount[t]||0)),src=S.settings.src;
  const nl=dk.filter(c=>!S.cards[c.id]&&c.kind==='letter'&&src!=='vocab').map(c=>c.id);
  const nv=dk.filter(c=>!S.cards[c.id]&&c.kind==='vocab'&&src!=='letters').map(c=>c.id);
  const out=[];for(let i=0;out.length<left&&(i<nl.length||i<nv.length);i++){if(i<nl.length&&out.length<left)out.push(nl[i]);if(i<nv.length&&out.length<left)out.push(nv[i])}
  return out;
}
function rate(id,q){
  const t=today(),isNew=!S.cards[id];
  const c=S.cards[id]||(S.cards[id]={ef:2.5,int:0,reps:0,lapses:0,due:t,first:t});
  if(isNew)S.newCount[t]=(S.newCount[t]||0)+1;
  if(q===0){c.reps=0;c.int=0;c.lapses++;c.ef=Math.max(1.3,c.ef-.2);c.due=t}
  else{
    if(q===1){c.int=Math.max(1,Math.round((c.int||1)*1.2));c.ef=Math.max(1.3,c.ef-.15)}
    else if(q===2){c.int=c.reps===0?1:c.reps===1?3:Math.round(c.int*c.ef)}
    else{c.int=c.reps===0?3:c.reps===1?6:Math.round(c.int*c.ef*1.3);c.ef+=.1}
    c.reps++;c.due=addDays(t,c.int);
  }
  c.last=t;dayLog().rev=(dayLog().rev||0)+1;save();
}
const stat=()=>{const dk=deck(),L=dk.filter(c=>c.kind==='letter'),V=dk.filter(c=>c.kind==='vocab');
  const lrn=a=>a.filter(c=>S.cards[c.id]&&S.cards[c.id].reps>=2).length, mat=a=>a.filter(c=>S.cards[c.id]&&S.cards[c.id].int>=21).length;
  return {L:L.length,V:V.length,Ll:lrn(L),Vl:lrn(V),Lm:mat(L),Vm:mat(V),due:dueIds().length,fresh:newIds().length}};
function streak(){let n=0,d=today();const act=x=>{const l=S.log[x];return l&&(l.chat+l.portal>0||l.rev>0)};if(!act(d))d=addDays(d,-1);while(act(d)){n++;d=addDays(d,-1)}return n}
const quizAvg=()=>{const q=S.quiz.slice(-5);return q.length?q.reduce((a,x)=>a+x.s/x.n,0)/q.length:null};
const canTotal=()=>Object.values(S.cando).filter(Boolean).length;
const hours=()=>Object.values(S.log).reduce((a,l)=>a+(l.chat||0)+(l.portal||0),0)/60;

/* ---------- ui state ---------- */
const UI={tx:{open:{}},rev:{active:false,q:[],cur:null,shown:false,dir:'ar',showTr:false,done:0},quiz:null,letter:0,guide:true,quran:{s:'112',vow:true,tr:true,gl:false,open:{}},cmp:0,tl:{era:0,cat:'All',sel:null},month:null,timer:{left:35*60,run:false,id:null}};
const ERAS=[[560,800,'570–800'],[800,1300,'800–1300'],[1300,2030,'1300–today'],[560,2030,'All']];
const tag=g=>`<span class="tag ${g}" title="${esc(TAGS[g][1])}">${TAGS[g][0]}</span>`;
const legend=()=>`<details class="legend-d"><summary>${Object.keys(TAGS).map(k=>tag(k)).join(' ')}<span class="lgh">What the tags mean</span></summary><div class="legend">${Object.keys(TAGS).map(k=>'<span>'+tag(k)+' '+esc(TAGS[k][1].split('.')[0])+'</span>').join('')}</div></details>`;
const meter=(l,v,max,txt)=>`<div class="meter"><span>${l}</span><div class="bar"><i style="width:${Math.min(100,max?v/max*100:0)}%"></i></div><span class="muted">${txt??v+'/'+max}</span></div>`;

/* ---------- navigation ---------- */
const NAV_OLD=[['Overview',[['start','Start here'],['today','Today'],['audit','Curriculum audit'],['roadmap','Roadmap']]],
 ['Practice',[['review','Review cards'],['alphabet','Alphabet lab'],['trace','Trace and write'],['texts','Your texts'],['quran','Quran companion'],['quiz','Quizzes']]],
 ['Library',[['compare','Abrahamic comparison'],['timeline','Timeline'],['sunnishia','Sunni and Shia'],['sources','Sources']]],
 ['Life',[['dearborn','Dearborn tracker'],['journal','Journal'],['assess','Monthly gates']]],
 ['Data',[['voice','Voice and audio'],['backup','Backup and handoff'],['about','About and license']]]];
const NAV_LABEL=Object.fromEntries(NAV_OLD.flatMap(g=>g[1]));NAV_LABEL.home='Home';if(NAV_LABEL.start)NAV_LABEL.start='Getting started';
const NAV=[['Home',['home','start','today']],['Practice',['review','alphabet','trace','texts','quran','quiz']],['Library',['compare','timeline','sunnishia','sources']],['Plan',['roadmap','assess','journal','dearborn']],['Settings',['voice','backup','about']]].map(([g,ids])=>[g,ids.filter(id=>NAV_LABEL[id]).map(id=>[id,NAV_LABEL[id]])]);
const NAV_ICON={Home:'M3 11l9-8 9 8M5 10v10h14V10',Practice:'M4 20l4-1 11-11-3-3L5 16zM14 6l3 3',Library:'M4 5h6v14H4zM12 5h8v14h-8z',Plan:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',Settings:'M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M8 15v4'};
UI.navOpen={};UI.sheet=null;
const GID={Home:'home',Practice:'practice',Library:'library',Plan:'plan',Settings:'settings'};
const GL={Home:'Where to begin.',Practice:'Daily practice: reading, writing, listening and testing yourself.',Library:'Background reading and reference, with the sources behind it.',Plan:'Your roadmap, progress checks, journal and local places.',Settings:'Voice, backups and information about this portal.'};
const DESC={start:'Five-minute setup, step by step.',today:'Your dashboard: streak, cards due and the day\'s session.',home:'Welcome and where things are.',review:'Spaced-repetition cards that are due now.',alphabet:'Learn the letters, forms and sounds.',trace:'Trace letters and words on screen and check your attempt.',texts:'Words and phrases from your own texts, turned into cards.',quran:'Short surahs word by word, with follow-along audio.',quiz:'Test yourself and see what stuck.',compare:'Judaism, Christianity and Islam side by side.',timeline:'Key events across the history.',sunnishia:'The two main branches, described fairly.',sources:'Books, articles and links behind the content.',roadmap:'The twelve months at a glance.',assess:'Monthly can-do checks.',journal:'Notes on what you studied and how it felt.',dearborn:'Local places and community resources.',audit:'Independent review of the original study plan.',voice:'Pick a voice and check sound reaches your headphones.',backup:'Export, import and the handoff packet for a tutor.',about:'Credits, sources and license.'};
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
  const sh=$('#sheet');if(sh){const g=NAV.find(x=>x[0]===UI.sheet);sh.hidden=!g;sh.innerHTML=g?`<div class="sh-h">${g[0]}</div>`+g[1].map(([id,l])=>navLink(id,l).replace('<a ',`<a class="${id===cur?'on':''}" `)).join(''):''}
}

/* ---------- views ---------- */
const SITE_URL='https://ilmportal.github.io/',SHARE_TEXT='Ilm Portal: a free study tool for Arabic and Islamic teachings. No account needed. Works on phones, iPads and computers.';
function shareCard(){return `<div class="card" style="margin-top:14px"><h3>Share Ilm Portal</h3><p class="small">Send the link to someone who might find it useful. It is free, needs no account, and nothing you study is sent anywhere.</p><p class="small"><code>${SITE_URL}</code></p><div class="row"><button class="btn pri" data-a="share-site">Share</button><button class="btn" data-a="copy-link">Copy link</button><a class="btn" href="invitation-card.png" target="_blank" rel="noopener">Invitation card</a></div></div>`}
function vHome(){
  const n=dayNum(),st=stat(),m=monthIdx(),road=ROAD[m],hasStart=!!VIEWS.start;
  const fresh=Object.keys(S.log).length===0&&st.Ll===0&&!S.quiz.length;
  const onboarded=seenStart()||!fresh;
  const age=S.lastExport?Math.floor((parse(today())-parse(S.lastExport))/864e5):null;
  const stale=S.dirty>0&&(age===null||age>=6);
  const hero=!onboarded&&hasStart
   ?`<div class="card ind"><h3>New here? Start with five minutes of setup</h3><p class="small">Save the link, pick a voice, choose your track and take a short first check. No account and no cost.</p><div class="row"><a class="btn pri" href="#start">Get started</a><button class="btn" data-a="skip-setup">Skip to today</button></div></div>`
   :`<div class="card ind"><h3>${n<1?'Starts '+niceDate(S.start):'Day '+n+' · '+esc(road.m)}</h3><p class="small">${st.due?st.due+' card'+(st.due===1?'':'s')+' due for review.':'No cards due right now.'} ${streak()?streak()+'-day streak. ':''}Letters ${st.Ll}/${st.L} · words ${st.Vl}. About 35 minutes covers a full day.</p><div class="row"><a class="btn pri" href="#today">Open today</a><a class="btn" href="#review">Review cards</a>${hasStart?'<a class="btn" href="#start">Setup guide</a>':''}</div></div>`;
  const remind=stale?`<div class="card rub" style="margin-top:12px"><h3>Back up your progress</h3><p class="small">Your progress is saved only in this browser. Browsers can clear saved site data, and Safari may do so after about a week without a visit. Copying a backup takes about ten seconds.</p><div class="row"><a class="btn pri" href="#backup">Back up now</a></div></div>`:'';
  const gc=(h,t,d)=>`<a class="card gcard" href="${h}"><h3>${t}</h3><p class="small muted">${d}</p></a>`;
  return `<p class="eyebrow">Welcome</p><h1>Ilm Portal</h1>
  <p class="lede">A calm place to study Arabic and Islamic teachings, a little each day. Your progress stays in this browser on this device, so it is your own personal Ilm Portal.</p>
  ${hero}${remind}
  <h2>Where things are</h2>
  <div class="grid w2 ggrid">
   ${gc('#practice','Practice','Review cards, the alphabet, tracing, Quran companion and quizzes.')}
   ${gc('#library','Library','Comparison, timeline, Sunni and Shia, and sources.')}
   ${gc('#plan','Plan','Roadmap, monthly gates, journal and local places.')}
   ${gc('#settings','Settings','Voice and audio, backup, and about this portal.')}
  </div>
  ${shareCard()}
  <p class="muted small" style="margin-top:18px">A study aid, not a religious authority. Check Quran text and rulings with qualified people.</p>`;
}
function vToday(){
  const n=dayNum(),st=stat(),L=dayLog(),m=monthIdx(),road=ROAD[m],avg=quizAvg(),prior=n<1;
  const days=[];for(let i=13;i>=0;i--){const d=addDays(today(),-i),l=S.log[d];days.push([d,l?(l.chat||0)+(l.portal||0):0])}
  const mx=Math.max(45,...days.map(x=>x[1])),W=560,H=110,bw=W/14;
  const chart=`<svg viewBox="0 0 ${W} ${H+22}" width="100%" role="img" aria-label="Minutes studied per day, last 14 days">${[0,.5,1].map(f=>`<line x1="0" x2="${W}" y1="${H-f*H}" y2="${H-f*H}" style="stroke:var(--line)" stroke-width="1"/>`).join('')}${days.map((d,i)=>`<rect x="${i*bw+5}" y="${H-d[1]/mx*H}" width="${bw-10}" height="${d[1]/mx*H}" rx="3" style="fill:${i===13?'var(--rub)':'var(--ind)'}"/>`).join('')}<text x="0" y="${H+16}" font-size="11" style="fill:var(--mute)">${niceDate(days[0][0])}</text><text x="${W}" y="${H+16}" font-size="11" text-anchor="end" style="fill:var(--mute)">today</text><text x="${W}" y="10" font-size="11" text-anchor="end" style="fill:var(--mute)">${mx} min</text></svg>`;
  const baseline=!S.quiz.some(q=>q.k==='lesson1');
  return `<p class="eyebrow">${prior?'Starts '+niceDate(S.start):'Day '+n+' of 365 · '+niceDate(today())}</p>
  <h1>${esc(road.m)}</h1><p class="lede">${esc(ROAD[m].ph)} phase. ${esc(road.is)}</p>
  ${S.settings.track==='heritage'?`<div class="card ind" style="margin-bottom:14px"><h3>Heritage learner notes</h3><ul class="small">${HERITAGE_NOTES.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>`:''}
  <div class="tiles">
   <div class="tile"><div class="big">${streak()}</div><div class="lab">day streak</div></div>
   <div class="tile"><div class="big">${st.due}</div><div class="lab">cards due · ${st.fresh} new available</div></div>
   <div class="tile"><div class="big">${st.Ll}/${st.L}</div><div class="lab">letters learned</div></div>
   <div class="tile"><div class="big">${st.Vl}</div><div class="lab">words learned</div></div>
   <div class="tile"><div class="big">${hours().toFixed(1)}</div><div class="lab">hours logged of about 213</div></div>
   <div class="tile"><div class="big">${avg==null?'–':Math.round(avg*100)+'%'}</div><div class="lab">recent quiz average</div></div>
  </div>
  ${S.settings.voiceSet?'':`<div class="card ind" style="margin-bottom:14px"><h3>Choose a voice</h3><p class="small">Pick the device voice for the Listen buttons, and check that sound reaches your headphones.</p><div class="row"><a class="btn pri" href="#voice">Voice and audio</a><button class="btn sm" data-a="voice-skip">Keep the default</button></div></div>`}
  ${baseline?`<div class="card rub"><h3>Baseline not taken</h3><p>Your mastery of lesson 001 has not been assessed. Take a ten-question check so the plan starts from what you actually retained.</p><div class="row"><button class="btn pri" data-a="quiz-start" data-k="lesson1">Take the lesson 001 check</button><button class="btn" data-a="quiz-start" data-k="letters">Letter check</button></div></div>`:''}
  <div class="grid w2" style="margin-top:14px">
   <div class="card"><h3>Today\'s session</h3>
    <div class="stack small">
     <div class="ck"><div><b>35 min with your tutor or AI assistant</b><br><span class="muted">Islamic studies, script, speaking. If it is an AI, ask it to use your handoff packet (Backup and handoff).</span></div></div>
     <div class="ck"><div><b>8–12 min Review cards</b><br><span class="muted">${st.due} due. This replaces the 5-minute end-of-lesson test, because scheduled retrieval of old items measures retention. A test of the lesson just taught does not.</span></div></div>
     <div class="ck"><div><b>5 min handwriting or Quran reading</b><br><span class="muted">Alphabet lab or Quran companion.</span></div></div>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn pri" data-a="go" data-h="review">Start review</button><button class="btn" data-a="go" data-h="alphabet">Alphabet lab</button><button class="btn" data-a="go" data-h="quran">Quran</button></div>
   </div>
   <div class="card"><h3>Focus timer</h3><div class="timer" id="tmv">${tmFmt()}</div>
    <div class="row"><button class="btn sm" data-a="tm-set" data-m="5">5</button><button class="btn sm" data-a="tm-set" data-m="10">10</button><button class="btn sm" data-a="tm-set" data-m="20">20</button><button class="btn sm" data-a="tm-set" data-m="35">35</button><button class="btn pri sm" data-a="tm-toggle" id="tmb">${UI.timer.run?'Pause':'Start'}</button></div></div>
  </div>
  <h2>Log today</h2>
  <div class="card"><div class="row">
   <div><label for="lg-chat">Chat minutes</label><input id="lg-chat" type="number" min="0" max="300" value="${L.chat||35}" style="width:90px"></div>
   <div><label for="lg-portal">Portal minutes</label><input id="lg-portal" type="number" min="0" max="300" value="${L.portal||10}" style="width:90px"></div>
   <div><label for="lg-les">Lesson #</label><input id="lg-les" type="number" min="0" value="${L.lesson||Math.max(1,n)}" style="width:90px"></div>
   ${[['islam','Islamic studies'],['script','Script'],['speak','Speaking']].map(([k,l])=>`<div><label for="lg-${k}">${l} (1–5)</label><select id="lg-${k}">${[1,2,3,4,5].map(v=>`<option ${((L.conf||{})[k]||3)===v?'selected':''}>${v}</option>`).join('')}</select></div>`).join('')}
  </div>
  <label for="lg-note" style="margin-top:10px">What was hard or unclear?</label><input id="lg-note" style="width:100%" value="${esc(L.note||'')}">
  <div class="row" style="margin-top:10px"><button class="btn pri" data-a="log-save">Save today\'s log</button><span class="muted small">${L.chat||L.portal?'Logged.':'Nothing logged yet today.'} Reviews today: ${L.rev||0}.</span></div></div>
  <h2>Last 14 days</h2><div class="card">${chart}</div>
  <h2>Mastery</h2><div class="card">
   ${meter('Letters learned',st.Ll,st.L)}${meter('Words learned',st.Vl,st.V)}${meter('Cards mature (21+ days)',st.Lm+st.Vm,st.L+st.V)}${meter('Can-do statements',canTotal(),60)}${meter('Hours banked',+hours().toFixed(1),213,hours().toFixed(0)+'/213')}
   <p class="muted small" style="margin-top:10px">"Learned" means answered correctly twice in a row. "Mature" means the next review is 21 or more days away. Hours target is 35 minutes a day for a year, as in the original plan.</p></div>
  <h2>Dialect target: ${DIALECT.name}</h2>
  <div class="grid w2"><div class="card ind"><h3>${esc(DIALECT.group)}</h3><p class="small muted">I do not have a reliable reference for every dialect, so treat these as questions to check with a native speaker, not facts.</p><ul class="small">${DIALECT.hypotheses.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>
  <div class="card"><h3>Phrase collector</h3><ol class="small">${DIALECT.protocol.map(h=>`<li>${esc(h)}</li>`).join('')}</ol><div class="row"><button class="btn sm" data-a="go" data-h="review">Add cards</button></div></div></div>
  <div class="card" style="margin-top:14px"><h3>If your speakers change</h3><ul class="small">${DIALECT.fallback.map(h=>`<li>${esc(h)}</li>`).join('')}</ul></div>
  <h2>Reading the language correctly</h2>
  <div class="grid">${REGISTERS.map(r=>`<div class="card"><h3>${esc(r[0])}</h3><p class="small">${esc(r[1])}</p><p class="small muted"><b>Plan:</b> ${esc(r[2])}</p></div>`).join('')}</div>`;
}
const tmFmt=()=>pad2(Math.floor(UI.timer.left/60))+':'+pad2(UI.timer.left%60);

function vAudit(){
  return `<p class="eyebrow">Independent assessment</p><h1>Curriculum audit</h1>
  <p class="lede">I evaluated the plan from your description, not from ChatGPT's own lesson text, so I could not see its flashcards or its exact wording. Findings are my judgment, with evidence where I have it. I rank them by how much they change your outcome.</p>
  <div class="card ind"><h3>What the original plan does well</h3><ul>${AUDIT_OK.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
  <h2>Findings and fixes</h2>
  ${AUDIT.map(a=>`<div class="audit"><div class="sev ${a.s}">${a.s}</div><div><h3>${esc(a.t)}</h3><p class="small">${esc(a.f)}</p></div><div class="fix"><b>Fix.</b> ${esc(a.x)}</div></div>`).join('')}
  <h2>Method upgrades built into this portal</h2>
  <div class="grid">
   ${[['Spaced repetition','Cards return on a widening schedule (1, 3, then about 2.5× the last gap). Spacing is among the best-supported findings in learning research.'],
      ['Retrieval practice','You answer before you see the answer. Self-testing beats rereading.'],
      ['Interleaving','Letters, words, Quran phrases and concepts mix in one deck so you practise telling them apart.'],
      ['Comprehensible input','Quran words come with glosses; weekly dialect listening is set at a level where you catch about 70% of the gist.'],
      ['Pronunciation','Hard sounds (ع ح خ غ ق ص ض ط) need human feedback. Shadow recordings, record yourself, ask a native speaker. A synthetic voice is a rough guide only.'],
      ['Mastery gates','You move on when the can-do statements and quiz scores are met, not on a date. Monthly gates sit in Monthly gates.']].map(x=>`<div class="card"><h3>${x[0]}</h3><p class="small">${x[1]}</p></div>`).join('')}
  </div>
  <h2>How the two AIs divide the work</h2>
  <div class="card scroll"><table><tr><th>Task</th><th>ChatGPT daily lesson</th><th>This portal (Claude)</th><th>You and people</th></tr>
   <tr><td>New content, explanation, conversation</td><td>Leads</td><td>Reference library</td><td>Native speaker for pronunciation</td></tr>
   <tr><td>Memory and scheduling</td><td>Not reliable between sessions</td><td>Owns the ledger</td><td>Exports weekly</td></tr>
   <tr><td>Assessment</td><td>Reads your handoff packet and quizzes the weak items</td><td>Quizzes and gates</td><td>Self-rating, tutor check</td></tr>
   <tr><td>Evidence and balance</td><td>Uses tags and attribution</td><td>Library built that way</td><td>Check claims against sources</td></tr>
   <tr><td>Local practice</td><td>Suggests</td><td>Tracks, with verification</td><td>Calls and goes</td></tr></table></div>
  <p class="muted small" style="margin-top:12px">What I could not verify: the content of ChatGPT lessons beyond your summary; current hours and policies of any Dearborn institution; any Yemeni dialect details beyond very general features. Treat local details as leads. Dialect details marked "verify" need a native speaker from your community.</p>`;
}

function vRoad(){
  const m=monthIdx();
  return `<p class="eyebrow">Revised plan</p><h1>Twelve-month roadmap</h1>
  <p class="lede">The original arc is intact: discovery, practice, intellect, ethics, synthesis. I reordered months to fit the calendar and to put history before law, and I made progress depend on the gates in Monthly gates, not on dates. Each card says how it differs from the original. Dates are estimates of about 30.4 days a month.</p>
  <div class="road">${ROAD.map((r,i)=>{const s=addDays(S.start,Math.round(i*365/12));const c=CANDO[i].filter((_,j)=>S.cando['m'+i+'-'+j]).length;
   return `<div class="m ${i<m?'done':i===m?'now':''}"><div class="eyebrow">Month ${i+1} · ${niceDate(s)} · ${r.ph}</div><h3 style="font-size:18px">${esc(r.m)}</h3>
   <div class="grid w2" style="margin:8px 0"><div class="card"><b class="small">Islamic studies</b><p class="small">${esc(r.is)}</p></div><div class="card"><b class="small">Arabic</b><p class="small">${esc(r.ar)}</p></div></div>
   <p class="small muted"><b>Vs. original:</b> ${esc(r.chg)}${r.cal?' <b>Calendar:</b> '+esc(r.cal):''}</p>
   <p class="small"><a href="#assess" data-a="as-month" data-m="${i}">Gate: ${c}/5 can-do met</a></p></div>`}).join('')}</div>
  <div class="card rub"><h3>Calendar facts used above</h3><p class="small">Ramadan 2027 begins about 8 February, Eid al-Fiṭr about 9–10 March, Eid al-Aḍḥā about 16–17 May, Islamic New Year about 6 June, Ashura about 15 June. These are astronomical estimates. Many communities decide by moon sighting, so dates can differ by a day. Confirm with your local mosque.</p></div>`;
}

function formsOf(l){const c=l[0],nc=l[3];return [['isolated',c],['initial',nc?c:c+'‍'],['medial',nc?'‍'+c:'‍'+c+'‍'],['final','‍'+c]]}
function vAlpha(){
  const i=UI.letter,l=LETTERS[i],rec=Object.values(S.letters).filter(x=>x.rec).length;
  return `<p class="eyebrow">Alphabet lab</p><h1>28 letters, grouped by shape</h1>
  <p class="lede">Learn the skeleton first, then count and place the dots. Tap a letter, listen, trace it. A green mark means you marked it as recognized. ${rec}/28 recognized.</p>
  <div id="lt-grid"></div>${FAMILIES.map((f,fi)=>`<h3 style="margin-top:12px;color:var(--mute)">${esc(f)}</h3><div class="lt">${LETTERS.map((x,j)=>x[5]===fi?`<button class="${j===i?'sel':''} ${S.letters[x[0]]&&S.letters[x[0]].rec?'rec':''}" data-a="let-sel" data-i="${j}" lang="ar" aria-label="${esc(x[1])}">${x[0]}</button>`:'').join('')}</div>`).join('')}
  <div id="lt-detail" class="row lt-nav" style="margin-top:18px;justify-content:space-between"><button class="btn sm" data-a="let-step" data-d="-1">‹ Previous</button><button class="btn sm" data-a="go-grid">↑ All letters</button><button class="btn sm" data-a="let-step" data-d="1">Next ›</button></div>
  <div class="grid w2" style="margin-top:10px">
   <div class="card"><div class="row" style="justify-content:space-between"><div><div class="ar xl" lang="ar">${l[0]}</div></div><div style="flex:1;min-width:180px"><h2 style="margin:0">${l[1]}</h2><p class="small"><b>Sound:</b> ${esc(l[2])}</p><p class="small"><b>Dots:</b> ${esc(l[4])}. <b>Joins:</b> ${l[3]?'only to the previous letter':'both sides'}.</p>${LETTER_TIPS[l[0]]?`<p class="small muted">${esc(LETTER_TIPS[l[0]])}</p>`:''}</div></div>
    <div class="forms" style="margin-top:10px">${formsOf(l).map(f=>`<div><span class="ar" lang="ar">${f[1]}</span><small>${f[0]}</small></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn" data-a="speak" data-t="${l[0]}">Listen (device voice)</button><button class="btn ${S.letters[l[0]]&&S.letters[l[0]].rec?'on':''}" data-a="let-rec">${S.letters[l[0]]&&S.letters[l[0]].rec?'Marked recognized':'Mark as recognized'}</button></div>
    <p class="muted small">Device voices say letter names crudely. Treat them as a rough guide and confirm with a native speaker.</p></div>
   <div class="card"><h3>Write it</h3>
    <div class="pad"><div class="ghost" lang="ar" style="${UI.guide?'':'display:none'}">${l[0]}</div><div class="base"></div><canvas id="pad"></canvas></div>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-a="pad-clear">Clear</button><button class="btn sm" data-a="pad-guide">${UI.guide?'Hide guide':'Show guide'}</button><button class="btn sm" data-a="pad-rate" data-r="good">Looks right</button><button class="btn sm" data-a="pad-rate" data-r="redo">Needs work</button></div>
    ${UI.rated&&UI.rated.k===l[0]?`<div class="okbox" role="status"><b>Logged.</b> Written ${UI.rated.n} time${UI.rated.n===1?'':'s'}. ${UI.rated.r==='good'?'Try it without the guide next.':'Trace it again, slowly.'} <button class="btn sm pri" data-a="let-step" data-d="1">Next letter ›</button></div>`:''}
    <p class="muted small">Write the skeleton first, then the dots. Arabic goes right to left, and most letters sit on a shared baseline. Written ${((S.letters[l[0]]||{}).wrote)||0} time${((S.letters[l[0]]||{}).wrote)===1?'':'s'}. Rate yourself honestly. Compare with a printed model.</p></div>
  </div>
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
    <div class="card fc" data-a="rev-show">${front}${back}${R.shown?'':'<div class="muted small">Say it aloud, then tap or press space to reveal.</div>'}</div>
    ${R.shown?`<div class="rates"><button class="btn" data-a="rev-rate" data-q="0">Again<br><small>1</small></button><button class="btn" data-a="rev-rate" data-q="1">Hard<br><small>2</small></button><button class="btn" data-a="rev-rate" data-q="2">Good<br><small>3</small></button><button class="btn" data-a="rev-rate" data-q="3">Easy<br><small>4</small></button></div>`:''}
    <div class="row" style="margin-top:12px"><button class="btn sm" data-a="rev-dir">Direction: ${R.dir==='ar'?'Arabic → meaning':'Meaning → Arabic'}</button><button class="btn sm" data-a="rev-end">End session</button></div>`;
  }
  const dk=deck();
  return `<p class="eyebrow">Spaced repetition</p><h1>Review cards</h1>
  <p class="lede">Cards you answer well come back later and later. Cards you miss come back today. ${st.due} due now, ${st.fresh} new available today.</p>
  <div class="row"><button class="btn pri" data-a="rev-start" ${st.due+st.fresh?'':'disabled'}>Start session (${st.due+st.fresh})</button>
  <div><label for="np">New cards a day</label><select id="np" data-ch="np">${[4,6,8,10,15,20].map(v=>`<option ${S.settings.newPerDay===v?'selected':''}>${v}</option>`).join('')}</select></div>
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

function qWords(sr){const o=UI.quran;return sr.verses.map((v,vi)=>`<div class="verse"><div class="muted small">Verse ${vi+1}</div>
  <div class="ar md" lang="ar" style="display:flex;flex-wrap:wrap;direction:rtl">${v.w.map((w,wi)=>{const k=vi+'-'+wi,open=o.gl||o.open[k];return `<span class="word ${open?'on':''}" data-a="q-word" data-k="${k}" data-v="${esc(w[0])}"><span>${o.vow?w[0]:w[0].replace(STRIP,'')}</span><span class="g" dir="ltr">${open?esc(w[2]):''}</span></span>`}).join('')}</div>
  ${o.tr?`<div class="small" style="color:var(--ind)">${esc(v.w.map(w=>w[1]).join(' '))}</div>`:''}${o.en!==false?`<div class="small muted">${esc(v.t)}</div>`:''}</div>`).join('')}
function vQuran(){
  const o=UI.quran,sr=SURAHS[o.s];
  return `<p class="eyebrow">Quran reading companion</p><h1>Surah ${sr.n}, ${esc(sr.name)}</h1><p class="lede">${esc(sr.en)} · ${esc(sr.meccan)}. Standard Ḥafṣ text. Tap any word for its meaning. Turn off vowel marks once you know a verse, as readers of printed Arabic do.</p>
  <div class="row">${Object.entries(SURAHS).map(([k,s])=>`<button class="btn ${o.s===k?'on':''}" data-a="q-sur" data-k="${k}">${s.n} · ${s.name}</button>`).join('')}
   <button class="btn sm ${o.vow?'on':''}" data-a="q-opt" data-k="vow">Vowel marks</button><button class="btn sm ${o.tr?'on':''}" data-a="q-opt" data-k="tr">Transliteration</button><button class="btn sm ${o.gl?'on':''}" data-a="q-opt" data-k="gl">All meanings</button><button class="btn sm ${o.en!==false?'on':''}" data-a="q-opt" data-k="en">English line</button><button class="btn pri sm" id="qplay" data-a="q-play">▶ Follow along</button></div>
   <div class="row" style="margin-top:6px"><span class="muted small">Focus:</span><button class="btn sm" data-a="q-mode" data-k="lang">Learn the language</button><button class="btn sm" data-a="q-mode" data-k="mean">Understand the meaning</button><span class="muted small">Presets for the switches above. Mix them as you like.</span></div>
  <div class="card" id="qcard" style="margin-top:12px">${qWords(sr)}</div>
   <p class="small" style="margin-top:8px"><a href="https://quran.com/${sr.n}" target="_blank" rel="noopener">Read Surah ${sr.n} on Quran.com</a> (choose a translation and a reciter in its settings). Best for comparing with a printed copy: Abdel Haleem for readable English, Sahih International for a plain literal one, The Study Quran for commentary.</p>
  <p class="muted small">English lines are my own plain-language translations for orientation. Compare published translations (Abdel Haleem, Sahih International, The Study Quran). For recitation, listen to a qualified reciter on Quran.com; a synthetic voice does not apply tajwīd. The Quran is read aloud from memory by millions of people who do not understand every word, so recite first, then study.</p>
  <h2>Notes by evidence type</h2><div class="stack">${sr.notes.map(n=>`<div class="card">${tag(n[0])} <span class="small">${esc(n[1])}</span></div>`).join('')}</div>
  <h2>Jesus in the Quran: where to look</h2><p class="small muted">References only. Read them in two translations and with a commentary.</p>
  <div class="card scroll"><table>${JESUS_REFS.map(r=>`<tr><td><b>${r[0]}</b></td><td class="small">${esc(r[1])}</td></tr>`).join('')}</table></div>
  <h2>Next surahs to learn</h2><p class="small">109 (al-Kāfirūn), 110 (al-Naṣr), 111 (al-Masad), 105 (al-Fīl). Arabic text and word-by-word data for the surahs above come from Quran.com (Uthmani text); the English lines are my own plain-language orientation, not a published translation.</p>`;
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

function vTimeline(){
  const T=UI.tl,[a,b]=ERAS[T.era],pos=y=>((y-a)/(b-a)*96+2).toFixed(1);
  const evs=EVENTS.map((e,i)=>({e,i})).filter(x=>x.e[0]>=a&&x.e[0]<=b&&(T.cat==='All'||x.e[3]===T.cat)).sort((p,q)=>p.e[0]-q.e[0]);
  const ticks=[0,.25,.5,.75,1].map(f=>Math.round(a+f*(b-a)));
  const sel=T.sel!=null?EVENTS[T.sel]:null;
  return `<p class="eyebrow">Timeline</p><h1>Islamic history, with confidence levels</h1><p class="lede">Dots are to scale within the chosen period. Each event carries an evidence tag so you can see where the record is solid and where it rests on tradition.</p>${legend()}
  <div class="tabs">${ERAS.map((e,i)=>`<button class="btn sm ${T.era===i?'on':''}" data-a="tl-era" data-i="${i}">${e[2]}</button>`).join('')}</div>
  <div class="tabs">${['All',...CATS].map(c=>{const n=EVENTS.filter(e=>e[0]>=a&&e[0]<=b&&(c==='All'||e[3]===c)).length,off=!n&&c!=='All';return `<button class="btn sm ${T.cat===c?'on':''}${off?' dim':''}" data-a="tl-cat" data-c="${esc(c)}" ${off?'disabled aria-disabled="true" title="No events in this period"':''}>${esc(c)} <span class="n">${n}</span></button>`}).join('')}</div>
  <div class="tl-strip">${evs.map(x=>`<button style="left:${pos(x.e[0])}%" class="${T.sel===x.i?'sel':''}" data-a="tl-sel" data-i="${x.i}" aria-label="${esc(x.e[1]+' '+x.e[2])}"></button>`).join('')}${ticks.map((y,i)=>`<span style="left:${2+i*24}%">${y}</span>`).join('')}</div>
  ${sel?`<div class="card rub" style="margin:26px 0 12px"><div class="eyebrow">${esc(sel[1])} CE · ${esc(sel[3])}</div><h3 style="font-size:20px;font-family:var(--disp);font-weight:400">${esc(sel[2])}</h3>${tag(sel[4])} <p class="small" style="margin-top:6px">${esc(sel[5])}</p></div>`:'<div style="height:26px"></div>'}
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
  <h2>Entries (${S.journal.length})</h2>${S.journal.length?S.journal.map((j,i)=>`<div class="card" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><span class="eyebrow" style="margin:0">${niceDate(j.d)} · ${esc(j.g)}</span><button class="btn sm" data-a="j-del" data-i="${i}">Delete</button></div><p class="small muted" style="margin:4px 0">${esc(j.p)}</p><p style="white-space:pre-wrap">${esc(j.t)}</p><p class="muted small">Curiosity ${j.c} · Resonance ${j.r} · Open questions ${j.q}</p></div>`).join(''):'<p class="muted">No entries yet.</p>'}`;
}

function vAssess(){
  const m=UI.month??monthIdx(),items=CANDO[m],c=items.filter((_,j)=>S.cando['m'+m+'-'+j]).length,avg=quizAvg();
  const meet=c>=4&&(avg==null||avg>=.8);
  const bm=[3,6,9,12].map(k=>[k,(k*30.4*6/7*35/60).toFixed(0),(k*30.4*6/7*20/60).toFixed(0),['Pre-A1: script, about 150 words, greetings','A1: read vowelled words, about 350 words, short dialogue','A1+: 600 words, 5-minute small talk in one dialect','A1+ to A2 reading of vowelled text, about 600–900 words, survival speaking in one dialect'][k/3-1]]);
  return `<p class="eyebrow">Mastery gates</p><h1>Monthly proficiency check</h1><p class="lede">Tick a can-do only when you can do it without help, ideally in front of a person or recorded. Four of five and a recent quiz average of 80% or more passes the gate. If not, spend a week consolidating before the next month. Self-assessment tends to run high, so ask a tutor or a native speaker to check one item a month.</p>
  <div class="tabs">${ROAD.map((r,i)=>`<button class="btn sm ${i===m?'on':''}" data-a="as-month" data-m="${i}">M${i+1}</button>`).join('')}</div>
  <div class="card"><h3>Month ${m+1}: ${esc(ROAD[m].m)}</h3>${items.map((t,j)=>`<div class="ck"><input type="checkbox" id="cd-${m}-${j}" data-ch="cando" data-k="m${m}-${j}" ${S.cando['m'+m+'-'+j]?'checked':''}><label for="cd-${m}-${j}" style="font-size:15px;color:var(--ink)">${esc(t)}</label></div>`).join('')}
  <p style="margin-top:10px"><b>${c}/5 met.</b> Recent quiz average ${avg==null?'not available':Math.round(avg*100)+'%'}. <span class="tag ${meet?'D':'X'}">${meet?'Gate met':'Not yet'}</span></p>
  <div class="row"><button class="btn" data-a="quiz-start" data-k="${['lesson1','pillars','evidence','compare','sunnishia','compare'][Math.min(m,5)]||'evidence'}">Take a related quiz</button></div></div>
  <h2>Realistic benchmarks</h2><div class="card scroll"><table><tr><th>Month</th><th>Total hours (6 days a week, 35 min)</th><th>Arabic hours (20 min)</th><th>Realistic outcome</th></tr>${bm.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="small">${esc(r[3])}</td></tr>`).join('')}</table>
  <p class="muted small">Estimates, not measurements. They rest on the FSI classification of Arabic as one of the hardest languages for English speakers (about 2,200 class hours to professional proficiency) and on my own judgment of what a few dozen hours of mixed-skill study can produce. Your pace may differ.</p></div>`;
}

function vSources(){
  return `<p class="eyebrow">Sources</p><h1>Reading list and methods evidence</h1><p class="lede">Chosen to cover Muslim, non-Muslim, sympathetic and critical voices. Popular books are labelled. I have not checked current prices or availability. Check your library first (Dearborn Public Library, or the Arab American National Museum's resource library).</p>
  ${SOURCES.map(([g,items])=>`<h2>${g}</h2><div class="card scroll"><table>${items.map(r=>`<tr><td>${esc(r[0])}</td><td class="small"><span class="tag C">${esc(r[1])}</span></td><td class="small muted">${esc(r[2])}</td></tr>`).join('')}</table></div>`).join('')}
  <p class="muted small" style="margin-top:12px">Free online tools worth checking: <a href="https://quran.com" target="_blank" rel="noopener">quran.com</a>, <a href="https://corpus.quran.com" target="_blank" rel="noopener">corpus.quran.com</a>, <a href="https://sunnah.com" target="_blank" rel="noopener">sunnah.com</a>, <a href="https://dearbornlibrary.org" target="_blank" rel="noopener">dearbornlibrary.org</a>, <a href="https://arabamericanmuseum.org" target="_blank" rel="noopener">arabamericanmuseum.org</a>.</p>`;
}

function handoff(){
  const st=stat(),m=monthIdx(),n=dayNum();
  const weak=Object.entries(S.cards).map(([id,c])=>({c,k:deck().find(x=>x.id===id)})).filter(x=>x.k&&x.c.lapses>0).sort((a,b)=>b.c.lapses-a.c.lapses).slice(0,8);
  const unmet=CANDO[m].filter((_,j)=>!S.cando['m'+m+'-'+j]);
  const rec=LETTERS.filter(l=>(S.letters[l[0]]||{}).rec).map(l=>l[0]).join(' ');
  const lastQ=S.quiz.slice(-5).map(q=>`${q.k} ${q.s}/${q.n}`).join('; ');
  const lastL=S.lessons[S.lessons.length-1];
  return `LEARNER PACKET (from Ilm Portal, ${today()}). You do not remember this learner. Use only this packet.
GOAL: Islamic studies and Arabic over 12 months. Absolute beginner in Arabic. Exploring Islam with no predetermined outcome. Do not steer toward or away from conversion.
TUTOR RULES: Attribute every claim ("Muslims believe", "the Quran says", "historians argue") and tag it Consensus, Traditional, Disputed, Belief or Cultural. Treat Sunni and Shia fairly. Say which Arabic you are teaching (MSA, Quranic, or a named dialect). Do not present any Arabic dialect as uniform. Dialect target: the learner\'s chosen dialect (ask which). Do not invent dialect features; ask the learner for phrases from native speakers and mark anything unverified. Prefer script over transliteration. Quiz old items before new ones.
STATUS: Day ${n} of 365 (month ${m+1}: ${ROAD[m].m}). Streak ${streak()}. Hours logged ${hours().toFixed(1)}.${lastL?' Last lesson logged: #'+lastL.n+' ('+lastL.topics+').':''}
LETTERS: learned ${st.Ll}/28. Marked recognized: ${rec||'none yet'}.
WORDS: learned ${st.Vl}. Cards due today ${st.due}.
WEAKEST CARDS: ${weak.length?weak.map(x=>`${x.k.ar} (${x.k.tr}) = ${x.k.en}, missed ${x.c.lapses}x`).join('; '):'none recorded yet'}.
RECENT QUIZZES: ${lastQ||'none'}.
UNMET CAN-DO THIS MONTH: ${unmet.length?unmet.join(' | '):'all met'}.
TODAY: Open with 5 retrieval questions from the weakest cards, then teach the next item of the month's plan (Islamic studies ${ROAD[m].is} / Arabic ${ROAD[m].ar}).
AT THE END, output this block exactly so I can paste it into the portal:
RECEIPT
LESSON: <number>
TOPICS: <short list>
CONF: islam=<1-5> script=<1-5> speak=<1-5>
NEW: <Arabic with vowels> | <transliteration> | <English> | <register: MSA/Quranic/Yemeni (city)/Islamic term>
(one NEW line per new word, up to 12)
NOTE: <anything I found hard>`;
}
function vBackup(){
  const json=JSON.stringify(S);
  return `<p class="eyebrow">Portability</p><h1>Backup and handoff</h1>
  <p class="lede">This portal stores progress in your browser only. That storage can be cleared, is not shared across devices, and Claude cannot read it. The export below is the real record. Save it somewhere you control, and do it weekly. ${S.lastExport?'Last export '+niceDate(S.lastExport)+'.':'You have not exported yet.'} ${storageOK?'':'<b>Browser storage is not available in this view, so changes are kept only until you close the page.</b>'}</p>
  <div class="card"><h3>1. Export everything</h3><p class="small">One JSON file: cards, schedule, quizzes, logs, journal, tracker. Plain text, readable by any AI or program. If the buttons below do not work, tap the box, select all, copy, and paste it into Notes or a message to yourself.</p>
   <textarea id="exp" readonly class="mono" style="min-height:90px">${esc(json)}</textarea>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-a="exp-copy">Copy</button><button class="btn" data-a="exp-dl" id="dlb" style="display:none">Download file</button></div></div>
  <div class="card" style="margin-top:12px"><h3>2. Import</h3><p class="small">Paste a previous export. Replace overwrites this browser's data. Merge keeps both, using the more recent card state.</p>
   <textarea id="imp" class="mono" placeholder="Paste exported JSON here"></textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="imp-replace">Replace</button><button class="btn" data-a="imp-merge">Merge</button></div></div>
  <div class="card ind" style="margin-top:12px"><h3>3. Handoff to an AI tutor</h3><p class="small">Paste this at the start of a lesson. It gives the tutor your actual status without relying on its memory, and asks for a receipt at the end.</p>
   <textarea id="hand" readonly class="mono" style="min-height:240px">${esc(handoff())}</textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="hand-copy">Copy packet</button></div></div>
  <div class="card" style="margin-top:12px"><h3>4. Import a lesson receipt</h3><p class="small">Paste the RECEIPT block your AI tutor gives you. New words become cards. Confidence goes in today's log.</p>
   <textarea id="rec" class="mono" placeholder="RECEIPT&#10;LESSON: 2&#10;..."></textarea><div class="row" style="margin-top:8px"><button class="btn pri" data-a="rec-import">Import receipt</button></div></div>
  <div class="card" style="margin-top:12px"><h3>Settings</h3><div class="row"><div><label for=\"trk\">Learner track</label><select id=\"trk\" data-ch=\"track\"><option value=\"beginner\" ${S.settings.track!=='heritage'?'selected':''}>Beginner</option><option value=\"heritage\" ${S.settings.track==='heritage'?'selected':''}>Heritage learner (you speak or understand Arabic but read and write little)</option></select></div><div><label for="sd">Plan start date</label><input type="date" id="sd" data-ch="sd" value="${S.start}"></div><div><label>&nbsp;</label><button class="btn sm" data-a="restart-today">Restart day 1 today</button></div></div>
   <p class="small muted" style="margin-top:10px">To erase everything in this browser, type RESET.</p><div class="row"><input id="rs" style="width:120px" aria-label="Type RESET"><button class="btn" data-a="reset">Erase</button></div></div>`;
}

const CONF={sure:['D','Sure'],likely:['T','Likely'],unsure:['X','Unsure']};
function vTexts(){
  const all=[...TEXTS,...S.texts.custom];
  return `<p class="eyebrow">Texts from your own chats</p><h1>Reading lab</h1>
  <p class="lede">Add messages you receive, with the sender\'s permission and without names. Tap a word for its meaning. Dialect spelling is not standardized, so spelling here is the writer\'s, not a dictionary\'s.</p>
  ${all.map(t=>{const op=UI.tx.open;return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="eyebrow" style="margin:0">${esc(t.who)}</span>${t.custom?`<button class="btn sm" data-a="tx-del" data-id="${t.id}">Remove</button>`:''}</div>
   ${t.ar?`<div class="ar lg" lang="ar" style="display:flex;flex-wrap:wrap;direction:rtl;gap:2px 10px">${t.ar.split(/\s+/).map((w,i)=>{const k=t.id+'-'+i,known=(t.w||[]).find(x=>x[0].replace(STRIP,'')===w.replace(/[،,.]/g,''));return `<span class="word ${op[k]?'on':''}" data-a="tx-word" data-k="${k}" data-w="${esc(w)}" data-id="${t.id}"><span>${esc(w)}</span><span class="g" dir="ltr">${op[k]&&known?esc(known[2]):op[k]?'?':''}</span></span>`}).join('')}</div>`:`<div style="font-family:var(--disp);font-size:26px">${esc(t.en)}</div>`}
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
  <p class="lede">A self-study portal for Islamic studies and Arabic. It runs in your browser and stores progress only in this browser.</p>
  <div class="grid w2"><div class="card"><h3>Credits</h3><p class="small">Built with help from Claude (Anthropic). Author: to be added by the owner.</p></div>
  <div class="card"><h3>License</h3><p class="small">Not yet chosen. All rights are reserved until the owner adds a license.</p></div></div>
  ${shareCard()}<h2>Please read</h2><div class="stack">
  <div class="card"><p class="small">This is not a scholarly authority. Content is meant to be reviewed by a qualified teacher before you rely on it.</p></div>
  <div class="card"><p class="small">Quran text, word meanings and translations were not checked against a printed mushaf. Verify them.</p></div>
  <div class="card"><p class="small">Dialect cards are marked verify. Dialects vary by place and speaker; ask a native speaker.</p></div>
  <div class="card"><p class="small">Local information (institutions, phone numbers, hours) came from public listings and may be outdated. Confirm before you go.</p></div>
  <div class="card"><p class="small">Progress lives in this browser only. Export a backup from Backup and handoff, and import it to move devices.</p></div></div>`;
}
function vVoice(){
  const _ua=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(_ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),AND=/Android/.test(_ua);
  const vs=arVoices(),cur=pickVoice(),sample='مَرْحَبًا، كَيْفَ حَالُك؟',rate=+S.settings.rate||.75;
  return `<p class="eyebrow">Audio</p><h1>Voice and audio</h1>
  <p class="lede">Pick the device voice used by every Listen button. Press Listen again to stop. Device voices are a rough guide to pronunciation; they do not apply tajwīd and they say hard sounds crudely. A native speaker or a trained reciter is better.</p>
  <h2>On a phone or tablet</h2>
  <details class="card dv" ${IOS?'open':''}><summary><b>iPhone and iPad</b></summary><ol class="small">
   <li>Open the portal in <b>Safari</b> or Chrome, not inside another app's viewer (a chat app, a mail preview or the Claude app). Those viewers can block speech.</li>
   <li>Turn the volume up with a sound playing. Set the side switch to ring, not silent, if your device has one.</li>
   <li>Go to <b>Settings, Accessibility, Spoken Content, Voices, Arabic</b>. Tap a voice and download it. An Enhanced or Premium version sounds better if one is offered.</li>
   <li>Come back to the portal and reload the page. Open <b>Voice and audio</b> and the voice should appear below. Press <b>Play voice sample</b>.</li>
   <li>Bluetooth headphones: connect them first. iPhone then sends the sound to them. If it does not, open Control Center, touch the audio card and choose them.</li></ol></details>
  <details class="card dv" ${AND?'open':''} style="margin-top:8px"><summary><b>Android</b></summary><ol class="small">
   <li>Use <b>Chrome</b> and open the portal in the browser itself, not inside another app.</li>
   <li>Go to <b>Settings, System (or General management), Languages and input, Text-to-speech output</b>. Choose <b>Speech Recognition and Synthesis from Google</b> as the engine. On Samsung phones you can also use the Samsung engine.</li>
   <li>Tap the gear next to the engine, then <b>Install voice data</b>, and download <b>Arabic</b>. Pick the variety offered, such as Saudi Arabia, Egypt or standard Arabic.</li>
   <li>Press a volume button and raise the <b>Media</b> volume, not just the ringer. Do Not Disturb usually does not mute media, but check it too.</li>
   <li>Reload the portal, open <b>Voice and audio</b>, and press <b>Play voice sample</b>. For Bluetooth, check that Media audio is switched on for your headphones in the Bluetooth settings.</li></ol></details>
  <div class="card" style="margin-top:8px"><h3>Still no sound?</h3><ul class="small">
   <li>Press <b>Play test tone</b> at the bottom of this page. If you hear the beep but no voice, the device has no Arabic voice installed or the page is inside a viewer that blocks speech.</li>
   <li>If the voice list says no Arabic voice was found, wait a few seconds and reload, since phones load voices late.</li>
   <li>Close the browser fully and reopen it, or try a second browser.</li>
   <li>Without a voice, you can still learn: Quran.com has recitation audio for every surah, and a native speaker is better than any device voice.</li></ul></div>
  <h2>Arabic voices on this device</h2>
  ${vs.length?`<div class="stack">${vs.map(v=>`<div class="card"><div class="row" style="justify-content:space-between"><div><b>${esc(v.name)}</b> <span class="muted small">${esc(v.lang)}${v.localService?' · on device':' · online'}</span>${cur&&cur.voiceURI===v.voiceURI?' <span class="tag t-D">In use</span>':''}</div><div class="row"><button class="btn sm" data-a="voice-prev" data-u="${esc(v.voiceURI)}">Preview</button><button class="btn sm pri" data-a="voice-use" data-u="${esc(v.voiceURI)}">Use this voice</button></div></div></div>`).join('')}</div>`
  :`<div class="card rub"><p class="small"><b>No Arabic voice was found.</b> The list may still be loading, so wait a moment and reload. On a Mac you can add one in System Settings, Accessibility, Spoken Content, System Voice, Manage Voices (look for Arabic). On iPhone: Settings, Accessibility, Spoken Content, Voices, Arabic. Voice names and menus vary by system version.</p><button class="btn sm" data-a="refresh">Check again</button></div>`}
  <div class="card" style="margin-top:12px"><h3>Speed</h3><div class="row"><label for="spd" style="margin:0">Speech speed</label><select id="spd" data-ch="rate">${[[.55,'Very slow'],[.75,'Slow (default)'],[.9,'Natural'],[1,'Fast']].map(([r,l])=>`<option value="${r}" ${Math.abs(rate-r)<.01?'selected':''}>${l}</option>`).join('')}</select><button class="btn sm" data-a="voice-prev" data-u="">Preview</button></div><p class="small muted">Preview says: ${esc(sample)} (marḥaban, kayfa ḥāluk? "Hello, how are you?")</p></div>
  <h2>Appearance</h2><div class="card"><p class="small">Colour theme for the whole portal. Themes change colours only; the content is the same.</p><div class="swatches">${SKINS.map(x=>`<button class="swb ${(S.settings.skin||'manuscript')===x[0]?'on':''}" data-a="skin" data-k="${x[0]}" aria-pressed="${(S.settings.skin||'manuscript')===x[0]}"><span class="dots" aria-hidden="true">${x[2].map(c=>`<i style="background:${c}"></i>`).join('')}</span>${x[1]}</button>`).join('')}</div></div>
  <h2>Headphones and Bluetooth</h2>
  <div class="card"><p class="small">A web page cannot choose where spoken voices play. The browser hands them to the operating system, so they go wherever the system sends them. If the voice comes out of the laptop speaker while your headphones are connected, try these in order:</p>
  <ol class="small"><li>Connect the headphones, then choose them in System Settings, Sound, Output (Mac) or in the device's audio menu.</li><li>Press the test tone below. If the beep reaches your headphones but the voice does not, the system may send spoken voices to a different output. On a Mac, check System Settings, Sound, Sound Effects, "Play sound effects through". I am not certain this is the cause, so treat it as something to try.</li><li>Try another browser. Safari, Chrome and Firefox route speech differently.</li></ol>
  <div class="row"><button class="btn" data-a="tone">Play test tone</button><button class="btn" data-a="voice-prev" data-u="">Play voice sample</button></div></div>`;
}
const IC={
 link:'<path d="M-7 3a5 5 0 0 1 0-7l3-3a5 5 0 0 1 7 0M7-3a5 5 0 0 1 0 7l-3 3a5 5 0 0 1-7 0"/>',
 save:'<path d="M-5-9h10v18l-5-4-5 4z"/>',
 voice:'<path d="M-9-3h4l6-5v16l-6-5h-4zM5-5a6 6 0 0 1 0 10M8-8a10 10 0 0 1 0 16"/>',
 track:'<circle cx="0" cy="-4" r="4"/><path d="M-8 9a8 8 0 0 1 16 0"/>',
 check:'<path d="M-8 0l5 6 11-12"/>',
 study:'<path d="M-9-6h8v14h-8zM1-6h8v14H1z"/>',
 chat:'<path d="M-9-7h18v11h-9l-5 4v-4h-4z"/>',
 log:'<path d="M-6-8h12v16h-12zM-3-3h6M-3 1h6M-3 5h3"/>',
 backup:'<path d="M-8 2v6h16V2M0-8v12M-4 0l4 4 4-4"/>',
 acct:'<rect x="-9" y="-6" width="18" height="12" rx="2"/><path d="M-9-3l9 6 9-6"/>',
 paste:'<path d="M-6-6h12v14h-12zM-3-8h6v4h-6z"/>',
 globe:'<circle r="8"/><path d="M-8 0h16M0-8a12 12 0 0 1 0 16M0-8a12 12 0 0 0 0 16"/>'
};
function flowSvg(label,steps,color){
  const W=360,bh=62,gap=30,top=10,H=top+steps.length*(bh+gap)-gap+10;
  let s=`<defs><marker id="ar${color}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>`;
  steps.forEach((st,i)=>{
    const y=top+i*(bh+gap);
    s+=`<rect x="10" y="${y}" width="340" height="${bh}" rx="10" style="fill:var(--panel);stroke:var(--${color});stroke-width:1.6"/>`;
    s+=`<circle cx="40" cy="${y+bh/2}" r="14" style="fill:var(--${color})"/><text x="40" y="${y+bh/2+4.5}" text-anchor="middle" font-size="13" font-weight="700" style="fill:var(--bg)">${i+1}</text>`;
    s+=`<g transform="translate(86 ${y+bh/2})" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${IC[st[0]]||''}</g>`;
    s+=`<text x="112" y="${y+26}" font-size="14" font-weight="700" fill="currentColor">${esc(st[1])}</text><text x="112" y="${y+45}" font-size="11.5" fill="currentColor" opacity=".75">${esc(st[2])}</text>`;
    if(i<steps.length-1){const y1=y+bh,y2=y+bh+gap;s+=`<line x1="180" y1="${y1}" x2="180" y2="${y2-2}" stroke="currentColor" stroke-width="1.6" marker-end="url(#ar${color})"/>`;if(steps[i+1][3])s+=`<text x="192" y="${y1+19}" font-size="11" fill="currentColor" opacity=".8">${esc(steps[i+1][3])}</text>`}
  });
  return `<figure class="flow"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" style="max-width:420px;width:100%;height:auto;color:var(--ink)">${s}</svg><figcaption class="small muted">${esc(label)}</figcaption></figure>`;
}
const FLOWS=[
 ['Set up once (about 10 minutes)','ind',[['link','Open the link','Any phone or computer browser'],['save','Save it','Bookmark it, or Add to Home Screen','so you can find it again'],['voice','Pick a voice','Voice and audio. Test your headphones','before your first lesson'],['track','Choose your track','Beginner, or heritage learner','in Backup and handoff'],['check','Take the check cold','No studying first. Guessing is fine','on the Today page'],['study','First session','3 letters, due cards, log your day','about 15 minutes']]],
 ['Every day (about 35 minutes)','ok',[['study','Review due cards','Spaced repetition does the scheduling'],['study','Learn something new','Letters and words, a few at a time','after reviews'],['voice','Read and listen','Quran companion: Follow along','when ready'],['chat','Tutor session (optional)','A person, or an AI app','paste your packet first'],['log','Log your day','Minutes and how it felt','end of session']]],
 ['Every week (2 minutes)','warn',[['backup','Copy your backup','Backup and handoff, Copy button'],['paste','Paste it somewhere safe','Notes app or a message to yourself','keep it outside the browser'],['check','Restore if needed','Import on a new device or browser','only when you need it']]],
 ['Add an AI tutor (optional)','rub',[['globe','Pick one','chatgpt.com, claude.ai or gemini.google.com','any one is enough'],['acct','Create a free account','Email, Google or Apple sign-in','age limits apply; read the terms'],['chat','Start a new chat','On the website, or install the app','from the app store if you like'],['paste','Paste your handoff packet','From Backup and handoff','first message every time'],['study','Ask for today\'s lesson','Say what you want to practise','e.g. letters, a verse, greetings']]]
];
function vStart(){
  return `<p class="eyebrow">Five minutes</p><h1>Getting started</h1>
  <p class="lede">No account, no download, no cost. Follow the steps below once, then use Today each day.</p>
  <div class="stack">
  <div class="card"><h3>1. Save the link</h3><p class="small">Bookmark this page, or add it to your phone's home screen so it opens like an app. On iPhone, open it in Safari, tap Share, then Add to Home Screen. On Android, open it in Chrome, tap the menu, then Add to Home screen or Install app. On a computer, press Ctrl+D (Cmd+D on Mac) to bookmark. Menu names vary by version. <b>On iPhone and iPad, add it to your Home Screen before you start studying.</b> The Home Screen version keeps its own separate saved data, and Safari can clear a website\'s saved data after about a week without a visit. If you already studied in Safari, export a backup first (Backup and handoff) and import it into the Home Screen version.</p></div>
  <div class="card"><h3>2. Use the same browser each time</h3><p class="small">Your progress is saved in this browser on this device only. There is no account. Clearing browser data, using private mode, or switching browsers or devices starts you fresh.</p></div>
  <div class="card"><h3>3. Set up your voice</h3><p class="small">Open <a href="#voice">Voice and audio</a>, preview the Arabic voices and pick one. Press a Listen button again to stop it. If sound plays from the wrong speaker, that page has steps for headphones.</p></div>
  <div class="card"><h3>4. Pick your track</h3><p class="small">In <a href="#backup">Backup and handoff</a>, settings, choose Beginner or Heritage learner (you speak or understand Arabic but read and write little).</p></div>
  <div class="card"><h3>5. First session (about 15 minutes)</h3><ol class="small"><li>Take the Lesson check on the Today page, cold, with no studying first. Guessing is fine.</li><li>Open <a href="#alphabet">Alphabet lab</a>. Learn 3 letters and write each one.</li><li>Open <a href="#review">Review cards</a> and do what is due.</li><li>Log your day on Today.</li></ol></div>
  <div class="card"><h3>6. Every week</h3><p class="small">Open Backup and handoff, press Copy, and paste the text into Notes or a message to yourself. That text is your real backup. Paste it into Import to restore it on another device.</p></div>
  <div class="card"><h3>7. Optional tutor</h3><p class="small">A human tutor, a native-speaking relative or any AI assistant can teach alongside this portal. Copy the handoff packet from Backup and handoff and paste it at the start of a session so the tutor knows where you are. To get an AI tutor, go to chatgpt.com, claude.ai or gemini.google.com (or install the app from your app store), create a free account, and start a chat. Free plans may have daily limits and age rules, so check the terms, especially for under-18s. You do not need any of them to use this portal. For pronunciation, a real speaker beats any device voice.</p></div>

  <div class="card"><h3>Good to know</h3><p class="small">Nothing you type leaves your browser. This is a study aid, not a religious authority. Check Quran text and rulings with qualified people. See <a href="#about">About and license</a>.</p></div></div>
  <details class="qc" style="margin-top:16px"><summary>Show the printable quick card</summary><figure class="flow" style="max-width:none"><img src="quick-card.png" alt="Ilm Portal quick card: getting started, the daily 35-minute lesson, the weekly backup, how to add an optional AI tutor, and an English and Arabic summary. The same steps are written out below." style="width:100%;height:auto;border-radius:12px"><figcaption class="small muted">The quick card. <a href="quick-card.png" download="ilm-portal-quick-card.png">Download the image</a> to text or print it.</figcaption></figure></details>`;
}
function qStop(){SP.n++;SP.key=null;try{speechSynthesis.cancel()}catch(e){};const c=$('#qcard');if(c){c.classList.remove('following');c.querySelectorAll('.word').forEach(w=>w.classList.remove('now','said'))};const b=$('#qplay');if(b){b.textContent='▶ Follow along';b.classList.remove('on')}}
function qPlay(){
  if(SP.key==='__q'){qStop();return}
  const c=$('#qcard'),b=$('#qplay');if(!c)return;spStop();
  const ws=[...c.querySelectorAll('.word')];if(!ws.length)return;
  c.classList.add('following');ws.forEach(w=>w.classList.remove('now','said'));b.textContent='■ Stop';b.classList.add('on');
  SP.key='__q';const id=++SP.n;let i=0;
  const vs=speechSynthesis.getVoices(),v=pickVoice();
  const next=()=>{
    if(SP.n!==id)return;
    if(i>=ws.length){qStop();return}
    const w=ws[i],u=new SpeechSynthesisUtterance(w.dataset.v||w.firstElementChild.textContent);
    u.lang=(v&&v.lang)||'ar-SA';u.rate=+S.settings.rate||.75;if(v)u.voice=v;
    u.onstart=()=>{if(SP.n!==id)return;if(i>0)ws[i-1].classList.replace('now','said')||ws[i-1].classList.add('said');w.classList.add('now');try{w.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}};
    const adv=()=>{if(SP.n!==id)return;w.classList.remove('now');w.classList.add('said');i++;setTimeout(next,120)};
    u.onend=adv;u.onerror=adv;
    try{speechSynthesis.speak(u)}catch(e){qStop()}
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
  const box=$('#trbox');if(!box)return;const w=box.clientWidth,h=box.clientHeight,gc=$('#trg'),pc=$('#trp');
  gc.width=pc.width=w;gc.height=pc.height=h;
  try{await document.fonts.load('100px Amiri')}catch(e){}
  const t=trModel(),ink=getComputedStyle(document.body).color;
  const draw=(ctx,color)=>{ctx.clearRect(0,0,w,h);if(!t)return;ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';let fs=Math.min(150,h*.62);ctx.font=fs+'px Amiri, serif';const mw=ctx.measureText(t).width;if(mw>w*.88){fs=fs*w*.88/mw;ctx.font=fs+'px Amiri, serif'}ctx.fillStyle=color;ctx.fillText(t,w/2,h*.52)};
  draw(gc.getContext('2d'),ink);gc.style.opacity=UI.tr.lvl===2?.3:UI.tr.lvl===1?.1:0;
  const g=pc.getContext('2d');g.lineWidth=9;g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--ind').trim()||ink;
  let on=false,lx=0,ly=0;const pt=e=>{const b=pc.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
  pc.addEventListener('pointerdown',e=>{on=true;[lx,ly]=pt(e);pc.setPointerCapture(e.pointerId);g.beginPath();g.arc(lx,ly,4.5,0,7);g.fillStyle=g.strokeStyle;g.fill()});
  pc.addEventListener('pointermove',e=>{if(!on)return;const[x,y]=pt(e);g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();lx=x;ly=y});
  const up=()=>{on=false};pc.addEventListener('pointerup',up);pc.addEventListener('pointercancel',up);
  box.api={clear:()=>g.clearRect(0,0,w,h),reveal:()=>{gc.style.opacity=.3},
   score(){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),'#000');const m=c.getContext('2d').getImageData(0,0,w,h).data,p=g.getImageData(0,0,w,h).data;
    const C=4,gw=Math.ceil(w/C),gh=Math.ceil(h/C),mk=new Uint8Array(gw*gh),ik=new Uint8Array(gw*gh);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=(y*w+x)*4+3,gi=(y/C|0)*gw+(x/C|0);if(m[a]>128)mk[gi]=1;if(p[a]>128)ik[gi]=1}
    const near=(arr,gx,gy)=>{for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=gx+dx,y=gy+dy;if(x>=0&&y>=0&&x<gw&&y<gh&&arr[y*gw+x])return true}return false};
    let mt=0,mc=0,it=0,io=0;for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){const i=gy*gw+gx;if(mk[i]){mt++;if(near(ik,gx,gy))mc++}if(ik[i]){it++;if(!near(mk,gx,gy))io++}}
    return{cov:mt?Math.round(mc/mt*100):0,out:it?Math.round(io/it*100):100,ink:it}}};
}
const TRA={
  'tr-src':b=>{UI.tr.src=b.dataset.k;UI.tr.i=0;render(true)},
  'tr-lvl':b=>{UI.tr.lvl=+b.dataset.k;render(true)},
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

const VIEWS={home:vHome,practice:()=>vGroup('Practice'),library:()=>vGroup('Library'),plan:()=>vGroup('Plan'),settings:()=>vGroup('Settings'),trace:vTrace,start:vStart,voice:vVoice,about:vAbout,texts:vTexts,today:vToday,audit:vAudit,roadmap:vRoad,alphabet:vAlpha,review:vReview,quiz:vQuiz,quran:vQuran,compare:vCompare,timeline:vTimeline,sunnishia:vSS,dearborn:vDearborn,journal:vJournal,assess:vAssess,sources:vSources,backup:vBackup};
let curView='home';
function render(keepScroll){
  const id=(location.hash||'#home').slice(1);curView=VIEWS[id]?id:'home';
  document.documentElement.dataset.skin=S.settings.skin||'yemen';const y=window.scrollY;$('#main').innerHTML=VIEWS[curView]();renderNav(curView);badge();if(curView==='start'){try{localStorage.setItem('ilm-seen-start','1')}catch(e){}}
  if(curView==='alphabet')initPad();
  if(curView==='trace')initTrace();
  if(curView==='backup')initDl();
  if(!keepScroll)window.scrollTo(0,0);else window.scrollTo(0,y);
}

/* ---------- handwriting pad ---------- */
function showLetter(){if(!window.matchMedia('(max-width:820px)').matches)return;const el=document.getElementById('lt-detail');if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
function initPad(){
  const cv=$('#pad');if(!cv)return;const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;cv.width=r.width*dpr;cv.height=r.height*dpr;
  const g=cv.getContext('2d');g.scale(dpr,dpr);g.lineWidth=7;g.lineCap='round';g.lineJoin='round';g.strokeStyle=getComputedStyle(document.body).color;
  let on=false,lx=0,ly=0;const pt=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
  cv.addEventListener('pointerdown',e=>{on=true;[lx,ly]=pt(e);cv.setPointerCapture(e.pointerId);g.beginPath();g.arc(lx,ly,3.5,0,7);g.fillStyle=g.strokeStyle;g.fill()});
  cv.addEventListener('pointermove',e=>{if(!on)return;const [x,y]=pt(e);g.beginPath();g.moveTo(lx,ly);g.lineTo(x,y);g.stroke();lx=x;ly=y});
  const up=()=>{on=false};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.clearPad=()=>g.clearRect(0,0,cv.width,cv.height);
}
async function initDl(){try{const d=window.claude&&await window.claude.use('downloads');if(d){UI.dl=d;const b=$('#dlb');if(b)b.style.display=''}}catch(e){}}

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
  tab:b=>{UI.sheet=UI.sheet===b.dataset.g?null:b.dataset.g;renderNav(curView)},
  go:b=>{location.hash=b.dataset.h},
  refresh:()=>render(true),
  'tm-set':b=>{UI.timer.left=+b.dataset.m*60;UI.timer.run=false;clearInterval(UI.timer.id);render(true)},
  'tm-toggle':()=>{const T=UI.timer;if(T.run){T.run=false;clearInterval(T.id)}else{T.run=true;T.id=setInterval(()=>{T.left--;const e=$('#tmv');if(e)e.textContent=tmFmt();if(T.left<=0){T.run=false;clearInterval(T.id);T.left=0;toast('Time is up. Log your session.');render(true)}},1000)}const b=$('#tmb');if(b)b.textContent=T.run?'Pause':'Start'},
  'log-save':()=>{const L=dayLog();L.chat=+$('#lg-chat').value||0;L.portal=+$('#lg-portal').value||0;L.lesson=+$('#lg-les').value||0;L.conf={islam:+$('#lg-islam').value,script:+$('#lg-script').value,speak:+$('#lg-speak').value};L.note=$('#lg-note').value.slice(0,400);save();toast('Saved to this browser. Export weekly.');render(true)},
  'side-toggle':()=>{try{localStorage.setItem('ilm-side',sideOn()?'0':'1')}catch(e){}applySide()},
  'share-site':async()=>{const d={title:'Ilm Portal',text:SHARE_TEXT,url:SITE_URL};try{if(navigator.share){await navigator.share(d);return}}catch(e){if(e&&e.name==='AbortError')return}try{await navigator.clipboard.writeText(SHARE_TEXT+' '+SITE_URL);toast('Link copied. Paste it into a message.')}catch(e){toast('Copy blocked. Select the link above and copy it.')}},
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
  'let-rec':()=>{const k=LETTERS[UI.letter][0];const o=S.letters[k]||(S.letters[k]={});o.rec=!o.rec;save();render(true)},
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
  'tl-era':b=>{UI.tl.era=+b.dataset.i;UI.tl.sel=null;const[a_,b_]=ERAS[UI.tl.era];if(UI.tl.cat!=='All'&&!EVENTS.some(e=>e[0]>=a_&&e[0]<=b_&&e[3]===UI.tl.cat))UI.tl.cat='All';render(true)},
  'tl-cat':b=>{UI.tl.cat=b.dataset.c;render(true)},
  'tl-sel':b=>{UI.tl.sel=+b.dataset.i;render(true)},
  'as-month':b=>{UI.month=+b.dataset.m;if(curView!=='assess')location.hash='assess';else render(true)},
  'j-save':()=>{const t=$('#j-t').value.trim();if(!t){toast('Write something first.');return}S.journal.unshift({d:today(),p:$('#j-p').textContent,t:t.slice(0,6000),c:+$('#j-c').value,r:+$('#j-r').value,q:+$('#j-q').value||0,g:$('#j-g').value});save();toast('Saved.');render(true)},
  'j-del':b=>{S.journal.splice(+b.dataset.i,1);save();render(true)},
  'exp-copy':()=>{S.lastExport=today();S.dirty=0;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}copyText(JSON.stringify(S));badge()},
  'exp-dl':async()=>{try{await UI.dl.save({filename:'ilm-portal-'+today()+'.json',data:JSON.stringify(S,null,1)});S.lastExport=today();S.dirty=0;save();S.dirty=0;badge()}catch(e){toast('Download was declined. Use Copy instead.')}},
  'imp-replace':()=>doImport(false),
  'imp-merge':()=>doImport(true),
  'hand-copy':()=>copyText($('#hand').value),
  'rec-import':()=>importReceipt($('#rec').value),
  'restart-today':()=>{if(confirm('Make today Day 1 of the 365-day plan? Your cards, logs and quiz results are kept; only the day count and roadmap dates move.')){S.start=today();save();toast('Day 1 is now today.');render(true)}},
  reset:()=>{if($('#rs').value.trim()==='RESET'){S=blank();try{localStorage.removeItem(KEY)}catch(e){}save();toast('Erased.');render()}else toast('Type RESET first.')}
};
function addCard(ar,tr,en,reg){if(S.custom.some(c=>c.ar===ar&&c.en===en))return;S.custom.push({id:'C'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),ar,tr,en,reg,note:''})}
function revRate(q){
  const R=UI.rev;if(!R.cur)return;rate(R.cur,q);R.done++;
  if(q===0)R.q.push(R.cur);
  R.cur=R.q.shift()||null;R.shown=false;R.showTr=false;render(true);
}
function doImport(merge){
  let d;try{d=JSON.parse($('#imp').value)}catch(e){toast('That is not valid JSON. Paste the whole export.');return}
  if(!d||d.v!==1||typeof d.cards!=='object'){toast('This is not an Ilm Portal export.');return}
  if(!merge){S=Object.assign(blank(),d);S.settings=Object.assign(blank().settings,d.settings)}
  else{
    Object.entries(d.cards).forEach(([id,c])=>{const m=S.cards[id];if(!m||(c.last||'')>(m.last||''))S.cards[id]=c});
    Object.entries(d.log||{}).forEach(([k,v])=>{if(!S.log[k])S.log[k]=v});
    Object.assign(S.cando,d.cando||{});Object.entries(d.imm||{}).forEach(([k,v])=>{if(!S.imm[k])S.imm[k]=v});Object.entries(d.letters||{}).forEach(([k,v])=>{if(!S.letters[k])S.letters[k]=v});
    const seen=new Set(S.journal.map(j=>j.d+j.t));(d.journal||[]).forEach(j=>{if(!seen.has(j.d+j.t))S.journal.push(j)});S.journal.sort((a,b)=>a.d<b.d?1:-1);
    const qs=new Set(S.quiz.map(q=>q.k+q.ts+q.s));(d.quiz||[]).forEach(q=>{if(!qs.has(q.k+q.ts+q.s))S.quiz.push(q)});
    (d.custom||[]).forEach(c=>{if(!S.custom.some(x=>x.id===c.id))S.custom.push(c)});
  }
  save();toast('Imported.');render()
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
  sd:el=>{if(el.value){S.start=el.value;save();toast('Start date updated.');render(true)}}
};
Object.assign(A,TRA);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=A[b.dataset.a];if(f){if(b.tagName==='A'&&b.dataset.a==='as-month'){f(b);return}f(b)}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.ch;if(k&&CH[k])CH[k](e.target)});
document.addEventListener('keydown',e=>{
  if(curView!=='review'||!UI.rev.active||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key===' '){e.preventDefault();A['rev-show']()}
  else if(UI.rev.shown&&'1234'.includes(e.key)&&e.key.length===1)revRate(+e.key-1);
});
window.addEventListener('hashchange',()=>render());
load();render();
if(window.speechSynthesis){speechSynthesis.getVoices();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',()=>{if(location.hash==='#voice')render(true)})}
window.addEventListener('hashchange',()=>{spStop();qStop()});

if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});

document.addEventListener('click',e=>{if(!UI.sheet)return;if(e.target.closest('#sheet a')||(!e.target.closest('#sheet')&&!e.target.closest('#tabbar'))){UI.sheet=null;renderNav(curView)}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&UI.sheet){UI.sheet=null;renderNav(curView)}});
})();
