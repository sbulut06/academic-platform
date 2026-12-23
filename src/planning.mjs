const escapeIcs=s=>String(s??'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r/g,'');
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
export function calendar(items,now=new Date()){
 const today=now.toISOString().slice(0,10),stamp=now.toISOString().replace(/[-:]|\.\d{3}/g,'');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Academic Compass//Deadlines//EN','CALSCALE:GREGORIAN'];
 for(const o of items){if(!validDate(o.deadline)||o.deadline<today||(o.ends_on&&o.ends_on<today))continue;const d=o.deadline.replaceAll('-','');
 lines.push('BEGIN:VEVENT','UID:'+escapeIcs(o.id)+'@academic-compass.org','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+d,'SUMMARY:'+escapeIcs(o.title),'DESCRIPTION:Official deadline date. Check time zone and eligibility at the source.','END:VEVENT')}
 lines.push('END:VCALENDAR');return lines.join('\r\n')+'\r\n';
}
const topics=['sociology','education','migration','politics','economics','psychology','history','linguistics','humanities','physics','chemistry','mathematics','biology','ecology','medicine','health','nursing','engineering','computer science','artificial intelligence','data science','agriculture','forestry','veterinary','design','architecture','law','philosophy'];
const finnish={sociology:'sosiologia',education:'kasvatustiede|kasvatus|koulutus',migration:'muuttoliike|maahanmuutto',politics:'politiikka|valtio-oppi',economics:'taloustiede',psychology:'psykologia',history:'historia',linguistics:'kielitiede',humanities:'humanistiset tieteet',physics:'fysiikka',chemistry:'kemia',mathematics:'matematiikka',biology:'biologia',ecology:'ekologia',medicine:'lääketiede',health:'terveys',nursing:'hoitotiede',engineering:'tekniikka', 'computer science':'tietojenkäsittelytiede|tietotekniikka','artificial intelligence':'tekoäly','data science':'datatiede',agriculture:'maatalous',forestry:'metsätiede',veterinary:'eläinlääketiede',design:'muotoilu',architecture:'arkkitehtuuri',law:'oikeustiede',philosophy:'filosofia'};
export function extractTopics(text){const s=String(text??'').slice(0,20000).normalize('NFKC').toLowerCase();return topics.filter(t=>new RegExp('(?:^|[^\\p{L}\\p{N}])'+ '(?:'+t+'|'+finnish[t]+')' +'(?:$|[^\\p{L}\\p{N}])','u').test(s)).slice(0,10);}
