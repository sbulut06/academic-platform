"""Read-only link health audit. No page content copied; no verification claims updated."""
import json, re, datetime, urllib.request, urllib.error, urllib.parse
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict
KEY=json.loads(re.search(r'^const KEY=(.+);$',Path('public/app.js').read_text(),re.M).group(1))
API='https://nqvjqnrgmqtfgjsxrllk.supabase.co/rest/v1/ac_opportunities'
HOSTS={'eera-ecer.de','www.helsinki.fi','www.graduateacademy.uni-heidelberg.de','www.ef.uni-lj.si','www.oxford-aiethics.ox.ac.uk','aihr.uva.nl','www.aalto.fi','www.eui.eu','kaute.fi','www.nordforsk.org','brancoweissfellowship.org','cqiqc.physics.utoronto.ca','iiasa.ac.at','isrf.org','jobs.helsinki.fi','www.aka.fi','www.energy.gov','www.heritageresearch-hub.eu','www.neh.gov','www.otago.ac.nz','www.paul-mellon-centre.ac.uk','www.qut.edu.au','adelaide.edu.au','aparc.fsi.stanford.edu','hart.sanford.duke.edu','www.fionawoodfoundation.org.au','cega.berkeley.edu','an.ias.ethz.ch','graduatestudies.smu.edu.sg','www.escardio.org','www.ewh.ieee.org','grants.nih.gov','www.huri.harvard.edu','iash.ed.ac.uk','www.crassh.cam.ac.uk','library.pepperdine.edu','www.lib.uchicago.edu','italianacademy.columbia.edu','l-insight.kyoto-u.ac.jp','sit.uct.ac.za','www.wur.nl','workingat.vu.nl','jobs.cranfield.ac.uk','www.cam-dtp.ac.uk'}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl): return None
def check(url):
    try:
        p=urllib.parse.urlparse(url)
        if p.scheme!='https' or p.hostname not in HOSTS or p.username or p.password or p.port not in (None,443):
            return 'Manual review (host not allowlisted)'
    except ValueError:
        return 'Manual review (invalid URL)'
    try:
        req=urllib.request.Request(url,method='HEAD',headers={'User-Agent':'AcademicCompassLinkAudit/0.1'})
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=10) as response:
            return f'HTTP {response.status}'
    except urllib.error.HTTPError as ex:
        return f'HTTP {ex.code} — review; no automatic removal'
    except (OSError,ValueError) as ex:
        return f'Unavailable ({type(ex).__name__}) — review'
def main():
    req=urllib.request.Request(API+'?select=id,source_url,source_checked_at&limit=1000',headers={'apikey':KEY,'Accept':'application/json'})
    with urllib.request.urlopen(req,timeout=15) as res: rows=json.load(res)
    today=datetime.datetime.now(datetime.timezone.utc).date()
    lines=['# Academic Compass link audit','This is a reachability check only. Dates, cancellation, quality and licence require separate manual review.','| ID | Link status | Days since source review |','|---|---|---:|']
    # Check different hosts concurrently; requests to any single host remain serial.
    groups=defaultdict(list)
    for row in rows:
        try: host=urllib.parse.urlparse(row['source_url']).hostname
        except ValueError: host=None
        groups[host].append(row)
    def group_checks(group):
        return [(row['id'],check(row['source_url'])) for row in group]
    with ThreadPoolExecutor(max_workers=4) as pool:
        results={i:status for batch in pool.map(group_checks,groups.values()) for i,status in batch}
    for row in rows:
        age=(today-datetime.date.fromisoformat(row['source_checked_at'][:10])).days if row.get('source_checked_at') else 'Never checked'
        lines.append(f"| {row['id']} | {results[row['id']]} | {age} |")
    output='\n'.join(lines)+'\n'
    print(output)
    import os
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a',encoding='utf-8') as f:f.write(output)
if __name__=='__main__': main()

