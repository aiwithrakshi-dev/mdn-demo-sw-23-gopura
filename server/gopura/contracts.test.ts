/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import { describe, expect, it } from "vitest";
import {
  CATALOG,
  CATALOG_BY_NAME,
  validateToolInput,
} from "../../shared/catalog";
import {
  validateGstin,
  validatePan,
  pincodeSchema,
  ifscSchema,
  redact,
} from "../../shared/validators";
describe("Gopura shared backend contracts", () => {
  it("enumerates the 30 tools in the ten specification connectors", () =>
    expect(CATALOG).toHaveLength(30));
  it("validates representative Indian identifiers", () => {
    expect(validateGstin("29ABCDE1234F1ZW").valid).toBe(true);
    expect(validateGstin("29ABCDE1234F1Z5").valid).toBe(false);
    expect(validatePan("ABCDE1234F").valid).toBe(true);
    expect(pincodeSchema.safeParse("560001").success).toBe(true);
    expect(ifscSchema.safeParse("HDFC0001234").success).toBe(true);
  });
  it("rejects malformed tool input and redacts personal data", () => {
    const tool = CATALOG_BY_NAME.get("pincode_lookup")!;
    expect(validateToolInput(tool, { pincode: "bad" }).success).toBe(false);
    const result = redact({ pan: "ABCDE1234F", email: "person@example.com" });
    expect(JSON.stringify(result.value)).not.toContain("ABCDE1234F");
    expect(result.rules).toEqual(expect.arrayContaining(["pan", "email"]));
  });
});
