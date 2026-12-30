# Maintenance protocol

This is the canonical, agent-neutral operating guide for the AI Coding and Data Agents for Researchers index. `CLAUDE.md`, `AGENTS.md`, and `.claude/skills/` are adapters to this file; if they disagree, this file wins. For read-only querying of this catalog (without editing the repository), see [`llms.txt`](llms.txt) or the querying section in [`README.md`](README.md).

## Purpose and safety boundary

This is a curated, privacy-first decision aid for off-the-shelf coding and data-analysis tools used in research. It is not a general product directory. Exclude code-review bots, app builders, autonomous science agents, knowledge/literature tools, abandoned projects, thin forks, and low-relevance niche products unless one uniquely fills a researcher privacy need.

Data-policy claims are safety-critical. The catalog is not DPO, IRB, legal, procurement, security, or clinical approval. Always point researchers to their institutional review and current vendor terms.

## Non-negotiable classification rules

- Re-verify every retained tool during a full sweep; do not only discover additions.
- Use current first-party product, documentation, pricing, privacy, DPA, trust, deployment, and release sources. Third-party round-ups are not evidence.
- Capture the exact plan/tier, model provider, product retention, training default, opt-out, and deployment boundary. Model-provider ZDR does not erase product-level retention.
- For special-category health/genetic/clinical data, `ok` or `cfg` is allowed only when the workflow runs on infrastructure the researcher/institution controls (local, self-hosted, on-premises, or air-gapped as actually documented). Pure cloud remains `no`, even with ZDR or a BAA.
- A vendor-dedicated cloud/VPC is not customer-controlled on-premises unless the first-party source explicitly establishes that boundary.
- Default to the conservative classification when evidence is incomplete.
- Open-source inclusion requires maintenance health and researcher relevance, not stars.

## Sources of truth

- `tools.json`: canonical records; the only catalog data edited by hand or a reviewed migration.
- `schema.json`: JSON Schema 2020-12 contract.
- `resource_metadata.json`: resource identity, dates, version, provenance, creator/publisher/licence decisions.
- `llms.txt`: plain-text reading guide for AI assistants and scripts (synced to `docs/llms.txt` by `build.py`).
- `build.py`: deterministic build and synchronization entry point.
- `validate_catalog.py`: preview/release validation.
- `evidence/`: dated live-review and URL evidence.
- `docs/` HTML/JSON/schema/JSON-LD: generated distributions; never hand-edit.

Counts are derived from `tools.json`; never hard-code them in agent instructions.

## Record identity and dates

- Preserve stable `rca-*` IDs through renames and mergers; keep former names in `aliases`.
- New records receive `date_added`; materially changed records receive `date_modified`.
- `verified` is the date the exact claims and sources were checked. Rebuilding does not refresh it.
- Keep first-party `sources` and `links` sufficient to support data handling, plan gating, deployment, pricing, and availability claims.

## Update workflow

1. Read this file, `schema.json`, the latest live-audit note, and the deliberate omission policy above.
2. Normalize current names/aliases and identify every record requiring re-verification.
3. Run independent lanes for IDE/editor, terminal/CLI, cloud/autonomous, local/self-hosted, and data/notebook tools; use a separate integration pass for consistent privacy judgments.
4. Verify every retained row against current first-party sources. Remove discontinued, stale, out-of-scope, or misleading products.
5. Apply a large review through a dated idempotent migration and document removals, replacements, uncertainty, and tier-specific caveats in `evidence/`.
6. Build, validate, audit links, and inspect every table/filter/data-sensitivity state in the browser.

## Review where inference runs

Run `python3 -B location_evidence.py` after editing the catalogue and before rebuilding. Review every missing, changed or retired ID that it reports. The source of these reviewed decisions is `location_review.json`, keyed by the stable ID in `tools.json`. An unreviewed change is excluded from location results. The release validator requires a complete review. Keep ordinary discovery and the privacy classification separate.

1. For a new or changed entry, read the current product documentation and verify the exact client, backend, available version, host and required controls. Record support in the catalogue first. Save a literal excerpt as `evidence` and its path as `field`, for example `model_backend` or `special_route.required_controls.0`. Keep uncertainty explicit. Set `client` only for documented local software. A web page alone is insufficient.
2. Set `device` only when the documented route can run the model on the same machine. Record the setup and the interfaces for that specific route. Use any of `cli`, `ide`, `desktop`, `server`, `notebook`, `web` or `sdk` as applicable. A vendor service, a generic private endpoint, a local client or `runs_locally` alone is insufficient. Leave `setup` empty and `interfaces` as an empty list for an unconfirmed device. Check which interfaces support the local client and the controlled route separately in `client_interfaces` and `controlled_interfaces`. A terminal option in one client does not make the IDE extension eligible. Where a record explicitly supports an additional restriction, add only the confirmed values in `contexts` (see `location_evidence.py`). Check editor integrations and server or notebook deployments individually. Runtime names are matched against the reviewed setup. A same-device setup still needs a qualifying controlled route with the required safeguards. Never change a data suitability rating to make a tool show up.
3. Match `education` to the current reviewed `education_plans.json` entry. After reviewing the evidence for that ID, obtain its binding with `python3 -B -c 'import json,location_evidence as e,sys; print(e.signature(next(r for r in json.load(open("tools.json")) if r["id"]==sys.argv[1])))' TOOL_ID`. Store the digest in `sha256`. Never refresh hashes in bulk to bypass a changed source. A date-only verification does not invalidate a decision. Remove retired IDs and review replacements separately.
4. Run `python3 -B location_evidence.py` and `python3 -B -m unittest discover -s maintenance -p 'test_location_evidence.py'`. Inspect the device list, including any client-specific setup, in the rebuilt reader. Hand the location files to the Navigator maintainer with the exact catalogue snapshot. The Navigator monthly guide describes the copy and cross-check.

