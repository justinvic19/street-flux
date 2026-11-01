"""Check the repository harness without third-party dependencies."""

import hashlib
import json
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / ".agents" / "skills"


def main():
    errors = []
    manifest = json.loads((ROOT / "docs" / "skills-lock.json").read_text(encoding="utf-8-sig"))
    expected = manifest["files"]
    actual = {p.relative_to(SKILLS).as_posix(): p for p in SKILLS.rglob("*") if p.is_file()}
    for name in sorted(set(expected) - set(actual)):
        errors.append(f"Missing skill file: {name}")
    for name in sorted(set(actual) - set(expected)):
        errors.append(f"Unrecorded skill file: {name}")
    for name in sorted(set(expected) & set(actual)):
        digest = hashlib.sha256(actual[name].read_bytes()).hexdigest()
        if digest != expected[name]:
            errors.append(f"Skill changed; review and update manifest: {name}")

    entrypoints = sorted(SKILLS.glob("*/SKILL.md"))
    for path in entrypoints:
        body = path.read_text(encoding="utf-8")
        if not body.startswith("---\n"):
            errors.append(f"Missing skill frontmatter: {path.parent.name}")
            continue
        frontmatter = body.split("---", 2)[1]
        if not re.search(rf"^name: {re.escape(path.parent.name)}$", frontmatter, re.M):
            errors.append(f"Skill name mismatch: {path.parent.name}")
        if not re.search(r"^description: .+", frontmatter, re.M):
            errors.append(f"Missing skill description: {path.parent.name}")

    # Check authored documentation and skill entrypoints, not illustrative
    # Markdown snippets in vendored reference guides.
    documents = list(ROOT.glob("*.md")) + list((ROOT / "docs").rglob("*.md")) + entrypoints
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
    print(f"Harness OK: {len(entrypoints)} skills, {len(actual)} pinned files, {len(documents)} Markdown files checked.")
    print("Application verification: not configured (no application code yet).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
