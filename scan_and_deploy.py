"""
Scans all public repos owned by GITHUB_REPOSITORY_OWNER, finds ones with
real (non-stub) html/css/js content that aren't already hosted on GitHub
Pages, clones them into ./tools/<repo>/, and regenerates index.html.

Required env vars (set automatically by Actions, or via workflow):
  SCAN_TOKEN                - PAT with public-repo read access
  GITHUB_REPOSITORY_OWNER   - your GitHub username (auto-provided by Actions)
  GITHUB_REPOSITORY         - "owner/hub-repo-name" (auto-provided by Actions)
"""
import json
import os
import shutil
import subprocess
import sys
import urllib.request
import urllib.error

from completeness import is_complete, missing_pieces
from index_builder import generate_index_html, slugify

API_ROOT = "https://api.github.com"


def api_get(path, token):
    req = urllib.request.Request(
        f"{API_ROOT}{path}",
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": "application/vnd.github+json",
            "User-Agent": "portfolio-hub-scanner",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            return e.code, json.loads(body)
        except json.JSONDecodeError:
            return e.code, {}


def list_public_repos(owner, token):
    repos = []
    page = 1
    while True:
        status, data = api_get(
            f"/users/{owner}/repos?type=public&per_page=100&page={page}", token
        )
        if status != 200 or not data:
            break
        repos.extend(data)
        if len(data) < 100:
            break
        page += 1
    return repos


def has_pages_enabled(owner, repo, token):
    status, _ = api_get(f"/repos/{owner}/{repo}/pages", token)
    return status == 200


def get_tree(owner, repo, default_branch, token):
    status, data = api_get(
        f"/repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1", token
    )
    if status != 200:
        return []
    return data.get("tree", [])


def clone_repo(owner, repo, dest_dir):
    if os.path.exists(dest_dir):
        shutil.rmtree(dest_dir)
    url = f"https://github.com/{owner}/{repo}.git"
    result = subprocess.run(
        ["git", "clone", "--depth", "1", url, dest_dir],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print(f"  clone failed for {repo}: {result.stderr.strip()}")
        return False
    git_dir = os.path.join(dest_dir, ".git")
    if os.path.exists(git_dir):
        shutil.rmtree(git_dir)
    return True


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

    qualifying = []

    for repo in repos:
        name = repo["name"]

        if repo.get("fork") or repo.get("archived"):
            continue
        if name == hub_repo_name:
            continue

        if has_pages_enabled(owner, name, token):
            print(f"  skip {name}: already has GitHub Pages enabled")
            continue

        default_branch = repo.get("default_branch", "main")
        tree = get_tree(owner, name, default_branch, token)
        if not tree:
            print(f"  skip {name}: could not read repo tree")
            continue

        if not is_complete(tree):
            print(f"  skip {name}: missing/too small {missing_pieces(tree)}")
            continue

        print(f"  ✓ {name} qualifies, cloning...")
        dest = os.path.join("tools", slugify(name))
        if clone_repo(owner, name, dest):
            qualifying.append(
                {"name": name, "description": repo.get("description") or ""}
            )

    print(f"\n{len(qualifying)} tool(s) qualify for publishing.")

    with open("index.html", "w", encoding="utf-8") as f:
        f.write(generate_index_html(qualifying))

    print("Wrote index.html")


if __name__ == "__main__":
    main()
