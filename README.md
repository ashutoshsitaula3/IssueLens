# IssueLens

[Launch the dashboard](https://issuelens-lab-82f.earnestfoxglove64.chatgpt.site) · [API health](https://issuelens-lab-82f.earnestfoxglove64.chatgpt.site/health)

Suggest a label for a software report and rank similar GitHub issues. Enter a public repository such as NaturalNode/natural, select **Load issues**, then describe the new issue and select **Analyze issue**. The app never edits GitHub.

## Local setup

Use Node.js 22 or newer. Run `npm test` and `npm start` from this directory, then visit http://127.0.0.1:3000. No dependencies or API keys. HOST and PORT override the local defaults.

## Try a request

```sh
curl http://127.0.0.1:3000/api/triage -H 'Content-Type: application/json' -d '{"text":"Export crashes","candidates":["Export crash","Dark mode"]}'
```

- GET /api/issues?repo=NaturalNode/natural returns issue numbers, titles and suggested labels from the 50 most recent open entries, skipping pull requests. GitHub may throttle requests. Paste titles manually on failure.
- GET /api/model returns aggregate evaluation results.
- GET /health returns status.
- POST /api/classify accepts text and returns label, signals and sorted class weights.
- POST /api/similar accepts text and candidates and returns matches including zero-based input index, text, shared tokens and cosine similarity.
- POST /api/triage combines both. Candidates optional.

Use JSON with nonblank strings of at most 4000 UTF-16 units each. Up to 50 candidates and 64 KiB per body. Errors return an error field. HTTP 400 means malformed JSON, 413 oversized payload, 415 unsupported content type and 422 invalid fields.

## Architecture and limitations

server.js adapts Node HTTP requests to the Fetch handler in worker/index.js. The hosted build runs that handler as an edge Worker. The Node server is for local use and has no authentication. The public demo accepts anonymous requests. Avoid sending sensitive data. The server does not store reports or call a third-party model. Importing issues sends only the repository name to the GitHub API. The optional Save analysis button stores the latest 20 entries in IndexedDB in the current browser profile. Anyone using that profile can see them. History lets you rerun or clear saved reports.

## Evaluation

| Model | Correct on 80 pandas titles |
| --- | --- |
| Handwritten keyword baseline | 27 (33.75%) |
| Version 2 | 43 (53.75%) |
| Version 3 | 52 (65%) |

These are development results on a reused, balanced set from a single project. Accuracy elsewhere is unknown. The model uses multinomial naive Bayes with an adjustment from smoothed document frequencies of 697 terms. Weights are uncalibrated. Review labels manually. Duplicate ranking uses cosine similarity of word counts and can miss paraphrases. It was not measured by this benchmark.

The 1,080 training titles came from pandas-dev/pandas (593), microsoft/TypeScript (228), cli/cli (193) and fastapi/typer (66). The repositories use different labels and do not all provide every class. Repository-specific vocabulary can bias predictions. Common label prefixes were stripped. No issue bodies, usernames or raw titles are distributed.

## Project map

- server.js adapts Node HTTP requests to the common handler.
- worker/index.js contains the API, fitted counts and browser UI.
- api.test.js exercises the handler with Node's test runner.
- split.json records repository issue IDs and mapped labels. reference.json fixes the original pandas split.
- train.js rebuilds the embedded model using a local JSON array of objects with id, title and label. For example, an ID looks like pandas-dev/pandas#63527. Supply the titles for the selected IDs from split.json with pandas first and the remaining entries in training order. Run `node train.js input.json` on a copy. It rewrites the model and split. Public issue titles may change.
- Run `npm run build && npm run validate` for the Worker bundle. The public package omits deployment credentials and site identity.

Developed with assistance from OpenAI Codex.
