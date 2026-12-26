// Retire only old client-side authentication credentials; preserve catalogue preferences.
try{for(const key of ['ac-closed-session-v1','ac-closed-session-v1-code-verifier','ac-closed-session-v1-user'])localStorage.removeItem(key)}catch{}
if(location.pathname==='/'||location.pathname==='/index.html'){const view=new URLSearchParams(location.search).get('view');if(view==='journey'||view==='about'){document.documentElement.classList.add('initial-view-pending');document.documentElement.dataset.initialView=view}}
