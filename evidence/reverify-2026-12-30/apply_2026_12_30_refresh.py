#!/usr/bin/env python3
"""Apply the adjudicated 2026-12-30 Coding & Data Agents refresh (candidate v2.6.0).

evidence/reverify-2026-12-30/decisions.json holds the complete adjudicated final
records, additions, removed record archive (rca-tabby), and integration decisions.
Absolute record values make this migration deterministic and idempotent; generated
distributions under docs/ and metadata.jsonld are rebuilt by build.py.
Local draft candidate only: release_ref remains null; no commit, push, or release.
"""
from __future__ import annotations

import hashlib
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DECISIONS_PATH = Path(__file__).resolve().parent / "decisions.json"

INACCESSIBLE_PRIOR_DATES = {
    "rca-julius-ai": "2026-12-04",
    "rca-matlab-copilot": "2026-12-04",
    "rca-snowflake-coco": "2026-11-06",
}


def main() -> None:
    payload = json.loads(DECISIONS_PATH.read_text(encoding="utf-8"))
    date = payload["review_date"]
    current = json.loads((ROOT / "tools.json").read_text(encoding="utf-8"))
    current_by_id = {r["id"]: r for r in current}

    held = {h["id"] for h in payload.get("held_records", [])} | {
        r["id"] for r in payload.get("removed_records", [])
    }
    final = {r["id"]: r for r in payload["final_records"]}

    if len(final) != len(payload["final_records"]):
        raise SystemExit("Duplicate IDs in the reviewed payload")
    if held & set(final):
        raise SystemExit("An ID cannot be both displayed and held/removed")
    for record in current:
        rid = record["id"]
        if rid not in held and rid not in final:
            raise SystemExit(f"Retained record {rid} has no reviewed final record")
        if rid in final:
            if final[rid]["suitability"]["special"] != record["suitability"]["special"]:
                raise SystemExit(
                    f"Safety violation: suitability.special changed on retained record {rid}"
                )

    for rid, expected_verified in INACCESSIBLE_PRIOR_DATES.items():
        if rid not in final:
            raise SystemExit(f"Missing inaccessible record {rid}")
        if final[rid]["verified"] != expected_verified:
            raise SystemExit(
                f"Date discipline violation: {rid}.verified={final[rid]['verified']!r}, "
                f"expected {expected_verified!r}"
            )

    order = [r["id"] for r in current if r["id"] in final] + [
        i for i in payload["additions"] if i not in current_by_id
    ]
    records = [final[i] for i in order]
    (ROOT / "tools.json").write_text(
        json.dumps(records, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    special = Counter(r["suitability"]["special"] for r in records)
    verified_now = sum(1 for r in records if r["verified"] == date)
    inaccessible_count = len(records) - verified_now

    metadata_path = ROOT / "resource_metadata.json"
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    metadata.update(
        resource_version="2.6.0",
        modified=date,
        evidence_review_date=date,
        baseline_commit=payload["baseline_commit"],
        baseline_commit_url=metadata["repository"].rstrip("/") + "/commit/" + payload["baseline_commit"],
        release_ref=None,
        evidence_statement=(
            f"Version 2.6.0 (evidence reviewed {date}). {len(records)} tools; "
            f"{verified_now} carry this review date after a full first-party re-verification, "
            "an adversarial review of every safety-relevant change and addition, and a cross-tool "
            f"consistency pass ({inaccessible_count} WAF-blocked records keep prior verification dates). "
            f"{special.get('cfg', 0)} offer a configurable route for special-category data on infrastructure "
            f"the institution controls; {special.get('no', 0)} are not appropriate for it. "
            f"Evidence holds, removals, and unresolved limits are recorded in evidence/LIVE_AUDIT_{date}.md."
        ),
    )
    metadata_path.write_text(
        json.dumps(metadata, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    # Update education_plans.json: remove discontinued plans & verify remaining SHA-256 digests
    edu_path = ROOT / "education_plans.json"
    edu = json.loads(edu_path.read_text(encoding="utf-8"))
    edu.pop("rca-mistral-vibe", None)
    for rid in list(edu):
        if rid not in final:
            raise SystemExit(f"education_plans.json references absent record {rid}")
        actual_hash = hashlib.sha256(final[rid]["academic"].encode("utf-8")).hexdigest()
        if actual_hash != edu[rid]:
            raise SystemExit(f"education_plans.json digest mismatch for {rid}: academic text changed")
    edu_path.write_text(json.dumps(edu, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    # Update reader_links.json: clear resolved historical 404 warnings
    links_path = ROOT / "reader_links.json"
    links = json.loads(links_path.read_text(encoding="utf-8"))
    links["warnings"] = {}
    links_path.write_text(json.dumps(links, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(
        f"Applied v2.6.0 ({date}): {len(records)} tools "
        f"({verified_now} verified {date}, {inaccessible_count} prior-date preserved; "
        f"{len(payload['additions'])} added, {len(payload['removed_records'])} removed); "
        f"special={dict(special)}; education_plans={len(edu)}; release_ref=None"
    )


if __name__ == "__main__":
    main()
