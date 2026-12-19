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


def measure(template, sample):
    text = SLOT.sub(lambda m: str(sample[m[1]]), template)
    symbols = Counter(c for c in text if unicodedata.category(c) == "Sc")
    spaces = text.count(" ")
    return {
        "text": text,
        "characters": len(text),
        "spaces": spaces,
        "other_whitespace": sum(c.isspace() for c in text) - spaces,
        "currency": dict(symbols),
    }


def check(data):
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object")
    source = data.get("source")
    required = variables(source)
    texts = data.get("texts")
    samples = data.get("samples", [{}])
    if not isinstance(texts, dict) or not texts:
        raise ValueError("Provide texts keyed by locale")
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
    return {"ok": not errors, "errors": errors, "results": results}


if __name__ == "__main__":
    try:
        result = check(json.load(sys.stdin))
    except ValueError as error:
        result = {"ok": False, "errors": [str(error)]}
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(0 if result["ok"] else 1)
