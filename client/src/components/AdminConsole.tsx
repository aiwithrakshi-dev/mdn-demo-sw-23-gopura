/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  Layers3,
  Link2,
  Play,
  RefreshCw,
  ShieldCheck,
  Users as UsersIcon,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { api, useApi, list, number, time } from "../lib/api";
import {
  Badge,
  Button,
  Credit,
  Empty,
  ErrorState,
  Field,
  Loading,
  PageHeader,
  Status,
  WhatsApp,
} from "./GopuraUI";

type AdminConsoleProps = { segment: string; data: any };
type AdminRow = Record<string, any>;

const resourceSegments = new Set([
  "workspaces",
  "plans",
  "connectors",
  "datasets",
  "chaos",
  "users",
  "watermark",
  "system",
]);
const jobNames = [
  "payload_retention",
  "cache_cleanup",
  "integrity_check",
  "rate_window_cleanup",
] as const;
const titleFor = (segment: string) =>
  ({
    "": "Platform overview",
    workspaces: "Workspaces",
    plans: "Plans",
    connectors: "Connectors",
    datasets: "Datasets",
    chaos: "Chaos controls",
    watermark: "Watermark",
    users: "Users",
    system: "System",
  })[segment] || "Platform administration";
const formatLabel = (value: unknown) =>
  String(value ?? "").replaceAll("_", " ");
const formatDate = (value: unknown) =>
  value
    ? new Date(String(value)).toLocaleDateString("en-IN", {
        dateStyle: "medium",
      })
    : "—";

