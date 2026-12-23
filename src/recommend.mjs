const fold=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const stop=new Set(['and','the','for','with','of','in','ja','tai','sekä']);
export function recommendations(items,profile,now=new Date()){
 const country=fold(profile.preferred_country).trim(),terms=fold(profile.field).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>=3&&!stop.has(w)).slice(0,12);
 const stage=profile.career_stage??'',today=now.toISOString().slice(0,10);
 return items.filter(o=>(!o.deadline||o.deadline>=today)&&(!o.ends_on||o.ends_on>=today)).map(o=>{
 const hay=fold([o.title,o.title_fi,o.summary,o.summary_fi,...(o.tags||[])].join(' '));
 const exact=country&&fold(o.country).split(/\s*\/\s*/).includes(country);
 const words=new Set(hay.split(/[^\p{L}\p{N}]+/u));
 const topic=terms.some(w=>words.has(w));
 const career=stage==='doctoral'?/\b(doctoral|phd|tohtorikoulutettava|vaitoskirjatutkija)\b/.test(hay):stage==='postdoc'?/\b(postdoc|postdoctoral|tutkijatohtori)\b/.test(hay):stage==='master'?/\bmasters?|maisteri\b/.test(hay):stage==='faculty'?/\b(faculty|professor|professori)\b/.test(hay):false;
 return {item:o,topic,country:!!exact,career,score:(topic?4:0)+(exact?2:0)+(career?1:0)}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||(a.item.deadline||'9999').localeCompare(b.item.deadline||'9999')).slice(0,5);
}
