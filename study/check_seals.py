import hashlib,json
from pathlib import Path
seal=json.loads(Path('EVIDENCE_SEAL.json').read_text())
for name,expected in seal['sha256'].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==expected,name
print('All sealed study bytes unchanged')
