"""Evaluate a fixed, interpretable classifier on the same grouped folds as v4."""
import json
import re
import sys
from pathlib import Path

import numpy as np
from scipy.stats import binomtest
from scipy.optimize import minimize_scalar
from scipy.sparse import csr_matrix, hstack
from scipy.special import softmax
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, log_loss, precision_recall_fscore_support
from sklearn.model_selection import StratifiedGroupKFold, GridSearchCV
from sklearn.pipeline import Pipeline

from preprocessing import clean

# ASCII patterns are shared verbatim with the JS runtime. Never use repo names or tags.
CUES = {
    "failure": r"\b(?:crash(?:ed|es|ing)?|fail(?:s|ure|ed|ing)?|hangs?|freezes?|broken|regression|unexpected|incorrect(?:ly)?|wrong|invalid|missing|silently|stuck|unresponsive|inconsistent|unable|cannot|doesn.t|not working|ignored|ignores|corrupts?|loses|lost)\b",
    "exception": r"\b(?:[a-z]*error|exceptions?|traceback|panic|segfault|throws?|raises?|assertion|out of memory)\b",
    "request": r"\b(?:add|allow|support|implement|introduce|enable|provide|extend|expose|option|ability|enhancement|proposal|improve|wish|would like|please|feature|make it possible)\b",
    "reference": r"\b(?:docs?|documentation|document(?:ed|ing)?|readme|docstrings?|tutorial|guide|typos?|instructions|examples?|spelling|quickstart|clarify|manual|website|links?)\b",
    "help": r"\b(?:how|why|what|where|which|anyone|possible|help|advice|recommend(?:ed)?|wondering|best way|question)\b",
    "interrogative": r"^(?:can|is|does|are|should|would|could|do|has|will)\b|\?",
}
titles = {r['id']:r['title'] for r in json.loads(Path(sys.argv[1]).read_text())}
rows = json.loads(Path('split.json').read_text())['training']
x = np.array([clean(titles[r['id']]) for r in rows])
groups = np.array([' '.join(re.findall('[a-z0-9]+', s)) for s in x])
repos = np.array([r['id'].split('#')[0] for r in rows])
labels, y = np.unique([r['label'] for r in rows], return_inverse=True)
idx = np.arange(len(rows))

def folds(ids, k):
    split = StratifiedGroupKFold(k, shuffle=True, random_state=42)
    for a,b in split.split(x[ids], y[ids], groups[ids]):
        yield ids[a], ids[b]

def features(v, texts):
    cues = [[float(bool(re.search(p,s,re.ASCII))) for p in CUES.values()] for s in texts]
    return hstack([v.transform(texts),csr_matrix(cues)],format='csr')

def fit(train):
    v = TfidfVectorizer(token_pattern=r'[a-z0-9]+', min_df=2, ngram_range=(1,2)).fit(x[train])
    m = LogisticRegression(class_weight='balanced',C=2,max_iter=500).fit(features(v,x[train]),y[train])
    return v,m

def calibrated(train):
    # Temperature is learned exclusively from out-of-fold training logits.
    logits = np.zeros((len(x),len(labels)))
    for a,b in folds(train,3):
        v,m = fit(a)
        logits[b] = m.decision_function(features(v,x[b]))
    def loss(t):
        return log_loss(y[train],softmax(logits[train]/t,axis=1))
    temp = minimize_scalar(loss,bounds=(0.3,4),method='bounded').x
    v,m = fit(train)
    return v,m,temp

def score(train,test):
    assert not set(groups[train]) & set(groups[test])
    v,m,temp = calibrated(train)
    data = features(v,x[test])
    missing[test] = data.getnnz(axis=1)==0
    z = m.decision_function(data)
    return softmax(z/temp,axis=1),softmax(z,axis=1)

def measure(ids,p):
    actual = y[ids]
    pred = p.argmax(axis=1)
    matrix = confusion_matrix(actual,pred,labels=range(4))
    pr,rc,f,s = precision_recall_fscore_support(actual,pred,labels=range(4),zero_division=0)
    return dict(n=len(ids), correct=int((pred==actual).sum()),accuracy=round(float(np.mean(pred==actual)),4),
                macroF1=round(float(f.mean()),4),matrix=matrix.tolist(),
                classes={l:dict(precision=round(float(a),4),recall=round(float(b),4),f1=round(float(c),4),support=int(d))
                         for l,a,b,c,d in zip(labels,pr,rc,f,s)})

