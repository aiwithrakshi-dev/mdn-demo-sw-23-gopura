/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import { z } from "zod";
import { DATASET_VERSIONS } from "./datasets";
import { isValidGstin, validateGstin, validatePan } from "./validators";

export type ToolMode = "open_data" | "simulated" | "live";
export type CatalogTool = {
  name: string;
  connector: string;
  description: string;
  mode: ToolMode;
  units: number;
  write: boolean;
  input: z.ZodTypeAny;
  example: Record<string, unknown>;
  output: z.ZodTypeAny;
};
const obj = (shape: z.ZodRawShape) => z.object(shape).strict();
const string = z.string().trim().min(1).max(256);
const tools: CatalogTool[] = [];
function add(
  connector: string,
  name: string,
  description: string,
  input: z.ZodTypeAny,
  example: Record<string, unknown>,
  mode: ToolMode = "simulated",
  units = mode === "open_data" ? 1 : 3,
  write = false
) {
  tools.push({
    connector,
    name,
    description,
    input,
    example,
    mode,
    units: write ? 5 : units,
    write,
    output: z.record(z.string(), z.unknown()),
  });
}
add(
  "GST",
  "gst_validate_gstin",
  "Validate GSTIN format, checksum, state and embedded PAN.",
  obj({ gstin: z.string().regex(/^[0-9A-Za-z]{15}$/) }),
  { gstin: "29ABCDE1234F1ZW" },
  "open_data"
);
add(
  "GST",
  "gst_search_taxpayer",
  "Find a fictional demo taxpayer by GSTIN or name.",
  obj({ query: string }),
  { query: "29ABCDE1234F1Z9" }
);
add(
  "GST",
  "gst_filing_status",
  "Return deterministic demo filing status.",
  obj({ gstin: string, period: z.string().regex(/^\d{2}\d{4}$/) }),
  { gstin: "29ABCDE1234F1Z9", period: "032026" }
);
add(
  "PAN",
  "pan_validate",
  "Validate PAN format and holder type.",
  obj({ pan: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/i) }),
  { pan: "ABCDE1234F" },
  "open_data"
);
add(
  "PAN",
  "pan_verify_name",
  "Return a masked deterministic name match.",
  obj({ pan: string, name: string }),
  { pan: "ABCDE1234F", name: "Demo Person" }
);
add(
  "Pincode",
  "pincode_lookup",
  "Look up post offices, district and state from the downloaded GeoNames postal directory.",
  obj({ pincode: z.string().regex(/^[1-9][0-9]{5}$/) }),
  { pincode: "560001" },
  "open_data"
);
add(
  "Pincode",
  "pincode_search_place",
  "Search sample post offices by place.",
  obj({ place: string }),
  { place: "Bengaluru" },
  "open_data"
);
add(
  "Pincode",
  "pincode_check_address",
  "Check an address against known pincode data.",
  obj({ pincode: z.string().regex(/^[1-9][0-9]{5}$/), address: string }),
  { pincode: "560001", address: "MG Road" },
  "open_data"
);
add(
  "IFSC",
  "ifsc_lookup",
  "Look up a bank branch from the downloaded Razorpay IFSC release.",
  obj({ ifsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/i) }),
  { ifsc: "HDFC0001234" },
  "open_data"
);
add(
  "IFSC",
  "ifsc_search_branches",
  "Search sample bank branches.",
  obj({ query: string }),
  { query: "HDFC Bengaluru" },
  "open_data"
);
add(
  "IFSC",
  "ifsc_validate",
  "Validate IFSC format and whether it is known.",
  obj({ ifsc: string }),
  { ifsc: "HDFC0001234" },
  "open_data"
);
add(
  "HSN",
  "hsn_search",
  "Search the bundled HSN/SAC sample directory without tax rates.",
  obj({ query: string }),
  { query: "software" },
  "open_data"
);
add(
  "HSN",
  "hsn_describe",
  "Describe an HSN/SAC code and chapter.",
  obj({ code: z.string().regex(/^\d{4,8}$/) }),
  { code: "998314" },
  "open_data"
);
add(
  "UPI",
  "upi_create_payment_link",
  "Create a simulated payment link. No money moves.",
  obj({ amount: z.number().positive(), vpa: string, note: string }),
  { amount: 1250, vpa: "demo@upi", note: "Invoice 1001" },
  "simulated",
  3,
  true
);
add(
  "UPI",
  "upi_get_link_status",
  "Get a simulated UPI link status.",
  obj({ linkId: string }),
  { linkId: "upl_demo_1001" }
);
add(
  "UPI",
  "upi_list_links",
  "List simulated UPI links.",
  obj({ limit: z.number().int().min(1).max(100).default(20) }),
  { limit: 20 }
);
add(
  "UPI",
  "upi_cancel_link",
  "Cancel a simulated payment link. No money moves.",
  obj({ linkId: string }),
  { linkId: "upl_demo_1001" },
  "simulated",
  3,
  true
);
add(
  "DigiLocker",
  "digilocker_list_documents",
  "List documents for a consenting end user.",
  obj({ end_user_id: string }),
  { end_user_id: "eu_demo_01" }
);
add(
  "DigiLocker",
  "digilocker_fetch_document",
  "Fetch a simulated document for a consenting end user.",
  obj({ end_user_id: string, document_id: string }),
  { end_user_id: "eu_demo_01", document_id: "pan-card" }
);
add(
  "Tally",
  "tally_list_companies",
  "List companies from the simulated Tally bridge.",
  obj({}),
  {}
);
add(
  "Tally",
  "tally_list_ledgers",
  "List ledgers from the simulated Tally bridge.",
  obj({ company: string }),
  { company: "Navya Retail" }
);
add(
  "Tally",
  "tally_ledger_balance",
  "Read a simulated ledger balance.",
  obj({ company: string, ledger: string }),
  { company: "Navya Retail", ledger: "Sales" }
);
add(
  "Tally",
  "tally_list_vouchers",
  "List simulated vouchers.",
  obj({ company: string, from: z.string(), to: z.string() }),
  { company: "Navya Retail", from: "2026-01-01", to: "2026-01-31" }
);
add(
  "Tally",
  "tally_stock_summary",
  "Read a simulated stock summary.",
  obj({ company: string }),
  { company: "Navya Retail" }
);
add(
  "IndiaMART",
  "indiamart_list_leads",
  "List deterministic simulated IndiaMART leads.",
  obj({ days: z.number().int().min(1).max(90).default(7) }),
  { days: 7 }
);
add(
  "IndiaMART",
  "indiamart_get_lead",
  "Read a deterministic simulated lead.",
  obj({ leadId: string }),
  { leadId: "lead_demo_01" }
);
add(
  "ONDC",
  "ondc_search_catalog",
  "Search the simulated ONDC catalog.",
  obj({ item: string, pincode: z.string().regex(/^[1-9][0-9]{5}$/) }),
  { item: "rice", pincode: "560001" }
);
add(
  "ONDC",
  "ondc_get_item",
  "Read a simulated ONDC item.",
  obj({ itemId: string }),
  { itemId: "ondc_item_01" }
);
add(
  "ONDC",
  "ondc_order_status",
  "Read a simulated order status.",
  obj({ orderId: string }),
  { orderId: "ondc_order_01" }
);
add(
  "ONDC",
  "ondc_lookup_participant",
  "Look up a simulated ONDC participant.",
  obj({ participant: string }),
  { participant: "demo-buyer" }
);
export const CATALOG = tools;
export const CATALOG_BY_NAME = new Map(tools.map(tool => [tool.name, tool]));
export const catalogPublic = () =>
  tools.map(t => ({
    name: t.name,
    connector: t.connector,
    description: t.description,
    mode: t.mode,
    units: t.units,
    write: t.write,
    inputExample: t.example,
    inputSchema: t.input.toJSONSchema?.() ?? {},
  }));
