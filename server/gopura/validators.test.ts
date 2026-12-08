/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { describe, it, expect } from "vitest";
import {
  gstinChecksum,
  isValidGstin,
  validateGstin,
  validatePan,
  ifscSchema,
  pincodeSchema,
  redact,
} from "../../shared/validators";
import { CATALOG, runAdapter } from "../../shared/catalog";
describe("identifier fixture and invariant coverage", () => {
  it("accepts valid GSTIN checksum and rejects every changed checksum character", () => {
    const prefix = "29ABCDE1234F1Z";
    const correct = gstinChecksum(prefix);
    expect(correct).toBe("W");
    expect(isValidGstin(prefix + correct)).toBe(true);
    for (const c of "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ")
      if (c !== correct) expect(isValidGstin(prefix + c)).toBe(false);
  });
  it("accepts valid state-code checksummed identifiers and normalizes whitespace/case", () => {
    for (const state of [
      "01",
      "07",
      "19",
      "27",
      "29",
      "36",
      "38",
      "97",
      "99",
    ]) {
      const first = state + "ABCDE1234F1Z";
      const full = first + gstinChecksum(first);
      expect(validateGstin(" " + full.toLowerCase() + " ").valid).toBe(true);
    }
  });
  it("rejects unknown states, malformed entity digits, punctuation and lengths", () => {
    for (const x of [
      "00ABCDE1234F1ZW",
      "55ABCDE1234F1ZW",
      "29ABCDE1234F0ZW",
      "29ABCDE1234F1YW",
      "29ABCDE1234F1Z",
      "29ABCDE1234F1ZWW",
      "29ABCDE!234F1ZW",
    ])
      expect(isValidGstin(x)).toBe(false);
  });
  it("validates PAN shape and known holder types", () => {
    expect(validatePan("aaapa1234a").holderType).toBe("Individual");
    expect(validatePan("aaaca1234a").holderType).toBe("Company");
    for (const x of ["123PA1234A", "AAAPA123A", "AAAPA12345A", "AAAPA!234A"])
      expect(validatePan(x).valid).toBe(false);
  });
  it("checks IFSC and pincode shapes without pretending unknown identifiers are directory matches", () => {
    for (const x of ["HDFC0001234", "SBIN0000001", "hdfc0001234"])
      expect(ifscSchema.safeParse(x).success).toBe(true);
    for (const x of ["HDFC1001234", "12340001234", "HDFC000123"])
      expect(ifscSchema.safeParse(x).success).toBe(false);
    for (const x of ["560001", "400001", "110001"])
      expect(pincodeSchema.safeParse(x).success).toBe(true);
    for (const x of ["000001", "56000", "5600011", "56A001"])
      expect(pincodeSchema.safeParse(x).success).toBe(false);
  });
  it("redacts nested credentials and personal identifier fixtures without mutating the input", () => {
    const input = {
      token: "fixture-token",
      nested: [
        {
          password: "fixture-password",
          pan: "ABCDE1234F",
          email: "one@example.com",
          phone: "+918861241984",
          account: "123456789012345",
        },
      ],
    };
    const result = redact(input);
    const text = JSON.stringify(result.value);
    for (const secret of [
      "fixture-token",
      "fixture-password",
      "ABCDE1234F",
      "one@example.com",
      "+918861241984",
      "123456789012345",
    ])
      expect(text).not.toContain(secret);
    expect(input.token).toBe("fixture-token");
  });
  it("all canonical examples conform to their declared input schemas", () => {
    for (const t of CATALOG)
      expect(t.input.safeParse(t.example).success, t.name).toBe(true);
  });
  it("sample IFSC records use verified bank branches, not fictional Bengaluru locations", () => {
    const h = runAdapter(CATALOG.find(t => t.name === "ifsc_lookup")!, {
      ifsc: "HDFC0001234",
    });
    expect(h).toMatchObject({ branch: "PARK STREET", micr: "302240007" });
    const s = runAdapter(CATALOG.find(t => t.name === "ifsc_lookup")!, {
      ifsc: "SBIN0000001",
    });
    expect(s).toMatchObject({ branch: "KOLKATA MAIN", micr: "700002021" });
  });
});
