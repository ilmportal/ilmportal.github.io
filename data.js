/* Content for Open Ilm. Everything here was written by Claude in Dec 2026 from its own knowledge,
   except local-institution details, which came from public web listings and are flagged "verify". */
const APP_VERSION='2026.12.16-i';
const SCHEMA=2;
/* Permanent card ids. Letters use "l-name", words use "vNNN". An id is never reused or renumbered.
   To add a word, append it with the next free number. To remove one, delete the entry and list its id in RETIRED_IDS.
   LEGACY_IDS maps the old position-based ids (L0..L27, V0..V49, from the first public release) to the permanent ids. */
const LEGACY_IDS={'L0':'l-alif','L1':'l-ba','L2':'l-ta','L3':'l-tha','L4':'l-nun','L5':'l-ya','L6':'l-jim','L7':'l-hha','L8':'l-kha','L9':'l-dal','L10':'l-dhal','L11':'l-ra','L12':'l-zay','L13':'l-sin','L14':'l-shin','L15':'l-sad','L16':'l-dad','L17':'l-tta','L18':'l-zza','L19':'l-ayn','L20':'l-ghayn','L21':'l-fa','L22':'l-qaf','L23':'l-kaf','L24':'l-lam','L25':'l-mim','L26':'l-ha','L27':'l-waw','V0':'v001','V1':'v002','V2':'v003','V3':'v004','V4':'v005','V5':'v006','V6':'v007','V7':'v008','V8':'v009','V9':'v010','V10':'v011','V11':'v012','V12':'v013','V13':'v014','V14':'v015','V15':'v016','V16':'v017','V17':'v018','V18':'v019','V19':'v020','V20':'v021','V21':'v022','V22':'v023','V23':'v024','V24':'v025','V25':'v026','V26':'v027','V27':'v028','V28':'v029','V29':'v030','V30':'v031','V31':'v032','V32':'v033','V33':'v034','V34':'v035','V35':'v036','V36':'v037','V37':'v038','V38':'v039','V39':'v040','V40':'v041','V41':'v042','V42':'v043','V43':'v044','V44':'v045','V45':'v046','V46':'v047','V47':'v048','V48':'v049','V49':'v050'};
const RETIRED_IDS=['v048'];
/* The one daily routine. Every study-time figure in Open Ilm comes from this list. */
const ROUTINE=[
 {k:'remember',n:'Remember',min:5,d:'Review the cards that are due. Answer from memory before you look.',go:'review',gl:'Review cards'},
 {k:'learn',n:'Learn',min:8,d:'One new thing: a letter, a few words, or the next item in this month\u2019s plan. A tutor can lead this block, or you can do it alone.',h:'Pick words you already say at home and learn to read and write them. A tutor can lead this block, or you can do it alone.',go:'alphabet',gl:'Alphabet lab'},
 {k:'read',n:'Read and listen',min:8,d:'Read a short text or a few Quran words with their meanings, then listen to the same words.',go:'quran',gl:'Quran companion'},
 {k:'apply',n:'Apply',min:9,d:'Use what you learned: trace and write, say it aloud, or take a short quiz.',go:'trace',gl:'Trace and write'},
 {k:'reflect',n:'Reflect',min:5,d:'Write two lines in the journal: what stuck and what was unclear. Then log your day.',go:'journal',gl:'Journal'}];
const DAY_MIN=ROUTINE.reduce((a,r)=>a+r.min,0);
const PLAN_HOURS=Math.round(365*DAY_MIN/60);
/* Monthly gates: a month is passed only when at least 4 of its 5 can-do statements are ticked AND the latest attempt
   at every listed assessment scored GATE_PASS or more. partial: no quiz written for this month's topic yet, so the closest available ones are used. */
const GATE_PASS=.8;
const GATES=[
 {req:['letters','evidence']},{req:['letters','pillars']},{req:['vocab','evidence']},
 {req:['vocab','evidence'],partial:true},{req:['vocab','evidence'],partial:true},{req:['sunnishia','vocab']},
 {req:['vocab','evidence'],partial:true},{req:['compare','vocab'],partial:true},{req:['evidence','vocab'],partial:true},
 {req:['compare','evidence']},{req:['evidence','compare'],partial:true},{req:['vocab','letters','evidence'],partial:true}];
const TAGS={
  D:['Consensus','Historians broadly agree, or the evidence is documentary or archaeological.'],
  T:['Traditional','Reported in later Muslim sources and widely accepted, but not independently verified.'],
  X:['Disputed','Scholars, or the traditions themselves, disagree.'],
  B:['Belief','A faith claim. History can study how it arose but cannot confirm or refute it.'],
  C:['Cultural','A practice that varies by place and community.']
};

/* ---------- Arabic alphabet. [char, name, sound, nonConnecting, dots, family] ---------- */
const LETTERS=[
 ['ا','alif','Long ā. Also the "seat" for hamza (ʾ).',1,'no dots',0,'l-alif'],
 ['ب','bāʾ','b',0,'1 dot below',0,'l-ba'],
 ['ت','tāʾ','t',0,'2 dots above',0,'l-ta'],
 ['ث','thāʾ','th as in "think"',0,'3 dots above',0,'l-tha'],
 ['ن','nūn','n',0,'1 dot above',0,'l-nun'],
 ['ي','yāʾ','y, or long ī',0,'2 dots below',0,'l-ya'],
 ['ج','jīm','j as in "jam" in standard Arabic. Dialects vary: g in Egyptian and in many Yemeni dialects, zh in much of the Levant, y in some Gulf dialects',0,'1 dot inside',1,'l-jim'],
 ['ح','ḥāʾ','Breathy h from the throat (no English match)',0,'no dots',1,'l-hha'],
 ['خ','khāʾ','kh as in Scottish "loch"',0,'1 dot above',1,'l-kha'],
 ['د','dāl','d',1,'no dots',2,'l-dal'],
 ['ذ','dhāl','dh as in "this"',1,'1 dot above',2,'l-dhal'],
 ['ر','rāʾ','Tapped or rolled r',1,'no dots',2,'l-ra'],
 ['ز','zāy','z',1,'1 dot above',2,'l-zay'],
 ['س','sīn','s',0,'no dots',3,'l-sin'],
 ['ش','shīn','sh',0,'3 dots above',3,'l-shin'],
 ['ص','ṣād','Heavy "s": say s with the back of the tongue pulled up and back, which darkens the vowels beside it',0,'no dots',3,'l-sad'],
 ['ض','ḍād','Heavy "d". The classic "language of ḍād" letter',0,'1 dot above',3,'l-dad'],
 ['ط','ṭāʾ','Heavy "t"',0,'no dots',4,'l-tta'],
 ['ظ','ẓāʾ','Heavy "dh" (heavy form of ذ). Many dialects say heavy z',0,'1 dot above',4,'l-zza'],
 ['ع','ʿayn','Voiced squeeze of the throat (no English match)',0,'no dots',4,'l-ayn'],
 ['غ','ghayn','Gargled r, like French r',0,'1 dot above',4,'l-ghayn'],
 ['ف','fāʾ','f',0,'1 dot above',5,'l-fa'],
 ['ق','qāf','q, from the back of the throat. Dialects vary (see the tip below)',0,'2 dots above',5,'l-qaf'],
 ['ك','kāf','k',0,'no dots (small hamza-like mark inside)',5,'l-kaf'],
 ['ل','lām','l',0,'no dots',6,'l-lam'],
 ['م','mīm','m',0,'no dots',6,'l-mim'],
 ['ه','hāʾ','h, breathed',0,'no dots',6,'l-ha'],
 ['و','wāw','w, or long ū',1,'no dots',6,'l-waw']
];
const EXTRA_SIGNS=[
 ['ة','tāʾ marbūṭa','A "closed t" at the end of a word, mostly on feminine nouns. It looks like ه with two dots and joins only to the letter before it. Spoken, it is usually a short "a" or "ah" (صَلَاة ṣalāh). Before an ending or in a possessive phrase it is a "t".'],
 ['ء','hamza (ʾ)','A catch in the throat, like the pause in "uh-oh". It is written alone on the line (مَاء māʾ) or on a "seat": أ إ (on alif, at the start of many words), ؤ (on wāw), ئ (on a yāʾ shape). Learn the seat rules later; for now, treat أ إ as alif with a catch.']
];
const FAMILIES=['Alif and the "boat" family (same skeleton, dots differ)','The "hook" family','The "reverse-gear" letters (they connect to the letter before them, never to the one after)','The "teeth" and "loop" family','Heavy loops and "eye" letters','Fāʾ, qāf and kāf','Round and final letters'];
const LETTER_TIPS={
 'ا':'Do not confuse with the number 1 in Eastern Arabic numerals (١). Alif connects to the letter before it (on its right) but never to the letter after it (on its left).',
 'ب':'Skeleton shared with ت ث ن ي. Always look at the dots first.',
 'ث':'Shape is ت with a third dot. Say it as "th" in "think", although some dialects say t or s.',
 'ح':'Practise by whispering "ha" as if fogging a mirror, then tighten the throat.',
 'ع':'The hardest sound for English speakers. Imitate the sound of a swallowed "ah" with a squeezed throat. Get a native speaker to correct it.',
 'ق':'In standard Arabic and Quran recitation, say q from the back of the throat. In speech it varies by place. Reference descriptions report g in Ṣanʿānī Arabic (Yemen) and in many Gulf dialects, a glottal stop in Egyptian and in many Levantine city dialects, and q in many other Yemeni dialects. Do not assume which one a Yemeni speaker uses; ask. Use q when reading the Quran.',
 'ض':'Often shown as the unique Arabic letter. Heavy, deep d.',
 'ج':'A reference description, not a rule for any one speaker: g is reported for Egyptian and for many Yemeni dialects (for example Tihāma); some Ḥaḍramī wadi towns are reported to use a palatal sound. Ask your own speaker, and say j when reading standard Arabic.'
};

