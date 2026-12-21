"""Rebuild a private local snapshot from the issue IDs. Safe to resume after throttling."""
import json, os, time, urllib.request
from pathlib import Path

out=Path('titles.local.json')
existing={row['id']:row for row in json.loads(out.read_text())} if out.exists() else {}
headers={'User-Agent':'TriageFinch-dataset'}
if os.getenv('GITHUB_TOKEN'):
    headers['Authorization']='Bearer '+os.environ['GITHUB_TOKEN']
split=json.loads(Path('split.json').read_text())
for row in split['training']+split['evaluation']:
    key=row['id']
    if key in existing:continue
    repo,num=key.split('#')
    assert repo in {'pandas-dev/pandas','microsoft/TypeScript','cli/cli','fastapi/typer'} and num.isdigit()
    req=urllib.request.Request(f'https://api.github.com/repos/{repo}/issues/{num}',headers=headers)
    with urllib.request.urlopen(req,timeout=20) as response:
        existing[key]=dict(id=key,title=json.load(response)['title'])
    out.write_text(json.dumps(list(existing.values())))
    time.sleep(1)
