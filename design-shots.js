// Pictures and measurements of every page in both looks, on desktop and phone. Report only; it never fails the build by itself.
const {chromium}=require('playwright');const fs=require('node:fs');
const base=process.env.MASAR_E2E_URL||'http://127.0.0.1:8765/',out=__dirname+'/shots';fs.mkdirSync(out,{recursive:true});
const now=Date.now(),day=864e5,iso=n=>new Date(now+n*day).toISOString();
const fresh={lastOpened:22,visited:[22]};
const used={lastOpened:8,visited:[1,2,3,4,5,6,7,8],done:[1,2,3,4,5,6,7],answers:{'QUIZ-001':0,'QUIZ-002':1,'QUIZ-003':1,'QUIZ-008':0},notes:{8:'test'},studyRead:{'LES-008':true},bookmarks:[3],history:[{label:'اختبار الأسبوع 1',score:2,total:3,date:'test'}],
 reviewHistory:{'lesson:QUIZ-001':{kind:'lesson',id:'QUIZ-001',attempts:2,wrong:2,correctStreak:0,lastCorrect:false,nextDueAt:iso(0)},'lesson:QUIZ-002':{kind:'lesson',id:'QUIZ-002',attempts:3,wrong:0,correctStreak:3,lastCorrect:true,nextDueAt:iso(5)},'lesson:QUIZ-003':{kind:'lesson',id:'QUIZ-003',attempts:1,wrong:0,correctStreak:1,lastCorrect:true,nextDueAt:iso(-1)}}};
const PAGES=[['home','home'],['home-used','home',used],['lesson22','lesson/22'],['lesson8-used','lesson/8',used,async p=>{for(const id of ['full-guide','active-recall','coach-activity','practice-extra','lesson-videos','source-reading','notes'])await p.locator('#'+id+' > summary').click().catch(()=>{})}],['lesson1','lesson/1'],['lesson44','lesson/44'],
 ['quiz','quiz'],['quiz-ask','quiz',fresh,async p=>{await p.locator('[data-action="start-quiz"][data-week="8"]').click();await p.locator('[data-action="test-answer"]').first().click()}],['quiz-result','quiz',fresh,async p=>{await p.locator('[data-action="start-quiz"][data-week="8"]').click();for(let i=0;i<3;i++){await p.locator('[data-action="test-answer"]').nth(1).click();await p.locator('[data-action="quiz-next"]').click()}}],
 ['review','review'],['review-used','review',used],['weeks','weeks',used],['week8','week/8'],['signs','traffic-signs'],['practice-quiz','practice-quiz',fresh,async p=>{await p.locator('[data-action="hub-answer"]').first().click()}],['mock','mock-exam',fresh,async p=>{await p.locator('[data-action="coach-mock-start"]').first().click();await p.locator('[data-action="coach-mock-answer"]').first().click()}],
 ['checklist','practice-checklist'],['paper','paper-practice'],['guide','study-guide'],['cards','cards'],['notes','notes',used],['visuals','visuals'],['videos','videos'],['sources','sources'],['settings','settings'],['menu','home',fresh,async p=>{const m=p.locator('.menu-btn');if(await m.isVisible())await m.click();await p.waitForTimeout(400)}]];
