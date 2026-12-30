"""Apply a reviewed, digest-bound set of corrections. Run again safely on the resulting edition."""
from pathlib import Path
import copy, hashlib, json, sys
from urllib.parse import urlparse
import jsonschema
P=Path(__file__).resolve().parent
L=P.parents[1]
sys.path.insert(0,str(L))
import location_evidence as loc
digest=lambda b:hashlib.sha256(b).hexdigest()
raw=lambda x:(json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode()
records=L/'tools.json'
locations=L/'location_review.json'
plan=json.loads((P/'changes.json').read_bytes())
original=records.read_bytes()
notes=locations.read_bytes()
rows=json.loads(original)
table={r['id']:r for r in rows}
assert len(rows)==len(table)
m=json.loads(notes)
if digest(original)==plan['result'] and digest(notes)==plan['location_result']:
 loc.load(rows,strict=True)
 print('No changes. Checked edition already applied.')
 sys.exit(0)
if digest(original)!=plan['input'] or digest(notes)!=plan['location_input']:
 raise ValueError('These are different source data. Review the intended edition before applying changes.')
loc.load(rows,strict=True)
for k,item in plan['edits'].items():
 r=table[k]
 assert item['summary'].strip() and item['location'].strip()
 assert loc.signature(r)==item['old_sha256']==m[k]['sha256']
 for field,value in item['changes'].items():
    bits=field.split('.')
    target=r
    for bit in bits[:-1]:target=target[bit]
    assert bits[-1] in target and type(target[bits[-1]]) is type(value)
    target[bits[-1]]=value
 assert all(urlparse(s).scheme=='https' and urlparse(s).netloc for s in item['sources'])
 for s in item['withdrawn']:
    assert s in r['sources']
    r['sources'].remove(s)
 r['sources'].extend(s for s in item['sources'] if s not in r['sources'])
 assert r['date_modified']=='2026-12-30'
 if 'setup' in item:m[k]['setup']=item['setup']
 if 'evidence' in item:m[k]['evidence']=item['evidence']
 assert m[k]['evidence'] in loc.quote(r,m[k]['field']),k
 assert loc.signature(r)==item['new_sha256']
 m[k]['sha256']=item['new_sha256']
loc.project(rows,m,strict=True)
jsonschema.Draft202012Validator(json.loads((L/'schema.json').read_bytes()),format_checker=jsonschema.FormatChecker()).validate(rows)
assert digest(raw(rows))==plan['result'] and digest(raw(m))==plan['location_result']
records.write_bytes(raw(rows))
locations.write_bytes(raw(m))
print('Applied',len(plan['edits']),'record edits. All location excerpts and schema checks passed.')
