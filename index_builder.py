"""
Generates the hub's landing page HTML from a list of qualifying tools.
Pure string-building, no network — testable in isolation.
"""

CARD_TEMPLATE = """    <a class="tool-card" href="tools/{slug}/">
      <h2>{name}</h2>
      <p>{description}</p>
    </a>"""

PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Portfolio Hub</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body {{ font-family: system-ui, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; }}
  .tool-card {{ display: block; border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 12px; text-decoration: none; color: inherit; }}
  .tool-card:hover {{ border-color: #999; }}
  .tool-card h2 {{ margin: 0 0 4px 0; font-size: 1.1em; }}
  .tool-card p {{ margin: 0; color: #555; font-size: 0.9em; }}
</style>
</head>
<body>
  <h1>Portfolio Hub</h1>
  <p>Auto-published tools, updated daily.</p>
{cards}
</body>
</html>
"""


def slugify(name):
    return name.lower().replace(" ", "-")


def generate_index_html(tools):
    """
    tools: list of dicts like {"name": "QR Snap", "description": "..."}
    """
    if not tools:
        cards = "    <p>No tools published yet.</p>"
    else:
        cards = "\n".join(
            CARD_TEMPLATE.format(
                slug=slugify(t["name"]),
                name=t["name"],
                description=t.get("description") or "",
            )
            for t in tools
        )
    return PAGE_TEMPLATE.format(cards=cards)
