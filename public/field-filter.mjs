export const FIELDS={
'1':{en:'Natural sciences',fi:'Luonnontieteet'},
'2':{en:'Engineering and technology',fi:'Tekniikka'},
'3':{en:'Medical and health sciences',fi:'Lääke- ja terveystieteet'},
'4':{en:'Agricultural and veterinary sciences',fi:'Maatalous- ja eläinlääketieteet'},
'5':{en:'Social sciences',fi:'Yhteiskuntatieteet'},
'6':{en:'Humanities and the arts',fi:'Humanistiset tieteet ja taide'},
all:{en:'Open to all fields',fi:'Avoin kaikille tieteenaloille'},
unknown:{en:'Unclassified',fi:'Luokittelematon'}
};
export function fieldIds(o){const tags=Array.isArray(o.tags)?o.tags:[];if(tags.includes('ford:all'))return ['all'];const ids=Object.keys(FIELDS).filter(k=>/^[1-6]$/.test(k)&&tags.includes('ford:'+k));return ids.length?ids:['unknown']}
export function matchesFields(o,selected){const ids=fieldIds(o);return !selected.size||ids.some(id=>selected.has(id))||(ids.includes('all')&&[...selected].some(id=>/^[1-6]$/.test(id)))}
const normalized=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export function matchesQuery(o,q){const ids=fieldIds(o);const labels=ids.flatMap(id=>Object.values(FIELDS[id]));const hay=normalized([o.title,o.title_fi,o.summary,o.summary_fi,o.organizer,o.country,o.city,...(o.tags||[]),...labels].filter(Boolean).join(' '));return normalized(q).trim().split(/\s+/).every(token=>hay.includes(token))}
