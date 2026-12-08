/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import {
  Client,
  StreamableHTTPClientTransport,
} from "@modelcontextprotocol/client";
import { CATALOG_BY_NAME } from "../shared/catalog";
const base = (process.env.GOPURA_URL ?? "http://localhost:3000").replace(
  /\/$/,
  ""
);
const key = process.env.GOPURA_KEY;
const slug = process.env.GOPURA_TOOLSET ?? "invoice-checker";
if (!key)
  throw new Error(
    "Set GOPURA_KEY to the secret from the one-time key display. Never put it in a URL."
  );
const client = new Client(
  { name: "gopura-demo-agent", version: "1.0.0" },
  { capabilities: {}, versionNegotiation: { mode: { pin: "2026-07-28" } } }
);
const transport = new StreamableHTTPClientTransport(
  new URL(`${base}/mcp/t/${encodeURIComponent(slug)}`),
  {
    authProvider: { token: async () => key },
    requestInit: { redirect: "error" },
  }
);
async function main() {
  await client.connect(transport);
  const listed = await client.listTools();
  console.log(`Scoped endpoint exposes ${listed.tools.length} tools.`);
  let failures = 0;
  for (const tool of listed.tools) {
    const definition = CATALOG_BY_NAME.get(tool.name);
    if (!definition) {
      console.error(`No documented fixture for ${tool.name}`);
      failures++;
      continue;
    }
    const input: Record<string, unknown> = { ...definition.example };
    if (tool.name.startsWith("digilocker_") && process.env.GOPURA_END_USER_ID)
      input.end_user_id = process.env.GOPURA_END_USER_ID;
    try {
      const mcp = await client.callTool({ name: tool.name, arguments: input });
      const response = await fetch(
        `${base}/api/v1/tools/${encodeURIComponent(tool.name)}/call`,
        {
          method: "POST",
          headers: {
            authorization: `Bearer ${key}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({ input }),
          signal: AbortSignal.timeout(20000),
        }
      );
      const rest = await response.json();
      console.log(
        JSON.stringify({
          tool: tool.name,
          mcpError: Boolean(mcp.isError),
          restStatus: response.status,
          mcpResult: mcp,
          restResult: rest,
        })
      );
      if (mcp.isError || !response.ok) failures++;
    } catch (e) {
      failures++;
      console.error(
        `${tool.name}: ${e instanceof Error ? e.message : "request failed"}`
      );
    }
  }
  await client.close();
  if (failures) process.exitCode = 1;
}
main().catch(async e => {
  console.error(e instanceof Error ? e.message : "MCP connection failed");
  await client.close();
  process.exitCode = 1;
});
