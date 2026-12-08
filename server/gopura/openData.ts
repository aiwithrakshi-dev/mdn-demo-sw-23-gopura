/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import path from "node:path";

type PincodeRecord = {
  pincode: string;
  place: string | null;
  state: string | null;
  stateCode: string | null;
  district: string | null;
  districtCode: string | null;
  community: string | null;
  communityCode: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
};

type IfscRecord = {
  ifsc: string;
  bank: string | null;
  micr: string | null;
  branch: string | null;
  address: string | null;
  state: string | null;
  city: string | null;
  centre: string | null;
  district: string | null;
  contact: string | null;
  swift: string | null;
  iso3166: string | null;
  services: { NEFT: boolean; RTGS: boolean; IMPS: boolean; UPI: boolean };
};

type DatasetEnvelope<T> = {
  dataset: string;
  source: string;
  sourceUrl: string;
  licence: string;
  version: string;
  date: string;
  coverageNote: string;
  sourceSHA256: string;
  count: number;
  coverage: {
    marker: "full-source-archive";
    sourceArchiveComplete: boolean;
    sourceRecordCount: number;
    nationalCompleteness: "not claimed";
    [key: string]: unknown;
  };
  records: T[];
};

export type OpenDataResult = Record<string, unknown>;

const DATASET_DIR = path.join(process.cwd(), "datasets", "normalized");
const PINCODE_FILE = path.join(DATASET_DIR, "pincodes.json.gz");
const IFSC_FILE = path.join(DATASET_DIR, "ifsc.json.gz");

function loadDataset<T>(file: string): DatasetEnvelope<T> {
  const json = gunzipSync(readFileSync(file)).toString("utf8");
  const value = JSON.parse(json) as DatasetEnvelope<T>;
  if (
    !value ||
    !Array.isArray(value.records) ||
    value.coverage?.marker !== "full-source-archive"
  ) {
    throw new Error(`Invalid normalized open-data dataset: ${file}`);
  }
  return value;
}

// These are intentionally loaded at module initialization: runtime calls do not perform I/O or network access.
const PINCODES = loadDataset<PincodeRecord>(PINCODE_FILE);
const IFSC = loadDataset<IfscRecord>(IFSC_FILE);
const PINCODES_BY_CODE = new Map<string, PincodeRecord[]>();
const IFSC_BY_CODE = new Map<string, IfscRecord>();
for (const record of PINCODES.records) {
  const rows = PINCODES_BY_CODE.get(record.pincode) ?? [];
  rows.push(record);
  PINCODES_BY_CODE.set(record.pincode, rows);
}
for (const record of IFSC.records) IFSC_BY_CODE.set(record.ifsc, record);

const MAX_SEARCH_RESULTS = 100;
const SEARCH_DEFAULT_LIMIT = 20;
const fold = (value: unknown) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("en-IN")
    .trim();
const terms = (value: unknown) => fold(value).split(/\s+/).filter(Boolean);
const unique = <T>(values: T[]) => [...new Set(values)];
const limitFrom = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.min(MAX_SEARCH_RESULTS, Math.floor(parsed))
    : SEARCH_DEFAULT_LIMIT;
};

function provenance<T>(dataset: DatasetEnvelope<T>) {
  return {
    source: dataset.source,
    sourceUrl: dataset.sourceUrl,
    licence: dataset.licence,
    version: dataset.version,
    date: dataset.date,
    count: dataset.count,
    sourceSHA256: dataset.sourceSHA256,
    sampleDataset: false,
    coverage: dataset.coverage,
    coverageNote: dataset.coverageNote,
  };
}

function pincodeRow(row: PincodeRecord) {
  return {
    pincode: row.pincode,
    place: row.place,
    state: row.state,
    stateCode: row.stateCode,
    district: row.district,
    districtCode: row.districtCode,
    community: row.community,
    communityCode: row.communityCode,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
  };
}

function pincodeText(row: PincodeRecord) {
  return [row.pincode, row.place, row.state, row.district, row.community]
    .filter(Boolean)
    .join(" ");
}

function relevance(textFields: string[], query: unknown) {
  const queryText = fold(query);
  const queryTerms = terms(query);
  if (!queryTerms.length) return -1;
  const foldedFields = textFields.map(fold);
  const haystack = foldedFields.join(" ");
  if (!queryTerms.every(term => haystack.includes(term))) return -1;
  let score = 0;
  for (const field of foldedFields) {
    if (field === queryText) score += 100;
    else if (field.startsWith(queryText)) score += 50;
    else if (field.includes(queryText)) score += 20;
  }
  score += queryTerms.reduce(
    (sum, term) => sum + (haystack.startsWith(term) ? 5 : 1),
    0
  );
  return score;
}

