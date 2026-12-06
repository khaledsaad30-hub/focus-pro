const back='rnbqkbnr';
const opposite=t=>t==='w'?'b':'w';
const team=p=>p===p.toUpperCase()?'w':'b';
const pos=(x,y)=>x>=0&&x<8&&y>=0&&y<8?y*8+x:-1;
const steps={n:[[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]],b:[[1,1],[1,-1],[-1,1],[-1,-1]],r:[[1,0],[-1,0],[0,1],[0,-1]]};
steps.q=[...steps.b,...steps.r]; steps.k=steps.q;
export const glyph={K:'♔',Q:'♕',R:'♖',B:'♗',N:'♘',P:'♙',k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
export const weights={p:100,n:320,b:330,r:500,q:900,k:0};
export function fen(value){
 const [board,turn,rights,ep,clock]=value.split(' ');
 const cells=[...board.replaceAll('/','').replace(/[1-8]/g,x=>'.'.repeat(+x))].map(x=>x==='.'?'':x);
 return {cells,turn,rights:rights.replace('-',''),ep:ep==='-'?-1:('abcdefgh'.indexOf(ep[0])+(8-Number(ep[1]))*8),clock:Number(clock)||0};
}
export const initial=()=>fen(back+'/pppppppp/8/8/8/8/PPPPPPPP/'+back.toUpperCase()+' w KQkq - 0 1');
export const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
function pseudo(s,from,attacks=false){
 const {cells}=s,p=cells[from],t=team(p),type=p.toLowerCase(),x=from%8,y=from>>3;
 const moves=[];
 function add(to,flags={}){
  if(to<0)return;
  if(!attacks&&cells[to]&&(team(cells[to])===t||cells[to].toLowerCase()==='k'))return;
  if(type==='p'&&!attacks&&(to<8||to>=56)) for(const promotion of 'qrbn') moves.push({from,to,promotion,...flags});
  else moves.push({from,to,...flags});
 }
 if(type==='p'){
  const d=t==='w'?-1:1;
  for(const dx of [-1,1]){
   const to=pos(x+dx,y+d);
   if(to>=0&&(attacks||cells[to]||s.ep===to)) add(to,{enPassant:!attacks&&!cells[to]});
  }
  const one=pos(x,y+d);
  if(!attacks&&one>=0&&!cells[one]){
   add(one);
   if(y===(t==='w'?6:1)&&!cells[one+d*8])add(one+d*8,{double:true});
  }
  return moves;
 }
 for(const [dx,dy] of steps[type]){
  for(let k=1;k<=(type==='n'||type==='k'?1:7);k++){
   const to=pos(x+dx*k,y+dy*k);
   if(to<0)break;
   add(to);
   if(cells[to])break;
  }
 }
 if(type==='k'&&!attacks&&from===(t==='w'?60:4)&&!checked(s,t)){
  for(const dir of [1,-1]){
   const flag=t==='w'?(dir===1?'K':'Q'):(dir===1?'k':'q');
   if(!s.rights.includes(flag)||cells[from+(dir===1?3:-4)]!==(t==='w'?'R':'r'))continue;
   if(cells[from+dir]||cells[from+2*dir]||(dir===-1&&cells[from-3]))continue;
   const mid=move(s,{from,to:from+dir});
   if(!checked(mid,t))add(from+2*dir,{castle:dir});
  }
 }
 return moves;
}
export function checked(s,t){
 const target=s.cells.indexOf(t==='w'?'K':'k');
 return s.cells.some((p,i)=>p&&team(p)!==t&&pseudo(s,i,true).some(m=>m.to===target));
}
export function move(s,m){
 const cells=[...s.cells],p=cells[m.from],capture=cells[m.to]||m.enPassant, t=team(p);
 cells[m.from]=''; cells[m.to]=m.promotion?(t==='w'?m.promotion.toUpperCase():m.promotion):p;
 if(m.enPassant)cells[m.to+(t==='w'?8:-8)]='';
 if(m.castle){
  const rook=m.from+(m.castle===1?3:-4);
  cells[m.from+m.castle]=cells[rook]; cells[rook]='';
 }
 let rights=s.rights;
 if(p.toLowerCase()==='k')rights=rights.replace(t==='w'?/[KQ]/g:/[kq]/g,'');
 for(const [i,flag] of [[0,'q'],[7,'k'],[56,'Q'],[63,'K']]) if(m.from===i||m.to===i)rights=rights.replace(flag,'');
 return {cells,turn:opposite(t),rights,ep:m.double?(m.from+m.to)/2:-1,clock:capture||p.toLowerCase()==='p'?0:s.clock+1};
}
export function legal(s){
 return s.cells.flatMap((p,i)=>p&&team(p)===s.turn?pseudo(s,i).filter(m=>!checked(move(s,m),s.turn)):[]);
}
export function positionKey(s){return [s.cells.map(p=>p||'.').join(''),s.turn,s.rights,s.ep>=0&&legal(s).some(m=>m.enPassant)?s.ep:-1].join(' ');}
export function outcome(s,repetitions=1){
 if(!legal(s).length) return checked(s,s.turn)?'mate':'stalemate';
 if(s.clock>=100||repetitions>=3)return 'draw';
 const material=s.cells.map((p,i)=>[p.toLowerCase(),i]).filter(([p])=>p&&p!=='k');
 if(!material.length||material.length===1&&'bn'.includes(material[0][0]))return 'draw';
 if(material.every(([p])=>p==='b')&&new Set(material.map(([,i])=>(i+(i>>3))%2)).size===1)return 'draw';
 return '';
}
function evaluate(s){
 return s.cells.reduce((n,p,i)=>{
  if(!p)return n;
  const white=team(p)==='w', name=p.toLowerCase(),y=i>>3,x=i%8;
  const middle=14-Math.abs(2*x-7)-Math.abs(2*y-7);
  return n+(white?1:-1)*(weights[name]+(name==='k'?0:middle)+(name==='p'?(white?6-y:y-1)*6:0));
 },0)*(s.turn==='w'?1:-1);
}
function ordered(s,moves){
 return moves.sort((a,b)=>(weights[(s.cells[b.to]||'k').toLowerCase()]+(b.promotion?800:0))-(weights[(s.cells[a.to]||'k').toLowerCase()]+(a.promotion?800:0)));
}
export function computer(s,level){
 let nodes=0, exhausted=false;
 function search(p,d,alpha,beta,ply){
  if(++nodes>26000){exhausted=true;return evaluate(p);}
  if(p.clock>=100)return 0;
  const ms=ordered(p,legal(p));
  if(!ms.length)return checked(p,p.turn)?-100000+ply:0;
  if(d===0)return evaluate(p);
  for(const m of ms){
   alpha=Math.max(alpha,-search(move(p,m),d-1,-beta,-alpha,ply+1));
   if(alpha>=beta||exhausted)break;
  }
  return alpha;
 }
 const roots=ordered(s,legal(s)); let best=roots[0];
 for(let d=1;d<=Math.min(4,1+Math.floor(level/2));d++){
  let score=-Infinity, choice=best;
  for(const m of roots){
   const n=-search(move(s,m),d-1,-Infinity,-score,1);
   if(n>score){score=n;choice=m;}
   if(exhausted)break;
  }
  if(exhausted)break;
  best=choice;
 }
 return best;
}
export const lessons=[
 ['حركة القطع','الملك خطوة في أي اتجاه. الوزير يجمع حركة الرخ والفيل. الرخ أفقياً ورأسياً. الفيل قطرياً. الحصان يقفز بشكل حرف L. الجندي يتقدم ويأسر قطرياً.'],
 ['الكش والمات','إذا تعرّض الملك لهجوم، أبعده أو احجب الهجوم أو خذ القطعة المهاجمة. الكش مات هو كش لا توجد له نقلة قانونية. الجمود ملك غير مهدد بلا نقلة قانونية.'],
 ['قواعد خاصة','الجندي يستطيع التقدم مربعين من خانة البداية. الأخذ بالتجاوز متاح مباشرة بعد قفزة الجندي المجاور. الجندي يصل إلى آخر صف ويترقى. التبييت يحتاج ملكاً ورخاً لم يتحركا ومسار ملك خالياً من الهجوم.'],
 ['الافتتاح','جرّب 1.e4 ثم طوّر الحصان إلى f3 والفيل إلى c4 عندما تسمح النقلات. سيطر على الوسط وطوّر قطعك قبل تكرار تحريك القطعة نفسها.'],
 ['التكتيك','ابحث عن الكش والأخذ والتهديد. شوكة الحصان تهاجم هدفين، والتثبيت يقيّد قطعة تحمي الملك أو قطعة أثمن.'],
 ['النهايات','الملك يصبح نشطاً في النهايات. عند وجود ملك ووزير، ضيّق مساحة ملك الخصم وقرّب ملكك ثم نفذ المات قرب الحافة. انتبه من الجمود.'],
 ['التحليل المتقدم','احصر النقلات المرشحة، ثم احسب أفضل رد للخصم على كل منها. قارن نشاط القطع وبنية البيادق وأمان الملك قبل الالتزام بخط طويل.']
];
export const matePositions=[
 '7k/8/5KQ1/8/8/8/8/8 w - - 0 1',
 '6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1',
 '6k1/8/5KQ1/8/8/8/8/8 w - - 0 1',
 '8/8/8/8/8/5KQ1/8/7k w - - 0 1'
];
export function mates(s){return legal(s).filter(m=>outcome(move(s,m))==='mate');}
