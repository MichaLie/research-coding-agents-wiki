#!/usr/bin/env python3
"""Apply the 2.5.1 patch, idempotently: replace 15 source links that moved.

The weekly live-link audit of 14 December 2026 reported 17 source links in
seven records as missing (HTTP 404). Each was requested again on 18 December
2026. For 15 of them the vendor moved the page or file; the new address was
opened on 18 December and carries the statement the old one was cited for
(quotes in the patch report). Those 15 are replaced here, one for one.

Two links are left as they are because no current first-party page carries
the cited statement: JetBrains Junie (junie-plugin-models.html) and KNIME K-AI
(k-ai-setup). They need a wording decision, recorded in the patch report.

No classification, label or note changes. `verified` dates are untouched:
this patch checked the statements behind the moved links, not whole records.
Never publishes.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATE = "2026-12-18"
OLD_VERSION = "2.5.0"
NEW_VERSION = "2.5.1"

RAW = "https://raw.githubusercontent.com"
REPLACE = {
    "rca-coder-agents": {
        f"{RAW}/coder/coder/main/docs/ai-governance/ai-gateway/setup.md":
            f"{RAW}/coder/coder/main/docs/ai-governance/connect/setup.md",
        f"{RAW}/coder/coder/main/docs/ai-governance/ai-gateway/auth.md":
            f"{RAW}/coder/coder/main/docs/ai-governance/connect/auth.md",
    },
    "rca-crush": {
        "https://github.com/charmbracelet/crush/blob/main/docs/config/README.md":
            "https://github.com/charmbracelet/crush/blob/main/docs/configuration/05-options.md",
        "https://crush.charm.land/configuration/index/": "https://crush.charm.land/configuration/",
        "https://crush.charm.land/plugins/index/": "https://crush.charm.land/plugins/",
        "https://crush.charm.land/server/index/": "https://crush.charm.land/server/configuration/",
    },
    "rca-jetbrains-junie": {
        "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-platform/upcoming_3.1/":
            "https://www.jetbrains.com/legal/docs/terms/jetbrains-ai-platform/",
    },
    "rca-kimi-code-cli": {
        f"{RAW}/MoonshotAI/kimi-code/main/packages/oauth/src/region.ts":
            f"{RAW}/MoonshotAI/kimi-code/main/packages/account/src/region.ts",
        f"{RAW}/MoonshotAI/kimi-code/main/packages/oauth/src/region-resolver.ts":
            f"{RAW}/MoonshotAI/kimi-code/main/packages/account/src/region-resolver.ts",
        f"{RAW}/MoonshotAI/kimi-code/main/packages/oauth/src/region-local.ts":
            f"{RAW}/MoonshotAI/kimi-code/main/packages/account/src/region-local.ts",
    },
    "rca-minimax-code": {
        f"{RAW}/MiniMax-AI/minimax-code/main/packages/local-runtime-v2/src/service/turn-system/agent-host/execution/turn-execution-policy.ts":
            f"{RAW}/MiniMax-AI/minimax-code/main/packages/harness/src/agent-host/execution/turn-execution-policy.ts",
        f"{RAW}/MiniMax-AI/minimax-code/main/packages/local-runtime-v2/src/service/turn-system/agent-host/runner/local-agent-turn-runner.ts":
            f"{RAW}/MiniMax-AI/minimax-code/main/packages/harness/src/agent-host/runner/local-agent-turn-runner.ts",
    },
    "rca-open-webui": {
        "https://docs.openwebui.com/features/chat-conversations/chat-features/code-execution":
            "https://docs.openwebui.com/features/chat/code-execution",
        "https://docs.openwebui.com/features/extensibility/plugin/tools":
            "https://docs.openwebui.com/features/tools/",
        "https://docs.openwebui.com/reference/tether-client-protocol":
            "https://docs.openwebui.com/reference/api/users",
    },
}


def main() -> None:
    path = ROOT / "tools.json"
    rows = json.loads(path.read_text(encoding="utf-8"))
    seen = set()
    replaced = 0
    for row in rows:
        mapping = REPLACE.get(row["id"])
        if not mapping:
            continue
        seen.add(row["id"])
        changed = False
        sources = []
        for url in row["sources"]:
            new = mapping.get(url, url)
            if new != url:
                changed = True
                replaced += 1
            if new not in sources:
                sources.append(new)
        row["sources"] = sources
        if changed:
            row["date_modified"] = DATE
        text = json.dumps(row)
        for old in mapping:
            if json.dumps(old)[1:-1] in text:
                raise SystemExit(f"{row['id']}: moved link still cited outside sources: {old}")
        for new in mapping.values():
            if new not in row["sources"]:
                raise SystemExit(f"{row['id']}: replacement missing after patch: {new}")
    if seen != set(REPLACE):
        raise SystemExit(f"records not found: {sorted(set(REPLACE) - seen)}")
    path.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    meta_path = ROOT / "resource_metadata.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    if meta["resource_version"] == OLD_VERSION:
        meta.update(resource_version=NEW_VERSION, modified=DATE, release_ref=None)
        meta["evidence_statement"] = meta["evidence_statement"].replace(
            f"Local {OLD_VERSION} preview", f"Local {NEW_VERSION} preview"
        )
        meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    total = sum(len(v) for v in REPLACE.values())
    print(f"Applied {DATE} patch: {replaced} of {total} moved links replaced in this run; local preview {NEW_VERSION}")


if __name__ == "__main__":
    main()
