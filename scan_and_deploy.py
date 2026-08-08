"""
Scans all public repos owned by GITHUB_REPOSITORY_OWNER. For each one with
real (non-stub) html/css/js content that ISN'T already hosted on GitHub
Pages, this turns Pages ON for that repo directly (so it gets its own
<owner>.github.io/<repo>/ site). This is the only thing it does — a pure
"scan and flip the switch" assistant. It does not clone, copy, or host
any content itself, and portfolio-hub does not need its own Pages site.

Required env vars (set automatically by Actions, or via workflow):
  SCAN_TOKEN                - PAT: Contents read-only + Pages read/write,
                               scoped to "All repositories" (public repos only
                               are ever fetched or touched — see list_public_repos)
  GITHUB_REPOSITORY_OWNER   - your GitHub username (auto-provided by Actions)
  GITHUB_REPOSITORY         - "owner/hub-repo-name" (auto-provided by Actions)
"""
import json
import os
import sys
import urllib.request
import urllib.error

from completeness import is_complete, missing_pieces

API_ROOT = "https://api.github.com"


def api_request(path, token, method="GET", body=None):
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(
        f"{API_ROOT}{path}",
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "portfolio-hub-scanner",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body_text = resp.read().decode("utf-8")
            return resp.status, (json.loads(body_text) if body_text else {})
    except urllib.error.HTTPError as e:
        body_text = e.read().decode("utf-8")
        try:
            return e.code, json.loads(body_text)
        except json.JSONDecodeError:
            return e.code, {}


def list_public_repos(owner, token):
    """
    Only ever returns PUBLIC repos, structurally — GET /users/{owner}/repos
    cannot return private repos regardless of token scope. Private repos are
    never fetched, never seen, never in scope for anything below.
    """
    repos = []
    page = 1
    while True:
        status, data = api_request(
            f"/users/{owner}/repos?type=public&per_page=100&page={page}", token
        )
        if status != 200 or not data:
            break
        repos.extend(data)
        if len(data) < 100:
            break
        page += 1
    return repos


def get_pages_info(owner, repo, token):
    """Returns (enabled: bool, html_url: str|None)."""
    status, data = api_request(f"/repos/{owner}/{repo}/pages", token)
    if status == 200:
        return True, data.get("html_url")
    return False, None


def enable_pages(owner, repo, default_branch, token):
    """Turns on GitHub Pages for this repo, building from its default branch root."""
    status, data = api_request(
        f"/repos/{owner}/{repo}/pages",
        token,
        method="POST",
        body={"build_type": "legacy", "source": {"branch": default_branch, "path": "/"}},
    )
    if status in (201, 204):
        return True
    print(f"  failed to enable Pages for {repo}: {status} {data}")
    return False


def get_tree(owner, repo, default_branch, token):
    status, data = api_request(
        f"/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1", token
    )
    if status != 200:
        return []
    return data.get("tree", [])


def main():
    token = os.environ.get("SCAN_TOKEN")
    owner = os.environ.get("GITHUB_REPOSITORY_OWNER")
    hub_repo_full = os.environ.get("GITHUB_REPOSITORY", "")
    hub_repo_name = hub_repo_full.split("/")[-1] if hub_repo_full else None

    if not token or not owner:
        print("Missing SCAN_TOKEN or GITHUB_REPOSITORY_OWNER env vars.")
        sys.exit(1)

    print(f"Scanning public repos for {owner}...")
    repos = list_public_repos(owner, token)
    print(f"Found {len(repos)} public repos.")

    newly_enabled = []
    already_hosted = []

    for repo in repos:
        name = repo["name"]

        if repo.get("fork") or repo.get("archived"):
            continue
        # Belt-and-suspenders: /users/{owner}/repos structurally only ever
        # returns public repos regardless of token scope, but we check the
        # "private" flag explicitly too so this guarantee is visible in code,
        # not just relied on implicitly.
        if repo.get("private"):
            continue
        if name == hub_repo_name:
            continue

        already_enabled, existing_url = get_pages_info(owner, name, token)
        if already_enabled:
            already_hosted.append(name)
            continue

        default_branch = repo.get("default_branch", "main")
        tree = get_tree(owner, name, default_branch, token)
        if not tree:
            print(f"  skip {name}: could not read repo tree")
            continue

        if not is_complete(tree):
            print(f"  skip {name}: missing/too small {missing_pieces(tree)}")
            continue

        print(f"  {name} qualifies — enabling Pages...")
        if enable_pages(owner, name, default_branch, token):
            url = f"https://{owner}.github.io/{name}/"
            newly_enabled.append((name, url))
            print(f"  ✓ enabled: {url}")

    print(f"\nAlready hosted (untouched): {len(already_hosted)} repo(s)")
    print(f"Newly enabled this run: {len(newly_enabled)} repo(s)")
    for name, url in newly_enabled:
        print(f"  - {name}: {url}")


if __name__ == "__main__":
    main()
