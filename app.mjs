import {games,levels,round,seedOf,random,shuffle,matches} from './engine.mjs';
import {mountBoard,boardGames} from './interactive.mjs';
import {blank,parse,recommended,metrics,dateKey} from './state.mjs';

const all=[...boardGames,...games], byId=new Map(all.map(g=>[g.id,g]));
const groups=[...new Set(all.map(g=>g.group))];
const artIndex=new Map(all.map((g,i)=>[g.id,i]));
const main=document.querySelector('main'), key='KhldwnMindPRO.v1';
const store='https://salla.sa/khldwn';
let state=blank(),storageWarning='',controller,context;
try{const raw=localStorage.getItem(key);if(raw)state=parse(raw);}
catch{storageWarning='تعذر قراءة التقدم المحفوظ على الجهاز. يمكنك استعادة نسخة سليمة من الإعدادات.';}
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));storageWarning='';}
 catch{storageWarning='تعذر الحفظ على الجهاز. صدّر نسخة من التقدم قبل إغلاق الصفحة.';document.querySelector('#storage-warning')?.remove();main.prepend(el('p',{id:'storage-warning',role:'status'},storageWarning));}
}
export function el(tag,attrs={},children=[]){
 const element=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs)){
  if(k.startsWith('on')) element.addEventListener(k.slice(2).toLowerCase(),v);
  else element.setAttribute(k,v);
 }
 for(const item of Array.isArray(children)?children:[children]) element.append(item instanceof Node?item:document.createTextNode(String(item)));
 return element;
}
const txt=(tag,text,klass='')=>el(tag,klass?{class:klass}:{},text);
const button=(name,click,klass='')=>el('button',{type:'button',class:klass,onClick:click},name);
const link=(name,url,klass='')=>el('a',{href:url,class:klass},name);
const row=(...items)=>el('div',{class:'row actions'},items);
function title(h,sub){main.append(txt('h1',h));if(sub) main.append(txt('p',sub,'muted'));}
function panel(...items){return el('section',{class:'panel'},items);}
function navigate(hash){if(location.hash===hash)render();else location.hash=hash;}
function makeUrl(id,level,seed,mode='free'){
 return '#play/'+id+'/'+level+'/'+seed+(mode==='free'?'':'/'+mode);
}
function fresh(){return crypto.getRandomValues(new Uint32Array(1))[0];}
function gameUrl(game){return makeUrl(game.id,recommended(state.entries,game.id),fresh());}
function merchant(name,url=store){
 const u=new URL(url);
 u.searchParams.set('utm_source','khldwn_mind_pro');u.searchParams.set('utm_medium','referral');u.searchParams.set('utm_campaign','mind_club');
 const a=el('a',{href:u.href,class:'button',target:'_blank',rel:'noopener noreferrer'},name);
 a.addEventListener('click',()=>{state.storeClicks++;save();});return a;
}
function share(message,url=location.href){
 if(location.protocol==='file:')return txt('p','تتوفر مشاركة روابط التحديات بعد فتح النسخة المنشورة.','muted');
 return el('a',{class:'button',href:'https://wa.me/?text='+encodeURIComponent('مجد الخلدون للتحدي | Khldwn Mind PRO\n'+message+'\n'+url),target:'_blank',rel:'noopener noreferrer'},'شارك عبر واتساب');
}
function gameArtwork(g, className='game-art', alt=''){
 const index=artIndex.get(g.id),columns=8,rows=Math.ceil(all.length/columns);
 const image=el('img',{class:'game-art-sheet',src:'./game-art.webp',alt,width:'2560',height:'1620',decoding:'async'});
 image.style.width=(columns*100)+'%';
 image.style.height=(rows*100)+'%';
 image.style.left=-(index%columns)*100+'%';
 image.style.top=-Math.floor(index/columns)*100+'%';
 return el('span',{class:className},image);
}
function gameCard(g){
 return el('a',{class:'card game-card',href:gameUrl(g)},[
  txt('small',g.group),txt('strong',g.title),gameArtwork(g),txt('small',g.rule)
 ]);
}
function home(){
 const art=el('div',{class:'hero-game','aria-hidden':'true'},['♞','3','◆','7','●','♜','2','▲','8','◇','5','♛','■','1','♟','✦'].map(x=>txt('span',x)));
 const hero=el('section',{class:'hero'},[
  el('div',{},[
   el('h1',{},['اختبر ذكاءك واكسب خصم ',txt('strong','5% و10%'),' من متجر خلدون']),
   txt('p','تحدَّ بذكائك واربح مع خلدون. العب الشطرنج والسودوكو، ودرّب الذاكرة والتركيز ضمن برنامج شخصي مجاني لمدة 90 يومًا.'),
   txt('p','المكافآت غير مفعّلة حاليًا.','hero-reward'),
   row(link('ابدأ التدريب','#training','button primary'),link('استكشف الألعاب','#library','button'))
  ]),art]);
 main.append(hero,el('section',{class:'section'},[txt('h2','اختر أول تحدٍّ'),el('div',{class:'cards'},['chess','sudoku','visual','maze'].map(id=>gameCard(byId.get(id))))]),panel(txt('h2','اكتشف عالم خلدون'),txt('p','تعرّف على أدوات المتجر وجرّب تحدّي المنتج الغامض.','muted'),row(link('استكشف منتجات المتجر','#store','button'),merchant('زر متجر خلدون'))));
}
function library(){
 title('مكتبة الألعاب',all.length+' لعبة وتمرين ذهني بالعربية.');
 const search=el('input',{type:'search',placeholder:'اسم اللعبة أو المهارة','aria-label':'ابحث عن لعبة'});
 const group=el('select',{'aria-label':'المهارة'},[el('option',{value:''},'جميع المهارات'),...groups.map(g=>el('option',{value:g},g))]);
 const stats=el('p',{'aria-live':'polite',class:'muted'}), cards=el('div',{class:'cards'});
 function update(){
  const q=search.value.trim(),selected=group.value;
  const filtered=all.filter(g=>(!selected||g.group===selected)&&[g.title,g.rule,g.group].join(' ').includes(q));
  stats.textContent=filtered.length?filtered.length+' نتيجة':'لا توجد ألعاب مطابقة.';
  cards.replaceChildren(...filtered.map(gameCard));
 }
 search.addEventListener('input',update);group.addEventListener('change',update);
 main.append(panel(row(search,group),stats),cards);update();
}
function sound(freq,duration=.14,delay=0){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return false;
 try{
  context??=new Audio();
  if(context.state==='suspended')context.resume().catch(()=>{});
  const osc=context.createOscillator(),gain=context.createGain(),when=context.currentTime+delay;
  osc.frequency.value=freq;gain.gain.setValueAtTime(.12,when);gain.gain.exponentialRampToValueAtTime(.002,when+duration);
  osc.connect(gain);gain.connect(context.destination);osc.start(when);osc.stop(when+duration);
  controller?.signal.addEventListener('abort',()=>{try{osc.stop();}catch{}},{once:true});
  return true;
 }catch{return false;}
}
function play([id,encodedLevel,encodedSeed,mode='free']){
 const game=byId.get(id);
 if(!game){title('اللعبة غير موجودة');main.append(link('ارجع للمكتبة','#library'));return;}
 const candidate=Number(encodedLevel), level=Number.isInteger(candidate)&&candidate>=1&&candidate<=7?candidate:recommended(state.entries,id);
 const seed=encodedSeed&&/^\d{1,10}$/.test(encodedSeed)?Number(encodedSeed)>>>0:fresh();
 title(game.title,game.group+' · '+levels[level-1]);
 const signal=controller.signal;
 const timers=new Set();
 signal.addEventListener('abort',()=>timers.forEach(clearTimeout),{once:true});
 function later(fn,ms){const timer=setTimeout(()=>{timers.delete(timer);if(!signal.aborted)fn();},ms);timers.add(timer);return timer;}
 let previous=performance.now();
 const feedback=el('p',{class:'feedback',role:'status'}), explanation=el('div',{class:'solution',hidden:''});
 const playbox=panel(gameArtwork(game,'game-art challenge-art','صورة تحدّي '+game.title),txt('p',game.rule));
 const select=el('select',{'aria-label':'الصعوبة'},levels.map((name,i)=>el('option',{value:String(i+1)},name)));
 select.value=String(level);
 select.addEventListener('change',()=>navigate(makeUrl(id,select.value,seed,'free')));
 const more=button('جولة جديدة',()=>{
  const next=mode==='free'?recommended(state.entries,id):level;
  navigate(makeUrl(id,next,fresh()));
 });
 const shareSlot=el('div',{},share('جرّب تحدّي '+game.title+' · '+levels[level-1],location.origin+location.pathname+'?lang=ar'+makeUrl(id,level,seed)));
 main.append(row(link('كل الألعاب','#library'),'الصعوبة',select,more),playbox,feedback,explanation,shareSlot);
 function record(ok,answer){
  const now=performance.now(),entry={id,level,seed,ok,answer:String(answer).slice(0,200),mode:mode.slice(0,80),at:Date.now(),ms:Math.min(86400000,Math.max(0,now-previous))};previous=now;
  state.entries.push(entry);if(state.entries.length>30000)state.entries.shift();save();
  const savedResult=ok?'أنهيت تحدّي '+game.title+' بنجاح':'جرّبت تحدّي '+game.title;
  shareSlot.replaceChildren(share(savedResult+' · مستوى '+levels[level-1],location.origin+location.pathname+'?lang=ar'+makeUrl(id,level,seed)));
  if(state.sound)sound(ok?640:220);
 }
 function mark(message,ok){
  feedback.textContent=message;
  feedback.className='feedback'+(ok===null?'':ok?' good':' bad');
 }
 function solution(steps,alternative){
  explanation.hidden=false;
  explanation.replaceChildren(txt('h3','الحل خطوة بخطوة'),el('ol',{},steps.map(s=>txt('li',s,'prompt'))),txt('h3','طريقة بديلة'),txt('p',alternative));
 }
 if(game.board){
  if(game.id==='tracking'&&(!state.motion||reduceMotion.matches)){
   playbox.append(txt('p','هذا التمرين يعتمد على الحركة. يمكنك تجربة البحث البصري بإعداداتك الحالية.'),link('البحث البصري',gameUrl(byId.get('search')),'button'));
   return;
  }
  const tutorial=el('details',{},[el('summary',{},'تدريب للمبتدئين'),txt('p',game.rule),link('ابدأ جولة تدريبية بمستوى مبتدئ',makeUrl(id,1,fresh(),'practice'),'button')]);
  playbox.append(tutorial);
  mountBoard(game,level,seed,{panel:playbox,button,el,signal,later,record,mark,solution});
  return;
 }
 const p=round(game,level,seed), sample=round(game,1,seed^0xbac521), prompt=txt('p',p.prompt,'prompt');
 const tutorial=el('details',{},[
  el('summary',{},'طريقة اللعب ومثال محلول'),
  txt('p',game.rule),txt('p',sample.prompt,'prompt'),txt('p','الإجابة في المثال: '+sample.answer),
  el('ol',{},sample.steps.map(s=>txt('li',s))),
  link('جولة تدريب للمبتدئين',makeUrl(id,1,fresh(),'practice'),'button')
 ]);
 playbox.append(tutorial,prompt);
 const form=el('form',{}), options=el('div',{class:'row'}), stimulus=txt('div','','stimulus');
 const input=el('input',{type:'text',autocomplete:'off',inputmode:p.input==='number'?'decimal':'text','aria-label':'إجابتك',maxlength:'180'});
 const submit=el('button',{type:'submit',class:'primary'},'تحقق');
 let enabled=!(p.reveal||p.tones||p.reaction||p.deadline),complete=false,count=0,deadlineTimer,reactReady=false;
 function enable(value){
  enabled=value;form.querySelectorAll('button,input').forEach(item=>item.disabled=!value);
 }
 function check(value){
  if(!enabled||complete)return;
  clearTimeout(deadlineTimer);
  const ok=matches(p,value);
  record(ok,value);
  complete=ok||Boolean(p.deadline);
  if(complete)enable(false);
  mark(ok?'إجابة صحيحة. '+p.steps.at(-1):'الإجابة تحتاج مراجعة. '+p.steps[0]+' يمكنك طلب تلميح أو مشاهدة الحل.',ok);
 }
 if(p.options)options.append(...p.options.map(value=>button(value,()=>check(value))));
 else{
  options.append(input,submit,...(p.keys||[]).map(value=>button(value,()=>{input.value+=value;})));
  form.addEventListener('submit',event=>{event.preventDefault();if(input.value.trim())check(input.value);});
 }
 form.append(options);
 if(!p.reaction)playbox.append(stimulus,form);else playbox.append(stimulus);
 function startClock(){
  previous=performance.now();enable(true);
  if(p.deadline)deadlineTimer=later(()=>check(p.autoAnswer||'انتهى الوقت'),p.deadline);
 }
 function present(){
  if(p.reaction){
   let started=false;
   const tap=button('ابدأ',()=>{
    if(complete)return;
    if(!started){started=true;tap.textContent='انتظر…';later(()=>{
     if(complete)return;
     reactReady=true;tap.textContent='الآن';startClock();deadlineTimer=later(()=>{if(!complete)check('انتهى الوقت');tap.disabled=true;},p.deadline);
    },p.delay);return;}
    if(!reactReady){
     complete=true;tap.disabled=true;record(false,'استجابة مبكرة');mark('استجبت قبل الإشارة. انتظر حتى تظهر كلمة الآن.',false);
    }else{check('الآن');tap.disabled=true;}
   },'primary');playbox.append(tap);return;
  }
  if(p.reveal||p.tones||p.deadline){
   const start=button(p.tones?'استمع':'ابدأ الجولة',()=>{
    if(p.tones&&!sound(p.tones[0],.23)){
     mark('تعذر تشغيل الصوت في هذا المتصفح.',false);return;
    }
    start.disabled=true;
    if(p.color)stimulus.style.color=p.color;
    if(p.tones){
     p.tones.slice(1).forEach((freq,i)=>sound(freq,.23,(i+1)*.46));
     stimulus.textContent='♫';later(()=>{stimulus.textContent='اكتب التسلسل';startClock();},p.tones.length*460);return;
    }
    if(!p.reveal){stimulus.textContent=p.stimulus||'';startClock();return;}
    if(p.stream){
     const values=p.stimulus.split(' ');let i=0;
     const step=()=>{
      if(i>=values.length){stimulus.textContent='';startClock();return;}
      stimulus.textContent=values[i++];later(step,Math.max(340,1020-level*75));
     };step();
    }else{
     stimulus.textContent=p.stimulus;
     later(()=>{stimulus.textContent='';startClock();},p.reveal);
    }
   },'primary');
   playbox.insertBefore(start,stimulus);
  }
 }
 if(p.deadline&&!p.reaction&&!p.stimulus){prompt.hidden=true;playbox.addEventListener('click',function show(e){if(e.target.textContent==='ابدأ الجولة'){prompt.hidden=false;playbox.removeEventListener('click',show);}});}
 present();enable(enabled);
 playbox.append(row(button('تلميح',()=>{
  if(!enabled&&!complete)return;
  const i=Math.min(count++,Math.max(0,p.steps.length-2));mark('تلميح '+(i+1)+' · '+p.steps[i],null);
 }),button('عرض الحل',()=>{
  if(!complete){clearTimeout(deadlineTimer);record(false,'تم عرض الحل');}
  complete=true;enable(false);solution([...p.steps,'الإجابة: '+p.answer],p.alternative);
 })));
}
function runSet(kind,mode,count){
 const options=games.filter(g=>!g.make(1,random(10)).reaction&&g.id!=='audio');
 const seeded=random(seedOf(mode)), used=new Set();
 const stat=new Map(groups.map(g=>{const es=state.entries.filter(e=>byId.get(e.id)?.group===g).slice(-18);return [g,es.length?es.filter(e=>e.ok).length/es.length:.65];}));
 let pool=shuffle(options,seeded);
 if(kind==='daily')pool.sort((a,b)=>stat.get(a.group)-stat.get(b.group));
 return pool.filter(g=>{if(kind!=='daily'&&used.has(g.group))return false;used.add(g.group);return true;}).slice(0,count);
}
function training(){
 const today=dateKey(), ms=86400000;
 const epoch=s=>Date.parse(s+'T00:00:00Z');
 const offset=state.started?Math.max(0,Math.floor((epoch(today)-epoch(state.started))/ms)):0;
 const day=Math.min(90,offset+1);
 title('برنامج 90 يوماً',state.started?'اليوم '+day+' من 90':'ابدأ البرنامج واستخدم نتائج الاختبار المبدئي لاختيار تمارينك.');
 if(!state.started)main.append(button('ابدأ برنامج التدريب',()=>{state.started=today;save();render();},'primary'));
 const weekday=new Date(epoch(today)).getUTCDay();
 const week=dateKey(new Date(epoch(today)-weekday*ms));
 const sets=[
  ['baseline','الاختبار المبدئي','baseline',6],
  ['daily','تدريب واختبار اليوم','daily-'+today,4],
  ['weekly','الاختبار الأسبوعي','weekly-'+week,6],
  ['monthly','الاختبار الشهري','monthly-'+today.slice(0,7),7]
 ];
 const missionModes=new Set(['baseline','daily-'+today,'weekly-'+week,'monthly-'+today.slice(0,7)]);
 for(const [kind,name,mode,count] of sets){
  let picks=runSet(kind,mode,count);
  const existing=state.entries.filter(e=>e.mode===mode);
  if(kind==='daily'&&existing.length){
   const planKey='khldwn.plan.'+mode;
   try{
    const saved=JSON.parse(localStorage.getItem(planKey)||'null');
    if(Array.isArray(saved)&&saved.length===count&&saved.every(id=>byId.has(id)))picks=saved.map(id=>byId.get(id));
   }catch{}
  }else if(kind==='daily'){
   try{localStorage.setItem('khldwn.plan.'+mode,JSON.stringify(picks.map(g=>g.id)));}catch{}
  }
  const attempts=picks.map(g=>existing.find(e=>e.id===g.id));
  const completed=attempts.filter(Boolean).length, correct=attempts.filter(e=>e?.ok).length;
  main.append(panel(txt('h2',name),txt('p',completed+' / '+picks.length+' جولات مكتملة · '+correct+' صحيحة من المحاولة الأولى','muted'),
   row(...picks.map((g,i)=>link(g.title+(attempts[i]?(attempts[i].ok?' ✓':' · راجعها'):''),
    makeUrl(g.id,attempts[i]?.level??(kind==='baseline'?2:Math.min(7,recommended(state.entries,g.id)+(kind==='daily'?0:1))),seedOf(mode+':'+g.id),mode),'button')))));
 }
 const latest=state.entries.filter(e=>!e.ok&&!missionModes.has(e.mode)).slice(-7).reverse();
 if(latest.length)main.append(panel(txt('h2','تدرّب على أخطائك'),row(...latest.map(e=>link(byId.get(e.id)?.title||e.id,makeUrl(e.id,e.level,e.seed,'review'),'button')))));
 main.append(link('اللعب الحر','#library','button'));
}
function progress(){
 const stats=metrics(state.entries), percent=stats.total?Math.round(stats.correct/stats.total*100):0;
 title('تقدّمي',stats.total+' محاولة · '+percent+'% دقة · '+stats.points+' نقطة');
 const marks=[['أول خطوة',1],['مثابر',200],['متحدّي',500],['خبير النادي',1200]];
 const achieved=marks.filter(([,n])=>stats.points>=n).map(([name])=>name);
 main.append(panel(txt('h2','مؤشرات الأداء'),txt('p','الصحيحة '+stats.correct+' · الأخطاء '+(stats.total-stats.correct)+' · متوسط الزمن '+stats.seconds.toFixed(1)+' ثانية'),
  txt('p','مستوى النادي '+(1+Math.floor(stats.points/200))+' · الشارات: '+(achieved.join('، ')||'تظهر مع تقدّمك.'))));
 const series=new Map();
 for(const e of state.entries){
  const day=dateKey(new Date(e.at));
  if(!series.has(day))series.set(day,[]);
  series.get(day).push(e);
 }
 const bars=[...series].sort(([a],[b])=>a.localeCompare(b)).slice(-14).map(([d,attempts])=>{
  const score=Math.round(attempts.filter(e=>e.ok).length*100/attempts.length);
  const meter=el('meter',{min:'0',max:'100',value:String(score),'aria-label':'دقة '+d},score+'%');
  return el('tr',{},[txt('td',d),el('td',{},[meter,' '+score+'%']),txt('td',attempts.length)]);
 });
 const tracked=groups.map(g=>{
  const es=state.entries.filter(e=>byId.get(e.id)?.group===g);
  return [g,es.length,es.length?Math.round(100*es.filter(e=>e.ok).length/es.length):0];
 });
 const known=tracked.filter(([,n])=>n>=3).sort((a,b)=>b[2]-a[2]);
 if(known.length>=2)main.append(panel(txt('h2','المهارات'),txt('p','أعلى دقة '+known[0][0]+' ('+known[0][2]+'%) · تحتاج إلى تدريب '+known.at(-1)[0]+' ('+known.at(-1)[2]+'%)')));
 if(bars.length)main.append(panel(txt('h2','الدقة عبر الأيام'),el('table',{},[el('thead',{},el('tr',{},['اليوم','الدقة','المحاولات'].map(x=>el('th',{scope:'col'},x)))),el('tbody',{},bars)])));
 const misses=state.entries.filter(e=>!e.ok&&byId.has(e.id)).slice(-10).reverse();
 if(misses.length)main.append(panel(txt('h2','آخر الأخطاء'),el('ul',{},misses.map(e=>el('li',{},[
  link(byId.get(e.id).title,makeUrl(e.id,e.level,e.seed,'review')),' · '+e.answer
 ])))));
 main.append(link('تصدير واستعادة البيانات','#settings','button'));
}
function settings(){
 title('الإعدادات والخصوصية','يُحفظ التقدم على هذا المتصفح. يمكنك نقله إلى جهاز آخر عبر التصدير والاستعادة.');
 const soundToggle=el('input',{type:'checkbox'});soundToggle.checked=state.sound;
 const motionToggle=el('input',{type:'checkbox'});motionToggle.checked=state.motion;
 soundToggle.addEventListener('change',()=>{state.sound=soundToggle.checked;save();});
 motionToggle.addEventListener('change',()=>{state.motion=motionToggle.checked;save();});
 const status=el('p',{role:'status'}), choose=el('input',{type:'file',accept:'application/json,.json','aria-label':'ملف نسخة التقدم'});
 const exportButton=button('تصدير التقدم',()=>{
  const file=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
  const a=el('a',{href:file,download:'khldwn-mind-progress.json'});document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(file),5000);
 });
 const importButton=button('استبدال التقدم بالنسخة المحددة',async()=>{
  const file=choose.files?.[0];
  if(!file){status.textContent='اختر ملف النسخة الاحتياطية أولاً.';return;}
  if(file.size>15000000){status.textContent='حجم الملف يتجاوز الحد المقبول.';return;}
  try{state=parse(await file.text());save();soundToggle.checked=state.sound;motionToggle.checked=state.motion;status.textContent='تمت الاستعادة.';}
  catch(e){status.textContent='تعذرت الاستعادة. تحقق من أن الملف نسخة صحيحة من التطبيق.';}
 });
 main.append(panel(el('label',{class:'row'},[soundToggle,'المؤثرات الصوتية']),el('label',{class:'row'},[motionToggle,'السماح بالألعاب المتحركة']),txt('p','تمرين الذاكرة السمعية يشغّل النغمات عند الضغط على «استمع».','muted')),panel(txt('h2','نسخة التقدم'),row(exportButton,choose,importButton),status),
 panel(txt('h2','تثبيت التطبيق'),txt('p','في سفاري على الآيفون افتح قائمة المشاركة واختر «إضافة إلى الشاشة الرئيسية». في أندرويد والكمبيوتر استخدم خيار تثبيت التطبيق في المتصفح عند ظهوره. تحتاج الشبكة أول مرة.'),txt('p','يُعد هذا المتصفح ضغطات زيارة المتجر محلياً ('+state.storeClicks+'). روابط المتجر تحمل معلمات مصدر الزيارة بلا رقم مستخدم.')));
}
function shop(){
 title('اكتشف عالم خلدون','تعرّف على المنتجات وجرّب تحدّي تخمين المنتج من وظيفته.');
 const offerings=[
  ['منصة شحن 1000 واط','عشرة مداخل لتوصيل الأجهزة.','منصة-شحن-1000-واط-10-مداخل/p465372797','https://cdn.salla.sa/glleW/ytj0WgznCurxCh3GHpM4UZHN3DhaaJTMnjU7X0U5.jpg'],
  ['مروحة PIVA TITAN T300','ملحق تبريد للأجهزة اللوحية مع دعم التطبيق.','مروحة-piva-التبريد-الاحترافية-titan-t300-للألعاب-والجيمنج-مع-دعم-التطبيق/p59568970','https://cdn.files.salla.network/products/1380198478/cb1c96a4-88e5-4841-ade2-6906724ac499-original.jpeg'],
  ['كفر ريد ماجيك أسترا 2','تصميم مفتوح لملحقات الألعاب والتبريد.','كفر-تابلت-ريد-ماجيك-استرا-2-مفرغ-ومخصص-للألعاب-والتبريد/p1516149021','https://cdn.salla.sa/glleW/PchPQu6kj5en7s3vaOTu3tl2t1rWDTBM63SA1p3Y.jpg']
 ];
 main.append(el('div',{class:'cards'},offerings.map(([name,description,path,src])=>panel(
   el('img',{class:'product-image',src,alt:name,loading:'lazy',referrerpolicy:'no-referrer',onError:e=>e.currentTarget.hidden=true}),
   txt('h2',name),txt('p',description),merchant('عرض المنتج',store+'/'+path)
  ))),panel(txt('h2','ما المنتج الغامض؟'),txt('p','اقرأ الوظيفة واختر المنتج الذي يؤديها.'),link('ابدأ تحدّي المنتج',gameUrl(byId.get('product')),'button primary')),
  row(merchant('اكتشف عالم خلدون'),link('الخصومات والمكافآت','#rewards','button')));
}
function rewards(){
 title('تحدَّ ذكاءك واربح خصمك من خلدون','المكافآت غير مفعّلة حالياً.');
 main.append(panel(txt('h2','نسب الخصم عند تفعيل المكافآت'),el('ul',{},[
  txt('li','من 90% إلى أقل من 95% · خصم 5%'),txt('li','من 95% إلى 100% · خصم 10%'),txt('li','أقل من 90% · دون خصم')
 ]),txt('p','تُخصص المكافآت للتحديات المؤهلة. الكوبون لمرة واحدة لمدة سبعة أيام على المنتجات المؤهلة، وفق حدود الحملة، ومن دون الجمع مع الخصومات الأخرى.'),merchant('زيارة متجر خلدون')));
}
function render(){
 controller?.abort();controller=new AbortController();
 main.replaceChildren();
 const [route,...params]=location.hash.slice(1).split('/');
 const routes={home,library,training,progress,settings,store:shop,rewards};
 if(route==='play')play(params);
 else if(Object.hasOwn(routes,route))routes[route]();
 else home();
 if(storageWarning)main.prepend(el('p',{id:'storage-warning',role:'status'},storageWarning));
}
const logo=document.querySelector('.store-logo');
logo.addEventListener('error',()=>{logo.src=document.querySelector('link[rel=icon]').href;},{once:true});
if(logo.complete&&!logo.naturalWidth)logo.src=document.querySelector('link[rel=icon]').href;
window.addEventListener('hashchange',()=>{render();main.focus({preventScroll:true});window.scrollTo(0,0);});
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();
