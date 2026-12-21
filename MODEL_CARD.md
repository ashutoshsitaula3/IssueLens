# TriageFinch 7.0 model card

## Intended use

Suggest a first label, explain it, and surface reports a maintainer should compare. Use a person to verify impact and duplicates. The optional issue bot adds a suggestion label. It never closes an issue. Review notes and the bug completeness check stay in the current browser tab.

## Data and limitations

The [classification split](split.json) records public issue IDs and repository-derived labels. There are 270 examples each of Bug, Documentation, Feature and Question from four projects. A separate 80-title set has been reused for development. Training uses normalized titles and English language cues. Short reports, unfamiliar technical vocabulary, other languages and repository-specific definitions are weak spots. The dataset lacks representative negatives for duplicate detection.

The [TypeScript development](ml/duplicates.json), [TypeScript validation](ml/duplicates-validation.json) and [Node.js and Deno transfer](ml/duplicates-transfer.json) fixtures include public titles and links to duplicate comments. Transfer uses closed, duplicate-labeled issues with one to four comments and an explicit earlier linked issue. Each target occurs once per pool. No Node.js or Deno examples are in the classifier training split. These retrospective pools can include other candidates created after the query. A prospective benchmark must restrict every candidate to reports created before the query and group duplicate families together.

## Classification

Intent v6 remains the deployed model. The release number tracks the application. A class-balanced logistic regression uses TF-IDF features plus six cues. Unknown inputs can get no label. Human review flags also consider model disagreement, competing labels and crash wording. See [measurements](ml/intent-results.json) and [training code](ml/intent.py).

Under leave-one-project-out testing, the model chose 516 correct labels out of 1,080 when forced to predict. Compared with Naive Bayes, 254 mistakes changed to correct predictions and 65 correct predictions changed to mistakes. The two-sided exact McNemar test gives p ≈ 1.53 × 10⁻²⁷ under independent pairs. Shared repositories and overlapping training folds make that assumption doubtful. The result cannot establish performance on other projects.

The multiclass Brier score is 0.62238, summing squared probability errors across all classes before averaging. The top-label expected calibration error is 0.08151 using ten fixed bins. The following descriptive thresholds omit all other rules and count a suggestion whenever the maximum score reaches the cutoff.

| Cutoff | Suggested | Correct | Left for review |
| --- | ---: | ---: | ---: |
| 0.50 | 520 | 336 | 560 |
| 0.70 | 249 | 207 | 831 |
| 0.85 | 114 | 101 | 966 |

These are simulated tradeoffs, not measured bot precision. Use the existing review policy while gathering prospective decisions.

## Retrieval on separate repositories

Each query is ranked against all cited targets for its repository. One linked positive per query makes Recall@k equal to the proportion of positives in the first k results. Ties receive the worst rank. BM25 uses k1=1.2 and b=0.75. Reciprocal rank fusion combines BM25 with the deployed ranker using k=60. The deployed method blends word, spelling and latent or concept similarity. No external embedding API is used.

| Project | Method | Recall@1 | Recall@3 | Recall@5 | MRR |
| --- | --- | ---: | ---: | ---: | ---: |
| Node.js (12) | Current | 83.33% | 91.67% | 100% | 0.8778 |
| Node.js | BM25 | 75.00% | 83.33% | 83.33% | 0.8056 |
| Node.js | Fusion | 75.00% | 83.33% | 100% | 0.8250 |
| Deno (17) | Current | 70.59% | 94.12% | 94.12% | 0.8289 |
| Deno | BM25 | 70.59% | 82.35% | 88.24% | 0.7760 |
| Deno | Fusion | 70.59% | 88.24% | 88.24% | 0.7980 |

The current ranker had the best MRR in both small pools. Keep it as the default. Run `python3 ml/hybrid_ranker.py` from the repository root with Node and Python 3.11+ to verify [individual ranks](ml/transfer-ranking.json). No network or Python packages are needed for this check. The full classification training workflow requires scikit-learn and a separate public-title snapshot.
