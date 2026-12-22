const fs=require('fs'), vm=require('vm');
const course=JSON.parse(fs.readFileSync(__dirname+'/data/course.json','utf8'));
if(course.weeks.length!==16||course.lessons.length!==48||course.questions.length!==48) throw Error('Curriculum count mismatch');
const lessons=new Set(course.lessons.map(l=>l.id)), weeks=new Set(course.weeks.map(w=>w.id));
for(const l of course.lessons) if(!weeks.has(l.week_id)) throw Error('Orphan lesson: '+l.id);
for(const q of course.questions) if(!lessons.has(q.lesson_id)||!Array.isArray(q.options)||q.correct_option_index<0||q.correct_option_index>=q.options.length) throw Error('Invalid question: '+q.id);
const text=fs.readFileSync(__dirname+'/app.js','utf8');
const elements={};let documentHandlers={},windowHandlers={},saved={};
function element(id){return elements[id]|| (elements[id]={id,innerHTML:'',textContent:id==='course-data'?JSON.stringify(course):'',classList:{add(){},remove(){}},scrollIntoView(){},focus(){}})}
const context={console,Math,Date,Number,String,Array,Set,Object,JSON,URL,Blob,
 document:{getElementById:element,addEventListener(t,fn){documentHandlers[t]=fn},createElement(){return element('tmp')},body:{append(){}}},
 window:{scrollTo(){},addEventListener(t,fn){windowHandlers[t]=fn}},
 location:{hash:'#/home'},localStorage:{getItem(k){return saved[k]||null},setItem(k,v){saved[k]=v}},
 setInterval(){return 1},setTimeout(){return 1},clearTimeout(){},confirm(){return true}};
vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/masar-ui.js','utf8'),context,{timeout:3000});vm.runInContext(fs.readFileSync(__dirname+'/visuals.js','utf8'),context,{timeout:3000});vm.runInContext(fs.readFileSync(__dirname+'/study-hub.js','utf8'),context,{timeout:3000});vm.runInContext(fs.readFileSync(__dirname+'/traffic-signs.js','utf8'),context,{timeout:3000});vm.runInContext(fs.readFileSync(__dirname+'/study-coach.js','utf8'),context,{timeout:3000});
for(const g of ['lesson-guides-core.js','lesson-guides-01.js','lesson-guides-02.js','lesson-guides-03.js','lesson-guides-04.js']){
 vm.runInContext(fs.readFileSync(__dirname+'/'+g,'utf8'),context,{timeout:3000});
}
if(context.window.MasarGuides.getCount()!==48)throw Error('Expanded guides missing');vm.runInContext(fs.readFileSync(__dirname+'/learning-studio.js','utf8'),context,{timeout:3000});vm.runInContext(text,context,{timeout:3000});
for(const [hash,label] of [['#/home','مسارك لتعلّم القيادة'],['#/weeks','خريطة مشوارك'],['#/week/7','أولوية الدخول إلى الدوار'],['#/lesson/26','مسافة التوقف'],['#/quiz','مركز الاختبارات'],['#/cards','بطاقات تثبيت المعلومات'],['#/notes','دفتر مذاكرتي'],['#/visuals','المكتبة المرئية'],['#/settings','إعدادات المذاكرة']]){
 context.location.hash=hash;windowHandlers.hashchange();
 if(!element('app').innerHTML.includes(label))throw Error('Missing route '+hash);
 console.log('PASS',hash);
}
context.location.hash='#/lesson/1';windowHandlers.hashchange();
const click=(dataset)=>documentHandlers.click({target:{closest(selector){return selector==='[data-action]'?{dataset}:null}}});
click({action:'mark',id:'1'});if(!saved['masar-driving-v1'].includes('"done":[1]'))throw Error('Save progress failed');
click({action:'lesson-answer',id:'1',choice:'1'});if(!saved['masar-driving-v1'].includes('"QUIZ-001":1'))throw Error('Save answer failed');
console.log('PASS progress and answer persistence');
context.location.hash='#/weeks';windowHandlers.hashchange();
const clickFilter=value=>click({action:'filter-weeks',filter:value});
clickFilter('current');
if(!element('app').innerHTML.includes('data-week="1"')||element('app').innerHTML.includes('data-week="2"'))throw Error('In-progress week filter failed');
clickFilter('completed');
if(!element('app').innerHTML.includes('ما فيه أسابيع هنا حاليًا'))throw Error('Completed filter empty state failed');
clickFilter('all');
if(!element('app').innerHTML.includes('data-week="16"'))throw Error('All weeks filter failed');
console.log('PASS interactive catalog filters');
context.location.hash='#/lesson/19';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('نفهمها أولًا')||!element('app').innerHTML.includes('assets/ui/roundabout1.webp')||!element('app').innerHTML.includes('الدخول الآمن إلى الدوار'))throw Error('Roundabout lesson diagram missing');
click({action:'visual-step',visual:'VIS-ROUNDABOUT',step:'2'});
if(!element('app').innerHTML.includes('المرحلة 3 من 3'))throw Error('Diagram stage interaction failed');
context.location.hash='#/lesson/14';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('خط متقطع'))throw Error('Road-marking diagram missing');
context.location.hash='#/lesson/31';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('حركة السيارة عند الرجوع'))throw Error('Parking diagram missing');
console.log('PASS visual learning diagrams and stage navigation');