/* ---------- Vocabulary: [ar, translit, english, register, note] ---------- */
const VOCAB=[
 ['عِلْم','ʿilm','knowledge','MSA','Root ع‑ل‑م (ʿ‑l‑m). Quran 96:5 uses the verb ʿallama. Learn the family together.','v001'],
 ['عَلَّمَ','ʿallama','he taught','MSA','Same root, doubled middle letter. Appears in Quran 96:4–5.','v002'],
 ['عَالِم','ʿālim','scholar, knower','MSA','Same root. Plural ʿulamāʾ.','v003'],
 ['تَعْلِيم','taʿlīm','teaching, education','MSA','Same root.','v004'],
 ['مَعْلُوم','maʿlūm','known','MSA','Same root.','v005'],
 ['عَلَم','ʿalam','flag, sign, landmark','MSA','Same root ع‑ل‑م (ʿ‑l‑m): a sign or landmark. Written like عِلْم without vowels, so context matters.','v006'],
 ['بَاب','bāb','door','MSA','A first reading word.','v007'],
 ['كِتَاب','kitāb','book','MSA','','v008'],
 ['بَيْت','bayt','house','MSA','','v009'],
 ['مَاء','māʾ','water','MSA','','v010'],
 ['وَلَد','walad','boy','MSA','','v011'],
 ['مَرْحَبًا','marḥaban','hello','MSA','Neutral, widely understood.','v012'],
 ['أَهْلًا وَسَهْلًا','ahlan wa sahlan','welcome','MSA','Reply: ahlan bik / ahlan bīk.','v013'],
 ['صَبَاحُ الْخَيْر','ṣabāḥ al-khayr','good morning','MSA','Reply below.','v014'],
 ['صَبَاحُ النُّور','ṣabāḥ an-nūr','good morning (reply)','MSA','Literally "morning of light".','v015'],
 ['مَسَاءُ الْخَيْر','masāʾ al-khayr','good evening','MSA','','v016'],
 ['السَّلَامُ عَلَيْكُم','as-salāmu ʿalaykum','peace be upon you','Islamic greeting','Used by Muslims in every dialect and language. Arabic-speaking Christians usually use other greetings, so do not assume.','v017'],
 ['وَعَلَيْكُمُ السَّلَام','wa ʿalaykumu s-salām','and upon you, peace','Islamic greeting','The standard reply.','v018'],
 ['كَيْفَ حَالُك؟','kayfa ḥāluk?','how are you? (to a man)','MSA','To a woman: ḥāluki.','v019'],
 ['بِخَيْر، الْحَمْدُ لِلّٰه','bi-khayr, al-ḥamdu lillāh','fine, praise God','Islamic phrase','Said every day by Muslims and also by many Arabic-speaking Christians and others. A common way to say "fine, thank God".','v020'],
 ['شُكْرًا','shukran','thank you','MSA','','v021'],
 ['عَفْوًا','ʿafwan','you are welcome / pardon me','MSA','','v022'],
 ['نَعَم','naʿam','yes','MSA','','v023'],
 ['لَا','lā','no','MSA','','v024'],
 ['مَعَ السَّلَامَة','maʿa s-salāma','goodbye','MSA','Literally "with safety".','v025'],
 ['اِسْمِي','ismī','my name is','MSA','Say ismī + your name.','v026'],
 ['مَا اسْمُك؟','mā ismuk?','what is your name?','MSA','','v027'],
 ['إِنْ شَاءَ اللّٰه','in shāʾa llāh','God willing','Islamic phrase','Used for any future plan, including by many Arab Christians.','v028'],
 ['مَا شَاءَ اللّٰه','mā shāʾa llāh','what God has willed (admiration)','Islamic phrase','','v029'],
 ['بِسْمِ اللّٰه','bismillāh','in the name of God','Islamic phrase','Said before eating, starting a task, and opening a surah.','v030'],
 ['اللّٰه','Allāh','God','MSA / Quranic','The Arabic word for God. Arabic-speaking Christians and Jews use it too. Whether the concepts coincide is a theological question, not a linguistic one.','v031'],
 ['أَحَد','aḥad','one, a single','Quranic','Surah 112:1 and 112:4.','v032'],
 ['قُلْ','qul','say!','Quranic','Opening word of Surah 112, 113, 114.','v033'],
 ['رَبّ','rabb','lord, sustainer','Quranic','Also used in ordinary Arabic for a master or owner.','v034'],
 ['صَلَاة','ṣalāh','ritual prayer','Islamic term','Five daily prayers. Different from duʿāʾ (personal supplication).','v035'],
 ['صَوْم','ṣawm','fasting','Islamic term','Ramadan fast from dawn to sunset.','v036'],
 ['زَكَاة','zakāh','obligatory almsgiving','Islamic term','Generally 2.5% of qualifying wealth held for a year.','v037'],
 ['حَجّ','ḥajj','pilgrimage to Mecca','Islamic term','','v038'],
 ['قُرْآن','qurʾān','the Quran, "recitation"','Islamic term','','v039'],
 ['مَسْجِد','masjid','mosque','Islamic term','Literally "place of prostration".','v040'],
 ['مُسْلِم','muslim','Muslim, one who submits','Islamic term','','v041'],
 ['تَوْحِيد','tawḥīd','making one; God\'s oneness','Islamic term','Central doctrine of Islam.','v042'],
 ['عِيسَى','ʿĪsā','Jesus (Quranic and Muslim usage)','Quranic','Arab Christians say Yasūʿ (يَسُوع). Two names, two traditions.','v043'],
 ['مَسِيح','masīḥ','Messiah','Quranic / Christian','Used by Muslims and Arab Christians. Meaning differs by tradition.','v044'],
 ['وَاحِد','wāḥid','one','MSA','','v045'],
 ['اِثْنَان','ithnān','two','MSA','','v046'],
 ['ثَلَاثَة','thalātha','three','MSA','','v047'],
 ['اللّٰه يِسَلِّمَك','Allāh yisallimak','God keep you safe (reply to thanks or kindness)','Cross-dialect, verify','Dialect form. The vowel marks here follow the dialect pronunciation (yi-); standard Arabic would say yusallim. Check the local form with a speaker.','v049'],
 ['إِيش؟','īsh?','what?','Yemeni, verify','Common colloquial "what" in Yemen and beyond. Forms vary by region. Ask a native speaker from your community.','v050'],
 ['فِيل','fīl','elephant','MSA / Quranic','Quran 105:1. Title word of Surah 105.','v051'],
 ['طَيْر','ṭayr','birds (as a group)','MSA / Quranic','A group word. One bird is ṭāʾir (طَائِر). Quran 105:3, 5:31, 24:41.','v052'],
 ['كَيْد','kayd','scheme, plot','MSA / Quranic','Quran 105:2.','v053'],
 ['غُرَاب','ghurāb','crow, raven','MSA / Quranic','Quran 5:31. English translations choose “crow” or “raven”.','v054'],
 ['أَخ','akh','brother','MSA','Quran 5:31. Plural: إِخْوَة ikhwa. Dialect forms vary.','v055'],
 ['بَقَرَة','baqara','cow','MSA / Quranic','Quran 2:67. Title word of Surah 2.','v056'],
 ['لَوْن','lawn','colour','MSA','Quran 2:69. Plural: أَلْوَان alwān.','v057'],
 ['عَنكَبُوت','ʿankabūt','spider','MSA / Quranic','Quran 29:41. Title word of Surah 29.','v058'],
 ['أَوْهَن','awhan','weakest, most fragile','MSA / Quranic','Quran 29:41. A comparative form (“the most weak”).','v059'],
 ['حَمَام','ḥamām','pigeons, doves','Cross-dialect, verify','A group word. Not in the Quran. Dialect forms and pronunciation vary; verify with a speaker.','v060']
];

/* ---------- Dialect target (learner chooses; default is a Yemeni-heritage example) ---------- */
const DIALECT={name:'Your chosen dialect',group:'Choose one regional dialect, ideally the one spoken by people you will actually talk with',
 hypotheses:[
  'These are questions to check with a native speaker, not facts. Dialect details here are hypotheses.',
  'ق (qāf) varies across Yemen. Reference descriptions report g in Ṣanʿānī Arabic and q in many other Yemeni dialects. Do not assume. Example question: how does your speaker say "he said" (قال)?',
  'Vocabulary for everyday things (food, family, greetings) will differ from MSA and from other Yemeni cities. Collect the words your own speakers actually use.',
  'Vowels, word endings and "what/why/how" words often differ by region and even by village. Ask which region or village the speaker comes from.',
  'Older and younger speakers, and men and women, may speak differently. Note who said what.'],
 fallback:[
  'Keep Modern Standard Arabic as the backbone. It does not depend on any one person.',
  'Keep the phrase bank and any recordings. They stay useful after the contact changes.',
  'Your closest native speakers stay the first choice. Others can be found through community language events, mosque and museum programs, a paid tutor, or a language-exchange partner. Ask for a speaker of the dialect you chose.',
  'If time with Yemeni speakers becomes rare, the cheapest switch is to Egyptian or Levantine, which have far more learner material. Your script, vocabulary and MSA carry over.'],
 protocol:[
  'Ask permission, then record 5 minutes of ordinary talk or ask for 20 everyday phrases in their own words.',
  'Write each phrase in Arabic script as they say it, with a rough transliteration. Do not "correct" it toward MSA.',
  'Add it as a card with register (for example "Levantine" or "Yemeni, verify"), and note who said it and where.',
  'Check the spelling with them. Dialects have no fixed spelling, so choose one and stay consistent.',
  'Compare with the MSA form in your deck. The differences are the lesson.']};
/* ---------- Dialect map (language integrity) ---------- */
const REGISTERS=[
 ['Modern Standard Arabic (MSA, fuṣḥā)','News, books, speeches, formal writing, signs. Nobody\'s mother tongue. Understood across the Arab world. Your reading and writing target.','Primary for script, reading, formal listening.'],
 ['Quranic / Classical Arabic','7th-century Arabic of the Quran, plus recitation rules (tajwīd). Vocabulary and syntax differ from MSA in places. Reciting is easier than understanding.','Read aloud from Month 1. Grammar study after month 6.'],
 ['Yemeni Arabic (a family, not one dialect)','Distinct regional speech. Examples include Ṣanʿānī (highland north), Taʿizzī-Ibbī (south-central), ʿAdanī (Aden), Ḥaḍramī (east) and Tihāmī (west coast), among others. In Ṣanʿānī, reference descriptions report ق as g, while many other Yemeni dialects are reported to keep q. Features differ between cities and between city and village.','Choose a target dialect with your own speakers in mind and say which one you are using. If you are a heritage learner, a relative\'s speech is your best reference.'],
 ['Other Yemeni-area languages','Socotri, Mahri and other Modern South Arabian languages are Semitic but are separate languages, not Arabic dialects.','Awareness only.']
];

