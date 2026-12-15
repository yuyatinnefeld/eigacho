#!/usr/bin/env python3
"""eigacho の監督名を監督帳(kantokucho)の ID に対応づけ、data/directors.json に書く。"""
import json, re, sys, unicodedata
from pathlib import Path

root = Path(__file__).resolve().parent.parent
kdir = Path(sys.argv[1] if len(sys.argv) > 1 else root.parent / 'kantokucho' / 'data' / 'directors')

def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFKD', s) if not unicodedata.combining(c))
    return re.sub(r'[\s・·.\-]', '', s).lower()

index = {}
for f in kdir.glob('*.yaml'):
    text = f.read_text(encoding='utf-8')
    m = re.search(r'^name:\s*\{\s*ja:\s*(.+?),\s*en:\s*(.+?)\s*\}\s*$', text, re.M)
    if not m:
        continue
    for n in m.groups():
        index[norm(n.strip('"\''))] = f.stem

# 表記が違う監督: eigacho の表記 -> ID
index.update({norm('リチャード・アイオアディ'): 'richard-ayoade'})

names = set()
def walk(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == 'director':
                for n in ([v] if isinstance(v, str) else v.values() if isinstance(v, dict) else []):
                    if isinstance(n, str) and n:
                        names.add(n)
            else:
                walk(v)
    elif isinstance(o, list):
        for v in o:
            walk(v)
for f in (root / 'data').glob('*.json'):
    if f.name != 'directors.json':
        walk(json.loads(f.read_text(encoding='utf-8')))

# 共同監督: 表記 -> [区切り, [[表示, ID], ...]]
joint = {
    'ジョエル＆イーサン・コーエン': ['＆', [['ジョエル', 'joel-coen'], ['イーサン・コーエン', 'ethan-coen']]],
    'Joel & Ethan Coen': [' & ', [['Joel', 'joel-coen'], ['Ethan Coen', 'ethan-coen']]],
    'フィル・ロード＆クリストファー・ミラー': ['＆', [['フィル・ロード', 'phil-lord'], ['クリストファー・ミラー', 'christopher-miller']]],
    'Phil Lord & Christopher Miller': [' & ', [['Phil Lord', 'phil-lord'], ['Christopher Miller', 'christopher-miller']]],
}
linked = {n: index[norm(n)] for n in sorted(names) if norm(n) in index}
linked.update(joint)
(root / 'data' / 'directors.json').write_text(json.dumps(linked, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'{len(linked)}/{len(names)} linked')
for n in sorted(names - linked.keys()):
    print('MISS', n)