## Chrome fallback for source checks

Use this check during each monthly update and for individual corrections. Keep the automated URL audit intact. After its retry, group unresolved URLs by exact address and retain every affected record ID and field. Include restricted responses, timeouts, network errors, server failures, apparent missing pages, unexpected redirects and pages that require JavaScript. Also use Chrome when the evidence needed to check a claim is missing from the automated response.

1. Open each original public URL in Chrome. Check the final destination, title and relevant passage. Look for an error page behind a successful response, an unrelated redirect, a sign-in wall or a challenge. If a PDF preview is blank, check whether the downloaded document opens and contains the expected text. Respect access controls. If Chrome is unavailable or access remains blocked, record the limitation.
2. Check the claim against current first-party evidence. Check the exact product, plan, client, model provider, processing location, retention, training, opt-outs and required controls. Separate application storage from provider retention. A local client alone says nothing about where the model runs.
3. Save a dated note or table in `evidence/` with the affected IDs and fields, original and final public URLs, automated result, Chrome outcome, source section, checked date and decision. Remove sensitive query parameters and keep any sign-in details out of the evidence. Distinguish a readable source from a supported, contradicted or unresolved claim.
4. Keep a working link. For a moved or missing source, find and check an official replacement before editing the canonical data. If a claim remains uncertain, qualify it or follow this catalogue’s hold or removal rules. Keep the previous `verified` date until the record’s claims are checked. Never replace a failed automated result with a browser success or relax a release check. Report both outcomes and any unresolved issues in the handoff. Rebuild and revalidate changed data and downstream search packages.

## Local verification

```bash
python3 build.py
python3 validate_catalog.py
python3 scripts/audit_links.py --workers 24 --timeout 20
git diff --check
```

The public, agent-neutral harness in [`maintenance/`](maintenance/README.md) runs these gates, full JSON Schema 2020-12 format validation, normalized identity/date checks, report generation, and isolated synthetic fault injection. The checked-in GitHub workflow runs quality gates on changes and a live-link audit on a schedule; its permissions are read-only, except that the scheduled link job may open or update one `link-check` issue, and it contains no deployment job.

The public design is generated from `build_html.py`. Source Sans 3 is self-hosted in `assets/fonts/` under the SIL Open Font License and copied into `docs/assets/fonts/` by `build.py`; do not add a runtime font service or edit generated HTML. Preserve the shared crisp layout and this index's blue identity accent while keeping privacy/status colors, data-class controls, focus states, horizontal table scrolling, and mobile geometry accessible. After visual changes, test a wide desktop, 1024 px, 900 px, and 390 px viewport and exercise search, reset, data-class selection, filters, and row expansion.

Before release:

```bash
python3 validate_catalog.py --release
```

Do not weaken the release gate to hide missing record evidence, catalogue licence, formal publisher identity, versioning, or synchronization defects.

## FAIR and fork checklist

Forkers must replace the landing page/repository, real creator and publisher, catalogue licence, version, and provenance in `resource_metadata.json`; rebuild synchronized JSON/schema/JSON-LD/HTML distributions; and validate them. Do not copy Michaela/ELIXIR identity or imply institutional endorsement without authority.

FAIR metadata makes the catalog discoverable and reusable only when rights, versioning, provenance, identifiers, and distributions are honest. It does not make the underlying commercial tools FAIR, safe, or approved.

For this release line, catalog data/metadata/original documentation are CC BY 4.0 and maintenance/build code is MIT. External resources, logos, and trademarks retain their own terms. Michaela Liegertová is the individual publisher; IMG CAS is affiliation only, and ELIXIR-CZ is dedication/community context only.

Provenance separates `baseline_commit`/`baseline_commit_url` (the revision from which the refresh was derived) from `release_ref` (the immutable release URL). Keep `release_ref: null` during ordinary preview work. During an explicitly authorized final packaging step, set it to the planned release URL matching `repository/releases/tag/v<resource_version>`; after publication and before announcement, verify that the exact URL resolves. Do not try to embed the hash of the commit that contains itself.

## Publication boundary

Local editing, testing, and commits are preparation. Push, merge, Pages deployment, DOI minting, release creation, and public FAIR badges require explicit human approval after release validation and preview review. No agent adapter or skill authorizes publication by itself.

## Monthly reader search checks

The three indexes each build their own offline search. The reader builds its term index from the current published records whenever the page opens. Ordinary keyword indexing is automatic. A coding tool needs a separate review before it appears in the location filters. After the usual build, check one changed record by ID and by a realistic description of its inputs or result. Confirm that any removed record has disappeared from results and spelling suggestions. Match local client, local inference, licensing and data handling against the existing filter predicates. Test both a local client with remote inference and a controlled setup. Keep the chosen data class when changing search mode.

Edit the reader sources, `task_search.js` and `search_terms.json` only when changing search behaviour or vocabulary. Keep record IDs out of the vocabulary. Compare shared terms with the other readers and the Navigator vocabulary. A phrase may have several spellings but should have one meaning within this index. Keep supporting text specific to the claim. Preserve EDAM attribution and the CC BY-SA 4.0 licence on the adapted vocabulary.

Run these checks with the reader's Playwright setup after rebuilding. The task check temporarily adds, changes and removes an in-memory fixture. Also check a misspelling, clear the search and try **Search as keywords** with existing filters on a phone and a desktop.

```sh
python3 -m unittest discover -s maintenance -p 'test_*.py'
node maintenance/check_reader.cjs chromium
node maintenance/check_task_search.cjs
```

The cross-catalogue browser and agent packages are separate snapshots. If data changed, refresh the portal lock and both packages together. Verify the three data hashes and check both Navigator links against that version before publication.
