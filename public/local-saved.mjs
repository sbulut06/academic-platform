// Existing browser-local data format is retained; no network or authentication.
const key='ac2-saved';
const statuses=new Set(['saved','applied','accepted','declined']);
export function readSaved(storage){
 const result=Object.create(null);
 try{
  const value=JSON.parse((storage??localStorage).getItem(key)||'{}');
  if(value&&typeof value==='object'&&!Array.isArray(value)){
   for(const [id,status] of Object.entries(value)){
    if(/^[a-zA-Z0-9_-]{1,200}$/.test(id)&&statuses.has(status))result[id]=status;
   }
  }
 }catch{}
 return result;
}
export function writeSaved(value,storage=localStorage){storage.setItem(key,JSON.stringify(value))}
