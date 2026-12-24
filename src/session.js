import {displayName} from './display-name.mjs';
import {createClient} from '@supabase/supabase-js';
const key='ac-closed-session-v1';
const client=createClient('https://nqvjqnrgmqtfgjsxrllk.supabase.co','sb_publishable_U2qh0W7XBPugUmIZEgLt1w_OrP5KwFk',{auth:{storageKey:key,flowType:'pkce',detectSessionInUrl:false}});
let owner=null,failed=false;
export async function connect(){owner=null;failed=false;if(!localStorage.getItem(key))return null;const {data,error}=await client.auth.getUser();if(error||!data.user){failed=true;throw Error('Session unavailable')}owner=data.user;return owner}
export async function records(){if(!owner){if(failed)throw Error('Session unavailable');return null}const id=owner.id;const {data,error}=await client.from('ac_saved').select('opportunity_id,status').eq('user_id',id);if(error||owner?.id!==id)throw Error('Sync unavailable');return Object.fromEntries(data.map(r=>[r.opportunity_id,r.status]))}
export async function change(id,status){if(!owner){if(failed)throw Error('Session unavailable');return false}const uid=owner.id;const q=client.from('ac_saved');const {error}=await (status===null?q.delete().eq('user_id',uid).eq('opportunity_id',id):q.upsert({user_id:uid,opportunity_id:id,status},{onConflict:'user_id,opportunity_id'}));if(error||owner?.id!==uid)throw Error('Sync unavailable');return true}
export function paint(user){document.documentElement.classList.remove('account-checking');for(const a of document.querySelectorAll('nav a[href="/account"]')){if(!user){a.textContent=document.documentElement.lang==='fi'?'Kirjaudu':'Sign in';a.dataset.navEn='Sign in';a.dataset.navFi='Kirjaudu';continue;}a.removeAttribute('data-i');a.removeAttribute('data-nav-en');a.removeAttribute('data-nav-fi');a.textContent=displayName(user).slice(0,120)}}
