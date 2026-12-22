/* MASAR Study Coach — learning activities, spaced reflection and non-official mock exam.
   Source-of-truth: course.json. This is study support, not accredited driving evaluation. */
(function(){
'use strict';
const E=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DAY=24*60*60*1000;
const UI=window.MasarUI;
const toId=l=>String(l.id||'').replace('LES-','ACT-');
const nOf=id=>Number(String(id).split('-').pop());
const allQuestions=c=>(c.review_questions||[]).concat(c.questions||[]);
let mockPosition=0;
function record(state,kind,id,correct,now=Date.now()){
 const key=kind+':'+id;state.reviewHistory=state.reviewHistory||{};
 const old=state.reviewHistory[key]||{correctStreak:0,attempts:0,wrong:0};
 const streak=correct?Math.min(10,(old.correctStreak||0)+1):0;
 const days=correct?[0,1,3,7,14,30,60][Math.min(streak,6)]:0;
 state.reviewHistory[key]={kind,id,attempts:(old.attempts||0)+1,wrong:(old.wrong||0)+(correct?0:1),correctStreak:streak,lastCorrect:!!correct,lastReviewedAt:new Date(now).toISOString(),nextDueAt:new Date(now+days*DAY).toISOString()};
}
function activityBlock(course,lesson,state){
 const a=(course.lesson_activities||[]).find(x=>x.lesson_id===lesson.id);
 if(!a)return '';
 const done=!!state.activityChecks?.[a.id],note=state.activityNotes?.[a.id]||'';
 return '<div class="coach-activity"><p class="coach-activity-intro">الهدف فهم القرار، مو حفظ جواب جاهز. اكتبي ما لاحظتِه بصياغتك.</p><ol class="m-asks coach-prompts"><li><small>لاحظي</small><b>'+E(a.observation)+'</b></li><li><small>فكّري</small><b>'+E(a.reasoning)+'</b></li><li><small>تحققي</small><b>'+E(a.verification)+'</b></li></ol><label class="m-notes coach-notes"><span>إجابتي وملاحظاتي</span><textarea data-activity-note="'+E(a.id)+'" placeholder="وش لاحظت؟ وش القرار الأنسب؟ وش أحتاج أتأكد منه قبل التطبيق؟" rows="4">'+E(note)+'</textarea></label><label class="m-check coach-check"><input type="checkbox" data-activity-check="'+E(a.id)+'" '+(done?'checked':'')+'/><span>راجعت الأسئلة وكتبت ما فهمته</span></label><p class="m-mu m-sm">نشاط تفكير ذاتي غير مصحّح آليًا، وليس شهادة إتقان. المواقف العملية تحتاج إشرافًا ومصدرًا معتمدًا.</p></div>';
}
function masterySnapshot(course,state){
 const history=state.reviewHistory||{};
 return (course.lessons||[]).map(lesson=>{
  const activity=(course.lesson_activities||[]).find(a=>a.lesson_id===lesson.id);
  const question=(course.questions||[]).find(q=>q.lesson_id===lesson.id);
  const practiced=!!(activity&&state.activityChecks?.[activity.id]);
  const result=question?history['lesson:'+question.id]:null;
  const correctStreak=result?.correctStreak||0;
  const level=!result?(practiced?'تمرين ذاتي فقط':'لم يُختبر'):!result.lastCorrect?'يحتاج مراجعة':correctStreak>=3?'إجابات متكررة':'فهم قيد التثبيت';
  return {lesson,level,practiced,correctStreak};
 });
}
function reviewPage(course,state){
 const all=state.reviewHistory||{},now=Date.now(),items=Object.values(all);
 const due=items.filter(x=>new Date(x.nextDueAt).getTime()<=now || !x.lastCorrect).sort((a,b)=>(Number(a.lastCorrect)-Number(b.lastCorrect))||new Date(a.nextDueAt)-new Date(b.nextDueAt));
 const weak=items.filter(x=>!x.lastCorrect || x.correctStreak===0).length;
 const completed=(course.lesson_activities||[]).filter(x=>state.activityChecks?.[x.id]).length;
 const mastery=masterySnapshot(course,state);
 const stable=mastery.filter(x=>x.level==='إجابات متكررة').length;
 const building=mastery.filter(x=>x.level==='فهم قيد التثبيت').length;
 const untested=mastery.filter(x=>x.level==='لم يُختبر'||x.level==='تمرين ذاتي فقط').length;
 const overdue=due.slice(0,24).map(x=>{
 let t='',link='';
 if(x.kind==='sign'){const sg=(course.sign_library||[]).find(y=>y.id===x.id);t=sg?'لوحة: '+sg.title:'إشارة '+x.id;link='#/traffic-signs'}
 else if(x.kind==='bank'){const q=(course.review_questions||[]).find(y=>y.id===x.id);t=q?q.question:'سؤال '+x.id;link='#/practice-quiz'}
 else {const q=(course.questions||[]).find(y=>y.id===x.id);const l=(course.lessons||[]).find(y=>y.id===q?.lesson_id);t=l?'درس: '+l.title:'سؤال الدرس '+x.id;link='#/lesson/'+(l?.order||1)}
 return '<li><a class="m-rowlink" href="'+link+'"><span class="m-num '+(x.lastCorrect?'':'m-num-red')+'" aria-hidden="true">'+UI.icon(x.lastCorrect?'time':'reset',19)+'</span><span><b>'+E(t)+'</b><small>'+(x.lastCorrect?'حان وقت المراجعة':'آخر إجابة خطأ')+'، '+UI.plural(x.attempts,'محاولة واحدة','محاولتان','محاولات','محاولة')+'</small></span><span class="m-go">'+UI.icon('next',17)+'</span></a></li>';
 }).join('');
 const notDone=(course.lesson_activities||[]).filter(x=>!state.activityChecks?.[x.id]).slice(0,5);
 const needs=mastery.filter(x=>x.level==='يحتاج مراجعة').length,total=(course.lesson_activities||[]).length;
 const tones={'إجابات متكررة':'done','فهم قيد التثبيت':'half','يحتاج مراجعة':'bad'},toneOf=n=>tones[mastery[n-1]?.level]||'';
 const legend=[['done',stable,'ثبتت'],['half',building,'قيد التثبيت'],['bad',needs,'تحتاج مراجعة'],['',untested,'ما انختبرت']].filter(x=>x[0]!=='bad'||x[1]).map(([c,n,t])=>'<li><i class="m-cell '+c+'"></i><b>'+n+'</b> '+t+'</li>').join('');
 return '<section class="m-review"><h1 class="m-h1">خطتي لمراجعة أخطائي</h1><p class="m-lead">كل جواب صحيح يبعد موعد المراجعة، والخطأ يرجّعه لليوم.</p>'
 +'<section class="m-pan m-how" aria-labelledby="how-title"><h2 id="how-title">كيف تعمل المراجعة؟</h2><picture><source media="(max-width:700px)" srcset="./assets/ui/review-phone.webp"><img src="./assets/ui/review.webp" width="2000" height="560" alt="طريق عليه أربع لوحات: يوم، ثم 3 أيام، ثم 7 أيام، ثم فترة أطول"></picture><ul class="m-how-key"><li><span class="m-dot-ok">'+UI.icon('check',17)+'</span>جواب صحيح: توصلين للوحة الأبعد</li><li><span class="m-dot-no">'+UI.icon('reset',17)+'</span>جواب خطأ: ترجعين لبداية الطريق</li></ul></section>'
 +'<section class="m-pan m-pad-all"><ul class="m-counts"><li><b>'+due.length+'</b><span>حان وقتها</span></li><li><b>'+weak+'</b><span>أخطأتِ فيها</span></li><li><b>'+completed+' من '+total+'</b><span>تدريب راجعتيه</span></li></ul><div class="m-row m-mastery"><h3>مؤشر تثبيت الفهم</h3><ul class="m-legend">'+legend+'</ul></div>'+UI.cells(toneOf,stable+' درسًا ثبتت، و'+building+' قيد التثبيت، و'+needs+' تحتاج مراجعة، و'+untested+' ما انختبرت','m-cells-line')+'<p class="m-mu m-sm">مؤشر غير رسمي يعتمد على آخر إجابة وعدد مرات الصح المتتالية، ولا يقيس القيادة العملية.</p></section>'
 +'<section class="m-sec" aria-labelledby="due-title"><div class="m-head"><h2 id="due-title">راجعي الآن</h2></div>'+(overdue?'<ul class="m-pan m-rows">'+overdue+'</ul>':'<div class="m-pan m-empty"><div><h3>ما عندك مراجعة مستحقة</h3><p class="m-mu">سؤال واحد يبدأ أول دورة.</p><div class="m-acts"><a class="m-btn m-pri" href="#/quiz">خذي اختبارًا</a><a class="m-btn" href="#/traffic-signs">مكتبة اللوحات</a></div></div>'+UI.obj('cards')+'</div>')+'</section>'
 +(notDone.length?'<section class="m-sec" aria-labelledby="act-title"><div class="m-head"><h2 id="act-title">أنشطة دروس ما راجعتيها</h2></div><ul class="m-pan m-rows">'+notDone.map((a,i)=>'<li><a class="m-rowlink" href="#/lesson/'+nOf(a.lesson_id)+'" data-lesson-target="coach-activity"><span class="m-num '+(i?'m-num-line':'')+'" aria-hidden="true">'+nOf(a.lesson_id)+'</span><span><b><span class="m-hide">الدرس '+nOf(a.lesson_id)+': </span>'+E(a.title)+'</b><small>تدريب التفكير والملاحظات</small></span><span class="m-go">'+UI.icon('next',17)+'</span></a></li>').join('')+'</ul></section>':'')
 +'<div class="m-acts m-review-end"><a href="#/mock-exam" class="m-btn">محاكاة اختبار غير رسمي'+UI.icon('go')+'</a><p class="m-mu m-sm">تقدرين تصدّرين بيانات المراجعة من الإعدادات.</p></div></section>';
}
function makeMock(course,mode='learning'){
 const review=(course.review_questions||[]).slice(),lesson=(course.questions||[]).slice();
 function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const ids=shuffle([...shuffle(review).slice(0,10),...shuffle(lesson).slice(0,10)]).map(x=>x.id);
 return {id:'MOCK-'+Date.now(),questionIds:ids,answers:{},startedAt:Date.now(),timeLimitMs:25*60*1000,finishedAt:null,score:null,status:'active',feedbackMode:mode==='simulation'?'simulation':'learning'};
}
function elapsed(m,now=Date.now()){return Math.max(0,Math.ceil((m.startedAt+m.timeLimitMs-now)/1000))}
function finishMock(state,course,now=Date.now()){
 const m=state.mockSession;if(!m||m.status!=='active')return false;
 const qs=new Map(allQuestions(course).map(q=>[q.id,q]));
 const score=m.questionIds.reduce((sum,id)=>sum+(Number.isInteger(m.answers[id])&&m.answers[id]===qs.get(id)?.correct_option_index?1:0),0);
 m.finishedAt=now;m.score=score;m.status='finished';
 for(const id of m.questionIds){const q=qs.get(id);if(q&&Number.isInteger(m.answers[id]))record(state,course.review_questions.some(x=>x.id===id)?'bank':'lesson',id,m.answers[id]===q.correct_option_index,now)}
 state.mockHistory=state.mockHistory||[];state.mockHistory.push({id:m.id,score,total:m.questionIds.length,finishedAt:new Date(now).toISOString(),durationSec:Math.round((now-m.startedAt)/1000)});
 state.mockHistory=state.mockHistory.slice(-20);
 return true;
}
function pageMock(course,state){
 let m=state.mockSession;
 const past=state.mockHistory||[];
 const mode=m?.feedbackMode||'learning';
 let head='<h1 class="page-title">محاكاة اختبار نظري</h1><p class="sub">20 سؤالًا تدريبيًا في 25 دقيقة (إعداد داخل «مسار» وليس مدة أو عددًا رسميًا للاختبار السعودي). الخيارات من بنكنا التعليمي، ولم نؤكد تطابقها مع أسئلة المدارس.</p>';
 if(!m){return '<section class="coach-page">'+head+'<div class="coach-mock-intro"><h2>اختاري طريقة الحل</h2><p>نفس بنك الـ20 سؤالًا، لكن عندك وضع تعلّم يصحح فورًا ووضع محاكاة يؤجل التصحيح للنهاية.</p><div class="coach-mode-grid"><button type="button" class="coach-mode-card is-learning" data-action="coach-mock-start" data-mode="learning"><strong>وضع التعلّم</strong><span>صح/خطأ فورًا + سبب مختصر بعد كل إجابة</span></button><button type="button" class="coach-mode-card" data-action="coach-mock-start" data-mode="simulation"><strong>وضع المحاكاة</strong><span>بدون تصحيح أثناء الحل؛ النتيجة والتفسير في النهاية</span></button></div></div>'+history(past)+'</section>'}
 if(m.status==='finished'){
  const all=new Map(allQuestions(course).map(q=>[q.id,q]));const wrong=m.questionIds.filter(id=>!Number.isInteger(m.answers[id])||m.answers[id]!==all.get(id)?.correct_option_index);
  return '<section class="coach-page">'+head+'<div class="coach-mock-result"><strong>'+m.score+' <small>/ '+m.questionIds.length+'</small></strong><h2>نتيجة تدريبية شخصية</h2><p>لا تساوي نجاحًا أو رسوبًا رسميًا. هذه الملاحظات تساعدك على فهم الإجابات.</p><button type="button" class="btn btn-primary" data-action="coach-mock-new" data-mode="'+mode+'">نموذج جديد بنفس الوضع</button></div><h2 class="coach-section-heading">الأسئلة التي تحتاج مراجعة ('+wrong.length+')</h2><div class="coach-review-list">'+(wrong.length?wrong.map(id=>{const q=all.get(id);if(!q)return '';return '<article class="coach-mock-mistake"><strong>'+E(q.question)+'</strong><p>الإجابة: '+E(q.options[q.correct_option_index])+'</p><small>'+E(q.rationale||q.explanation||'راجعي درس المفهوم.')+'</small><a href="#/lesson/'+nOf(q.lesson_id)+'">الدرس المرتبط ←</a></article>'}).join(''):'<div class="coach-empty">جميع إجاباتك صحيحة في هذا النموذج. جربي نموذجًا آخر لأن تذكر هذه الأسئلة لا يضمن تغطية الاختبار الحقيقي.</div>')+'</div>'+history(past)+'</section>';
 }
 const qs=new Map(allQuestions(course).map(q=>[q.id,q])),idx=Math.max(0,Math.min(m.questionIds.length-1,mockPosition));const q=qs.get(m.questionIds[idx]);if(!q)return '<p>تعذر العثور على سؤال من هذه الجلسة. يُرجى بدء نموذج جديد.</p>';
 const remain=elapsed(m),chosen=m.answers[q.id],answered=Object.keys(m.answers).length,immediate=mode!=='simulation',instantDone=immediate&&Number.isInteger(chosen),instantCorrect=instantDone&&chosen===q.correct_option_index;
 return '<section class="coach-page">'+head+'<div class="coach-mock-mode-pill '+(immediate?'learning':'simulation')+'">'+(immediate?'وضع التعلّم · تصحيح فوري':'وضع المحاكاة · التصحيح بالنهاية')+'</div><div class="coach-mock-top"><div><strong>سؤال '+(idx+1)+' من '+m.questionIds.length+'</strong><small>'+answered+' سؤال تمت الإجابة عنه</small></div><div class="coach-clock" id="coach-mock-clock" role="timer" aria-live="off">'+formatTime(remain)+'</div></div><div class="coach-mock-progress"><span style="width:'+(answered/m.questionIds.length*100)+'%"></span></div><article class="coach-mock-question"><h2>'+E(q.question)+'</h2><div class="coach-mock-options">'+q.options.map((answer,j)=>'<button type="button" data-action="coach-mock-answer" data-option="'+j+'" class="'+(chosen===j?'active ':'')+(instantDone?(j===q.correct_option_index?'is-correct':chosen===j?'is-wrong':''):'')+'" aria-pressed="'+(chosen===j)+'" '+(instantDone?'disabled':'')+'>'+String.fromCharCode(65+j)+' · '+E(answer)+'</button>').join('')+'</div>'+(instantDone?'<div class="coach-live-feedback '+(instantCorrect?'correct':'wrong')+'" role="status"><strong>'+(instantCorrect?'صح ✓':'مو صحيح — الإجابة الصحيحة موضحة بالأخضر')+'</strong><small>'+E(q.rationale||q.explanation||'راجعي تفسير المفهوم في الدرس المرتبط.')+'</small><a href="#/lesson/'+nOf(q.lesson_id)+'">راجعي الدرس المرتبط ←</a></div>':'')+'<div class="coach-mock-nav"><button data-action="coach-mock-prev" type="button" class="btn btn-outline" '+(idx===0?'disabled':'')+'>السابق</button><button data-action="coach-mock-next" type="button" class="btn btn-outline" '+(idx===m.questionIds.length-1?'disabled':'')+'>التالي ←</button></div><div class="coach-mock-tiles" aria-label="الانتقال بين الأسئلة">'+m.questionIds.map((id,i)=>'<button type="button" aria-label="السؤال '+(i+1)+'" class="'+(i===idx?'selected ':'')+(Number.isInteger(m.answers[id])?'done':'')+'" data-action="coach-mock-jump" data-index="'+i+'">'+(i+1)+'</button>').join('')+'</div><p class="coach-disclaimer">ينتهي المؤقت بعد 25 دقيقة حسب ساعة جهازك؛ يمكن إنهاء النموذج قبلها. '+(immediate?'في وضع التعلّم يظهر التصحيح والسبب مباشرة بعد أول اختيار.':'في وضع المحاكاة لن يظهر التصحيح قبل التسليم.')+'</p><button type="button" class="btn btn-primary" data-action="coach-mock-finish">إنهاء وتصحيح النموذج ('+answered+'/'+m.questionIds.length+')</button></article></section>';
}
function history(past){return past.length?'<section class="coach-mock-history"><h2>محاولاتي السابقة</h2>'+past.slice(-5).reverse().map(x=>'<div><strong>'+x.score+' / '+x.total+'</strong><span>'+E(new Date(x.finishedAt).toLocaleDateString('ar-SA'))+'</span></div>').join('')+'</section>':''}
function formatTime(seconds){let s=Math.max(0,Number(seconds)||0);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function tick(course,state,save,render){
 const m=state.mockSession;if(!m||m.status!=='active')return;
 const seconds=elapsed(m);const el=document.getElementById('coach-mock-clock');if(el)el.textContent=formatTime(seconds);
 if(seconds===0){finishMock(state,course);save();if(location.hash==='#/mock-exam')render(true)}
}
function click(action,el,ctx){
 const s=ctx.state,c=ctx.course,m=s.mockSession;
 if(action==='coach-mock-start'||action==='coach-mock-new'){s.mockSession=makeMock(c,el.dataset.mode||m?.feedbackMode||'learning');mockPosition=0;ctx.save();ctx.render(false);return true}
 if(!m||m.status!=='active')return false;
 if(action==='coach-mock-answer'){
  const qid=m.questionIds[mockPosition],q=allQuestions(c).find(q=>q.id===qid),option=Number(el.dataset.option);
  if((m.feedbackMode||'learning')!=='simulation'&&Number.isInteger(m.answers[qid]))return true;
  if(q&&Number.isInteger(option)&&option>=0&&option<q.options.length){m.answers[qid]=option;ctx.save();ctx.render(true)}return true
 }
 if(action==='coach-mock-next'){mockPosition=Math.min(m.questionIds.length-1,mockPosition+1);ctx.render(true);return true}
 if(action==='coach-mock-prev'){mockPosition=Math.max(0,mockPosition-1);ctx.render(true);return true}
 if(action==='coach-mock-jump'){mockPosition=Math.max(0,Math.min(m.questionIds.length-1,Number(el.dataset.index)||0));ctx.render(true);return true}
 if(action==='coach-mock-finish'){if(confirm('إنهاء النموذج وإظهار النتيجة؟')){finishMock(s,c);ctx.save();ctx.render(false)}return true}
 return false;
}
window.MasarCoach=Object.freeze({activityBlock,reviewPage,pageMock,record,tick,click,finishMock,masterySnapshot});
})();