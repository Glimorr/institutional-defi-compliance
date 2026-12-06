#!/usr/bin/env python3
"""Offline integrity and outcome consistency only; not live blockchain verification."""
from pathlib import Path
import json,hashlib
root=Path(__file__).resolve().parent
def j(name):return json.loads((root/name).read_text())
def lines(name):return [json.loads(x) for x in (root/name).read_text().splitlines() if x.strip()]
def req(x,label):
 if not x:raise AssertionError(label)
 print('PASS:',label)
checks=0
for line in (root/'SHA256SUMS').read_text().splitlines():
 h,n=line.split(maxsplit=1);p=(root/n).resolve()
 assert p.is_relative_to(root) and p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()==h,n
 checks+=1
req(checks>0,f'{checks} archived files match SHA-256')
groups=[('native/live-local-recheck-curated.jsonl',86),('independent/live-local-recheck.jsonl',28),('ordinary/ordinary-transfer-recheck.jsonl',8)]
for name,n in groups:
 a=lines('evidence/'+name);rows=[x for x in a if not x.get('summary')];summary=a[-1]
 req(len(rows)==n and len({(r['node'],r['hash']) for r in rows})==n and all(r['pass'] for r in rows) and summary['ok']==n and summary['failed']==0,f'{n} recorded matching local receipt rows ({name})')
files=['native/native-policy-run2-baselines.jsonl','native/native-controls-v3.jsonl','native/native-fresh-assets.jsonl','independent/native-independent.jsonl','ordinary/ordinary-transfer-health.jsonl']
records=[lines('evidence/'+f) for f in files]
settled=[r for x in records for r in x if r['kind']=='settled']
denied=[r for x in records for r in x if r['kind']=='denial-receipt']
req(len(settled)==22 and sum(r['kind']=='settled' for r in records[-1])==4,'18 completed core transfers plus four ordinary follow-ups')
req(len(denied)==6 and all(r['raw']['status']=='0x0' for r in denied),'six mined rejections recorded')
req(all(sum(map(int,r['pre'].values()))==sum(map(int,r['post'].values()))==int(r['total'])==200*10**18 for r in settled),'all 22 measured completed transfers conserve 200 synthetic units')
x=next(r for r in lines('evidence/native/native-swap-resume.jsonl') if r['kind']=='swap-confirmed')
req([int(x['before'][k])//10**18 for k in 'ABC']==[133,33,34] and [int(x['after'][k])//10**18 for k in 'ABC']==[126,40,34] and x['asset']['A']['owner'] and not x['asset']['A']['locked'] and x['asset']['B']['owner'] is None,'seven-unit local swap and delivered NFT')
c=next(r for r in lines('evidence/native/native-swap-resume.jsonl') if r['kind']=='cancellation-confirmed')
req(c['cashBefore']==c['cashAfter'] and c['asset']['B']['owner'] and not c['asset']['B']['locked'],'local cancellation: asset returned and cash unchanged')
a=j('evidence/public-testnet/verified-summary.json')
req(len(a)==9 and all(r['rpc_block_membership'] and r['rpc_receipt_available'] and r['receipt_match'] and r['receipt_status']=='0x1' and r['calldata_match'] for r in a),'nine saved public testnet receipt verification records')
print('Scope: this checks saved records. For live public authentication, use the read-only RPC script. Local ledger RPC depends on the original networks.')
