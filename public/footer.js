const year=new Date().getFullYear();document.querySelectorAll('.footer-year').forEach(el=>{el.textContent=year>2026?'2026–'+year:'2026'});

const socialProfiles=[
['LinkedIn','https://www.linkedin.com/company/academic-compass/','<path d="M5 8h3v11H5zM6.5 3.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4zM10 8h3v1.5c.7-1.1 1.7-1.8 3.2-1.8 2.8 0 3.8 1.8 3.8 4.5V19h-3v-6c0-1.5-.5-2.4-1.8-2.4-1.4 0-2.2 1-2.2 2.5V19h-3z" fill="currentColor"/>'],
['Instagram','https://www.instagram.com/academiccompassorg','<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor"/>'],
['Facebook','https://www.facebook.com/academiccompass.org/','<path d="M14 21v-8h2.8l.5-3.2H14V8c0-1 .4-1.7 1.8-1.7H17V3.4c-.6-.1-1.5-.4-2.6-.4C11.7 3 10 4.7 10 7.7v2.1H7V13h3v8z" fill="currentColor"/>'],
['X','https://x.com/AcadCompassOrg','<path d="M4 3h4.5l12 18H16zM20 3 4 21" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>']
];
document.querySelectorAll('footer').forEach(footer=>{
 const brand=footer.querySelector('.brand');
 if(!brand||footer.querySelector('.footer-social'))return;
 const top=document.createElement('div');top.className='footer-top';
 const social=document.createElement('div');social.className='footer-social';social.setAttribute('role','navigation');social.setAttribute('aria-label','Social media');
 for(const [name,url,icon] of socialProfiles){
  const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label',name);a.title=name;
  a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+icon+'</svg>';social.append(a);
 }
 brand.before(top);top.append(brand,social);
});

document.querySelectorAll('footer .footer-legal').forEach(nav=>{if(nav.querySelector('a[href="/sources"]'))return;const sep=document.createElement('span');sep.setAttribute('aria-hidden','true');sep.textContent='·';const a=document.createElement('a');a.href='/sources';a.innerHTML='<span class="footer-en">Content &amp; Source Policy</span><span class="footer-fi">Sisältö- ja lähdekäytäntö</span>';nav.append(sep,a);});

document.querySelectorAll('footer .footer-legal').forEach(nav=>{if(nav.querySelector('a[href="/contact.html"]'))return;const sep=document.createElement('span');sep.setAttribute('aria-hidden','true');sep.textContent='·';const a=document.createElement('a');a.href='/contact.html';a.innerHTML='<span class="footer-en">Contact</span><span class="footer-fi">Yhteystiedot</span>';nav.append(sep,a);});