/* ---------- Quiz banks ---------- */
const QB={
 lesson1:{title:'Foundations check',desc:'Letters, short vowels, a first reading word, a greeting and tawḥīd. Take it cold at the start, then again later.',q:[
  {q:'Which group of letters shares one basic shape and differs only by dots?',o:['ب ت ث','ا د ر','ج ح ع','ص س ط'],a:0,w:'Bāʾ, tāʾ, thāʾ share a skeleton: 1 dot below, 2 above, 3 above.'},
  {q:'How many dots does ث (thāʾ) have, and where?',o:['Three, above','Two, above','One, below','Three, below'],a:0,w:'Three dots above. ت has two above; ب has one below.'},
  {q:'The short vowel mark fatḥa sounds like:',o:['Short "a"','Short "i"','Short "u"','Long "ā"'],a:0,w:'Fatḥa = a, kasra = i, ḍamma = u. Long vowels use ا ي و.'},
  {q:'Kasra is written as:',o:['A small slanted stroke below the letter','A small slanted stroke above the letter','A small curl above the letter','A small circle above the letter'],a:0,w:'Kasra sits below. Fatḥa is the same stroke above. Ḍamma is the curl. Sukūn is the small circle.'},
  {q:'How do you read بَاب?',o:['bāb','bubb','bayt','tāb'],a:0,w:'ب + long ā + ب = bāb, "door".'},
  {q:'In which direction do you read Arabic?',o:['Right to left','Left to right','Top to bottom','Either, it depends on the word'],a:0,w:'Right to left. Numerals are an exception: they run left to right.'},
  {q:'What is the standard reply to as-salāmu ʿalaykum?',o:['wa ʿalaykumu s-salām','ṣabāḥ an-nūr','shukran','ahlan wa sahlan'],a:0,w:'"And upon you, peace." The reply is traditionally at least as full as the greeting.'},
  {q:'Alif (ا) is unusual among letters because it:',o:['Never joins to the letter that follows it','Has three dots','Is only used in the Quran','Is always silent'],a:0,w:'Six letters (ا د ذ ر ز و) connect to the letter before them (on their right) but never to the letter after them (on their left).'},
  {q:'Which statement about tawḥīd is correct?',o:['It is the Islamic doctrine of God\'s absolute oneness, a theological claim','It is a historical event of 610 CE','It is one of the five pillars','It is a Yemeni dialect word for prayer'],a:0,w:'Tawḥīd is a belief claim (tag: Belief). The first pillar, the shahāda, is its public declaration.'},
  {q:'Surah 112 (al-Ikhlāṣ) is most centrally about:',o:['God\'s oneness and that God neither begets nor is begotten','The rules of fasting','The story of Moses','The Day of Judgment only'],a:0,w:'It is a four-verse statement of tawḥīd.'}
 ]},
 evidence:{title:'Evidence literacy',desc:'Telling history from belief, and tradition from consensus.',q:[
  {q:'"Muhammad was born in 570 CE" is best labelled:',o:['Traditional date from later Muslim sources','Documented by a contemporary inscription','Proven by archaeology','Purely a matter of faith'],a:0,w:'No contemporary source fixes it. Historians use c. 570 as a convention.'},
  {q:'What can radiocarbon dating of a Quran manuscript\'s parchment tell us?',o:['When the animal died, which gives the earliest possible date for the writing','The exact year the text was composed','Who the scribe was','Whether the text is divine'],a:0,w:'It dates the material, not the ink or the composition. The Birmingham fragment\'s range (c. 568–645 CE at 95%) is consistent with an early date for the writing, not a proof of one.'},
  {q:'"The Quran is God\'s literal speech" is:',o:['A belief claim that historians can neither confirm nor refute','A claim historians have proven','A claim historians have disproven','A Shia-only doctrine'],a:0,w:'Historians can study the text\'s manuscripts and language. Divine origin is outside their method.'},
  {q:'Which best describes hadith?',o:['Reports of the sayings and actions of Muhammad, compiled mostly in the 8th–9th centuries and evaluated by chains of transmission','Verses of the Quran','Contemporary biographies written during Muhammad\'s life','Commentary written only by Shia scholars'],a:0,w:'Hadith are not Quran. Muslims debate their authenticity case by case, and academic historians debate how far they preserve early material.'},
  {q:'Roughly what share of the world\'s Muslims are Arab?',o:['About one in five','About four in five','About half','Almost all'],a:0,w:'Indonesia, Pakistan, India and Bangladesh have the largest Muslim populations. Arab ≠ Muslim, and Muslim ≠ Arab.'},
  {q:'The word "Allāh" is:',o:['Arabic for "God", used also by Arabic-speaking Christians and Jews','A name used only by Muslims','A separate pagan deity','A Persian word'],a:0,w:'The language question is separate from the theological question of whether traditions describe the same God.'},
  {q:'Sharia and fiqh are:',o:['Sharia is the divine ideal; fiqh is human jurisprudence that interprets it and varies by school','Identical terms for one written code','Two different religions','Both codified in a single book'],a:0,w:'There is no single Sharia code. Four Sunni schools, Jaʿfarī and Zaydī law, and others disagree on details.'},
  {q:'"Yemeni Arabic is one dialect." This is:',o:['False. There are several distinct regional dialects','True','True except for Aden','True only in villages'],a:0,w:'Ṣanʿānī, Taʿizzī, ʿAdanī, Ḥaḍramī, Tihāmī and others differ.'}
 ]},
 compare:{title:'Abrahamic comparison',desc:'Fair summaries of what each tradition claims.',q:[
  {q:'Which statement about Jesus in the Quran is accurate?',o:['He is a prophet and the Messiah, born of the virgin Mary, not divine','He is the Son of God','He is rejected entirely as a figure','He is only mentioned once'],a:0,w:'Quran 3:45–59, 19:16–36, 4:171. Islamic doctrine denies his divinity.'},
  {q:'Which verse is the central statement of God\'s oneness in Judaism?',o:['The Shema (Deuteronomy 6:4)','Genesis 1:1','Psalm 23','Isaiah 53'],a:0,w:'"Hear, O Israel: the LORD our God, the LORD is one."'},
  {q:'A fair description of mainstream (Nicene) Christian belief about God is:',o:['Most Christians say they worship one God in three persons; Muslims and Jews often argue this compromises oneness','Christians worship three separate gods','Christians reject monotheism','Christians and Muslims define God identically'],a:0,w:'The Trinity is the doctrine of most Christians (Catholic, Orthodox and most Protestant churches): one God in three persons. Some Christian groups reject it, for example Unitarians and Jehovah\'s Witnesses. Whether the doctrine is compatible with strict monotheism is the disagreement.'},
  {q:'Who is the only woman named in the Quran?',o:['Maryam (Mary)','Khadīja','ʿĀʾisha','Fāṭima'],a:0,w:'Surah 19 is named after her. No other woman is named in the Quran.'},
  {q:'Why are the three traditions called "Abrahamic"?',o:['They each trace their monotheistic heritage to Abraham (Ibrahim)','They were founded in the same city','They share one scripture','They share one law'],a:0,w:'The traditions differ on who carries the covenant and through which son.'},
  {q:'Quran 4:157 on the crucifixion of Jesus is:',o:['A Quranic statement that conflicts with the historical consensus that Jesus was crucified, and Muslim interpreters read it in several ways','Universally read the same way by all Muslim scholars','Evidence that historians reject the crucifixion','A Hadith, not a Quran verse'],a:0,w:'Doctrine and historical judgment are different categories. Muslim exegetes propose substitution, appearance, and other readings.'},
  {q:'The Islamic doctrine of tahrīf concerns:',o:['Claims that earlier scriptures were altered, understood by scholars as textual change or as misinterpretation','The pilgrimage rules','Quranic recitation speed','Inheritance law'],a:0,w:'Muslim scholars disagree on whether the claim is about the text or its interpretation.'}
 ]},
 sunnishia:{title:'Sunni and Shia basics',desc:'Core distinctions, stated fairly.',q:[
  {q:'The Sunni–Shia divide began with a disagreement over:',o:['Who should lead the community after Muhammad\'s death in 632','The text of the Quran','The direction of prayer','The number of daily prayers'],a:0,w:'Sunni tradition: the community chose Abū Bakr. Shia tradition: Muhammad designated ʿAlī.'},
  {q:'Ashura commemorates:',o:['The killing of Ḥusayn at Karbala in 680','The first revelation','The Hijra','The end of Ramadan'],a:0,w:'Observed on 10 Muharram, central to Shia devotion. Sunnis also fast on Ashura for other reasons.'},
  {q:'Yemen\'s Zaydīs are:',o:['A Shia branch whose law is often closer to Sunni jurisprudence than Twelver law is','Twelver Shia','Sunni Hanbalis','Ibāḍīs'],a:0,w:'Zaydism is concentrated in northern Yemen. Ibāḍism is mainly in Oman.'},
  {q:'Do Sunni and Shia use the same Quran?',o:['Yes, mainstream traditions of both accept the same text','No, they have different Qurans','Only the verses differ','Shia reject the Quran'],a:0,w:'Differences are in interpretation and hadith, not the text.'},
  {q:'What share of the world\'s Muslims are Shia (estimate)?',o:['Roughly 10–15%','About 50%','About 1%','About 30%'],a:0,w:'Pew and other estimates. The Twelver branch is the largest within the Shia.'},
  {q:'Can you tell a Yemeni neighbour\'s sect from their nationality?',o:['No. Yemen has Shāfiʿī Sunnis, Zaydīs, and others, and people are individuals','Yes, all are Zaydi','Yes, all are Sunni','Yes, it depends on the surname'],a:0,w:'Ask respectfully if it matters, and only if the relationship supports it.'}
 ]},
 pillars:{title:'Islamic practice basics',desc:'The Five Pillars and the calendar.',q:[
  {q:'Which list is the Five Pillars?',o:['Shahāda, ṣalāh, zakāh, ṣawm, ḥajj','Shahāda, ṣalāh, jihād, ṣawm, ḥajj','Tawḥīd, ʿadl, nubuwwa, imāma, maʿād','Wuḍūʾ, ṣalāh, zakāh, ḥajj, ʿumra'],a:0,w:'The list tawḥīd, ʿadl, nubuwwa, imāma, maʿād is a Twelver Shia formulation of fundamentals (uṣūl al-dīn), a different category.'},
  {q:'How many surahs are in the Quran?',o:['114','99','30','124'],a:0,w:'Al-Fātiḥa is first; al-Nās is 114th.'},
  {q:'The Islamic calendar is:',o:['Lunar, about 354 days a year, so Ramadan moves earlier each solar year','Solar, like the Gregorian calendar','Fixed to the seasons','A 13-month calendar'],a:0,w:'Year 1 AH began with the Hijra in 622 CE.'},
  {q:'Compared with the year before, Ramadan begins on the Gregorian calendar roughly:',o:['10 to 11 days earlier','10 to 11 days later','On the same date','A month later'],a:0,w:'Twelve lunar months last about 354 days, 10 to 11 days fewer than a solar year, so Ramadan moves earlier each year. The exact day depends on moon sighting or calculation, and communities can differ by a day.'},
  {q:'Zakāh is:',o:['Obligatory almsgiving, generally 2.5% of qualifying wealth held for a year','A voluntary tip','A tax on Muslims only for Ramadan','A fine for missing prayer'],a:0,w:'ṣadaqa is voluntary giving.'},
  {q:'Jumuʿa (Friday) prayer differs from daily prayer by including:',o:['A sermon (khuṭba) and a congregational form','No prayer, only a sermon','A required pilgrimage','A fast'],a:0,w:'It replaces the noon prayer for those who attend.'}
 ]},
 stories:{"title":"Stories and sources","desc":"Which stories are in the Quran, and which come from later tradition.","q":[{"q":"In the Quran, which animal shows Adam’s son how to cover his brother’s body?","o":["A crow","A dove","A spider","A hoopoe"],"a":0,"w":"Quran 5:31. The hoopoe is in the story of Solomon (27:20)."},{"q":"Does the Quran mention a spider in the story of the cave on the Hijra?","o":["No. The spider verse (29:41) is a parable, and 9:40 mentions only the cave","Yes, in 9:40","Yes, in 5:31","Yes, in Surah 105"],"a":0,"w":"The spider-in-the-cave story is from later narrations that scholars disagree about."},{"q":"Which of these is NOT in the Quran?","o":["Doves nesting at the cave entrance","Birds sent against an army with an elephant","A crow showing how to bury","A yellow cow"],"a":0,"w":"Doves at the cave come from later narrations. The other three are in 105, 5:31 and 2:69."},{"q":"Why is Surah 2 called al-Baqara?","o":["It is named after the cow story (2:67–73)","It is the surah about farming","It was revealed in a field","It is the first surah"],"a":0,"w":"Baqara means cow. Surah 2 is the longest surah."},{"q":"What does the Quran say about the birds in Surah 105?","o":["They came in flocks. It does not name the species","They were doves","They were eagles","They were ravens"],"a":0,"w":"Ṭayran abābīl, “birds in flocks”. Commentators explain abābīl as “in groups”."},{"q":"Which part of the elephant story comes from later Muslim biographies, not from Surah 105 itself?","o":["The name Abraha and the city of Mecca","That there were birds","That there was an elephant","That the army was defeated"],"a":0,"w":"The surah gives no names or places. An Abraha is also known from his own inscriptions in Yemen."},{"q":"What does 24:41 say about birds?","o":["Each knows its prayer and its glorification","Birds cannot praise God","Birds pray five times a day","Birds are named in al-Fātiḥa"],"a":0,"w":"Commentators differ on what a bird’s “prayer” is, and the Quran does not describe it."},{"q":"A story you hear has no verse number, and the verse does not say the detail. What should you do?","o":["Treat the detail as later tradition and check the tag","Assume the verse is wrong","Ignore the whole story","Assume it comes from the Torah"],"a":0,"w":"It may still be a valued story, but it is a different kind of source from the Quran."}]}
};

