"""Offline benchmark. Run from the project root with a local issue title snapshot."""
import sys, re, json, math
from pathlib import Path
from collections import Counter
import numpy as np
from sklearn.model_selection import StratifiedGroupKFold, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support

from preprocessing import clean

def interval(k,n):
    z=1.96
    mid=(k+z*z/2)/(n+z*z)
    radius=z*math.sqrt(k*(1-k/n)+z*z/4)/(n+z*z)
    return [round(mid-radius,4),round(mid+radius,4)]

def measure(y,p):
    conf=confusion_matrix(y,p,labels=labels)
    pr,rc,f,s=precision_recall_fscore_support(y,p,labels=labels,zero_division=0)
    count=int(sum(y==p))
    return dict(n=len(y),correct=count,accuracy=round(count/len(y),4),wilson95=interval(count,len(y)),
        macroF1=round(float(np.mean(f)),4),matrix=conf.tolist(),classes={l:dict(precision=round(float(a),4),recall=round(float(b),4),f1=round(float(c),4),support=int(d)) for l,a,b,c,d in zip(labels,pr,rc,f,s)})

rows={r['id']:r['title'] for r in json.loads(Path(sys.argv[1]).read_text())}
split=json.loads(Path('split.json').read_text())
records=split['training']+split['evaluation']
ids=np.array([r['id'] for r in records])
x=np.array([clean(rows[i]) for i in ids])
y=np.array([r['label'] for r in records])
labels=sorted(set(y))
repos=np.array([i.split('#')[0] for i in ids])
n=len(split['training'])
groups=np.array([' '.join(re.findall('[a-z0-9]+',t)) for t in x])
audit=dict(idOverlap=len(set(ids[:n])&set(ids[n:])),normalizedOverlap=len(set(groups[:n])&set(groups[n:])),duplicateGroups=sum(v>1 for v in Counter(groups[:n]).values()),balance=dict(Counter(y[:n].tolist())))
assert len(set(ids))==len(ids) and not audit['normalizedOverlap']
def estimator(name):
    clf={'Majority':DummyClassifier(strategy='most_frequent'),'Naive Bayes':MultinomialNB(),'Logistic':LogisticRegression(max_iter=500),'Linear SVM':LinearSVC(dual='auto',random_state=19)}[name]
    pipe=Pipeline([('tfidf',TfidfVectorizer(token_pattern=r'[a-z0-9]+',min_df=2)),('clf',clf)])
    if name=='Majority':return pipe
    grid={'tfidf__ngram_range':[(1,1),(1,2)]}
    if name!='Naive Bayes':grid['clf__C']=[.5,3]
    return GridSearchCV(pipe,grid,scoring='f1_macro',cv=StratifiedGroupKFold(3,shuffle=True,random_state=19))
def fit(name,idx):
    m=estimator(name)
    kw={} if name=='Majority' else {'groups':groups[idx]}
    m.fit(x[idx],y[idx],**kw)
    return getattr(m,'best_estimator_',m)

cv={}
folds=list(StratifiedGroupKFold(5,shuffle=True,random_state=42).split(x[:n],y[:n],groups[:n]))
for name in ['Majority','Naive Bayes','Logistic','Linear SVM']:
    pred=np.empty_like(y[:n])
    for tr,te in folds:
        assert not set(groups[tr])&set(groups[te])
        pred[te]=fit(name,tr).predict(x[te])
    cv[name]=measure(y[:n],pred)
    print(name,cv[name]['accuracy'],cv[name]['macroF1'],flush=True)
    if name=='Logistic':oof=pred.copy()

hold={}
for repo in sorted(set(repos)):
    te=np.where(repos[:n]==repo)[0]
    tr=np.where((repos[:n]!=repo)&~np.isin(groups[:n],groups[te]))[0]
    hold[repo]=measure(y[te],fit('Logistic',tr).predict(x[te]))
m=fit('Logistic',np.arange(n))
dev=measure(y[n:],m.predict(x[n:]))
errors=[]
for (a,b),count in Counter((str(a),str(b)) for a,b in zip(y[:n],oof) if a!=b).most_common():
    errors.append(dict(actual=a,predicted=b,count=count,examples=ids[:n][(y[:n]==a)&(oof==b)][:3].tolist()))
v=m['tfidf']
model=dict(labels=labels,ngrams=v.ngram_range[1],intercept=m['clf'].intercept_.tolist(),
    terms={w:[v.idf_[j],*m['clf'].coef_[:,j]] for w,j in v.vocabulary_.items()})
report=dict(version='4.0',audit=audit,labels=labels,training=n,evaluation=len(ids)-n,cv=cv,holdout=hold,errors=errors,development=dev,regularization=m['clf'].C,ngrams=model['ngrams'])
print(audit,dev['accuracy'],{k:r['accuracy'] for k,r in hold.items()})
for filename,data in [('report',report),('logistic-v4',model)]:
    Path('ml/'+filename+'.json').write_text(json.dumps(data,ensure_ascii=True,separators=(',',':')))
Path('ml/parity.json').write_text(json.dumps([dict(text=t,scores=m.predict_proba([clean(t)])[0].tolist()) for t in ['App crashes','How do I configure a custom domain?','DOC: update the README','support CSV export','BUG: pyarrow conversion fails']]))
nb=fit('Naive Bayes',np.arange(n))
v=nb['tfidf']
model=dict(labels=labels,ngrams=v.ngram_range[1],intercept=nb['clf'].class_log_prior_.tolist(),
    terms={w:[v.idf_[j],*nb['clf'].feature_log_prob_[:,j]] for w,j in v.vocabulary_.items()})
Path('ml/nb-v4.json').write_text(json.dumps(model,separators=(',',':')))