context.location.hash='#/visuals';windowHandlers.hashchange();if(!element('app').innerHTML.includes('مقاطع الفيديو في مِسار')||!element('app').innerHTML.includes('موقف تفاعلي'))throw Error('Visual library missing');console.log('PASS visual learning library');

context.location.hash='#/lesson/35';windowHandlers.hashchange();if(!element('app').innerHTML.includes('J36565XrCk4')||!element('app').innerHTML.includes('Peyh1mXONAU')||!element('app').innerHTML.includes('video-load'))throw Error('Verified video resources missing');console.log('PASS direct-source video lesson links');
let loadedFrame=null;
const player={replaceChildren(el){loadedFrame=el}};
const playButton={dataset:{action:'video-load',video:'J36565XrCk4',title:'مهارة X'},closest(selector){return selector==='.video-player'?player:null}};
const oldCreate=context.document.createElement;
context.document.createElement=()=>({setAttribute(){},loading:null,src:'',title:'',referrerPolicy:''});
documentHandlers.click({target:{closest(selector){return selector==='[data-action]'?playButton:null}}});
context.document.createElement=oldCreate;
if(!loadedFrame||loadedFrame.src!=='https://www.youtube-nocookie.com/embed/J36565XrCk4'||loadedFrame.loading!=='lazy')throw Error('Click-to-load video does not work');
console.log('PASS click-to-load privacy-enhanced video player');

context.location.hash='#/practice-quiz';windowHandlers.hashchange();if(!element('app').innerHTML.includes('تجميعات وأسئلة المراجعة')||!element('app').innerHTML.includes('SIG-01'))throw Error('Training bank missing');if(!element('app').innerHTML.includes('data-visual-key="warning"'))throw Error('Review visual missing');const hubSource=fs.readFileSync(__dirname+'/study-hub.js','utf8');for(const key of new Set(course.review_questions.map(q=>q.visual_key))){if(!hubSource.includes("k==='"+key+"'"))throw Error('Unhandled review visual key: '+key)}console.log('PASS original quiz bank and complete visual-key coverage');
context.location.hash='#/practice-checklist';windowHandlers.hashchange();if(!element('app').innerHTML.includes('قائمة المهارات العملية')||!element('app').innerHTML.includes('PRA-1:0'))throw Error('Practical checklist missing');if(!element('app').innerHTML.includes('نماذج أخطاء التقييم العملي')||!element('app').innerHTML.includes('FAULT-16') && !element('app').innerHTML.includes('الخروج من الموقف'))throw Error('Practical fault groups missing');console.log('PASS practical checklist');
context.location.hash='#/sources';windowHandlers.hashchange();if(!element('app').innerHTML.includes('المصادر وملفاتي الخاصة')||!element('app').innerHTML.includes('DOC-NAZAWI')||!element('app').innerHTML.includes('صفحة 39'))throw Error('Private source index missing');if(element('app').innerHTML.includes('data-action="hub-pick"')||element('app').innerHTML.includes('data-action="hub-batch-pick"'))throw Error('Sources still require manual upload');if(!element('app').innerHTML.includes('عرض شرح الموضع')||!element('app').innerHTML.includes('source-visual-preview'))throw Error('Self-contained source previews missing');console.log('PASS source index, visual previews and no-upload workflow');
documentHandlers.input({target:{dataset:{videoNote:'VIDEO-QUDS-X'},value:'الدقيقة 01:20: تعليم خاص'}});if(!saved['masar-driving-v1'].includes('الدقيقة 01:20'))throw Error('Video notes were not persisted');console.log('PASS per-video note persistence');

