# IssueLens

[Open the review desk](https://issuelens-lab-82f.earnestfoxglove64.chatgpt.site) · [Evaluation JSON](https://issuelens-lab-82f.earnestfoxglove64.chatgpt.site/api/model)

Maintainers need to route reports, spot repeated problems and decide when a suggested label is unreliable. IssueLens compares two classifiers, ranks related titles and records the reviewer's final decision without writing to GitHub.

**Try it in a minute.** Select demo issue 6. Both models suggest Question for a crash report. Change it to Bug, click **Save & next**, then open **History** to see the correction. In **Model lab**, inspect the confusion matrix and open examples of misclassified issues.

## Run locally

Use Node.js 22.14+ or 24. The application has no runtime package dependencies. ESLint is a development dependency.

```sh
npm start
# Open http://127.0.0.1:3000
```

```sh
npm ci --ignore-scripts
npm run lint
npm run coverage
npm run build && npm run validate
```

To run in Docker, use `docker build -t issuelens .` and `docker run --rm -p 127.0.0.1:3000:3000 issuelens`.

## Architecture

```mermaid
flowchart TD
    UI[Review desk] --> API[Node HTTP or edge Worker]
    UI --> DB[(IndexedDB)]
    API --> GH[GitHub issues]
    API --> ML[JavaScript inference]
    PY[Python evaluation] --> JSON[Versioned model files]
    JSON --> ML
    PY --> Metrics[Evaluation report]
    Metrics --> API
```

The Node adapter and hosted Worker share a Fetch handler. A build step embeds the web assets and model files for edge deployment. Browser history retains up to 100 decisions, accessible to anyone using that browser profile. V4 uses separate storage from V3. The API processes report text without saving it. Only use non-sensitive information.

## Evaluation

The training set contains 1,080 public titles across pandas, TypeScript, GitHub CLI and Typer, with 270 titles per class. Five stratified outer folds measure performance. Within each training fold, three inner folds select unigrams or unigrams plus bigrams and tune linear model regularization by macro F1. Each fit learns its own vocabulary and IDF. Class labels come from repository tags and can be noisy.

| Classifier | Accuracy | Macro F1 |
| --- | ---: | ---: |
| Majority | 25.00% | 0.1000 |
| Multinomial Naive Bayes | 58.06% | 0.5817 |
| Logistic regression | 56.76% | 0.5694 |
| Linear SVM | 55.46% | 0.5557 |

Naive Bayes classified 627 of 1,080 outer-fold titles correctly. Its approximate Wilson 95% interval is 55.09–60.97%. Overlapping training folds, model selection and related reports limit this interpretation. The small differences between the learned models do not establish statistically significant superiority.

**Transfer is the main weakness.** Logistic regression scored 34.91–37.88% when each entire repository was held out. Some projects lack labels that others use. The interface flags disagreement, unknown vocabulary or a top-two weight gap below 0.10. Agreement can still be wrong. The displayed weights are uncalibrated. Priority uses explicit outage or data-loss phrases. Cosine similarity measures shared terms. No labeled duplicate benchmark was available to establish a cutoff.

The historical 65% result used a different V3 classifier on 80 reused pandas titles. Those titles share no IDs or exact normalized titles with training. Near duplicates remain possible. Do not compare that figure directly to cross-validation. See [the report](ml/report.json) for per-class metrics, matrices and logistic regression error examples.

## Reproduce or extend

Use Python 3.11+ in an isolated environment. The runtime includes the fitted models. Fetching titles is only required to train again. The script reads public issues one at a time, resumes from its local snapshot, and may hit GitHub limits. Titles can change, so new results can differ.

```sh
python -m pip install -r ml/requirements.txt
python ml/fetch_titles.py
python ml/evaluate.py titles.local.json
npm test
```

The evaluation script rewrites the model and report files. Review the diff before publishing. To try human feedback, export labels in History, then run `python ml/feedback.py titles.local.json reviews.json`. This writes a separate candidate.local.json, excludes the development titles and ignores uncertain labels. Test on fresh data before replacing a deployed model. No automatic training uses visitor data.

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | /health | Service status |
| GET | /api/model | Metrics and data audit |
| GET | /api/issues?repo=NaturalNode/natural | Public issues among the latest 50 open entries, with legacy labels |
| POST | /api/review | V4 labels, evidence, priority and uncertainty |
| POST | /api/triage | V3 fields, V4 review and ranked matches |
| POST | /api/classify | V3 classification |
| POST | /api/similar | Ranked candidates |

```sh
curl http://127.0.0.1:3000/api/triage -H 'Content-Type: application/json' -d '{"text":"CSV export fails","candidates":["CSV export error","Add themes"]}'
```

JSON requests allow 64 KiB, up to 50 candidates and 4,000 UTF-16 units per string. Only similarity requires candidates. GitHub imports use a one-minute bounded cache for anonymous requests. The dashboard can retry directly from the browser when the server is throttled. For local development, set a public-read-only GITHUB_TOKEN on the loopback server. Never put a token in the frontend or commit .env.