/* ---------- Quran companion ---------- */
const SURAHS={
 '112':{name:'al-Ikhlāṣ',en:'Sincerity / Purity of Faith',n:112,meccan:'Meccan by most traditions',
  verses:[
   {t:'Say: He is God, One.',w:[['قُلْ','qul','say'],['هُوَ','huwa','He'],['ٱللَّهُ','Allāhu','God'],['أَحَدٌ','aḥad','One']]},
   {t:'God, the Eternal Refuge.',w:[['ٱللَّهُ','Allāhu','God'],['ٱلصَّمَدُ','aṣ-ṣamad','the Eternal Refuge (see note)']]},
   {t:'He has not begotten, and was not begotten.',w:[['لَمْ','lam','not ("did not" with the next word)'],['يَلِدْ','yalid','beget'],['وَلَمْ','wa-lam','and not'],['يُولَدْ','yūlad','be begotten']]},
   {t:'And there is none comparable to Him.',w:[['وَلَمْ','wa-lam','and not'],['يَكُن','yakun','be ("has not been" after lam)'],['لَّهُۥ','lahū','to Him'],['كُفُوًا','kufuwan','equal'],['أَحَدٌۢ','aḥad','anyone']]}
  ],
  notes:[
   ['B','Muslims regard this surah as a compact statement of tawḥīd, and a hadith tradition says it is worth a third of the Quran in merit.'],
   ['X','aṣ-ṣamad is rare. Classical commentators gave several meanings: "the one everything depends on", "the one who needs nothing", "the solid, not hollow". Translators differ widely.'],
   ['T','Reports on the occasion of revelation (asbāb al-nuzūl) say people asked Muhammad to describe his Lord. These come from hadith literature of varying reliability.'],
   ['D','The surah is in the standard Ḥafṣ text. Other canonical readings (qirāʾāt) exist, and a few differ in small details of this surah.'],
   ['B','Verse 3 is read by Muslims as a denial that God has offspring. Christians read their Son language differently (eternal generation, not biological), so the same words are heard as a rejection of something different.']
  ]},
 '1':{name:'al-Fātiḥa',en:'The Opening',n:1,meccan:'Meccan by most traditions',
  verses:[
   {t:'In the name of God, the Compassionate, the Merciful.',w:[['بِسْمِ','bismi','in the name of'],['ٱللَّهِ','Allāhi','God'],['ٱلرَّحْمَٰنِ','ar-raḥmāni','the All-Compassionate'],['ٱلرَّحِيمِ','ar-raḥīmi','the Ever-Merciful']]},
   {t:'Praise be to God, Lord of the worlds.',w:[['ٱلْحَمْدُ','al-ḥamdu','the praise'],['لِلَّهِ','lillāhi','belongs to God'],['رَبِّ','rabbi','Lord of'],['ٱلْعَٰلَمِينَ','al-ʿālamīn','the worlds']]},
   {t:'The Compassionate, the Merciful.',w:[['ٱلرَّحْمَٰنِ','ar-raḥmāni','the Compassionate'],['ٱلرَّحِيمِ','ar-raḥīmi','the Merciful']]},
   {t:'Master of the Day of Judgment.',w:[['مَٰلِكِ','māliki','master / king of'],['يَوْمِ','yawmi','day of'],['ٱلدِّينِ','ad-dīn','the judgment (also "religion")']]},
   {t:'You alone we worship, and You alone we ask for help.',w:[['إِيَّاكَ','iyyāka','You alone'],['نَعْبُدُ','naʿbudu','we worship'],['وَإِيَّاكَ','wa-iyyāka','and You alone'],['نَسْتَعِينُ','nastaʿīn','we ask for help']]},
   {t:'Guide us to the straight path.',w:[['ٱهْدِنَا','ihdinā','guide us'],['ٱلصِّرَٰطَ','aṣ-ṣirāṭa','the path'],['ٱلْمُسْتَقِيمَ','al-mustaqīm','the straight']]},
   {t:'The path of those You have blessed, not of those who earned anger, nor of those who went astray.',w:[['صِرَٰطَ','ṣirāṭa','the path of'],['ٱلَّذِينَ','alladhīna','those who'],['أَنْعَمْتَ','anʿamta','You have favoured'],['عَلَيْهِمْ','ʿalayhim','upon them'],['غَيْرِ','ghayri','not'],['ٱلْمَغْضُوبِ','al-maghḍūbi','the ones angered upon'],['عَلَيْهِمْ','ʿalayhim','them'],['وَلَا','wa-lā','and not'],['ٱلضَّآلِّينَ','aḍ-ḍāllīn','the ones astray']]}
  ],
  notes:[
   ['B','Recited in every unit of the Muslim ritual prayer, so it is the most-recited passage in Islam.'],
   ['X','Verse numbering: the Ḥafṣ count treats the basmala as verse 1. Other counts do not, and instead split the last verse. That is why you will see "7 verses" with different divisions.'],
   ['X','Verse 7 ("those who earned anger", "those who went astray"). Classical commentary often identified these with Jews and Christians. Many modern Muslim scholars read them more broadly. Sources note the Quran itself does not name the groups.'],
   ['D','In aḍ-ḍāllīn the ḍ is doubled, because the l of al- merges into it. The long ā that follows is held long because it is followed by a doubled l (ll). If you cannot yet hear the difference, ask a native speaker or reciter to demonstrate.']
  ]},
 '113':{name:'al-Falaq',en:'The Daybreak',n:113,meccan:'Meccan or Medinan: scholars differ',
  verses:[
   {t:'Say: I seek refuge in the Lord of daybreak,',w:[['قُلْ','qul','Say'],['أَعُوذُ','aʿūdhu','I seek refuge'],['بِرَبِّ','bi-rabbi','in the Lord'],['ٱلْفَلَقِ','al-falaqi','of the dawn']]},
   {t:'from the evil of what He has created,',w:[['مِن','min','From'],['شَرِّ','sharri','the evil'],['مَا','mā','of what'],['خَلَقَ','khalaqa','He created']]},
   {t:'and from the evil of darkness when it settles,',w:[['وَمِن','wa-min','And from'],['شَرِّ','sharri','the evil'],['غَاسِقٍ','ghāsiqin','of darkness'],['إِذَا','idhā','when'],['وَقَبَ','waqaba','it settles']]},
   {t:'and from the evil of those who blow on knots,',w:[['وَمِن','wa-min','And from'],['شَرِّ','sharri','the evil'],['ٱلنَّفَّـٰثَـٰتِ','an-naffāthāti','of the blowers'],['فِى','fī','in'],['ٱلْعُقَدِ','al-ʿuqadi','the knots']]},
   {t:'and from the evil of an envier when he envies.',w:[['وَمِن','wa-min','And from'],['شَرِّ','sharri','the evil'],['حَاسِدٍ','ḥāsidin','of an envier'],['إِذَا','idhā','when'],['حَسَدَ','ḥasada','he envies']]}
  ],
  notes:[
   ['B','With al-Nās (114), these two are called al-Muʿawwidhatān, "the two seeking refuge". Muslim tradition recommends reciting them for protection, for example at night.'],
   ['X','Verse 4, "those who blow on knots": classical commentators usually connect it to sorcery practices. Interpretations vary, and translators differ on who or what is meant.'],
   ['T','Some reports give an occasion of revelation involving a claim of sorcery against Muhammad. These reports come from hadith literature, and scholars debate their reliability.']
  ]},
 '114':{name:'al-Nās',en:'People / Mankind',n:114,meccan:'Meccan or Medinan: scholars differ',
  verses:[
   {t:'Say: I seek refuge in the Lord of people,',w:[['قُلْ','qul','Say'],['أَعُوذُ','aʿūdhu','I seek refuge'],['بِرَبِّ','bi-rabbi','in the Lord'],['ٱلنَّاسِ','an-nāsi','of mankind']]},
   {t:'the King of people,',w:[['مَلِكِ','maliki','The King'],['ٱلنَّاسِ','an-nāsi','of mankind']]},
   {t:'the God of people,',w:[['إِلَـٰهِ','ilāhi','The God'],['ٱلنَّاسِ','an-nāsi','of mankind']]},
   {t:'from the evil of the whisperer who slinks away,',w:[['مِن','min','From'],['شَرِّ','sharri','the evil'],['ٱلْوَسْوَاسِ','al-waswāsi','of the whisperer'],['ٱلْخَنَّاسِ','al-khannāsi','the one who withdraws']]},
   {t:'who whispers in the hearts of people,',w:[['ٱلَّذِى','alladhī','The one who'],['يُوَسْوِسُ','yuwaswisu','whispers'],['فِى','fī','in'],['صُدُورِ','ṣudūri','the breasts'],['ٱلنَّاسِ','an-nāsi','of mankind']]},
   {t:'from among jinn and people.',w:[['مِنَ','mina','From'],['ٱلْجِنَّةِ','al-jinnati','the jinn'],['وَٱلنَّاسِ','wan-nāsi','and men']]}
  ],
  notes:[
   ['B','The last surah in the standard order. Lord, King and God are three titles repeated for emphasis, each followed by "of people".'],
   ['B','Jinn are beings in Islamic belief, created from fire and distinct from humans and angels. Verse 6 can be read as "whisperers among both jinn and people".'],
   ['X','al-khannās ("the one who slinks away") is read by commentators as a figure that whispers evil and retreats when God is remembered. Translators phrase it differently.']
  ]},
 '108':{name:'al-Kawthar',en:'Abundance',n:108,meccan:'Meccan or Medinan: scholars differ',
  verses:[
   {t:'We have given you al-Kawthar.',w:[['إِنَّآ','innā','Indeed, We'],['أَعْطَيْنَـٰكَ','aʿṭaynāka','We have given you'],['ٱلْكَوْثَرَ','al-kawthara','al-Kawthar']]},
   {t:'So pray to your Lord, and sacrifice.',w:[['فَصَلِّ','faṣalli','So pray'],['لِرَبِّكَ','li-rabbika','to your Lord'],['وَٱنْحَرْ','wa-nḥar','and sacrifice']]},
   {t:'It is the one who hates you who is cut off.',w:[['إِنَّ','inna','Indeed'],['شَانِئَكَ','shāniʾaka','your enemy'],['هُوَ','huwa','he (is)'],['ٱلْأَبْتَرُ','al-abtaru','the one cut off']]}
  ],
  notes:[
   ['X','al-Kawthar is an abundant, intensive form, "great abundance". Commentators gave several meanings: abundant good, a river or pond in paradise (from hadith reports), prophethood, or the Quran itself.'],
   ['D','It is the shortest surah, with three verses and about ten words.'],
   ['X','"Sacrifice" (wa-nḥar) is read as the animal sacrifice of Eid, or as raising the hands in prayer. Scholars differ.']
  ]},
 '103':{name:'al-ʿAṣr',en:'Time / The Declining Day',n:103,meccan:'Meccan by most traditions',
  verses:[
   {t:'By time,',w:[['وَٱلْعَصْرِ','wal-ʿaṣri','By the time']]},
   {t:'humankind is in loss,',w:[['إِنَّ','inna','Indeed'],['ٱلْإِنسَـٰنَ','al-insāna','mankind'],['لَفِى','lafī','(is) surely, in'],['خُسْرٍ','khusrin','loss']]},
   {t:'except those who believe and do good deeds, and urge one another to truth, and urge one another to patience.',w:[['إِلَّا','illā','Except'],['ٱلَّذِينَ','alladhīna','those who'],['ءَامَنُوا۟','āmanū','believe'],['وَعَمِلُوا۟','waʿamilū','and do'],['ٱلصَّـٰلِحَـٰتِ','aṣ-ṣāliḥāti','righteous deeds'],['وَتَوَاصَوْا۟','watawāṣaw','and enjoin (each other)'],['بِٱلْحَقِّ','bil-ḥaqqi','to the truth'],['وَتَوَاصَوْا۟','watawāṣaw','and enjoin (each other)'],['بِٱلصَّبْرِ','biṣ-ṣabri','to the patience']]}
  ],
  notes:[
   ['T','A saying attributed to the early scholar al-Shāfiʿī holds that if people reflected on this surah alone, it would be enough for them. Treat the attribution as traditional, not verified.'],
   ['X','al-ʿaṣr can mean "time" in general or the late afternoon, or an age. Translators differ.'],
   ['D','The surah names four things: belief, good deeds, urging truth, urging patience. The structure is clear even where the word meanings are debated.']
  ]}
};
const JESUS_REFS=[
 ['3:45–59','The annunciation to Mary, and the comparison "Jesus is like Adam" (3:59).'],
 ['4:157–159','"They did not kill him nor crucify him, but it was made to appear so to them." Interpretation varies.'],
 ['4:171','"Do not say three"; Jesus is the Messiah, God\'s messenger and His word.'],
 ['5:72–75','Rejection of the claim "God is the Messiah"; Jesus and Mary ate food.'],
 ['5:116–118','Jesus asked on the Day of Judgment whether he told people to worship him and his mother.'],
 ['19:16–36','The birth of Jesus and the infant\'s speech; closing statement on divine sonship.'],
 ['61:6','Jesus gives news of a messenger named Aḥmad. Muslims read it as Muhammad; Christian and academic readings differ.']
];

/* ---------- Comparative library ---------- */
const COMPARE=[
 {id:'god',t:'God',intro:'All three claim one God. They disagree about what that means.',
  col:[
   {h:'Judaism',x:'One God, indivisible and without form. The Shema (Deut 6:4) is the central affirmation. Maimonides held that unity excludes any plurality in God.',g:['B']},
   {h:'Christianity',x:'Most Christians (Catholic, Orthodox and most Protestant churches) hold the Nicene doctrine: one God in three persons (Father, Son, Holy Spirit), formulated at Nicaea (325) and Constantinople (381). Those who hold it describe it as monotheism. Some groups reject it, for example Unitarians and Jehovah\'s Witnesses, and Christian thought about Christ and God before the creeds was more varied than the later formulas.',g:['B','X']},
   {h:'Islam',x:'Tawḥīd: God is one, unique, without partner, parent or child (Q 112). Associating partners with God (shirk) is the gravest sin. Theologians disagree on how to read God\'s attributes.',g:['B']}],
  note:['X','Historians still ask which Christian groups the Quran addresses when it says "do not say three" (4:171, 5:73). Do not assume the Quran\'s description matches Nicene theology, and do not assume it does not.']},
 {id:'jesus',t:'Jesus',intro:'The question closest to your own reading. Keep three questions apart: who was he historically, what does each tradition teach, and what do you find persuasive.',
  col:[
   {h:'Judaism',x:'Not the Messiah and not divine. Jewish views have ranged from silence to polemic. Modern Jewish scholars (Geza Vermes, Amy-Jill Levine) study him as a first-century Jew.',g:['B','X']},
   {h:'Christianity',x:'In mainstream (Nicene) Christianity: the Son of God, fully divine and fully human, crucified and risen. Messiah (Christ). Some Christian groups hold different views of his divinity. The resurrection is a faith claim.',g:['B','X']},
   {h:'Islam',x:'ʿĪsā ibn Maryam: Messiah, prophet and messenger, born of the virgin Mary by God\'s command, worked miracles by God\'s leave, not divine. Quran 4:157 denies he was killed or crucified; readings differ. Muslims expect his return.',g:['B','X']}],
  note:['D','Historians (including sceptical and Christian ones) broadly agree Jesus was a Jewish preacher from Galilee, baptized by John, and crucified under Pontius Pilate. The Islamic account of the crucifixion therefore conflicts with the historical judgment. That is a conflict between doctrine and a historian\'s inference. Neither category can settle the other.']},
 {id:'scripture',t:'Scripture and revelation',intro:'What counts as God\'s word, and how it is read.',
  col:[
   {h:'Judaism',x:'Tanakh (Torah, Prophets, Writings), read through the Talmud and rabbinic tradition. Orthodox: Torah from Sinai. Other movements accept historical development of the text.',g:['B','X']},
   {h:'Christianity',x:'Old and New Testaments. Canons differ (Catholic, Orthodox, Protestant). Academic criticism of the Bible is mainstream, with a range from inerrantist to critical.',g:['B','X']},
   {h:'Islam',x:'The Quran is God\'s speech, revealed to Muhammad over about 23 years; translations are interpretations. Torah (Tawrāt), Psalms (Zabūr) and Gospel (Injīl) are earlier revelations. Tahrīf (alteration) is understood as textual or interpretive change.',g:['B','X']}],
  note:['X','Academic study of the Quran (Donner, Reynolds, Sinai, Cook and others) reaches differing conclusions about its composition and sources. Muslim scholars generally hold to the traditional account. Reading both is the point.']},
 {id:'abraham',t:'Abraham and the prophets',intro:'The shared family tree, and where it branches.',
  col:[
   {h:'Judaism',x:'Abraham\'s covenant continues through Isaac and Jacob to Israel; Moses receives the Torah at Sinai.',g:['B']},
   {h:'Christianity',x:'Abraham is the father of faith. Many Christians read the covenant as extended through Christ to all believers.',g:['B']},
   {h:'Islam',x:'Ibrāhīm is the model monotheist (ḥanīf) who built the Kaʿba with Ismāʿīl (Q 2:125–127). Moses is the most frequently named figure in the Quran. The Quran does not name the son in the sacrifice story (37:100–113); classical scholars split, and later opinion favoured Ishmael.',g:['B','X']}],
  note:['D','Archaeology and historical scholarship cannot confirm the patriarchs as individual historical persons. Faith traditions treat them as foundational.']},
 {id:'afterlife',t:'Judgment and afterlife',intro:'Mercy, accountability and what happens next.',
  col:[
   {h:'Judaism',x:'Resurrection of the dead and the world to come (olam ha-ba) appear in classical sources. Emphasis falls on this life and the commandments. Many sources describe Gehinnom as temporary.',g:['B','X']},
   {h:'Christianity',x:'Heaven and hell, final judgment. Salvation by grace through Christ in most traditions; Catholic purgatory; a universalist minority.',g:['B','X']},
   {h:'Islam',x:'Day of Judgment; deeds weighed; Paradise and Hellfire; God\'s mercy emphasized. Mainstream Sunni teaching holds that believers who sin may be punished but are not eternally damned.',g:['B','X']}],
  note:['C','Individual believers in all three traditions hold a wide range of views on who is saved. Ask the person in front of you rather than citing the doctrine at them.']},
 {id:'law',t:'Law and practice',intro:'Where the traditions look most alike in daily life.',
  col:[
   {h:'Judaism',x:'Halakha: Sabbath, dietary law (kashrut), prayer, charity (tzedakah), circumcision.',g:['B','C']},
   {h:'Christianity',x:'Most Christian traditions see the ritual law as fulfilled in Christ. Sacraments, prayer, almsgiving; fasting varies widely.',g:['B','C']},
   {h:'Islam',x:'Sharia as the divine ideal; fiqh as human jurisprudence; the Five Pillars; halal and haram; zakāh; circumcision for boys is customary.',g:['B','C']}],
  note:['C','Overlaps worth noticing: kosher and halal slaughter, fasting, daily prayer, charity, circumcision. Differences in practice are often local custom rather than doctrine.']}
];

