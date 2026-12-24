const year=new Date().getFullYear();document.querySelectorAll('.footer-year').forEach(el=>{el.textContent=year>2026?'2026–'+year:'2026'});
