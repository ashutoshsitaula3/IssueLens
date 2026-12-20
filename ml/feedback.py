"""Fit an isolated Naive Bayes candidate from local reviews. Never promote on training scores."""
import json,sys,re
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from preprocessing import clean

def key(t):
    return ' '.join(re.findall('[a-z0-9]+',clean(t)))

rows={r['id']:r['title'] for r in json.loads(Path(sys.argv[1]).read_text())}
split=json.loads(Path('split.json').read_text())
blocked={key(rows[r['id']]) for r in split['evaluation']}
data={key(rows[r['id']]):(clean(rows[r['id']]),r['label']) for r in split['training']}
reviews=json.loads(Path(sys.argv[2]).read_text())
seen=set()
for row in reviews:
    title=row['title']
    k=key(title)
    if not k or k in blocked or k in seen or row['label'] not in ['Bug','Feature','Documentation','Question']:continue
    seen.add(k)
    data[k]=(clean(title),row['label'])
if not seen:raise SystemExit('No eligible reviews')
x,y=zip(*data.values())
order=json.loads(Path('ml/nb-v4.json').read_text())['ngrams']
v=TfidfVectorizer(token_pattern=r'[a-z0-9]+',min_df=2,ngram_range=(1,order))
nb=MultinomialNB().fit(v.fit_transform(x),y)
model=dict(labels=nb.classes_.tolist(),ngrams=order,intercept=nb.class_log_prior_.tolist(),
           terms={w:[v.idf_[j],*nb.feature_log_prob_[:,j]] for w,j in v.vocabulary_.items()})
Path('candidate.local.json').write_text(json.dumps(model))
print(f'Applied {len(seen)} reviews. Evaluate the candidate on fresh labels before use.')