/* ---------- Sunni-Shia (three voices) ---------- */
const SS_ROWS=[
 {t:'Origin of the split',
  c:[['Sunni tradition','The community chose Abū Bakr (632) by consultation. Leadership is a communal and political office.','B'],
     ['Shia tradition','Muhammad designated ʿAlī at Ghadīr Khumm. Leadership (imāma) is divinely guided.','B'],
     ['Historians','The sources are late and partisan. Madelung argues for a real succession dispute rooted in family claims. Distinct Sunni and Shia identities solidify over centuries, not in 632.','X']]},
 {t:'Religious authority',
  c:[['Sunni','Scholars (ʿulamāʾ), consensus and the legal schools. No infallible human after the Prophet.','B'],
     ['Shia (Twelver)','The Imams are infallible interpreters; the twelfth is in occultation. Today believers follow a senior jurist (marjaʿ).','B'],
     ['Zaydī (Shia, Yemen)','The imam must be of the Prophet\'s family and rise publicly; infallibility is not required. Law is closer to Sunni jurisprudence.','B']]},
 {t:'Texts',
  c:[['Sunni','The Quran and six canonical hadith collections (Bukhārī, Muslim, Abū Dāwūd, Tirmidhī, Nasāʾī, Ibn Māja).','C'],
     ['Shia (Twelver)','The Quran, the Four Books (al-Kāfī and three others) and sayings of the Imams, including Nahj al-Balāgha.','C'],
     ['Common ground','Both traditions use the same Quran. Disputes concern interpretation and hadith, not the text.','D']]},
 {t:'Practice',
  c:[['Sunni','Five prayers, often at five separate times. Mawlid practice varies. Fast on Ashura in some communities.','C'],
     ['Shia (Twelver)','Prayers often combined into three times (Sunni law also allows combining in some conditions), prostration on clay, khums, Ashura mourning, pilgrimage to shrines.','C'],
     ['Note','Practice varies enormously inside each tradition. Observed differences are not always doctrinal.','C']]},
 {t:'Numbers and places',
  c:[['Estimates','Roughly 85–90% of Muslims are Sunni and 10–15% Shia (Pew and others). Most Shia are Twelver.','D'],
     ['Shia-majority countries','Iran, Iraq, Azerbaijan, Bahrain.','D'],
     ['Yemen','Sunni (largely Shāfiʿī) majority in the south and coast; Zaydī Shia in the northern highlands; small Ismāʿīlī communities. Reliable census figures do not exist, and identity is politicized.','X']]}
];
const SS_BRANCHES=[
 ['Twelver (Jaʿfarī)','Largest Shia branch. Twelve Imams, the last in occultation. Iran, Iraq, Lebanon and other communities, including in Dearborn.'],
 ['Zaydī','Fifth Imam disagreement with Twelvers. Strong in northern Yemen. Law and politics differ from Twelver Shia.'],
 ['Ismāʿīlī','Split over the successor to the sixth Imam. Dawoodi Bohra and Nizari branches. Fatimid dynasty (909–1171) was Ismāʿīlī.'],
 ['Sunni schools','Ḥanafī, Mālikī, Shāfiʿī, Ḥanbalī. Shāfiʿī is the dominant school in much of Yemen, east Africa and southeast Asia.']
];

/* ---------- Timeline ---------- */
const CATS=['Prophet & Quran','Caliphate','Sunni–Shia','Law & texts','Thought','Yemen','Modern & local'];
const EVENTS=[
 [570,'c. 570','Birth of Muhammad in Mecca','Prophet & Quran','T','The date comes from later Muslim biographies. No contemporary record fixes it. Historians use c. 570 as a convention.'],
 [552,'c. 552','Abraha of Ḥimyar campaigns in central Arabia (Murayghān inscription)','Yemen','D','Abraha, an Aksumite-backed ruler in Yemen, left South Arabian inscriptions. The Murayghān inscription (Ry 506) is usually dated to 552 CE and records a campaign in central Arabia. Later Muslim sources tell of an expedition against Mecca in the “Year of the Elephant” (Quran 105 is read as alluding to it) and use it to date Muhammad’s birth to about 570. Historians debate whether these are the same episode and how to date it.','Ry 506 (Murayghān 1), dated to about 552 CE by A. F. L. Beeston; see the Bulletin of the School of Oriental and African Studies, “Notes on the Mureighan Inscription”. Human review still needed.'],
 [630,'c. 630–632','Yemen accepts Islam; envoys including Muʿādh ibn Jabal sent to teach','Yemen','T','Later Muslim sources report that the governor Bādhān accepted Islam and that envoys including Muʿādh ibn Jabal and ʿAlī were sent to Yemen. Details and dates differ between accounts.'],
 [728,'728','Ḥasan al-Baṣrī dies','Thought','D','A preacher and ascetic in Basra, remembered in both Sunni and Sufi tradition. His sermons on sincerity and moral accountability shaped early Muslim thought.'],
 [748,'c. 748','Wāṣil ibn ʿAṭāʾ dies; origins of the Muʿtazila','Thought','X','Later sources say Wāṣil separated from the circle of al-Ḥasan al-Baṣrī and founded the Muʿtazila, a school that stressed reason and divine justice. Historians debate how early it formed as a distinct school.'],
 [610,'c. 610','First revelation','Prophet & Quran','B','Muslims believe the angel Jibrīl brought the first revelation in a cave on Mt Ḥirāʾ. Historians can study the accounts but cannot confirm the experience. The date is traditional.'],
 [622,'622','Hijra to Medina; Year 1 of the Hijri calendar','Prophet & Quran','D','Widely accepted date of Muhammad\'s move from Mecca to Medina. The calendar itself was fixed later, under ʿUmar.'],
 [632,'632','Muhammad dies; succession crisis','Sunni–Shia','D','The community chooses Abū Bakr at Saqīfa. Shia tradition holds ʿAlī had been designated at Ghadīr Khumm. Sunni tradition reads that event differently.'],
 [650,'c. 650','Standardized Quran codex under ʿUthmān','Prophet & Quran','X','Tradition: ʿUthmān (r. 644–656) ordered an authoritative text. Scholars debate how much was standardized then or later. Early manuscripts largely match the standard text, with some variants (for example the Ṣanʿāʾ palimpsest, found in Yemen).'],
 [661,'661','ʿAlī assassinated; Umayyad caliphate begins at Damascus','Caliphate','D','End of the "rightly guided" caliphs (Sunni term) and the start of dynastic rule.'],
 [680,'680','Karbala: Ḥusayn killed','Sunni–Shia','D','The event is historically documented. Its meaning is central to Shia identity and is commemorated at Ashura (10 Muharram). Sunnis also mourn it; interpretation and practice differ.'],
 [692,'691–92','Dome of the Rock completed','Prophet & Quran','D','Its inscriptions carry some of the earliest dated Quranic text and statements about Jesus. They are evidence independent of later literary sources.'],
 [750,'750','Abbasid Revolution; Baghdad founded 762','Caliphate','D','Power shifts from Damascus to Baghdad; scholarship and translation flourish.'],
 [765,'765','Jaʿfar al-Ṣādiq dies','Sunni–Shia','D','Sixth Imam for Twelvers and Ismāʿīlīs, and a scholar respected by Sunnis. Disputes over his successor divide those two branches.'],
 [800,'c. 767–855','The four Sunni law schools take form','Law & texts','D','Abū Ḥanīfa (d. 767), Mālik (d. 795), al-Shāfiʿī (d. 820) and Ibn Ḥanbal (d. 855) give their names to the schools, which develop as institutions afterwards.'],
 [830,'c. 830','Baghdad translation movement','Thought','X','Translation of Greek, Persian and Indian works is well documented. The "House of Wisdom" as one grand institution is debated.'],
 [872,'870–875','Bukhārī (d. 870) and Muslim (d. 875) compile hadith','Law & texts','D','Their collections become the most authoritative in Sunni Islam.'],
 [874,'874 / 941','Twelfth Imam enters occultation (Twelver belief)','Sunni–Shia','B','Twelvers believe the twelfth Imam is hidden and will return. Sunnis do not hold this doctrine.'],
 [897,'897','Yaḥyā al-Hādī founds the Zaydī imamate at Ṣaʿda','Yemen','D','The Zaydī imamate shaped northern Yemen for over a thousand years, until 1962.'],
 [970,'970','Al-Azhar founded in Cairo','Thought','D','Founded under the Ismāʿīlī Fatimids. Later became a major centre of Sunni learning.'],
 [1037,'1037','Ibn Sīnā (Avicenna) dies','Thought','D','Philosopher and physician whose works were studied in Europe and the Islamic world.'],
 [1111,'1111','Al-Ghazālī dies','Thought','D','Theologian and mystic whose autobiography, al-Munqidh min al-ḍalāl (Deliverance from Error), narrates a search for certainty. A good primary text for an open-minded inquirer.'],
 [1198,'1198','Ibn Rushd (Averroes) dies','Thought','D','Aristotelian philosopher, jurist and judge from Córdoba.'],
 [1138,'1138','Queen Arwa al-Sulayḥī dies; ruled Yemen from Jibla near Ibb','Yemen','D','Arwa (b. 1048) ruled the Ismāʿīlī Sulayḥid state from Jibla, in today\'s Ibb governorate. Her mosque there still stands.'],
 [1229,'1229–1454','Rasulid dynasty in Yemen','Yemen','D','A Sunni (Shāfiʿī) dynasty centred on Taʿizz and Zabīd, remembered for learning and trade.'],
 [1258,'1258','Mongols sack Baghdad','Caliphate','D','Ends the Abbasid caliphate in Baghdad.'],
 [1273,'1273','Rumi dies','Thought','D','Persian poet and Sufi whose Masnavi is among the most-read poems in the world.'],
 [1924,'3 Mar 1924','Turkish Grand National Assembly abolishes the caliphate','Caliphate','D','The Ottoman sultanate had already been abolished on 1 November 1922. On 3 March 1924 the Assembly abolished the caliphate itself, which the Ottoman dynasty had held, and sent the dynasty into exile. No later claimant has won broad recognition across the Muslim world.','Decision of the Grand National Assembly of Turkey, 3 March 1924. Checked against general reference articles only. Human review still needed.'],
 [1914,'1914','Ford\'s five-dollar day draws workers to Detroit','Modern & local','D','Arab immigrants were among those drawn to Detroit-area factories in the early twentieth century. Confirm local detail at the Arab American National Museum.'],
 [1962,'1962','North Yemen revolution ends the Zaydī imamate','Yemen','D','Begins a civil war between republicans and royalists.'],
 [1990,'1990','Yemen unifies','Yemen','D','North and South Yemen merge.'],
 [2005,'2005','Arab American National Museum opens in Dearborn','Modern & local','D','The first museum in the United States devoted to Arab American life.'],
 [2014,'2014–present','Yemen civil war and humanitarian crisis','Yemen','D','A conflict with local, regional and international causes. Avoid explaining it by religion alone.']
];

