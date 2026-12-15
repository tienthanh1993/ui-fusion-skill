#!/usr/bin/env python3
"""Build or check a local UIFusion ZIP. Only the Python standard library is used."""

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SKILL = 'skills/uifusion/'
BRANDS = SKILL + 'kit/brands/'

# Explicit release inventory: include local skill edits without scooping up
# dotfiles, temporary files, reports, dependencies or arbitrary new scripts.
FILES = {
    '': 'SKILL.md STAGESHOW_LICENSE.txt',
    'scripts/': '''
        audit-core.mjs audit-options.mjs audit.mjs browser.mjs class-clash-core.mjs
        class-clash.mjs compare-core.mjs compare.mjs dev.mjs film-checks.mjs film.mjs
        jumps-core.mjs jumps.mjs layout-core.mjs layout.mjs motion-diagnostics.mjs
        motion-watch.mjs scenarios.mjs source-lint.mjs stress-core.mjs verification.mjs''',
    'references/': '''
        adaptive-delivery.md aesthetic-and-type.md content-resilience.md craft-and-tokens.md
        design-decisions.md forms-modals-controls.md framing-and-bento.md interaction-data-feedback.md
        motion-and-stage.md opening-and-layout.md scenario-audits.md surface-recipes.md verify-and-review.md''',
    'kit/': '''
        act.ts chart.css chart.tsx clock.ts code.css code.tsx cursor.css cursor.tsx cursors.tsx ease.ts
        index.ts ios.css ios.tsx keys.css keys.tsx looks.ts measure.ts messages.css messages.tsx
        phone.css phone.tsx reduced-motion.ts stage.css stage.tsx stageshow.css uifusion-bridge.css
        util.ts window.css window.tsx''',
    'kit/brands/': '''
        index.ts SOURCES.md LICENSE-CRYPTO-FLAT.txt LICENSE-PAYMENT-ICONS.txt
        LICENSE-SIMPLE-ICONS.txt LICENSE-SVGL.txt''',
}
COMPONENTS = {
    'controls': 'Badge Button Draft Field Segmented Slot Tabs Toggle',
    'motion': 'Camera Collapse Connector Count Expand Fly Follow Popover Roll Scroll States Stream Swap',
    'parts': 'Avatar BrandMark Card Check Chip Divider Facepile Icon Kbd Menu Meter Pin Row Spinner Toast Tooltip',
}


def check_path(path, directory=False):
    info = path.lstat()
    valid = stat.S_ISDIR if directory else stat.S_ISREG
    if not valid(info.st_mode) or (os.name == 'nt' and info.st_file_attributes & (
            stat.FILE_ATTRIBUTE_REPARSE_POINT | stat.FILE_ATTRIBUTE_HIDDEN)):
        raise ValueError(f'Not a regular visible {"directory" if directory else "file"}: {path}')


def read(name):
    path = ROOT
    for part in name.split('/'):
        if not re.fullmatch(r'[a-zA-Z0-9_][a-zA-Z0-9_-]*(?:\.[a-zA-Z0-9]+)*', part):
            raise ValueError(f'Unsafe path: {name}')
        if path != ROOT:
            check_path(path, directory=True)
        path = path / part
    check_path(path)
    data = path.read_bytes()
    if not data.strip():
        raise ValueError(f'Empty file: {name}')
    return data


