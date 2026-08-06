from completeness import is_complete, missing_pieces, classify_tree

def test_complete_repo_passes():
    tree = [
        {"path": "index.html", "type": "blob", "size": 1500},
        {"path": "styles.css", "type": "blob", "size": 800},
        {"path": "app.js", "type": "blob", "size": 2000},
        {"path": "README.md", "type": "blob", "size": 100},
    ]
    assert is_complete(tree) is True
    assert missing_pieces(tree) == []

def test_stub_files_fail():
    # tiny boilerplate files should NOT count as complete
    tree = [
        {"path": "index.html", "type": "blob", "size": 40},
        {"path": "styles.css", "type": "blob", "size": 10},
        {"path": "app.js", "type": "blob", "size": 5},
    ]
    assert is_complete(tree) is False
    assert set(missing_pieces(tree)) == {".html", ".css", ".js"}

def test_missing_css_fails():
    tree = [
        {"path": "index.html", "type": "blob", "size": 1500},
        {"path": "app.js", "type": "blob", "size": 2000},
    ]
    assert is_complete(tree) is False
    assert missing_pieces(tree) == [".css"]

def test_ignores_directories_and_deep_nesting():
    tree = [
        {"path": "src", "type": "tree", "size": 0},
        {"path": "src/deep/nested/app.js", "type": "blob", "size": 9999},  # too deep, ignored
        {"path": "index.html", "type": "blob", "size": 1500},
        {"path": "css/styles.css", "type": "blob", "size": 800},  # one level deep, counted
        {"path": "js/app.js", "type": "blob", "size": 20},  # too small
    ]
    result = classify_tree(tree)
    assert result[".html"] == 1500
    assert result[".css"] == 800
    assert result[".js"] == 20  # picked up (1 level deep) but too small
    assert is_complete(tree) is False  # js too small

def test_picks_largest_matching_file():
    tree = [
        {"path": "old.js", "type": "blob", "size": 10},
        {"path": "app.js", "type": "blob", "size": 3000},
        {"path": "index.html", "type": "blob", "size": 1500},
        {"path": "styles.css", "type": "blob", "size": 800},
    ]
    assert classify_tree(tree)[".js"] == 3000
    assert is_complete(tree) is True

if __name__ == "__main__":
    import sys
    tests = [v for k, v in list(globals().items()) if k.startswith("test_")]
    failed = 0
    for t in tests:
        try:
            t()
            print(f"PASS {t.__name__}")
        except AssertionError as e:
            failed += 1
            print(f"FAIL {t.__name__}: {e}")
    print(f"\n{len(tests) - failed}/{len(tests)} passed")
    sys.exit(1 if failed else 0)