/* ---------- Dearborn immersion ---------- */
const DB_ITEMS=[
 {id:'museum',t:'Visit the Arab American National Museum',d:'13624 Michigan Ave, Dearborn. Public listing phone 313-582-2266. The museum has a public resource library. Check current hours and any admission details before you go.',tag:'Verify before visiting'},
 {id:'library',t:'Library language resources and conversation events',d:'Dearborn Public Library lists language resources online (dearbornlibrary.org). A listing showed a "Start Speaking Arabic" session in May 2026; it may or may not recur. Public listing phone 313-943-2330. Ask whether Arabic learner resources are available.',tag:'Verify before visiting'},
 {id:'mosque1',t:'Ask a mosque about visitor tours',d:'Islamic Center of America, 19500 Ford Rd (public listing phone 313-593-0000). Listings say individual and group visits are offered, but schedules are not consistently documented. Call, ask about visitor etiquette, and ask whether Friday prayers welcome observers.',tag:'Call first'},
 {id:'signs',t:'Read 5 Arabic signs in public',d:'Choose five storefront or street signs. Write the letters, say the sounds, and ask a shop worker only if it is a quiet moment.',tag:'Free'},
 {id:'phrases',t:'Collect 20 everyday phrases from a native speaker you know',d:'Follow the dialect collector steps on the Today page. Ask permission before recording. Add each phrase as a card with register naming the dialect.',tag:'With consent'},
 {id:'where',t:'Ask which region or village your speaker comes from',d:'Dialects vary inside countries. Knowing the region tells you what to expect and what to ask.',tag:'With consent'},
 {id:'food',t:'Order at a Yemeni restaurant or bakery in Arabic',d:'Learn the names of 3 dishes and the phrase for "please". Ask staff what they recommend.',tag:'Free'},
 {id:'friday',t:'Attend a Friday khuṭba as a guest',d:'Ask first. Dress modestly, arrive early, remove shoes, sit at the back, do not join the prayer rows unless invited. Women usually have a separate area.',tag:'Ask first'},
 {id:'iftar',t:'Attend an iftar during Ramadan (about 8 Feb – 9 Mar 2027)',d:'Ramadan 2027 is estimated to begin around 8 February, depending on moon sighting. Accept an invitation or ask a mosque about guest iftars.',tag:'Seasonal (2027 dates)'},
 {id:'eid',t:'Greet someone on Eid al-Fiṭr (about 9–10 Mar 2027)',d:'Say "ʿīd mubārak". Do not turn it into a debate.',tag:'Seasonal (2027 dates)'},
 {id:'ashura',t:'Learn about Ashura before observing it (about 15 Jun 2027)',d:'The Sunni–Shia unit in this plan runs in month 6 so you can read before Muharram begins (about 6 Jun 2027). Attend only by invitation or at an event advertised as open to the public.',tag:'Seasonal (2027 dates)'},
 {id:'interfaith',t:'Attend an interfaith or Christian–Muslim dialogue event',d:'Search local church, synagogue and mosque calendars. I could not verify a recurring event, so treat any listing as unconfirmed.',tag:'Verify'},
 {id:'imam',t:'Have one structured conversation with an imam or community chaplain',d:'Prepare 5 questions from the Journal. Ask for 30 minutes. Offer a donation to the mosque if they offer time.',tag:'Call first'},
 {id:'church',t:'Talk with a priest, pastor or rabbi about the same questions',d:'Balance matters. Ask each of them the same question, for example: "Who is Jesus, and how do you answer the Muslim view?"',tag:'Balance'},
 {id:'listen',t:'Weekly 15-minute Yemeni listening',d:'Listen to Yemeni speech from your target city (ask a speaker for a creator they trust) with no goal except noticing sounds.',tag:'Weekly'}
];
const ETIQUETTE=[
 'Treat every visit as a guest, not a tourist. Ask before photographing people, prayer, or children.',
 'Dress modestly. Shoes come off before entering a prayer hall. Women are often asked to cover their hair in a mosque; scarves are usually provided, but ask.',
 'Do not assume anyone\'s sect, nationality or religion from their name or accent. Arab ≠ Muslim, and Muslim ≠ Arab.',
 'Native speakers are not unpaid tutors. Ask permission, give something back (a meal, a favour, a tip), or pay a tutor.',
 'Come with questions, not rebuttals. You can disagree privately and still be a good guest.',
 'Do not enter prayer rows. Stand at the back, watch quietly, and ask afterwards.'
];

/* ---------- Reflection prompts ---------- */
const PROMPTS=[
 'What claim did I meet today? Was it historical, doctrinal, or cultural? What evidence supports it?',
 'What would a thoughtful believer say about what I studied? What would a thoughtful sceptic say?',
 'What surprised me emotionally today, and what surprised me intellectually?',
 'Which question am I avoiding? Why?',
 'What did I read today that I would like to read the strongest critique of?',
 'What does forgiveness require in this tradition? In my own life?',
 'What would it mean for my family if I changed my view? If I did not?',
 'What part of today\'s Arabic felt easy, and what did I only half understand?',
 'Where did I assume instead of ask?',
 'What is one thing I have changed my mind about since starting?'
];

/* ---------- Roadmap and can-do gates ---------- */
const ROAD=[
 {m:'Foundations I',ph:'Foundation',is:'How we know what we know (Quran, hadith, sira, archaeology). Arabia before Islam. Life of Muhammad with evidence grades. Five Pillars as lived practice. A light Jesus thread.',ar:'28 letters in shape families, long and short vowels, sound-first. Surah 112 and 1 by ear. 8 greetings. Choose one active variety: MSA pronunciation.',chg:'Moved: comparative theology reduced to a monthly thread until month 10. Added: evidence literacy.',cal:''},
 {m:'Foundations II',ph:'Foundation',is:'Quran: structure, recitation, translations compared. Prayer and mosque etiquette. Introduction to Ramadan.',ar:'All 28 letters in four positions. Vowelled reading of 3-letter words. First 150 words. Start listening to Yemeni speech without speaking it.',chg:'Added: Ramadan pre-teaching one month early.',cal:'In the 2026–27 plan year, Ramadan begins about 8 Feb 2027.'},
 {m:'Practice',ph:'Practice',is:'Observe and ask: Ramadan, Eid, one prayer as guest. Hadith: what it is, how chains are judged.',ar:'Handwriting, connected forms, simple sentences. Choose a dialect target and begin the phrase collector.',chg:'Kept: Ramadan month. Choose a dialect target. Month-6 check-in.',cal:'In the 2026–27 plan year: Ramadan about 8 Feb to 9 Mar 2027, Eid about 9–10 Mar.'},
 {m:'Early history',ph:'Intellect',is:'The first four caliphs, Umayyads, Abbasids. Sources and their biases. How hadith and law emerged historically.',ar:'Present-tense verbs, pronouns. Unvowelled familiar words. Small-talk exchange.',chg:'Moved: history before hadith criticism and law.',cal:''},
 {m:'Law and theology',ph:'Intellect',is:'Sharia vs fiqh. Four Sunni schools. Kalām: Ashʿarī, Muʿtazilī, Māturīdī. Theodicy and free will.',ar:'60–80-word vowelled paragraphs. Ordering food and asking prices. Quran phrases at sentence level.',chg:'Moved: law after history.',cal:''},
 {m:'Sunni and Shia',ph:'Intellect',is:'Succession, Karbala, Twelver, Zaydī, Ismāʿīlī. Yemen\'s religious map. Read before Muharram.',ar:'Past tense. Differences between your chosen dialect and MSA, found in a speaker\'s own phrases.',chg:'Moved from months 4–6 start to month 6 so it precedes Ashura.',cal:'In the 2026–27 plan year: Muharram begins about 6 Jun and Ashura about 15 Jun 2027.'},
 {m:'Sufism and philosophy',ph:'Intellect',is:'Sufism, Rumi, al-Ghazālī\'s Munqidh, Ibn Sīnā, Ibn Rushd, Ibn Ṭufayl. Mysticism and its critics.',ar:'5-minute conversations with repair strategies. Short headlines with a dictionary.',chg:'Kept, but split from jurisprudence.',cal:'Mid-year review of method.'},
 {m:'Ethics and family',ph:'Reflection',is:'Accountability, forgiveness, charity, fatherhood, family, justice. Compare Jewish, Christian and Muslim ethics.',ar:'600+ words. 2-minute talk about your day. 5 connected sentences written by hand.',chg:'Kept.',cal:''},
 {m:'Islam in America and hard questions',ph:'Reflection',is:'Muslim communities in America, Black Muslim history, Arab Christians, women in law and history, jihad, apostasy, politics and prejudice.',ar:'Graded reader (A2). 10-minute conversation about family and work.',chg:'Added: missing from the original plan.',cal:''},
 {m:'Critical comparison',ph:'Synthesis',is:'Historical-critical debates on the Quran. Jesus in Quran, Gospels and Jewish sources. Tafsir.',ar:'Translate a 3-sentence passage with a dictionary. Dialect listening, 3-minute clip.',chg:'Moved here: deep comparative theology after you have foundations.',cal:''},
 {m:'Steelman and decide',ph:'Synthesis',is:'Write the strongest case for each viewpoint including secular critique and ex-Muslim voices. List unresolved questions.',ar:'Primary source passage with help. Prepare capstone.',chg:'Added: adversarial reading.',cal:''},
 {m:'Capstone',ph:'Synthesis',is:'Capstone portfolio and a plain statement of what you think now and why, tagged by evidence type. Plan next year in any direction.',ar:'5-minute prepared talk in Arabic. Cumulative language test.',chg:'Kept. Added: no predetermined outcome.',cal:''}
];
const CANDO=[
 ['Recognize and name the first 12 letters in isolated form','Read the short vowels (fatḥa, kasra, ḍamma, sukūn) on single words aloud','Say and understand 8 greetings and politeness phrases','Explain tawḥīd in my own words and attribute it correctly ("Muslims believe…")','Tell a traditional claim from a historical consensus using the evidence tags'],
 ['Recognize all 28 letters in all four positions','Read vowelled 3-letter words at about 10 words a minute','Read Surah 112 and 1 with vowels','Introduce myself in 4 sentences','Explain the Five Pillars and which are individual vs communal'],
 ['Write all 28 letters legibly, isolated and connected','Hold 150 learned vocabulary cards in review','Follow a slow 60-second dialogue with about 70% gist','Observe one Ramadan-related event or prayer as a guest, if comfortable','Summarize Muhammad\'s life with its sources and disputes'],
 ['Read about 50 familiar unvowelled words','Use pronouns and present tense of 10 verbs in simple sentences','Name the first four caliphs and key events with evidence grades','Explain what hadith are and how chain criticism works','Hold a 3-minute small-talk exchange with a native speaker'],
 ['Read a vowelled paragraph of 60–80 words and answer questions','Explain Sharia vs fiqh and the four Sunni schools','State the main kalām positions in one paragraph','Understand sentence-level phrases in Surah 1, 112, 113, 114','Order food and ask prices'],
 ['Explain the Sunni–Shia split in each tradition\'s terms, then the historians\' view','Distinguish Twelver, Zaydī and Ismāʿīlī','Understand Muharram and Ashura before encountering them','Use the past tense in simple narration','Describe 5 differences between my chosen dialect and MSA, with examples'],
 ['Describe Sufism\'s main ideas and its critics','Summarize al-Ghazālī\'s Munqidh argument','Hold a 5-minute conversation using repair phrases ("please repeat")','Read short MSA headlines with a dictionary','Review what in my method works and adjust the plan'],
 ['Discuss accountability, forgiveness and charity with sources','Compare Jewish, Christian and Muslim ethics on fatherhood and family','Hold 600 vocabulary cards in review','Give a 2-minute talk about my day or family','Write 5 connected sentences by hand'],
 ['Explain Islam in America including Arab Christians and non-Arab Muslims','Discuss women in Islamic law and history with several voices','Work through the hard-questions module with sources','Read a graded A2 text with about 85% comprehension','Converse for 10 minutes about family and work'],
 ['Explain the historical-critical debate on the Quran citing three scholars','Compare Jesus in the Quran, the Gospels and Jewish sources','Read selected verses with tafsir help','Translate a 3-sentence text with a dictionary','Take part in an interfaith discussion'],
 ['Write the strongest case for at least 3 viewpoints, including a secular critique','List and rank 10 unresolved questions','Understand about 70% of a 3-minute dialect clip','Summarize a primary-source passage (for example Ibn Isḥāq)','Draft the capstone outline'],
 ['Complete the capstone portfolio','Pass the cumulative language check at my target level','Give a 5-minute prepared talk in Arabic','Write "what I think now and why" with evidence tags','Choose a next-year plan, whatever direction it takes']
];

/* ---------- Content review status ---------- */
/* Shown on the About page. "AI-checked" means an AI compared the item with online reference descriptions; it is NOT expert review.
   Change a status to a reviewer's name and date only when a qualified person has actually reviewed that area. */
/* The purpose statement and guiding principles. This is the single source: the About page, the Home page, the AI-tutor handoff
   packet (CHARTER.tutor) and the README all use or quote it, and tests/regression.js checks that they still agree.
   Do not claim here anything Open Ilm does not do. In particular, do not say the content is reviewed or balanced until qualified people have reviewed it. */
