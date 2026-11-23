"""Check authored Markdown file links, not plugin integrity or execution."""

from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]


def main():
    errors = []
    documents = list(ROOT.glob("*.md")) + list((ROOT / "docs").rglob("*.md"))
    for path in documents:
        body = re.sub(r"```.*?```", "", path.read_text(encoding="utf-8"), flags=re.S)
        for target in re.findall(r"\[[^\]]*\]\(([^)]+)\)", body):
            if re.match(r"[a-zA-Z][a-zA-Z0-9+.-]*:", target) or target.startswith("#"):
                continue
            target = target.split("#", 1)[0]
            if target and not (path.parent / target).exists():
                errors.append(f"Broken link in {path.relative_to(ROOT)}: {target}")

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"Documentation links OK: {len(documents)} Markdown files checked.")
    print("File targets only; heading anchors, external URLs, plugin and application verification are not checked.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
