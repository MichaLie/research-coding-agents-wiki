"""Conservative location projection shared by the reader and Navigator.
The reviewed artefact contains evidence, never automatic keyword guesses."""
from hashlib import sha256
import json
from pathlib import Path
import sys

def signature(row):
    fields = ('id', 'type', 'deployment', 'model_backend', 'runs_locally',
              'special_route', 'suitability', 'data_handling', 'data_handling_note',
              'sources', 'openness', 'license_status', 'software_license', 'status',
              'tier_gate', 'academic', 'notes', 'use_cases')
    value = {k: row.get(k) for k in fields}
    return sha256(json.dumps(value, ensure_ascii=False, sort_keys=True,
                             separators=(',', ':')).encode()).hexdigest()

def quote(row, field):
    for k in field.split('.'):
        if isinstance(row, list) and k.isdigit() and int(k) < len(row):
            row = row[int(k)]
        elif isinstance(row, dict):
            row = row.get(k)
        else:
            return ''
    return row if isinstance(row, str) else ''

def project(rows, review, *, strict=False):
    table, pending = {}, []
    for r in rows:
        key = r['id']
        v = review.get(key) or {}
        evidence = v.get('evidence', '')
        if not (v.get('sha256') == signature(r) and evidence.strip()
                and evidence in quote(r, v.get('field',''))
                and all(type(v.get(k)) is bool for k in ('client','device'))
                and isinstance(v.get('setup'), str) and bool(v['setup'].strip()) == v['device']
                and all(isinstance(v.get(k,[]),list) and set(v.get(k,[])) <=
                        {'cli','ide','desktop','server','notebook','web','sdk'}
                        for k in ('controlled_interfaces','client_interfaces'))
                and isinstance(v.get('contexts', []),list)
                and set(v.get('contexts',[])) <= {'vscode','jetbrains','rstudio','jupyter-notebook','hosted-notebook','managed-server'}
                and (not v['device'] or (v['client'] and v.get('interfaces')
                     and set(v['interfaces']) <= {'cli','ide','desktop','server','notebook','web','sdk'}))):
            pending.append(key)
            continue
        s = r['special_route']
        controlled = (s['boundary'] == 'customer-controlled'
                      and s['inference'] in ('local-only', 'customer-controlled-endpoint')
                      and ((s['status'] == 'config-required' and s['required_controls']
                            and r['suitability']['special']=='cfg')
                           or (s['status']=='ready' and r['suitability']['special']=='ok')))
        # A separately documented same-device option may coexist with a dedicated
        # institutional route. Never infer one from the other or change the data rating.
        device = bool(controlled and v['device'])
        text = ' '.join([r['name'], *r['use_cases'], r['deployment'], r['notes']]).lower()
        table[key] = dict(client=v['client'], controlled=bool(controlled), inference=device,
                          setup=v['setup'] if device else '', route=s['inference'], status=s['status'],
                          interfaces=v.get('interfaces',[]) if device else [],
                          evidence=evidence, field=v['field'], contexts=v.get('contexts',[]),
                          hosted_names=v.get('hosted_names',[]), client_names=v.get('client_names',[]),
                          client_interfaces=v.get('client_interfaces',[]) if v['client'] else [],
                          controlled_interfaces=v.get('controlled_interfaces',[]) if controlled else [],
                          zdr=r['data_handling']=='zdr', noTrain=r['data_handling']=='no-train',
                          core=bool(r['openness']=='open-core' and r['license_status']=='confirmed'
                                    and r.get('software_license')),
                          education=bool(v.get('education')),
                          open=bool(r['openness']=='open-source' and r['license_status']=='confirmed'
                                    and r.get('software_license')),
                          jupyter='jupyter' in text or 'ipynb' in text)
    missing = sorted(set(review) - {r['id'] for r in rows})
    if pending or missing:
        msg = f'Location review needed. Missing or changed: {sorted(pending)}. Removed: {missing}.'
        if strict:
            raise ValueError(msg)
        print(msg, file=sys.stderr)
    return table

def load(rows, *, strict=False):
    review = json.loads(Path(__file__).with_name('location_review.json').read_text(encoding='utf-8'))
    return project(rows, review, strict=strict)

if __name__ == '__main__':
    source = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).with_name('tools.json')
    result = load(json.loads(source.read_text(encoding='utf-8')), strict=True)
    print('Reviewed', len(result), {k:sum(r[k] for r in result.values())
                                    for k in ('client','inference','controlled')})
