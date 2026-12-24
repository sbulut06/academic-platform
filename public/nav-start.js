try{if(localStorage.getItem('ac-closed-session-v1')){document.documentElement.classList.add('account-checking');setTimeout(()=>document.documentElement.classList.remove('account-checking'),10000)}}catch{}

if(location.pathname==='/'||location.pathname==='/index.html'){const view=new URLSearchParams(location.search).get('view');if(view==='journey'||view==='about')document.documentElement.classList.add('initial-view-pending')}
