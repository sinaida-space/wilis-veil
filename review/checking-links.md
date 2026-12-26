# Checking citations and links

Run these commands from the repository root with Python 3 and Node.js. They use the standard libraries. On a fresh checkout, run `node tools/build.mjs` first to create the citation exports.

| Command | What it does |
| --- | --- |
| `python3 tools/audit-links.py` | Check the bibliography, identifiers and snapshot offline. |
| `python3 tools/audit-links.py --report` | List each reading and other DOI citations with the saved access result. |
| `python3 tools/audit-links.py --refresh` | Update the CSV inventory offline while retaining earlier evidence. |
| `python3 tools/audit-links.py --live reading-andre-acquier-1974` | Check a single publication and its DOI registration. |
| `python3 tools/audit-links.py --live` | Check all eligible publications. Allow several minutes. |

## After editing

1. Edit [the library](../data/library.json) and run `node tools/build.mjs` if a reading changed. The audit runs the builder in check mode to compare the [reading guide](../data/templates/sources.html#reading-by-topic), RIS, BibTeX and CSL JSON and validate IDs and ISBN checksums. It compares each DOI with the linked identifier and each saved registration with the cited DOI.
2. Run the offline audit. [The inventory](../tools/list-links.mjs) covers external URLs in root HTML, script literals and the rights register. It preserves fragments and lists every file using each address. Continue to run `node tools/check.mjs` for local pages and anchors.
3. If URLs or file locations changed, run `--refresh` and inspect `git diff -- review/link-audit.csv`. This is the only mode that writes. It updates **Files** for exact URL matches, drops retired addresses and marks additions **Needs review** with empty evidence. Even a changed fragment gets a fresh row.
4. Review new rows individually. Replace **Needs review** with the finding, record the three-digit HTTP status or `Connection failed`, and cite the supporting catalogue, registry or other evidence. Date new observations in the observation field. Run the offline audit again.

The [snapshot](link-audit.csv) began with the [24 December 2026 review](research-and-journeys.md#what-the-external-checks-establish). Refreshing locations leaves the dates and conclusions of prior checks unchanged. A row awaiting review stays visible in the report. Missing or duplicate rows, stale file lists, incomplete observations and conflicting identifiers fail the offline check.

## Audit of 24 December 2026

The expanded site has 524 inventoried addresses. Each has a record in the [snapshot](link-audit.csv). The offline audit confirms that the sites listed in the snapshot match the links in the guide and that the exports describe the same 131 works as the reading list.

A separate live publication run found 68 registered DOIs across the catalogue and other references, including 66 Crossref and two DataCite records. This tests identifiers and publication metadata. It cannot certify an interpretation of a source.

Of 152 publication targets, 95 returned HTTP 200 to a header request, 36 returned other status codes, 20 were inconclusive and one score was excluded. The latter two groups include cases where the host timed out or a redirect was outside the destinations the checker visits. Both 404 header responses were checked again by opening the article pages on 24 December. [Venuso](https://www.torrossa.com/de/resources/an/2934500) and [Šabasevičius](https://www.lituanistika.lt/content/1692) each returned the correct bibliographic record. The original snapshot observations remain available for comparison.

## Reading the live report

[References](../.github/workflows/references.yml) runs offline on pushes and pull requests. The monthly run and **Run workflow** also put a dated live report in the Actions summary. Live observations are advisory. Review changes alongside the old evidence before updating the snapshot.

Only primary publication links in the library and other DOI links on Sources are eligible. The checker sends HTTPS `HEAD` requests, follows up to five redirects and skips scores and known media destinations. It reads no publication bodies. Only Crossref and, after a 404, DataCite receive `GET` requests for bounded JSON metadata. The returned DOI must match. Compare the returned title with the work cited.

Requests run one at a time, at least a second apart, with a ten-second socket timeout. A 429 or `Retry-After` pauses that host for the rest of the run. A 403, 405, timeout or missing registry entry needs investigation. A 200 can be a login screen. Registration alone says nothing about full-text access, a particular page or fragment, or support for a claim.
