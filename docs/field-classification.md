# Research field classification

Based on the OECD Frascati Manual FORD six broad fields (https://www.oecd.org/en/publications/frascati-manual-2015_9789264239012-en.html). Finnish labels adapted from Statistics Finland (https://stat.fi/fi/luokitukset/tieteenala/tieteenala_1_20100101). Store one or more `ford:1` through `ford:6` in existing tags, `ford:all` only if official eligibility is discipline-independent. No field tags means unclassified, not all-fields. Field matching uses OR and includes all-fields opportunities in discipline searches. Fields describe topics, not a guarantee of eligibility.

Initial classification SQL (idempotent):
```sql
update public.ac_opportunities as o set tags = array(select distinct x from unnest(coalesce(o.tags,'{}') || v.fields) x order by x) from (values ('aalto-craft-ai-27',array['ford:2','ford:6']),('aalto-quantum-27',array['ford:1']),('aalto-soft-interfaces-27',array['ford:1','ford:2']),('amsterdam-laskaridis-27',array['ford:6']),('ecer-2027',array['ford:5']),('erc-2027',array['ford:5']),('eui-doctoral-27',array['ford:5','ford:6']),('gastrohel27',array['ford:4','ford:5','ford:6']),('grants-gov-357018',array['ford:2','ford:3']),('heidelberg-leru-27',array['ford:1','ford:5']),('hepp7',array['ford:5']),('inem-2027',array['ford:5','ford:6']),('kaute-27',array['ford:2','ford:5']),('ljubljana-winter-27',array['ford:all']),('nordforsk-health-27',array['ford:3','ford:5']),('oxford-ai-27',array['ford:2','ford:5','ford:6']),('social-psych-2027',array['ford:5'])) as v(id,fields) where o.id=v.id returning o.id,o.tags;
```
