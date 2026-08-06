"""
Pure logic for deciding whether a scanned repo counts as a "complete" tool.
No network calls in here — kept separate so it can be unit tested directly,
matching the file-by-file TDD approach used across the rest of the portfolio.
"""

# Minimum byte size for a file to count as "real content" rather than a stub.
MIN_BYTES = 300

REQUIRED_EXTENSIONS = (".html", ".css", ".js")


def classify_tree(tree_entries):
    """
    tree_entries: list of dicts like {"path": "index.html", "type": "blob", "size": 1234}
    (this is the shape returned by GitHub's git trees API)

    Returns a dict: {".html": largest_size_found_or_0, ".css": ..., ".js": ...}
    Only looks at blobs (files), ignores directories, and only considers
    files at the repo root or one folder deep (keeps it simple/predictable).
    """
    best = {ext: 0 for ext in REQUIRED_EXTENSIONS}
    for entry in tree_entries:
        if entry.get("type") != "blob":
            continue
        path = entry.get("path", "")
        depth = path.count("/")
        if depth > 1:
            continue  # too deeply nested, skip for this heuristic
        for ext in REQUIRED_EXTENSIONS:
            if path.lower().endswith(ext):
                size = entry.get("size", 0) or 0
                if size > best[ext]:
                    best[ext] = size
    return best


def is_complete(tree_entries, min_bytes=MIN_BYTES):
    """
    A repo counts as 'complete' if it has at least one html, css, and js
    file, each with more than min_bytes of content.
    """
    sizes = classify_tree(tree_entries)
    return all(sizes[ext] >= min_bytes for ext in REQUIRED_EXTENSIONS)


def missing_pieces(tree_entries, min_bytes=MIN_BYTES):
    """Returns which required pieces are missing/too small — useful for logging."""
    sizes = classify_tree(tree_entries)
    return [ext for ext in REQUIRED_EXTENSIONS if sizes[ext] < min_bytes]
