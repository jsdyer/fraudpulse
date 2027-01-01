# FraudPulse Canada

A public Canadian fraud and cybercrime explorer for [CoolCode](https://coolcode.ca/), at [coolcode.ca/fraudpulse/](https://coolcode.ca/fraudpulse/). Static HTML, CSS and JavaScript; Python's standard library prepares the official-source snapshots. There are no runtime API keys, database requirements or npm dependencies.

<!-- coolcode:guide -->
Pick a bill to see which counterfeit detections grew fastest. Switch years to compare counts or choose Growth to see how much each count changed relative to its starting point. Open a bill for counts by design. Police seizures before circulation appear separately.

Choose Fraud reports to filter by date, province, category or contact method and compare reports with losses. Follow a recent national summary to older records on the same topic. Police incidents, business surveys and global exploited vulnerabilities each have their own view. Sources explains coverage, limits and changes.
<!-- /coolcode:guide -->

The RCMP coin table counts exhibits submitted for analysis. A zero in the seizure column means no seizure submissions for that denomination reached the lab that year. These coins are separate from the Bank of Canada bill totals. [Why two seizures came within 29 coins of the RCMP count](https://coolcode.ca/field-notes/counterfeit-toonies-29-coins/#submissions).

[Play the bill race](https://coolcode.ca/fraudpulse/#notes=race&view=play) · [See the result](https://coolcode.ca/fraudpulse/#notes=race&view=answer) · [Explore counterfeit bills](https://coolcode.ca/fraudpulse/?view=counterfeit)

## Explore

- **Fraud reports:** daily, weekly and monthly reporting trends; country, province, category and contact-method filters; losses, victims and fraud-category comparisons; calendar patterns and filtered CSV export.
- **Recent CAFC summaries:** full-year 2025 headline reports/losses and the union of its two top-ten lists, plus January–June 2026 headline losses and five highlighted categories. Select a publication, rank categories, follow related historical category links, or export with source dates and value qualifiers.
- **Police cybercrime:** annual counts and published population rates, plus separately labelled preliminary quarterly incidents. Select a geography, offence and measure; do not add parent totals to their component offences or geographic regions.
- **Business cyber security:** incidence, reporting and cost measures by industry and business size. These are weighted survey estimates with quality flags, not individual police reports.
- **Exploited vulnerabilities:** search official CISA KEV entries by CVE, vendor, product and known ransomware use. These are global defensive-security context, not Canadian crime totals.
- **Sources:** original dataset links, coverage periods, download hashes, check dates, limitations and the bounded refresh journal. Related CoolCode tools link to deeper vulnerability analysis and access-to-information exploration.

## Sources and interpretation

The [CAFC reporting dataset](https://open.canada.ca/data/en/dataset/6a09c998-cddb-4a22-beff-4dca67ab892f) contains public records received from January 2021 through September 2025 in the initial snapshot. The portal says Q4 2025 is delayed by a reporting-system changeover. Country defaults to Canada; the underlying extract also contains foreign and unspecified-country reports. A record is a report, not a proven criminal incident or a unique person. Reported victims are not deduplicated people. Values are as reported, include missing/unspecified categories and can be revised. Calendar dates refer to report receipt, not necessarily when fraud occurred. No individual URLs, domains, names or narrative complaints are exposed by this tool.

Newer CAFC summary publications are available even though the detailed CSV is delayed. The [2025 top-ten release](https://antifraudcentre-centreantifraude.ca/features-vedette/2026/02/top-fraud-2025-fraudes-plus-courantes-eng.htm) reports **over** 112,000 reports and **over** $704 million in losses; the [January–June 2026 publication](https://antifraudcentre-centreantifraude.ca/features-vedette/2026/08/fraud-trends-tendances-matiere-fraude-eng.htm) reports **approximately** $351 million in losses. These are national publication summaries, not additional report records. They have no province, daily, age or solicitation dimensions. Selected categories are incomplete, rounded amounts retain their qualifiers, and unpublished values remain null. Do not add these headlines to the CSV, subtract its partial totals to estimate missing months, or calculate growth between a full year and a half year.

Category links are editorial topic associations, not a verified statistical crosswalk: Relationship → Romance, Personal information → Personal Info, Fraud investigator → Bank Investigator, Recovery fraud → Recovery Pitch. Opening one resets to all Canadian detailed records for that category. Original publication labels remain visible. The August article's 2025 reference figures are retained separately: its bank-investigator figure differs from February's fraud-investigator figure, and the publisher does not reconcile the difference. The app does not silently overwrite either edition.

Loss quantiles describe positive recorded loss per report. A zero recorded loss does not establish absence of harm, especially for identity fraud, phishing or losses absorbed elsewhere.

Statistics Canada tables are ingested separately:

| Table | Subject |
| --- | --- |
| [35-10-0002-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3510000201) | Annual police-reported cybercrime, counts and rates |
| [35-10-0153-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3510015301) | Preliminary quarterly police-reported cybercrime |
| [35-10-0001-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3510000101) | Annual police-reported cybercrime by violation |
| [22-10-0076-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210007601) | Business cyber security incidents |
| [22-10-0078-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210007801) | Business reporting of cyber security incidents |
| [22-10-0131-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210013101) | Cyber security prevention and detection spending |
| [22-10-0132-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210013201) | Recovery spending after cyber security incidents |
| [22-10-0001-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210000101) | Business cyber security measures |
| [22-10-0133-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2210013301) | Impacts of cyber incidents on businesses |

Use the exact units and dimensions displayed for each table. Population coverage and reporting practices change. Quarterly police figures are preliminary and are not interchangeable with annual final figures. Published suppression and quality flags are retained; unavailable cells are never converted to zero. Business survey estimates describe the survey's in-scope enterprises (generally 10 or more employees), not all Canadian businesses or all victims. Crime reports, police incidents, victims, percentages and dollars are never added together.

The [CISA Known Exploited Vulnerabilities catalogue](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) provides international vulnerability context. A listing indicates exploitation in the wild; it is not evidence that a particular Canadian organisation was compromised. CISA due dates apply to the relevant US federal directive, not a Canadian legal deadline. A value other than “Known” does not establish absence of ransomware use.

Detailed source and pipeline notes live in [`docs/`](docs/). Government datasets remain subject to their source licences: [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) and the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence). FraudPulse is an independent tool and is not endorsed by the source organisations.

## Refresh and deployment

```sh
python3 scripts/refresh_threats.py
python3 scripts/refresh_data.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
```

`scripts/refresh_data.py --cache-dir /path/to/cache` changes the download cache location. The collector takes the nine statistical tables from their official CSV bundles and their release dates from Statistics Canada’s Web Data Service. Committed snapshots make the ordinary build offline and reproducible. The default `.cache/` directory and generated `dist/` are ignored.

**FraudPulse · Refresh official data** checks the sources each Monday at 13:23 UTC and can also be run manually. This includes re-fetching both reviewed CAFC publication pages, parsing their current values and detecting source revisions. New publications at other URLs require review and addition to `scripts/cafc_summaries.py`; this is not automatic discovery of every new CAFC article. New source content is validated before replacing the previous snapshot; check dates and change summaries are recorded even when published content is unchanged. Failed required-source downloads or validation leave the previous good data in place and fail the job. Diagnostics are attached to the Actions run. After successful validation, the workflow commits the data and explicitly starts the Pages workflow, since commits made with `GITHUB_TOKEN` do not trigger an ordinary push workflow.

**Browser tool · Check and publish** runs model tests, Python tests, an offline build and a Chromium browser check at a project subpath. Pull requests only check and package a preview. Successful `main` builds publish `dist/` through GitHub Pages. Configure the repository's **Settings → Pages → Source** as **GitHub Actions**; do not set a CNAME on this repository. The account site supplies the CoolCode domain.

The CoolCode catalogue registers discovery, search, sitemap, issue reporting, GitHub workflow history and source metadata monitoring. Its six-hour metadata check is separate from this tool's weekly source download. The shared Cloudflare collector must include `fraudpulse` in its accepted tool IDs for aggregate opens and private issue reports.

Public-repository GitHub schedules may be disabled after 60 days without repository activity. Workflow history is the authoritative record of refresh/deployment failures; a source's latest published period can lag well behind a successful download check.

## Privacy

All filters, chart calculations and CSV exports run in the browser against the bundled public snapshots. The tool does not request uploads, store visitor input or send filter selections to an analysis service. A share link includes its visible filter parameters in the URL, so they are shared with anyone receiving that link and with ordinary hosting requests. CoolCode's existing aggregate page-open counter receives the public tool ID; it excludes chart inputs and URL parameters. Source and related-tool links open the respective external sites.

## Development

App source is in `web/`, transformation logic is in `web/model.mjs`, collectors are in `scripts/`, and meaningful validation tests are in `tests/`. `tool.json` is the reviewed catalogue record; `scripts/build.py` fills metadata and shared reporting placeholders without fetching anything. Preserve relative paths so the application works at `/fraudpulse/`.

The browser check is a CI-only test dependency (`tests/browser-requirements.txt`), not an application dependency. It exercises loaded real snapshots, filters, tabs, exports and a mobile viewport. A preview should serve the built `dist/` directory.

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh-data.yml](.github/workflows/refresh-data.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/fraudpulse/actions) with the [published freshness data](https://coolcode.ca/fraudpulse/data/manifest.json).
<!-- /schedule-reliability -->

## Counterfeit notes

The opening race uses the five denomination totals for the designs listed in B4. The build embeds those counts from the same snapshot as the full explorer so the game can start before the larger fraud datasets load. Choose from 37 consecutive year pairs. Both years share a bar scale. Growth divides the later count by the earlier count for each bill. A small starting count can produce a very large multiple. The designs covered can also change. These numbers alone cannot tell you how likely you are to receive a counterfeit.

The first question asks which count more than quadrupled in 2025. Other rounds ask about the largest relative increase or smallest percentage drop. Each round requires five complete pairs, positive starting counts and a unique leader by relative change. Copy link preserves the challenge or the revealed result and selected measure. For example, [compare growth in 2024](https://coolcode.ca/fraudpulse/#notes=race&view=answer&year=2024&measure=ratio). The link by design opens the detailed year and denomination with the annual CSV export.

The [Bank of Canada annual B4 table](https://www.bankofcanada.ca/rates/banking-and-financial-statistics/statistics-on-the-counterfeiting-of-canadian-bank-notes-formerly-b4/) is a separate 1988–2025 snapshot reviewed December 24, 2026. Download [the annual JSON](https://www.bankofcanada.ca/valet/observations/group/b4_annual/json?start_date=1988-01-01) and run `python3 scripts/banknotes.py annual.json`. Check annual coverage, series labels and footnotes before refreshing. Export keeps the publisher’s field names. TOTCFNIC_EXCL_AN counts passed bills and CFNIC_POL_EXCL_AN counts prior seizures. CFNIC_VAL_EXCL_AN is in thousands of dollars. CFNIC_*_TOT_AN_W covers selected designs, so these rows can sum to less than the headline. No source populations are added together. The weekly data refresh does not replace this edition.

## Browser download size

The fraud and business tabs download separate column files only when opened. Each tab keeps its original record order, dictionaries and totals. The complete public JSON keeps its address and is the fallback when streaming decompression or the smaller copy is unavailable. No new service is needed.

Run `python3 scripts/build.py` to regenerate the browser copies. The build compares gzip sizes and warns if an optimized file exceeds 1,400,000 bytes. This is a project performance target. After building, run `node tests/check-downloads.mjs` to compare every decoded field with the original and exercise fallback responses.
