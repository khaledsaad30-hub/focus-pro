import {shuffle} from './engine.mjs';
const range=n=>Array.from({length:n},(_,i)=>i);
export const sizes=[[2,2],[2,3],[3,2],[3,3],[3,4],[4,3],[4,4],[5,5]];
export function sudokuCount(cells,br,bc,maxNodes=18000){
 const n=br*bc, full=(1<<n)-1;
 const rs=range(n).fill(0),cs=range(n).fill(0),bs=range(n).fill(0);
 const block=i=>Math.floor(i/n/br)*(n/bc)+Math.floor(i%n/bc);
 const blanks=[];let nodes=0;
 for(let i=0;i<cells.length;i++){
  const v=cells[i];
  if(!v){blanks.push(i);continue;}
  const row=Math.floor(i/n),col=i%n,box=block(i),bit=1<<(v-1);
  if((rs[row]|cs[col]|bs[box])&bit)return 0;
  rs[row]|=bit;cs[col]|=bit;bs[box]|=bit;
 }
 function solve(indices){
  if(++nodes>maxNodes)return 2;
  if(!indices.length)return 1;
  let best=-1,bits=0,count=Infinity;
  for(const i of indices){
   const available=full&~(rs[Math.floor(i/n)]|cs[i%n]|bs[block(i)]);
   if(!available)return 0;
   let k=0;
   for(let a=available;a;a&=a-1)k++;
   if(k<count){best=i;bits=available;count=k;if(k===1)break;}
  }
  const other=indices.filter(i=>i!==best),row=Math.floor(best/n),col=best%n,box=block(best);
  let total=0;
  for(;bits&&total<2;bits&=bits-1){
   const b=bits&-bits;
   rs[row]|=b;cs[col]|=b;bs[box]|=b;
   total+=solve(other);
   rs[row]^=b;cs[col]^=b;bs[box]^=b;
  }
  return Math.min(total,2);
 }
 return solve(blanks);
}
export function sudoku(br,bc,level,r){
 const n=br*bc, seq=shuffle(range(n).map(x=>x+1),r);
 const rows=shuffle(range(bc),r).flatMap(g=>shuffle(range(br),r).map(i=>g*br+i));
 const cols=shuffle(range(br),r).flatMap(g=>shuffle(range(bc),r).map(i=>g*bc+i));
 const solution=rows.flatMap(y=>cols.map(x=>seq[(x+(y%br)*bc+Math.floor(y/br))%n]));
 const cells=[...solution];
 let remaining=Math.floor(n*n*(.28+.05*level));
 for(const i of shuffle(range(n*n),r)){
  if(!remaining)break;
  cells[i]=0;
  if(sudokuCount(cells,br,bc,n>16?2200:10000)===1)remaining--;
  else cells[i]=solution[i];
 }
 return {n,cells,solution,br,bc};
}
export function maze(level,r){
 const n=4+level, nodes=range(n*n).map(()=>[]),seen=new Set([0]), stack=[0];
 while(stack.length){
  const i=stack.at(-1),x=i%n,y=Math.floor(i/n);
  const available=[x>0?i-1:-1,x<n-1?i+1:-1,y>0?i-n:-1,y<n-1?i+n:-1].filter(j=>j>=0&&!seen.has(j));
  if(!available.length){stack.pop();continue;}
  const j=available[Math.floor(r()*available.length)];
  nodes[i].push(j);nodes[j].push(i);seen.add(j);stack.push(j);
 }
 const parent=new Map([[0,-1]]),queue=[0];
 for(const i of queue) for(const j of nodes[i]) if(!parent.has(j)){parent.set(j,i);queue.push(j);}
 const path=[];
 for(let i=n*n-1;i!==-1;i=parent.get(i))path.unshift(i);
 return {n,nodes,path};
}
export function hanoi(level){
 const n=level+1,target=2,solution=[];
 function transfer(count,from,to,spare){
  if(!count)return;
  transfer(count-1,from,spare,to);solution.push([from,to]);transfer(count-1,spare,to,from);
 }
 transfer(n,0,target,1);
 return {n,solution,pegs:[range(n).map(i=>n-i),[],[]]};
}
const crosswordBank=[
 [['ساعة','نقرأ الوقت بها'],['سحاب','قد ينزل منه المطر'],['علم','رمز يرفع على السارية']],
 [['كتاب','صفحات للقراءة'],['كرة','جسم دائري للعب'],['تاج','يلبس فوق الرأس']],
 [['مفتاح','يفتح القفل'],['مطر','ماء يسقط من السحاب'],['فيل','حيوان له خرطوم']],
 [['ميزان','يقيس الوزن'],['ماء','سائل نحتاجه للشرب'],['يد','نمسك الأشياء بها']],
 [['قلم','أداة للكتابة'],['قمر','يدور حول الأرض'],['لون','مثل الأحمر أو الأخضر']],
 [['حصان','حيوان تصهل صغاره وكباره'],['حبر','سائل للكتابة'],['صقر','طائر جارح']],
 [['بحر','مسطح كبير من الماء المالح'],['باب','مدخل يمكن فتحه'],['حبل','خيوط سميكة للربط']]
];
export function crossword(level,r){
 const [across,...down]=crosswordBank[(level-1+Math.floor(r()*crosswordBank.length))%crosswordBank.length];
 const words=[{word:across[0],clue:across[1],row:0,col:0,vertical:false}];
 for(const [word,clue] of down) words.push({word,clue,row:0,col:across[0].indexOf(word[0]),vertical:true});
 const width=across[0].length,height=Math.max(...down.map(x=>x[0].length)),cells=range(width*height).fill('');
 for(const {word,row,col,vertical} of words) [...word].forEach((c,i)=>{cells[(row+(vertical?i:0))*width+col+(vertical?0:i)]=c;});
 return {width,height,cells,words};
}
