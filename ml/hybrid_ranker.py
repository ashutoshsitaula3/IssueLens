"""Compare live ranker code with BM25 and reciprocal rank fusion. No network."""
from collections import Counter
import json
import math
from pathlib import Path
import re
import subprocess
import sys


def tokens(text):
    return re.findall(r'[a-z0-9_]+', text.lower())


def bm25(query, candidates):
    docs = [Counter(tokens(t)) for t in candidates]
    avg = sum(sum(d.values()) for d in docs) / len(docs) or 1
    df = Counter(w for d in docs for w in d)
    scores = []
    for doc in docs:
        score = 0
        norm = 1.2 * (0.25 + 0.75 * sum(doc.values()) / avg)
        for term in sorted(set(tokens(query))):
            freq = doc[term]
            idf = math.log(1 + (len(docs) - df[term] + 0.5) / (df[term] + 0.5))
            score += idf * freq * 2.2 / (freq + norm)
        scores.append(round(score, 8))
    return scores


def ranks(scores):
    # Worst tied rank ensures that a zero-score tie never wins by position.
    return [sum(v >= s for v in scores) for s in scores]


def fuse(a, b):
    return [1/(60+i) + 1/(60+j) for i,j in zip(ranks(a),ranks(b))]


def run():
    fixtures = json.loads(Path('ml/duplicates-transfer.json').read_text())
    script = """
    import app from './worker/index.js'
    import pairs from './ml/duplicates-transfer.json' with {type:'json'}
    const scores=[]
    for(const {text,repo} of pairs){
      const candidates=pairs.filter(p=>p.repo===repo).map(p=>p.canonical)
      const res=await app.fetch(new Request('https://local/api/similar',{method:'POST',
       headers:{'content-type':'application/json'},body:JSON.stringify({text,candidates})}))
      const {matches}=await res.json()
      scores.push(matches.sort((a,b)=>a.index-b.index).map(m=>m.similarity))
    }
    console.log(JSON.stringify(scores))
    """
    live = json.loads(subprocess.check_output(['node','--input-type=module','-e',script]))
    results = {}
    training = {r['id'].split('#')[0] for r in json.loads(Path('split.json').read_text())['training']}
    for repo in sorted({p['repo'] for p in fixtures}):
        assert repo not in training
        pool = [p for p in fixtures if p['repo']==repo]
        assert len({p['target'] for p in pool}) == len(pool)
        rows = []
        for pair, current in zip(fixtures,live,strict=True):
            if pair['repo'] != repo:
                continue
            assert pair['target'] < pair['query']
            assert pair['evidence'].startswith(f"https://github.com/{repo}/issues/{pair['query']}#issuecomment-")
            weight = bm25(pair['text'],[p['canonical'] for p in pool])
            i = pool.index(pair)
            rows.append(dict(query=pair['query'],target=pair['target'],current=ranks(current)[i],
                             bm25=ranks(weight)[i],fusion=ranks(fuse(current,weight))[i]))
        metrics = {}
        for method in ('current','bm25','fusion'):
            metrics[method] = {f'recall@{k}':round(sum(r[method]<=k for r in rows)/len(rows),4) for k in (1,3,5)}
            metrics[method]['mrr'] = round(sum(1/r[method] for r in rows)/len(rows),4)
        results[repo] = dict(n=len(rows),metrics=metrics,rows=rows)
        print(repo,metrics)
    path = Path('ml/transfer-ranking.json')
    if '--write' in sys.argv:
        path.write_text(json.dumps(results,indent=2)+'\n')
    else:
        assert results == json.loads(path.read_text())


if __name__ == '__main__':
    run()
