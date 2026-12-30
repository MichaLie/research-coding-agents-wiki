#!/usr/bin/env python3
"""Build a self-contained reader over the versioned coding catalogue.

Usage: python3 build_html.py [tools.json] [docs/index.html]
The web reader, including its local search, is assembled from source files.
The published data and verification dates are independent of this interface.
"""
from collections import Counter
import hashlib
import location_evidence
import html
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

from fair_metadata import (
    build_jsonld,
    fair_head,
    load_resource_metadata,
    publish_fair_artifacts,
)

ROOT = Path(__file__).resolve().parent


def read_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def script_json(value):
    """Keep record text inside its non-executable JSON element."""
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def reader_data(rows, plans, links):
    """Overlay reviewed shortcuts, without altering the canonical data."""
    records = {row["id"]: row for row in rows}
    if len(records) != len(rows):
        raise ValueError("Duplicate record IDs")
    for record_id, digest in plans.items():
        if record_id not in records or not re.fullmatch(r"[a-f0-9]{64}", digest):
            raise ValueError(f"Review the education entry for {record_id}")

    def check_url(address):
        url = urlsplit(address)
        if url.scheme not in ("https", "http") or not url.netloc:
            raise ValueError("Record links must use HTTP or HTTPS")

    messages = links["warnings"]
    for key, notice in messages.items():
        if key not in records:
            raise ValueError(f"Review the stale source note for {key}")
        sources = records[key]["sources"]
        if not (notice["label"].strip() and notice["text"].strip()
                and notice["source"].startswith("https://")
                and notice["source"] != notice["historical"]
                and all(notice[k] in sources for k in ("source", "historical"))):
            raise ValueError(f"Check the cited sources for {key}")

    for label, url in links["routes"]:
        if not label.strip() or not url.startswith("https://michalie.github.io/"):
            raise ValueError("Companion links must point to a published collection site")

    for row in rows:
        for url in [*row["links"].values(), *row["sources"]]:
            if url:
                check_url(url)

    # A rewritten plan description drops out until its exact text is reviewed.
    education = []
    for key, digest in plans.items():
        description = records[key]["academic"].strip()
        if description and hashlib.sha256(records[key]["academic"].encode()).hexdigest() == digest:
            education.append(key)
        else:
            print(f"Review education plan wording for {key}. Excluded from the shortcut.",
                  file=sys.stderr)
    return {"tools": rows, "education": education, "locations": location_evidence.load(rows), **links}


def build(source, target):
    rows = read_json(source)
    resource = load_resource_metadata()
    catalogue = build_jsonld(resource, str(source), len(rows))
    content = reader_data(rows, read_json(ROOT / "education_plans.json"),
                          read_json(ROOT / "reader_links.json"))
    logo = (ROOT / "assets/elixir-cz-logo.svg").read_text(encoding="utf-8")
    fields = {
        "FAIR_HEAD": fair_head(resource, catalogue),
        "ELIXIRSVG": logo.split("?>", 1)[-1],
        "TOTAL": str(len(rows)),
        "VERSION": html.escape(resource["resource_version"]),
        "MODIFIED": html.escape(resource["modified"]),
        "EVIDENCE": html.escape(resource["evidence_statement"]),
        "READER_STYLE": (ROOT / "index_reader.css").read_text(encoding="utf-8"),
        "READER_DATA": script_json(content),
        "SEARCH_TERMS": script_json(read_json(ROOT / "search_terms.json")),
        "LOCATION_SCRIPT": (ROOT / "model_location.js").read_text(encoding="utf-8"),
        "TASK_SCRIPT": (ROOT / "task_search.js").read_text(encoding="utf-8"),
        "READER_SCRIPT": (ROOT / "index_reader.js").read_text(encoding="utf-8"),
    }
    template = (ROOT / "index_reader.html").read_text(encoding="utf-8")
    # Substitute only template markers. Do not reinterpret text from records.
    body = re.sub(r"__([A-Z_]+)__", lambda m: fields[m[1]], template)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(body, encoding="utf-8")
    publish_fair_artifacts(resource, catalogue, data_path=str(source), output_path=str(target))
    print(f"Wrote {target} ({len(rows)} tools, {len(content['education'])} education entries)")
    print("Special-category routes:", dict(Counter(r["special_route"]["status"] for r in rows)))


if __name__ == "__main__":
    build(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("tools.json"),
          Path(sys.argv[2]) if len(sys.argv) > 2 else Path("docs/index.html"))
