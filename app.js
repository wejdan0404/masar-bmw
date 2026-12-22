(() => {
'use strict';
const COURSE=window.MasarCourse||JSON.parse(document.getElementById('course-data').textContent);
const lessons=COURSE.lessons, weeks=COURSE.weeks, questions=COURSE.questions, sourceById=Object.fromEntries(COURSE.sources.map(s=>[s.id,s]));
const baseKey='masar-driving-v1';
let state={done:[],answers:{},notes:{},bookmarks:[],history:[],lastOpened:1,visited:[],readingPositions:{},videoNotes:{},videoWatched:{},sourceNotes:{},reviewAnswers:{},practiceChecks:{},signPractice:{},activityNotes:{},activityChecks:{},reviewHistory:{},mockSession:null,mockHistory:[],uiPrefs:{focus:false}};
try { const saved=JSON.parse(localStorage.getItem(baseKey)||'null'); if(saved && typeof saved==='object') state={...state,...saved}; } catch(e){console.warn('Local data unavailable',e)}
function activeTheme(){return state.uiPrefs&&state.uiPrefs.theme==='light'?'light':'dark'}
function applyTheme(){
 const mode=activeTheme();
 if(document.documentElement?.dataset)document.documentElement.dataset.theme=mode;
 const meta=document.querySelector?.('meta[name="theme-color"]');
 if(meta)meta.setAttribute('content',mode==='dark'?'#0d0d0d':'#f7f7f7');
}
applyTheme();
let session=null, filterText='', catalogFilter='all', flashFlips=new Set(), visualStages={}, tickInterval=null, mobileOpen=false;
let savedMirrorPresent=false;try{savedMirrorPresent=localStorage.getItem(baseKey)!==null}catch(e){console.warn('Storage unavailable',e)}
let databaseReady=false, dirtyBeforeReady=false, databaseStatus='جارٍ تجهيز قاعدة البيانات';
let displayedRoute='', scrollWriteTimer=null, restoringScroll=false, pendingLessonTarget=null;
const APP=document.getElementById('app');
const UI=window.MasarUI;
const ESC=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=x=>String(x).padStart(2,'0');
const icon=(name)=>{const paths={
 home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
 layers:'<path d="m12 2 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
 quiz:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
 cards:'<rect x="3" y="6" width="15" height="15" rx="2"/><path d="M7 3h13a2 2 0 0 1 2 2v12"/>',
 note:'<path d="M16 4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/><path d="m8 12 8-8 3 3-8 8-4 1z"/>',
 link:'<path d="m10 13 4-4"/><path d="M11 6H7a5 5 0 0 0 0 10h3M13 18h4a5 5 0 0 0 0-10h-3"/>',
 setting:'<circle cx="12" cy="12" r="3"/><path d="m19 13.5 2-1.5-2-1.5-.5-2 1-2.3-2.7-1.8-2 1-2-.5L12 2l-1.7 2.9-2 .5-2-1-2.7 1.8 1 2.3-.5 2-2 1.5 2 1.5.5 2-1 2.3 2.7 1.8 2-1 2 .5L12 22l1.7-2.9 2-.5 2 1 2.7-1.8-1-2.3z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 left:'<path d="m9 18 6-6-6-6"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 close:'<path d="M5 5l14 14M19 5 5 19"/>',
 download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
 play:'<path d="m8 5 11 7-11 7z"/>',
 pause:'<path d="M8 5v14M16 5v14"/>',
 reset:'<path d="M3 12a9 9 0 1 0 3-7M3 4v5h5"/>',
 star:'<path d="m12 2 3.1 6.5 7.1 1-5.1 5 1.2 7.1L12 18.2l-6.3 3.4 1.2-7.1-5.1-5 7.1-1z"/>',
 road:'<path d="m8 3-4 18M16 3l4 18M12 3v3m0 4v4m0 4v3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
 trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4M12 14v5M8 21h8"/>',
 alert:'<path d="m12 2 10 18H2zM12 9v4m0 4h.01"/>'};return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.book}</svg>`};
const linkTo=(url,label,klass='')=>`<a href="${url}" class="${klass}">${label}</a>`;
const completed=()=>new Set(state.done.filter(n=>Number.isInteger(n)&&n>=1&&n<=48));
const isDone=n=>state.done.includes(n);
const save=()=>{
  try{localStorage.setItem(baseKey,JSON.stringify(state))}catch(e){console.warn('Local mirror unavailable',e)}
  if(databaseReady){window.MasarDB.saveUser(state).catch(e=>{console.warn('IndexedDB write failed',e); databaseStatus='تعذّر الحفظ في قاعدة البيانات';});}
  else dirtyBeforeReady=true;
};
const route=()=>{let v=decodeURI(location.hash.slice(1));return v.startsWith('/')?v:'/home'};
const weekForLesson=n=>Math.ceil(n/3);
const getLesson=n=>lessons[n-1];
const getQuestion=n=>questions[n-1];
const questionReferenceNote=n=>{
 const lessonId='LES-'+String(n).padStart(3,'0');
 const map=(COURSE.lesson_reading_map||[]).find(x=>x.lesson_id===lessonId);
 const ref=map?.resources?.[0];
 if(!ref)return '';
 const page=ref.printed_page_start||ref.pdf_page_start;
 return '<small class="feedback-source">مرجع للمراجعة: '+ESC(ref.source_title||'مرجع الدرس')+(page?' · ص '+page:'')+'<span> · ربط موضوعي للدرس، وليس اعتمادًا رسميًا للسؤال.</span></small>';
};
const questionReferenceByQuestion=q=>questionReferenceNote(Number(String(q?.lesson_id||'').split('-').pop()));
const weeklyDone=w=>lessons.filter(l=>l.week===w&&isDone(l.order)).length;
const progress=()=>Math.round(completed().size/48*100);
const nextLesson=()=>lessons.find(l=>!isDone(l.order))||lessons[47];
const resumeLesson=()=>Number.isInteger(state.lastOpened)&&state.lastOpened>=1&&state.lastOpened<=48&&(state.visited||[]).includes(state.lastOpened)?getLesson(state.lastOpened):null;
const navSections=[
 {title:'ابدئي من هنا',icon:'home',links:[['/home','home','الرئيسية'],['/study-guide','book','كيف أذاكر؟']]},
 {title:'تعلمي النظري',icon:'layers',links:[['/weeks','layers','الخطة الدراسية'],['/traffic-signs','road','إشارات المرور']]},
 {title:'شاهدي وتدرّبي',icon:'road',links:[['/videos','play','مقاطع القيادة'],['/visuals','layers','الرسوم التفاعلية'],['/practice-checklist','cards','المهارات العملية']]},
 {title:'الاختبارات والتطبيق',icon:'quiz',links:[['/quiz','quiz','اختبارات الدروس'],['/practice-quiz','quiz','أسئلة التجميعات'],['/paper-practice','cards','الاختبار الورقي'],['/mock-exam','quiz','محاكاة النظري']]},
 {title:'راجعي وثبّتي',icon:'book',links:[['/review','book','مراجعتي الذكية'],['/cards','cards','بطاقات المراجعة'],['/notes','note','دفتر الملاحظات']]},
 {title:'مكتبتي وإعداداتي',icon:'link',links:[['/sources','link','المصادر والملفات'],['/settings','setting','الإعدادات']]}
];
const navData=navSections.flatMap(section=>section.links);
const lessonTone=n=>isDone(n)?'done':'';
function sidebar(){
 const path=route();
 const sections=navSections.map(section=>{
  const current=section.links.some(([href])=>path===href||(href==='/weeks'&&(path.startsWith('/week/')||path.startsWith('/lesson/'))));
  return '<details class="sidebar-nav-group"'+(current?' open':'')+'><summary class="sidebar-group-title">'+icon(section.icon)+'<span>'+ESC(section.title)+'</span><span class="nav-section-chevron" aria-hidden="true">'+UI.icon('down',15)+'</span></summary><div class="sidebar-group-links">'+section.links.map(([href,ic,title])=>'<a href="#'+href+'" class="'+(path===href||(href==='/weeks'&&(path.startsWith('/week/')||path.startsWith('/lesson/')))?'active':'')+'" '+(path===href?'aria-current="page"':'')+'>'+icon(ic)+'<span>'+ESC(title)+'</span>'+(href==='/weeks'?'<span class="tag">16</span>':'')+'</a>').join('')+'</div></details>';
 }).join('');
 return '<aside class="sidebar '+(mobileOpen?'open':'')+'" id="sidebar" aria-label="التنقل الرئيسي"><a href="#/home" class="logo" aria-label="مِسار الرئيسية"><span class="logo-icon">م</span><span><strong>مِسار<span style="color:var(--bmw-accent)">.</span></strong><small>تعلّم القيادة خطوة بخطوة</small></span></a><nav class="nav sidebar-section-nav" aria-label="أقسام مِسار">'+sections+'</nav><div class="sidebar-bottom"><div class="m-progress"><div class="m-row"><span>تقدّم المنهج</span><strong>'+progress()+'%</strong></div>'+UI.cells(lessonTone,completed().size+' من 48 درسًا مكتملًا','m-cells-sm')+'<small>'+completed().size+' من 48 درسًا</small></div></div></aside>';
}
function reviewDueCount(){
 const now=Date.now();
 return Object.values(state.reviewHistory||{}).filter(x=>!x.lastCorrect||new Date(x.nextDueAt||0).getTime()<=now).length;
}
function topbar(title){
 const focus=!!state.uiPrefs?.focus,due=reviewDueCount();
 return `<header class="topbar automotive-topbar"><div class="top-actions"><button type="button" class="chip menu-btn" data-action="menu" aria-label="فتح القائمة">${icon('menu')}</button><div class="crumb"><span class="crumb-home">مِسار</span><span class="crumb-slash">/</span><strong>${ESC(title)}</strong></div></div><div class="top-actions topbar-tools">${due?`<a class="topbar-review-pill" href="#/review" aria-label="${due} عناصر مراجعة مستحقة"><span class="signal-dot"></span><b>${due}</b><span>مراجعة</span></a>`:''}<button type="button" class="chip focus-toggle ${focus?'is-active':''}" data-action="focus-mode" aria-pressed="${focus}" aria-label="${focus?'إنهاء وضع التركيز':'تفعيل وضع التركيز'}">${icon(focus?'close':'book')}<span>${focus?'إنهاء التركيز':'وضع التركيز'}</span></button><button type="button" class="theme-toggle" data-action="theme-toggle" aria-label="${activeTheme()==='dark'?'تفعيل الوضع الفاتح':'تفعيل الوضع الداكن'}" aria-pressed="${activeTheme()==='dark'}"><span class="theme-symbol" aria-hidden="true">${UI.icon(activeTheme()==='dark'?'sun':'moon')}</span><strong>${activeTheme()==='dark'?'فاتح':'داكن'}</strong></button><button type="button" class="chip studio-search-trigger" data-action="studio-search" aria-label="البحث في جميع دروس مِسار">${icon('search')}<span>بحث شامل</span></button></div></header>`
}
function mobileDock(){
 const path=route();
 const items=[['/home','home','الرئيسية'],['/weeks','layers','الخطة'],['/review','reset','مراجعتي'],['/traffic-signs','road','الإشارات'],['/quiz','quiz','اختبار']];
 return '<nav class="mobile-dock" aria-label="تنقل سريع">'+items.map(([href,ic,label])=>'<a href="#'+href+'" class="'+(path===href||(href==='/weeks'&&(path.startsWith('/week/')||path.startsWith('/lesson/')))?'active':'')+'" '+(path===href?'aria-current="page"':'')+'>'+icon(ic)+'<span>'+ESC(label)+'</span></a>').join('')+'</nav>';
}
function footerNote(){return `<div class="m-note" role="note">${UI.icon('warn',19)}<p>محتوى مذاكرة شخصي، وليس مرجعًا نظاميًا معتمدًا ولا بديلًا عن مدرسة قيادة مرخّصة. تفاصيل التعليمات تُراجع لدى المرور والمدرسة، وأزرار هوندا حسب سنة وفئة السيارة.</p></div>`}
/* The weekly rhythm is a suggestion shown under its day, not a separate card. */
const studyRhythm={6:'فهم أساسي',2:'شرح + مثال',4:'تطبيق قصير',5:'مراجعة'};
const lessonHasVisual=l=>(COURSE.learning_visuals||[]).some(x=>(x.lesson_ids||[]).includes(l.id));
const lessonVideos=l=>(COURSE.media_resources||[]).filter(x=>x.kind==='youtube_video'&&(x.lesson_ids||[]).includes(l.id));
function studyStars(){
 const today=new Date(),dates=state.studyStars||{};
 const days=Array.from({length:7},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-(6-i));const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');return {day:d.toLocaleDateString('ar-SA',{weekday:'long'}),hint:studyRhythm[d.getDay()]||'',earned:!!dates[key],today:i===6}});
 const earned=days.filter(x=>x.earned).length;
 return '<section class="m-pan m-stars" aria-labelledby="stars-title"><div class="m-row m-head-row"><div class="m-title-line"><h2 id="stars-title">كل يوم له نجمته</h2><span class="m-mu">'+earned+' من 7 نجوم</span></div><button class="m-btn" type="button" data-action="study-star">'+(days[6].earned?'إلغاء نجمة اليوم':'خلصت مذاكرتي اليوم'+UI.icon('check'))+'</button></div><ol class="m-star-days">'+days.map(x=>'<li class="m-star-day '+(x.earned?'earned ':'')+(x.today?'today':'')+'"><span class="m-star" role="img" aria-label="'+(x.earned?'نجمة مكتسبة':'بدون نجمة')+'"></span><b>'+ESC(x.day.replace(/^يوم /,''))+'</b><small>'+ESC(x.hint)+'</small></li>').join('')+'</ol><p class="m-mu m-sm m-star-hint">الأيام اللي تحتها كلمة أيام مقترحة. أي يوم يناسبك تمام، وما تخسرين نجومك لو ارتحتي.</p></section>';
}
function studyRoute(lesson){
 const video=lessonVideos(lesson).length>0,illustrated=lessonHasVisual(lesson);
 const q=(COURSE.questions||[]).find(x=>x.lesson_id===lesson.id);
 const note=!!String(state.notes?.[lesson.order]||'').trim(),answered=!!q&&Number.isInteger(state.answers[q.id]);
 const read=!!state.studyRead?.[lesson.id],marks=[read,note,answered],done=marks.filter(Boolean).length;
 const steps=[
  ['book','افهمي الدرس','اقرئي الشرح','reading',read],
  ['roadbit','شاهدي وتخيّلي',video?'مقطع مرتبط بالدرس':illustrated?'رسم تفاعلي للموقف':'ما فيه مقطع لهذا الدرس بعد',illustrated?'visual-learning':'lesson-videos',false],
  ['note','اكتبي ملخصك','ثلاث نقاط وسؤال','notes',note],
  ['qsign','اختبري فهمك','سؤال وتفسيره','practice',answered]
 ];
 return '<section class="m-pan m-route" aria-labelledby="route-title"><div class="m-row m-head-row"><h2 id="route-title">ابدئي من هنا، خطوة بخطوة</h2><span class="m-pips"><span aria-hidden="true">'+marks.map((_,i)=>'<i class="'+(i<done?'on':'')+'"></i>').join('')+'</span>أنجزتِ '+done+' من 3</span></div><ol class="m-steps">'+steps.map(([o,title,text,target,complete])=>'<li><a class="m-step '+(complete?'is-complete':'')+'" href="#/lesson/'+lesson.order+'" data-lesson-target="'+target+'">'+UI.obj(o)+'<span class="m-step-text"><b>'+title+(complete?'<span class="m-done">'+UI.icon('check',14)+'<span class="m-hide">تم</span></span>':'')+'</b><small>'+text+'</small></span><span class="m-go">'+UI.icon('next',17)+'</span></a></li>').join('')+'</ol><div class="m-acts"><a href="#/lesson/'+lesson.order+'" class="m-btn">افتحي مساحة الدرس'+UI.icon('go')+'</a><a href="#/study-guide" class="m-link">كيف أذاكر؟</a></div></section>';
}
function adaptiveStudyPlan(lesson){
 const now=Date.now(),history=Object.values(state.reviewHistory||{});
 const due=history.filter(x=>!x.lastCorrect||new Date(x.nextDueAt||0).getTime()<=now).length;
 const wrong=questions.filter(q=>Number.isInteger(state.answers[q.id])&&state.answers[q.id]!==q.correct_option_index).length;
 const signs=(COURSE.sign_library||[]).filter(s=>{const x=state.signPractice?.[s.id]||{};return !((x.meaningCorrect||0)>=1&&(x.actionCorrect||0)>=1)}).length;
 const unwatched=(COURSE.media_resources||[]).filter(x=>x.kind==='youtube_video'&&/^[\w-]{11}$/.test(x.youtube_id||'')&&!state.videoWatched?.[x.id]).length;
 const tasks=[];
 if(due)tasks.push(['cards','راجعي المستحق الآن',UI.plural(due,'سؤال واحد حان وقته','سؤالان حان وقتهما','أسئلة حان وقتها','سؤالًا حان وقته'),'8 إلى 10 دقائق','#/review']);
 else tasks.push(['signs','ثبتي إشارات الطريق',signs?UI.plural(signs,'لوحة واحدة تنتظرك','لوحتان تنتظرانك','لوحات تنتظرك','لوحة تنتظرك'):'كل اللوحات تدربتِ عليها','6 إلى 8 دقائق','#/traffic-signs']);
 tasks.push([UI.lessonObject(lesson.order),'كمّلي الدرس '+lesson.order,lesson.title,(lesson.estimated_minutes||15)+' دقيقة','#/lesson/'+lesson.order]);
 if(wrong)tasks.push(['light','صححي خطأ قديم',UI.plural(wrong,'سؤال واحد جوابه خطأ','سؤالان جوابهما خطأ','أسئلة جوابها خطأ','سؤالًا جوابه خطأ'),'5 إلى 7 دقائق','#/quiz']);
 else if(unwatched)tasks.push(['screen','شاهدي ثم اكتبي ملاحظة',UI.plural(unwatched,'مقطع واحد ما شاهدتيه','مقطعان ما شاهدتيهما','مقاطع ما شاهدتيها','مقطعًا ما شاهدتيه'),'5 إلى 8 دقائق','#/videos']);
 else tasks.push(['cards','استرجاع سريع','جاوبي قبل ما تقلبين البطاقة','5 دقائق','#/cards']);
 return '<section class="m-sec" aria-labelledby="plan-title"><div class="m-head"><div><h2 id="plan-title">وش تذاكرين الآن؟</h2><p>مرتّبة لك من إجاباتك.</p></div><a class="m-link" href="#/review">ليش ظهر لي هذا؟</a></div><div class="m-tasks">'+tasks.map(([o,title,text,time,href])=>'<a href="'+href+'" class="m-pan m-task">'+UI.obj(o)+'<span class="m-task-text"><b>'+ESC(title)+'</b><span class="m-mu">'+ESC(text)+'</span><small>'+time+'</small></span><span class="m-go">'+UI.icon('go',19)+'</span></a>').join('')+'</div></section>';
}
function weekRoad(week,current){
 const list=lessons.filter(l=>l.week===week);
 return '<div class="m-road"><picture><source media="(max-width:700px)" srcset="./assets/ui/week-phone.webp"><img src="./assets/ui/week.webp" width="2000" height="560" alt=""></picture>'+list.map((l,i)=>'<a class="m-plate m-plate-'+(i+1)+'" href="#/lesson/'+l.order+'" tabindex="-1" aria-hidden="true">'+(isDone(l.order)?UI.icon('check',26):l.order)+'</a>').join('')+'</div><ol class="m-stops">'+list.map(l=>'<li><a href="#/lesson/'+l.order+'" class="m-stop '+(isDone(l.order)?'complete ':'')+(l.order===current?'current':'')+'"><span class="m-num" aria-hidden="true">'+(isDone(l.order)?UI.icon('check'):l.order)+'</span><span><b><span class="m-hide">الدرس '+l.order+': </span>'+ESC(l.title)+'</b><small>'+(isDone(l.order)?'مكتمل':l.estimated_minutes+' دقيقة تقريبًا')+'</small></span><span class="m-go">'+UI.icon('next',17)+'</span></a></li>').join('')+'</ol>';
}
function home(){
 const resume=resumeLesson(),next=nextLesson(),n=resume||next,week=n.week,done=completed().size;
 const tone=i=>isDone(i)?'done':weekForLesson(i)===week?'now':'';
 const practice=[['cards','بطاقات التذكّر','اقلبي البطاقة وتذكّري الجواب','#/cards'],['light','اختبار المواقف','سؤال، قرار، وسببه','#/quiz'],['wheel','افهمي سيارتك','قبل أي انطلاقة','#/lesson/1']];
 return `<section class="m-hero" aria-labelledby="hero-title">
  <picture><source media="(max-width:700px)" srcset="./assets/ui/hero-phone.webp"><img class="hero-car-image" src="./assets/ui/hero.webp" width="1674" height="768" alt="" fetchpriority="high"></picture>
  <div class="m-hero-copy"><p class="m-hero-kick">مِسار · تعلّم القيادة</p><h1 id="hero-title">مسارك لتعلّم القيادة <span>من الصفر.</span></h1><p class="m-hero-sub">من معرفة السيارة إلى قراءة الطريق واتخاذ القرار.</p></div>
  <div class="m-hero-go"><div class="m-hero-stop"><span class="m-hero-num" aria-hidden="true">${n.order}</span><span><small>${resume?'وقفتي عند الدرس':'درسك الجاي: الدرس'} <span class="m-hide">${n.order}</span></small><b>${ESC(n.title)}</b></span></div>
  <div class="m-hero-acts"><a class="m-btn m-pri" href="#/lesson/${n.order}">${resume?'ارجعي لآخر درس':done?'واصلي التعلم':'ابدئي أول درس'}${UI.icon('go')}</a>${resume&&next.order!==resume.order?`<a class="m-link" href="#/lesson/${next.order}">الدرس التالي غير المكتمل</a>`:`<a class="m-link" href="#/weeks">استكشفي الخطة</a>`}</div></div>
 </section>
 ${studyRoute(n)}${studyStars()}${adaptiveStudyPlan(n)}
 <section class="m-sec" aria-labelledby="week-title"><div class="m-head"><div><h2 id="week-title">مشوارك الحالي</h2><p>خطوة واحدة اليوم كفاية.</p></div><a class="m-link" href="#/weeks">كل الأسابيع</a></div>
 <div class="m-pan m-week"><div class="m-row m-week-top"><div><h3>الأسبوع ${week}: ${ESC(weeks[week-1]?.title||'')}</h3><p class="m-mu m-sm">${weeklyDone(week)} من 3 دروس</p></div><div class="m-acts"><a href="#/week/${week}" class="m-btn m-small">تفاصيل الأسبوع</a><a href="#/quiz" class="m-btn m-small">اختبريني</a></div></div>
 ${weekRoad(week,n.order)}
 <div class="m-tally"><p><span><b>${done}</b> من 48 درسًا</span><span><b>16</b> أسبوعًا</span><span><b>${questions.length+(COURSE.review_questions||[]).length}</b> سؤالًا بتفسير</span></p>${UI.cells(tone,done+' من 48 درسًا مكتملًا، وأنتِ في الأسبوع '+week)}</div></div></section>
 <section class="m-sec" aria-labelledby="practice-title"><div class="m-head"><h2 id="practice-title">تعلّمي، ثم اختبري نفسك</h2></div><div class="m-tasks m-practice">${practice.map(([o,t,d,h])=>`<a href="${h}" class="m-pan m-task">${UI.obj(o)}<span class="m-task-text"><b>${t}</b><span class="m-mu">${d}</span></span><span class="m-go">${UI.icon('next',17)}</span></a>`).join('')}</div></section>${footerNote()}`
}
function weekCard(w){const finished=weeklyDone(w.number),percent=Math.round(finished/3*100);return `<article class="week-card card-premium-interactive ${finished===3?'week-complete':''}" data-week="${w.number}"><div class="week-card-head"><span class="week-number"><i class="week-index">${p2(w.number)}</i> / 16 WEEKS</span><span class="chip tiny ${finished===3?'success':'blue'}">${finished===3?'مكتمل':`${finished} من 3`}</span></div><h3>${ESC(w.title)}</h3><p>3 دروس قصيرة · مراجعة نهاية الأسبوع</p><div class="microbar" role="progressbar" aria-valuenow="${finished}" aria-valuemin="0" aria-valuemax="3" aria-label="تقدم الأسبوع ${w.number}"><span style="width:${percent}%"></span></div><div class="week-list">${w.lesson_ids.map(id=>{const l=lessons.find(x=>x.id===id);return `<a href="#/lesson/${l.order}"><i class="dot ${isDone(l.order)?'done':''}"></i> ${ESC(l.title)}</a>`}).join('')}</div><footer><span class="skeleton">${percent}% من الأسبوع</span><a href="#/week/${w.number}" class="inline-link">افتحي الأسبوع ${icon('arrow')}</a></footer></article>`}
function weeksPage(){return `<h1 class="page-title">خريطة مشوارك</h1><p class="sub">16 أسبوعًا، كل أسبوع فيه 3 دروس متدرجة. اختاري اللي يناسبك، وتابعي تقدمك بدون ضغط.</p><div class="catalog-toolbar"><label class="search">${icon('search')}<input id="catalog-search" placeholder="ابحثي عن دوار، ركن، إشارات..." aria-label="البحث عن درس أو موضوع" value="${ESC(filterText)}"></label><div class="catalog-filter" role="group" aria-label="تصفية الأسابيع">${[['all','الكل'],['current','قيد الدراسة'],['completed','المكتملة']].map(([id,t])=>`<button type="button" data-action="filter-weeks" data-filter="${id}" class="filter-pill ${catalogFilter===id?'selected':''}" aria-pressed="${catalogFilter===id}">${t}</button>`).join('')}</div></div><div class="catalog-progress-caption"><span>خريطة الإنجاز</span><strong>${completed().size} من 48 درسًا</strong></div><div class="catalog-track"><i style="width:${progress()}%"></i></div><div id="week-catalog">${weeksGrid()}</div>${footerNote()}`}
function weeksGrid(){const q=filterText.trim();const matched=weeks.filter(w=>{const finished=weeklyDone(w.number);const matchFilter=catalogFilter==='all'||(catalogFilter==='completed'?finished===3:finished>0&&finished<3);return matchFilter&&(!q||`${w.number} ${w.title} ${w.lesson_ids.map(id=>lessons.find(x=>x.id===id).title).join(' ')}`.includes(q))});return matched.length?'<div class="learning-phases">'+[
 {title:'01 · التأسيس وفهم السيارة',sub:'المقعد والمرايا، الطريق، الإشارات والأولوية',from:1,to:4},
 {title:'02 · قواعد الطريق واتخاذ القرار',sub:'المسارات والتقاطعات والدوارات والتجاوز',from:5,to:8},
 {title:'03 · السلامة ومهارات المركبة',sub:'السرعة والمخاطر والمواقف والرجوع',from:9,to:12},
 {title:'04 · ظروف القيادة والاستعداد للرخصة',sub:'الطقس والطوارئ والمراجعة والاختبارات',from:13,to:16}
].map(section=>{
 const matchedWeeks=matched.filter(w=>w.number>=section.from&&w.number<=section.to);
 return matchedWeeks.length?'<section class="learning-phase"><div class="phase-heading"><h2>'+section.title+'</h2><p>'+section.sub+'</p></div><div class="week-grid">'+matchedWeeks.map(weekCard).join('')+'</div></section>':'';
}).join('')+'</div>':`<div class="empty"><h3>ما فيه أسابيع هنا حاليًا</h3><p>جربي تغيير الفلتر أو كلمة البحث.</p><button class="btn btn-muted" type="button" data-action="filter-weeks" data-filter="all">عرض كل الأسابيع</button></div>`}
function weekPage(n){const w=weeks[n-1];if(!w)return notFound();return `<div class="crumbs"><a href="#/weeks">الخطة الدراسية</a> / الأسبوع ${n}</div><div class="week-hero"><div><h1>${ESC(w.title)}</h1><p>خطة الأسبوع: السبت والثلاثاء والخميس للدروس، والجمعة للمراجعة. الترتيب مقترح وقابل للتغيير.</p></div><span class="rounded-num" style="background:#405969;color:white;border-color:#547082">${weeklyDone(n)} / 3 مكتمل</span></div><div class="section-head"><div><h2>دروس هذا الأسبوع</h2><p>اضغطي أي درس لبدء القراءة والحل وحفظ التقدم.</p></div></div><div class="card">${lessons.filter(l=>l.week===n).map(l=>`<a href="#/lesson/${l.order}" class="lesson-row ${isDone(l.order)?'done':''}"><span class="lesson-no">${isDone(l.order)?icon('check'):p2(l.order)}</span><span class="lesson-info"><b>${ESC(l.title)}</b><small>الهدف: ${ESC(l.study_content.goal)}</small></span><span class="lesson-arrow">${icon('left')}</span></a>`).join('')}</div><div class="section-head"><div><h2>مراجعة الأسبوع</h2><p>ثلاثة أسئلة قصيرة مخصصة لهذه المجموعة.</p></div></div><section class="callout"><h3>تأكدي إن المعلومات ثبتت</h3><p>راجعي المواقف بدل الحفظ السريع. النتيجة خاصة بالتدريب وليست درجة نجاح رسمية.</p><button type="button" class="btn btn-primary" data-action="start-quiz" data-week="${n}">اختبار الأسبوع ${icon('arrow')}</button></section>${footerNote()}`}
function verificationSourceLabel(url){
 if(/laws\.boe\.gov\.sa/.test(url))return 'نظام المرور — هيئة الخبراء';
 if(/moi\.gov\.sa/.test(url))return 'وزارة الداخلية / المرور';
 if(/absher\.sa/.test(url))return 'أبشر — خدمة إصدار الرخصة';
 if(/srca\.org\.sa/.test(url))return 'هيئة الهلال الأحمر السعودي';
 if(/qu\.edu\.sa/.test(url))return 'مدرسة جامعة القصيم لتعليم القيادة';
 return 'المصدر الداعم';
}
function lessonVerificationChip(l){
 const level=l.verification_level||'pending';
 if(level==='official_current_support')return '<span class="chip tiny success verification-chip" title="تمت مراجعة الادعاء المحدد بمصدر رسمي سعودي حالي">موثق رسميًا في نطاق محدد</span>';
 if(level==='school_primary_support')return '<span class="chip tiny blue verification-chip" title="المعلومة منشورة من مدرسة قيادة سعودية محددة وقد لا تنطبق على جميع المدارس">خاص بمدرسة موثقة</span>';
 if(level==='training_reference_support')return '<span class="chip tiny verification-chip">مدعوم بمرجع تدريبي</span>';
 return '<span class="chip tiny red verification-chip" title="يحتاج تدقيقًا إضافيًا قبل اعتباره محتوى نهائيًا">قيد التدقيق</span>';
}
function lessonVerificationPanel(l){
 const urls=Array.isArray(l.verification_urls)?l.verification_urls:[];
 const links=urls.map((url,i)=>'<a class="verification-source-link" href="'+ESC(url)+'" target="_blank" rel="noopener noreferrer">↗ '+ESC(verificationSourceLabel(url))+'</a>').join('');
 const level=l.verification_level||'pending';
 const heading=level==='official_current_support'?'تم التحقق من هذا الجزء':'حالة التحقق';
 const body=l.verification_scope||l.verification_status||'الدرس ما زال ضمن التدقيق التحريري.';
 const date=l.verification_checked_on?'آخر مراجعة: '+ESC(l.verification_checked_on):'';
 return '<div class="lesson-verification '+ESC(level)+'"><div class="lesson-verification-head">'+lessonVerificationChip(l)+'<small>'+date+'</small></div><strong>'+heading+'</strong><p>'+ESC(body)+'</p>'+(links?'<div class="verification-links">'+links+'</div>':'')+'<small class="verification-caveat">حالة الثقة تخص الادعاء المحدد أعلاه، ولا تعني أن الدرس أو السؤال اختبار رسمي معتمد.</small></div>';
}
function sourcesBlock(l){let arr=(l.source_ids_suggested||[]).map(s=>sourceById[s]).filter(Boolean);return arr.map(s=>`<a href="${ESC(s.url)}" class="source-link" target="_blank" rel="noopener noreferrer">↗ ${ESC(s.name)}</a>`).join('')+`<p style="font-size:13px;margin-top:8px">المراجع للاستزادة والتدقيق، وليست إثباتًا لاعتماد كل عبارة في الملخص.</p>`}
function lessonExtraQuestion(l){
 const q=(COURSE.review_questions||[]).find(x=>x.lesson_id===l.id);
 if(!q)return '';
 const ans=state.reviewAnswers?.[q.id],answered=Number.isInteger(ans),correct=answered&&ans===q.correct_option_index;
 const sourceName=q.source_id==='EXT-MOI-SIGNS'?'المرور السعودي':q.source_id==='DOC-TRAINEE'?'كتاب المتدربة':q.source_id==='DOC-DARB'?'درب السلامة':q.source_id==='DOC-NAZAWI'?'تجميع النزاوي':q.source_id==='DOC-NARIMAN'?'ملخص التقييم':q.source_id==='DOC-SHARD'?'مدرسة شرق':q.source_id==='DOC-JEDDAH'?'منهج جدة':q.source_id?.startsWith('IMG-')?'مرجع بصري مرفوع':'بنك المراجعة';
 return '<div class="lesson-extra-question"><p><b>'+ESC(q.question)+'</b></p>'+optionButtons(q,ans,i=>'data-action="hub-answer" data-qid="'+ESC(q.id)+'" data-answer="'+i+'"')+(answered?'<div class="feedback m-why '+(correct?'':'wrong')+'" role="status">'+UI.icon('flag',21)+'<div><strong>'+(correct?'جوابك صحيح':'راجعيها مرة ثانية')+'</strong><span class="feedback-reason">'+ESC(q.explanation||'راجعي قاعدة الدرس ثم أعيدي السؤال من مركز التجميعات.')+'</span><small class="feedback-source">مصدر الفكرة: '+ESC(sourceName)+(q.source_pdf_page?'، صفحة '+ESC(q.source_pdf_page):'')+'. سؤال تدريبي غير رسمي.</small></div></div>':'<p class="m-mu m-sm">جاوبي بدون الرجوع للشرح. مصدر الفكرة: '+ESC(sourceName)+'.</p>')+'</div>';
}
function videoCard(m){
 const first=lessons.find(l=>(m.lesson_ids||[]).includes(l.id));
 const watched=!!state.videoWatched?.[m.id];
 return '<article class="study-video video-gallery-item '+(watched?'is-watched':'')+'"><div class="video-title"><span class="bento-overline">مقطع مباشر من مصدر تعليمي</span><strong>'+ESC(m.title)+'</strong><span class="video-watch-status '+(watched?'done':'')+'">'+(watched?'تمت المشاهدة ✓':'لم يُسجل كمشاهَد')+'</span></div>'
 +'<div class="video-player"><button type="button" class="video-load" data-action="video-load" data-video="'+ESC(m.youtube_id)+'" data-title="'+ESC(m.title)+'" aria-label="تشغيل '+ESC(m.title)+'"><span class="video-play-symbol">▶</span><span>تشغيل داخل مِسار</span></button></div>'
 +'<div class="video-learning-actions"><button type="button" class="btn '+(watched?'btn-muted':'btn-outline')+'" data-action="video-watched" data-video-resource="'+ESC(m.id)+'">'+(watched?'✓ شاهدته · إلغاء':'علّميه كمشاهَد')+'</button>'+(first?'<a class="btn btn-outline" href="#/lesson/'+first.order+'">الدرس المرتبط ←</a>':'')+'</div>'
 +'<p class="video-footnote">المشاهدة داخل الصفحة إذا سمحت إعدادات صاحب الفيديو بالتضمين. علامة «شاهدته» للتنظيم الشخصي فقط ولا تعني إتقان المهارة.</p>'
 +window.MasarHub.videoNotes(m,state)+'</article>';
}
function collectionCard(m){
 return '<details class="video-collection-card"><summary><strong>'+ESC(m.title)+'</strong><small>مكتبة من '+ESC(m.provider)+' · تضمين الصفحة حسب سماح الناشر</small></summary>'
 +'<div class="video-collection-body"><p>هذه مكتبة مصادر، وليست رابط فيديو مباشر. إذا منع الموقع الأصلي تضمين صفحته، لن نستطيع تشغيلها هنا من دون رابط مصرح به.</p>'
 +'<button type="button" class="btn btn-outline" data-action="video-collection-load" data-collection="'+ESC(m.id)+'">محاولة عرض المكتبة هنا</button>'
 +'<div class="video-collection-preview" aria-live="polite"></div></div></details>';
}
function mediaBlock(l){
 const items=(COURSE.media_resources||[]).filter(m=>(m.lesson_ids||[]).includes(l.id));
 const clips=items.filter(m=>m.kind==='youtube_video'&&/^[\w-]{11}$/.test(m.youtube_id||''));
 const extra=items.filter(m=>m.kind!=='youtube_video');
 const fallback='<div class="video-resource-gap"><strong>ما فيه فيديو مباشر مؤكد لهذا الدرس بعد</strong><p>المحتوى المكتوب والتمرين التفاعلي موجودان هنا. نضيف مقاطع فقط بعد التأكد من عنوانها وناشرها ورابط تشغيلها.</p><a class="btn btn-outline" href="#/videos">مكتبة المقاطع داخل مِسار</a></div>';
 return '<section class="media-aside on-site-media"><p class="m-row"><span class="m-mu">شاهدي المقطع واكتبي ملاحظاتك هنا.</span><a href="#/videos" class="m-link">مكتبة الفيديو كاملة</a></p>'
 +(clips.length?'<div class="lesson-video-grid">'+clips.map(videoCard).join('')+'</div>':fallback)
 +(extra.length?'<details class="video-source-collections"><summary>مكتبات فيديو إضافية مرتبطة بهذا الدرس ('+extra.length+')</summary>'+extra.map(collectionCard).join('')+'</details>':'')+'</section>';
}
function videoGalleryPage(){
 const list=(COURSE.media_resources||[]),videos=list.filter(x=>x.kind==='youtube_video'&&/^[\w-]{11}$/.test(x.youtube_id||'')),collections=list.filter(x=>x.kind!=='youtube_video'),watched=videos.filter(x=>state.videoWatched?.[x.id]).length;
 const skills=[['X','الرجوع إلى الخلف في موقف'],['90','الصف الأمامي والخلفي بين سيارتين'],['T','الانعطاف لليسار والرجوع للخلف'],['الكراج','دخول الموقف'],['Y','الانعطاف ثلاثي النقاط'],['المخاطر','القيادة الوقائية'],['أخرى','ثلاثة فيديوهات مدرسية بعناوين عامة']];
 return '<h1 class="page-title">مقاطع تعليم القيادة</h1>'
 +'<p class="sub">هنا نجمع مشغلات الفيديو وملاحظاتك في مكان واحد. ثلاثة مقاطع مرتبطة بروابط YouTube مباشرة، وتعرض مدرسة جامعة القصيم تسعة عناوين في مكتبتها؛ لا نعدّ الفيديوهات الأخرى قابلة للتشغيل داخل مِسار حتى نعثر على روابطها المباشرة المصرّح بتضمينها.</p>'
 +'<div class="video-hub-summary"><div><strong>'+videos.length+'</strong><span>مقاطع مباشرة</span></div><div><strong>'+watched+' / '+videos.length+'</strong><span>سجلتِ مشاهدتها</span></div><div><strong>'+collections.length+'</strong><span>مكتبات تعليمية</span></div><div><strong>9</strong><span>عناوين في مكتبة القصيم (ليست كلها مستخرجة)</span></div></div>'
 +'<div class="section-head"><div><h2>المقاطع القابلة للتشغيل داخل الصفحة</h2><p>اضغطي زر التشغيل داخل البطاقة؛ احفظي ملاحظة مرتبطة بالمقطع تحتها.</p></div></div>'
 +'<div class="video-gallery-grid">'+videos.map(videoCard).join('')+'</div>'
 +'<div class="section-head"><div><h2>فهرس فيديوهات مدرسة جامعة القصيم</h2><p>تصنيف كامل للعناوين المذكورة في مكتبة المدرسة، وليس ادعاء بوجود رابط صالح لكل واحد.</p></div></div>'
 +'<div class="video-topics-index">'+skills.map((x,i)=>'<div class="video-topic-pill"><strong>'+ESC(x[0])+'</strong><span>'+ESC(x[1])+'</span><small>'+(i===0||i===3||i===4?'يوجد مثال مباشر أعلاه':'بانتظار رابط فيديو مباشر موثوق')+'</small></div>').join('')+'</div>'
 +'<div class="section-head"><div><h2>مكتبات أخرى داخل الصفحة</h2><p>نحاول عرض موقع المصدر داخل مساحة مِسار عندما يسمح صاحبه بتضمينه.</p></div></div>'
 +'<div class="video-gallery-collections">'+collections.map(collectionCard).join('')+'</div>'
 +'<p class="warning">إذا رفض YouTube أو موقع المدرسة التضمين فلن يعمل المشغل، وهذا قيد من الناشر وليس من تنقل الموقع. لا نعرض تشغيلًا وهميًا ولا نرفع نسخة من مقطع لا نملك حقوقها.</p>'+footerNote();
}
/* Reading, watching, summarising and testing: one rail that also shows what is done. */
function lessonProgress(l,q){
 const note=!!String(state.notes?.[l.order]||'').trim(),answered=Number.isInteger(state.answers[q.id]),read=!!state.studyRead?.[l.id];
 const visual=lessonHasVisual(l),videos=lessonVideos(l),media=visual||videos.length>0;
 const seen=!!state.studySeen?.[l.id]||videos.some(x=>state.videoWatched?.[x.id]);
 return {read,note,answered,visual,video:videos.length>0,media,seen};
}
function lessonJourney(l,q){
 const p=lessonProgress(l,q);
 const steps=[['book','اقرئي','reading',p.read],['road','شاهدي',p.visual?'visual-learning':'lesson-videos',p.media&&p.seen,!p.media],['edit','لخّصي','notes',p.note],['quiz','اختبري','practice',p.answered]];
 const first=steps.findIndex(x=>!x[3]&&!x[4]),done=steps.filter(x=>x[3]).length,total=p.media?4:3;
 return '<nav class="lesson-journey m-rail" aria-label="خطوات المذاكرة، أنجزتِ '+done+' من '+total+'">'+steps.map(([ic,title,target,ok,off],i)=>'<button type="button" class="m-rail-step '+(ok?'done ':'')+(i===first?'now ':'')+(off?'off':'')+'" data-action="scroll" data-target="'+target+'"><span class="m-rail-ic">'+UI.icon(ok?'check':ic,20)+'</span><b>'+title+'</b>'+(ok?'<span class="m-hide">تم</span>':'')+'</button>').join('')+'</nav>';
}
function lessonHead(l,q,tools){
 const p=lessonProgress(l,q),n=l.order;
 return '<section class="m-pan m-lhead"><div class="m-lhead-top"><div class="m-lhead-text"><div class="m-pills"><span class="m-pill">الدرس '+n+' من 48</span><span class="m-pill">'+l.estimated_minutes+' دقيقة</span>'+lessonVerificationChip(l)+'</div><h1>'+ESC(l.title)+'</h1><p class="m-mu">'+ESC(l.study_content.goal)+'</p></div>'+UI.obj(UI.lessonObject(n),'m-lhead-obj')+'</div>'+lessonJourney(l,q)
 +'<div class="m-acts m-lhead-acts"><button type="button" class="m-btn m-small '+(p.read?'is-on':'')+'" data-action="study-read" data-lesson="'+ESC(l.id)+'" aria-pressed="'+p.read+'">'+(p.read?'تم تسجيل قراءة الشرح':'قرأت الشرح وفهمت فكرته')+UI.icon('check')+'</button>'
 +(p.media?'<button type="button" class="m-btn m-small '+(p.seen?'is-on':'')+'" data-action="study-seen" data-lesson="'+ESC(l.id)+'" aria-pressed="'+p.seen+'">'+(p.seen?'تم الاطلاع على '+(p.visual?'الرسم':'المقطع')+UI.icon('check'):'اطلعت على '+(p.visual?'الرسم':'المقطع'))+'</button>':'')
 +tools.opener+'</div>'+tools.panel+'</section>';
}
function lessonScene(l){
 const items=(COURSE.learning_visuals||[]).filter(v=>(v.lesson_ids||[]).includes(l.id));
 return items.map(v=>{
  const k=Math.min((v.steps||[]).length-1,Math.max(0,Number(visualStages[v.id])||0)),stage=v.steps[k];
  return '<div class="m-scene-box"><p class="m-mu m-scene-lead"><b>'+ESC(v.title)+'</b> بدّلي بين المراحل وشوفي وش يتغير في الطريق.</p>'+UI.scene(v,k,v.title+'، '+stage.label+': '+stage.body)
  +'<div class="m-stages m-stages-'+v.steps.length+'" role="group" aria-label="مراحل '+ESC(v.title)+'">'+v.steps.map((x,i)=>'<button type="button" class="m-stage '+(k===i?'is-current':'')+'" data-action="visual-step" data-visual="'+ESC(v.id)+'" data-step="'+i+'" aria-pressed="'+(k===i)+'">'+UI.thumb(v,i)+'<span>'+(i+1)+'. '+ESC(x.label)+'</span></button>').join('')+'</div>'
  +'<div class="m-stage-text" aria-live="polite"><h3><span class="m-hide">المرحلة '+(k+1)+' من '+v.steps.length+': </span>'+(k+1)+'. '+ESC(stage.label)+'</h3><p>'+ESC(stage.body)+'</p></div></div>';
 }).join('')+(items.length?'<p class="m-mu m-sm m-scene-note">رسم مبسّط للفهم، ومقاساته ما تطابق الطريق الفعلي.</p>':'');
}
function lessonIdea(l){
 const c=l.study_content,scene=lessonScene(l);
 return '<section class="m-pan m-idea" id="reading"><div class="m-pad"><h2>نفهمها أولًا</h2><p>'+ESC(c.introduction)+'</p></div>'+(scene?'<div id="visual-learning">'+scene+'</div>':'')
 +'<ol class="m-points">'+c.key_points.map((t,i)=>'<li><span class="m-num" aria-hidden="true">'+(i+1)+'</span><p>'+ESC(t)+'</p></li>').join('')+'</ol>'
 +([7,8,9,43].includes(l.order)?'<div class="m-pad m-acts"><a class="m-btn m-small" href="#/traffic-signs">مكتبة إشارات المرور المصورة'+UI.icon('go')+'</a></div>':'')+'</section>';
}
function lessonMistakes(l){
 const errors=window.MasarGuides.errors(l);
 return '<section class="m-pan m-pad-all">'+(errors.length?'<h2>انتبهي لهذه الأخطاء</h2><ul class="m-warns">'+errors.map(t=>'<li><span aria-hidden="true">'+UI.icon('minus',16)+'</span><p>'+ESC(t)+'</p></li>').join('')+'</ul>':'')
 +'<details class="m-fold m-fold-box" id="full-guide"><summary>'+UI.icon('book',19)+'<b>الشرح الكامل ومثال من الطريق</b>'+UI.icon('down',17)+'</summary>'+window.MasarGuides.render(l)+'</details></section>';
}
const optionButtons=(q,ans,attrs)=>'<div class="m-opts">'+q.options.map((t,i)=>{const answered=Number.isInteger(ans),right=answered&&i===q.correct_option_index,wrong=answered&&i===ans&&!right;return '<button type="button" class="m-opt '+(right?'correct':wrong?'wrong':'')+'" '+attrs(i)+' '+(answered?'disabled':'')+'><span class="m-opt-num" aria-hidden="true">'+(i+1)+'</span><span class="m-opt-text">'+ESC(t)+'</span>'+(right?UI.icon('check',21)+'<span class="m-hide">الجواب الصحيح</span>':wrong?UI.icon('x',21)+'<span class="m-hide">جوابك، خطأ</span>':'')+'</button>'}).join('')+'</div>';
const signal=(ans,q)=>Number.isInteger(ans)?(ans===q.correct_option_index?'light-green':'light-red'):'light';
function lessonQuestion(l,q){
 const n=l.order,ans=state.answers[q.id],answered=Number.isInteger(ans),correct=ans===q.correct_option_index;
 return '<section class="m-pan m-pad-all" id="practice"><div class="m-q-top"><div id="scenario"><h2>قرار واحد صحيح</h2><p>'+ESC(l.study_content.scenario)+'</p><h3>'+ESC(q.question)+'</h3></div>'+UI.obj(signal(ans,q),'m-q-light')+'</div>'
 +optionButtons(q,ans,i=>'data-action="lesson-answer" data-id="'+n+'" data-choice="'+i+'"')
 +(answered?'<div class="feedback m-why '+(correct?'':'wrong')+'" role="status">'+UI.icon('flag',21)+'<div><strong>'+(correct?'جوابك صحيح':'خلينا نفهم السبب')+'</strong><span class="feedback-reason">'+ESC(q.rationale)+'</span>'+questionReferenceNote(n)+'</div></div>':'')
 +'<div class="m-acts"><button type="button" class="m-btn '+(isDone(n)?'is-on':'m-pri')+'" data-action="mark" data-id="'+n+'">'+(isDone(n)?'إلغاء إكمال الدرس':'أكملت هذا الدرس')+UI.icon('check')+'</button><button type="button" class="m-btn '+(state.bookmarks.includes(n)?'is-on':'')+'" data-action="bookmark" data-id="'+n+'">'+(state.bookmarks.includes(n)?'إزالة الحفظ':'حفظ للمراجعة')+UI.icon('mark')+'</button></div></section>';
}
function lessonRecallBlock(l){
 const points=(l.study_content?.key_points||[]).slice(0,4);
 return '<div class="lesson-recall"><p>حاولي تجاوبين بصوتك أو في ورقة قبل ما تفتحين النقاط.</p><ol class="m-asks lesson-recall-prompts"><li><b>وش القاعدة الأساسية؟</b><small>بجملة واحدة</small></li><li><b>متى أطبقها؟</b><small>تخيلي موقفًا</small></li><li><b>وش الخطأ اللي أتجنبه؟</b><small>قرار خاطئ واحد</small></li></ol>'
 +'<details class="m-fold m-fold-box lesson-recall-answer"><summary><b>جربت من الذاكرة، اكشفي النقاط</b>'+UI.icon('down',17)+'</summary><ol class="m-list">'+points.map(x=>'<li>'+ESC(x)+'</li>').join('')+'</ol></details>'
 +'<div class="m-recap"><b>ملخص الدرس في دقيقة</b><p>'+ESC(l.study_content.recap||l.study_content.goal)+'</p></div></div>';
}
function lessonFolds(l){
 const n=l.order,extra=lessonExtraQuestion(l);
 const rows=[
  ['active-recall','reset','من الذاكرة: وش تتذكرين؟',lessonRecallBlock(l)],
  ['coach-activity','edit','تدريب الدرس',window.MasarCoach.activityBlock(COURSE,l,state)],
  extra&&['practice-extra','quiz','سؤال المراجعة الثاني',extra],
  ['lesson-videos','play','المقاطع المرتبطة بالدرس',mediaBlock(l)],
  ['source-reading','book','المراجع وصفحات الدرس',window.MasarHub.lessonReadings(COURSE,l)],
  ['notes','edit','دفتر ملاحظاتي','<label class="m-notes"><span>اكتبيها بطريقتك، وتنحفظ على هذا الجهاز.</span><textarea data-note="'+n+'" rows="5" placeholder="وش أهم شيء فهمتيه؟ أو وش تبغين تراجعينه؟">'+ESC(state.notes[n]||'')+'</textarea></label>']
 ].filter(x=>x&&x[3]);
 return '<div class="m-pan m-folds">'+rows.map(([id,ic,title,body])=>'<details class="m-fold" id="'+id+'"><summary>'+UI.icon(ic,20)+'<b>'+title+'</b>'+UI.icon('down',17)+'</summary><div class="m-fold-body">'+body+'</div></details>').join('')+'</div>';
}
function lessonAside(l){
 const has=(COURSE.review_questions||[]).some(x=>x.lesson_id===l.id);
 const items=[['reading','الفكرة الأساسية'],lessonHasVisual(l)&&['visual-learning','الشرح المرئي'],['full-guide','الشرح خطوة بخطوة'],['practice','سؤال الفهم'],['active-recall','من الذاكرة'],['coach-activity','تطبيق للفهم'],has&&['practice-extra','سؤال مراجعة إضافي'],['lesson-videos','المقاطع'],['source-reading','المراجع'],['notes','ملاحظاتي']].filter(Boolean);
 return '<aside class="lesson-aside m-aside"><nav class="m-pan m-toc" aria-label="في هذا الدرس"><h3>في هذا الدرس</h3>'+items.map(([id,t])=>'<button type="button" class="m-toc-item" data-action="scroll" data-target="'+id+'">'+t+'</button>').join('')+'</nav><section class="m-pan m-side-card"><h3>المصادر</h3>'+sourcesBlock(l)+'</section><section class="m-pan m-side-card"><h3>حالة المحتوى</h3>'+lessonVerificationPanel(l)+'</section></aside>';
}
function lessonPage(n){
 const l=getLesson(n);if(!l)return notFound();
 const changed=state.lastOpened!==n||!(state.visited||[]).includes(n);state.lastOpened=n;state.visited=state.visited||[];if(!state.visited.includes(n))state.visited.push(n);if(changed&&(savedMirrorPresent||databaseReady||dirtyBeforeReady))save();
 const q=getQuestion(n),tools=window.MasarStudio.lessonTools(COURSE,state,l);
 return '<nav class="m-crumbs" aria-label="مكان الدرس"><a href="#/weeks">الخطة</a><span>/</span><a href="#/week/'+l.week+'">الأسبوع '+l.week+'</a><span>/</span><b>الدرس '+n+'</b></nav><div class="m-lesson"><div class="m-lesson-main">'+lessonHead(l,q,tools)+'<div class="m-pre">'+tools.checks+'</div>'+lessonIdea(l)+lessonMistakes(l)+lessonQuestion(l,q)+lessonFolds(l)
 +'<div class="m-row m-prevnext">'+(n>1?'<a href="#/lesson/'+(n-1)+'" class="m-btn">الدرس السابق</a>':'<span></span>')+(n<48?'<a href="#/lesson/'+(n+1)+'" class="m-btn">الدرس التالي'+UI.icon('go')+'</a>':'<a href="#/weeks" class="m-btn">العودة للخطة'+UI.icon('go')+'</a>')+'</div></div>'+lessonAside(l)+'</div>';
}

function flashcardsPage(){
 const cards=[
 ['قف','يجب التوقف التام ثم العبور عندما يسمح التنظيم وتتوفر السلامة.','SG-01'],
 ['أعطِ الأفضلية','خففي السرعة وأفسحي المجال لمن له الأفضلية، وتوقفي عند الحاجة.','SG-02'],
 ['النقطة العمياء','منطقة قد لا تظهر بالكامل في المرايا، وتحتاج تحققًا مباشرًا آمنًا.','VIS-LANES'],
 ['مسافة التوقف','مسافة رد الفعل + مسافة الفرملة.','VIS-FOLLOW'],
 ['الدوار','في الدوار المعتاد، الأولوية للمركبات التي تسير داخله.','VIS-ROUNDABOUT'],
 ['النور العالي','يستخدم عندما تسمح الظروف دون إبهار المركبات الأخرى.','LIGHT'],
 ['الخط المتقطع','قد يسمح بعبوره إذا كانت المناورة مسموحة وآمنة.','VIS-MARKINGS'],
 ['الركن P','وضع ناقل الحركة للركن، وليس مرادفًا لفرامل التوقف.','PARK'],
 ['Brake Hold','مساعدة على تثبيت الفرامل وقت التوقف المؤقت، لا بدلًا عن تأمين ركن السيارة.','HOLD'],
 ['القيادة الوقائية','ألاحظ ← أتوقع ← أقرر ← أتصرف.','DEFENSIVE'],
 ['إشارة خضراء','تسمح بالحركة ضمن التنظيم دون إغلاق تقاطع مزدحم.','GREEN'],
 ['الرخصة','حجز أبشر ليس إصدارًا تلقائيًا للرخصة؛ هناك متطلبات وفحوص واختبارات.','LICENSE']
 ];
 const pictograms={
 LIGHT:'<svg viewBox="0 0 160 110" role="img" aria-label="سيارة بأضواء أمامية" xmlns="http://www.w3.org/2000/svg"><path d="M30 69h81l-10-29H47Z" fill="#7794a8" stroke="#334e60" stroke-width="3"/><path d="M23 69h96v21H23Z" fill="#395269"/><circle cx="46" cy="90" r="10" fill="#223646"/><circle cx="98" cy="90" r="10" fill="#223646"/><path d="M120 51l29-14M121 65l33-2M121 79l29 12" stroke="#d7ac48" stroke-width="5" stroke-linecap="round"/></svg>',
 PARK:'<svg viewBox="0 0 160 110" role="img" aria-label="مؤشر ناقل الحركة على P" xmlns="http://www.w3.org/2000/svg"><rect x="48" y="10" width="64" height="92" rx="17" fill="#344e62"/><rect x="59" y="20" width="42" height="25" rx="8" fill="#fff"/><text x="80" y="39" fill="#263b50" font-size="23" font-weight="bold" text-anchor="middle">P</text><text x="80" y="65" fill="#b8c9d5" font-size="14" text-anchor="middle">R</text><text x="80" y="82" fill="#b8c9d5" font-size="14" text-anchor="middle">N</text><text x="80" y="99" fill="#b8c9d5" font-size="14" text-anchor="middle">D</text></svg>',
 HOLD:'<svg viewBox="0 0 160 110" role="img" aria-label="رمز تعليمي لـ Brake Hold" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="55" r="39" fill="#e6eef3" stroke="#5c788b" stroke-width="4"/><text x="80" y="50" font-size="21" font-weight="bold" fill="#263b50" text-anchor="middle">HOLD</text><text x="80" y="71" font-size="12" fill="#557185" text-anchor="middle">BRAKE</text></svg>',
 DEFENSIVE:'<svg viewBox="0 0 160 110" role="img" aria-label="عين للملاحظة وأسهم لاتخاذ القرار" xmlns="http://www.w3.org/2000/svg"><path d="M23 48Q80-10 137 48Q80 100 23 48Z" fill="#e3edf3" stroke="#496778" stroke-width="4"/><circle cx="80" cy="48" r="19" fill="#799bb0"/><circle cx="80" cy="48" r="9" fill="#30495b"/><path d="M45 94h70l-9-8m9 8-9 8" fill="none" stroke="#ae6675" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 GREEN:'<svg viewBox="0 0 160 110" role="img" aria-label="إشارة مرورية خضراء" xmlns="http://www.w3.org/2000/svg"><rect x="61" y="3" width="38" height="102" rx="10" fill="#334657"/><circle cx="80" cy="23" r="12" fill="#81676d"/><circle cx="80" cy="54" r="12" fill="#958464"/><circle cx="80" cy="84" r="12" fill="#3bb785"/></svg>',
 LICENSE:'<svg viewBox="0 0 160 110" role="img" aria-label="بطاقة رخصة قيادة تعليمية" xmlns="http://www.w3.org/2000/svg"><rect x="15" y="20" width="130" height="74" rx="10" fill="#f8fbfd" stroke="#57768a" stroke-width="4"/><rect x="26" y="35" width="37" height="42" rx="6" fill="#b7cbd7"/><circle cx="44" cy="49" r="9" fill="#6d91a4"/><path d="M30 70q14-18 28 0" fill="#6d91a4"/><path d="M75 42h55M75 55h44M75 68h37" stroke="#678797" stroke-width="5" stroke-linecap="round"/></svg>'
 };
 function art(ref){
  const sign=(COURSE.sign_library||[]).find(x=>x.id===ref);
  if(sign&&window.MasarSigns)return window.MasarSigns.draw(sign);
  const visual=(COURSE.learning_visuals||[]).find(x=>x.id===ref);
  if(visual&&window.MasarVisuals)return window.MasarVisuals.render(visual,0);
  return pictograms[ref]||'';
 }
 return `<h1 class="page-title">بطاقات تثبيت المعلومات</h1><p class="sub">12 بطاقة فيها رسومات تعليمية تساعدك تتذكرين المعنى. شوفي الصورة، وحاولي تجاوبين قبل ما تقلبين البطاقة. الرسومات التوضيحية ليست بديلًا عن الصور واللوحات الرسمية.</p><div class="flashcards">${cards.map(([title,answer,ref],i)=>`<button type="button" class="flashcard ${flashFlips.has(i)?'flipped':''}" data-action="flip" data-id="${i}" aria-label="قلب بطاقة ${ESC(title)}" aria-pressed="${flashFlips.has(i)?'true':'false'}"><span class="fc-visual" aria-hidden="true">${art(ref)}</span><span class="fc-title">${ESC(flashFlips.has(i)?answer:title)}</span><span class="fc-hint">${flashFlips.has(i)?'اضغطي للعودة للسؤال':'اضغطي لإظهار الإجابة'} ${icon('reset')}</span></button>`).join('')}</div>${footerNote()}`
}
function visualLibraryPage(){
 const scenarios=COURSE.learning_visuals||[];
 return '<h1 class="page-title">المكتبة المرئية</h1><p class="sub">رسومات أصلية تتبدل مراحلها داخل الدروس، مع روابط مصادر الفيديو الخارجية التي تمكنّا من تحديدها. الرسومات للفهم النظري وليست تدريب قيادة عمليًا.</p><div class="catalog-progress-caption"><span>رسومات تفاعلية</span><strong>'+scenarios.length+' مواضيع · '+new Set(scenarios.flatMap(v=>v.lesson_ids)).size+' دروس مرتبطة</strong></div><div class="visual-index-grid">'+scenarios.map(v=>{const first=lessons.find(l=>l.id===v.lesson_ids[0]);return '<article class="visual-index-tile"><div class="visual-index-media">'+(window.MasarVisuals?window.MasarVisuals.render(v,0):'')+'</div><div class="visual-index-text"><span class="bento-overline">موقف تفاعلي · '+v.steps.length+' مراحل</span><h2>'+ESC(v.title)+'</h2><p>'+ESC(v.steps[0].body)+'</p><a class="inline-link" href="#/lesson/'+first.order+'">افتحي التدريب في الدرس '+p2(first.order)+' '+icon('arrow')+'</a></div></article>'}).join('')+'</div><div class="section-head"><div><h2>مقاطع الفيديو في مِسار</h2><p>المقاطع والمكتبات لها مساحة خاصة دون مغادرة الموقع.</p></div><a href="#/videos" class="inline-link">افتحي المقاطع ←</a></div>'+footerNote();
}
function studyGuidePage(){
return '<h1 class="page-title">كيف أذاكر وأفهم السواقة؟</h1><p class="sub">ما تحتاجين تحفظين الصور فقط. المطلوب تفهمين: وش العلامة؟ وش الخطر؟ وش القرار الصحيح؟ وكيف تتذكرين القاعدة إذا تغير شكل السؤال؟</p>'+
'<section class="learning-science-note"><div><h2>الاسترجاع أفضل من إعادة القراءة وحدها</h2><p>مِسار يخليك تحاولين تتذكرين القاعدة قبل كشف الإجابة، ثم يرجع لك الموضوع لاحقًا إذا أخطأتِ أو حان وقت المراجعة. هذا مبني على استراتيجيات الاسترجاع النشط والتكرار المتباعد المدروسة في أبحاث التعلم، لكنه لا يحوّل نتيجة الموقع إلى قياس رسمي للجاهزية.</p></div><a href="https://www.nature.com/articles/s44159-022-00089-1" target="_blank" rel="noopener noreferrer">مراجعة علمية عن spacing + retrieval practice ↗</a></section>'+
'<div class="hub-guide-steps">'+
'<section class="card hub-guide-step"><span>01 / إشارات الطريق</span><h2>احفظي المعنى والتصرف، مو الاسم فقط</h2><p>ابدئي بالشكل واللون: مثلث تحذيري، دائرة تنظيمية، لوحة إرشادية. اسألي نفسك: هل تُحذّر أم تمنع أم تُلزم؟ وبعدها: ماذا أفعل إذا شاهدتها؟</p><p><strong>مثال:</strong> المثلث الذي بداخله رسم إشارة ضوئية يحذّرك من إشارة قادمة؛ ليس ضوءًا أحمر فعليًا يأمرك بالتوقف فور رؤية المثلث.</p><a href="#/practice-quiz" class="btn btn-outline">اختبري إشارات الطريق</a></section>'+
'<section class="card hub-guide-step"><span>02 / مشاهدة الفيديو</span><h2>شوفي المقطع مرتين، واكتبي الدقيقة</h2><p>الأولى لفهم الموقف كاملًا؛ في الثانية أوقفي الفيديو عند الخطوة غير الواضحة، ثم اكتبي في ملاحظات الفيديو: الزمن، ماذا فعلت المدربة، لماذا فعلته، وما السؤال الذي ستسألينه.</p><div class="hub-note-example"><strong>مثال لملاحظة</strong><p>01:20 — فحص المرآة والنقطة العمياء قبل الحركة.<br/>أفهم لماذا، لكن أبي أسأل المدربة متى أعيد الفحص؟</p></div><a href="#/visuals" class="btn btn-outline">افتحي المقاطع والرسومات</a></section>'+
'<section class="card hub-guide-step"><span>03 / السؤال الورقي</span><h2>اقرئي السؤال أولًا ثم الخيارات</h2><p>ضعي خطًا تحت كلمات مثل: «ليس»، «ممنوع»، «الأولوية»، «العبارة الخاطئة». استبعدي الخيارات غير المنطقية، ثم اختاري جوابًا واحدًا، واكتبي سبب اختيارك بكلماتك.</p><p>إذا أخطأتِ، لا تعيدي حفظ الخيار (ب)؛ اكتبي القاعدة الصحيحة حتى لو غيّروا ترتيب الإجابات.</p><a href="#/paper-practice" class="btn btn-outline">نموذج قابل للطباعة</a></section>'+
'<section class="card hub-guide-step"><span>04 / مهارات القيادة</span><h2>افصلي النظري عن التطبيق</h2><p>راجعي خطوات الملاحظة والإشارة وفحص المنطقة المحجوبة نظريًا، لكن لا تعتبرين علامة «تم» دليل إتقان قيادة حقيقية. نقاط اللف والركن تتغير حسب أبعاد السيارة والتدريب.</p><a href="#/practice-checklist" class="btn btn-outline">قائمة المهارات العملية</a></section>'+
'</div><section class="hub-week-plan"><h2>جلسة مذاكرة مقترحة: 35 دقيقة</h2><div class="hub-time-row"><span>5 د</span> استرجاع ما تعلمتيه أمس دون فتح الدرس</div><div class="hub-time-row"><span>12 د</span> قراءة الدرس ورسم/لوحة مرتبطة به</div><div class="hub-time-row"><span>8 د</span> فيديو أو موقف عملي مع كتابة ملاحظة</div><div class="hub-time-row"><span>7 د</span> حل أسئلة متنوعة وفهم التفسير</div><div class="hub-time-row"><span>3 د</span> تسجيل خطأ واحد للعودة له يوم الجمعة</div><p>السبت والثلاثاء والخميس للدروس، والجمعة لمراجعة الأخطاء. خطة مرنة، وليست شرطًا.</p></section>';
}
function sourcesPage(){return window.MasarHub.docsPage(COURSE,state)+`<h1 class="page-title">المراجع والمصادر</h1><p class="sub">مراجع رسمية سعودية ومصادر تعليمية مساعدة. الروابط للإثراء والرجوع إلى النصوص الأصلية؛ اختلاف سنة الموديل أو تحديث الأنظمة قد يغير بعض التفاصيل.</p><div class="sources-disclaimer">${COURSE.sources.map(s=>`<section class="ref-card"><div class="flexline"><h3>${ESC(s.name)}</h3><span class="chip tiny">${ESC(s.category||'مرجع')}</span></div><p>${ESC(s.scope||s.notes||'مصدر للقراءة والتحقق')}</p><a href="${ESC(s.url)}" target="_blank" rel="noopener noreferrer">افتحي المصدر الرسمي / التعليمي ↗</a></section>`).join('')}</div>${footerNote()}`}
function notesPage(){const entries=Object.keys(state.notes).map(Number).filter(n=>state.notes[n]?.trim()).sort((a,b)=>a-b);const marks=state.bookmarks.filter(n=>n>=1&&n<=48);return `<h1 class="page-title">دفتر مذاكرتي</h1><p class="sub">كلامك وملاحظاتك على الدروس، والموضوعات التي حفظتيها للمراجعة لاحقًا.</p><div class="section-head"><h2>دروس محفوظة (${marks.length})</h2></div><div class="card">${marks.length?marks.map(n=>`<a class="lesson-row" href="#/lesson/${n}"><span class="lesson-no">${p2(n)}</span><span class="lesson-info"><b>${ESC(getLesson(n).title)}</b><small>الأسبوع ${weekForLesson(n)}</small></span>${icon('star')}</a>`).join(''):'<div class="empty">ما حفظتِ أي درس للمراجعة. اضغطي «حفظ للمراجعة» من داخل أي درس.</div>'}</div><div class="section-head"><h2>ملاحظاتي (${entries.length})</h2></div>${entries.length?entries.map(n=>`<div class="ref-card"><div class="flexline"><h3>${ESC(getLesson(n).title)}</h3><a class="inline-link" href="#/lesson/${n}">فتح الدرس ←</a></div><p style="white-space:pre-wrap">${ESC(state.notes[n])}</p></div>`).join(''):'<div class="empty">دفترك لسه فاضي. اكتبي أول ملاحظة من داخل الدروس.</div>'}${window.MasarHub.notesPage(state,COURSE)}${footerNote()}`}
function quizPage(){
 if(session)return '<div id="quiz-stage">'+renderQuizStage()+'</div>';
 const wrong=questions.filter(q=>Number.isInteger(state.answers[q.id])&&state.answers[q.id]!==q.correct_option_index).length;
 const now=(resumeLesson()||nextLesson()).week,hist=state.history.slice(-4).reverse();
 return '<h1 class="m-h1">مركز الاختبارات</h1><p class="m-lead">للتدريب فقط، وكل إجابة معها السبب.</p>'
 +'<div class="m-quiz-top"><section class="m-pan m-quiz-all"><div><h2>اختبار شامل</h2><p class="m-mu">12 سؤالًا من كل المنهج</p><button class="m-btn m-pri" type="button" data-action="start-quiz" data-week="all">ابدئي الاختبار'+UI.icon('go')+'</button></div>'+UI.obj('light')+'</section>'
 +'<section class="m-pan m-quiz-wrong"><h2>راجعي أخطاءك</h2><p class="m-mu">أي إجابة خطأ تنحفظ هنا لين تجاوبينها صح.</p><p class="m-big"><b>'+wrong+'</b><span class="m-mu">'+(wrong?UI.plural(wrong,'سؤال واحد يحتاجك','سؤالان يحتاجانك','أسئلة تحتاجك','سؤالًا يحتاجك').replace(/^\d+ /,''):'ما عندك أخطاء الحين')+'</span></p>'+(wrong?'<button class="m-btn" type="button" data-action="start-quiz" data-week="wrong">راجعيها الآن'+UI.icon('reset')+'</button>':'')+'</section></div>'
 +'<section class="m-sec" aria-labelledby="weeks-title"><div class="m-head"><div><h2 id="weeks-title">اختاري أسبوعًا</h2><p>3 أسئلة لكل أسبوع.</p></div><a class="m-link" href="#/weeks">خطة الدروس</a></div><div class="m-weeks">'+weeks.map(w=>'<button type="button" class="m-week-plate '+(w.number===now?'is-now':'')+'" data-action="start-quiz" data-week="'+w.number+'"><span class="m-num" aria-hidden="true">'+w.number+'</span><b><span class="m-hide">اختبار الأسبوع '+w.number+': </span>'+ESC(w.title)+(w.number===now?'<span class="m-hide">، أسبوعك الحالي</span>':'')+'</b></button>').join('')+'</div></section>'
 +(hist.length?'<section class="m-sec" aria-labelledby="hist-title"><div class="m-head"><h2 id="hist-title">آخر محاولاتك</h2></div><ul class="m-pan m-rows">'+hist.map(h=>'<li><span class="m-score">'+h.score+'<small> من '+h.total+'</small></span><span><b>'+ESC(h.label)+'</b><small>'+ESC(h.date)+'</small></span></li>').join('')+'</ul></section>':'')+footerNote();
}
const quizBar=(ids,now)=>'<div class="m-qbar" role="img" aria-label="'+(now<ids.length?'سؤال '+(now+1)+' من '+ids.length:'انتهت الأسئلة')+'">'+ids.map((id,i)=>{const a=session.answers[id],q=questions.find(x=>x.id===id);return '<i class="'+(Number.isInteger(a)?(a===q.correct_option_index?'ok':'no'):i===now?'now':'')+'"></i>'}).join('')+'</div>';
function renderQuizStage(){
 const total=session.ids.length;
 if(session.index>=total){
  const score=session.ids.filter(id=>session.answers[id]===questions.find(q=>q.id===id).correct_option_index).length;
  return '<section class="m-pan m-result">'+UI.obj(score>=total*.7?'light-green':'light-red')+'<div><p class="m-mu">'+ESC(session.label)+'</p><h1 class="m-score-big">'+score+'<small> من '+total+'</small></h1><h2>'+(score===total?'كل إجاباتك صحيحة.':score>=total*.7?'شغل ممتاز، وباقي نقاط بسيطة.':'المهم تعرفين سبب الخطأ وتراجعينه.')+'</h2>'+quizBar(session.ids,total)+'<p class="m-mu m-sm">درجة تدريبية داخل الموقع، وليست درجة نجاح رسمية للرخصة.</p><div class="m-acts"><button class="m-btn m-pri" type="button" data-action="quiz-restart">إعادة الاختبار'+UI.icon('reset')+'</button><button class="m-btn" type="button" data-action="quiz-end">العودة للمركز</button></div></div></section>';
 }
 const q=questions.find(x=>x.id===session.ids[session.index]),ans=session.answers[q.id],answered=Number.isInteger(ans),correct=ans===q.correct_option_index;
 return '<div class="m-row m-ask-top"><div class="m-title-line"><h2>سؤال '+(session.index+1)+' من '+total+'</h2><span class="m-mu">'+ESC(session.label.split(' · ')[0])+(session.label.startsWith('اختبار الأسبوع')?'':' · الأسبوع '+q.week)+'</span></div><button type="button" class="m-link" data-action="quiz-end">إنهاء الجلسة</button></div>'+quizBar(session.ids,session.index)
 +'<section class="m-pan m-ask"><div class="m-ask-main"><h1>'+ESC(q.question)+'</h1>'+optionButtons(q,ans,i=>'data-action="test-answer" data-choice="'+i+'"')
 +(answered?'<div class="feedback m-why '+(correct?'':'wrong')+'" role="status">'+UI.icon('flag',21)+'<div><strong class="feedback-reason">'+ESC(q.rationale)+'</strong>'+(correct?'':'<span class="m-mu m-sm">السؤال انحفظ في «راجعي أخطاءك».</span>')+questionReferenceByQuestion(q)+'</div></div>':'')
 +'<div class="m-acts"><button type="button" class="m-btn m-pri" data-action="quiz-next" '+(answered?'':'disabled')+'>'+(session.index+1===total?'اعرضي النتيجة':'السؤال التالي')+UI.icon('go')+'</button></div></div>'+UI.obj(signal(ans,q),'m-ask-light')+'</section>';
}
function settingsPage(){return `<h1 class="page-title">إعدادات المذاكرة</h1><p class="sub">قاعدة البيانات المستخدمة IndexedDB محلية داخل هذا المتصفح، دون حساب أو قاعدة بيانات سحابية؛ لا توجد مزامنة بين الأجهزة.</p><section class="theme-setting" aria-label="تفضيل مظهر الموقع"><h3>مظهر مِسار · BMW</h3><p>الوضع الداكن هو الافتراضي. اختاري الوضع الذي يريحك، ويُحفظ اختيارك على هذا الجهاز.</p><div class="theme-setting-actions"><button type="button" data-action="theme-set" data-theme="dark" aria-pressed="${activeTheme()==='dark'}">☾ الوضع الداكن</button><button type="button" data-action="theme-set" data-theme="light" aria-pressed="${activeTheme()==='light'}">☀ الوضع الفاتح</button></div></section><section class="card settings-card"><h3>خط ثمانية في مِسار</h3><p>ضبطنا تصميم الموقع لاستخدام «ثمانية سانس» عند تثبيته على جهازك. ترخيص ثمانية لا يسمح برفع ملفات الخط إلى GitHub أو توزيعه للتنزيل من الموقع؛ إذا لم يكن الخط مثبتًا، سيظهر خط احتياطي واضح. ولا تُرسل ملفات الخط أو ملاحظاتك إلى خادم خارجي.</p><p><a class="source-link" href="https://font.thmanyah.com/" target="_blank" rel="noopener noreferrer">تحميل الخط من المصدر الرسمي وتثبيته على جهازك ↗</a> <a class="source-link" href="https://font.thmanyah.com/licenses" target="_blank" rel="noopener noreferrer">قراءة الترخيص ↗</a></p></section><section class="card settings-card"><h3>حفظ المذاكرة على هذا الكمبيوتر</h3><p>يُحفظ تقدمك وآخر درس قرأتِه ومكان وصولك في الصفحة تلقائيًا داخل المتصفح نفسه. عند العودة اضغطي «ارجعي لآخر درس» من الرئيسية.</p><div class="settings-actions"><button type="button" class="btn btn-outline" data-action="persist-storage">طلب حماية بيانات الموقع من الحذف التلقائي</button></div><p class="note-preview">التخزين قد يُحذف يدويًا أو بسياسات المتصفح؛ احتفظي بنسخة احتياطية. لا يتزامن Chrome وEdge.</p><h3>تثبيت مِسار على جهازك والعمل دون إنترنت</h3><p>افتحي الموقع المنشور على Chrome أو Edge، ثم اختاري «تثبيت التطبيق» من قائمة المتصفح إذا ظهرت لك. بعد الزيارة الأولى والتحميل الناجح يمكن فتح الدروس الأساسية دون اتصال. الفيديوهات وملفات PDF الخارجية تحتاج إنترنت، أما الملفات التي أضفتِها للمتصفح فتظل محلية.</p><div class="settings-actions"><button type="button" class="btn btn-outline" data-action="storage-health">فحص حالة الحفظ والمساحة</button></div><h3>النسخ الاحتياطي</h3><p class="note-preview" id="db-status">${ESC(databaseStatus)}</p><p>حملي ملف بياناتك لحفظ علامات إنجاز الدروس والإجابات والملاحظات، أو أعيدي استيراده على نفس الجهاز أو جهاز آخر.</p><div class="settings-actions"><button type="button" class="btn btn-primary" data-action="export">${icon('download')} تصدير تقدمي (JSON)</button><button type="button" class="btn btn-outline" data-action="import">استيراد نسخة احتياطية</button><input type="file" id="import-file" accept="application/json,.json" hidden></div></section><section class="card settings-card"><h3>ماذا يتضمن هذا الإصدار؟</h3><div class="point"><i>1</i>48 درسًا مع 48 تدريب تفكير مستقلًا؛ النصوص ما زالت تحتاج مراجعة المصدر المعتمد.</div><div class="point"><i>2</i>48 سؤال درس، و36 سؤال مراجعة إضافيًا، ومحاكاة اختبار تدريبي غير رسمي، و12 بطاقة مراجعة.</div><div class="point"><i>3</i>المذاكرة والملاحظات ومحاولات المراجعة تُحفظ في IndexedDB على هذا المتصفح؛ PDF والملفات الخاصة لا تدخل ضمن النسخة الاحتياطية JSON ولا توجد مزامنة سحابية.</div><div class="point"><i>4</i>ليس فيه خطوات أزرار دقيقة لأكورد دون معرفة سنة الموديل والفئة.</div></section><section class="card settings-card"><h3>البدء من جديد</h3><p>حذف البيانات المحلية سيزيل العلامات والإجابات والملاحظات الموجودة على هذا المتصفح. حملي نسخة احتياطية أولًا إذا احتجتيها.</p><button type="button" class="btn btn-outline" data-action="clear" style="color:var(--crimson)">حذف تقدم هذا المتصفح</button></section>${footerNote()}`}
function notFound(){return `<div class="empty"><h3>الصفحة غير موجودة</h3><p>ممكن ترجعين للرئيسية وتتابعين من هناك.</p><a href="#/home" class="btn btn-primary">العودة للرئيسية</a></div>`}
function resolvePage(){const r=route();if(r==='/home')return ['الرئيسية',home()];if(r==='/weeks')return ['الخطة الدراسية',weeksPage()];if(r.startsWith('/week/')){const n=Number(r.split('/')[2]);return ['الأسبوع '+n,weekPage(n)]}if(r.startsWith('/lesson/')){const n=Number(r.split('/')[2]);return ['الدرس '+n,lessonPage(n)]}if(r==='/quiz')return ['الاختبارات',quizPage()];if(r==='/practice-quiz')return ['أسئلة التجميعات',window.MasarHub.quizPage(COURSE,state)];if(r==='/traffic-signs')return ['إشارات المرور',window.MasarSigns.page(COURSE,state)];if(r==='/review')return ['مراجعتي',window.MasarCoach.reviewPage(COURSE,state)];if(r==='/mock-exam')return ['محاكاة الاختبار',window.MasarCoach.pageMock(COURSE,state)];if(r==='/practice-checklist')return ['مهارات التقييم',window.MasarHub.practicePage(COURSE,state)];if(r==='/paper-practice')return ['اختبار ورقي',window.MasarHub.paperPage(COURSE)];if(r==='/study-guide')return ['كيف أذاكر؟',studyGuidePage()];if(r==='/cards')return ['بطاقات المراجعة',flashcardsPage()];if(r==='/notes')return ['ملاحظاتي',notesPage()];if(r==='/visuals')return ['الرسوم التفاعلية',visualLibraryPage()];if(r==='/videos')return ['مقاطع القيادة',videoGalleryPage()];if(r==='/sources')return ['المصادر',sourcesPage()];if(r==='/settings')return ['الإعدادات',settingsPage()];return ['غير موجودة',notFound()]}
function render(keepScroll=false){applyTheme();const [title,content]=resolvePage();const focus=!!state.uiPrefs?.focus;if(focus)APP.classList.add('focus-mode');else APP.classList.remove('focus-mode');APP.innerHTML=`${sidebar()}<div class="mobile-backdrop ${mobileOpen?'open':''}" data-action="menu"></div><main class="app-main" id="main" tabindex="-1">${topbar(title)}<div class="page">${window.MasarStudio.widgets(COURSE,state,route())}${content}</div></main>${window.MasarStudio.searchUI()}${mobileDock()}`;if(!keepScroll)window.scrollTo(0,0);document.title=`${title} | مِسار`;displayedRoute=route();updateTimer();if(keepScroll)restorePanels();else openPanels.clear()}
/* Folded sections stay open when an answer or a tick redraws the page. */
const openPanels=new Set();
const panelKey=d=>d.id||d.querySelector?.('summary')?.textContent.trim()||'';
function restorePanels(){if(!openPanels.size||!document.querySelectorAll)return;document.querySelectorAll('#main details:not([open])').forEach(d=>{if(openPanels.has(panelKey(d)))d.open=true})}
function reveal(id,behavior='smooth'){const el=document.getElementById(id);if(!el)return;for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)behavior='auto';el.scrollIntoView({behavior,block:'start'})}
let toastTimer;function toast(s){const el=document.getElementById('toast');el.textContent=s;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3100)}
function updateTimer(){}
function startTest(week){let pool,label; if(week==='all'){pool=questions.map(q=>q.id); // seeded daily shuffle for consistent mix
 const bucket=Array.from({length:16},(_,i)=>questions.filter(q=>q.week===i+1));pool=bucket.flatMap((arr,i)=>arr[(Math.floor(i*7+Date.now()/86400000))%arr.length]?.id||arr[0]?.id).filter(Boolean);pool=pool.sort((a,b)=>((+a.match(/\d+/)[0]*13)%47)-((+b.match(/\d+/)[0]*13)%47)).slice(0,12);label='الاختبار الشامل · 12 سؤالًا';
} else if(week==='wrong'){pool=questions.filter(q=>state.answers[q.id]!==undefined&&state.answers[q.id]!==q.correct_option_index).map(q=>q.id);label='مراجعة الأخطاء';}
else{const n=Number(week);pool=questions.filter(q=>q.week===n).map(q=>q.id);label=`اختبار الأسبوع ${n}`}
if(!pool.length){toast('ما عندك أسئلة في هذه المجموعة الآن');return}session={ids:pool,label,index:0,answers:{},saved:false};if(route()!='/quiz'){location.hash='#/quiz'}else render(true)}
function recordTest(){if(!session||session.saved)return;const score=session.ids.filter(id=>session.answers[id]===questions.find(q=>q.id===id).correct_option_index).length;state.history.push({label:session.label,score,total:session.ids.length,date:new Date().toLocaleDateString('ar-SA')});state.history=state.history.slice(-30);session.saved=true;save()}
function eventClick(e){let el=e.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,n=Number(el.dataset.id); if(action==='theme-toggle'||action==='theme-set'){e.preventDefault();const next=action==='theme-set'?el.dataset.theme:(activeTheme()==='dark'?'light':'dark');if(next!=='dark'&&next!=='light')return;state.uiPrefs=state.uiPrefs||{};state.uiPrefs.theme=next;applyTheme();save();render(true);return}
 if(action.startsWith('studio-')){e.preventDefault();if(window.MasarStudio.click(action,el,{course:COURSE,state,save,render,toast}))return;}
 if(action==='paper-print'){window.print();return}
 if(action.startsWith('coach-')&&window.MasarCoach.click(action,el,{course:COURSE,state,save,render,toast}))return;
 if(action.startsWith('sign-')&&window.MasarSigns.click(action,el,{course:COURSE,state,save,render,toast}))return;
 if(action.startsWith('hub-')&&window.MasarHub.click(action,el,{course:COURSE,state,save,render,toast,db:window.MasarDB}))return;
 if(action==='storage-health'){Promise.all([window.MasarDB?.connect().then(()=>true).catch(()=>false)||Promise.resolve(false),navigator.storage?.estimate?.()||Promise.resolve(null)]).then(([db,est])=>{const textMsg=(db?'IndexedDB متصلة':'IndexedDB غير متاحة')+(est?' · الاستخدام التقريبي '+Math.round(est.usage/1024/1024*10)/10+' م.ب من '+Math.round(est.quota/1024/1024)+' م.ب':'')+' · لا توجد مزامنة سحابية';const info=document.getElementById('db-status');if(info)info.textContent=textMsg;toast('تم فحص حالة التخزين')}).catch(()=>toast('تعذّر فحص حالة التخزين'));return}
 if(action==='persist-storage'){if(!navigator.storage?.persist){toast('المتصفح لا يدعم طلب تثبيت التخزين؛ احفظي نسخة احتياطية');return}navigator.storage.persist().then(granted=>toast(granted?'المتصفح وافق على التخزين المستمر في هذا الجهاز':'المتصفح لم يمنح ضمانًا ضد الحذف التلقائي')).catch(()=>toast('لم نتمكن من طلب التخزين المستمر'));return}
 if(action==='video-collection-load'){
  const resource=(COURSE.media_resources||[]).find(x=>x.id===el.dataset.collection&&x.kind!=='youtube_video');
  if(!resource)return;
  let parsed;try{parsed=new URL(resource.url)}catch(_){return}
  if(!['sites.qu.edu.sa','quds.qu.edu.sa','qyadati.com'].includes(parsed.hostname))return;
  const place=el.closest('.video-collection-body')?.querySelector('.video-collection-preview');if(!place)return;
  place.replaceChildren();
  const frame=document.createElement('iframe');frame.className='video-external-frame';frame.title=resource.title;frame.referrerPolicy='strict-origin-when-cross-origin';frame.loading='lazy';frame.src=resource.url;
  place.appendChild(frame);
  const note=document.createElement('p');note.className='video-footnote';note.textContent='قد تمنع بعض المواقع عرض هذه الصفحة داخل موقع آخر. إذا ظهرت فارغة، فهذه المكتبة لا تسمح بالتضمين هنا.';place.appendChild(note);
  return;
 }
 if(action==='video-watched'){
  const id=el.dataset.videoResource,resource=(COURSE.media_resources||[]).find(x=>x.id===id&&x.kind==='youtube_video');
  if(!resource)return;
  state.videoWatched=state.videoWatched||{};
  if(state.videoWatched[id])delete state.videoWatched[id];else state.videoWatched[id]=new Date().toISOString();
  save();render(true);toast(state.videoWatched[id]?'تم تسجيل مشاهدة المقطع':'أزلنا علامة المشاهدة');return
 }
 if(action==='video-seek'){
   const resource=(COURSE.media_resources||[]).find(m=>m.id===el.dataset.videoResource&&m.kind==='youtube_video');
   const seconds=Number(el.dataset.seconds);
   if(!resource||!/^[A-Za-z0-9_-]{11}$/.test(resource.youtube_id||'')||!Number.isInteger(seconds)||seconds<0||seconds>7200)return;
   const holder=el.closest('.study-video')?.querySelector('.video-player');if(!holder)return;
   const frame=document.createElement('iframe');
   frame.src='https://www.youtube-nocookie.com/embed/'+resource.youtube_id+'?start='+seconds+'&autoplay=1';
   frame.title='متابعة '+resource.title+' من '+Math.floor(seconds/60)+' دقيقة';
   frame.loading='lazy';frame.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');
   frame.setAttribute('allowfullscreen','');frame.referrerPolicy='strict-origin-when-cross-origin';
   holder.replaceChildren(frame);return
  }
  if(action==='video-load'){const id=el.dataset.video;if(!/^[A-Za-z0-9_-]{11}$/.test(id))return;const holder=el.closest('.video-player');if(!holder)return;const iframe=document.createElement('iframe');iframe.src='https://www.youtube-nocookie.com/embed/'+id;iframe.title=el.dataset.title||'فيديو تعليمي في القيادة';iframe.loading='lazy';iframe.setAttribute('allow','encrypted-media; picture-in-picture; fullscreen');iframe.setAttribute('allowfullscreen','');iframe.referrerPolicy='strict-origin-when-cross-origin';holder.replaceChildren(iframe);return}
 if(action==='visual-step'){const id=el.dataset.visual;const v=(COURSE.learning_visuals||[]).find(x=>x.id===id);if(v){visualStages[id]=Math.max(0,Math.min(v.steps.length-1,Number(el.dataset.step)||0));render(true);document.querySelector?.('[data-action="visual-step"][data-visual="'+id+'"][data-step="'+visualStages[id]+'"]')?.focus?.({preventScroll:true});document.getElementById('visual-learning')?.scrollIntoView({block:'nearest'});}return}
 if(action==='filter-weeks'){catalogFilter=el.dataset.filter||'all';render(true);return}
 if(action==='focus-mode'){state.uiPrefs=state.uiPrefs||{};state.uiPrefs.focus=!state.uiPrefs.focus;save();render(true);toast(state.uiPrefs.focus?'تم تفعيل وضع التركيز':'رجعنا العرض الكامل');return}
 if(action==='menu'){mobileOpen=!mobileOpen;render(true);return}
 if(action==='scroll'){reveal(el.dataset.target);return}
 if(action==='study-read'||action==='study-seen'){
  const lessonId=el.dataset.lesson;
  if(!lessons.some(x=>x.id===lessonId))return;
  const key=action==='study-read'?'studyRead':'studySeen';
  state[key]=state[key]||{};
  if(state[key][lessonId])delete state[key][lessonId];else state[key][lessonId]=true;
  save();render(true);toast(action==='study-read'?'تم تحديث متابعة القراءة':'تم تحديث متابعة الشرح المرئي');return
 }
 if(action==='study-star'){const t=new Date(),key=[t.getFullYear(),String(t.getMonth()+1).padStart(2,'0'),String(t.getDate()).padStart(2,'0')].join('-');state.studyStars=state.studyStars||{};if(state.studyStars[key])delete state.studyStars[key];else state.studyStars[key]=true;save();render(true);return}
 if(action==='mark'){const s=new Set(state.done);s.has(n)?s.delete(n):s.add(n);state.done=[...s].sort((a,b)=>a-b);save();render(true);toast(isDone(n)?'تم حفظ إنجاز الدرس':'أزلنا علامة الإكمال');return}
 if(action==='bookmark'){const s=new Set(state.bookmarks);s.has(n)?s.delete(n):s.add(n);state.bookmarks=[...s];save();render(true);return}
 if(action==='lesson-answer'){const q=getQuestion(n),choice=Number(el.dataset.choice);if(state.answers[q.id]===undefined){state.answers[q.id]=choice;window.MasarCoach.record(state,'lesson',q.id,choice===q.correct_option_index);save();render(true);const a=document.getElementById('practice');a?.scrollIntoView({behavior:'instant',block:'center'})}return}
 if(action==='flip'){flashFlips.has(n)?flashFlips.delete(n):flashFlips.add(n);render(true);return}
 if(action==='start-quiz'){startTest(el.dataset.week);return}
 if(action==='test-answer'){if(session){const q=questions.find(x=>x.id===session.ids[session.index]);if(session.answers[q.id]===undefined){session.answers[q.id]=Number(el.dataset.choice);state.answers[q.id]=Number(el.dataset.choice);save();render(true)}}return}
 if(action==='quiz-next'){if(session){session.index++;if(session.index>=session.ids.length)recordTest();render(true)}return}
 if(action==='quiz-restart'){const old=session;if(old){const which=old.label.startsWith('اختبار الأسبوع')?String(questions.find(q=>q.id===old.ids[0]).week):old.label.includes('الأخطاء')?'wrong':'all';startTest(which)}return}
 if(action==='quiz-end'){session=null;render(true);return}

 if(action==='export'){const data=JSON.stringify({format:'masar-progress-v1',exportedAt:new Date().toISOString(),state},null,2);const blob=new Blob([data],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='masar-my-progress.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('تم تجهيز نسخة بياناتك الاحتياطية');return}
 if(action==='import'){document.getElementById('import-file')?.click();return}
 if(action==='clear'){if(confirm('سيتم حذف تقدم الدروس والإجابات وملاحظاتك في هذا المتصفح فقط. هل أنت متأكدة؟')){state={done:[],answers:{},notes:{},bookmarks:[],history:[],lastOpened:1,visited:[],readingPositions:{},videoNotes:{},videoWatched:{},sourceNotes:{},reviewAnswers:{},practiceChecks:{},signPractice:{},activityNotes:{},activityChecks:{},reviewHistory:{},mockSession:null,mockHistory:[],uiPrefs:{focus:false}};save();render(true);toast('تمت إعادة التقدم للبداية')}return}
}
document.addEventListener('click',e=>{const shortcut=e.target.closest('a[data-lesson-target]');if(shortcut)pendingLessonTarget=shortcut.dataset.lessonTarget;if(e.target.closest('.skip')){e.preventDefault();document.getElementById('main')?.focus();return}if(e.target.closest('[data-action]'))eventClick(e);else if(e.target.closest('.sidebar a'))mobileOpen=false});
document.addEventListener('toggle',e=>{const d=e.target;if(d?.tagName!=='DETAILS'||!d.closest('#main'))return;const k=panelKey(d);if(d.open)openPanels.add(k);else openPanels.delete(k)},true);
document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!window.matchMedia||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const card=e.target.closest('.card-premium-interactive,.week-card,.action-tile,.adaptive-task,.ts-card,.study-video,.coach-review-item,.hub-guide-step');if(!card)return;const rect=card.getBoundingClientRect();card.style.setProperty('--mx',((e.clientX-rect.left)/rect.width*100).toFixed(1)+'%');card.style.setProperty('--my',((e.clientY-rect.top)/rect.height*100).toFixed(1)+'%')},{passive:true});
document.addEventListener('input',e=>{if(e.target.id==='catalog-search'){filterText=e.target.value;const el=document.getElementById('week-catalog');if(el)el.innerHTML=weeksGrid();}if(e.target.dataset.note){state.notes[e.target.dataset.note]=e.target.value;save()}if(e.target.dataset.videoNote){state.videoNotes=state.videoNotes||{};state.videoNotes[e.target.dataset.videoNote]=e.target.value;save();const jumps=e.target.closest?.('.study-video')?.querySelector('.video-time-jumps');if(jumps)jumps.outerHTML=window.MasarHub.videoTimeLinks(e.target.dataset.videoNote,e.target.value)}if(e.target.dataset.sourceNote){state.sourceNotes=state.sourceNotes||{};state.sourceNotes[e.target.dataset.sourceNote]=e.target.value;save()}if(e.target.dataset.activityNote){state.activityNotes=state.activityNotes||{};state.activityNotes[e.target.dataset.activityNote]=e.target.value;save()}});
document.addEventListener('change',async e=>{if((e.target.id==='hub-file'||e.target.id==='hub-batch')&&e.target.files?.[0]){await window.MasarHub.upload(e.target,{db:window.MasarDB,render,toast,course:COURSE});return}if(e.target.dataset.practiceId){state.practiceChecks=state.practiceChecks||{};state.practiceChecks[e.target.dataset.practiceId]=e.target.checked;save();render(true)}if(e.target.dataset.activityCheck){state.activityChecks=state.activityChecks||{};state.activityChecks[e.target.dataset.activityCheck]=e.target.checked;save();render(true)}if(e.target.id==='import-file'&&e.target.files?.[0]){try{const obj=JSON.parse(await e.target.files[0].text());if(e.target.files[0].size>5*1024*1024||obj.format!=='masar-progress-v1'||!obj.state||!Array.isArray(obj.state.done)||!obj.state.done.every(n=>Number.isInteger(n)&&n>=1&&n<=48)||!obj.state.answers||typeof obj.state.answers!=='object'||Array.isArray(obj.state.answers))throw Error('Invalid');if(confirm('هل تريدين استبدال تقدم هذا المتصفح بالنسخة المستوردة؟')){state={...state,...obj.state};save();render(true);toast('تم استيراد البيانات')}}catch(err){toast('ملف غير صالح لاستيراد تقدم مِسار')}}});
function lessonNumberFromRoute(path){const m=/^\/lesson\/(\d+)$/.exec(path||'');const n=Number(m?.[1]);return n>=1&&n<=48?n:null}
function captureReadingPosition(path=displayedRoute){const n=lessonNumberFromRoute(path);if(!n||restoringScroll)return;const y=Math.max(0,Math.round(window.scrollY||document.documentElement?.scrollTop||0));state.readingPositions=state.readingPositions||{};if(state.readingPositions[n]!==y){state.readingPositions[n]=y;save()}}
function restoreReadingPosition(){const n=lessonNumberFromRoute(route());if(!n)return;const y=Number(state.readingPositions?.[n])||0;if(y<=0)return;restoringScroll=true;requestAnimationFrame(()=>{window.scrollTo(0,y);requestAnimationFrame(()=>{restoringScroll=false})})}
window.addEventListener('scroll',()=>{if(!lessonNumberFromRoute(displayedRoute)||restoringScroll)return;clearTimeout(scrollWriteTimer);scrollWriteTimer=setTimeout(()=>captureReadingPosition(),600)},{passive:true});
window.addEventListener('hashchange',()=>{clearTimeout(scrollWriteTimer);captureReadingPosition(displayedRoute);mobileOpen=false;render();if(pendingLessonTarget&&lessonNumberFromRoute(route())){const target=pendingLessonTarget;pendingLessonTarget=null;requestAnimationFrame(()=>reveal(target,'auto'));}else{pendingLessonTarget=null;restoreReadingPosition();}if(location.hash==='#main'){document.getElementById('main')?.focus()}});
window.addEventListener('pagehide',()=>{clearTimeout(scrollWriteTimer);captureReadingPosition();state.studyStudio=state.studyStudio||{};state.studyStudio.lastVisitAt=new Date().toISOString();save()});
window.addEventListener('storage',e=>{if(e.key===baseKey){try{state={...state,...JSON.parse(e.newValue||'{}')};render(true)}catch(_){}}});
tickInterval=setInterval(()=>{window.MasarCoach?.tick(COURSE,state,save,render);window.MasarStudio.tick(state,save,render,toast)},1000);
render();restoreReadingPosition();
if(window.MasarDB){
  // Restore personal learning progress first; expensive indexing is not needed for rendering.
  window.MasarDB.loadUser().then(saved=>{
    databaseReady=true;databaseStatus='قاعدة IndexedDB جاهزة · حفظ محلي على هذا الجهاز';
    window.MasarHub?.refreshFiles(window.MasarDB,()=>{if(route()==='/sources')render(true)});
    if(!savedMirrorPresent&&!dirtyBeforeReady&&saved){
      state={...state,...saved};
      try{localStorage.setItem(baseKey,JSON.stringify(state))}catch(_){}
      render(true);restoreReadingPosition();
    } else save();
    const status=document.getElementById('db-status');if(status)status.textContent=databaseStatus;
  }).catch(e=>{
    databaseStatus='IndexedDB غير متاحة · تم استخدام التخزين الاحتياطي المحلي';
    console.warn('MASAR database unavailable',e);
    const status=document.getElementById('db-status');if(status)status.textContent=databaseStatus;
  }).finally(()=>{
    const seed=()=>window.MasarDB.seedReference(COURSE).catch(e=>console.warn('Course index unavailable',e));
    if(typeof window.requestIdleCallback==='function')window.requestIdleCallback(seed,{timeout:3500});
    else setTimeout(seed,500);
  });
}
})();
