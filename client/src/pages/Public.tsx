/*!
 * Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  ExternalLink,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { api, list, useApi } from "../lib/api";
import {
  Badge,
  Button,
  Code,
  Empty,
  ErrorState,
  Loading,
  PageHeader,
  Status,
} from "../components/GopuraUI";
import { PublicFooter, PublicNav } from "./Landing";
import { CREDIT } from "@shared/credits";
import filmScriptRaw from "../../../tutorial/script.json?raw";
import { TutorialPlayer } from "../components/TutorialPlayer";

type ToolMode = "open_data" | "simulated" | "live";
type CatalogTool = {
  name: string;
  connector: string;
  description: string;
  mode: ToolMode;
  units: number;
  write: boolean;
  inputExample?: Record<string, unknown>;
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
};
type ApiData = {
  items?: unknown[];
  item?: CatalogTool;
  connectors?: unknown;
  status?: string;
  [key: string]: unknown;
};

const pretty = (value: unknown) => JSON.stringify(value ?? {}, null, 2);
const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "The server returned an unexpected response.";
const catalogItems = (data: ApiData | undefined): CatalogTool[] =>
  list(data?.items ?? data).filter(Boolean) as CatalogTool[];
const connectorItems = (value: unknown): Array<Record<string, unknown>> => {
  if (Array.isArray(value))
    return value.filter(Boolean) as Array<Record<string, unknown>>;
  return Object.values(value && typeof value === "object" ? value : {}).filter(
    Boolean
  ) as Array<Record<string, unknown>>;
};
const toolProperties = (schema: Record<string, unknown> | undefined) => {
  const properties = schema?.properties;
  return properties && typeof properties === "object"
    ? Object.entries(properties as Record<string, unknown>)
    : [];
};

function PublicShell({
  children,
  consent = false,
}: {
  children: React.ReactNode;
  consent?: boolean;
}) {
  return (
    <div className="public-page-shell">
      <PublicNav />
      <main id="main">{children}</main>
      {consent ? (
        <div className="wrap" style={{ paddingBottom: "var(--s8)" }}>
          <p className="muted" style={{ fontSize: "var(--text-label)" }}>
            Secured by Gopura · {CREDIT.line}
          </p>
        </div>
      ) : (
        <PublicFooter />
      )}
    </div>
  );
}

function CatalogPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const catalog = useApi("/catalog") as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );
  const selectedName =
    searchParams.get("tool") ||
    (location.pathname.startsWith("/catalog/")
      ? decodeURIComponent(location.pathname.split("/")[2])
      : "");
  const connectorFilter = searchParams.get("connector") || "";
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [mode, setMode] = useState(searchParams.get("mode") || "all");
  const items = catalogItems(catalog.data);
  const detail = useApi(
    selectedName ? `/catalog/${encodeURIComponent(selectedName)}` : "/catalog"
  ) as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const selected =
    detail.data?.item || items.find(item => item.name === selectedName);

  useEffect(() => {
    const next = new URLSearchParams(location.search);
    if (query) next.set("q", query);
    else next.delete("q");
    if (mode !== "all") next.set("mode", mode);
    else next.delete("mode");
    const nextSearch = next.toString();
    if (nextSearch !== location.search.replace(/^\?/, ""))
      navigate(`/catalog${nextSearch ? `?${nextSearch}` : ""}`, {
        replace: true,
      });
  }, [query, mode, location.search, navigate]);

  const filtered = items.filter(item => {
    const text =
      `${item.name} ${item.connector} ${item.description}`.toLowerCase();
    return (
      (!query || text.includes(query.toLowerCase())) &&
      (mode === "all" || item.mode === mode) &&
      (!connectorFilter ||
        item.connector.toLowerCase() === connectorFilter.toLowerCase())
    );
  });
  const grouped = useMemo(
    () =>
      filtered.reduce<Record<string, CatalogTool[]>>((groups, item) => {
        (groups[item.connector] ||= []).push(item);
        return groups;
      }, {}),
    [filtered]
  );

  if (catalog.isLoading)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (catalog.isError)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(catalog.error)}
            retry={() => void catalog.refetch()}
          />
        </div>
      </PublicShell>
    );

  if (selectedName) {
    if (detail.isLoading)
      return (
        <PublicShell>
          <div className="wrap public-page">
            <Loading />
          </div>
        </PublicShell>
      );
    if (detail.isError)
      return (
        <PublicShell>
          <div className="wrap public-page">
            <ErrorState
              message={errorMessage(detail.error)}
              retry={() => void detail.refetch()}
            />
          </div>
        </PublicShell>
      );
    if (!selected)
      return (
        <PublicShell>
          <div className="wrap public-page">
            <Empty
              title="Tool not found"
              description="The catalogue did not return this tool. Go back to the catalogue and choose a published tool."
              action={
                <Link className="btn secondary" to="/catalog">
                  Back to catalogue
                </Link>
              }
            />
          </div>
        </PublicShell>
      );
    return (
      <PublicShell>
        <ToolDetail tool={selected} />
      </PublicShell>
    );
  }

  const connectors = Object.keys(grouped);
  return (
    <PublicShell>
      <div className="wrap public-page public-catalog">
        <PageHeader
          eyebrow="PUBLIC CATALOGUE"
          title="Tools your agent can call"
          description="Browse the tools returned by Gopura's catalogue API. Modes, unit costs, schemas, and write boundaries are shown as published."
          action={
            <Link className="btn secondary" to="/docs">
              <BookOpen size={16} /> Read the docs
            </Link>
          }
        />
        <div className="filter-bar" role="search">
          <label className="search-field">
            <Search size={17} />
            <span className="sr-only">Search catalogue</span>
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search tools or connectors"
            />
          </label>
          <select
            aria-label="Filter by data mode"
            value={mode}
            onChange={event => setMode(event.target.value)}
          >
            <option value="all">All modes</option>
            <option value="open_data">Open data</option>
            <option value="simulated">Simulated</option>
            <option value="live">Live</option>
          </select>
          {connectorFilter && (
            <Link className="filter-pill active" to="/catalog">
              Connector: {connectorFilter} ×
            </Link>
          )}
        </div>
        {!filtered.length ? (
          <Empty
            title="No tools match"
            description="Try a different search or remove the mode and connector filters."
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setQuery("");
                  setMode("all");
                  navigate("/catalog");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="catalog-groups">
            {connectors.map(connector => (
              <section
                className="panel"
                key={connector}
                style={{ marginBottom: "var(--s6)" }}
              >
                <div className="panel-head">
                  <div>
                    <h2>{connector}</h2>
                    <p
                      style={{
                        fontSize: "var(--text-label)",
                        marginTop: "var(--s1)",
                      }}
                    >
                      {grouped[connector].length} published tool
                      {grouped[connector].length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Link
                    className="filter-pill"
                    to={`/catalog?connector=${encodeURIComponent(connector)}`}
                  >
                    Filter connector
                  </Link>
                </div>
                {grouped[connector].map(tool => (
                  <Link
                    className="catalog-tool-row"
                    key={tool.name}
                    to={`/catalog?tool=${encodeURIComponent(tool.name)}`}
                  >
                    <div>
                      <code>{tool.name}</code>
                      <p>{tool.description}</p>
                    </div>
                    <span>
                      <Badge mode={tool.mode} />
                      <small
                        style={{
                          display: "block",
                          textAlign: "right",
                          marginTop: "var(--s1)",
                        }}
                      >
                        {tool.units} units{tool.write ? " · write" : ""}
                      </small>
                    </span>
                    <ArrowRight size={16} />
                  </Link>
                ))}
              </section>
            ))}
          </div>
        )}
        <p
          className="muted"
          style={{ fontSize: "var(--text-label)", marginTop: "var(--s6)" }}
        >
          <ShieldCheck
            size={14}
            style={{ verticalAlign: "-2px", marginRight: "var(--s1)" }}
          />{" "}
          Open data is labelled separately from deterministic simulated
          responses. Live tools are shown only when returned by the API.
        </p>
      </div>
    </PublicShell>
  );
}

function PublicTry({ tool }: { tool: CatalogTool }) {
  const [input, setInput] = useState(pretty(tool.inputExample || {}));
  const [result, setResult] = useState<unknown>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const parsed = JSON.parse(input);
      setResult(await api("/try", "POST", { tool: tool.name, input: parsed }));
    } catch (caught) {
      setError(
        caught instanceof SyntaxError
          ? "Input must be valid JSON."
          : errorMessage(caught)
      );
    } finally {
      setBusy(false);
    }
  };
  if (tool.mode !== "open_data" || tool.write)
    return (
      <div className="panel panel-body">
        <p>
          This public runner is limited to read-only open-data tools. Use the
          authenticated playground for this tool.
        </p>
        <Link
          className="btn secondary"
          style={{ marginTop: "var(--s4)" }}
          to={`/app/playground?tool=${encodeURIComponent(tool.name)}`}
        >
          Open in playground <ArrowRight size={16} />
        </Link>
      </div>
    );
  return (
    <div className="panel panel-body">
      <div
        className="panel-head"
        style={{ padding: 0, border: 0, marginBottom: "var(--s4)" }}
      >
        <h2>Try this open-data tool</h2>
        <span className="muted" style={{ fontSize: "var(--text-label)" }}>
          Public API · rate-limited
        </span>
      </div>
      <label className="field">
        <span>JSON input</span>
        <textarea
          value={input}
          onChange={event => setInput(event.target.value)}
          spellCheck={false}
        />
      </label>
      <Button loading={busy} onClick={() => void run()}>
        Run tool <ArrowRight size={16} />
      </Button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {result !== null && (
        <div className="code-block" style={{ marginTop: "var(--s5)" }}>
          <div className="code-heading">
            <span>Response</span>
            <Status value="ok" />
          </div>
          <pre
            style={{ padding: "var(--s4)", maxHeight: 320, overflow: "auto" }}
          >
            {pretty(result)}
          </pre>
        </div>
      )}
    </div>
  );
}

function ToolDetail({ tool }: { tool: CatalogTool }) {
  return (
    <div className="wrap public-page">
      <Link className="text-link" to="/catalog">
        <ArrowLeft size={16} /> Back to catalogue
      </Link>
      <PageHeader
        eyebrow={tool.connector.toUpperCase()}
        title={tool.name}
        description={tool.description}
        action={<Badge mode={tool.mode} />}
      />
      <div className="detail-grid">
        <div className="panel">
          <div className="panel-head">
            <h2>Tool contract</h2>
            <span className="muted" style={{ fontSize: "var(--text-label)" }}>
              {tool.units} units · {tool.write ? "write" : "read-only"}
            </span>
          </div>
          <div className="panel-body">
            <dl className="detail-metadata">
              <div>
                <dt>Connector</dt>
                <dd>{tool.connector}</dd>
              </div>
              <div>
                <dt>Data mode</dt>
                <dd>
                  <Badge mode={tool.mode} />
                </dd>
              </div>
              <div>
                <dt>Units</dt>
                <dd>{tool.units} per call</dd>
              </div>
              <div>
                <dt>Write access</dt>
                <dd>
                  {tool.write ? "Enabled by workspace scope" : "Read-only"}
                </dd>
              </div>
            </dl>
            <h3 style={{ marginTop: "var(--s8)", marginBottom: "var(--s3)" }}>
              Input schema
            </h3>
            <Code language="JSON SCHEMA" value={pretty(tool.inputSchema)} />
            {tool.outputSchema && (
              <>
                <h3
                  style={{ marginTop: "var(--s8)", marginBottom: "var(--s3)" }}
                >
                  Output schema
                </h3>
                <Code
                  language="JSON SCHEMA"
                  value={pretty(tool.outputSchema)}
                />
              </>
            )}
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <h2>Example and try it</h2>
            <Terminal size={17} />
          </div>
          <div className="panel-body">
            <Code language="EXAMPLE INPUT" value={pretty(tool.inputExample)} />
            <div style={{ marginTop: "var(--s6)" }}>
              <PublicTry tool={tool} />
            </div>
          </div>
        </div>
      </div>
      <p
        className="muted"
        style={{ fontSize: "var(--text-label)", marginTop: "var(--s6)" }}
      >
        The schema and example above are returned by the catalogue API. No
        upstream credential is requested by this public page.
      </p>
    </div>
  );
}

function DocsPage() {
  const catalog = useApi("/catalog") as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const items = catalogItems(catalog.data);
  const config = pretty({
    mcpServers: {
      gopura: {
        url: "https://your-gateway/mcp/t/your-toolset",
        headers: { Authorization: "Bearer ${GOPURA_KEY}" },
      },
    },
  });
  if (catalog.isLoading)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (catalog.isError)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(catalog.error)}
            retry={() => void catalog.refetch()}
          />
        </div>
      </PublicShell>
    );
  return (
    <PublicShell>
      <div className="wrap public-page">
        <div className="docs-layout">
          <nav className="docs-nav" aria-label="Documentation sections">
            <a href="#quickstart">Quickstart</a>
            <a href="#mcp">MCP reference</a>
            <a href="#rest">REST reference</a>
            <a href="#schemas">Schemas</a>
          </nav>
          <article className="prose">
            <PageHeader
              eyebrow="DEVELOPER DOCUMENTATION"
              title="Connect your agent to Gopura"
              description="A concise reference for the public catalogue, MCP endpoints, and REST calls. Values marked as examples must be replaced with your deployed endpoint and key."
            />
            <section id="quickstart">
              <h2>Quickstart</h2>
              <p>
                Choose a toolset, copy its MCP endpoint, and provide a Gopura
                gateway key through your client's secret store. The browser demo
                does not create a key for you.
              </p>
              <Code language="MCP CLIENT CONFIGURATION" value={config} />
              <p>
                For REST, send the tool input under <code>input</code> to the
                published tool endpoint. The server validates the input and
                returns <code>data</code> with usage metadata, or an error
                object with an outcome code.
              </p>
              <Code
                language="CURL"
                value={
                  'curl -X POST https://your-gateway/api/v1/tools/pincode_lookup/call \\\n  -H "Authorization: Bearer $GOPURA_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d \'{"input":{"pincode":"560001"}}\''
                }
              />
            </section>
            <section id="mcp">
              <h2>MCP reference</h2>
              <p>
                Gopura exposes a stateless Streamable HTTP MCP endpoint. The
                exact endpoint and available tools are determined by the
                selected toolset and caller credentials. Each catalogue item
                below is the server-published input schema.
              </p>
              {items.length ? (
                items.map(tool => (
                  <div
                    className="panel"
                    key={`mcp-${tool.name}`}
                    style={{ marginBottom: "var(--s4)" }}
                  >
                    <div className="panel-head">
                      <div>
                        <h2>
                          <code>{tool.name}</code>
                        </h2>
                        <p style={{ fontSize: "var(--text-label)" }}>
                          {tool.connector} · {tool.mode} · {tool.units} units
                        </p>
                      </div>
                      <Badge mode={tool.mode} />
                    </div>
                    <div className="panel-body">
                      <p>{tool.description}</p>
                      <Code
                        language="INPUT SCHEMA"
                        value={pretty(tool.inputSchema)}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <Empty
                  title="No tools published"
                  description="The catalogue API returned no tools to document."
                />
              )}
            </section>
            <section id="rest">
              <h2>REST reference</h2>
              <p>
                REST calls use <code>POST /api/v1/tools/:tool/call</code> with a
                gateway key. Public, unauthenticated experimentation is
                available only for read-only open-data tools through the Try it
                flow on their catalogue detail page.
              </p>
              {items.length
                ? items.map(tool => (
                    <div
                      className="panel"
                      key={`rest-${tool.name}`}
                      style={{ marginBottom: "var(--s4)" }}
                    >
                      <div className="panel-head">
                        <h2>
                          <code>POST /api/v1/tools/{tool.name}/call</code>
                        </h2>
                        <span
                          className="muted"
                          style={{ fontSize: "var(--text-label)" }}
                        >
                          {tool.write ? "write" : "read-only"}
                        </span>
                      </div>
                      <div className="panel-body">
                        <Code
                          language="REQUEST BODY"
                          value={pretty({ input: tool.inputExample || {} })}
                        />
                        <p style={{ marginTop: "var(--s4)" }}>
                          Errors use the API shape{" "}
                          <code>{"{ error: { code, message, fields? } }"}</code>
                          .
                        </p>
                      </div>
                    </div>
                  ))
                : null}
            </section>
            <section id="schemas">
              <h2>Schema notes</h2>
              <p>
                Input schemas, examples, modes, unit costs, and write
                annotations are generated from the same catalogue response used
                by the public catalogue. The page makes no claim about a
                provider's production availability; simulated and open-data
                modes remain explicitly labelled.
              </p>
              <Link className="btn secondary" to="/catalog">
                <Code2 size={16} /> Browse the live catalogue
              </Link>
            </section>
          </article>
        </div>
      </div>
    </PublicShell>
  );
}

function StatusPage() {
  const status = useApi("/status") as {
    data?: ApiData;
    isLoading: boolean;
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const connectors = connectorItems(status.data?.connectors);
  if (status.isLoading)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (status.isError)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(status.error)}
            retry={() => void status.refetch()}
          />
        </div>
      </PublicShell>
    );
  return (
    <PublicShell>
      <div className="wrap public-page">
        <PageHeader
          eyebrow="SYSTEM STATUS"
          title="Connector health"
          description="This page shows the health values returned by the status API at the time of the request. It does not fabricate historical uptime."
          action={
            <Button
              variant="secondary"
              loading={status.isFetching}
              onClick={() => void status.refetch()}
            >
              <RefreshCw size={16} /> Refresh
            </Button>
          }
        />
        <div className="panel">
          <div className="status-row">
            <div>
              <strong>Gopura gateway</strong>
              <p style={{ fontSize: "var(--text-label)" }}>
                Current API status
              </p>
            </div>
            <Status value={String(status.data?.status || "unknown")} />
          </div>
          {connectors.length ? (
            connectors.map((connector, index) => (
              <div
                className="status-row"
                key={String(connector.connector || connector.name || index)}
              >
                <div>
                  <strong>
                    {String(
                      connector.connector || connector.name || "Connector"
                    )}
                  </strong>
                  <p style={{ fontSize: "var(--text-label)" }}>
                    {connector.mode
                      ? `Mode: ${String(connector.mode)}`
                      : "Mode not returned by API"}
                  </p>
                </div>
                <Status value={String(connector.status || "unknown")} />
              </div>
            ))
          ) : (
            <Empty
              title="No connector health returned"
              description="The status API responded, but it did not include connector health records."
            />
          )}
        </div>
        <p
          className="muted"
          style={{ fontSize: "var(--text-label)", marginTop: "var(--s6)" }}
        >
          Last checked in this browser:{" "}
          {new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            timeZone: "Asia/Kolkata",
          })}{" "}
          IST. Latency history and recovery windows are shown only when the
          backend supplies them.
        </p>
      </div>
    </PublicShell>
  );
}

function GuidesPage() {
  const videos = useApi("/videos") as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const [script] = useState<any>(() => JSON.parse(filmScriptRaw));
  const entries = list(videos.data?.items ?? videos.data?.videos ?? videos.data)
    .filter(
      (entry: any) =>
        entry?.kind === "tutorial-chapter" &&
        Number(entry.sync_passed) === 1 &&
        entry.app_version === script.metadata.appVersion
    )
    .sort((a: any, b: any) => Number(a.chapter) - Number(b.chapter)) as Array<
    Record<string, unknown>
  >;
  return (
    <PublicShell>
      <div className="wrap public-page">
        <PageHeader
          eyebrow="GUIDES"
          title="Product walkthroughs"
          description="A complete 13-chapter narrated demonstration, real application footage, individual chapter clips and the full spoken transcript. Fictional seeded data; not a production certification."
        />
        <TutorialPlayer />
        <section className="panel" style={{ marginBottom: "var(--s8)" }}>
          <div className="panel-head">
            <h2>Feature clips</h2>
            <Status
              value={
                videos.isError
                  ? "unavailable"
                  : videos.isLoading
                    ? "loading"
                    : entries.length
                      ? "available"
                      : "empty"
              }
            />
          </div>
          {videos.isLoading ? (
            <Loading />
          ) : videos.isError ? (
            <div className="panel-body">
              <ErrorState
                message={errorMessage(videos.error)}
                retry={() => void videos.refetch()}
              />
            </div>
          ) : entries.length ? (
            entries.map((entry, index) => (
              <div
                className="status-row"
                key={String(entry.id || entry.chapter || index)}
              >
                <div>
                  <strong>
                    {String(
                      entry.title ||
                        script.chapters?.find(
                          (ch: any) => Number(ch.id) === Number(entry.chapter)
                        )?.title ||
                        entry.chapter ||
                        entry.kind ||
                        `Clip ${index + 1}`
                    )}
                  </strong>
                  <p style={{ fontSize: "var(--text-label)" }}>
                    {String(
                      entry.description ||
                        entry.route ||
                        script.chapters?.find(
                          (ch: any) => Number(ch.id) === Number(entry.chapter)
                        )?.route ||
                        "Current demonstration tutorial"
                    )}
                  </p>
                </div>
                {entry.mp4_path || entry.mp4 || entry.url ? (
                  <a
                    className="btn secondary"
                    href={String(entry.mp4_path || entry.mp4 || entry.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open clip <ExternalLink size={15} />
                  </a>
                ) : (
                  <span
                    className="muted"
                    style={{ fontSize: "var(--text-label)" }}
                  >
                    No media URL returned
                  </span>
                )}
              </div>
            ))
          ) : (
            <div className="panel-body">
              <Empty
                title="No clips returned"
                description="The video endpoint did not return stored clips. The readable transcript remains available below."
              />
            </div>
          )}
        </section>
        <section className="prose">
          <h2>Complete spoken transcript</h2>
          {(script.chapters || []).map((chapter: any) => (
            <section key={chapter.id} style={{ marginBottom: "var(--s8)" }}>
              <h3>{chapter.title}</h3>
              <p>{chapter.spokenTranscript || chapter.narration}</p>
            </section>
          ))}
        </section>
      </div>
    </PublicShell>
  );
}

function ConnectPage({ token }: { token: string }) {
  const resource = useApi(`/connect-links/${encodeURIComponent(token)}`) as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const [checked, setChecked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const item = (resource.data?.item || resource.data) as
    | Record<string, unknown>
    | undefined;
  const documents = Array.isArray(item?.documents)
    ? (item.documents as Array<Record<string, unknown>>)
    : [];
  const scopes = Array.isArray(item?.scopes)
    ? item.scopes.map(String)
    : documents
        .map(document => String(document.id || document.name || ""))
        .filter(Boolean);
  const consent = async () => {
    setBusy(true);
    setMessage("");
    try {
      await api(`/connect-links/${encodeURIComponent(token)}/consent`, "POST", {
        approved: true,
        scopes: checked.length ? checked : scopes,
      });
      setMessage("Consent recorded by the server. You may close this window.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  if (resource.isLoading)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (resource.isError)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(resource.error)}
            retry={() => void resource.refetch()}
          />
        </div>
      </PublicShell>
    );
  if (!item)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <ErrorState
            message="The connect-link endpoint returned no consent metadata."
            retry={() => void resource.refetch()}
          />
        </div>
      </PublicShell>
    );
  return (
    <PublicShell consent>
      <div className="wrap public-page">
        <section className="panel consent-card">
          <div className="panel-body">
            <LockKeyhole size={28} color="var(--primary)" />
            <h1>Review access request</h1>
            <p>
              {String(item.appName || item.application || "An application")} is
              requesting access to the following end-user resources.
            </p>
            {item.purpose !== undefined &&
            item.purpose !== null &&
            item.purpose !== "" ? (
              <p style={{ marginTop: "var(--s3)" }}>
                <strong>Purpose:</strong> {String(item.purpose)}
              </p>
            ) : null}
            <div style={{ marginTop: "var(--s6)" }}>
              {documents.length ? (
                documents.map(document => (
                  <label
                    className="check-row"
                    key={String(document.id || document.name)}
                  >
                    <input
                      type="checkbox"
                      checked={checked.includes(
                        String(document.id || document.name)
                      )}
                      onChange={event =>
                        setChecked(current =>
                          event.target.checked
                            ? [...current, String(document.id || document.name)]
                            : current.filter(
                                value =>
                                  value !== String(document.id || document.name)
                              )
                        )
                      }
                    />{" "}
                    <span>{String(document.name || document.id)}</span>
                  </label>
                ))
              ) : scopes.length ? (
                scopes.map(scope => (
                  <label className="check-row" key={scope}>
                    <input
                      type="checkbox"
                      checked={checked.includes(scope)}
                      onChange={event =>
                        setChecked(current =>
                          event.target.checked
                            ? [...current, scope]
                            : current.filter(value => value !== scope)
                        )
                      }
                    />
                    <span>{scope}</span>
                  </label>
                ))
              ) : (
                <p>No scopes were returned by the server.</p>
              )}
            </div>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => window.history.back()}>
                Cancel
              </Button>
              <Button
                loading={busy}
                disabled={!scopes.length}
                onClick={() => void consent()}
              >
                Approve access <CheckCircle2 size={16} />
              </Button>
            </div>
            {message && (
              <p
                className={
                  message.includes("recorded") ? "muted" : "form-error"
                }
                role="status"
                style={{ marginTop: "var(--s4)" }}
              >
                {message}
              </p>
            )}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

function OAuthPage() {
  const location = useLocation();
  const requestPath = `/oauth/authorize${location.search}`;
  const metadata = useApi(requestPath) as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const item = (metadata.data?.item || metadata.data) as
    | Record<string, unknown>
    | undefined;
  const approve = async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await api(requestPath, "POST", {
        ...Object.fromEntries(new URLSearchParams(location.search)),
        approved: true,
      });
      const redirect = response?.redirect_uri || response?.redirect;
      if (redirect) window.location.assign(String(redirect));
      else setMessage("The server accepted this consent request.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  if (metadata.isLoading)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (metadata.isError)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(metadata.error)}
            retry={() => void metadata.refetch()}
          />
        </div>
      </PublicShell>
    );
  if (!item)
    return (
      <PublicShell consent>
        <div className="wrap public-page">
          <ErrorState
            message="The OAuth authorization endpoint returned no consent metadata."
            retry={() => void metadata.refetch()}
          />
        </div>
      </PublicShell>
    );
  const scopes = Array.isArray(item.scopes) ? item.scopes.map(String) : [];
  return (
    <PublicShell consent>
      <div className="wrap public-page">
        <section className="panel consent-card">
          <div className="panel-body">
            <LockKeyhole size={28} color="var(--primary)" />
            <h1>Authorize MCP client</h1>
            <p>
              <strong>
                {String(
                  item.client_name || item.clientName || "This MCP client"
                )}
              </strong>{" "}
              wants access to Gopura.
            </p>
            {item.toolset !== undefined &&
            item.toolset !== null &&
            item.toolset !== "" ? (
              <p style={{ marginTop: "var(--s3)" }}>
                <strong>Toolset:</strong> {String(item.toolset)}
              </p>
            ) : null}
            <div style={{ marginTop: "var(--s6)" }}>
              {scopes.length ? (
                scopes.map(scope => (
                  <div className="check-row" key={scope}>
                    <ShieldCheck size={16} color="var(--primary)" />
                    <span>{scope}</span>
                  </div>
                ))
              ) : (
                <p>No scopes were returned by the server.</p>
              )}
            </div>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => window.history.back()}>
                Cancel
              </Button>
              <Button
                loading={busy}
                disabled={!scopes.length}
                onClick={() => void approve()}
              >
                Approve client <CheckCircle2 size={16} />
              </Button>
            </div>
            {message && (
              <p
                className={
                  message.includes("accepted") ? "muted" : "form-error"
                }
                role="status"
                style={{ marginTop: "var(--s4)" }}
              >
                {message}
              </p>
            )}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

function InvitePage({ token }: { token: string }) {
  const invite = useApi(`/invites/${encodeURIComponent(token)}`) as {
    data?: ApiData;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const item = (invite.data?.item || invite.data) as
    | Record<string, unknown>
    | undefined;
  const accept = async () => {
    setBusy(true);
    setMessage("");
    try {
      await api(`/invites/${encodeURIComponent(token)}/accept`, "POST", {});
      setMessage("Invite accepted. Sign in to continue.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  if (invite.isLoading)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <Loading />
        </div>
      </PublicShell>
    );
  if (invite.isError)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <ErrorState
            message={errorMessage(invite.error)}
            retry={() => void invite.refetch()}
          />
        </div>
      </PublicShell>
    );
  if (!item)
    return (
      <PublicShell>
        <div className="wrap public-page">
          <ErrorState
            message="The invite endpoint returned no invite metadata."
            retry={() => void invite.refetch()}
          />
        </div>
      </PublicShell>
    );
  return (
    <PublicShell>
      <div className="wrap public-page">
        <section className="panel consent-card">
          <div className="panel-body">
            <ShieldCheck size={28} color="var(--primary)" />
            <h1>You have been invited</h1>
            <p>
              {String(
                item.workspaceName || item.workspace || "A Gopura workspace"
              )}{" "}
              invited {String(item.email || "your account")} to join.
            </p>
            <div className="modal-actions">
              <Link className="btn secondary" to="/login">
                Sign in
              </Link>
              <Button loading={busy} onClick={() => void accept()}>
                Accept invite <ArrowRight size={16} />
              </Button>
            </div>
            {message && (
              <p
                className="muted"
                role="status"
                style={{ marginTop: "var(--s4)" }}
              >
                {message}
              </p>
            )}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <PublicShell>
      <div className="wrap public-page">
        <article className="prose">
          <PageHeader
            eyebrow="GOPURA"
            title={privacy ? "Privacy" : "Terms"}
            description={
              privacy
                ? "A plain-language description of the product behavior visible in this demo."
                : "The terms shown here describe this demo and its documented boundaries; they are not legal advice or a promise of availability."
            }
          />
          {privacy ? (
            <>
              <h2>What the demo handles</h2>
              <p>
                Gopura is designed to collect only the input a selected tool
                needs. Gateway calls are authenticated, scoped to a toolset,
                metered, and recorded with redaction rules. End-user access is
                intended to be granted through an explicit connect-link consent
                flow and can be revoked by the relevant account or workspace.
              </p>
              <h2>Secrets and data modes</h2>
              <p>
                Workspace credentials are write-only in the interface.
                Open-data, simulated, and live modes are labelled separately.
                Simulated connectors and the UPI link connector do not move
                money. Public try calls are limited to read-only open-data
                tools.
              </p>
              <h2>Your choices</h2>
              <p>
                Do not submit personal or confidential information to a public
                demo field. For questions about this implementation, contact the
                credited team through the WhatsApp link in the footer.
              </p>
            </>
          ) : (
            <>
              <h2>Use of the demo</h2>
              <p>
                Use Gopura only with data and credentials you are authorised to
                use. Tool results, datasets, connector availability, and health
                status are returned by the running service and may change. A
                simulated result is not a real upstream transaction or provider
                confirmation.
              </p>
              <h2>Boundaries</h2>
              <p>
                The public catalogue and Try it flow are for inspection and
                limited open-data experimentation. Authenticated workspace
                features apply their own scopes, quotas, and permissions.
                Nothing on this page is a legal, tax, banking, identity, or
                payment guarantee.
              </p>
              <h2>Questions</h2>
              <p>
                Contact the credited team before relying on a connector for a
                consequential workflow. The footer contains the current contact
                and design credit.
              </p>
            </>
          )}
        </article>
      </div>
    </PublicShell>
  );
}

function NotFoundPage() {
  return (
    <PublicShell>
      <div className="wrap public-page">
        <Empty
          title="That page is not in the gateway"
          description="The route does not match a published Gopura public page. Return home or browse the catalogue."
          action={
            <div
              style={{
                display: "flex",
                gap: "var(--s3)",
                flexWrap: "wrap",
                justifyContent: "center",
              }}
            >
              <Link className="btn primary" to="/">
                Go home <ArrowRight size={16} />
              </Link>
              <Link className="btn secondary" to="/catalog">
                Browse catalogue
              </Link>
            </div>
          }
        />
        <p
          className="muted"
          style={{ fontSize: "var(--text-label)", marginTop: "var(--s4)" }}
        >
          Questions? Use the footer credit and contact link.
        </p>
      </div>
    </PublicShell>
  );
}

export default function Public() {
  const location = useLocation();
  const path = location.pathname.replace(/\/$/, "") || "/";
  if (path === "/catalog" || path.startsWith("/catalog/"))
    return <CatalogPage />;
  if (path === "/docs") return <DocsPage />;
  if (path === "/status") return <StatusPage />;
  if (path === "/guides") return <GuidesPage />;
  if (path === "/privacy") return <LegalPage kind="privacy" />;
  if (path === "/terms") return <LegalPage kind="terms" />;
  const connectMatch = path.match(/^\/connect\/([^/]+)$/);
  if (connectMatch) return <ConnectPage token={connectMatch[1]} />;
  const inviteMatch = path.match(/^\/invite\/([^/]+)$/);
  if (inviteMatch) return <InvitePage token={inviteMatch[1]} />;
  if (path === "/oauth/authorize") return <OAuthPage />;
  return <NotFoundPage />;
}
