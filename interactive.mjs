import {random,shuffle} from './engine.mjs';
import * as chess from './chess.mjs';
import {sudoku,sizes,maze,hanoi,crossword} from './boards.mjs';

export const boardGames=[
 ['chess','الشطرنج ضد الكمبيوتر','الشطرنج','اختر قطعة بيضاء ثم اختر إحدى الخانات المعلّمة. الكمبيوتر يلعب بالأسود. الهدف كش مات.'],
 ['mate','ألغاز كش مات','الشطرنج','اختر نقلة واحدة تترك ملك الخصم في كش بلا رد قانوني. قد يوجد أكثر من حل صحيح.'],
 ['sudoku','السودوكو','المكان','املأ الفراغات بحيث يحتوي كل صف وعمود وصندوق على جميع الأرقام مرة واحدة.'],
 ['maze','المتاهة','المكان','تحرك من البداية إلى النجمة. الجدار يمنع العبور بين المربعات.'],
 ['hanoi','أبراج هانوي','المنطق','انقل كل الأقراص إلى العمود الثالث. انقل قرصاً واحداً في كل حركة ولا تضع كبيراً فوق صغير.'],
 ['crossword','الكلمات المتقاطعة','اللغة','كل خلية تقبل حرفاً واحداً. الكلمات الأفقية تقرأ من اليمين والعمودية من الأعلى.'],
 ['pairs','مطابقة الأزواج','الذاكرة','افتح بطاقتين في كل دور واحفظ مواضع الرموز التي شاهدتها.'],
 ['colors','حفظ تسلسل الألوان','الذاكرة','راقب البلاطات التي تومض ثم اضغط الألوان بالتسلسل نفسه.'],
 ['tracking','تتبّع الأجسام المتحركة','الانتباه','احفظ الأهداف المعلّمة قبل اختلاطها ثم اختر الأجسام نفسها عند التوقف.'],
 ['lights','إطفاء الأنوار','المنطق','كل ضغطة تبدّل الخانة وجيرانها المتعامدين. أطفئ كامل اللوحة.']
].map(([id,title,group,rule])=>({id,title,group,rule,board:true}));

