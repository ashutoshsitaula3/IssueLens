"""Build compact latent semantic vectors from the training partition only."""
import json,sys
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from preprocessing import clean
import numpy as np

rows={r['id']:r['title'] for r in json.loads(Path(sys.argv[1]).read_text())}
titles=[clean(rows[r['id']]) for r in json.loads(Path('split.json').read_text())['training']]
v=TfidfVectorizer(token_pattern=r'[a-z0-9]+',min_df=3,stop_words='english',sublinear_tf=True)
matrix=v.fit_transform(titles)
svd=TruncatedSVD(n_components=64,random_state=17,n_iter=10).fit(matrix)
terms={w:[round(float(v.idf_[i]),5),*np.rint(svd.components_[:,i]*5000).astype(int).tolist()] for w,i in v.vocabulary_.items()}
Path('ml/semantic-v5.json').write_text(json.dumps(terms,separators=(',',':')))
print(len(terms), 'terms')