export function validateToolInput(tool: CatalogTool, input: unknown) {
  return tool.input.safeParse(input);
}
export const SAMPLE_OPEN_DATA = {
  gstin: ["29ABCDE1234F1ZQ", "27ABCDE1234F1Z0"],
  pan: ["ABCDE1234F", "PQRSX5678K"],
  pincodes: {
    "560001": {
      postOffices: ["Bengaluru GPO"],
      district: "Bengaluru Urban",
      state: "Karnataka",
      deliveryStatus: "Delivery",
    },
    "400001": {
      postOffices: ["Mumbai GPO"],
      district: "Mumbai",
      state: "Maharashtra",
      deliveryStatus: "Delivery",
    },
  },
  ifsc: {
    HDFC0001234: {
      bank: "HDFC Bank",
      branch: "PARK STREET",
      address: "3 PARK STREET M I ROAD M I ROAD, JAIPUR, RAJASTHAN",
      micr: "302240007",
      systems: ["NEFT", "RTGS", "IMPS"],
    },
    SBIN0000001: {
      bank: "State Bank of India",
      branch: "KOLKATA MAIN",
      address: "SAMRIDDHI BHAWAN, 1 STRAND ROAD, KOLKATA 700 001",
      micr: "700002021",
      systems: ["NEFT", "RTGS", "IMPS"],
    },
  },
  hsn: {
    "998314": {
      description: "Information technology design and development services",
      chapter: "99",
    },
    "847130": {
      description: "Portable automatic data processing machines",
      chapter: "84",
    },
  },
} as const;
const stable = (text: string) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const demoLead = (n: number) => ({
  id: `lead_demo_${String(n).padStart(2, "0")}`,
  company: ["Navya Retail", "Mysuru Foods", "Hubballi Machines"][n % 3],
  city: ["Bengaluru", "Mysuru", "Hubballi"][n % 3],
  intent: ["wholesale enquiry", "repeat purchase", "integration request"][
    n % 3
  ],
  status: ["new", "contacted", "qualified"][n % 3],
});
function runAdapterInternal(tool: CatalogTool, input: Record<string, unknown>) {
  const value = String;
  if (tool.name === "gst_validate_gstin") {
    const gstin = value(input.gstin).toUpperCase();
    const validation = validateGstin(gstin);
    return {
      gstin,
      valid: validation.valid,
      checksumValid: validation.valid && isValidGstin(gstin),
      stateCode: gstin.slice(0, 2),
      embeddedPan: gstin.slice(2, 12),
      source: "Bundled GST state-code table and checksum rules",
    };
  }
  if (tool.name === "gst_search_taxpayer")
    return {
      simulated: true,
      query: value(input.query),
      taxpayer: {
        legalName: "Navya Demo Traders",
        status: "Active",
        type: "Regular",
        registrationDate: "2021-04-01",
      },
      source: "Deterministic demo registry",
    };
  if (tool.name === "gst_filing_status")
    return {
      simulated: true,
      gstin: value(input.gstin).toUpperCase(),
      period: value(input.period),
      status: ["Filed", "Filed late", "Not filed"][
        stable(`${input.gstin}:${input.period}`) % 3
      ],
      gstr1: "Filed",
      gstr3b: "Filed",
    };
  if (tool.name === "pan_validate") {
    const pan = value(input.pan).toUpperCase();
    return {
      ...validatePan(pan),
      pan,
      source: "PAN format rules; no checksum claimed",
    };
  }
  if (tool.name === "pan_verify_name") {
    const pan = value(input.pan).toUpperCase();
    return {
      simulated: true,
      pan: `${pan.slice(0, 3)}••••${pan.slice(-1)}`,
      nameMatch: stable(value(input.name).toLowerCase()) % 2 === 0,
      holderName: "D•••• P••••",
    };
  }
  if (tool.name === "pincode_lookup")
    return {
      pincode: value(input.pincode),
      ...(SAMPLE_OPEN_DATA.pincodes[
        value(input.pincode) as keyof typeof SAMPLE_OPEN_DATA.pincodes
      ] ?? {
        postOffices: [],
        district: null,
        state: null,
        deliveryStatus: null,
      }),
      source: "India Post sample directory",
      sampleDataset: true,
    };
  if (tool.name === "pincode_search_place") {
    const q = value(input.place).toLowerCase();
    return {
      place: value(input.place),
      matches: Object.entries(SAMPLE_OPEN_DATA.pincodes)
        .filter(
          ([, x]) =>
            x.postOffices.join(" ").toLowerCase().includes(q) ||
            x.state.toLowerCase().includes(q)
        )
        .map(([pincode, x]) => ({ pincode, ...x })),
      source: "India Post sample directory",
      sampleDataset: true,
    };
  }
  if (tool.name === "pincode_check_address")
    return {
      pincode: value(input.pincode),
      address: value(input.address),
      known:
        !!SAMPLE_OPEN_DATA.pincodes[
          value(input.pincode) as keyof typeof SAMPLE_OPEN_DATA.pincodes
        ],
      match:
        !!SAMPLE_OPEN_DATA.pincodes[
          value(input.pincode) as keyof typeof SAMPLE_OPEN_DATA.pincodes
        ] &&
        [
          SAMPLE_OPEN_DATA.pincodes[
            value(input.pincode) as keyof typeof SAMPLE_OPEN_DATA.pincodes
          ]?.district,
          SAMPLE_OPEN_DATA.pincodes[
            value(input.pincode) as keyof typeof SAMPLE_OPEN_DATA.pincodes
          ]?.state,
        ]
          .filter(Boolean)
          .some(x =>
            value(input.address).toLowerCase().includes(String(x).toLowerCase())
          ),
      matchType:
        "Sample locality text match, not street or delivery verification",
      source: "India Post sample directory",
    };
  if (tool.name === "ifsc_lookup")
    return {
      ifsc: value(input.ifsc).toUpperCase(),
      ...(SAMPLE_OPEN_DATA.ifsc[
        value(input.ifsc).toUpperCase() as keyof typeof SAMPLE_OPEN_DATA.ifsc
      ] ?? {
        bank: null,
        branch: null,
        address: null,
        micr: null,
        systems: [],
      }),
      source: "RBI-derived sample directory",
      sampleDataset: true,
    };
  if (tool.name === "ifsc_search_branches") {
    const q = value(input.query).toLowerCase();
    return {
      query: value(input.query),
      matches: Object.entries(SAMPLE_OPEN_DATA.ifsc)
        .filter(([code, x]) =>
          `${code} ${x.bank} ${x.branch}`.toLowerCase().includes(q)
        )
        .map(([ifsc, x]) => ({ ifsc, ...x })),
      source: "RBI-derived sample directory",
      sampleDataset: true,
    };
  }
  if (tool.name === "ifsc_validate") {
    const ifsc = value(input.ifsc).toUpperCase();
    return {
      ifsc,
      formatValid: /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc),
      known: ifsc in SAMPLE_OPEN_DATA.ifsc,
      source: "RBI-derived sample directory",
    };
  }
  if (tool.name === "hsn_search") {
    const q = value(input.query).toLowerCase();
    return {
      query: value(input.query),
      matches: Object.entries(SAMPLE_OPEN_DATA.hsn)
        .filter(([code, x]) =>
          `${code} ${x.description}`.toLowerCase().includes(q)
        )
        .map(([code, x]) => ({ code, ...x })),
      source: "Bundled HSN/SAC sample directory",
      taxRatesIncluded: false,
    };
  }
  if (tool.name === "hsn_describe")
    return {
      code: value(input.code),
      ...(SAMPLE_OPEN_DATA.hsn[
        value(input.code) as keyof typeof SAMPLE_OPEN_DATA.hsn
      ] ?? { description: "No sample match", chapter: null }),
      source: "Bundled HSN/SAC sample directory",
      taxRatesIncluded: false,
    };
  if (tool.name.startsWith("upi"))
    return {
      simulated: true,
      message: "No money moves; this is a simulated payment link.",
      linkId: value(
        input.linkId ?? `upl_demo_${stable(JSON.stringify(input)) % 10000}`
      ),
      status: tool.name.includes("cancel")
        ? "cancelled"
        : tool.name.includes("status")
          ? "pending"
          : tool.name.includes("list")
            ? "listed"
            : "created",
      amount: input.amount ?? null,
    };
  if (tool.name === "digilocker_list_documents")
    return {
      simulated: true,
      endUserId: input.end_user_id,
      documents: [
        { id: "pan-card", name: "PAN card", status: "consented" },
        { id: "driving-licence", name: "Driving licence", status: "consented" },
        {
          id: "vehicle-registration",
          name: "Vehicle registration",
          status: "consented",
        },
        {
          id: "class-12-marksheet",
          name: "Class 12 marksheet",
          status: "consented",
        },
      ],
    };
  if (tool.name === "digilocker_fetch_document")
    return {
      simulated: true,
      endUserId: input.end_user_id,
      documentId: input.document_id,
      document: {
        type: input.document_id,
        status: "verified",
        content: "[simulated document content redacted]",
      },
    };
  if (tool.name === "tally_list_companies")
    return {
      simulated: true,
      source: "Tally bridge demo",
      companies: [
        { name: "Navya Retail", booksFrom: "2022-04-01", currency: "INR" },
        { name: "Mysuru Foods", booksFrom: "2023-04-01", currency: "INR" },
      ],
    };
  if (tool.name === "tally_list_ledgers")
    return {
      simulated: true,
      company: input.company,
      ledgers: [
        "Sales",
        "Purchase",
        "Cash",
        "Bank - HDFC",
        "Trade Receivables",
        "Trade Payables",
      ],
    };
  if (tool.name === "tally_ledger_balance")
    return {
      simulated: true,
      company: input.company,
      ledger: input.ledger,
      period: "current financial year",
      debit: 125000,
      credit: 98500,
      balance: 26500,
      currency: "INR",
    };
  if (tool.name === "tally_list_vouchers")
    return {
      simulated: true,
      company: input.company,
      from: input.from,
      to: input.to,
      vouchers: [
        { number: "JV-1001", type: "Journal", amount: 12500 },
        { number: "SI-1002", type: "Sales", amount: 48000 },
      ],
    };
  if (tool.name === "tally_stock_summary")
    return {
      simulated: true,
      company: input.company,
      items: [
        { sku: "RICE-25", name: "Demo rice 25kg", quantity: 42, unit: "bags" },
        {
          sku: "OIL-1",
          name: "Demo cooking oil",
          quantity: 118,
          unit: "units",
        },
      ],
    };
  if (tool.name === "indiamart_list_leads")
    return {
      simulated: true,
      days: Number(input.days),
      leads: Array.from({ length: Math.min(Number(input.days), 5) }, (_, i) =>
        demoLead(i + 1)
      ),
    };
  if (tool.name === "indiamart_get_lead")
    return {
      simulated: true,
      lead: demoLead((stable(value(input.leadId)) % 10) + 1),
    };
  if (tool.name === "ondc_search_catalog")
    return {
      simulated: true,
      item: input.item,
      pincode: input.pincode,
      items: [
        {
          id: "ondc_item_01",
          name: "Demo basmati rice 5kg",
          price: 640,
          seller: "Navya Foods",
          fulfilment: "same day",
        },
        {
          id: "ondc_item_02",
          name: "Demo red rice 5kg",
          price: 590,
          seller: "Mysuru Organics",
          fulfilment: "next day",
        },
      ],
    };
  if (tool.name === "ondc_get_item")
    return {
      simulated: true,
      item: {
        id: input.itemId,
        name: "Demo basmati rice 5kg",
        price: 640,
        currency: "INR",
        available: true,
        seller: "Navya Foods",
      },
    };
  if (tool.name === "ondc_order_status")
    return {
      simulated: true,
      orderId: input.orderId,
      status: ["Accepted", "Packed", "In transit", "Delivered"][
        stable(value(input.orderId)) % 4
      ],
      updatedAt: "stable-demo",
    };
  if (tool.name === "ondc_lookup_participant")
    return {
      simulated: true,
      participant: input.participant,
      participantType: "buyer-app",
      network: "ONDC demo network",
      status: "active",
    };
  return {
    simulated: true,
    tool: tool.name,
    input,
    result: `Deterministic demo response for ${tool.name}`,
    generatedAt: "stable-demo",
  };
}

export function runAdapter(tool: CatalogTool, input: Record<string, unknown>) {
  const result = runAdapterInternal(tool, input);
  const provenance =
    DATASET_VERSIONS[tool.connector as keyof typeof DATASET_VERSIONS];
  return tool.mode === "open_data" && provenance
    ? { ...result, ...provenance }
    : result;
}
