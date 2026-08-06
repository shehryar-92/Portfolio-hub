from index_builder import generate_index_html, slugify

def test_slugify():
    assert slugify("QR Snap") == "qr-snap"
    assert slugify("VoiceSnap") == "voicesnap"

def test_empty_list_shows_placeholder():
    html = generate_index_html([])
    assert "No tools published yet" in html

def test_generates_card_per_tool():
    tools = [
        {"name": "QR Snap", "description": "Generate QR codes"},
        {"name": "Snap Cam", "description": "Webcam capture tool"},
    ]
    html = generate_index_html(tools)
    assert "tools/qr-snap/" in html
    assert "tools/snap-cam/" in html
    assert "Generate QR codes" in html
    assert "Webcam capture tool" in html

def test_handles_missing_description():
    html = generate_index_html([{"name": "Voice Snap"}])
    assert "tools/voice-snap/" in html  # doesn't crash on missing key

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