context.location.hash='#/study-guide';windowHandlers.hashchange();if(!element('app').innerHTML.includes('كيف أذاكر وأفهم السواقة'))throw Error('Study guide missing');
context.location.hash='#/paper-practice';windowHandlers.hashchange();if(!element('app').innerHTML.includes('اختبار ورقي تجريبي')||!element('app').innerHTML.includes('طباعة نموذج الأسئلة'))throw Error('Printable practice missing');if(!element('app').innerHTML.includes('36 سؤالًا'))throw Error('Printed paper count stale');console.log('PASS study guide and 36-question paper assessment');if(!element('app').innerHTML.includes('paper-visual'))throw Error('Paper practice visuals missing');

context.location.hash='#/lesson/19';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('المراجع وصفحات الدرس')||!element('app').innerHTML.includes('data-action="hub-source-summary"'))throw Error('Self-contained lesson source reading missing');
if(element('app').innerHTML.includes('data-action="hub-pick"'))throw Error('Lesson still asks for manual PDF upload');
console.log('PASS per-lesson source summaries without manual upload');
context.location.hash='#/practice-quiz';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('أخطائي')||!element('app').innerHTML.includes('غير المحلول')||!element('app').innerHTML.includes('راجعي الدرس المرتبط'))throw Error('Mistakes filters and lesson links absent');
console.log('PASS targeted mistakes review, per-question notes, chapter back-links');

context.location.hash='#/traffic-signs';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('إشارات المرور')||!element('app').innerHTML.includes('SG-01'))throw Error('Signs gallery not rendered');
click({action:'sign-open',id:'SG-01'});
if(!element('app').innerHTML.includes('توقف كامل')||!element('app').innerHTML.includes('راجعي درسها'))throw Error('Sign detail incomplete');
click({action:'sign-back'});
click({action:'sign-mode',mode:'quiz'});
if(!element('app').innerHTML.includes('وش معنى هذه اللوحة؟'))throw Error('Sign recognition quiz absent');
// First quiz is SG-01. Test a wrong answer persists and is explainable.
const visibleSignChoices=[...element('app').innerHTML.matchAll(/data-action="sign-answer" data-choice="([^"]+)"/g)].map(m=>m[1]);
const wrongSignChoice=visibleSignChoices.find(id=>id!=='SG-01');
if(!wrongSignChoice)throw Error('Sign quiz must show a valid incorrect option alongside SG-01');
click({action:'sign-answer',choice:wrongSignChoice});
if(!saved['masar-driving-v1'].includes('"SG-01"'))throw Error('Sign review result not persisted');
if(!element('app').innerHTML.includes('الإجابة الصحيحة مرتبطة بلوحة: قف'))throw Error('Wrong-answer explanation absent');
click({action:'sign-filter',filter:'mistakes'});
if(!element('app').innerHTML.includes('وش معنى هذه اللوحة؟'))throw Error('Mistakes-only quiz not available');
click({action:'sign-answer',choice:'SG-01'});
if(!element('app').innerHTML.includes('صح!'))throw Error('Correcting prior mistake failed');
console.log('PASS traffic signs gallery, filtered quizzes, locally saved answers and retry');