missing = np.zeros(len(x), dtype=bool)
p = np.zeros((len(x),4))
raw = np.zeros_like(p)
for train,test in folds(idx,5):
    p[test],raw[test] = score(train,test)
scaled = p.copy()
p = raw  # Retain raw scores because scaling did not improve held-out loss.
result = measure(idx,p)
result['logLoss'] = dict(before=round(log_loss(y,raw),5),after=round(log_loss(y,scaled),5))
def coverage(ids, prediction):
    active = ~missing[ids]
    correct = prediction.argmax(axis=1)==y[ids]
    return dict(abstained=int((~active).sum()),classified=int(active.sum()),
                correct=int((active & correct).sum()))

result['runtime'] = coverage(idx,p)
result['bands'] = []
for lo,hi in [(0,.5),(.5,.7),(.7,.85),(.85,1.01)]:
    subset = idx[(p.max(1)>=lo)&(p.max(1)<hi)]
    if len(subset):
        result['bands'].append(dict(lower=lo,upper=min(1,hi),n=len(subset),
          mean=round(float(p[subset].max(1).mean()),4),accuracy=round(float(np.mean(p[subset].argmax(1)==y[subset])),4)))
def reliability(actual, probs, prior):
    # Fixed equal-width bins. Multiclass Brier sums squared errors over labels.
    confidence = probs.max(1)
    hit = probs.argmax(1) == actual
    other = prior.argmax(1) == actual
    gain = int((hit & ~other).sum())
    loss = int((~hit & other).sum())
    bins = np.minimum((confidence * 10).astype(int), 9)
    ece = sum(abs((confidence[bins==i] - hit[bins==i]).sum()) for i in range(10)) / len(hit)
    brier = np.mean(((probs - np.eye(4)[actual]) ** 2).sum(axis=1))
    curve = []
    for cutoff in (0.5, 0.7, 0.85):
        keep = confidence >= cutoff
        curve.append(dict(cutoff=cutoff, issued=int(keep.sum()), correct=int(hit[keep].sum())))
    return dict(ece=round(float(ece),5), brier=round(float(brier),5), gains=gain, losses=loss,
                mcnemar=float(binomtest(gain,gain+loss).pvalue) if gain+loss else 1, selective=curve)

transfer = np.zeros_like(raw)
previous = np.zeros_like(raw)
hold = {}
base = {}
for repo in sorted(set(repos)):
    test = idx[repos==repo]
    train = idx[(repos!=repo)&~np.isin(groups,groups[test])]
    prediction = score(train,test)[1]
    hold[repo] = measure(test,prediction)
    hold[repo]['runtime'] = coverage(test,prediction)
    pipe = Pipeline([('tfidf',TfidfVectorizer(token_pattern=r'[a-z0-9]+',min_df=2)),('clf',MultinomialNB())])
    baseline = GridSearchCV(pipe,{'tfidf__ngram_range':[(1,1),(1,2)]}, scoring='f1_macro',
                            cv=StratifiedGroupKFold(3,shuffle=True,random_state=19))
    baseline.fit(x[train],y[train],groups=groups[train])
    assert not set(repos[train]) & set(repos[test])
    transfer[test] = prediction
    previous[test] = baseline.predict_proba(x[test])
    base[repo] = measure(test,previous[test])
    hold[repo]['diagnostics'] = reliability(y[test],prediction,previous[test])
print(result, {k:(v['n'],v['accuracy']) for k,v in hold.items()})
v,m = fit(idx)
temp = 1.0
weights = m.coef_/temp
data = dict(labels=labels.tolist(),ngrams=2,intercept=(m.intercept_/temp).tolist(),temperature=temp,
            terms={w:[v.idf_[j],*weights[:,j]] for w,j in v.vocabulary_.items()},
            cues=[dict(name=name,pattern=pattern,coef=weights[:,len(v.vocabulary_)+i].tolist())
                  for i,(name,pattern) in enumerate(CUES.items())])
examples = ['CSV exporter crashes after update','How can I build this?', 'DOC: fix broken links in README',
            'please support batched requests','Unknownxyz','[BUG] fails with TypeError','Is this possible?']
parity = [dict(text=t,scores=softmax(m.decision_function(features(v,[clean(t)]))[0]/temp).tolist()) for t in examples]
for name,obj in [('intent-v6',data),('intent-results',dict(cv=result,holdout=hold,baseline=base,diagnostics=reliability(y,transfer,previous))),('intent-parity',parity)]:
    Path('ml/'+name+'.json').write_text(json.dumps(obj,separators=(',',':')))
