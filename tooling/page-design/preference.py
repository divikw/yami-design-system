"""Keep proposals separate from the project until a designer confirms the exact rule."""
import argparse
import hashlib
import json
from pathlib import Path

REGISTRY = Path(__file__).resolve().parents[2] / "packages/design-guidance/preferences.json"
FIELDS = ("scope", "source", "observation", "rule", "reason", "exception")


def required(value):
    if not value.strip():
        raise argparse.ArgumentTypeError("Missing text")
    return value.strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="action", required=True)
    propose = commands.add_parser("propose")
    propose.add_argument("draft", type=Path)
    for field in FIELDS:
        propose.add_argument("--" + field, required=True, type=required)
    approve = commands.add_parser("confirm")
    approve.add_argument("draft", type=Path)
    approve.add_argument("--digest", required=True)
    approve.add_argument("--confirmation", required=True, type=required, help="Designer confirmation and reference")
    args = parser.parse_args()
    if args.action == "propose":
        draft = {field: getattr(args, field) for field in FIELDS}
        args.draft.parent.mkdir(parents=True, exist_ok=True)
        with args.draft.open("x") as out:
            out.write(json.dumps(draft, ensure_ascii=False, indent=2) + "\n")
        print(args.draft.read_text(), hashlib.sha256(args.draft.read_bytes()).hexdigest())
        return

    data = args.draft.read_bytes()
    if hashlib.sha256(data).hexdigest() != args.digest:
        parser.error("Draft changed since review")
    draft = json.loads(data)
    if set(draft) != set(FIELDS) or not all(isinstance(v, str) and v.strip() for v in draft.values()):
        parser.error("Expected a complete proposal")
    rules = json.loads(REGISTRY.read_text())
    if any((r["scope"], r["rule"]) == (draft["scope"], draft["rule"]) for r in rules):
        parser.error("Already recorded")
    rules.append({**draft, "confirmation": args.confirmation, "digest": args.digest})
    temp = REGISTRY.with_suffix(".json.new")
    with temp.open("x") as out:
        out.write(json.dumps(rules, ensure_ascii=False, indent=2) + "\n")
    temp.replace(REGISTRY)
    print(REGISTRY)


if __name__ == "__main__":
    main()
