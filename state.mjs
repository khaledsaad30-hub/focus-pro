export const blank = () => ({version:1,entries:[],sound:false,motion:true,storeClicks:0,started:null});
const idlike=/^[a-z][a-z0-9-]{0,50}$/;
export function parse(raw){
 const x=JSON.parse(raw);
 if(!x||x.version!==1||!Array.isArray(x.entries)||x.entries.length>30000||typeof x.sound!=='boolean'||typeof x.motion!=='boolean'||!Number.isSafeInteger(x.storeClicks)||x.storeClicks<0||x.started!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(x.started))throw new Error('صيغة الملف غير صالحة');
 const entries=x.entries.map(e=>{
  if(!e||!idlike.test(e.id)||!Number.isInteger(e.level)||e.level<1||e.level>7||!Number.isInteger(e.seed)||e.seed<0||e.seed>4294967295||typeof e.ok!=='boolean'||!Number.isFinite(e.ms)||e.ms<0||e.ms>86400000||!Number.isInteger(e.at)||e.at<0||e.at>8640000000000000||typeof e.mode!=='string'||e.mode.length>80||typeof e.answer!=='string'||e.answer.length>200)throw new Error('سجل محاولات غير صالح');
  return {id:e.id,level:e.level,seed:e.seed,ok:e.ok,ms:e.ms,at:e.at,mode:e.mode,answer:e.answer};
 });
 return {version:1,entries,sound:x.sound,motion:x.motion,storeClicks:x.storeClicks,started:x.started};
}
export function recommended(entries,id){
 const recent=entries.filter(e=>e.id===id).slice(-6);
 const last=recent.at(-1)?.level??1;
 if(recent.length<3)return last;
 const accuracy=recent.filter(e=>e.ok).length/recent.length;
 return Math.max(1,Math.min(7,last+(accuracy>=.8?1:accuracy<.5?-1:0)));
}
export function metrics(entries){
 return {total:entries.length,correct:entries.filter(e=>e.ok).length,seconds:entries.length?entries.reduce((a,e)=>a+e.ms,0)/entries.length/1000:0,points:entries.reduce((a,e)=>a+(e.ok?e.level*10:0),0)};
}
export function dateKey(date=new Date()){
 const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);
 const value=part=>p.find(x=>x.type===part).value;
 return value('year')+'-'+value('month')+'-'+value('day');
}
