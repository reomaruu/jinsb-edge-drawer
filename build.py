"""Build the inline Source manifest from local, original files."""
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parent
src = root / "source"
repo = json.loads((src / "source.json").read_text(encoding="utf-8"))
repo["packages"] = []
for path in sorted((src / "tweaks").iterdir()):
    if not path.is_dir(): continue
    entry = json.loads((path / "package.json").read_text(encoding="utf-8"))
    assert re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,99}", entry["id"])
    assert not any(p["id"] == entry["id"] for p in repo["packages"])
    entry["script"] = (path / "tweak.js").read_text(encoding="utf-8")
    repo["packages"].append(entry)
assert repo["packages"]
public = root / "docs"
public.mkdir(exist_ok=True)
(public / "repo.json").write_text(json.dumps(repo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
