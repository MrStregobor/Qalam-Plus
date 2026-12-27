"""Build the desktop download from manifest files and the MIT notice only."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path, PureWindowsPath
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'extension'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def build():
    manifest = json.loads((SOURCE / 'manifest.json').read_text(encoding='utf-8'))
    version = manifest['version']
    require(re.fullmatch(r'\d+\.\d+\.\d+', version), 'Check the version number')
    require(manifest['manifest_version'] == 3 and manifest['permissions'] == ['storage'],
            'Review manifest permissions')
    require(not any(manifest.get(k) for k in ('host_permissions', 'optional_permissions',
                                             'optional_host_permissions')), 'Review site access')
    names = {'manifest.json', manifest['background']['service_worker'],
             manifest['action']['default_popup'], 'appearance.js'}
    for group in manifest['content_scripts']:
        require(all(match.startswith('https://qalam.nust.edu.pk/') for match in group['matches']),
                'Unexpected content script scope')
        names.update(group['js'])
        names.update(group.get('css', []))
    require(names == {p.name for p in SOURCE.iterdir()}, 'Unexpected or missing extension files')
    require(len(set(map(PureWindowsPath, names))) == len(names), 'Overlapping file names')
    runtime = {}
    for name in names:
        require(re.fullmatch(r'[a-z-]+\.(?:js|css|html)|manifest\.json', name) and
                Path(name).stem not in {'con', 'prn', 'aux', 'nul'}, 'Invalid file name')
        path = SOURCE / name
        require(path.is_file() and path.resolve() == path, 'Unsafe file path')
        runtime[name] = path.read_bytes()
    notice = ROOT / 'LICENSE'
    require(notice.resolve() == notice and notice.is_file(), 'Missing license')
    runtime['LICENSE'] = notice.read_bytes()
    require(runtime['LICENSE'].startswith(b'MIT License'), 'Review the license')
    data = BytesIO()
    with ZipFile(data, 'w') as archive:
        for name, body in sorted(runtime.items()):
            item = ZipInfo(name)
            item.create_system = 3
            item.external_attr = 0o100644 << 16
            archive.writestr(item, body, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(data) as archive:
        require(archive.testzip() is None and sorted(archive.namelist()) == sorted(runtime)
                and all(archive.read(k) == v for k, v in runtime.items()), 'ZIP verification failed')
    out = ROOT / 'downloads'
    out.mkdir(exist_ok=True)
    package = out / f'Qalam-Plus-{version}.zip'
    checksum = package.with_suffix('.zip.sha256')
    require(package.resolve() == package and checksum.resolve() == checksum, 'Unsafe download path')
    package.write_bytes(data.getvalue())
    require(package.read_bytes() == data.getvalue(), 'Write failed')
    digest = sha256(data.getvalue()).hexdigest()
    checksum.write_bytes(f'{digest}  {package.name}\n'.encode())
    print('Validated', package.name, len(runtime), 'files', digest)


if __name__ == '__main__':
    build()
