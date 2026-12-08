# Bundled open-data datasets

This project bundles two normalized, local-only directory datasets generated from the supplied source archives. The normalized files are gzip-compressed JSON envelopes; the application runtime reads them from `process.cwd()/datasets/normalized` and performs no network requests, database writes, or secret/API-key access for these tools.

## Sources and generated files

| Dataset | Generated file | Source archive | Version/date | License and attribution | Source SHA-256 | Records |
| --- | --- | --- | --- | --- | --- | ---: |
| Pincode/place | `datasets/normalized/pincodes.json.gz` | `datasets/source/IN.zip`, GeoNames `IN.txt` | 2026-11-20 | CC BY 4.0; attribution to GeoNames, <https://www.geonames.org/> | `aba3c8133193a8e5a988edbc901753796a7dc632c79810e9e113f159ece8c133` | 155,570 |
| IFSC branch | `datasets/normalized/ifsc.json.gz` | `datasets/source/ifsc-v2.0.62.tar.gz`, all `by-bank/*.json` members | v2.0.62; RBI update 2026-08-15 | Dataset public domain; source code MIT, per Razorpay IFSC, <https://github.com/razorpay/ifsc#license> | `90c10afab97341ce5c6def9266720d169b3b8cea87db5acab570be71e0cee679` | 183,214 |

The source URLs are references for provenance, not runtime dependencies. The checked-in archives are the inputs used for the generated files. The generated envelopes retain `source`, `sourceUrl`, `licence`, `version`, `date`, `sourceSHA256`, `count`, and a `coverage` object. `coverage.marker` is `full-source-archive` and `sourceArchiveComplete` is true, meaning all records in the supplied archive members were normalized. This does **not** claim that GeoNames is a current official national postal directory, that every live bank branch is available, or that any record establishes delivery status.

## Reproducible import

From the repository root:

```bash
python3 scripts/import-open-data.py
```

The importer:

1. hashes each source archive with SHA-256;
2. validates archive member names before reading them (absolute paths, `..` traversal, backslashes, and ZIP/TAR links are rejected);
3. streams `IN.txt` directly from the ZIP and reads `by-bank/*.json` directly from the TAR without extracting files;
4. validates field counts, country codes, six-digit Indian pincodes, IFSC keys, and duplicate IFSC codes;
5. sorts normalized records and writes stable JSON with gzip `mtime=0`, so the output is reproducible for identical inputs.

The pincode normalization preserves GeoNames place, state, district, community, coordinates, and accuracy fields. It intentionally sets no delivery status. The IFSC normalization preserves branch identity, MICR, contact/location fields, and the source service flags (`NEFT`, `RTGS`, `IMPS`, and `UPI`).

## Runtime adapter

`server/gopura/openData.ts` preloads both gzip files at module initialization. `runOpenData(toolName, input)` is synchronous and local-only for:

- `pincode_lookup`
- `pincode_search_place`
- `pincode_check_address`
- `ifsc_lookup`
- `ifsc_search_branches`
- `ifsc_validate`

Searches are textual, relevance-ordered, deterministic, and capped at 100 records. Unknown lookups return explicit `found: false`/null fields, and no-match searches return `matches: []`; they do not fall back to a fabricated record. Address checking is only a textual comparison against source place/district/state/community fields and is not street, residence, or delivery verification. The adapter returns `null` for tools outside this six-tool boundary.

The focused tests in `server/gopura/openData.test.ts` cover the HDFC `HDFC0001234` / PARK STREET / MICR `302240007` record, SBI `SBIN0000001` / KOLKATA MAIN / MICR `700002021`, the real GeoNames 560001 Mahatma Gandhi Road row, the `MG Road` textual check, bounded searches, provenance, and unknown non-fabrication. The parent integrated this module into the gateway execution pipeline; see DATASET_INTEGRATION.md for the runtime and managed-storage integration scope.

## Other bundled samples

The HSN/SAC data remains the existing **two-row sample only**. It is not expanded or represented as a complete HSN dataset by this work. GST and PAN validation remain rule-based implementations. No source, completeness, tax-rate, bank endorsement, or delivery-status claim should be inferred beyond the fields and coverage notes returned by the relevant adapter.
