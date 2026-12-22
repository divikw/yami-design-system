"""Refresh the installable skill's references and build its shareable ZIP."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


root = Path(__file__).resolve().parents[2]
design = root / "packages/design-system"
skill = root / ".agents/skills/ux-writing"
guides = json.loads((design / "content/content.meta.json").read_text(encoding="utf-8"))
library = json.loads((design / "copy/copy-library.meta.json").read_text(encoding="utf-8"))

sources = [design / "content" / entry["path"] for entry in guides["files"]]
sources.append(design / "copy" / library["glossary"])
sources.extend(sorted((design / "copy/ui").glob("*.i18n.json")))

references = {Path("references") / source.relative_to(design): source.read_bytes() for source in sources}
entries = (
    "SKILL.md", "agents/openai.yaml", "scripts/check_copy.py", "scripts/multica_context.py",
    "workflows/writing.md", "workflows/review.md", "workflows/localization.md",
)
files = {Path(name): (skill / name).read_bytes() for name in entries}
files.update(references)

output = root / "dist/ux-writing.zip"
output.parent.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory(dir=output.parent) as temporary:
    staging = Path(temporary)
    archive = staging / output.name
    with ZipFile(archive, "w") as bundle:
        for name, content in sorted(files.items()):
            entry = ZipInfo("ux-writing/" + name.as_posix())
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            bundle.writestr(entry, content, compress_type=ZIP_DEFLATED)
    for name, content in references.items():
        target = skill / name
        if target.is_file() and target.read_bytes() == content:
            continue
        staged = staging / name
        staged.parent.mkdir(parents=True, exist_ok=True)
        staged.write_bytes(content)
        target.parent.mkdir(parents=True, exist_ok=True)
        staged.replace(target)
    archive.replace(output)
print(output)