function pincodeLookup(input: Record<string, unknown>): OpenDataResult {
  const pincode = String(input.pincode ?? "").trim();
  const rows = PINCODES_BY_CODE.get(pincode) ?? [];
  const first = rows[0];
  return {
    ...provenance(PINCODES),
    pincode,
    found: rows.length > 0,
    // GeoNames does not publish delivery status; null is deliberate, not an inference.
    deliveryStatus: null,
    postOffices: rows
      .map(row => row.place)
      .filter((value): value is string => Boolean(value)),
    districts: unique(
      rows
        .map(row => row.district)
        .filter((value): value is string => Boolean(value))
    ),
    state: first?.state ?? null,
    stateCode: first?.stateCode ?? null,
    district: first?.district ?? null,
    records: rows.map(pincodeRow),
  };
}

function pincodeSearch(input: Record<string, unknown>): OpenDataResult {
  const query = String(input.place ?? "").trim();
  const matches = PINCODES.records
    .map(row => ({
      row,
      score: relevance(
        [
          row.place ?? "",
          row.district ?? "",
          row.state ?? "",
          row.community ?? "",
          row.pincode,
        ],
        query
      ),
    }))
    .filter(item => item.score >= 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.row.pincode.localeCompare(b.row.pincode) ||
        (a.row.place ?? "").localeCompare(b.row.place ?? "")
    )
    .slice(0, limitFrom(input.limit))
    .map(item => pincodeRow(item.row));
  return { ...provenance(PINCODES), place: query, matches };
}

// The abbreviation is only used for the common source-backed place name "Mahatma Gandhi Road".
const ADDRESS_ALIASES: Record<string, string> = { mg: "mahatma gandhi" };
function addressMatches(rows: PincodeRecord[], address: string) {
  const addressTerms = terms(address);
  return rows.filter(row => {
    const haystack = fold(pincodeText(row));
    return addressTerms.every(
      term =>
        haystack.includes(term) ||
        (ADDRESS_ALIASES[term]
          ? haystack.includes(ADDRESS_ALIASES[term])
          : false)
    );
  });
}

function pincodeCheckAddress(input: Record<string, unknown>): OpenDataResult {
  const pincode = String(input.pincode ?? "").trim();
  const address = String(input.address ?? "").trim();
  const rows = PINCODES_BY_CODE.get(pincode) ?? [];
  const matched = addressMatches(rows, address);
  return {
    ...provenance(PINCODES),
    pincode,
    address,
    known: rows.length > 0,
    match: matched.length > 0,
    matchedPlaces: matched
      .map(row => row.place)
      .filter((value): value is string => Boolean(value)),
    matchType:
      "Textual match against GeoNames place, district, state, and community fields; not street, residence, or delivery verification",
  };
}

function ifscResultRow(row: IfscRecord): OpenDataResult {
  return {
    ...row,
    systems: Object.entries(row.services)
      .filter(([, enabled]) => enabled)
      .map(([name]) => name),
  };
}

function ifscLookup(input: Record<string, unknown>): OpenDataResult {
  const ifsc = String(input.ifsc ?? "")
    .trim()
    .toUpperCase();
  const row = IFSC_BY_CODE.get(ifsc);
  return {
    ...provenance(IFSC),
    found: Boolean(row),
    ...(row
      ? ifscResultRow(row)
      : {
          bank: null,
          micr: null,
          branch: null,
          address: null,
          state: null,
          city: null,
          centre: null,
          district: null,
          contact: null,
          swift: null,
          iso3166: null,
          services: {},
          systems: [],
        }),
    ifsc,
  };
}

function ifscSearch(input: Record<string, unknown>): OpenDataResult {
  const query = String(input.query ?? "").trim();
  const matches = IFSC.records
    .map(row => ({
      row,
      score: relevance(
        [
          row.ifsc,
          row.bank ?? "",
          row.branch ?? "",
          row.address ?? "",
          row.state ?? "",
          row.city ?? "",
          row.centre ?? "",
          row.district ?? "",
          row.micr ?? "",
        ],
        query
      ),
    }))
    .filter(item => item.score >= 0)
    .sort((a, b) => b.score - a.score || a.row.ifsc.localeCompare(b.row.ifsc))
    .slice(0, limitFrom(input.limit))
    .map(item => ifscResultRow(item.row));
  return { ...provenance(IFSC), query, matches };
}

function ifscValidate(input: Record<string, unknown>): OpenDataResult {
  const ifsc = String(input.ifsc ?? "")
    .trim()
    .toUpperCase();
  const formatValid = /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc);
  return {
    ...provenance(IFSC),
    ifsc,
    formatValid,
    known: IFSC_BY_CODE.has(ifsc),
  };
}

/** Synchronous, local-only adapter for the six bundled open-data directory tools. */
export function runOpenData(
  toolName: string,
  input: Record<string, unknown>
): OpenDataResult | null {
  if (toolName === "pincode_lookup") return pincodeLookup(input);
  if (toolName === "pincode_search_place") return pincodeSearch(input);
  if (toolName === "pincode_check_address") return pincodeCheckAddress(input);
  if (toolName === "ifsc_lookup") return ifscLookup(input);
  if (toolName === "ifsc_search_branches") return ifscSearch(input);
  if (toolName === "ifsc_validate") return ifscValidate(input);
  return null;
}

export const openDataDatasetInfo = {
  pincode: provenance(PINCODES),
  ifsc: provenance(IFSC),
};