context.location.hash='#/practice-quiz';windowHandlers.hashchange();
click({action:'hub-filter',topic:'new'});
if(!element('app').innerHTML.includes('SIG-01'))throw Error('First unanswered question missing');
click({action:'hub-answer',qid:'SIG-01',answer:'0'});
if(!element('app').innerHTML.includes('إجابتك صحيحة')||!element('app').innerHTML.includes('SIG-01'))throw Error('Unanswered filter hides explanation immediately');
click({action:'hub-next'});
if(!element('app').innerHTML.includes('SIG-02'))throw Error('Unanswered filter did not advance to next unattempted question');
click({action:'hub-answer',qid:'SIG-02',answer:'0'});
if(!element('app').innerHTML.includes('راجعي المعلومة'))throw Error('Wrong-answer feedback missing');
click({action:'hub-filter',topic:'wrong'});
if(!element('app').innerHTML.includes('SIG-02'))throw Error('Mistakes-only filter cannot revisit saved wrong answer');
click({action:'hub-answer',qid:'SIG-02',answer:'1'});
if(!element('app').innerHTML.includes('إجابتك صحيحة')||!element('app').innerHTML.includes('SIG-02'))throw Error('Correcting a mistake must show explanation before removal');
click({action:'hub-next'});
if(!element('app').innerHTML.includes('لا توجد أسئلة هنا حاليًا'))throw Error('Corrected mistake should leave wrong-answer list');
console.log('PASS practice quiz keeps answer feedback visible across dynamic filters');

context.location.hash='#/lesson/1';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('data-activity-note="ACT-001"')||!element('app').innerHTML.includes('على سيارة مطفأة'))throw Error('Dedicated lesson activity is missing');
documentHandlers.input({target:{id:'',dataset:{activityNote:'ACT-001'},value:'لاحظت الفرامل والحزام قبل القيادة'}});
if(!saved['masar-driving-v1'].includes('لاحظت الفرامل والحزام'))throw Error('Exercise notes not saved');
documentHandlers.change({target:{id:'',dataset:{activityCheck:'ACT-001'},checked:true}});
if(!saved['masar-driving-v1'].includes('"ACT-001":true'))throw Error('Exercise completion not saved');
context.location.hash='#/review';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('خطتي لمراجعة أخطائي')||!element('app').innerHTML.includes('1 من 48'))throw Error('Spaced-review dashboard not loading activity completion');
if(!element('app').innerHTML.includes('راجعي الآن'))throw Error('Review list did not render');
context.location.hash='#/mock-exam';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('محاكاة اختبار نظري'))throw Error('Mock exam page missing');
click({action:'coach-mock-start'});
let mm=JSON.parse(saved['masar-driving-v1']).mockSession;
if(!mm||mm.questionIds.length!==20||mm.timeLimitMs!==1500000||mm.status!=='active')throw Error('Mock exam session not saved');
if(element('app').innerHTML.includes('الإجابة المناسبة:'))throw Error('Exam leaked solution before submission');
click({action:'coach-mock-answer',option:'1'});
mm=JSON.parse(saved['masar-driving-v1']).mockSession;
if(Object.keys(mm.answers).length!==1)throw Error('Mock answer was not saved');
click({action:'coach-mock-next'});
if(!element('app').innerHTML.includes('سؤال 2 من 20'))throw Error('Mock exam next navigation broken');
context.location.hash='#/home';windowHandlers.hashchange();
context.location.hash='#/mock-exam';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('سؤال 2 من 20'))throw Error('Mock exam not resumable on route change');
click({action:'coach-mock-finish'});
let finalState=JSON.parse(saved['masar-driving-v1']);
if(finalState.mockSession.status!=='finished'||finalState.mockHistory.length!==1||typeof finalState.mockSession.score!=='number')throw Error('Mock exam result not persisted');
if(!element('app').innerHTML.includes('نتيجة تدريبية شخصية'))throw Error('Exam feedback not rendered');
console.log('PASS all 48 original lesson activities, saved reflections, spaced-review dashboard, and resumable timed mock exam');


