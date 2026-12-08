/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import { z } from "zod";

const GST_STATE_CODES = new Set([
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
  "13",
  "14",
  "15",
  "16",
  "17",
  "18",
  "19",
  "20",
  "21",
  "22",
  "23",
  "24",
  "25",
  "26",
  "27",
  "28",
  "29",
  "30",
  "31",
  "32",
  "33",
  "34",
  "35",
  "36",
  "37",
  "38",
  "97",
  "99",
]);
const GST_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** GSTIN check character from the first fourteen characters (base-36 alternating weights). */
export function gstinChecksum(first14: string): string {
  const value = first14.toUpperCase();
  let sum = 0;
  for (let i = 0; i < value.length; i += 1) {
    const n = GST_ALPHABET.indexOf(value[i]);
    if (n < 0) return "";
    const product = n * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return GST_ALPHABET[(36 - (sum % 36)) % 36];
}

export function isValidGstin(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin))
    return false;
  if (!GST_STATE_CODES.has(gstin.slice(0, 2))) return false;
  return gstin[14] === gstinChecksum(gstin.slice(0, 14));
}

export const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .refine(isValidGstin, "Invalid GSTIN format or checksum");
export const panSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{5}[0-9]{4}[A-Z]$/, "Invalid PAN format");
export const ifscSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format");
export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Invalid pincode");

export function validateGstin(value: string) {
  const normalized = value.trim().toUpperCase();
  const result = gstinSchema.safeParse(normalized);
  return {
    valid: result.success,
    normalized,
    reason: result.success ? undefined : result.error.issues[0]?.message,
  };
}

export function validatePan(value: string) {
  const normalized = value.trim().toUpperCase();
  const result = panSchema.safeParse(normalized);
  const holder = result.success
    ? ((
        {
          P: "Individual",
          C: "Company",
          H: "HUF",
          F: "Firm",
          A: "Association",
          T: "Trust",
          B: "Body of Individuals",
          L: "Local Authority",
          J: "Artificial Juridical Person",
          G: "Government",
        } as Record<string, string>
      )[normalized[3]] ?? "Unknown")
    : undefined;
  return {
    valid: result.success,
    normalized,
    holderType: holder,
    reason: result.success ? undefined : result.error.issues[0]?.message,
  };
}

export function redact(
  value: unknown,
  rules: string[] = []
): { value: unknown; rules: string[] } {
  if (typeof value === "string") {
    let v = value;
    if (/^\d{12}$/.test(v)) {
      v = `${v.slice(0, 4)}••••${v.slice(-2)}`;
      rules.push("aadhaar_like");
    }
    if (/^\d{9,18}$/.test(v)) {
      v = `${v.slice(0, 3)}••••${v.slice(-2)}`;
      rules.push("bank_account_like");
    }
    if (/^\+?[0-9 ()-]{10,}$/.test(v)) {
      v = `${v.slice(0, 3)}••••${v.slice(-2)}`;
      rules.push("phone");
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) {
      v = `${v[0]}••••@${v.split("@")[1]}`;
      rules.push("email");
    }
    if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v)) {
      v = `${v.slice(0, 3)}••••${v.slice(-1)}`;
      rules.push("pan");
    }
    return { value: v, rules };
  }
  if (Array.isArray(value))
    return { value: value.map(item => redact(item, rules).value), rules };
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (
        /^(secret|token|password|access_token|refresh_token|document_contents?)$/i.test(
          key
        )
      ) {
        out[key] = "[REDACTED]";
        rules.push(`field:${key}`);
      } else {
        out[key] = redact(item, rules).value;
      }
    }
    return { value: out, rules };
  }
  return { value, rules };
}
