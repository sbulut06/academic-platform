try{const session=JSON.parse(localStorage.getItem('ac-closed-session-v1')||'null');const user=session?.user;if(user&&session?.access_token){const m=user.user_metadata||{};const name=[m.ac_first_name,m.ac_last_name].filter(x=>typeof x==='string').map(x=>x.trim().slice(0,60)).filter(Boolean).join(' ')||user.email||'';const apply=()=>{for(const link of document.querySelectorAll('nav a[href="/account"]')){if(!name)continue;link.textContent=location.pathname.startsWith('/account')?(localStorage.getItem('ac2-language')==='fi'?'Oma tili':'My account'):name.slice(0,120);link.removeAttribute('data-i');link.removeAttribute('data-nav-en');link.removeAttribute('data-nav-fi')}};const observer=new MutationObserver(()=>{if(document.querySelector('nav a[href="/account"]')){observer.disconnect();apply()}});observer.observe(document.documentElement,{childList:true,subtree:true});document.addEventListener('DOMContentLoaded',()=>{observer.disconnect();apply()},{once:true})}}catch{}
if(location.pathname==='/'||location.pathname==='/index.html'){const view=new URLSearchParams(location.search).get('view');if(view==='journey'||view==='about'){document.documentElement.classList.add('initial-view-pending');document.documentElement.dataset.initialView=view}}
document.addEventListener('DOMContentLoaded',()=>{
 const nav=document.querySelector('header nav');if(!nav||nav.children.length!==5)return;
 const toggle=document.createElement('button');toggle.type='button';toggle.className='mobile-nav-toggle';toggle.setAttribute('aria-expanded','false');
 const label=()=>{toggle.setAttribute('aria-label',document.documentElement.lang==='fi'?'Valikko':'Menu')};label();new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 toggle.textContent='☰';nav.append(toggle);nav.classList.add('compact-nav');
 const set=open=>{nav.classList.toggle('nav-expanded',open);toggle.setAttribute('aria-expanded',String(open))};
 toggle.addEventListener('click',()=>set(!nav.classList.contains('nav-expanded')));
 nav.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('nav-expanded')){set(false);toggle.focus()}});
 nav.addEventListener('click',e=>{if(e.target.closest('.nav')&&nav.classList.contains('nav-expanded')){set(false);if(e.target.closest('button'))toggle.focus()}});
 document.addEventListener('click',e=>{if(!nav.contains(e.target))set(false)});
});
