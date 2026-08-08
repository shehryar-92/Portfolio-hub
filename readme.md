# portfolio-hub

A pure "scan and switch on" assistant, not a portfolio site.

Daily, it scans all your PUBLIC repos and for each one with real
(non-stub) html/css/js content that isn't already hosted, it turns
GitHub Pages ON for that repo directly. Each tool ends up hosted
independently, on its own repo, at its own URL:
`https://<you>.github.io/<repo-name>/`.

This repo does NOT:
- clone or copy any other repo's code
- host a landing page of its own
- need GitHub Pages enabled on itself

Private repos are structurally never touched: the API call used
(`GET /users/{owner}/repos`) can only ever return public repos regardless
of token scope, and there's also an explicit `private` check in the code.

## Setup
1. Add repo secret `SCAN_TOKEN` — a fine-grained PAT scoped to "All repositories",
   with permissions: Contents (Read-only), Pages (Read and write), Metadata (Read-only, auto-added).
2. Run the workflow manually once (Actions tab -> "Scan & Enable Pages" -> Run workflow) to confirm.
3. After that it runs automatically every day at 11:50 PM PKT.

## Files
- `scan_and_deploy.py` — the whole assistant: list repos, check completeness, enable Pages.
- `completeness.py` — pure logic for "is this repo a real finished tool" (tested, no network).
- `test_completeness.py` — unit tests for the above.