def sources():
    names = ['LICENSE', 'NOTICE.md']
    for folder, files in FILES.items():
        names.extend(SKILL + folder + file for file in files.split())
    for folder, components in COMPONENTS.items():
        prefix = SKILL + 'kit/' + folder + '/'
        names.append(prefix + 'index.ts')
        names.extend(prefix + c + ext for c in components.split() for ext in ('.css', '.tsx'))
    files = {name: read(name) for name in names}
    # Only the Asset column names local artwork. A row can list both light
    # and dark variants; links and prose in the Source column are not inputs.
    inventory = files[BRANDS + 'SOURCES.md'].decode('utf-8')
    logos = set()
    for row in inventory.splitlines():
        if row.lstrip().startswith('|'):
            asset_cell = row.split('|', 2)[1]
            logos.update(re.findall(r'`([a-z0-9-]+\.svg)`', asset_cell))
    # Every listed SVG must exist, including assets not referenced by the kit.
    if not logos:
        raise ValueError('No brand artwork listed in SOURCES.md')
    # The kit uses literal new URL('./name.svg', import.meta.url) references.
    # Fail closed if a reference is dynamic, external, or absent from the inventory.
    index = files[BRANDS + 'index.ts'].decode('utf-8')
    calls = re.findall(r'\bnew\s+URL\s*\(', index)
    refs = re.findall(r'''\bnew\s+URL\s*\(\s*['"]\./([a-z0-9-]+\.svg)['"]\s*,\s*import\.meta\.url\s*\)''', index)
    if not refs or len(refs) != len(calls):
        raise ValueError('Expected literal local SVG references in kit/brands/index.ts')
    unlisted = sorted(set(refs) - logos)
    if unlisted:
        raise ValueError('Brand artwork missing from SOURCES.md: ' + ', '.join(unlisted))
    for logo in sorted(logos):
        files[BRANDS + logo] = read(BRANDS + logo)  # every listed asset is required

    return files


def version(files):
    package = json.loads(read('package.json'))
    lock = json.loads(read('package-lock.json'))
    value = package['version']
    if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', value):
        raise ValueError('Expected a numeric release version in package.json')
    for obj in (package, lock, lock['packages']['']):
        if obj['name'] != 'uifusion' or obj['version'] != value:
            raise ValueError('Package and lockfile roots must agree on name and version')
    lines = files[SKILL + 'SKILL.md'].decode('utf-8-sig').splitlines()
    header = lines[1:lines.index('---', 1)]
    versions = [s for s in header if s.lstrip().startswith('version:')]
    if (lines[0] != '---' or 'name: uifusion' not in header or 'metadata:' not in header
            or versions != [f'  version: "{value}"'] or header.index(versions[0]) < header.index('metadata:')):
        raise ValueError(f'SKILL.md metadata must identify uifusion {value}')
    return value


def check_test_targets():
    # Release preflight only: these files do not enter the ZIP. This doesn't run tests.
    read('live-tests/adaptive.test.mjs')
    read('live-tests/run-calibration.mjs')
    combined = read('live-tests/motion.test.mjs')
    if not re.search(rb"^test\('stage PNG comparison: ", combined, re.MULTILINE):
        raise ValueError('Missing stage PNG comparison cases in live-tests/motion.test.mjs')
    if not re.search(rb"^test\((?!'stage PNG comparison: )", combined, re.MULTILINE):
        raise ValueError('Missing motion cases in live-tests/motion.test.mjs')




def build(files):
    # Fixed order, timestamps, permissions and no zlib version dependence.
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as archive:
        for name in sorted(files):
            info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, files[name], compress_type=zipfile.ZIP_STORED)
    with zipfile.ZipFile(buf) as archive:
        if archive.namelist() != sorted(files) or any(archive.read(n) != files[n] for n in files):
            raise ValueError('ZIP inventory or content mismatch')
    return buf.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='compare an existing ZIP with a fresh in-memory build')
    args = parser.parse_args()
    check_test_targets()
    files = sources()
    name = f'dist/uifusion-{version(files)}.zip'
    data = build(files)
    if args.check:
        if read(name) != data:
            raise ValueError(f'{name} does not match the current sources')
    else:
        dest = ROOT / name
        dest.parent.mkdir(exist_ok=True)
        check_path(dest.parent, directory=True)
        with dest.open('xb') as out:  # Never replace an existing package.
            out.write(data)
    print(f'{name} ({len(files)} files)  SHA-256 {hashlib.sha256(data).hexdigest()}')


if __name__ == '__main__':
    try:
        main()
    except (OSError, KeyError, TypeError, ValueError, zipfile.BadZipFile) as exc:
        sys.exit(f'pack-skill: {exc}')
