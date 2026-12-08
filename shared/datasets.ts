/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
export const DATASET_VERSIONS = {
  GST: {
    source: "GSTIN format, state-code and base-36 checksum rules",
    sourceUrl: "https://www.gst.gov.in/",
    version: "rules-2026-12-04",
    license: "Validation implementation: MIT; government identifier rules",
    sampleDataset: false,
  },
  PAN: {
    source: "PAN identifier format and holder-type rules",
    sourceUrl: "https://www.incometax.gov.in/",
    version: "rules-2026-12-04",
    license: "Validation implementation: MIT; government identifier rules",
    sampleDataset: false,
  },
  Pincode: {
    source: "GeoNames India postal directory",
    sourceUrl: "https://download.geonames.org/export/zip/IN.zip",
    version: "sample-2026-12-04",
    license: "CC BY 4.0; attribution to GeoNames",
    sampleDataset: true,
  },
  IFSC: {
    source: "Razorpay IFSC; RBI-derived records",
    sourceUrl: "https://github.com/razorpay/ifsc/releases/tag/v2.0.62",
    version: "v2.0.62-sample-2026-12-04",
    license: "Dataset public domain; source code MIT",
    sampleDataset: true,
  },
  HSN: {
    source: "HSN/SAC classification sample",
    sourceUrl: "https://www.cbic.gov.in/",
    version: "sample-2026-12-04",
    license:
      "Classification facts; full source-file redistribution license not verified",
    sampleDataset: true,
  },
} as const;
