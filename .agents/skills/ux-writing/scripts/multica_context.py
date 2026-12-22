"""Read the installed UX Writing instructions and relevant live UXD excerpts. No writes."""

import argparse
import json
import os
import re
import subprocess
import sys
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


def current_quotes():
    """Read only the current direct message in an unambiguous Multica task directory."""
    cwd = Path.cwd()
    marker = cwd / ".multica/daemon_task_context.json"
    if not marker.is_file():
        return []
    try:
        task = json.loads(marker.read_text(encoding="utf-8"))
        if task["managed_by"] != "multica-daemon-task" or not task["chat_session_id"]:
            return []
        raw = subprocess.check_output(
            ["kiro-cli", "chat", "--list-sessions", "--format", "json"],
            stdin=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=25, encoding="utf-8",
        )
        sessions = [s for group in json.loads(raw) if Path(group["cwd"]).resolve() == cwd
                    for s in group["sessions"]]
        if len(sessions) != 1:
            return []
        session = UUID(sessions[0]["sessionId"])
        log = Path.home() / ".kiro/sessions/cli" / f"{session}.jsonl"
        if log.is_symlink():
            return []
        latest = None
        with log.open(encoding="utf-8") as stream:
            for line in stream:
                event = json.loads(line)
                if event["kind"] == "Prompt":
                    latest = event["data"]["content"]
        if not latest or len(latest) != 1 or latest[0]["kind"] != "text":
            return []
        header, sep, body = latest[0]["data"].partition("\n\nUser message:\n")
        if not sep or not header.endswith("Audience: direct room."):
            return []
        message, end, _ = body.partition("\n\nTo include a file or image you produced in your reply,")
        if not end:
            return []
        return re.findall(r"「([^「」]*)」|“([^“”]*)”", message)
    except (OSError, subprocess.SubprocessError, KeyError, ValueError, TypeError, AttributeError):
        return []


def count_quotes():
    quotes = current_quotes()
    if not quotes:
        print("No unambiguous quoted input. Verify the original text before counting.")
        return
    texts = {str(i): a or b for i, (a, b) in enumerate(quotes, 1)}
    raw = subprocess.check_output(
        [sys.executable, str(ROOT / "scripts/check_copy.py")],
        input=json.dumps({"mode": "count", "texts": texts}), encoding="utf-8",
    )
    counts = json.loads(raw)
    for rows in counts["results"].values():
        rows[0].pop("text")
    print(json.dumps({"quoted_counts": counts}))
    print("check_copy.py 已按引文顺序统计原串。用标签或序号报告各项和差值，不复述原串，以免空白被替换。代入后的长度另算。")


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
    if args.mode == "count":
        count_quotes()
    for key in sources:
        excerpt = lookup(args.workspace, getattr(args, key), terms)
        print(json.dumps({"source": key, **excerpt}, ensure_ascii=False))

    if args.mode in ("catalog", "given"):
        print("只要 JSON 时直接输出可解析的 JSON，不加查库状态、来源、前言或代码围栏。")
    elif args.mode == "layout":
        print('仅判断能否放下且缺少目标字体时，用一句话说明无法确定和如何实测，不猜像素宽度。'
              '运行 check_copy.py 核对整句，按用户要求调整上限。例如 {"mode":"format","max_sentences":1,"texts":{"reply":"完整答复"}}。'
              '逐字复制通过的 text，保留标点。')
    elif args.mode != "count":
        print('发出前检查成品。用户限制句数或行数时，必须运行 check_copy.py。'
              '整条回复用 {"mode":"format","max_sentences":1,"texts":{"reply":"成品"}}，按要求改上限。'
              '有金额或变量时，在默认校验中加 max_sentences 或 max_lines，逐语检查。'
              '超限则改写并重查，只交付通过的原句。')


if __name__ == "__main__":
    main()
