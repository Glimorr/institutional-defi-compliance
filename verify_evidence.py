#!/usr/bin/env python3
# Verify the published files and their internal consistency; no network or contract execution.
import hashlib,json
from pathlib import Path
p=Path(__file__).resolve().parent
manifest=json.loads((p/'MANIFEST.json').read_text())
for name,digest in manifest.items():
    target = p/({'README.md':'archive/README-2026-12-05.md','verify_evidence.py':'archive/verify_evidence-2026-12-05.py'}.get(name,name))
    assert hashlib.sha256(target.read_bytes()).hexdigest()==digest,name
d=json.loads((p/'evidence/observed-results.json').read_text())
for i,h in enumerate(d['logSHA256'],1):
    s=(p/f'evidence/run-{i}-excerpt.txt').read_text()
    assert 'Original local log SHA-256: '+h in s
    assert ('19 tests passed, 0 failed' if i==1 else '1 tests passed, 0 failed') in s
assert d['researchTests']=={'unique':1,'executions':2,'passed':2,'failed':0}
assert d['upstreamTests']=={'passed':18,'failed':0}
print(f'Historical 5 Dec archive integrity: {len(manifest)}/{len(manifest)} files; recorded summary consistent.')
print('Scope: archive consistency only; not independent runtime verification.')
