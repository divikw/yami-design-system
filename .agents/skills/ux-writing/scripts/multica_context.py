"""Read the installed UX Writing instructions and relevant live UXD excerpts. No writes."""

import argparse
import json
import os
import subprocess
from pathlib import Path
from uuid import UUID


ROOT = Path(__file__).resolve().parents[1]
BOTH = ("standard", "catalog")
# Each route specifies workflow files and the live sources required for this request.
ROUTES = {
    "count": ((), ()),
    "layout": ((), ()),
    "given": ((), ()),
    "catalog": ((), ("catalog",)),
    "standard": ((), ("standard",)),
    "verify": ((), BOTH),
    "write": (("writing",), BOTH),
    "review": (("review",), BOTH),
    "translate": (("localization",), BOTH),
    "write-i18n": (("writing", "localization"), BOTH),
    "review-i18n": (("review", "localization"), BOTH),
}


def lookup(workspace, doc_id, terms):
    try:
        raw = subprocess.check_output(
            [os.environ["MULTICA_CLI_PATH"], "doc", "get", str(doc_id),
             "--workspace-id", str(workspace), "--output", "json"],
            timeout=15, stderr=subprocess.PIPE, encoding="utf-8",
        )
        doc = json.loads(raw)
        if (doc["workspace_id"] != str(workspace) or doc["id"] != str(doc_id)
                or not isinstance(doc["content"], str)):
            return {"status": "unavailable"}
        lines = [line for line in doc["content"].splitlines()
                 if any(term in line.casefold() for term in terms)]
        return {"status": "matched" if lines else "no_match", "revision": doc["revision"],
                "total": len(lines), "lines": lines[:12]}
    except (OSError, subprocess.SubprocessError, KeyError, ValueError, TypeError):
        return {"status": "unavailable"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ("workspace", *BOTH):
        parser.add_argument(key, type=UUID)
    parser.add_argument("mode", choices=ROUTES)
    parser.add_argument("terms", nargs="*")
    args = parser.parse_args()
    workflows, sources = ROUTES[args.mode]
    terms = [term.strip().casefold() for term in args.terms if term.strip()]
    if sources and not terms:
        parser.error("Provide one or more literal search terms for the live references.")
    print((ROOT / "SKILL.md").read_text(encoding="utf-8"))
    for name in workflows:
        print((ROOT / "workflows" / (name + ".md")).read_text(encoding="utf-8"))
    for key in sources:
        excerpt = lookup(args.workspace, getattr(args, key), terms)
        print(json.dumps({"source": key, **excerpt}, ensure_ascii=False))


if __name__ == "__main__":
    main()
