# <img src="web/finch.svg" alt="" width="46" align="center"> TriageFinch

**Find patterns. Resolve faster.**

[![TriageFinch checks](https://github.com/ashutoshsitaula3/TriageFinch/actions/workflows/ci.yml/badge.svg)](https://github.com/ashutoshsitaula3/TriageFinch/actions/workflows/ci.yml)

[Open the review desk](https://triagefinch.earnestfoxglove64.chatgpt.site) · [Evaluation JSON](https://triagefinch.earnestfoxglove64.chatgpt.site/api/model)

TriageFinch helps maintainers decide which GitHub issues to read first. Scan up to 50 titles for similar reports, compare the suggested label with two other classifiers, and inspect the evidence before saving a correction. The web app leaves imported repositories unchanged. A separate GitHub Actions workflow adds suggestion labels where installed.

### Try it in one minute

1. Open **Scan**. The demo compares 45 pairs. Reports #9 and #10 both describe a frozen login screen without sharing any content words.
2. Open #6 under **Review next**. The classifier suggests Question, but the crash warning flags the mistake. Choose Bug, select **Save & next**, and check **History**.
3. In **Model lab**, inspect the results on unseen repositories and the linked TypeScript reports behind the duplicate benchmark.

### New in 7.0

- Open **Check a bug report** to identify missing steps, expected results, observed behavior and environment details. This is a local pattern check. Notes disappear on reload or queue replacement.
- In **Scan**, compare reports side by side. Highlighted words occur in both titles. Open **Model lab** for score cutoffs, calibration and Node.js and Deno retrieval results.
- Cycle between system, dark and light themes. Enable keyboard shortcuts at the foot of the page. Outside input fields, use J and K to navigate, 1–4 to select a label and S to save.
- Read the [model card and dataset notes](MODEL_CARD.md) for the limits of these experiments.

### Classifier and ranking changes introduced in 6.0

| Test | Previous default | Current | What it measures |
| --- | ---: | ---: | --- |
| Leave one project out | 327/1,080 | 516/1,080 | Correct forced labels across four projects |
| Grouped five-fold validation | 627/1,080 | 629/1,080 | Correct forced labels when projects can appear in training and testing |
| Duplicate in first three results | 19/30 | 26/30 | Linked report found in a separate, fixed pool of 30 candidates |

The largest gains came from cross-project transfer and duplicate retrieval. Classification remains fallible. Review suggestions before acting.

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

To run in Docker, use `docker build -t triagefinch .` and `docker run --rm -p 127.0.0.1:3000:3000 triagefinch`.

## Verification

CI runs the Node tests, both retrieval checks, bundle parity, Docker smoke tests and a Chrome workflow for guest migration, clearing, review shortcuts, theme switching, pair navigation and phone-width overflow. For the browser check, install Playwright 1.56.1 locally without saving it to package.json, set CHROME_PATH to a Chrome executable and run `node scripts/browser.mjs`. It creates a temporary profile and uses an in-memory SQLite database.

## Architecture

```mermaid
flowchart TD
    UI[Review desk] --> API[Node HTTP or edge Worker]
    UI --> DB[(IndexedDB)]
    API --> SQL[(D1 or SQLite)]
    API --> GH[GitHub issues]
    API --> ML[JavaScript inference]
    PY[Python evaluation] --> JSON[Versioned model files]
    JSON --> ML
    PY --> Metrics[Evaluation report]
    Metrics --> API
```

The Node adapter and hosted Worker share a Fetch handler. A build step embeds the web assets and model files for edge deployment. Browser history retains up to 100 decisions, accessible to anyone using that browser profile. V4 uses separate storage from V3. Analysis alone does not save report text. Signed-in reviewers who click Save send a review to their account history. Only use non-sensitive information.

## Evaluation

The training set contains 1,080 public titles across pandas, TypeScript, GitHub CLI and Typer, with 270 titles per class. Five stratified outer folds measure performance. For the older learned baselines, within each training fold, three inner folds select unigrams or unigrams plus bigrams and tune linear model regularization by macro F1. Each fit learns its own vocabulary and IDF. Class labels come from repository tags and can be noisy.

| Classifier | Accuracy | Macro F1 |
| --- | ---: | ---: |
| Majority | 25.00% | 0.1000 |
| Multinomial Naive Bayes | 58.06% | 0.5817 |
| Logistic regression | 56.76% | 0.5694 |
| Linear SVM | 55.46% | 0.5557 |
| Intent v6 | 58.24% | 0.5865 |

Naive Bayes classified 627 of 1,080 outer-fold titles correctly. Its approximate Wilson 95% interval is 55.09–60.97%. Overlapping training folds, model selection and related reports limit this interpretation. The small differences between the learned models do not establish statistically significant superiority.

**Transfer remains difficult.** Intent v6 is a class-balanced logistic regression with fixed C=2. It combines word unigrams and bigrams with six binary cues covering failure language, exceptions, requests, references, help and question structure. Each fold learns its own TF-IDF vocabulary. Leave-one-project-out training excludes titles matching normalized test titles. We compare with the previous default, Naive Bayes, retrained on the same partitions with vocabulary selection inside training.

| Unseen repository | Titles | Naive Bayes | Intent v6 |
| --- | ---: | ---: | ---: |
| GitHub CLI | 193 | 26.94% | 55.44% |
| Typer | 66 | 21.21% | 48.48% |
| TypeScript | 228 | 30.26% | 46.93% |
| pandas | 593 | 32.38% | 45.53% |

These are title-weighted, forced-choice experiments on known datasets. The Typer sample only contains questions and the TypeScript sample lacks documentation. In the transfer experiment the app's unknown-word rule would withhold 33 labels, leaving 507 correct out of 1,047 suggestions. In five-fold evaluation it would withhold 12 and get 622 of 1,068 correct. See [all counts and confusion matrices](ml/intent-results.json).

**Review policy.** The app flags unknown vocabulary, a top weight below 0.50, a gap below 0.10, disagreement with Naive Bayes or explicit crash/outage language with a non-Bug prediction. High priority uses explicit outage or data-loss phrases. The published weights are uncalibrated. Temperature scaling fit on inner training folds slightly worsened outer-fold log loss from 1.00478 to 1.00553, so we kept raw model weights. Model lab shows observed accuracy by score range. No visitor data is needed for inference training.

The historical 65% result used a different V3 classifier on 80 reused pandas titles. Those titles share no IDs or exact normalized titles with training. Near duplicates remain possible. Do not compare that figure directly to cross-validation. See [the report](ml/report.json) for per-class metrics, matrices and logistic regression error examples.

## Reproduce or extend

Use Python 3.11+ in an isolated environment. The runtime includes the fitted models. Fetching titles is only required to train again. The script reads public issues one at a time, resumes from its local snapshot, and may hit GitHub limits. Titles can change, so new results can differ.

```sh
python -m pip install -r ml/requirements.txt
python ml/fetch_titles.py
python ml/evaluate.py titles.local.json
python ml/semantic.py titles.local.json
python ml/intent.py titles.local.json
node scripts/benchmark.mjs
python3 ml/hybrid_ranker.py
npm test
```

The evaluation script rewrites the model and report files. Review the diff before publishing. To try human feedback, export labels in History, then run `python ml/feedback.py titles.local.json reviews.json`. This writes a separate candidate.local.json, excludes the development titles and ignores uncertain labels. Test on fresh data before replacing a deployed model. No automatic training uses visitor data.

## API

New clients can use the same paths under `/api/v1/`. In v1, `classify`, `review`, `issues` and `triage` use Intent v6. Versioned triage puts review fields at the top level alongside matches. Unversioned endpoints keep the response formats below. For history writes, v1 requires `X-TriageFinch: review`. The old header remains deprecated on unversioned routes. Neither marker authenticates users.

The Node adapter ignores caller-supplied hosted identity. A hosted deployment requires a trusted gateway that strips incoming identity headers and injects verified identity. Never expose the Worker directly with arbitrary client identity headers. GitHub imports have an eight-second deadline and one retry for selected transient errors. JSON uploads have declared-size and incremental byte limits. Guest history upgrades the existing IndexedDB store in place so clearing data cannot trigger a second import.


| Method | Path | Result |
| --- | --- | --- |
| GET | /api/session | Authentication state and storage mode |
| GET | /api/history | Signed-in review history |
| POST | /api/history | Save a review or clear your history |
| GET | /health | Service status |
| GET | /api/model | Metrics and data audit |
| GET | /api/issues?repo=NaturalNode/natural | Public issues among the latest 50 open entries, with legacy labels |
| POST | /api/scan | Label a batch and compare all pairs |
| POST | /api/review | Intent v6 labels, evidence, priority and uncertainty |
| POST | /api/triage | V3 fields, Intent v6 review and ranked matches |
| POST | /api/classify | V3 classification |
| POST | /api/similar | Ranked candidates |

```sh
curl http://127.0.0.1:3000/api/triage -H 'Content-Type: application/json' -d '{"text":"CSV export fails","candidates":["CSV export error","Add themes"]}'
```

### Scan a queue

```sh
curl -sS https://triagefinch.earnestfoxglove64.chatgpt.site/api/scan \
  -H 'Content-Type: application/json' \
  -d '{"titles":["Application freezes during login","App hangs while signing in","Data loss on export"]}'
```

The response includes `issues` in input order, `compared` and the 50 highest-scoring positive `pairs`. Pair indices `i` and `j` are zero-based. Each title is encoded once. Pair comparisons grow quadratically, so the endpoint caps input at 50 nonblank titles of up to 512 UTF-16 units each (1,225 pairs). The app shows pairs at 35% or above in Scan and individual matches at 15% or above in Review. These are display filters only. Dismissals last until reload or queue replacement. A scan never writes to review history.

JSON requests allow 64 KiB, up to 50 candidates and 4,000 UTF-16 units per string. Only similarity requires candidates. GitHub imports use a one-minute bounded cache for anonymous requests. The dashboard can retry directly from the browser when the server is throttled. For local development, set a public-read-only GITHUB_TOKEN on the loopback server. Never put a token in the frontend or commit .env.

## Account history

The public deployment uses Sign in with ChatGPT. The hosting layer supplies the verified user ID. The Worker scopes reads, inserts and deletion to this ID in D1. Sign in **before** saving to sync a decision. Guest decisions remain in browser storage. Signing in does not copy them. The newest 100 account decisions include titles, labels, timestamps and source references. Comparison lists stay local. Use History → Clear to delete the current history.

The standalone Node server ignores hosted identity headers and uses SQLite. For a local single-user API, set a random TRIAGEFINCH_LOCAL_TOKEN of at least 32 characters in the process environment and use it as a bearer credential. Browser visitors to the standalone demo use guest mode. For Docker persistence mount a named volume at /data. Do not expose a local token over unencrypted networks.

POST /api/history requires Content-Type application/json and X-TriageFinch review. A save body has title, repo, number (positive integer), suggested and label. Sending {"operation":"clear"} clears the authenticated user's reviews.

## Duplicate ranking

The ranker blends queue-weighted word cosine (55%), character trigram overlap (25%) and semantic similarity (20%). The semantic component takes the larger of concept overlap and a blend of latent similarity (65%) and concept overlap (35%). Pure latent matches without a shared concept get a fourfold discount. Exact lexical cosine scores of one stay at one. Pairs sharing at least two concepts with semantic scores of 0.70 or more can retain the higher semantic score. The 64-dimensional latent model uses the classification training titles. Scores depend on the candidate pool.

### Reproduce the duplicate benchmark

Run `node scripts/benchmark.mjs` offline. It exercises the actual similarity API handler and checks individual ranks against [the committed report](ml/retrieval.json). Use `--write` only to regenerate the report after a deliberate change.

| Separate check, 30 queries | First | Top 3 | Top 5 | Mean reciprocal rank |
| --- | ---: | ---: | ---: | ---: |
| Word overlap | 15 | 23 | 25 | 0.6459 |
| Previous maximum of word and semantic scores | 10 | 19 | 20 | 0.5040 |
| Current ranker | 18 | 26 | 26 | 0.7449 |

[Development](ml/duplicates.json) contains 22 pairs used to refine the ranker. The [separate check](ml/duplicates-validation.json) contains 30 older pairs collected after fixing the scoring formula. Each entry cites a public comment on a closed microsoft/TypeScript issue labeled Duplicate that explicitly points to an earlier issue. We excluded repeated targets and checked issue IDs against the classification split. Each query searches its split's fixed pool of linked targets. A tie receives the worst tied rank. MRR averages the reciprocal of each linked target's rank.

This is a small retrospective test on one repository. Other candidates can also be relevant, the pool can contain later reports, and every query has a known match. It does not measure false alarms on new issues with no duplicate. Keep human verification and reserve a new dataset for future changes.

## GitHub issue bot

The workflow in .github/workflows/triage.yml runs when an issue opens. It reads the title from the event payload, runs inference locally and adds one triage label without overwriting existing labels. It creates a missing label as needed. Uncertain results get a needs-review label. The workflow needs contents read and issues write. No personal token or external inference service is required. Disable the workflow in Actions to stop automatic labels.

Run node --test bot.test.js to exercise the label path with mocked GitHub writes. The CI workflow tests the Docker image on a loopback port, including service health, semantic matching and anonymous history denial.