function AdminTable({
  caption,
  children,
}: {
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <div className="table-wrap" tabIndex={0} role="region" aria-label={caption}>
      <table className="data-table">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

function QueryState({
  query,
  children,
}: {
  query: any;
  children: React.ReactNode;
}) {
  if (query.isLoading) return <Loading />;
  if (query.error)
    return (
      <ErrorState
        message={(query.error as Error).message}
        retry={() => query.refetch()}
      />
    );
  return <>{children}</>;
}

function Overview({
  workspaces,
  status,
}: {
  workspaces: AdminRow[];
  status: any;
}) {
  const health = Object.values(
    (status?.connectors || {}) as Record<string, AdminRow>
  );
  const healthy = health.filter(
    (item: any) => item.status === "healthy" || item.status === "operational"
  ).length;
  return (
    <>
      <div className="kpi-grid">
        <article className="kpi">
          <div className="kpi-label">
            <span>Workspaces</span>
            <Layers3 size={16} />
          </div>
          <div className="kpi-number">{number(workspaces.length)}</div>
          <div className="kpi-meta">Platform tenant records</div>
        </article>
        <article className="kpi">
          <div className="kpi-label">
            <span>Connector catalogue</span>
            <Link2 size={16} />
          </div>
          <div className="kpi-number">{number(health.length)}</div>
          <div className="kpi-meta">Health records from status API</div>
        </article>
        <article className="kpi">
          <div className="kpi-label">
            <span>Healthy connectors</span>
            <CheckCircle2 size={16} />
          </div>
          <div className="kpi-number">{number(healthy)}</div>
          <div className="kpi-meta">Current public gateway status</div>
        </article>
      </div>
      <section className="panel" style={{ marginTop: "var(--s6)" }}>
        <div className="panel-head">
          <h2>Workspace registry</h2>
          <span className="tag">{number(workspaces.length)} records</span>
        </div>
        <AdminTable caption="Platform workspace registry">
          <thead>
            <tr>
              <th scope="col">Workspace</th>
              <th scope="col">Slug</th>
              <th scope="col">Plan</th>
              <th className="numeric" scope="col">
                Monthly quota
              </th>
              <th scope="col">Created</th>
            </tr>
          </thead>
          <tbody>
            {workspaces.map((workspace: any) => (
              <tr key={workspace.id}>
                <td>
                  <strong>{workspace.name}</strong>
                  <div className="muted">ID {workspace.id}</div>
                </td>
                <td className="mono">{workspace.slug}</td>
                <td>
                  <span className="tag">{workspace.plan}</span>
                </td>
                <td className="numeric">{number(workspace.quota)} units</td>
                <td className="muted">{formatDate(workspace.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!workspaces.length && (
          <Empty
            title="No workspaces recorded"
            description="The platform workspace endpoint returned no tenant records."
          />
        )}
      </section>
    </>
  );
}

function Workspaces({ query }: { query: any }) {
  const rows = list(query.data);
  return (
    <QueryState query={query}>
      <section className="panel">
        <div className="panel-head">
          <h2>Tenant registry</h2>
          <span className="tag">{number(rows.length)} workspaces</span>
        </div>
        <AdminTable caption="Platform workspaces">
          <thead>
            <tr>
              <th scope="col">Workspace</th>
              <th scope="col">Slug</th>
              <th scope="col">Plan</th>
              <th className="numeric" scope="col">
                Quota
              </th>
              <th scope="col">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((workspace: any) => (
              <tr key={workspace.id}>
                <td>
                  <strong>{workspace.name}</strong>
                  <div className="muted">Workspace ID {workspace.id}</div>
                </td>
                <td className="mono">{workspace.slug}</td>
                <td>
                  <span className="tag">{workspace.plan}</span>
                </td>
                <td className="numeric">{number(workspace.quota)} units</td>
                <td className="muted">{formatDate(workspace.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!rows.length && (
          <Empty
            title="No workspace records"
            description="The admin workspace endpoint returned no rows."
          />
        )}
      </section>
    </QueryState>
  );
}

function Plans({
  plansQuery,
  workspacesQuery,
}: {
  plansQuery: any;
  workspacesQuery: any;
}) {
  const plans = list(plansQuery.data);
  const workspaces = list(workspacesQuery.data);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<number | null>(null);
  const save = async (workspace: AdminRow) => {
    const plan = drafts[workspace.id] || workspace.plan;
    setBusy(workspace.id);
    try {
      await api(`/admin/plans/${workspace.id}`, "PATCH", { plan });
      toast.success(`${workspace.name} moved to ${plan}`);
      await workspacesQuery.refetch();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };
  if (plansQuery.isLoading || workspacesQuery.isLoading) return <Loading />;
  if (plansQuery.error)
    return (
      <ErrorState
        message={(plansQuery.error as Error).message}
        retry={() => plansQuery.refetch()}
      />
    );
  if (workspacesQuery.error)
    return (
      <ErrorState
        message={(workspacesQuery.error as Error).message}
        retry={() => workspacesQuery.refetch()}
      />
    );
  return (
    <>
      <section className="resource-grid">
        {plans.map((plan: any) => (
          <article className="panel resource-card" key={plan.id}>
            <div className="resource-card-top">
              <Layers3 size={22} />
              <span className="tag">{plan.id}</span>
            </div>
            <h2 className="resource-title">{plan.id} plan</h2>
            <p>Quota and platform limits exposed by the plans endpoint.</p>
            <div className="tag-row">
              <span className="tag">
                {number(plan.monthlyUnits)} units / month
              </span>
              <span className="tag">
                {number(plan.requestsPerMinute)} req / min
              </span>
            </div>
            <p className="muted">
              {number(plan.maxKeys)} keys · {number(plan.maxToolsets)} toolsets
            </p>
          </article>
        ))}
      </section>
      <section className="panel" style={{ marginTop: "var(--s6)" }}>
        <div className="panel-head">
          <h2>Workspace assignments</h2>
          <span className="tag">PATCH control</span>
        </div>
        <AdminTable caption="Workspace plan assignments">
          <thead>
            <tr>
              <th scope="col">Workspace</th>
              <th scope="col">Current plan</th>
              <th scope="col">New plan</th>
              <th scope="col">Quota</th>
              <th scope="col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {workspaces.map((workspace: any) => (
              <tr key={workspace.id}>
                <td>
                  <strong>{workspace.name}</strong>
                  <div className="muted">ID {workspace.id}</div>
                </td>
                <td>
                  <span className="tag">{workspace.plan}</span>
                </td>
                <td>
                  <select
                    aria-label={`New plan for ${workspace.name}`}
                    value={drafts[workspace.id] || workspace.plan}
                    onChange={event =>
                      setDrafts({
                        ...drafts,
                        [workspace.id]: event.target.value,
                      })
                    }
                  >
                    {plans.map((plan: any) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.id}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="numeric">{number(workspace.quota)} units</td>
                <td>
                  <Button
                    loading={busy === workspace.id}
                    disabled={
                      (drafts[workspace.id] || workspace.plan) ===
                      workspace.plan
                    }
                    onClick={() => save(workspace)}
                  >
                    Apply plan
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!workspaces.length && (
          <Empty
            title="No assignments available"
            description="Create a workspace before changing a plan."
          />
        )}
      </section>
    </>
  );
}

function Connectors({ query }: { query: any }) {
  const rows = list(query.data);
  return (
    <QueryState query={query}>
      <section className="panel">
        <div className="panel-head">
          <h2>Connector catalogue</h2>
          <span className="tag">{number(rows.length)} connectors</span>
        </div>
        <AdminTable caption="Connector catalogue and supported tools">
          <thead>
            <tr>
              <th scope="col">Connector</th>
              <th scope="col">Data mode</th>
              <th className="numeric" scope="col">
                Tools
              </th>
              <th scope="col">Supported operations</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((connector: any) => (
              <tr key={connector.connector}>
                <td>
                  <strong>{connector.connector}</strong>
                </td>
                <td>
                  <Badge mode={connector.mode} />
                </td>
                <td className="numeric">
                  {number((connector.tools || []).length)}
                </td>
                <td>
                  <div className="tag-row">
                    {(connector.tools || []).map((tool: string) => (
                      <span className="tag mono" key={tool}>
                        {tool}
                      </span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!rows.length && (
          <Empty
            title="No connectors returned"
            description="The catalogue endpoint returned no connector records."
          />
        )}
      </section>
    </QueryState>
  );
}

function Datasets({ query }: { query: any }) {
  const rows = list(query.data);
  return (
    <QueryState query={query}>
      <section className="panel">
        <div className="panel-head">
          <h2>Open-data sources</h2>
          <span className="tag">{number(rows.length)} datasets</span>
        </div>
        <AdminTable caption="Open data dataset sources">
          <thead>
            <tr>
              <th scope="col">Dataset</th>
              <th scope="col">Mode</th>
              <th scope="col">Source</th>
              <th className="numeric" scope="col">
                Rows
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((dataset: any) => (
              <tr key={dataset.name}>
                <td>
                  <strong>{dataset.name}</strong>
                </td>
                <td>
                  <Badge mode={dataset.mode} />
                </td>
                <td>{dataset.source}</td>
                <td className="numeric">{number(dataset.rows)}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        <p className="muted" style={{ marginTop: "var(--s4)" }}>
          This API exposes source metadata only. Refresh and upload controls are
          intentionally absent because no corresponding admin endpoints are
          available.
        </p>
        {!rows.length && (
          <Empty
            title="No dataset metadata"
            description="The dataset endpoint returned no source records."
          />
        )}
      </section>
    </QueryState>
  );
}

function Chaos({ query, connectorQuery }: { query: any; connectorQuery: any }) {
  const rules = list(query.data);
  const catalogue = list(connectorQuery.data);
  const connectors = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...rules.map(row => String(row.connector)),
            ...catalogue.map(row => String(row.connector)),
          ].filter(Boolean)
        )
      ),
    [rules, catalogue]
  );
  const [selected, setSelected] = useState("");
  const [form, setForm] = useState({ latencyMs: 0, errorRate: 0 });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!selected && connectors[0]) setSelected(connectors[0]);
  }, [connectors, selected]);
  useEffect(() => {
    const row = rules.find(item => item.connector === selected);
    setForm({
      latencyMs: Number(row?.latency_ms || 0),
      errorRate: Number(row?.error_rate || 0),
    });
  }, [rules, selected]);
  const save = async (values: { latencyMs: number; errorRate: number }) => {
    if (!selected) return;
    setBusy(true);
    try {
      await api(`/admin/chaos/${encodeURIComponent(selected)}`, "PATCH", {
        ...values,
        untilAt: null,
      });
      toast.success(`${selected} chaos rule saved`);
      await query.refetch();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  if (query.isLoading || connectorQuery.isLoading) return <Loading />;
  if (query.error)
    return (
      <ErrorState
        message={(query.error as Error).message}
        retry={() => query.refetch()}
      />
    );
  if (connectorQuery.error)
    return (
      <ErrorState
        message={(connectorQuery.error as Error).message}
        retry={() => connectorQuery.refetch()}
      />
    );
  return (
    <>
      <section className="panel settings-group">
        <h2>Simulated upstream failure</h2>
        <p>
          Inject deterministic latency or errors into simulated connectors only.
          The backend contract is a PATCH per connector; no external provider is
          contacted.
        </p>
        <Field label="Connector">
          <select
            aria-label="Chaos connector"
            value={selected}
            onChange={event => setSelected(event.target.value)}
          >
            {connectors.map(connector => (
              <option key={connector} value={connector}>
                {connector}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Error rate (0 to 1)">
          <input
            type="number"
            min="0"
            max="1"
            step="0.1"
            value={form.errorRate}
            onChange={event =>
              setForm({ ...form, errorRate: Number(event.target.value) })
            }
          />
        </Field>
        <Field label="Latency (ms)">
          <input
            type="number"
            min="0"
            max="3000"
            value={form.latencyMs}
            onChange={event =>
              setForm({ ...form, latencyMs: Number(event.target.value) })
            }
          />
        </Field>
        <div className="tag-row">
          <Button
            loading={busy}
            disabled={!selected}
            onClick={() => save(form)}
          >
            Apply simulated fault
          </Button>
          <Button
            variant="secondary"
            disabled={!selected || busy}
            onClick={() => save({ latencyMs: 0, errorRate: 0 })}
          >
            Restore connector
          </Button>
        </div>
        {!connectors.length && (
          <Empty
            title="No connector controls available"
            description="The connector catalogue returned no connectors to target."
          />
        )}
      </section>
      <section className="panel" style={{ marginTop: "var(--s6)" }}>
        <div className="panel-head">
          <h2>Current rules and circuit state</h2>
          <span className="tag">{number(rules.length)} rules</span>
        </div>
        <AdminTable caption="Chaos rules and connector circuit state">
          <thead>
            <tr>
              <th scope="col">Connector</th>
              <th className="numeric" scope="col">
                Latency
              </th>
              <th className="numeric" scope="col">
                Error rate
              </th>
              <th scope="col">Circuit</th>
              <th scope="col">Last error</th>
            </tr>
          </thead>
          <tbody>
            {rules.map((row: any) => (
              <tr key={row.connector}>
                <td>
                  <strong>{row.connector}</strong>
                </td>
                <td className="numeric">{number(row.latency_ms)} ms</td>
                <td className="numeric">
                  {(Number(row.error_rate || 0) * 100).toFixed(0)}%
                </td>
                <td>
                  <Status value={row.circuit_state || "unknown"} />
                </td>
                <td className="muted">{row.last_error || "None recorded"}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!rules.length && (
          <Empty
            title="No chaos rules saved"
            description="Use the control above to create a rule for a supported connector."
          />
        )}
      </section>
    </>
  );
}

function Watermark({ query }: { query: any }) {
  return (
    <QueryState query={query}>
      <section className="panel panel-body">
        <h2>Required attribution policy</h2>
        <p>
          The server exposes the required credit and contact policy. It cannot
          be switched off.
        </p>
        <Credit />
        <WhatsApp />
        <div className="tag-row" style={{ marginTop: "var(--s4)" }}>
          <span className="tag">
            Attribution required: {query.data?.required ? "Yes" : "Unknown"}
          </span>
          <span className="tag">
            {number(query.data?.filmRecords)} stored film records
          </span>
        </div>
      </section>
    </QueryState>
  );
}
function Users({ query }: { query: any }) {
  const rows = list(query.data);
  return (
    <QueryState query={query}>
      <section className="panel">
        <div className="panel-head">
          <h2>Platform user directory</h2>
          <span className="tag">{number(rows.length)} users</span>
        </div>
        <AdminTable caption="Platform user identities and lock state">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Platform role</th>
              <th scope="col">Failed sign-ins</th>
              <th scope="col">Lock expiry</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u: any) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.platform_role || "Workspace member"}</td>
                <td className="numeric">{number(u.failed_logins)}</td>
                <td>{formatDate(u.locked_until)}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      </section>
    </QueryState>
  );
}

function System({
  statusQuery,
  jobsQuery,
  systemQuery,
}: {
  statusQuery: any;
  jobsQuery: any;
  systemQuery: any;
}) {
  const [busy, setBusy] = useState("");
  const statusRows = Object.values(
    (statusQuery.data?.connectors || {}) as Record<string, AdminRow>
  );
  const jobs = list(jobsQuery.data);
  const run = async (job: string) => {
    setBusy(job);
    try {
      await api(`/admin/jobs/${job}/run`, "POST");
      toast.success(`${formatLabel(job)} started`);
      await jobsQuery.refetch();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy("");
    }
  };
  if (statusQuery.isLoading || jobsQuery.isLoading) return <Loading />;
  if (statusQuery.error)
    return (
      <ErrorState
        message={(statusQuery.error as Error).message}
        retry={() => statusQuery.refetch()}
      />
    );
  if (jobsQuery.error)
    return (
      <ErrorState
        message={(jobsQuery.error as Error).message}
        retry={() => jobsQuery.refetch()}
      />
    );
  return (
    <>
      <QueryState query={systemQuery}>
        <section className="panel" style={{ marginBottom: "var(--s6)" }}>
          <div className="panel-head">
            <h2>Runtime and vault</h2>
            <span className="tag">Server-reported metadata</span>
          </div>
          <p>
            Node {systemQuery.data?.node}; MCP SDK {systemQuery.data?.mcpSdk};
            protocol {systemQuery.data?.protocol}.
          </p>
          <p className="muted">
            Last-hour latency: average{" "}
            {number(systemQuery.data?.latency?.average_ms || 0)} ms, maximum{" "}
            {number(systemQuery.data?.latency?.maximum_ms || 0)} ms across{" "}
            {number(systemQuery.data?.latency?.calls || 0)} calls. These are
            observed aggregate values, not a p95 load-test result.
          </p>
          <div
            className="resource-grid"
            style={{ marginTop: "var(--s4)", marginBottom: "var(--s4)" }}
          >
            {Object.entries(systemQuery.data?.datasets || {}).map(
              ([name, value]) => {
                const source = value as any;
                return (
                  <article className="panel resource-card" key={name}>
                    <h3>{formatLabel(name)} dataset</h3>
                    <p>
                      {source.version} · {source.date}
                    </p>
                    <p className="muted">
                      {number(source.count)} source rows. {source.source}
                    </p>
                  </article>
                );
              }
            )}
          </div>
          <AdminTable caption="Workspace vault key versions — no key material is exposed">
            <thead>
              <tr>
                <th scope="col">Workspace ID</th>
                <th scope="col">Data-key version</th>
                <th scope="col">Wrapping-key version</th>
                <th scope="col">Created</th>
              </tr>
            </thead>
            <tbody>
              {(systemQuery.data?.vaultKeyVersions || []).map((row: any) => (
                <tr key={`${row.workspace_id}:${row.key_version}`}>
                  <td className="numeric">{row.workspace_id}</td>
                  <td className="numeric">{row.key_version}</td>
                  <td className="numeric">{row.kek_version}</td>
                  <td>{time(row.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </section>
      </QueryState>
      <section className="resource-grid">
        {statusRows.map((connector: any) => (
          <article className="panel resource-card" key={connector.connector}>
            <div className="resource-card-top">
              <Activity size={21} />
              <Status value={connector.status || "unknown"} />
            </div>
            <h2 className="resource-title">{connector.connector}</h2>
            <p>
              {formatLabel(connector.mode)} connector health from
              `/api/v1/status`.
            </p>
            <div className="tag-row">
              <span className="tag">
                {connector.latencyMs == null
                  ? "No sample"
                  : `${number(connector.latencyMs)} ms`}
              </span>
              <span className="tag">
                {number(connector.failureCount || 0)} failures
              </span>
            </div>
            {connector.lastError && (
              <p className="muted">{connector.lastError}</p>
            )}
          </article>
        ))}
        {!statusRows.length && (
          <Empty
            title="No health records"
            description="The public status endpoint returned no connector health rows."
          />
        )}
      </section>
      <section className="panel" style={{ marginTop: "var(--s6)" }}>
        <div className="panel-head">
          <h2>Job runs</h2>
          <span className="tag">{number(jobs.length)} recorded</span>
        </div>
        <div className="tag-row" style={{ marginBottom: "var(--s4)" }}>
          {jobNames.map(job => (
            <Button
              key={job}
              variant="secondary"
              loading={busy === job}
              onClick={() => run(job)}
            >
              <Play size={14} /> Run {formatLabel(job)}
            </Button>
          ))}
        </div>
        <AdminTable caption="Platform background job runs">
          <thead>
            <tr>
              <th scope="col">Job</th>
              <th scope="col">Status</th>
              <th scope="col">Started</th>
              <th scope="col">Finished</th>
              <th scope="col">Error</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job: any) => (
              <tr key={job.id}>
                <td className="mono">{job.job_name}</td>
                <td>
                  <Status value={job.status} />
                </td>
                <td className="muted">{time(job.started_at)}</td>
                <td className="muted">
                  {job.finished_at ? time(job.finished_at) : "Running"}
                </td>
                <td className="muted">{job.error_message || "—"}</td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
        {!jobs.length && (
          <Empty
            title="No job runs recorded"
            description="Use a supported job action above to create a run record."
          />
        )}
      </section>
    </>
  );
}

export default function AdminConsole({ segment, data }: AdminConsoleProps) {
  const resourcePath = resourceSegments.has(segment) ? segment : "workspaces";
  const resourceQuery = useApi(`/admin/${resourcePath}`);
  const workspacesQuery = useApi("/admin/workspaces");
  const connectorsQuery = useApi("/admin/connectors");
  const statusQuery = useApi("/status");
  const jobsQuery = useApi("/admin/jobs");
  const refresh = () =>
    Promise.all([
      resourceQuery.refetch(),
      workspacesQuery.refetch(),
      connectorsQuery.refetch(),
      statusQuery.refetch(),
      jobsQuery.refetch(),
    ]);
  const title = titleFor(segment);
  const descriptions: Record<string, string> = {
    "": "Tenant, catalogue, and gateway health signals exposed to the platform admin.",
    workspaces: "Review tenant records and their platform-assigned quotas.",
    plans:
      "Inspect supported quotas and assign a supported plan to a workspace.",
    connectors:
      "Inspect the catalogue modes and operations currently exposed by the gateway.",
    datasets:
      "Review bundled open-data source metadata returned by the platform API.",
    chaos:
      "Exercise deterministic simulated failures without contacting upstream providers.",
    watermark: "Review the required server-side attribution policy.",
    users: "Review user identities and sign-in lock metadata.",
    system: "Inspect connector health and run supported background jobs.",
  };
  return (
    <>
      <PageHeader
        title={title}
        description={descriptions[segment] || descriptions[""]}
        action={
          <Button variant="secondary" onClick={refresh}>
            <RefreshCw size={14} /> Refresh
          </Button>
        }
      />
      {!segment ? (
        <QueryState query={workspacesQuery}>
          <QueryState query={statusQuery}>
            <Overview
              workspaces={list(workspacesQuery.data)}
              status={statusQuery.data}
            />
          </QueryState>
        </QueryState>
      ) : segment === "workspaces" ? (
        <Workspaces query={resourceQuery} />
      ) : segment === "plans" ? (
        <Plans plansQuery={resourceQuery} workspacesQuery={workspacesQuery} />
      ) : segment === "connectors" ? (
        <Connectors query={resourceQuery} />
      ) : segment === "datasets" ? (
        <Datasets query={resourceQuery} />
      ) : segment === "chaos" ? (
        <Chaos query={resourceQuery} connectorQuery={connectorsQuery} />
      ) : segment === "watermark" ? (
        <Watermark query={resourceQuery} />
      ) : segment === "users" ? (
        <Users query={resourceQuery} />
      ) : (
        <System
          statusQuery={statusQuery}
          jobsQuery={jobsQuery}
          systemQuery={resourceQuery}
        />
      )}
    </>
  );
}