export function mountBoard(game,level,seed,ui){
 const {panel,button,el,signal,later,record,mark,solution}=ui;
 const r=random(seed);
 function grid(width,rtl=false){
  const b=el('div',{id:'board'});b.style.gridTemplateColumns='repeat('+width+',minmax(0,1fr))';
  if(rtl)b.style.direction='rtl';
  return b;
 }
 function controls(...items){return el('div',{class:'row actions'},items);}
 function hint(callback){return button('تلميح',callback);}
 function explain(steps,alt){solution(steps,alt);}
 if(game.id==='chess'||game.id==='mate'){
  const isMate=game.id==='mate', start=isMate?chess.fen(chess.matePositions[seed%chess.matePositions.length]):chess.initial();
  let s=start,selected=-1,finished=false,waiting=false,history=new Map([[chess.positionKey(s),1]]);
  const board=grid(8), notice=el('p',{'aria-live':'polite'}), promos=el('div',{class:'row'});
  const names={mate:'كش مات',stalemate:'تعادل بالجمود',draw:'تعادل'};
  function run(m){
   if(finished||waiting)return;
   const attempt=chess.square(m.from)+'–'+chess.square(m.to);
   if(isMate){
    const solved=chess.outcome(chess.move(s,m))==='mate';
    record(solved,attempt); mark(solved?'كش مات. لا توجد نقلة دفاعية.':'هذه النقلة لا تنهي المباراة بكش مات. افحص أين يهرب الملك أو هل يستطيع صد الكش.',solved);
    if(solved){s=chess.move(s,m);finished=true;}
    selected=-1;draw();return;
   }
   s=chess.move(s,m); selected=-1;
   if(!end(attempt)){
    waiting=true;
    draw();
    later(()=>{
     const reply=chess.computer(s,level);
     s=chess.move(s,reply);waiting=false;end(chess.square(reply.from)+'–'+chess.square(reply.to));draw();
    },45);
   }else draw();
  }
  function end(attempt){
   const k=chess.positionKey(s),times=(history.get(k)||0)+1;
   history.set(k,times);
   const result=chess.outcome(s,times);
   if(!result)return false;
   finished=true;
   const win=result==='mate'&&s.turn==='b';
   record(win,attempt);
   mark(names[result]+(result==='mate'?(win?'، فزت بالمباراة.':'، فاز الكمبيوتر.'):' .'),win);
   return true;
  }
  function draw(){
   promos.replaceChildren();
   const ls=finished||waiting?[]:chess.legal(s);
   notice.textContent=finished?'انتهت الجولة.':waiting?'دور الكمبيوتر…':chess.checked(s,s.turn)?'ملكك في كش.':'دورك بالأبيض.';
   const pieces=s.cells.map((p,i)=>{
    const destinations=ls.filter(m=>m.from===selected&&m.to===i);
    const label=chess.square(i)+(p?' '+chess.glyph[p]:' فارغة');
    return el('button',{type:'button',class:'piece '+((i+(i>>3))%2?'dark':'light')+(i===selected?' selected':'')+(destinations.length?' destination':''),'aria-label':label,onClick:()=>{
     if(finished||waiting)return;
     if(destinations.length===1){run(destinations[0]);return;}
     if(destinations.length>1){
      promos.replaceChildren(...destinations.map(m=>button('ترقية إلى '+chess.glyph[m.promotion.toUpperCase()],()=>run(m))));return;
     }
     if(selected!==-1&&!ls.some(m=>m.from===i)){mark('الخانة غير قانونية. اختر خانة مميزة وتأكد أن ملكك آمن.',false);}
     selected=ls.some(m=>m.from===i)?i:-1;draw();
    }},chess.glyph[p]||'');
   });
   board.replaceChildren(...pieces);
  }
  function proposal(){
   if(finished||waiting)return;
   const m=isMate?chess.mates(start)[0]:chess.computer(s,Math.min(3,level));
   if(!m)return;
   selected=m.from;draw();
   mark('ابدأ بالقطعة في '+chess.square(m.from)+'.',null);
  }
  const more=button(isMate?'عرض الحل':'شرح نقلة مرشحة',()=>{
   if(waiting)return;
   const options=isMate?chess.mates(start):(finished?[]:[chess.computer(s,level)].filter(Boolean));
   if(!options.length)return;
   const steps=options.map(m=>'انقل '+chess.glyph[(isMate?start:s).cells[m.from]]+' من '+chess.square(m.from)+' إلى '+chess.square(m.to)+'.');
   explain(steps.concat(isMate?'تحقق من خانات هروب الملك ومن إمكان صد الهجوم أو أسر القطعة.':'بعد تعيين النقلة، افحص كش الخصم وعمليات الأسر المحتملة.'),'قارن كل النقـلات المرشحة وخيارات الدفاع قبل الاختيار.');
  });
  panel.append(notice,board,promos,controls(hint(proposal),more));
  const lesson=el('details',{},[el('summary',{},'دروس الشطرنج من البداية إلى التحليل'),...chess.lessons.map(([title,body])=>el('section',{},[el('h3',{},title),el('p',{},body)]))]);
  panel.append(lesson);draw();return;
 }
 if(game.id==='sudoku'){
  let dims=sizes[3];
  const pick=el('select',{'aria-label':'حجم السودوكو'},sizes.map(([a,b],i)=>el('option',{value:String(i)},(a*b)+' × '+(a*b)+(a!==b?' ('+a+' × '+b+')':''))));
  pick.value='3';
  const area=el('div',{});panel.append(el('label',{},['حجم الشبكة',pick]),area);
  const init=()=>{
   const local=sudoku(...dims,level,random(seed)),{n,cells,solution:answer,br,bc}=local, board=grid(n);
   const inputs=cells.map((v,i)=>{
    const y=Math.floor(i/n), x=i%n;
    const input=el('input',{type:'text',inputmode:'numeric',maxlength:'2','aria-label':'صف '+(y+1)+' عمود '+(x+1)});
    input.value=v||'';
    if(v){input.readOnly=true;input.classList.add('static');}
    if((x+1)%bc===0)input.style.borderRight='2px solid #bea275';
    if((y+1)%br===0)input.style.borderBottom='2px solid #bea275';
    input.addEventListener('input',()=>input.classList.remove('conflict'));
    return input;
   });
   board.append(...inputs);
   let finished=false, shown=new Set();
   const first=()=>inputs.findIndex((input,i)=>!cells[i]&&!input.value&&!shown.has(i));
   area.replaceChildren(board,controls(button('تحقق',()=>{
    if(finished)return;
    const vals=inputs.map(i=>Number(i.value.replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)%16))));
    const errors=vals.map((v,i)=>v!==answer[i]?i:-1).filter(i=>i>=0);
    if(errors.length){const i=errors[0];inputs[i].classList.add('conflict');mark('راجع الصف '+(1+Math.floor(i/n))+' والعمود '+(1+i%n)+'. بقي '+errors.length+' خانات فارغة أو غير صحيحة.',false);record(false,'خانات تحتاج مراجعة: '+errors.length);}
    else {finished=true;mark('اكتملت الشبكة الصحيحة.',true);record(true,'شبكة '+n+' × '+n);}
   }),hint(()=>{
    const i=first();
    if(i<0)return;
    shown.add(i); mark('ابدأ من الصف '+(Math.floor(i/n)+1)+' والعمود '+(i%n+1)+'. جرّب استبعاد أرقام الصف والعمود والصندوق. القيمة الصحيحة '+answer[i]+'.',null);
   }),button('عرض الحل',()=>{
    finished=true;record(false,'تم عرض الحل');
    explain(['ابدأ بالخانات ذات الاحتمال الوحيد.','إذا بقيت عدة قيم محتملة، اختبر تعارضها مع الصندوق والعمود.','الشبكة المكتملة:\n'+Array.from({length:n},(_,i)=>answer.slice(i*n,(i+1)*n).join(' ')).join('\n')],'جرّب البحث أولاً عن الرقم الذي لا يصلح إلا في خانة واحدة داخل صندوق.');
   })));
  };
  pick.addEventListener('change',()=>{dims=sizes[Number(pick.value)];init();});init();return;
 }
 if(game.id==='maze'){
  const {n,nodes,path}=maze(level,r),board=grid(n);let current=0, done=false, shown=false;
  function draw(){
   const entries=nodes.map((neighbors,i)=>{
    const cell=el('button',{class:'maze-cell'+(shown&&path.includes(i)?' link-path':''),type:'button','aria-label':'صف '+(1+Math.floor(i/n))+' عمود '+(i%n+1),onClick:()=>travel(i)},i===current?'●':i===n*n-1?'★':'');
    for(const [delta,side,valid] of [[1,'Right',i%n<n-1],[-1,'Left',i%n>0],[n,'Bottom',true],[-n,'Top',true]]) if(valid&&neighbors.includes(i+delta))cell.style['border'+side]='1px solid transparent';
    return cell;
   });board.replaceChildren(...entries);
  }
  function travel(i){
   if(done)return;
   if(!nodes[current].includes(i)){mark('يوجد جدار أو أن المربع غير مجاور. اختر خانة متصلة.',false);record(false,'عبور غير مسموح');return;}
   current=i;draw();
   if(i===n*n-1){done=true;mark('وصلت إلى المخرج.',true);record(true,'المخرج');}
  }
  panel.append(board,controls(...[['↑',-n],['↓',n],['←',-1],['→',1]].map(([s,d])=>button(s,()=>travel(current+d))),hint(()=>{
   const toward=n*n-1, parents=new Map([[current,-1]]),queue=[current];
   for(const i of queue)for(const j of nodes[i])if(!parents.has(j)){parents.set(j,i);queue.push(j);}
   let next=toward;
   while(parents.get(next)!==current&&parents.get(next)!==-1)next=parents.get(next);
   mark('اتجه نحو الصف '+(1+Math.floor(next/n))+' والعمود '+(next%n+1)+'.',null);
  }),button('عرض المسار',()=>{if(!done){done=true;record(false,'تم عرض المسار');}shown=true;draw();explain(['ابدأ من المربع العلوي الأيسر.','اتبع المربعات المضيئة حتى النجمة.'],'عند مواجهة طريق مسدود عد إلى آخر تقاطع وجرّب فرعاً آخر.');})));
  draw();return;
 }
 if(game.id==='hanoi'){
  const {n,solution:steps,pegs}=hanoi(level),row=el('div',{class:'row'});let selected=-1, moves=0,done=false;
  function draw(){
   row.replaceChildren(...pegs.map((disks,i)=>el('button',{class:'peg'+(selected===i?' selected':''),type:'button',onClick:()=>{
    if(done)return;
    if(selected===i){selected=-1;draw();return;}
    if(selected===-1){if(disks.length)selected=i;draw();return;}
    const from=pegs[selected],top=from.at(-1);
    if(disks.length&&disks.at(-1)<top){record(false,'قرص أكبر فوق أصغر');mark('لا يصح وضع قرص أكبر فوق قرص أصغر.',false);selected=-1;draw();return;}
    disks.push(from.pop());selected=-1;moves++;draw();
    if(pegs[2].length===n){done=true;record(true,String(moves));mark('اكتمل البرج خلال '+moves+' حركة. الحد الأدنى '+steps.length+'.',true);}
   }},[...disks].reverse().map(d=>{const disk=el('span',{class:'disk','aria-label':'قرص '+d});disk.style.width=(20+d/n*65)+'%';return disk;}).concat('عمود '+(i+1)))));
  }
  panel.append(row,controls(hint(()=>mark('ضع البرج الأصغر مؤقتاً في العمود الأوسط حتى تتمكن من تحريك القرص الأكبر إلى الهدف.',null)),button('عرض الحركات',()=>{
   explain(['انقل البرج الأصغر للعمود المساعد.','انقل القرص الأكبر للثالث.','أعد بناء البرج فوق الأكبر. الحركات من البداية:\n'+steps.map(([a,b])=>(a+1)+'→'+(b+1)).join('  ')],'إذا أردت تعليم المسار، جرّب بثلاثة أقراص أولاً وكرر النمط على البرج الأكبر.');
  })));draw();return;
 }
 if(game.id==='crossword'){
  const {width,cells,words}=crossword(level,r),board=grid(width,true);let solved=false,hints=0;
  const inputs=cells.map((symbol,i)=>symbol?el('input',{type:'text',maxlength:'1','aria-label':'صف '+(1+Math.floor(i/width))+' عمود '+(1+i%width),onInput:e=>e.target.classList.remove('conflict')}):el('span',{class:'void'}));
  board.append(...inputs);
  panel.append(board,el('ol',{},words.map(w=>el('li',{},(w.vertical?'عمودي، العمود '+(w.col+1):'أفقي، الصف الأول')+' · '+w.clue))),
   controls(button('تحقق',()=>{
    if(solved)return;
    const errors=cells.map((c,i)=>c&&inputs[i].value.trim()!==c?i:-1).filter(i=>i>=0);
    if(errors.length){inputs[errors[0]].classList.add('conflict');record(false,'خانات تحتاج مراجعة: '+errors.length);mark('ابدأ بالخانة المظللة. راجع عدد الحروف والتقاطع بين التعريفين.',false);}
    else {solved=true;record(true,'شبكة مكتملة');mark('كل الكلمات والتقاطعات صحيحة.',true);}
   }),hint(()=>{
    const w=words[hints++%words.length];mark(w.clue+' · '+w.word.length+' حروف، يبدأ بحرف '+w.word[0]+'.',null);
   }),button('الحل',()=>explain(words.map(w=>w.clue+' ← '+w.word),'قد تعرف الكلمة العمودية أولاً وتستخدم حرف التقاطع لحل الأفقية.'))));
  return;
 }
 if(game.id==='pairs'){
  const symbols=['◆','●','▲','■','✚','✦','◇','○','△','□','✧'],pool=symbols.slice(0,level+3),values=shuffle([...pool,...pool],r);
  const board=grid(4), found=new Set(); let open=[], busy=false;
  function draw(){
   board.replaceChildren(...values.map((symbol,i)=>el('button',{type:'button','aria-label':'بطاقة '+(i+1)+(open.includes(i)||found.has(i)?' '+symbol:''),onClick:()=>{
    if(busy||open.includes(i)||found.has(i))return;
    open.push(i);draw();if(open.length<2)return;
    const [a,b]=open;
    if(values[a]===values[b]){
     open.forEach(x=>found.add(x));open=[];draw();
     if(found.size===values.length){mark('كشفت كل الأزواج.',true);record(true,'كل الأزواج');}
    }else{
     busy=true;mark('الرمزان مختلفان. تذكر موضع كل واحد قبل إغلاق البطاقتين.',false);record(false,values[a]+' '+values[b]);
     later(()=>{busy=false;open=[];draw();},650);
    }
   }},open.includes(i)||found.has(i)?symbol:'؟')));
  }
  panel.append(board,controls(hint(()=>{
   const i=values.findIndex((_,idx)=>!found.has(idx));
   if(i>=0)mark('ابدأ من البطاقة '+(i+1)+' وابحث عن نظير الرمز الذي يظهر فيها.',null);
  }),button('عرض توزيع الأزواج',()=>explain(pool.map(s=>s+' في البطاقتين '+values.flatMap((v,i)=>v===s?[i+1]:[]).join(' و ')),'امسح البطاقات بالترتيب وتذكّر أول موضع ظهر فيه كل رمز.'))));draw();return;
 }
 if(game.id==='colors'){
  const labels=['أصفر','أخضر','أزرق','وردي','بنفسجي'],colors=['#f0c777','#6fe8b6','#8bc8ff','#ffaab9','#d7acff'];
  const seq=Array.from({length:level+2},()=>Math.floor(r()*colors.length));
  const row=el('div',{class:'row'}), notice=el('p',{'aria-live':'polite'},'اضغط ابدأ لعرض التسلسل.');
  let playing=false, seen=false, stack=[],done=false;
  function answer(i){
   if(playing||!seen||done)return;
   stack.push(i);
   if(i!==seq[stack.length-1]){
    record(false,stack.map(x=>labels[x]).join('،'));mark('اللون في الموضع '+stack.length+' مختلف. حاول استرجاعه من لون الموضع السابق.',false);stack=[];return;
   }
   notice.textContent='تقدّمك '+stack.length+' / '+seq.length;
   if(stack.length===seq.length){done=true;record(true,'تسلسل الألوان');mark('استعدت ترتيب الألوان كاملاً.',true);}
  }
  const pads=colors.map((c,i)=>{
   const pad=button(labels[i],()=>answer(i),'swatch');pad.style.color=c;return pad;
  });
  row.append(...pads);
  const start=button('ابدأ العرض',()=>{
   if(playing||done)return;
   playing=true;seen=false;stack=[];start.disabled=true;
   let cursor=0;
   const show=()=>{
    if(cursor===seq.length){seen=true;playing=false;notice.textContent='.أعد التسلسل الآن';return;}
    const i=seq[cursor],speed=880-level*60;cursor++;
    pads[i].style.background=colors[i];pads[i].style.color='#141420';notice.textContent=labels[i];
    later(()=>{pads[i].style.background='';pads[i].style.color=colors[i];notice.textContent='…';later(show,150);},speed);
   };
   show();
  });
  panel.append(notice,row,controls(start,hint(()=>{if(seen&&!done)mark('أول لون هو '+labels[seq[0]]+'.',null);}),button('الحل',()=>{if(!seen||done)return;done=true;record(false,'تم عرض الحل');explain(seq.map(i=>labels[i]),'اربط كل لون بمكانه وباسم مألوف.');})));
  return;
 }
 if(game.id==='tracking'){
  const field=el('div',{class:'track'}),count=level+3, targets=new Set(shuffle(Array.from({length:count},(_,i)=>i),r).slice(0,2+Math.floor(level/3))), picked=new Set();
  const paths=Array.from({length:count},(_,i)=>({x:(i%5)*.19+.02,y:(Math.floor(i/5)+1)*.26,dx:(r()>.5?1:-1)*(.08+r()*.22),dy:(r()>.5?1:-1)*(.08+r()*.2)}));
  let phase='ready', frame=0;
  const dots=paths.map((_,i)=>button('●',()=>{
   if(phase!=='answer')return;
   if(picked.has(i))picked.delete(i);else picked.add(i);
   dots[i].classList.toggle('selected',picked.has(i));
   dots[i].setAttribute('aria-pressed',String(picked.has(i)));
  }));
  dots.forEach((dot,i)=>dot.setAttribute('aria-label','جسم '+(i+1)));
  field.append(...dots);
  function paint(t){
   const edge=v=>1-Math.abs(1-((v%2+2)%2));
   dots.forEach((d,i)=>{
    const {x,y,dx,dy}=paths[i];
    d.style.left='calc((100% - 36px) * '+edge(x+t*dx)+')';
    d.style.top='calc((100% - 36px) * '+edge(y+t*dy)+')';
    const highlight=targets.has(i)&&(phase==='ready'||phase==='done');
    d.style.color=highlight?'#f1cc83':'#a8b8cf';
    d.textContent=highlight?'★':'●';
   });
  }
  const start=button('ابدأ الحركة',()=>{
   if(phase!=='ready')return;
   start.disabled=true;phase='moving';
   const began=performance.now(), limit=2800+level*420;
   function draw(now){
    const elapsed=now-began;paint(elapsed/1000);
    if(elapsed<limit){frame=requestAnimationFrame(draw);return;}
    phase='answer';mark('اختر '+targets.size+' أجسام ثم تحقق من اختيارك.',null);
   }
   frame=requestAnimationFrame(draw);
  });
  signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true});
  panel.append(field,controls(start,button('تحقق',()=>{
   if(phase!=='answer')return;
   if(picked.size!==targets.size){mark('اختر '+targets.size+' أجسام أولاً.',false);return;}
   const ok=[...picked].every(i=>targets.has(i));phase='done';
   dots.forEach((d,i)=>{if(targets.has(i)){d.textContent='★';d.style.color='#f1cc83';}});
   record(ok,[...picked].map(i=>i+1).join(','));
   mark(ok?'تابعت جميع الأهداف بنجاح.':'بعض الاختيارات كانت لأجسام أخرى. تظهر الأهداف الصحيحة الآن بالنجوم.',ok);
  }),button('طريقة التتبّع',()=>explain(['حدّد موضع الأهداف قبل الحركة.','حافظ على نظرك قريباً من وسط المجموعة.','عند تقاطع جسمين تابع اتجاه الحركة السابق.'],'تتبّع الأهداف كتجمّع مؤقت كلما أمكن.'))));paint(0);return;
 }
 if(game.id==='lights'){
  const n=3+Math.floor(level/2),size=n*n, board=grid(n), active=Array(size).fill(false);
  const path=shuffle(Array.from({length:size},(_,i)=>i),r).slice(0,level+2);
  function neighbors(i){return [i,i%n?i-1:-1,i%n<n-1?i+1:-1,i>=n?i-n:-1,i<size-n?i+n:-1].filter(j=>j>=0);}
  function flip(i){neighbors(i).forEach(j=>active[j]=!active[j]);}
  path.forEach(flip);
  if(!active.some(Boolean)){path.push(0);flip(0);}
  let done=false, moves=0;
  function draw(){
   board.replaceChildren(...active.map((lit,i)=>el('button',{type:'button',class:lit?'light':'static','aria-label':'صف '+(1+Math.floor(i/n))+' عمود '+(1+i%n)+(lit?' مضاءة':' مطفأة'),onClick:()=>{
    if(done)return;
    flip(i);moves++;draw();
    if(!active.some(Boolean)){done=true;record(true,String(moves));mark('انطفأت جميع الأنوار خلال '+moves+' حركة.',true);}
   }},lit?'✦':'·')));
  }
  panel.append(board,controls(hint(()=>mark('أي ضغطة تكررها مرتين تلغي أثرها. تتبع تأثير كل خانة على الصف التالي.',null)),button('عرض مسار من البداية',()=>explain(['أعد الجولة بالمفتاح نفسه إن أردت تجربة المسار.','اضغط الخلايا التالية بترقيم من اليسار في كل صف: '+path.map(i=>i+1).join('، '),'الترتيب لا يغيّر أثر الضغطات المتمايزة.'],'جرّب إطفاء الصف الأول بالضغط في الصف الثاني، ثم تابع حتى الصف الأخير.'))));draw();
 }
}
