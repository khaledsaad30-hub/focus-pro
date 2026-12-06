const languageKey='KhldwnMindPRO.language';
const strings={
 ar:{other:'English',switchLabel:'عرض الموقع بالإنجليزية',skip:'انتقل للمحتوى',logo:'شعار متجر خلدون',brand:'مجد الخلدون للتحدي',title:'Khldwn Mind PRO | مجد الخلدون للتحدي',navigation:'التنقل',links:['الألعاب','التدريب','تقدّمي','المتجر'],footer:'للترفيه والتدريب الذهني فقط. النتائج ليست تشخيصاً طبياً أو مقياساً سريرياً للذكاء.',settings:'الإعدادات والخصوصية',rewards:'المكافآت',headline:'اختبر ذكاءك واكسب خصم 5% و10% من متجر خلدون'},
 en:{other:'العربية',switchLabel:'View this site in Arabic',skip:'Skip to content',logo:'Khaldon store logo',brand:'Khaldon Challenge',title:'Khldwn Mind PRO | Khaldon Challenge',navigation:'Navigation',links:['Games','Training','My progress','Store'],footer:'For entertainment and cognitive practice only. Results are not a medical diagnosis or a clinical measure of intelligence.',settings:'Settings and privacy',rewards:'Rewards',headline:'Test your skills and earn 5% or 10% off at the Khaldon store'}
};

export function configureLanguage(){
 const requested=new URLSearchParams(location.search).get('lang');
 let saved;
 try{saved=localStorage.getItem(languageKey);}catch{}
 const lang=requested==='en'||requested==='ar'?requested:saved==='en'?'en':'ar';
 try{localStorage.setItem(languageKey,lang);}catch{}
 const labels=strings[lang],other=lang==='en'?'ar':'en';
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==='en'?'ltr':'rtl';
 document.title=labels.title;
 document.querySelector('.skip').textContent=labels.skip;
 document.querySelector('.store-logo').alt=labels.logo;
 document.querySelector('.brand-name').textContent=labels.brand;
 const nav=document.querySelector('nav');
 nav.setAttribute('aria-label',labels.navigation);
 nav.querySelectorAll('a:not(.language-switch)').forEach((a,i)=>{a.textContent=labels.links[i];});
 document.querySelector('footer p').textContent=labels.footer;
 document.querySelector('footer a[href="#settings"]').textContent=labels.settings;
 document.querySelector('footer a[href="#rewards"]').textContent=labels.rewards;
 const alternate=document.querySelector('.language-switch');
 alternate.textContent=labels.other;
 alternate.lang=other;
 alternate.hreflang=other;
 alternate.setAttribute('aria-label',labels.switchLabel);
 function syncLink(){
  const url=new URL(location.href);
  url.searchParams.set('lang',other);
  if(location.hash.startsWith('#play/')&&location.hash.split('/').length<4)url.hash='#library';
  alternate.href=url.href;
 }
 syncLink();
 window.addEventListener('hashchange',syncLink);
 if(lang==='en'){
  document.querySelector('main h1').textContent=labels.headline;
  document.querySelector('main p').textContent='Play chess and Sudoku and train your memory and focus with a free personalized 90-day program.';
 }
 return lang;
}
