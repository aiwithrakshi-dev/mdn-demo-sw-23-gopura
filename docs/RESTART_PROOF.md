<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Controlled restart proof

The production-mode harness created an isolated fictional workspace, a 13-tool invoice toolset, a one-time hashed key and a write-only encrypted connection. It stopped the server process, started it against the same Manus-managed database, read the toolset back and successfully tested vault decryption. It then ran the official pinned modern MCP v2 demo client, which passed all 13 tools over both MCP and REST. All 26 calls were read back, and a real statement PDF was generated after restart. The same harness passed the real outbound Tally bridge's five allowlisted reads and offline detection against the fictional XML server.

`PERSISTENCE_PROOF.json` contains the sanitized executed checks and statuses. The proof is independent of the managed development service; that service was not killed or reset. Gateway and bridge tokens were held only in process memory and revoked after use. The public demo password is deliberately fictional, not an upstream secret.

This does not prove the absent film survives restart, nor every update/delete/version-restoration path, every role, every UI control or performance. Those acceptance criteria remain separate and open. There is no basis to create `film/APP_READY` or publish from this proof alone.
