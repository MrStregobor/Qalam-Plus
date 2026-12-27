#!/usr/bin/env bash
# Validate the final ZIP in an isolated browser. No student login or network is used.
set -euo pipefail
cd "$(dirname "$0")/.."
unset QP_EXTENSION QP_BASELINE
bash tests/run.sh
python3 tests/package-zip.py
python3 - <<'PY'
from pathlib import Path
from hashlib import sha256
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import os
import subprocess

version = json.loads(Path('extension/manifest.json').read_text())['version']
package = Path(f'downloads/Qalam-Plus-{version}.zip')
digest = sha256(package.read_bytes()).hexdigest()
assert package.with_suffix('.zip.sha256').read_text() == f'{digest}  {package.name}\n'
with TemporaryDirectory(prefix='qp-release-') as folder:
    with ZipFile(package) as archive:
        archive.extractall(folder)
    env = {**os.environ, 'QP_EXTENSION':folder}
    env.pop('QP_BASELINE',None)
    for test in ['package.cjs','performance.cjs','lifecycle.cjs']:
        subprocess.run(['node','tests/'+test],env=env,check=True)
PY
