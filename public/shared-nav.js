import {connect,paint} from './session.js';
function translate(){const fi=document.documentElement.lang==='fi';for(const a of document.querySelectorAll('[data-nav-en]'))a.textContent=fi?a.dataset.navFi:a.dataset.navEn}translate();new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
if(!document.querySelector('#profile-menu'))connect().then(paint).catch(()=>document.documentElement.classList.remove('account-checking'));
