# AI Coding and Data Agents for Researchers

A privacy-first guide to AI coding and data-analysis tools for scientific work. Start with the sensitivity of your data, then compare suitable operating modes, access requirements, and capabilities.

**[Open the interactive index](https://michalie.github.io/research-coding-agents-wiki/)**

![AI Coding and Data Agents index](assets/readme-preview.png)

## What the index provides

- Data-class selection for non-sensitive, personal or pseudonymised, and special-category research data.
- Suitability labels tied to specific deployment modes, plans, or configurations.
- Data-handling summaries, capability tiers, access links, and evidence dates.
- Stable record identifiers, provenance, and machine-readable distributions.

The displayed catalog is generated deterministically from [`tools.json`](tools.json). Privacy, security, pricing, and product terms change frequently; every entry is a dated evidence summary rather than a permanent guarantee.

## Using the reader

Choose a data class, then search by tool, former name, task or ID. The selected class changes the order and highlights unsuitable tools. It stays selected when you use a filter. **Clear filters** keeps the search and class. **Reset all** clears both.

For a named tool, the reader separates exact matches and related products from keyword mentions. If a filter hides the tool, the reader explains what happened. Expand a row to read the conditions, remaining risks, plan details and sources. The record link uses the stable tool ID. Opening the link in a fresh tab does not carry over your search or data class.

Choose **Local client** if you need an app on your computer. The model may run elsewhere. Choose **Model on this device** for a documented setup that can run inference on that computer. **Institution-controlled** also includes servers and private endpoints. See the setup on each result. A local model can still make network requests. Check telemetry, provider settings and data policy separately.

## Safety boundary

The index is decision support, not legal, ethics, security, procurement, or data-protection approval. Classify data with the [ELIXIR RDMkit guidance on data sensitivity](https://rdmkit.elixir-europe.org/data_sensitivity), consult your data steward or DPO, and verify current vendor and institutional terms before processing sensitive data.

As a conservative catalog policy, special-category data should remain in infrastructure under the research institution's control unless the institution has explicitly approved another arrangement. A cloud provider's contractual or technical safeguards do not by themselves establish permission for a particular dataset.

## Machine-readable access

- [Catalog JSON](https://michalie.github.io/research-coding-agents-wiki/tools.json)
- [JSON Schema](https://michalie.github.io/research-coding-agents-wiki/schema.json)
- [JSON-LD metadata](https://michalie.github.io/research-coding-agents-wiki/metadata.jsonld)
- [AI reading guide (`llms.txt`)](https://michalie.github.io/research-coding-agents-wiki/llms.txt)

## Querying this catalog (for AI assistants and scripts)

See [`llms.txt`](llms.txt) for the full plain-text reading guide. Key rules when answering questions from this repository:

- **Parse [`tools.json`](tools.json) directly** (Python or `jq`) in a local checkout or shell. The JSON exceeds GitHub's 1 MB REST Contents API inline limit and some web-fetch tools truncate large files after an initial slice; fetch-only assistants must read on in slices or state that they saw only part of the catalog, and must never report a tool as absent after a partial read.
- **Match case-insensitively across `id`, `name`, `current_name`, and `aliases` (when present)**, and check `status` (`active`, `renamed`, `merged`, `discontinued`). Renamed tools keep their original `rca-*` ID and display `current_name`. Report multiple hits distinctly (for example `Grok Build` or `Devin`).
- **Suitability labels (`suitability`):** `ok` = suitable, `cfg` = conditions apply, `no` = unsuitable (across `nonsensitive`, `personal`, and `special` data classes).
- **Quoting conditions (`suitability_notes` and `tier_gate`):** For the data class asked about, quote both the `suitability` value (with its plain-language label) and the full `suitability_notes` entry for that class when present. Treat `tier_gate` as the web table's summary note for the plan, tier or setting behind a reported route. Read the full conditions before giving advice.
- **Special-category route (`special_route`):** For `special` data, also report the full `special_route` object (`status`, `boundary`, `inference`, `required_controls`, and `residual_risks`). `special_route` lives in `tools.json` and is summarised in the expanded row, including the recorded controls and risks. `required_controls` is empty when `suitability.special` is `no`.
- **Dates, links, and safety boundary:** Report `verified` (plus `date_modified` when present and newer; rebuilding does not refresh `verified`) and state that the catalog is decision support, not DPO, IRB, legal, procurement, security, or clinical approval. Check [`evidence/link_audit.tsv`](evidence/link_audit.tsv) (snapshot from the last release) and open [`link-check` issues](https://github.com/MichaLie/research-coding-agents-wiki/issues?q=is%3Aissue+is%3Aopen+label%3Alink-check) (when present after a scheduled run) before confirming live vendor URLs; finding no open issue does not prove every URL is live.

## Contribute

Suggest a tool or correction through the [structured issue form](https://github.com/MichaLie/research-coding-agents-wiki/issues/new?template=add-tool.yml). Contributions should point to current first-party documentation for data handling, deployment, access, and pricing claims.

## Maintain or fork

This repository includes its own reproducible maintenance system:

- [`MAINTENANCE.md`](MAINTENANCE.md) is the canonical safety-critical update, validation, and release protocol.
- [`AGENTS.md`](AGENTS.md) and [`CLAUDE.md`](CLAUDE.md) map coding agents to that protocol.
- [`build.py`](build.py) creates synchronized public distributions.
- [`validate_catalog.py`](validate_catalog.py) enforces schema, provenance, licence, and release checks.
- [Reader tests](maintenance/README.md#checking-the-interactive-reader) check the generated page against the catalogue and exercise the browser controls.
- [`.github/workflows/quality.yml`](.github/workflows/quality.yml) runs the deterministic quality gate on GitHub.

Forks should replace the resource identity, creator, publisher, licence, and provenance metadata with claims they are authorized to make.

## Stewardship and licences

Curated and published by **Michaela Liegertová** ([michaela.liegertova@img.cas.cz](mailto:michaela.liegertova@img.cas.cz)), affiliated with the [Institute of Molecular Genetics of the Czech Academy of Sciences](https://www.img.cas.cz/en/). Dedicated to the [ELIXIR-CZ](https://www.elixir-czech.cz/) community.

IMG affiliation and the ELIXIR-CZ dedication provide context; they do not imply institutional publication authority or endorsement.

Catalog data, metadata, and original documentation are licensed under [CC BY 4.0](LICENSE-CONTENT.md). Maintenance and build software are licensed under the [MIT License](LICENSE-CODE). Vendor materials, software, services, logos, and trademarks retain their own terms.

See [`CHANGELOG.md`](CHANGELOG.md) for version history.
