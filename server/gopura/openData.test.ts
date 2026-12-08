/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { describe, expect, it } from "vitest";
import { openDataDatasetInfo, runOpenData } from "./openData";

describe("bundled open-data runtime adapter", () => {
  it("looks up the requested HDFC branch and MICR from the normalized release", () => {
    const result = runOpenData("ifsc_lookup", { ifsc: "HDFC0001234" });
    expect(result).toMatchObject({
      found: true,
      ifsc: "HDFC0001234",
      bank: "HDFC Bank",
      branch: "PARK STREET",
      city: "JAIPUR",
      micr: "302240007",
    });
  });

  it("looks up the requested SBI branch and MICR from the normalized release", () => {
    const result = runOpenData("ifsc_lookup", { ifsc: "SBIN0000001" });
    expect(result).toMatchObject({
      found: true,
      ifsc: "SBIN0000001",
      bank: "State Bank of India",
      branch: "KOLKATA MAIN",
      city: "KOLKATA",
      micr: "700002021",
    });
  });

  it("returns the real GeoNames 560001 MG Road row and no invented delivery status", () => {
    const lookup = runOpenData("pincode_lookup", { pincode: "560001" });
    expect(lookup).toMatchObject({
      found: true,
      pincode: "560001",
      state: "Karnataka",
      deliveryStatus: null,
    });
    expect(lookup?.postOffices).toContain("Mahatma Gandhi Road");

    const address = runOpenData("pincode_check_address", {
      pincode: "560001",
      address: "MG Road",
    });
    expect(address).toMatchObject({ known: true, match: true });
    expect(address?.matchedPlaces).toContain("Mahatma Gandhi Road");
  });

  it("does not fabricate an unknown lookup or validation result", () => {
    expect(runOpenData("pincode_lookup", { pincode: "999999" })).toMatchObject({
      found: false,
      state: null,
      district: null,
      postOffices: [],
      records: [],
    });
    expect(runOpenData("ifsc_lookup", { ifsc: "ZZZZ0000000" })).toMatchObject({
      found: false,
      bank: null,
      branch: null,
      micr: null,
    });
    expect(runOpenData("ifsc_validate", { ifsc: "HDFC0009999" })).toMatchObject(
      { formatValid: true, known: false }
    );
    expect(
      runOpenData("ifsc_search_branches", { query: "not a real bank branch" })
    ).toMatchObject({ matches: [] });
  });

  it("keeps textual searches bounded and deterministic", () => {
    const result = runOpenData("ifsc_search_branches", {
      query: "bank",
      limit: 1000,
    });
    expect(Array.isArray(result?.matches)).toBe(true);
    expect((result?.matches as unknown[]).length).toBeLessThanOrEqual(100);
    expect(
      (result?.matches as Array<Record<string, unknown>>)[0]
    ).toHaveProperty("ifsc");
  });

  it("exposes full-source coverage markers and source hashes", () => {
    expect(openDataDatasetInfo.pincode).toMatchObject({
      count: 155570,
      sourceSHA256:
        "aba3c8133193a8e5a988edbc901753796a7dc632c79810e9e113f159ece8c133",
      coverage: {
        marker: "full-source-archive",
        sourceArchiveComplete: true,
        nationalCompleteness: "not claimed",
      },
    });
    expect(openDataDatasetInfo.ifsc).toMatchObject({
      count: 183214,
      sourceSHA256:
        "90c10afab97341ce5c6def9266720d169b3b8cea87db5acab570be71e0cee679",
      coverage: {
        marker: "full-source-archive",
        sourceArchiveComplete: true,
        nationalCompleteness: "not claimed",
      },
    });
  });

  it("returns null for a tool outside the open-data adapter boundary", () => {
    expect(runOpenData("hsn_search", { query: "software" })).toBeNull();
  });
});
