import {readSaved,writeSaved} from './local-saved.mjs';
const id=document.querySelector('[data-id]').dataset.id,fi=document.documentElement.lang==='fi',b=document.querySelector('#detail-save'),status=document.querySelector('#detail-status');
function refresh(){b.textContent=Object.hasOwn(readSaved(),id)?(fi?'Poista':'Remove'):(fi?'Tallenna':'Save')}
b.onclick=()=>{try{const next=readSaved();if(Object.hasOwn(next,id))delete next[id];else next[id]='saved';writeSaved(next);refresh()}catch{status.textContent=fi?'Tallennus epäonnistui':'Could not save'}};
document.querySelector('#detail-share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);status.textContent=fi?'Linkki kopioitu':'Link copied'}catch{status.textContent=location.href}};
refresh();window.addEventListener('pageshow',refresh);window.addEventListener('storage',e=>{if(e.key==='ac2-saved'||e.key===null)refresh()});