const CORRECTIONS_URL='https://github.com/ilmportal/ilmportal.github.io/issues';
const CHARTER={
 purpose:'Open Ilm is a free, self-paced resource for learning Arabic and exploring Islam: its history, beliefs, practices and culture. It is for complete beginners, for people who grew up hearing Arabic at home, and for anyone who is curious, including people still working out what they believe. You don\'t need to hold any particular belief to learn here, whether or not you are considering conversion.',
 knowledge:'Open Ilm distinguishes between history, belief and culture, although they overlap. Timeline events, comparison tables and Quran notes are labelled by the kind of claim and how well it is supported (Consensus, Traditional, Disputed, Belief, Cultural). Sunni and Shia views are both described, and where scholars disagree, it says so. It was written with help from AI and has not yet been reviewed by qualified scholars, teachers or language specialists; the Content review status table below shows what has and has not been checked. If you find an error, report it with a source. Reports are checked and, if confirmed, corrected and logged.',
 freedom:'Open Ilm is not a religious authority and does not try to persuade anyone. What you believe, and whether you believe, is your decision. For religious rulings and the interpretation of scripture, consult qualified scholars. For Arabic language and pronunciation, consult qualified Arabic teachers and fluent speakers.',
 privacy:'No accounts and no analytics. Progress is saved in this browser on this device and can be lost if you clear your browser data, so export a backup regularly. Speech features and any AI tutor you paste into are separate services with their own policies, so avoid sharing sensitive personal information with them. GitHub Pages stores visitor IP addresses for security purposes, and the copy shared through Claude sits on Claude\'s servers, which keep their own ordinary logs.',
 principles:['Curiosity without judgment','Knowledge without coercion','Disagreement without disrespect','Progress without pressure'],
 tagline:'Knowledge begins with curiosity.',
  taglineAlt:'Free to learn. Free to explore. Free to think.',
 tutor:'Do not steer the learner toward or away from any belief or practice, including conversion or leaving a faith, and do not try to persuade. What the learner believes, and whether they believe, is their decision. For religious rulings and the interpretation of scripture, point them to qualified scholars; for Arabic language and pronunciation, to qualified Arabic teachers and fluent speakers. Open Ilm\'s content is AI-drafted and not yet expert-reviewed: never describe it as verified.'
};
/* Dated log of changes to content and wording. Newest first. Shown on the About page. */
const CORRECTIONS=[
 {d:'16 Dec 2026',v:'2026.12.16-i',t:'New: a Stories and sources page in the Library, sorting the elephant, crow, cow, spider, cave and bird stories by whether they are in the Quran or in later tradition, with ten new vocabulary cards and a quiz; and a Check with a speaker page, so a native Arabic speaker can mark words Right, Close or Wrong and send the answers in a message. Both are AI-written and not yet checked by a speaker or scholar. A speaker’s answers stay on their device until they press Send, and are kept apart from learner progress. No content has been marked as checked yet.'},
 {d:'16 Dec 2026',v:'2026.12.16-h',t:'Pronunciation: the note on how to say ʿilm now says the vowel is short (a kasra, as in “bit”), that “film” is only a rough guide and that no English word matches exactly because the word begins with ʿayn, and it contrasts fīl, which has a long ī.'},
  {d:'12 Dec 2026',v:'2026.12.12-e',t:'Brand: the project is now called Open Ilm (it was Ilm Portal). New wordmark and icons, the descriptor "Arabic & Islamic Studies" and new taglines. The About page now explains the name, and a "Hear it" button says عِلْم aloud. The web address, saved progress and backup files are unchanged, and older backups still import.'},
  {d:'12 Dec 2026',v:'2026.12.12-d',t:'Phone layout: the Arabic mark in the page header was cut off by the header border (reported on an iPhone). It now shows in full, in light and dark mode.'},
 {d:'12 Dec 2026',v:'2026.12.12-c',t:'Added the purpose statement and guiding principles (About and Home). Study-plan labels now say "Plan day" and "suggested" so they read as a guide, not a deadline.'},
 {d:'12 Dec 2026',v:'2026.12.12-b',t:'Alphabet lab: choosing a letter now brings its lesson into view on laptop screens as well as phones.'},
 {d:'12 Dec 2026',v:'2026.12.12-a',t:'Timeline: added the c. 552 Murayghān inscription event and the 1924 abolition of the caliphate, each with a reference, and reworded the Ottoman 1922 and 1924 entries. Quran: the Arabic of the six surahs was compared by machine with Quran.com and matched; the page now says that the glosses and transliteration are AI-written. Several transliterations were corrected for assimilation (for example an-naffāthāti, bil-ḥaqqi). These need a human check.'}
];
/* ---------- Stories and sources. Tag keys: B belief, T traditional, D consensus, X disputed, C cultural; L language note, R plain reading, K checked. ---------- */
const STORIES=[{"id":"elephant","t":"Elephant","title":"The elephant","src":"In the Quran","kind":"q","ref":"Surah 105, al-Fīl, verses 1–5 (the whole surah). Meccan by most traditions.","surah":105,"says":["Have you not seen what your Lord did to the people of the elephant?","Did He not make their scheme go astray?","He sent birds in flocks against them,","striking them with stones of baked clay,","and left them like eaten-up straw."],"verses":[["105:1","أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَـٰبِ ٱلْفِيلِ"],["105:3","وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ"]],"words":[["فِيل","fīl","elephant"],["كَيْد","kayd","scheme, plot"],["طَيْر","ṭayr","birds (as a group)"],["حِجَارَة","ḥijāra","stones"]],"notes":[["B","Muslims read this as God protecting the Kaʿba from an attacking army."],["T","The surah names no leader, city or date. Later Muslim biographies supply the name Abraha, the Kaʿba in Mecca and the “Year of the Elephant”, and say Muhammad was born in that year."],["D","An Abraha, an Aksumite-backed ruler in Yemen, is known from his own inscriptions. The Murayghān inscription, usually dated to 552 CE, records a campaign in central Arabia. Abraha ruled from Yemen, so this story belongs to Yemeni history as well as Islamic history. See the Timeline entry c. 552."],["X","Historians debate whether the inscription’s campaign and the later Muslim account of an expedition against Mecca are the same episode, and how either fits with c. 570 for Muhammad’s birth. The Timeline shows both dates."],["L","The Quran says “birds in flocks” (ṭayran abābīl) and does not say what kind of bird. Commentators explain abābīl as “in groups”. The opening “Have you not seen” is a standard way to ask a listener to think about something, including events they did not see."]],"occ":"None is needed: the surah itself recalls a past event. Not checked in commentary.","rev":"AI-written. Not yet checked by a native speaker or scholar."},{"id":"crow","t":"Crow","title":"The crow and the first burial","src":"In the Quran","kind":"q","ref":"Surah 5, al-Māʾida, verses 27–31.","surah":5,"says":["Tell the story of Adam’s two sons. Each made an offering. One was accepted and the other was not. The second said, “I will kill you.” The first answered that God accepts only from those who are mindful of Him.","The second killed his brother. Then God sent a crow, scratching at the ground, to show him how to cover his brother’s body. He cried, “Woe to me! Could I not even be like this crow and cover my brother’s body?” and he was full of regret."],"verses":[["5:31","فَبَعَثَ ٱللَّهُ غُرَابًا يَبْحَثُ فِى ٱلْأَرْضِ لِيُرِيَهُۥ كَيْفَ يُوَٰرِى سَوْءَةَ أَخِيهِ ۚ قَالَ يَـٰوَيْلَتَىٰٓ أَعَجَزْتُ أَنْ أَكُونَ مِثْلَ هَـٰذَا ٱلْغُرَابِ فَأُوَٰرِىَ سَوْءَةَ أَخِى ۖ فَأَصْبَحَ مِنَ ٱلنَّـٰدِمِينَ"]],"words":[["غُرَاب","ghurāb","crow, raven"],["أَخ","akh","brother"],["نَادِم","nādim","regretful (plural nādimīn)"]],"notes":[["T","The Quran does not name the two brothers. Muslim tradition calls them Qābīl and Hābīl, matching the Cain and Abel of Genesis 4. Genesis has no crow."],["B","The next verse (5:32) says that killing one person unjustly is like killing all of humanity, and saving one life is like saving all of humanity. It says this was written for the Children of Israel. Muslims read it as a principle that applies to everyone, and the crow story as leading into it."],["L","Arabic ghurāb covers crows and ravens. English translations choose one or the other."]],"occ":"Not checked.","rev":"AI-written. Not yet checked by a native speaker or scholar."},{"id":"cow","t":"Cow","title":"The cow","src":"In the Quran","kind":"q","ref":"Surah 2, al-Baqara, verses 67–73.","surah":2,"says":["Moses tells his people that God commands them to slaughter a cow. They answer, “Are you making fun of us?” He says, “I seek God’s protection from being foolish.”","They then ask again and again: what kind, what colour, which one exactly? Each answer narrows it down: not old and not young, a bright yellow, not used for ploughing or watering, without a blemish. At last they do it, “though they almost did not.”","Then the surah says that when you killed a person and argued about it, God was going to bring out what you were hiding. “We said: strike him with part of it. That is how God gives life to the dead, and shows you His signs so that you may think.”"],"verses":[["2:67","وَإِذْ قَالَ مُوسَىٰ لِقَوْمِهِۦٓ إِنَّ ٱللَّهَ يَأْمُرُكُمْ أَن تَذْبَحُوا۟ بَقَرَةً ۖ قَالُوٓا۟ أَتَتَّخِذُنَا هُزُوًا ۖ قَالَ أَعُوذُ بِٱللَّهِ أَنْ أَكُونَ مِنَ ٱلْجَـٰهِلِينَ"],["2:69","قَالُوا۟ ٱدْعُ لَنَا رَبَّكَ يُبَيِّن لَّنَا مَا لَوْنُهَا ۚ قَالَ إِنَّهُۥ يَقُولُ إِنَّهَا بَقَرَةٌ صَفْرَآءُ فَاقِعٌ لَّوْنُهَا تَسُرُّ ٱلنَّـٰظِرِينَ"]],"words":[["بَقَرَة","baqara","cow"],["لَوْن","lawn","colour"],["صَفْرَاء","ṣafrāʾ","yellow (feminine, to match baqara)"],["يُحْيِي","yuḥyī","gives life"]],"notes":[["T","Surah 2 takes its name from this story. It is the longest surah (286 verses) and is Medinan."],["B","The surah itself gives the point: God gives life to the dead (2:73)."],["T","Most commentators join verses 67–71 (the cow) to verses 72–73 (the killing) as one event: the cow was used to bring the murdered man back to say who killed him. The text of 72–73 supports this reading (“strike him with part of it”)."],["T","A familiar lesson is “do not keep asking questions about a clear command”, because the people made it harder for themselves. Commentators draw this moral. The verses do not state it."],["X","The Torah has two heifer rituals (Numbers 19, and Deuteronomy 21:1–9, which concerns an unsolved killing). Readers have long noticed similarities. Muslims and non-Muslim scholars explain them differently."]],"occ":"Not checked.","rev":"AI-written. Not yet checked by a native speaker or scholar."},{"id":"spider","t":"Spider","title":"The spider","src":"In the Quran, as a parable","kind":"p","ref":"Surah 29, al-ʿAnkabūt, verse 41. Meccan by most traditions.","surah":29,"says":["“The example of those who take protectors other than God is like the spider that builds a house. The weakest of houses is the spider’s house, if only they knew.”"],"verses":[["29:41","مَثَلُ ٱلَّذِينَ ٱتَّخَذُوا۟ مِن دُونِ ٱللَّهِ أَوْلِيَآءَ كَمَثَلِ ٱلْعَنكَبُوتِ ٱتَّخَذَتْ بَيْتًا ۖ وَإِنَّ أَوْهَنَ ٱلْبُيُوتِ لَبَيْتُ ٱلْعَنكَبُوتِ ۖ لَوْ كَانُوا۟ يَعْلَمُونَ"]],"words":[["عَنكَبُوت","ʿankabūt","spider"],["أَوْهَن","awhan","weakest, most fragile"],["مَثَل","mathal","example, parable"],["بَيْت","bayt","house (already in your cards)"]],"notes":[["B","Muslims read the parable as a lesson about relying on God alone rather than on other protectors."],["R","The verse says nothing about the Prophet, a cave, Mecca or the Hijra. It is a comparison, not a story. The popular story of a spider weaving a web over a cave is a different thing: see “The cave”."],["T","The surah takes its name from this verse."]],"occ":"Not checked.","rev":"AI-written. Not yet checked by a native speaker or scholar."},{"id":"cave","t":"The cave","title":"The cave on the Hijra, the spider story and the doves","src":"The cave is in the Quran. The spider and doves are later tradition","kind":"t","ref":"Surah 9, at-Tawba, verse 40.","surah":9,"says":["God helped the Prophet when those who disbelieved drove him out, “one of two”, when they were both in the cave. He said to his companion, “Do not grieve; God is with us.” God sent down calm upon him and supported him with forces you did not see."],"adds":"A spider wove a web over the mouth of the cave and doves nested there, so the men searching for the Prophet and Abu Bakr turned away.","verses":[["9:40","إِلَّا تَنصُرُوهُ فَقَدْ نَصَرَهُ ٱللَّهُ إِذْ أَخْرَجَهُ ٱلَّذِينَ كَفَرُوا۟ ثَانِىَ ٱثْنَيْنِ إِذْ هُمَا فِى ٱلْغَارِ إِذْ يَقُولُ لِصَـٰحِبِهِۦ لَا تَحْزَنْ إِنَّ ٱللَّهَ مَعَنَا ۖ فَأَنزَلَ ٱللَّهُ سَكِينَتَهُۥ عَلَيْهِ وَأَيَّدَهُۥ بِجُنُودٍ لَّمْ تَرَوْهَا وَجَعَلَ كَلِمَةَ ٱلَّذِينَ كَفَرُوا۟ ٱلسُّفْلَىٰ ۗ وَكَلِمَةُ ٱللَّهِ هِىَ ٱلْعُلْيَا ۗ وَٱللَّهُ عَزِيزٌ حَكِيمٌ"]],"words":[["غَار","ghār","cave"],["صَاحِب","ṣāḥib","companion"],["لَا تَحْزَنْ","lā taḥzan","do not grieve"]],"notes":[["T","Muslim sources place the cave on the Hijra route out of Mecca (the cave of Thawr) and name the companion as Abu Bakr. The Quran mentions the cave and the companion but does not name him."],["X","The spider and the doves are not in the Quran. Hadith scholars disagree about the narrations. Ibn Ḥajar and Ibn Kathīr are reported (by Islam Q&A) to have classed one chain as acceptable (ḥasan). Others, including al-Albānī and Ibn ʿUthaymīn, said the story is not reliable. One narrator in that chain, Yaʿqūb ibn Ḥumayd, was considered weak by several critics."],["B","Muslims read “forces you did not see” as angels or divine support. Commentators discuss exactly what it refers to."],["C","The spider story is told widely in families and in children’s books. Whether it happened is a separate question from whether it is loved."],["K","The gradings were read in summaries on Sunni Q&A pages and one Shia site, not from the primary chains. A hadith scholar should check this card before it is relied on."]],"occ":"Not checked.","rev":"AI-written. Not yet checked by a native speaker or scholar. This is the card most in need of a scholar’s check."},{"id":"birds","t":"Birds and the pigeon","title":"Birds in the Quran, and the pigeon","src":"Birds are in the Quran. The pigeon is not","kind":"n","ref":"Surah 24, an-Nūr, verse 41, and the verses listed below.","surah":24,"says":["All beings in the heavens and the earth praise God, and so do the birds with wings spread. “Each has known its prayer (ṣalāt) and its glorification (tasbīḥ).”"],"refs":[["17:44","Everything glorifies God, “but you do not understand their way of glorifying”."],["21:79 and 38:19","Birds glorify together with David."],["2:260","Abraham is told to take four birds."],["27:20","Solomon notices the hoopoe is missing."],["3:49","Jesus fashions a clay bird, and it becomes a bird by God’s permission."],["105:3","Birds in flocks, in the elephant story."],["5:31","The crow."],["12:41","Birds in Joseph’s prison story."]],"verses":[["24:41","أَلَمْ تَرَ أَنَّ ٱللَّهَ يُسَبِّحُ لَهُۥ مَن فِى ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ وَٱلطَّيْرُ صَـٰٓفَّـٰتٍ ۖ كُلٌّ قَدْ عَلِمَ صَلَاتَهُۥ وَتَسْبِيحَهُۥ ۗ وَٱللَّهُ عَلِيمٌۢ بِمَا يَفْعَلُونَ"]],"words":[["حَمَام","ḥamām","pigeons, doves (a group word; not in the Quran)"],["طَيْر","ṭayr","birds (as a group)"]],"notes":[["B","Muslims read 24:41 and 17:44 as saying all creation praises God."],["X","What a bird’s “prayer” looks like is not described. Commentators explain it in different ways, and the Arabic can be read as “each has known its prayer” or “God has known each one’s prayer”."],["K","The pigeon (ḥamām) is not mentioned in the Quran. A search of Quran.com for ḥamām, ḥamāma and yamām found no match."],["C","Videos of animals “praying” circulate online. They are not a source for Islamic teaching. The Quran’s own words on birds and praise are the verses above."]],"occ":"Not checked.","rev":"AI-written. Not yet checked by a native speaker or scholar. Dialect words for pigeon vary by place; verify with a speaker."}];

