'use strict';
let lang='en';try{if(JSON.parse(localStorage.getItem('ac2-language'))==='fi')lang='fi'}catch{}
function render(){document.documentElement.lang=lang;for(const l of ['en','fi']){document.getElementById(l).hidden=l!==lang;const b=document.getElementById('lang-'+l);b.classList.toggle('active',l===lang);b.setAttribute('aria-pressed',String(l===lang))}}
for(const l of ['en','fi'])document.getElementById('lang-'+l).onclick=()=>{lang=l;try{localStorage.setItem('ac2-language',JSON.stringify(lang))}catch{}render()};render();
