"""Check one YAMI copy key across locales. Read JSON from stdin, without network or files."""

import json
import re
import sys
import unicodedata
from collections import Counter


SLOT = re.compile(r"%\{([^{}\s]+)\}(?!\})")


def variables(template):
    if not isinstance(template, str) or not template.strip() or "%{" in SLOT.sub("", template):
        raise ValueError("Expected a nonempty string with valid %{name} placeholders")
    if re.search(r"\{[^{}\s]+\}", SLOT.sub("", template)):
        raise ValueError("Only %{name} placeholders are supported. Use count mode for literal text.")
    return Counter(SLOT.findall(template))


def currency_slots(template):
    """Associate each explicit currency symbol with its adjacent amount slot."""
    bindings = Counter()
    for i, symbol in enumerate(template):
        if unicodedata.category(symbol) != "Sc":
            continue
        right = template[i + 1:].lstrip()
        # In "%{count} $%{amount}" the symbol belongs to the following amount.
        slot = SLOT.match(right)
        if not slot and not right[:1].isdigit():
            left = template[:i].rstrip()
            slot = SLOT.fullmatch(left, left.rfind("%{")) if left.endswith("}") else None
        if slot:
            bindings[slot[1], symbol] += 1
    return bindings


def measure(template, sample=None):
    text = template if sample is None else SLOT.sub(lambda m: str(sample[m[1]]), template)
    symbols = Counter(c for c in text if unicodedata.category(c) == "Sc")
    spaces = text.count(" ")
    return {
        "text": text,
        "characters": len(text),
        "spaces": spaces,
        "other_whitespace": sum(c.isspace() for c in text) - spaces,
        "currency": dict(symbols),
    }


def check_format(data, results, errors):
    limits = {}
    for field in ("sentences", "lines"):
        key = "max_" + field
        if key in data:
            if type(data[key]) is not int or data[key] < 1:
                raise ValueError(key + " must be a positive integer")
            limits[field] = data[key]
    if not limits and data.get("mode") == "format":
        raise ValueError("Provide max_sentences or max_lines")
    for locale, rows in results.items():
        for i, row in enumerate(rows):
            text = row["text"]
            for field, limit in limits.items():
                if field == "lines":
                    count = len(text.splitlines())
                else:
                    # Short UI copy. Keep decimal points and dots inside words intact.
                    parts = re.split(r"""(?:[。！？!?]+|\.+(?=\s|$|["'”’」』]))["'”’」』]*""", text)
                    count = sum(bool(part.strip()) for part in parts)
                row[field] = count
                if not 1 <= count <= limit:
                    errors.append(f"{locale} sample {i + 1}: {count} {field}, limit {limit}")
    return {"ok": not errors, "errors": errors, "results": results}


def check(data):
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object")
    texts = data.get("texts")
    if not isinstance(texts, dict) or not texts:
        raise ValueError("Provide texts keyed by locale")
    mode = data.get("mode", "check")
    if mode == "count":
        if set(data) != {"mode", "texts"} or not all(isinstance(t, str) for t in texts.values()):
            raise ValueError("Literal counts take only mode and texts (strings), without source or samples")
        results = {}
        for key, text in texts.items():
            row = measure(text)
            row["whitespace"] = [[i, f"U+{ord(c):04X}"] for i, c in enumerate(text) if c.isspace()]
            results[key] = [row]
        return {"ok": True, "mode": mode, "errors": [], "results": results}
    if mode == "format":
        if set(data) - {"mode", "texts", "max_sentences", "max_lines"}:
            raise ValueError("Use check mode to verify source, samples and variables")
        if not all(isinstance(t, str) and t.strip() for t in texts.values()):
            raise ValueError("Provide non-empty final strings")
        return check_format(data, {k: [{"text": t}] for k, t in texts.items()}, [])
    if mode != "check":
        raise ValueError("Expected check, count or format mode")
    source = data.get("source")
    required = variables(source)
    samples = data.get("samples", [{}])
    if not isinstance(samples, list) or not samples:
        raise ValueError("Provide at least one sample")
    for sample in samples:
        if not isinstance(sample, dict) or set(sample) != set(required):
            raise ValueError(f"Expected sample keys: {sorted(required)}")
        if any(type(v) not in (str, int, float) for v in sample.values()):
            raise ValueError("Sample values must be strings or numbers")

    results, errors = {}, []
    bindings = currency_slots(source)
    expected = [measure(source, sample)["currency"] for sample in samples]
    for locale, template in texts.items():
        actual = variables(template)
        if actual != required:
            errors.append(f"{locale}: expected {dict(required)} placeholders, found {dict(actual)}")
            continue
        if currency_slots(template) != bindings:
            errors.append(f"{locale}: currency symbols must stay with their original placeholders")
        rows = [measure(template, sample) for sample in samples]
        results[locale] = rows
        for i, row in enumerate(rows):
            if row["currency"] != expected[i]:
                errors.append(f"{locale} sample {i + 1}: expected currency symbols {expected[i]}")
            compact = "".join(row["text"].split())
            if any(a in row["currency"] and b in row["currency"] for a, b in zip(compact, compact[1:])):
                errors.append(f"{locale} sample {i + 1}: duplicate currency symbol")
    return check_format(data, results, errors)


if __name__ == "__main__":
    try:
        result = check(json.load(sys.stdin))
    except ValueError as error:
        result = {"ok": False, "errors": [str(error)]}
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result["ok"] else 1)