const CONTENT_STATUS=[
 {a:'Stories and sources (Library)',basis:'AI-drafted. The Arabic of the key verses was fetched from Quran.com (Uthmani text) and compared by machine on 15 Dec 2026. English lines, tags and notes were written by an AI. Hadith gradings of the cave narrations were read in summaries on Sunni Q&A pages and one Shia site, not from the primary chains.',review:'Not reviewed by a scholar, native speaker or hadith specialist.',open:'Every tag and note, the claims about what commentators say, and the cave card above all.'},
 {a:'Arabic letters, names, shapes and joining',basis:'AI-drafted from standard descriptions of the Arabic script.',review:'Not reviewed by a qualified Arabic teacher.',open:'Letter-name transliteration choices; the heavy-letter and dialect notes under each letter.'},
 {a:'Sound descriptions (ج ص ق ع ح خ غ)',basis:'AI-drafted. Regional examples were compared with online reference descriptions of dialects.',review:'AI-checked only. Not reviewed by a phonetician or native speaker.',open:'Every dialect example. Ask a speaker of the dialect you want.'},
 {a:'Vocabulary (59 words) and transliteration',basis:'AI-drafted. Mostly Modern Standard Arabic and Islamic or Quranic terms; two cross-dialect items and one Yemeni item are marked verify.',review:'Not reviewed by a native speaker.',open:'Vowel marks, transliteration, and the greeting replies.'},
 {a:'Quran short surahs: text, glosses, transliteration',basis:'The Arabic of all 28 verses was compared by machine with the Quran.com Uthmani text on 12 Dec 2026 and matched. Glosses, transliteration and notes were written by an AI.',review:'Arabic: machine-compared, not read by a qualified reciter or checked against a printed mushaf. Glosses, transliteration and notes: not reviewed.',open:'Word-by-word glosses, assimilation and gemination in the transliteration, the tajwīd notes, and the translation lines.'},
 {a:'Basics and pillars (quizzes)',basis:'AI-drafted from widely taught descriptions.',review:'Not reviewed by a qualified teacher.',open:'Wording of each answer, especially anything attributed to a tradition.'},
 {a:'Sunni and Shia comparison',basis:'AI-drafted; each row is tagged consensus, traditional, disputed, belief or cultural.',review:'Not reviewed by a Sunni or Shia scholar.',open:'Row wording and tags. A scholar from each tradition should check their own side.'},
 {a:'Comparative religion table (Islam, Judaism, Christianity)',basis:'AI-drafted. Christianity columns are limited to the mainstream (Nicene) churches and say so.',review:'Not reviewed by a scholar of any of the three traditions.',open:'Whether each claim is stated fairly in the voice of the tradition it describes.'},
 {a:'Timeline of events',basis:'AI-drafted; two events carry a reference. The 552 Murayghān inscription date and the 1922 and 1924 Ottoman dates were compared with online reference sources.',review:'AI-checked only for those items; the rest is unchecked. Not reviewed by a historian.',open:'Dates, wording and a reference for every event.'},
 {a:'12-month plan, can-do statements and gates',basis:'AI-drafted from a plan supplied by the owner and revised.',review:'Not reviewed by a language teacher. The hour estimates are rough.',open:'Whether the order and pace suit a real beginner and a real heritage learner.'},
 {a:'Dearborn local information',basis:'From public listings at the time of writing.',review:'Not verified in person.',open:'Hours, addresses, phone numbers and who welcomes visitors. Confirm before you go.'},
  {a:'Purpose statement and principles',basis:'Drafted with an AI at the project owner\'s direction.',review:'Not reviewed by a scholar, teacher or native speaker.',open:'The Arabic tagline is left out until a native speaker checks it. Wording about belief and practice should be read by people from more than one tradition.'}
];
const SOURCES=[
 ['Primary and in-translation',[
  ['The Qur\'an (trans. M.A.S. Abdel Haleem, Oxford World\'s Classics)','Primary','Readable, scholarly. Compare with Sahih International (free on quran.com).'],
  ['The Study Quran (ed. S.H. Nasr et al., 2015)','Primary + tafsir','Translation with classical commentary across Sunni, Shia and Sufi traditions.'],
  ['Ibn Isḥāq/Ibn Hishām, Sīrat Rasūl Allāh (trans. A. Guillaume, "The Life of Muhammad")','Primary','Earliest surviving biography. Later and tradition-shaped.'],
  ['Al-Ghazālī, Deliverance from Error (al-Munqidh min al-ḍalāl)','Primary','A search for certainty. Short and readable.'],
  ['Sahih al-Bukhārī / Sahih Muslim (sunnah.com)','Primary','Free, searchable. Use for reading, not for deciding questions by itself.'],
  ['Nahj al-Balāgha (attributed to ʿAlī, compiled by al-Sharīf al-Raḍī)','Primary (Shia)','Sermons and letters; authenticity of attribution is debated among scholars.'],
  ['Rumi, Masnavi (trans. R.A. Nicholson or Jawid Mojaddedi)','Primary (Sufi)','Poetry.']]],
 ['Academic introductions',[
  ['Michael Cook, The Koran: A Very Short Introduction','Academic','Brief and sceptical-leaning.'],
  ['Carl Ernst, How to Read the Qur\'an','Academic','Sympathetic scholarly guide.'],
  ['Fred Donner, Muhammad and the Believers (2010)','Academic','Proposes an early "believers\' movement". Debated.'],
  ['Gabriel Said Reynolds, The Qur\'an and Its Biblical Subtext (2010)','Academic','Direct for your Jesus interest.'],
  ['Marshall Hodgson, The Venture of Islam','Academic','Classic, long history.'],
  ['Wilferd Madelung, The Succession to Muhammad (1997)','Academic','Key study of the Sunni–Shia split.'],
  ['Jonathan A.C. Brown, Hadith: Muhammad\'s Legacy in the Medieval and Modern World','Academic','Written by a convert, argued with academic method. Read critics too.'],
  ['Wael Hallaq, An Introduction to Islamic Law','Academic','Sharia vs fiqh.'],
  ['Moojan Momen, An Introduction to Shi\'i Islam','Academic','Standard introduction.'],
  ['Annemarie Schimmel, Mystical Dimensions of Islam','Academic','Sufism.']]],
 ['Muslim voices and critics',[
  ['Fazlur Rahman, Islam','Muslim scholar','Modernist, historically attentive.'],
  ['Seyyed Hossein Nasr, The Heart of Islam','Muslim scholar','Traditionalist and Sufi-leaning.'],
  ['Khaled Abou El Fadl, Speaking in God\'s Name','Muslim scholar','On authority and interpretation.'],
  ['Patricia Crone and Michael Cook, Hagarism (1977)','Revisionist','Radical thesis largely not accepted, still historically important. Read with caution.'],
  ['Popular works (for example Karen Armstrong, Reza Aslan)','Popular','Readable. They simplify and have been criticized by specialists. Verify against academic sources.']]],
 ['Arabic learning',[
  ['Alif Baa (Georgetown University Press)','Textbook (paid)','Common first-year approach, teaches script and sound together.'],
  ['Madinah Arabic Reader and Course (Islamic University of Madinah)','Textbook (free PDFs)','Aimed at classical and Quranic Arabic. Check the current source for downloads.'],
  ['Quran.com, corpus.quran.com','Free web','Word-by-word translation, recitations, morphology.'],
  ['Yemeni dialect','Scarce','Few dedicated materials exist. Use native speakers, recorded conversations and a short phrasebook you build with them.'],
  ['Tutors (online platforms or local)','Paid','The best way to get pronunciation feedback. Prices vary. Ask for a trial lesson.']]],
 ['Methods evidence',[
  ['Cepeda et al. 2006, "Distributed practice in verbal recall tasks", Psychological Bulletin','Research','Spacing improves retention.'],
  ['Roediger and Karpicke 2006, Psychological Science','Research','Testing yourself beats rereading.'],
  ['Dunlosky et al. 2013, Psychological Science in the Public Interest','Research review','Ranks study techniques. Practice testing and spacing rank high.'],
  ['Paul Nation, Learning Vocabulary in Another Language; the "four strands"','Research','Balance input, output, language-focused study and fluency practice.'],
  ['U.S. Foreign Service Institute language difficulty ratings','Government','Arabic in Category IV, about 2,200 class hours.'],
  ['Logan, Lively and Pisoni 1991','Research','Hearing many speakers helps learners discriminate hard sounds.']]]
];

/* ---------- Your texts (added by the learner; stored only in this browser) ---------- */
const TEXTS=[];

/* ---------- Questions for a native speaker (optional, asked kindly) ---------- */
const ASK=[
 {id:'a1',tier:'Start here',q:'Could you send me a short voice note each week, slowly, saying 5 phrases you use all the time?',why:'Pronunciation is the one thing no app or AI can give you. Recordings let you replay and shadow them.'},
 {id:'a2',tier:'Start here',q:'Which words or phrases should I learn first so I can talk with you?',why:'Frequency decides what to learn. A speaker\'s answer beats any textbook word list.'},
 {id:'a3',tier:'Start here',q:'How do you say these in your own speech: "he said", "what", "why", "I want", "not"?',why:'These five words show the most obvious differences from Modern Standard Arabic.'},
 {id:'a4',tier:'Start here',q:'When I get a word or spelling wrong in a text, would you correct me?',why:'Corrections from people who care are the fastest feedback. Ask what style of correction they prefer.'},
 {id:'b1',tier:'If they enjoy it',q:'Could you read some of my saved texts aloud and tell me which words are dialect and which are just texting?',why:'Settles the Unsure items in your texts.'},
 {id:'b2',tier:'If they enjoy it',q:'What does Ramadan look like in your home? Could I join an iftar sometime?',why:'Lived practice makes the study real. Accept any answer, including "not this year".'},
 {id:'b3',tier:'If they enjoy it',q:'Is there a book, a video, or a person you would suggest for me?',why:'People who know you often know what will fit you.'},
 {id:'c1',tier:'Optional and sensitive',q:'Would you mind telling me how you practice your faith day to day? There is no need to if you would rather not.',why:'One person\'s practice is not "Islam", and it is not an official ruling. It can still be a valuable view. Never press.'}
];

/* ---------- Heritage learner notes ---------- */
const HERITAGE_NOTES=[
 'You already have the hardest part: the sounds and the vocabulary. Open Ilm focuses on what is missing, reading and writing the script.',
 'Spell what you already say. Pick a word you use at home, say it aloud, then write it letter by letter in the Alphabet lab.',
 'Your family\'s dialect is your spoken base. Modern Standard Arabic is the written standard, so what you read will not always match how people talk. Both are real Arabic.',
 'If your teacher speaks a different dialect from your family (for example Egyptian), that is fine. Use the script and Modern Standard Arabic here as the shared base, and tell your teacher what you are practising.',
 'Try texting short messages to family in Arabic letters, not English letters, and ask them to correct you.'
];
