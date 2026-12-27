# Contributing to Qalam+

Start with the smallest reproducible example. If you have a feature request, describe the page, the action you wanted to take and the expected result. For a security or privacy concern, follow [SECURITY.md](SECURITY.md).

## Protect student data

- Use invented people, course codes, marks, dates and links. Build an example from scratch. Do not paste a portal page, a real form, an account screenshot or a network export.
- Keep test records in [tests/fixtures](tests/fixtures/). Never substitute example data for a missing portal record.
- Keep scripts local, preserve the list of allowed Qalam pages and explain any new permission or network request.
- Do not test against a live account. Opening a survey can record an attempt, and editing a field could save it.

## Find the right file

| Area | Source |
| --- | --- |
| Academic extraction and calculations | [academic-source.js](extension/academic-source.js), [academic-math.js](extension/academic-math.js) |
| Cards, tables and simulators | [academic.js](extension/academic.js), [academic-ui.js](extension/academic-ui.js) |
| Appearance and accessibility | [theme.js](extension/theme.js), [appearance-ui.js](extension/appearance-ui.js), [preferences.js](extension/preferences.js) |
| Survey checks and writes | [schema.js](extension/schema.js), [survey.js](extension/survey.js), [agent.js](extension/agent.js) |
| Feedback review and tab coordination | [panel.js](extension/panel.js), [batch.js](extension/batch.js), [worker.js](extension/worker.js) |

## Run the checks

The extension loads directly from [extension](extension/). No build step or runtime dependency installation is required. For unit tests use Node.js 20 or later.

```sh
node tests/unit.cjs
node tests/academic-unit.cjs
```

For the browser suite use Linux, Bash, Brave, Python 3.10+ and the Playwright Node package. The following commands use the installed browser. Set the `BRAVE` environment variable to its executable if needed.

```sh
npm install --no-save --no-package-lock --ignore-scripts playwright@1.62.1
bash tests/run.sh
```

The browser tests use temporary profiles with loopback or intercepted pages. The feedback suite substitutes the invented question fingerprints in a disposable copy and checks that the production schema rejects them. Other tests open shadow roots in temporary copies for assertions. The smoke tests load the original files.

The production form check uses SHA-256 of the UTF-8 JSON array of normalized, numbered question labels in order. The assistant verifies the questions before presenting a form for review and compares the reviewed snapshot again before each edit. Treat a changed questionnaire as unsupported. Preserve the existing confirmation steps, validation, completed-form protection and stop-on-uncertainty behaviour.

## Build or verify a download

To check an existing download, run this first from a clean checkout on Linux.

```sh
(cd downloads && sha256sum -c Qalam-Plus-0.6.1.zip.sha256)
```

To build locally, run `python3 tests/package-zip.py`. To run the full suite, rebuild the ZIP and test the extracted package, run `bash tests/release.sh`. Both commands write to `downloads/`. The package has a root manifest, the local extension files and the MIT notice. Compression versions can affect the ZIP checksum. Compare individual extracted files against [extension](extension/) and [LICENSE](LICENSE) if builds differ.

## Send a change

1. Keep changes focused. Include a regression test for a fix and explain any assumptions behind a calculation.
2. Describe what you tested and on which platform. Mention unverified behaviour. Use only synthetic examples for visual changes.
3. Review your diff, including filenames and metadata, for identifying information. Keep generated captures, keys, logs, browser profiles and dependencies out of the pull request. Leave release ZIP updates to maintainers.

Submit only work you can share under the project's [MIT licence](LICENSE).