// Regression: repeated answers are not presented as validated driving mastery.
const masteryCourse={
 lessons:[{id:'LES-900'}],
 questions:[{id:'QUIZ-900',lesson_id:'LES-900'}],
 lesson_activities:[{id:'ACT-900',lesson_id:'LES-900'}]
};
const masterySnapshot=context.window.MasarCoach.masterySnapshot;
if(typeof masterySnapshot!=='function')throw Error('Mastery snapshot is unavailable');
const masteryState={activityChecks:{'ACT-900':true},reviewHistory:{}};
const level=()=>masterySnapshot(masteryCourse,masteryState)[0].level;
if(level()!=='تمرين ذاتي فقط')throw Error('An unchecked quiz cannot count as learned');
for(let i=0;i<3;i++)context.window.MasarCoach.record(masteryState,'lesson','QUIZ-900',true,Date.now()+i*1000);
if(level()!=='إجابات متكررة')throw Error('Correct repeats label must not claim validated mastery');
context.window.MasarCoach.record(masteryState,'lesson','QUIZ-900',false);
if(level()!=='يحتاج مراجعة')throw Error('A wrong answer must reset the repeated answer indicator');
console.log('PASS study indicator distinguishes self-study, repeated answers and regression after an error');


// Learning Studio: visible guidance, progress tracking and soft stars survive a rerender.
context.location.hash='#/home';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('m-steps')||!element('app').innerHTML.includes('m-star-days')||!element('app').innerHTML.includes('m-stops'))throw Error('Learning Studio dashboard is missing');
click({action:'study-star'});
if(!JSON.parse(saved['masar-driving-v1']).studyStars || Object.values(JSON.parse(saved['masar-driving-v1']).studyStars).filter(Boolean).length!==1)throw Error('Daily study star was not persisted');
click({action:'study-star'});
if(Object.values(JSON.parse(saved['masar-driving-v1']).studyStars).filter(Boolean).length!==0)throw Error('Optional daily study star cannot be reversed');
context.location.hash='#/lesson/2';windowHandlers.hashchange();
if(!element('app').innerHTML.includes('lesson-journey')||!element('app').innerHTML.includes('data-action="study-read"'))throw Error('Guided lesson checklist is missing');
click({action:'study-read',lesson:'LES-002'});
if(!JSON.parse(saved['masar-driving-v1']).studyRead?.['LES-002'])throw Error('Reading completion was not saved');
click({action:'study-read',lesson:'LES-002'});
if(JSON.parse(saved['masar-driving-v1']).studyRead?.['LES-002'])throw Error('Reading completion toggle cannot be reversed');
if(!element('app').innerHTML.includes('ملخص الدرس في دقيقة')||!element('app').innerHTML.includes('lesson-videos'))throw Error('Lesson recap or media section is missing');
console.log('PASS Learning Studio, guided lesson steps, star tracker and local persistence');


// Menu information architecture and privately indexed study sources.
context.location.hash='#/home';windowHandlers.hashchange();
const navHtml=element('app').innerHTML;
if((navHtml.match(/class="sidebar-nav-group"/g)||[]).length!==6)throw Error('Sidebar must display six learning navigation groups');
for(const label of ['ابدئي من هنا','تعلمي النظري','شاهدي وتدرّبي','الاختبارات والتطبيق','راجعي وثبّتي','مكتبتي وإعداداتي']){
 if(!navHtml.includes(label))throw Error('Missing grouped navigation label '+label);
}
context.location.hash='#/sources';windowHandlers.hashchange();
const libraryHtml=element('app').innerHTML;
if(!libraryHtml.includes('7 كتب ومراجع PDF')||!libraryHtml.includes('source-topic-index'))throw Error('Seven source references and reading-map topics not accessible');
for(const name of ['درب السلامة','النزاوي','كتاب المتدربة','جدة المتطورة','تقييم مهارة القيادة']){
 if(!libraryHtml.includes(name))throw Error('Personal reference absent from source library: '+name);
}
console.log('PASS grouped sidebar and complete seven-book local source index');