const only=process.env.SHOTS?process.env.SHOTS.split(','):null;
function audit(){
 const rgb=v=>{const m=v.match(/[\d.]+/g);return m?m.map(Number):[0,0,0,0]};
 const lum=c=>c.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
 const low=new Map(),W=innerWidth,wide=new Set(),small=new Map();
 const walker=document.createTreeWalker(document.querySelector('#app'),NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const t=walker.currentNode.textContent.trim();if(!t)continue;const el=walker.currentNode.parentElement;
  if(el.closest('svg,.m-hide,option,.m-plate,.m-tag,script,style'))continue;
  const r=document.createRange();r.selectNodeContents(walker.currentNode);const b=r.getBoundingClientRect(),cs=getComputedStyle(el);
  if(!b.width||!b.height||cs.visibility==='hidden'||cs.display==='none')continue;
  const name=(el.tagName.toLowerCase()+'.'+[...el.classList].slice(0,2).join('.')+' < '+(el.parentElement.className||el.parentElement.tagName).toString().split(' ').slice(0,2).join('.')).slice(0,90);
  if((b.right>W+2||b.left<-2)&&!el.closest('.sidebar'))wide.add(name+' '+Math.round(b.left)+'..'+Math.round(b.right));
  const size=parseFloat(cs.fontSize);if(size<12)small.set(name,size);
  let bg=null,op=1;for(let n=el;n;n=n.parentElement){const s=getComputedStyle(n);op*=Number(s.opacity);if(bg)continue;if(n.classList.contains('m-hero')){bg=[24,24,24];continue}if(s.backgroundImage!=='none'&&!/m-hero/.test(n.className)){const g=s.backgroundImage.match(/rgba?\([^)]+\)/g);if(g&&rgb(g[0]).length<4)bg=rgb(g[0])}else{const c=rgb(s.backgroundColor);if(c.length<4||c[3]>.9)bg=c}}
  bg=bg||[255,255,255];
  let fg=rgb(cs.webkitTextFillColor||cs.color);if(op<1||fg[3]<1){const k=op*(fg[3]??1);fg=fg.slice(0,3).map((x,i)=>x*k+bg[i]*(1-k))}
  const a=lum(fg),c=lum(bg),ratio=(Math.max(a,c)+.05)/(Math.min(a,c)+.05),big=size>=24||(size>=18.6&&Number(cs.fontWeight)>=700);
  if(ratio<(big?3:4.5)&&!el.closest(':disabled')){const o=low.get(name);if(!o||o[0]>ratio)low.set(name,[+ratio.toFixed(2),t.slice(0,30)])}
 }
 const tiny=[...document.querySelectorAll('#app button,#app .btn,#app .m-btn,#app .m-link,#app summary')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.height&&(b.height<40)&&getComputedStyle(e).visibility!=='hidden'}).map(e=>(e.className||e.tagName)+' '+Math.round(e.getBoundingClientRect().height));
 return {scroll:document.documentElement.scrollWidth-W,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),low:[...low].map(([k,v])=>k+' '+v.join(' ')),wide:[...wide].slice(0,8),small:[...small].map(x=>x.join(' ')).slice(0,14),tiny:[...new Set(tiny)].slice(0,10)};
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome',args:['--no-sandbox']});const report={},jobs=[];
 for(const theme of ['dark','light'])for(const [vp,w,h] of [['d',1440,900],['m',390,844]])for(const p of PAGES)if(!only||only.includes(p[0]))jobs.push([theme,vp,w,h,p]);
 async function work(){for(let j;(j=jobs.shift());){
  const [theme,vp,w,h,[name,route,state=fresh,act]]=j,key=name+'-'+vp+'-'+theme;
  const ctx=await browser.newContext({viewport:{width:w,height:h},locale:'ar-SA',timezoneId:'Asia/Riyadh',serviceWorkers:'block',reducedMotion:'reduce'});
  await ctx.addInitScript(s=>{if(!localStorage.getItem('masar-driving-v1'))localStorage.setItem('masar-driving-v1',s)},JSON.stringify({...state,uiPrefs:{focus:false,theme}}));
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());page.on('requestfailed',r=>errors.push('failed '+r.url()));
  try{await page.goto(base+'#/'+route,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);if(act)await act(page);await page.waitForTimeout(250);
   report[key]={...await page.evaluate(audit),errors};
   await page.screenshot({path:out+'/'+key+'.jpg',type:'jpeg',quality:72,fullPage:name!=='menu',scale:'css'});
  }catch(e){report[key]={failed:String(e).slice(0,300),errors}}
  await ctx.close();
 }}
 await Promise.all([1,2,3,4].map(work));await browser.close();
 fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,1));
 for(const [k,v] of Object.entries(report))if(v.failed||v.errors.length||v.low.length||v.wide.length||v.scroll>2||v.broken.length)console.log(k,JSON.stringify({f:v.failed,e:v.errors,s:v.scroll,b:v.broken,low:v.low.length,wide:v.wide.length}));
 if(process.env.SHOTS_LOG){console.log('REPORT '+JSON.stringify(Object.fromEntries(Object.entries(report).map(([k,v])=>[k,[v.low,v.wide,v.small,v.tiny,v.errors,v.failed]]))));const want=new RegExp(process.env.SHOTS_LOG);for(const f of fs.readdirSync(out))if(f.endsWith('.jpg')&&want.test(f)){const b=fs.readFileSync(out+'/'+f).toString('base64');console.log('PIC '+f);for(let i=0;i<b.length;i+=6000)console.log('P64 '+b.slice(i,i+6000));console.log('PICEND')}}
 console.log('DONE',Object.keys(report).length,'views');
})().catch(e=>{console.error(e);process.exit(1)});
