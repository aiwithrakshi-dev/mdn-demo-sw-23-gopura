/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useQuery } from "@tanstack/react-query";
import { safeStorageGet } from "./storage";
export async function api<T = any>(
  path: string,
  method = "GET",
  body?: unknown
): Promise<T> {
  const workspace = safeStorageGet("gopura-workspace");
  const r = await fetch(`/api/v1${path}`, {
    method,
    signal: AbortSignal.timeout(15000),
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "Gopura",
      ...(workspace ? { "X-Workspace-Id": workspace } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (r.status === 204) return {} as T;
  const data = await r.json();
  if (!r.ok)
    throw Object.assign(
      new Error(data.error?.message || data.message || "Request failed"),
      { status: r.status, code: data.error?.code }
    );
  return data;
}
export const useApi = (path: string) =>
  useQuery({ queryKey: [path], queryFn: () => api(path), retry: false });
export const list = (v: any): any[] =>
  Array.isArray(v) ? v : v?.items || v?.tools || v?.connectors || [];
export const number = (v: any) => Number(v || 0).toLocaleString("en-IN");
export const time = (v: any) =>
  new Date(v || Date.now()).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Kolkata",
    hour12: false,
  }) + " IST";