// Road design: every lesson keeps all of its parts, and every picture it names is shipped.
const shipped=new Set(fs.readdirSync(__dirname+'/assets/ui')),named=new Set();
const collect=()=>{for(const m of element('app').innerHTML.matchAll(/assets\/ui\/([\w-]+\.webp)/g))named.add(m[1])};
for(let n=1;n<=48;n++){
 context.location.hash='#/lesson/'+n;windowHandlers.hashchange();collect();
 const page=element('app').innerHTML,l=course.lessons[n-1];
 for(const id of ['reading','full-guide','practice','active-recall','coach-activity','lesson-videos','source-reading','notes'])if(!page.includes('id="'+id+'"'))throw Error('Lesson '+n+' lost its section '+id);
 for(const action of ['study-read','lesson-answer','mark','bookmark','studio-diagnostic','studio-panel-toggle'])if(!page.includes('data-action="'+action+'"'))throw Error('Lesson '+n+' lost its action '+action);
 for(const text of [l.study_content.introduction,l.study_content.scenario,...l.study_content.key_points])if(!page.includes(text.replace(/&/g,'&amp;').replace(/"/g,'&quot;')))throw Error('Lesson '+n+' lost original text: '+text);
 if(page.includes('undefined')||page.includes('NaN'))throw Error('Lesson '+n+' shows a broken value');
}
for(const v of course.learning_visuals)for(let k=0;k<v.steps.length;k++){
 context.location.hash='#/lesson/'+Number(v.lesson_ids[0].slice(-3));windowHandlers.hashchange();click({action:'visual-step',visual:v.id,step:String(k)});collect();
 if(!element('app').innerHTML.includes(v.steps[k].body))throw Error('Scene stage text missing '+v.id+' '+k);
}
for(const hash of ['#/home','#/quiz','#/review']){context.location.hash=hash;windowHandlers.hashchange();collect();if(/undefined|NaN/.test(element('app').innerHTML))throw Error('Broken value on '+hash)}
context.location.hash='#/quiz';windowHandlers.hashchange();click({action:'start-quiz',week:'all'});let shownQuestions=0;
while(element('app').innerHTML.includes('data-action="test-answer"')){shownQuestions++;click({action:'test-answer',choice:'0'});if(!element('app').innerHTML.includes('feedback-reason'))throw Error('Quiz answer shows no reason');collect();click({action:'quiz-next'});if(shownQuestions>12)throw Error('Quiz does not end')}
if(shownQuestions!==12||!element('app').innerHTML.includes('m-score-big'))throw Error('Full quiz must end with a score after 12 questions');
click({action:'quiz-end'});
for(const file of named)if(!shipped.has(file))throw Error('Missing picture '+file);
const offline=fs.readFileSync(__dirname+'/sw.js','utf8');for(const file of shipped)if(!offline.includes("'"+file.replace('.webp','')+"'"))throw Error('Picture not kept for offline use '+file);
const cssPictures=[...fs.readFileSync(__dirname+'/masar-road.css','utf8').matchAll(/url\(\.\/(ui|fonts)\/([\w.-]+)\)/g)];
for(const m of cssPictures){if(!fs.existsSync(__dirname+'/assets/'+m[1]+'/'+m[2]))throw Error('Missing style file '+m[2]);if(m[1]==='ui')named.add(m[2])}
const unused=[...shipped].filter(f=>!named.has(f));if(unused.length)throw Error('Unused pictures: '+unused.join(', '));
console.log('PASS 48 lessons keep every section and text, '+named.size+' pictures shipped and used, full quiz runs to its score');
