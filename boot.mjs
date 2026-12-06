import {configureLanguage} from './language.mjs';

if(configureLanguage()==='en'){
 const {startEnglish}=await import('./en.mjs?v=5');
 startEnglish();
}else{
 await import('./app.mjs?v=5');
}
