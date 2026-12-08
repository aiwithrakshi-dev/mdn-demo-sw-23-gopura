<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Official MCP v2 modern-wire proof

Gopura uses the official `@modelcontextprotocol/server@2.4.0` `McpServer` and `createMcpHandler`, plus the official Node `toNodeHandler` adapter in the Express application. The v2 Express adapter remains the app integration. The factory classifies each request before connecting its fresh server instance; `legacy: 'reject'` rejects legacy-era traffic. The server explicitly supports only `2026-07-28`. JSON bodies already parsed by Express are passed through the adapter's documented third argument. No MCP protocol dispatcher is hand-written, and no protocol session or sticky state is introduced.

The official v2 demo client explicitly pins `versionNegotiation: { mode: { pin: '2026-07-28' } }`. It negotiates through `server/discover`, lists the scoped toolset and calls its tools. Package v2 alone did not prove the modern era: the earlier direct connect/Streamable transport wiring and raw initialize tests missed the classification requirement. Those observations were corrected, not represented as passing modern proof.

The real production-mode proof completed on 2026-12-04: all 13 invoice tools passed over both official MCP and REST; toolsets and an encrypted connection survived a server restart; the vault decrypted the connection after restart; 26 calls were read back; a real statement PDF was generated; and the five Tally bridge read operations plus offline detection passed. Detailed sanitized results are in `PERSISTENCE_PROOF.json`. Keys and tokens were held only in process memory.

This evidence does not certify exhaustive OAuth/role/control coverage, all 30 tools over MCP, performance, or absent film persistence. The fresh HTTP auditor uses an actual pinned modern OAuth client rather than counting any non-401 initialize response as a pass.
