/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Database,
  ExternalLink,
  FileCheck2,
  FlaskConical,
  HelpCircle,
  KeyRound,
  Layers3,
  LayoutDashboard,
  Link2,
  LockKeyhole,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Terminal,
  Trash2,
  Users,
  Workflow,
  X,
  Zap,
  AlertTriangle,
  RefreshCw,
  Download,
  SlidersHorizontal,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { api, useApi, list, number, time } from "../lib/api";
import { safeStorageSet } from "../lib/storage";
import {
  Logo,
  Credit,
  Button,
  Badge,
  Status,
  PageHeader,
  Modal,
  Code,
  CopyButton,
  Field,
  Empty,
  Loading,
  ErrorState,
  WhatsApp,
} from "../components/GopuraUI";
import AdminConsole from "../components/AdminConsole";
import { connectorIcons } from "./Landing";
import { CREDIT } from "@shared/credits";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { motion } from "../motion/tokens";
const navigation = [
  ["Overview", "", LayoutDashboard],
  ["Catalogue", "catalog", Layers3],
  ["Toolsets", "toolsets", Workflow],
  ["Gateway keys", "keys", KeyRound],
  ["Connections", "connections", Link2],
  ["End users", "end-users", Users],
  ["Playground", "playground", Terminal],
  ["Call logs", "logs", Activity],
  ["Usage", "usage", BarChart3],
  ["Alerts", "alerts", Bell],
  ["Audit log", "audit", ShieldCheck],
  ["Settings", "settings", Settings],
] as const;
const adminNav = [
  ["Overview", "", LayoutDashboard],
  ["Workspaces", "workspaces", Layers3],
  ["Plans", "plans", BarChart3],
  ["Connectors", "connectors", Link2],
  ["Datasets", "datasets", Database],
  ["Chaos controls", "chaos", FlaskConical],
  ["Watermark", "watermark", ShieldCheck],
  ["Users", "users", Users],
  ["System", "system", Activity],
] as const;
const parsed = (x: any) => {
  try {
    return typeof x === "string" ? JSON.parse(x) : x;
  } catch {
    return x;
  }
};
const toolName = (r: any) => r.tool_name || r.toolName || r.tool || r.name;
const modeLabel = (m: string) =>
  m === "open_data" ? "Open data" : m === "live" ? "Live" : "Simulated";
export function UsageChart({
  data,
  units = false,
}: {
  data: any[];
  units?: boolean;
}) {
  const chart = data.map(x => ({
    ...x,
    label: x.day
      ? new Date(x.day).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        })
      : x.date || x.label || x.outcome,
    calls: Number(x.calls || x.count || 0),
    units: Number(x.units || 0),
    errors: Number(x.errors || 0),
  }));
  return (
    <div
      className="chart"
      role="img"
      aria-label={
        units
          ? `Daily metered units across ${data.length} recorded days`
          : `Daily gateway calls and errors across ${data.length} recorded days`
      }
    >
      <span className="sr-only">
        {chart
          .map(
            x =>
              `${x.label}: ${units ? x.units : x.calls} ${units ? "units" : "calls"}, ${x.errors} errors`
          )
          .join("; ")}
      </span>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={chart}
          margin={{ top: 8, right: 8, left: -20, bottom: 8 }}
        >
          <CartesianGrid
            stroke="var(--line)"
            vertical={false}
            strokeDasharray="3 5"
          />
          <XAxis
            dataKey="label"
            tick={{
              fill: "var(--ink-2)",
              fontSize: 12,
              fontFamily: "var(--mono-font)",
            }}
            axisLine={false}
            tickLine={false}
            minTickGap={40}
          />
          <YAxis
            tick={{
              fill: "var(--ink-2)",
              fontSize: 12,
              fontFamily: "var(--mono-font)",
            }}
            axisLine={false}
            tickLine={false}
            domain={[0, "auto"]}
          />
          <Tooltip
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--line)",
              borderRadius: 6,
              color: "var(--ink)",
              fontSize: 13,
            }}
          />
          <Area
            type="monotone"
            dataKey={units ? "units" : "calls"}
            name={units ? "Units" : "Calls"}
            stroke="var(--primary)"
            fill="var(--primary)"
            fillOpacity={0.09}
            strokeWidth={2}
            isAnimationActive={false}
          />
          {!units && (
            <Area
              type="monotone"
              dataKey="errors"
              name="Errors"
              stroke="var(--client-err)"
              strokeDasharray="4 4"
              fill="var(--client-err)"
              fillOpacity={0}
              strokeWidth={1.5}
              isAnimationActive={false}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
function CallTable({
  calls,
  limited = false,
}: {
  calls: any[];
  limited?: boolean;
}) {
  return (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label="Scrollable recent gateway calls table"
    >
      <table className="data-table">
        <caption className="sr-only">Recent gateway calls</caption>
        <thead>
          <tr>
            <th scope="col">Tool</th>
            <th scope="col">Outcome</th>
            <th scope="col">Transport</th>
            <th className="numeric" scope="col">
              Latency
            </th>
            <th className="numeric" scope="col">
              Units
            </th>
            <th scope="col">Time</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {calls.map(r => (
            <tr key={r.id}>
              <td className="tool-name">
                <Link to={`/app/logs/${r.id}`}>{toolName(r)}</Link>
              </td>
              <td>
                <Status value={r.outcome} />
              </td>
              <td className="muted">{r.transport || "MCP"}</td>
              <td className="numeric">
                {number(r.latency_ms || r.latencyMs)}{" "}
                <span className="muted">ms</span>
              </td>
              <td className="numeric">{r.units}</td>
              <td className="mono muted">
                {time(r.created_at || r.createdAt)}
              </td>
              <td>
                <Link
                  className="icon-button"
                  aria-label={`View call ${r.id}`}
                  to={`/app/logs/${r.id}`}
                >
                  <ChevronRight size={15} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!calls.length && (
        <Empty
          title="No calls in this view"
          description="Run a tool in the playground to see its trace here."
          action={
            <Link to="/app/playground" className="btn secondary">
              Open playground
            </Link>
          }
        />
      )}
    </div>
  );
}
function Trace({ stages }: { stages: any[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [replay, setReplay] = useState(0);
  useGSAP(
    () => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        gsap.from(".trace-stage", {
          opacity: 0.3,
          y: motion.offset,
          duration: motion.md,
          stagger: 0.08,
          ease: motion.enter,
        });
    },
    { scope: root, dependencies: [replay], revertOnUpdate: true }
  );
  return (
    <div ref={root}>
      <div
        className="panel-head"
        style={{ paddingLeft: 0, paddingRight: 0, marginBottom: "var(--s4)" }}
      >
        <h2>Through the gate</h2>
        <Button variant="ghost" onClick={() => setReplay(x => x + 1)}>
          <PlayIcon /> Replay trace
        </Button>
      </div>
      <div className="trace-list">
        {stages.map((s, i) => (
          <div className="trace-stage" key={i}>
            <CheckCircle2 size={16} />
            <span>{String(s.stage || s.name).replaceAll("_", " ")}</span>
            <span>{s.durationMs ?? s.duration_ms ?? 0} ms</span>
          </div>
        ))}
      </div>
    </div>
  );
}
function PlayIcon() {
  return <Radio size={14} />;
}
export default function Console({ admin = false }: { admin?: boolean }) {
  const nav = useNavigate();
  const loc = useLocation();
  const qc = useQueryClient();
  const boot = useApi("/bootstrap");
  const catalogue = useApi("/catalog");
  const overview = useApi("/overview");
  const usage = useApi("/usage");
  const [sidebar, setSidebar] = useState(false);
  const [banner, setBanner] = useState(true);
  const [command, setCommand] = useState(false);
  const [searchCommand, setSearchCommand] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [modal, setModal] = useState("");
  const [form, setForm] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState<{
    title: string;
    path: string;
    method?: string;
    body?: unknown;
    description?: string;
    success?: string;
  } | null>(null);
  const [filter, setFilter] = useState("");
  const [mode, setMode] = useState("all");
  const [tab, setTab] = useState("Workspace");
  const [jsonInput, setJsonInput] = useState("{}");
  const [result, setResult] = useState<any>(null);
  const [runError, setRunError] = useState("");
  const [detailed, setDetailed] = useState<any>(null);
  const [toolSelected, setToolSelected] = useState("");
  const [period, setPeriod] = useState("45");
  const prefix = admin ? "/admin" : "/app";
  const segment =
    loc.pathname.slice(prefix.length).replace(/^\//, "").split("/")[0] || "";
  const detailId = loc.pathname
    .slice(prefix.length)
    .replace(/^\//, "")
    .split("/")[1];
  const data = boot.data;
  const tools = list(catalogue.data);
  const role = data?.user?.role || "analyst";
  const canEdit = ["owner", "admin", "developer"].includes(role);
  const canSecure = ["owner", "admin"].includes(role);
  const rows = data?.logs || [];
  const toolsets = data?.toolsets || [];
  const keys = data?.keys || [];
  const connections = data?.connections || [];
  const endUsers = data?.endUsers || [];
  const alerts = data?.alerts || [];
  const audit = data?.audit || [];
  const workspace = data?.workspace || {};
  const o = overview.data || data?.overview || {};
  const k = o.kpis || {};
  const quota = Number(workspace.quota || k.quota || 100000);
  const units = usage.data?.quota?.used ?? k.units ?? 0;
  const grouped = useMemo(
    () =>
      Array.from(new Set(tools.map((t: any) => t.connector))).map(
        (name: any) => ({
          name,
          slug: String(name).toLowerCase(),
          tools: tools.filter((t: any) => t.connector === name),
        })
      ),
    [tools]
  );
  const selectedToolset = toolsets.find(
    (t: any) => String(t.id) === String(form.toolsetId || toolsets[0]?.id)
  );
  const permittedToolNames = useMemo(() => {
    const names = parsed(selectedToolset?.tool_names);
    return Array.isArray(names) ? names.map(String) : [];
  }, [selectedToolset?.id, selectedToolset?.tool_names]);
  const playgroundTools = useMemo(
    () => tools.filter((t: any) => permittedToolNames.includes(t.name)),
    [tools, permittedToolNames]
  );
  const activeTool =
    playgroundTools.find(
      (t: any) =>
        t.name === (toolSelected || new URLSearchParams(loc.search).get("tool"))
    ) || playgroundTools[0];
  useEffect(() => {
    if (boot.error && (boot.error as any).status === 401)
      nav("/login", { replace: true });
  }, [boot.error]);
  useEffect(() => {
    setFilter("");
    setDetailed(null);
    setSidebar(false);
    setMode("all");
    if (segment === "catalog" && detailId)
      api(`/catalog/${detailId}`)
        .then(setDetailed)
        .catch(e => toast.error(e.message));
    if (segment === "logs" && detailId)
      api(`/logs/${detailId}`)
        .then(setDetailed)
        .catch(e => toast.error(e.message));
    if (segment === "toolsets" && detailId)
      Promise.all([
        api(`/toolsets/${detailId}`),
        api(`/toolsets/${detailId}/versions`),
      ])
        .then(([detail, versions]) =>
          setDetailed({ ...detail, versions: list(versions) })
        )
        .catch(e => toast.error(e.message));
  }, [loc.pathname]);
  useEffect(() => {
    if (activeTool)
      setJsonInput(JSON.stringify(activeTool.inputExample || {}, null, 2));
  }, [activeTool?.name]);
  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setCommand(x => !x);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
  async function refresh() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["/bootstrap"] }),
      qc.invalidateQueries({ queryKey: ["/overview"] }),
      qc.invalidateQueries({ queryKey: ["/usage"] }),
    ]);
    if (segment === "toolsets" && detailId) {
      const [detail, versions] = await Promise.all([
        api(`/toolsets/${detailId}`),
        api(`/toolsets/${detailId}/versions`),
      ]);
      setDetailed({ ...detail, versions: list(versions) });
    }
  }
  function open(kind: string, initial: any = {}) {
    setModal(kind);
    setForm(initial);
    setFormError("");
    setSecret("");
  }
  async function save() {
    setBusy(true);
    setFormError("");
    try {
      if (modal === "toolset") {
        const payload = {
          name: form.name,
          slug: form.slug,
          toolNames: form.toolNames || [],
          ...(canSecure ? { writeEnabled: !!form.writeEnabled } : {}),
        };
        await api(
          form.id ? `/toolsets/${form.id}` : "/toolsets",
          form.id ? "PATCH" : "POST",
          payload
        );
      }
      if (modal === "key") {
        const r = await api("/keys", "POST", {
          toolsetId: form.toolsetId || toolsets[0]?.id,
          environment: form.environment || "test",
          expiresAt: form.expiresAt || null,
          scopes: form.writeScope
            ? ["tools:read", "tools:write"]
            : ["tools:read"],
          password: form.password,
        });
        setSecret(r.secret);
        setBusy(false);
        await refresh();
        return;
      }
      if (modal === "connection")
        await api("/connections", "POST", {
          connector: form.connector || "IndiaMART",
          label: form.label,
          secret: form.secret,
          password: form.password,
        });
      if (modal === "rotate")
        await api(`/connections/${form.id}`, "PATCH", {
          secret: form.secret,
          password: form.password,
        });
      if (modal === "end-user")
        await api("/end-users", "POST", {
          displayName: form.displayName,
          externalId: form.externalId,
        });
      if (modal === "alert")
        await api("/alerts", "POST", {
          kind: form.kind || "quota",
          message: form.message,
          status: "open",
        });
      if (modal === "invite") {
        const r = await api("/team/invite", "POST", form);
        if (r.demoLink) {
          setForm({ ...form, demoLink: r.demoLink });
          await refresh();
          setBusy(false);
          return;
        }
      }
      toast.success("Saved to your workspace");
      setModal("");
      await refresh();
    } catch (e: any) {
      setFormError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function runTool() {
    setBusy(true);
    setRunError("");
    setResult(null);
    try {
      const input = JSON.parse(jsonInput);
      const r = await api("/playground", "POST", {
        tool: activeTool?.name,
        input,
        toolsetId: form.toolsetId || toolsets[0]?.id,
        keyId: form.keyId || keys.find((k: any) => !k.revoked_at)?.id,
      });
      setResult(r);
      await refresh();
    } catch (e: any) {
      setRunError(e.message);
    } finally {
      setBusy(false);
    }
  }
  const selectedNames = parsed(form.toolNames) || [];
  const current = detailed?.item || detailed;
  const navItems = admin ? adminNav : navigation;
  if (boot.isLoading) return <Loading />;
  if (boot.error)
    return (
      <ErrorState
        message={(boot.error as Error).message}
        retry={() => boot.refetch()}
      />
    );
  let content: React.ReactNode;
  if (admin) {
    content = <AdminConsole segment={segment} data={data} />;
  } else if (segment === "") {
    const outcomes = o.chart || [];
    const errors = outcomes.reduce(
      (sum: number, r: any) =>
        sum + (r.outcome !== "ok" ? Number(r.count || 0) : 0),
      0
    );
    const count = Number(k.calls || 0);
    content = (
      <>
        <div className="overview-greeting">
          <span className="dot" /> YOUR GATEWAY AT A GLANCE
        </div>
        <PageHeader
          title="Workspace overview"
          description="Every agent. Every tool. Every call, accounted for."
          action={
            <div className="tag-row">
              <select
                aria-label="Overview time period"
                value={period}
                onChange={e => setPeriod(e.target.value)}
                style={{ width: "auto" }}
              >
                <option value="45">Last 45 days</option>
                <option value="7">Last 7 days</option>
                <option value="1">Today</option>
              </select>
              <Link to="/app/playground" className="btn primary">
                <Terminal size={15} /> Open playground
              </Link>
            </div>
          }
        />
        <div className="kpi-grid">
          <KPI
            title="Total tool calls"
            value={number(count)}
            icon={Activity}
            meta="Recorded gateway requests"
          />
          <KPI
            title="Units used"
            value={number(units)}
            icon={Zap}
            meta={`of ${number(quota)} monthly units`}
            progress={Math.min((Number(units) / quota) * 100, 100)}
          />
          <KPI
            title="Error rate"
            value={`${count ? ((errors / count) * 100).toFixed(1) : "0.0"}%`}
            icon={ShieldCheck}
            meta="All refusal and failure outcomes"
          />
          <KPI
            title="p95 latency"
            value={number(k.p95Ms || 0)}
            suffix="ms"
            icon={Clock}
            meta="Gateway + connector latency"
          />
        </div>
        <div className="overview-grid">
          <section className="panel">
            <div className="panel-head">
              <h2>Tool calls over time</h2>
              <div className="chart-legend">
                <span>
                  <i className="dot" style={{ background: "var(--primary)" }} />{" "}
                  Calls
                </span>
                <span>
                  <i className="dot err" /> Errors
                </span>
              </div>
            </div>
            <UsageChart
              data={(usage.data?.chart || []).slice(
                period === "45" ? -45 : period === "7" ? -7 : -1
              )}
            />
            <div className="table-footer">
              <span>All tools · both environments</span>
              <Link to="/app/usage" className="text-link">
                View usage <ArrowRight size={13} />
              </Link>
            </div>
          </section>
          <section className="panel">
            <div className="panel-head">
              <h2>Most-used tools</h2>
              <Link to="/app/catalog" className="text-link">
                Catalogue <ArrowUpRight size={13} />
              </Link>
            </div>
            <div className="panel-body">
              {(o.topTools || []).map((t: any) => {
                const I =
                  connectorIcons[toolName(t)?.split("_")[0]] || Workflow;
                return (
                  <div key={toolName(t)} className="tool-ranking">
                    <div>
                      <I size={18} />
                      <div>
                        <code>{toolName(t)}</code>
                        <div className="ranking-bar">
                          <span
                            style={{
                              width: `${Math.max(10, (Number(t.calls) / Math.max(count / 3, 1)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    <span>{number(t.calls)}</span>
                  </div>
                );
              })}
              {!(o.topTools || []).length && (
                <Empty
                  title="Tools ready to work"
                  description="Your first call will appear here."
                />
              )}
            </div>
          </section>
        </div>
        {alerts
          .filter((a: any) => a.status === "open")
          .slice(0, 1)
          .map((a: any) => (
            <div className="alert-inline" key={a.id}>
              <AlertTriangle size={18} />
              <div>
                <strong>
                  {a.kind === "quota"
                    ? "Keep an eye on your workspace"
                    : a.kind.replaceAll("_", " ")}
                </strong>
                <p>{a.message}</p>
              </div>
              <Link to="/app/alerts" className="btn ghost">
                View alerts <ArrowRight size={14} />
              </Link>
            </div>
          ))}
        <section className="panel">
          <div className="panel-head">
            <h2>Recent calls</h2>
            <Link to="/app/logs" className="text-link">
              View all logs <ArrowRight size={14} />
            </Link>
          </div>
          <CallTable calls={(o.recentCalls || rows).slice(0, 6)} />
          <div className="table-footer">
            <span>
              <LockKeyhole size={12} /> Payloads redacted before storage
            </span>
            <span>Times in IST</span>
          </div>
        </section>
        <div className="alert-inline" style={{ marginTop: "var(--s6)" }}>
          <Layers3 size={20} />
          <div>
            <strong>Your agent's next step</strong>
            <p>Build a toolset, create a key, and connect your MCP client.</p>
          </div>
          <Link to="/app/toolsets" className="btn secondary">
            Manage toolsets <ArrowRight size={14} />
          </Link>
        </div>
      </>
    );
  } else if (segment === "catalog") {
    if (detailId && current) {
      const t = current;
      content = (
        <>
          <Link className="text-link" to="/app/catalog">
            <ArrowLeft size={14} /> Back to catalogue
          </Link>
          <PageHeader
            title={t.name || detailId}
            description={t.description}
            action={
              canEdit ? (
                <Link
                  to={`/app/playground?tool=${detailId}`}
                  className="btn primary"
                >
                  Try this tool <Terminal size={15} />
                </Link>
              ) : undefined
            }
          />
          <div className="tag-row" style={{ marginBottom: "var(--s6)" }}>
            <Badge mode={modeLabel(t.mode)} />
            <span className="tag">{t.units} units / call</span>
            <span className="tag">{t.write ? "Write tool" : "Read only"}</span>
            <span className="tag">Idempotent</span>
          </div>
          <div className="detail-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>Input schema</h2>
              </div>
              <div className="panel-body">
                <Code value={JSON.stringify(t.inputSchema || {}, null, 2)} />
              </div>
            </section>
            <section className="panel">
              <div className="panel-head">
                <h2>Example input</h2>
              </div>
              <div className="panel-body">
                <Code value={JSON.stringify(t.inputExample || {}, null, 2)} />
                <p style={{ marginTop: "var(--s4)" }}>
                  Open datasets are marked samples. Simulated connectors never
                  contact upstream providers.
                </p>
              </div>
            </section>
          </div>
        </>
      );
    } else {
      const filtered = tools.filter(
        (t: any) =>
          `${t.name} ${t.connector} ${t.description}`
            .toLowerCase()
            .includes(filter.toLowerCase()) &&
          (mode === "all" || t.mode === mode)
      );
      content = (
        <div className="catalog-console">
          <PageHeader
            title="Tool catalogue"
            description={`${tools.length} tools across ${grouped.length} Indian business connectors. Choose only what your agent needs.`}
          />
          <div className="filter-bar">
            <div className="search-field">
              <Search size={16} />
              <input
                aria-label="Search tools"
                placeholder="Search connectors, tools or operations…"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            </div>
            {[
              ["all", "All tools"],
              ["open_data", "Open data"],
              ["simulated", "Simulated"],
            ].map(([v, l]) => (
              <button
                key={v}
                aria-pressed={mode === v}
                onClick={() => setMode(v)}
                className={`filter-pill ${mode === v ? "active" : ""}`}
              >
                {l}
              </button>
            ))}
          </div>
          <div className="resource-grid">
            {grouped
              .filter(c => filtered.some((t: any) => t.connector === c.name))
              .map(c => {
                const Icon = connectorIcons[c.slug] || Workflow;
                return (
                  <section key={c.slug} className="panel">
                    <div className="panel-head">
                      <h2
                        style={{
                          display: "flex",
                          gap: "var(--s2)",
                          alignItems: "center",
                        }}
                      >
                        <Icon size={18} />
                        {c.name}
                      </h2>
                      <span className="tag">{c.tools.length} tools</span>
                    </div>
                    {filtered
                      .filter((t: any) => t.connector === c.name)
                      .map((t: any) => (
                        <Link
                          key={t.name}
                          to={`/app/catalog/${t.name}`}
                          className="catalog-tool-row"
                        >
                          <div>
                            <code>{t.name}</code>
                            <p>{t.description}</p>
                            <div
                              className="tag-row"
                              style={{ marginTop: "var(--s2)" }}
                            >
                              <Badge mode={modeLabel(t.mode)} />
                              <span className="tag">{t.units} units</span>
                            </div>
                          </div>
                          <ChevronRight size={16} />
                        </Link>
                      ))}
                  </section>
                );
              })}
          </div>
          {!filtered.length && (
            <Empty
              title="No matching tools"
              description="Try another search or remove a filter."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFilter("");
                    setMode("all");
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          )}
        </div>
      );
    }
  } else if (segment === "toolsets") {
    if (detailId && current) {
      const names = parsed(current.tool_names) || [];
      const versions = list(detailed?.versions);
      const endpoint = `${window.location.origin}/mcp/t/${current.slug}`;
      content = (
        <>
          <Link to="/app/toolsets" className="text-link">
            <ArrowLeft size={14} /> All toolsets
          </Link>
          <PageHeader
            title={current.name}
            description={`${names.length} scoped tools · ${current.write_enabled ? "Writes enabled" : "Read only"}`}
            action={
              <div className="tag-row">
                {canEdit && (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      open("toolset", {
                        id: current.id,
                        name: current.name,
                        slug: current.slug,
                        toolNames: names,
                        writeEnabled: !!current.write_enabled,
                      })
                    }
                  >
                    <SlidersHorizontal size={15} /> Edit toolset
                  </Button>
                )}
                <CopyButton value={endpoint} label="Copy endpoint" />
              </div>
            }
          />
          <div className="detail-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>Included tools</h2>
              </div>
              {names.map((n: string) => (
                <Link
                  className="catalog-tool-row"
                  to={`/app/catalog/${n}`}
                  key={n}
                >
                  <code>{n}</code>
                  <ChevronRight size={15} />
                </Link>
              ))}
            </section>
            <div>
              <Code
                value={JSON.stringify(
                  {
                    mcpServers: {
                      gopura: {
                        url: endpoint,
                        headers: { Authorization: "Bearer ${GOPURA_KEY}" },
                      },
                    },
                  },
                  null,
                  2
                )}
                language="MCP CLIENT CONFIGURATION"
              />
              {canEdit && (
                <Button
                  style={{ marginTop: "var(--s6)" }}
                  onClick={() =>
                    open("key", { toolsetId: current.id, environment: "test" })
                  }
                >
                  <Plus size={16} /> Create a key for this toolset
                </Button>
              )}
            </div>
          </div>
          <section className="panel" style={{ marginTop: "var(--s6)" }}>
            <div className="panel-head">
              <div>
                <h2>Version history</h2>
                <p className="muted">
                  Configuration snapshots only. Credentials are never included.
                </p>
              </div>
              <span className="tag">
                {detailed
                  ? `${versions.length} snapshots`
                  : "Loading snapshots"}
              </span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <caption className="sr-only">
                  Toolset configuration versions
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Version</th>
                    <th scope="col">Configuration</th>
                    <th scope="col">Created</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((version: any) => {
                    const snapshot = parsed(version.snapshot) || {};
                    const writeEnabled =
                      Number(version.write_enabled) === 1 ||
                      snapshot.writeEnabled === true;
                    const canRestore =
                      canEdit && (role !== "developer" || !writeEnabled);
                    return (
                      <tr key={version.id}>
                        <td className="mono">v{version.version}</td>
                        <td>
                          <strong>{version.name}</strong>
                          <div className="muted">
                            {Array.isArray(parsed(version.tool_names))
                              ? parsed(version.tool_names).length
                              : 0}{" "}
                            tools ·{" "}
                            {writeEnabled ? "writes enabled" : "read only"}
                          </div>
                        </td>
                        <td className="mono muted">
                          {time(version.created_at)}
                        </td>
                        <td>
                          {canRestore ? (
                            <Button
                              variant="secondary"
                              onClick={() =>
                                setConfirm({
                                  title: `Restore toolset version v${version.version}?`,
                                  path: `/toolsets/${current.id}/restore`,
                                  method: "POST",
                                  body: { versionId: version.id },
                                  description:
                                    "This replaces the current toolset configuration with the selected workspace snapshot.",
                                  success: "Toolset restored",
                                })
                              }
                            >
                              <RefreshCw size={14} /> Restore
                            </Button>
                          ) : writeEnabled && role === "developer" ? (
                            <span className="muted">
                              Admin required for writes
                            </span>
                          ) : (
                            <span className="muted">View only</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!detailed && <Loading />}
              {detailed && !versions.length && (
                <Empty
                  title="No saved versions yet"
                  description="New toolsets and future edits will appear here."
                />
              )}
            </div>
          </section>
        </>
      );
    } else
      content = (
        <>
          <PageHeader
            title="Toolsets"
            description="Give each agent a focused set of tools and its own MCP endpoint."
            action={
              canEdit ? (
                <Button onClick={() => open("toolset", { toolNames: [] })}>
                  <Plus size={16} /> Build a toolset
                </Button>
              ) : undefined
            }
          />
          <div className="resource-grid">
            {toolsets.map((t: any) => {
              const names = parsed(t.tool_names) || [];
              return (
                <section className="panel resource-card" key={t.id}>
                  <div className="resource-card-top">
                    <Workflow size={22} />
                    <span className="tag">{names.length} tools</span>
                  </div>
                  <h2 className="resource-title">{t.name}</h2>
                  <p>
                    {t.write_enabled
                      ? "Writes explicitly enabled"
                      : "Read-only access. Writes disabled."}
                  </p>
                  <div className="tag-row">
                    {Array.from(
                      new Set<string>(names.map((n: string) => n.split("_")[0]))
                    )
                      .slice(0, 4)
                      .map((n: string) => (
                        <span className="tag mono" key={n}>
                          {n.split("_")[0]}
                        </span>
                      ))}
                    {names.length > 4 && (
                      <span className="tag">+{names.length - 4}</span>
                    )}
                  </div>
                  <div className="code-block panel-body">
                    <code>/mcp/t/{t.slug}</code>
                  </div>
                  <div className="card-footer">
                    <Link className="text-link" to={`/app/toolsets/${t.id}`}>
                      Configure toolset{" "}
                      <span className="sr-only">{t.name}</span>
                      <ArrowRight size={14} />
                    </Link>
                    <CopyButton
                      value={`${window.location.origin}/mcp/t/${t.slug}`}
                      label="Copy"
                    />
                  </div>
                </section>
              );
            })}
          </div>
          {!toolsets.length && (
            <Empty
              title="Your first toolset"
              description="Bundle a few read-only tools for your agent."
              action={
                canEdit ? (
                  <Button onClick={() => open("toolset")}>Build toolset</Button>
                ) : undefined
              }
            />
          )}
        </>
      );
  } else if (segment === "keys")
    content = (
      <>
        <PageHeader
          title="Gateway keys"
          description="Scoped credentials for your agents. Secrets are shown once, then stored hashed."
          action={
            canEdit ? (
              <Button
                onClick={() =>
                  open("key", {
                    environment: "test",
                    toolsetId: toolsets[0]?.id,
                  })
                }
              >
                <Plus size={16} /> Create a key
              </Button>
            ) : undefined
          }
        />
        <div className="alert-inline">
          <LockKeyhole size={17} />
          <div>
            Keys are write-only. Only their prefix and last four characters are
            visible after creation.
          </div>
        </div>
        <section className="panel">
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Scrollable gateway keys table"
          >
            <table className="data-table">
              <caption className="sr-only">
                Gateway keys for the current workspace
              </caption>
              <thead>
                <tr>
                  <th scope="col">Gateway key</th>
                  <th scope="col">Toolset</th>
                  <th scope="col">Environment</th>
                  <th scope="col">Status</th>
                  <th scope="col">Expires</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((key: any) => (
                  <tr key={key.id}>
                    <td className="mono">
                      {key.prefix}••••••{key.last_four}
                    </td>
                    <td>
                      {toolsets.find((t: any) => t.id === key.toolset_id)
                        ?.name || "Scoped toolset"}
                    </td>
                    <td>
                      <span className="tag">{key.environment}</span>
                    </td>
                    <td>
                      <Status value={key.revoked_at ? "revoked" : "active"} />
                    </td>
                    <td className="muted">
                      {key.expires_at
                        ? new Date(key.expires_at).toLocaleDateString("en-IN")
                        : "No expiry"}
                    </td>
                    <td>
                      {canEdit && !key.revoked_at && (
                        <Button
                          variant="ghost"
                          onClick={() =>
                            setConfirm({
                              title: "Revoke this gateway key?",
                              path: `/keys/${key.id}/revoke`,
                            })
                          }
                        >
                          <Trash2 size={14} /> Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!keys.length && (
            <Empty
              title="No gateway keys yet"
              description="Create a toolset, then issue a scoped key for your agent."
            />
          )}
        </section>
        <section className="panel" style={{ marginTop: "var(--s6)" }}>
          <div className="panel-head">
            <h2>MCP client authentication</h2>
          </div>
          <div className="panel-body">
            <p>
              Use an Authorization bearer header with a gateway key, or connect
              through the gateway's OAuth consent flow.
            </p>
            <Link
              className="text-link"
              style={{ marginTop: "var(--s4)" }}
              to="/docs#oauth"
            >
              Read the authentication reference <ArrowUpRight size={14} />
            </Link>
          </div>
        </section>
      </>
    );
  else if (segment === "connections")
    content = (
      <>
        <PageHeader
          title="Connections"
          description="Your upstream credentials, locked away. Encrypted at rest and never readable."
          action={
            canSecure ? (
              <Button
                onClick={() => open("connection", { connector: "IndiaMART" })}
              >
                <Plus size={16} /> Add connection
              </Button>
            ) : undefined
          }
        />
        <div className="resource-grid">
          {connections.map((c: any) => {
            const I =
              connectorIcons[String(c.connector).toLowerCase()] || Link2;
            return (
              <section key={c.id} className="panel resource-card">
                <div className="resource-card-top">
                  <I size={23} />
                  <Badge mode="Simulated" />
                </div>
                <h3>{c.label || c.connector}</h3>
                <p>{c.connector} · encrypted API credential</p>
                <code className="muted">••••••••{c.last_four}</code>
                <Status value="connected" />
                <p>
                  Updated{" "}
                  {new Date(c.updated_at || c.created_at).toLocaleDateString(
                    "en-IN"
                  )}
                </p>
                <div className="card-footer">
                  {canSecure && (
                    <>
                      <Button
                        variant="ghost"
                        onClick={() => open("rotate", { id: c.id })}
                      >
                        <RefreshCw size={14} /> Rotate
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Delete ${c.label}`}
                        onClick={() =>
                          setConfirm({
                            title: "Delete this connection?",
                            path: `/connections/${c.id}`,
                            method: "DELETE",
                          })
                        }
                      >
                        <Trash2 size={15} />
                      </Button>
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </div>
        {!connections.length && (
          <Empty
            title="The vault is ready"
            description="Add an upstream credential to your workspace. It is encrypted and never shown again."
            action={
              canSecure ? (
                <Button onClick={() => open("connection")}>
                  Add connection
                </Button>
              ) : undefined
            }
          />
        )}
        <section className="panel" style={{ marginTop: "var(--s6)" }}>
          <div className="panel-head">
            <h2>
              <Database size={16} /> Tally bridge
            </h2>
            <Badge mode="Simulated" />
          </div>
          <div className="panel-body">
            <p>
              The bridge connects outbound from the PC running TallyPrime. Only
              allowlisted read-only XML operations are forwarded.
            </p>
            <Code
              language="TERMINAL"
              value="GOPURA_URL=https://your-gateway GOPURA_BRIDGE_TOKEN=your_token npx tsx examples/tally-bridge/index.ts"
            />
            <Link
              className="text-link"
              style={{ marginTop: "var(--s4)" }}
              to="/docs#tally"
            >
              Bridge setup and offline behavior <ArrowUpRight size={14} />
            </Link>
          </div>
        </section>
      </>
    );
  else if (segment === "end-users")
    content = (
      <>
        <PageHeader
          title="End users"
          description="Connected accounts and explicit consent for your customers' documents."
          action={
            canEdit ? (
              <Button onClick={() => open("end-user")}>
                <Plus size={16} /> Add end user
              </Button>
            ) : undefined
          }
        />
        <section className="panel">
          <div
            className="table-wrap"
            tabIndex={0}
            role="region"
            aria-label="Scrollable end users table"
          >
            <table className="data-table">
              <caption className="sr-only">
                End users and consent status
              </caption>
              <thead>
                <tr>
                  <th scope="col">End user</th>
                  <th scope="col">External ID</th>
                  <th scope="col">Consent</th>
                  <th scope="col">Data mode</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {endUsers.map((u: any) => (
                  <tr key={u.id}>
                    <td>{u.display_name}</td>
                    <td className="mono muted">{u.external_id}</td>
                    <td>
                      <Status
                        value={u.consented ? "active" : "not consented"}
                      />
                    </td>
                    <td>
                      <Badge mode="Simulated" />
                    </td>
                    <td>
                      {canEdit && (
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            try {
                              if (u.consented) {
                                await api(`/end-users/${u.id}`, "PATCH", {
                                  displayName: u.display_name,
                                  consented: false,
                                });
                                toast.success("Consent revoked");
                                refresh();
                              } else {
                                const r = await api("/connect-links", "POST", {
                                  endUserId: u.id,
                                  purpose:
                                    "Read documents for your accounting assistant",
                                });
                                await navigator.clipboard.writeText(
                                  window.location.origin + (r.link || r.url)
                                );
                                toast.success("Single-use consent link copied");
                              }
                            } catch (e: any) {
                              toast.error(e.message);
                            }
                          }}
                        >
                          {u.consented
                            ? "Revoke consent"
                            : "Create connect link"}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!endUsers.length && (
            <Empty
              title="No connected end users"
              description="Add a person and create a consent link before an agent accesses documents."
            />
          )}
        </section>
      </>
    );
  else if (segment === "playground")
    content = (
      <>
        <PageHeader
          title="Playground"
          description={
            canEdit
              ? "Run a real gateway call. Inspect the response, units and trace it leaves behind."
              : "Your Analyst role can inspect tool schemas. Running calls requires Developer access."
          }
        />
        <div className="playground-layout">
          <section className="panel">
            <div className="panel-head">
              <h2>Request</h2>
              <span className="tag">REST gateway</span>
            </div>
            <div className="panel-body playground-form">
              <Field label="Toolset">
                <select
                  value={form.toolsetId || toolsets[0]?.id || ""}
                  onChange={e =>
                    setForm({ ...form, toolsetId: Number(e.target.value) })
                  }
                >
                  {toolsets.map((t: any) => (
                    <option value={t.id} key={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tool">
                <select
                  value={activeTool?.name || ""}
                  onChange={e => setToolSelected(e.target.value)}
                >
                  {playgroundTools.map((t: any) => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="tag-row" style={{ marginBottom: "var(--s5)" }}>
                <Badge mode={modeLabel(activeTool?.mode)} />
                <span className="tag">{activeTool?.units} units / call</span>
                {activeTool?.write && (
                  <span className="tag">Write · requires scope</span>
                )}
              </div>
              <div
                className="panel-head"
                style={{ padding: 0, border: 0, marginBottom: "var(--s3)" }}
              >
                <h3>Input JSON</h3>
                <Button
                  variant="ghost"
                  onClick={() =>
                    setJsonInput(
                      JSON.stringify(activeTool?.inputExample || {}, null, 2)
                    )
                  }
                >
                  Use example
                </Button>
              </div>
              <Code
                editable
                value={jsonInput}
                onChange={setJsonInput}
                language="INPUT JSON"
              />
              {canEdit ? (
                <Button
                  style={{ width: "100%", marginTop: "var(--s5)" }}
                  loading={busy}
                  disabled={!activeTool || !selectedToolset}
                  title={
                    !activeTool
                      ? "The selected toolset has no permitted catalogue tools."
                      : undefined
                  }
                  onClick={runTool}
                >
                  <PlayIcon /> Run tool
                </Button>
              ) : (
                <>
                  <Button
                    style={{ width: "100%", marginTop: "var(--s5)" }}
                    disabled
                    title="Analysts can inspect tool schemas but cannot run gateway calls."
                  >
                    <PlayIcon /> Run tool
                  </Button>
                  <p className="form-error" role="status">
                    Analyst access is read-only: running gateway calls requires
                    Developer, Admin, or Owner access.
                  </p>
                </>
              )}
            </div>
          </section>
          <section className="panel playground-result">
            <div className="panel-head">
              <h2>Response</h2>
              {result && <Status value="ok" />}
              {busy && <span className="muted">Executing…</span>}
            </div>
            <div className="panel-body">
              {result ? (
                <>
                  <div
                    className="tag-row"
                    style={{ marginBottom: "var(--s4)" }}
                  >
                    <span className="tag">
                      {result.usage?.units || 0} units
                    </span>
                    <Badge
                      mode={modeLabel(result.usage?.mode || activeTool?.mode)}
                    />
                    <span className="tag">Logged</span>
                  </div>
                  <Code
                    value={JSON.stringify(
                      result.data || result.output || result,
                      null,
                      2
                    )}
                  />
                  <Link
                    className="text-link"
                    style={{ marginTop: "var(--s5)" }}
                    to="/app/logs"
                  >
                    View this call in logs <ArrowRight size={15} />
                  </Link>
                </>
              ) : runError ? (
                <ErrorState message={runError} retry={runTool} />
              ) : (
                <Empty
                  title="The other side of the gate"
                  description={
                    canEdit
                      ? activeTool
                        ? "Choose a permitted tool and run the example. Your response and usage will appear here."
                        : "The selected toolset has no permitted catalogue tools."
                      : "Analyst access is read-only. Ask a workspace owner for Developer access to run gateway calls."
                  }
                />
              )}
            </div>
          </section>
        </div>
      </>
    );
  else if (segment === "logs") {
    if (detailId && current) {
      content = (
        <>
          <Link to="/app/logs" className="text-link">
            <ArrowLeft size={14} /> Back to logs
          </Link>
          <PageHeader
            title={`Call trace #${current.id}`}
            description={toolName(current)}
            action={
              canEdit ? (
                <Link
                  className="btn primary"
                  to={`/app/playground?tool=${toolName(current)}`}
                >
                  Replay in playground <ArrowRight size={15} />
                </Link>
              ) : undefined
            }
          />
          <div className="detail-grid">
            <section className="panel panel-body">
              <div className="detail-metadata">
                <div>
                  <dt>Outcome</dt>
                  <dd>
                    <Status value={current.outcome} />
                  </dd>
                </div>
                <div>
                  <dt>Units</dt>
                  <dd>{current.units}</dd>
                </div>
                <div>
                  <dt>Latency</dt>
                  <dd>{current.latency_ms} ms</dd>
                </div>
                <div>
                  <dt>Transport</dt>
                  <dd>{current.transport}</dd>
                </div>
              </div>
              <Trace stages={detailed.stages || current.stages || []} />
            </section>
            <section className="panel panel-body">
              {role === "analyst" ? (
                <Empty
                  title="Metadata-only access"
                  description="Your Analyst role does not have permission to view call payloads."
                />
              ) : (
                <>
                  <h3 style={{ marginBottom: "var(--s4)" }}>
                    Redacted request and response
                  </h3>
                  <Code
                    value={JSON.stringify(
                      {
                        input: parsed(current.redacted_input),
                        output: parsed(current.redacted_output),
                      },
                      null,
                      2
                    )}
                  />
                  <p
                    style={{
                      marginTop: "var(--s4)",
                      fontSize: "var(--text-label)",
                    }}
                  >
                    <LockKeyhole size={13} /> Sensitive values are masked before
                    database storage.
                  </p>
                </>
              )}
            </section>
          </div>
        </>
      );
    } else {
      const filtered = rows.filter(
        (r: any) =>
          toolName(r)?.toLowerCase().includes(filter.toLowerCase()) &&
          (mode === "all" || r.outcome === mode)
      );
      content = (
        <>
          <PageHeader
            title="Call logs"
            description="Every request, including refused calls. Redacted payloads. A full audit trail."
            action={
              <Button variant="secondary" onClick={() => refresh()}>
                <RefreshCw size={14} /> Refresh logs
              </Button>
            }
          />
          <div className="filter-bar">
            <div className="search-field">
              <Search size={16} />
              <input
                aria-label="Search call logs"
                placeholder="Search tool name…"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter call outcome"
              value={mode}
              onChange={e => setMode(e.target.value)}
            >
              <option value="all">All outcomes</option>
              {[
                "ok",
                "invalid_input",
                "tool_error",
                "rate_limited",
                "quota_exceeded",
                "unauthorised",
                "upstream_error",
                "timeout",
              ].map(o => (
                <option key={o} value={o}>
                  {o.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            <span className="tag">{filtered.length} loaded calls</span>
          </div>
          <section className="panel">
            <CallTable calls={filtered} />
            <div className="table-footer">
              <span>Most recent 100 calls · payloads redacted</span>
              <span>All times IST</span>
            </div>
          </section>
        </>
      );
    }
  } else if (segment === "usage")
    content = (
      <>
        <PageHeader
          title="Usage & statements"
          description="Units, not surprises. Quotas are set by your platform admin. No payments collected."
          action={
            <a className="btn secondary" href="/api/v1/statements/csv">
              <Download size={15} /> Export CSV
            </a>
          }
        />
        <div className="kpi-grid">
          <KPI
            title="Monthly units"
            value={number(usage.data?.quota?.used)}
            icon={Zap}
            meta={`of ${number(quota)} units`}
            progress={(Number(usage.data?.quota?.used || 0) / quota) * 100}
          />
          <KPI
            title="Tool calls"
            value={number(k.calls)}
            icon={Activity}
            meta="All recorded calls"
          />
          <KPI
            title="Current plan"
            value={workspace.plan || "Builder"}
            icon={Layers3}
            meta="Admin-set quota · no checkout"
          />
          <KPI
            title="Payload retention"
            value={String(data?.settings?.retentionDays || 7)}
            suffix="days"
            icon={LockKeyhole}
            meta="Metadata retained for 90 days"
          />
        </div>
        <section className="panel">
          <div className="panel-head">
            <h2>Units over time</h2>
            <span className="tag">Current workspace</span>
          </div>
          <UsageChart data={usage.data?.chart || []} units />
        </section>
        <div className="detail-grid" style={{ marginTop: "var(--s6)" }}>
          <section className="panel">
            <div className="panel-head">
              <h2>Usage by tool</h2>
            </div>
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Scrollable usage by tool table"
            >
              <table className="data-table">
                <caption className="sr-only">
                  Recorded calls and units by tool
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Tool</th>
                    <th className="numeric" scope="col">
                      Calls
                    </th>
                    <th className="numeric" scope="col">
                      Units
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.usage || []).map((t: any) => (
                    <tr key={toolName(t)}>
                      <td className="tool-name">{toolName(t)}</td>
                      <td className="numeric">{number(t.calls)}</td>
                      <td className="numeric">{number(t.units)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="panel resource-card">
            <div className="resource-card-top">
              <FileCheck2 size={24} />
              <span className="tag">No payment</span>
            </div>
            <h3>Workspace usage statement</h3>
            <p>Usage statement: no payment collected</p>
            <p>
              Download a statement generated from your workspace's recorded tool
              calls.
            </p>
            <div className="card-footer">
              <a className="btn secondary" href="/api/v1/statements/pdf">
                <Download size={15} /> Download PDF
              </a>
              <a className="text-link" href="/api/v1/statements/csv">
                CSV <ArrowUpRight size={14} />
              </a>
            </div>
          </section>
        </div>
      </>
    );
  else if (segment === "alerts")
    content = (
      <>
        <PageHeader
          title="Alerts"
          description="Quota warnings, failing connections and upstream health in one place."
          action={
            canSecure ? (
              <Button onClick={() => open("alert", { kind: "quota" })}>
                <Plus size={15} /> Create alert
              </Button>
            ) : undefined
          }
        />
        <div className="resource-grid">
          {alerts.map((a: any) => (
            <section className="panel resource-card" key={a.id}>
              <div className="resource-card-top">
                <Bell size={21} />
                <Status
                  value={a.status === "open" ? "needs attention" : "resolved"}
                />
              </div>
              <h3>{a.kind.replaceAll("_", " ")}</h3>
              <p>{a.message}</p>
              <small className="muted">
                {new Date(a.created_at).toLocaleDateString("en-IN")}
              </small>
              {canSecure && (
                <div className="card-footer">
                  <Button
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await api(`/alerts/${a.id}`, "PATCH", {
                          status: a.status === "open" ? "resolved" : "open",
                        });
                        refresh();
                        toast.success("Alert updated");
                      } catch (e: any) {
                        toast.error(e.message);
                      }
                    }}
                  >
                    {a.status === "open" ? "Resolve alert" : "Reopen alert"}
                  </Button>
                </div>
              )}
            </section>
          ))}
        </div>
        {!alerts.length && (
          <Empty
            title="All quiet at the gateway"
            description="Create a rule to receive a notification when your workspace needs attention."
          />
        )}
      </>
    );
  else if (segment === "audit")
    content = (
      <>
        <PageHeader
          title="Audit log"
          description="A durable trail of access and configuration changes in your workspace."
        />
        <section className="panel">
          {audit.map((a: any) => (
            <article className="audit-event" key={a.id}>
              <ShieldCheck size={18} />
              <div>
                <h3>
                  {String(a.action).replaceAll(".", " · ").replaceAll("_", " ")}
                </h3>
                <p>{JSON.stringify(parsed(a.metadata) || {})}</p>
              </div>
              <time>{time(a.created_at)}</time>
            </article>
          ))}
          {!audit.length && (
            <Empty
              title="The trail begins here"
              description="Create a key, change a toolset or update your settings to record an audit event."
            />
          )}
        </section>
      </>
    );
  else if (segment === "settings")
    content = (
      <>
        <PageHeader
          title="Settings"
          description="Manage your workspace, team and data boundaries."
        />
        <div className="settings-layout">
          <div
            className="settings-tabs"
            role="tablist"
            aria-label="Settings sections"
          >
            {[
              "Workspace",
              "Team",
              "Redaction",
              "Retention",
              "IP allowlist",
              "Data",
              "Account",
            ].map(t => (
              <button
                className={tab === t ? "active" : ""}
                key={t}
                role="tab"
                aria-selected={tab === t}
                aria-controls="settings-panel"
                id={`settings-${t}`}
                tabIndex={tab === t ? 0 : -1}
                onKeyDown={e => {
                  if (
                    [
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                    ].includes(e.key)
                  ) {
                    e.preventDefault();
                    const all = [
                      "Workspace",
                      "Team",
                      "Redaction",
                      "Retention",
                      "IP allowlist",
                      "Data",
                      "Account",
                    ];
                    const next =
                      all[
                        (all.indexOf(t) +
                          (e.key === "ArrowLeft" || e.key === "ArrowUp"
                            ? -1
                            : 1) +
                          all.length) %
                          all.length
                      ];
                    setTab(next);
                    document.getElementById(`settings-${next}`)?.focus();
                  }
                }}
                onClick={() => {
                  setTab(t);
                  setForm({ ...data.settings, name: workspace.name });
                }}
                aria-current={tab === t ? "true" : undefined}
              >
                {t}
              </button>
            ))}
          </div>
          <section
            className="panel settings-panel"
            id="settings-panel"
            role="tabpanel"
            aria-labelledby={`settings-${tab}`}
          >
            {tab === "Team" ? (
              <>
                <div className="panel-head">
                  <h2>Workspace team</h2>
                  {canSecure && (
                    <Button onClick={() => open("invite")}>
                      <Plus size={14} /> Invite member
                    </Button>
                  )}
                </div>
                <TeamTable />
              </>
            ) : (
              <div className="settings-group">
                <h2 className="resource-title">
                  {tab === "Workspace"
                    ? "Workspace details"
                    : tab === "Redaction"
                      ? "Payload redaction"
                      : tab === "Retention"
                        ? "Data retention"
                        : tab === "IP allowlist"
                          ? "IP allowlist"
                          : tab === "Data"
                            ? "Workspace data"
                            : "Your account"}
                </h2>
                <p>
                  {tab === "Redaction"
                    ? "Sensitive values are masked before storage. Never keep secrets in call logs."
                    : tab === "Retention"
                      ? "Payloads expire after the selected window. Call metadata is retained separately."
                      : tab === "Data"
                        ? "Export your workspace records or reset your fictional demo dataset."
                        : "Changes apply only to this workspace."}
                </p>
                {tab === "Workspace" ? (
                  <>
                    <Field label="Workspace name">
                      <input
                        value={form.name ?? workspace.name}
                        onChange={e =>
                          setForm({ ...form, name: e.target.value })
                        }
                      />
                    </Field>
                    <Field label="Current plan">
                      <input
                        value={`${workspace.plan} · ${number(quota)} units per month`}
                        disabled
                      />
                    </Field>
                  </>
                ) : tab === "Redaction" ? (
                  ["pan", "phone", "email", "aadhaar", "bankAccount"].map(
                    rule => (
                      <label className="check-row" key={rule}>
                        <input
                          type="checkbox"
                          checked={
                            form.redaction?.[rule] ??
                            data.settings?.redaction?.[rule] ??
                            true
                          }
                          onChange={e =>
                            setForm({
                              ...form,
                              redaction: {
                                ...data.settings?.redaction,
                                ...form.redaction,
                                [rule]: e.target.checked,
                              },
                            })
                          }
                        />
                        {rule === "pan"
                          ? "PAN"
                          : rule === "aadhaar"
                            ? "Aadhaar-like numbers"
                            : rule === "bankAccount"
                              ? "Bank accounts"
                              : rule.charAt(0).toUpperCase() +
                                rule.slice(1)}{" "}
                        redaction
                      </label>
                    )
                  )
                ) : tab === "Retention" ? (
                  <Field label="Payload retention (days)">
                    <select
                      value={
                        form.retentionDays ?? data.settings?.retentionDays ?? 7
                      }
                      onChange={e =>
                        setForm({
                          ...form,
                          retentionDays: Number(e.target.value),
                        })
                      }
                    >
                      {[7, 14, 30, 90].map(v => (
                        <option key={v} value={v}>
                          {v} days
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : tab === "IP allowlist" ? (
                  <Field
                    label="Allowed IP ranges"
                    hint="Leave empty to allow all addresses. Use CIDR notation, one per line."
                  >
                    <textarea
                      value={form.ipAllowlist || ""}
                      onChange={e =>
                        setForm({ ...form, ipAllowlist: e.target.value })
                      }
                    />
                  </Field>
                ) : tab === "Data" ? (
                  <>
                    <Link className="btn secondary" to="/app/usage">
                      <Download size={15} /> Export usage data
                    </Link>
                    {role === "owner" && (
                      <Button
                        variant="danger"
                        style={{ marginLeft: "var(--s3)" }}
                        onClick={() =>
                          setConfirm({
                            title: "Reset this demo workspace?",
                            path: "/settings/reset-demo",
                          })
                        }
                      >
                        Reset demo data
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Field label="Email">
                      <input value={data.user.email} disabled />
                    </Field>
                    <Field label="Role">
                      <input value={role} disabled />
                    </Field>
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        await api("/auth/logout", "POST");
                        qc.clear();
                        nav("/login");
                      }}
                    >
                      <LogOut size={15} /> Sign out
                    </Button>
                  </>
                )}
                {canSecure && !["Team", "Data", "Account"].includes(tab) && (
                  <Button
                    onClick={async () => {
                      try {
                        await api("/settings", "PATCH", {
                          ...data.settings,
                          ...form,
                        });
                        toast.success("Settings saved");
                        refresh();
                      } catch (e: any) {
                        toast.error(e.message);
                      }
                    }}
                  >
                    Save changes
                  </Button>
                )}
                {!canSecure && tab !== "Account" && (
                  <p className="muted">
                    Only owners and admins can change workspace settings.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </>
    );
  else if (segment === "about")
    content = (
      <>
        <PageHeader
          title="About Gopura"
          description="One key. India's business rails."
        />
        <section className="panel panel-body">
          <Logo />
          <p style={{ marginBlock: "var(--s6)" }}>
            A hosted MCP gateway for Indian business tools, with scoped
            toolsets, encrypted credentials and a recorded call pipeline.
          </p>
          <Credit />
          <p style={{ marginTop: "var(--s6)" }}>
            Version 1.0 · Demo mode · No payment collected
          </p>
          <WhatsApp />
        </section>
      </>
    );
  else if (segment === "design-system")
    content = (
      <>
        <PageHeader
          title="Design system"
          description="Granite and turmeric. One source of truth for the interface."
        />
        <section className="panel panel-body">
          <h2>Colour and states</h2>
          <div className="tag-row" style={{ marginBlock: "var(--s6)" }}>
            {[
              "ok",
              "tool_error",
              "invalid_input",
              "rate_limited",
              "quota_exceeded",
              "unauthorised",
              "upstream_error",
              "timeout",
            ].map(v => (
              <Status key={v} value={v} />
            ))}
          </div>
          <div className="tag-row">
            <Badge mode="Open data" />
            <Badge mode="Simulated" />
            <Badge mode="Live" />
          </div>
          <div className="tag-row" style={{ marginBlock: "var(--s6)" }}>
            <Button>Primary action</Button>
            <Button variant="secondary">Secondary action</Button>
            <Button variant="danger">Destructive action</Button>
            <Button
              disabled
              title="This control is disabled in the style guide"
            >
              Disabled
            </Button>
          </div>
          <Code
            value={JSON.stringify(
              {
                theme: "granite-and-turmeric",
                spacing: [4, 8, 12, 16, 20, 24, 32, 40, 56, 80],
                radius: [6, 10, 16],
                motion: "GSAP · reduced motion respected",
              },
              null,
              2
            )}
          />
          <Credit />
        </section>
      </>
    );
  else
    content = (
      <Empty
        title="Choose a workspace view"
        description="Use the navigation to inspect your gateway."
        action={
          <Link className="btn primary" to="/app">
            Open overview
          </Link>
        }
      />
    );
  return (
    <div className="console">
      <aside className={`sidebar ${sidebar ? "open" : ""}`}>
        <Logo />
        <span className="sidebar-section-label">
          {admin ? "PLATFORM" : "WORKSPACE"}
        </span>
        <nav aria-label="Workspace navigation">
          {navItems.map(([label, path, Icon]) =>
            (!admin && ["playground"].includes(path) && !canEdit) ||
            (!admin && path === "audit" && role === "developer") ? null : (
              <NavLink
                key={path}
                end={path === ""}
                to={`${prefix}${path ? "/" + path : ""}`}
              >
                <Icon size={18} />
                {label}
                {path === "alerts" &&
                  alerts.filter((a: any) => a.status === "open").length > 0 && (
                    <span className="tag" style={{ marginLeft: "auto" }}>
                      {alerts.filter((a: any) => a.status === "open").length}
                    </span>
                  )}
              </NavLink>
            )
          )}
        </nav>
        <div className="sidebar-bottom">
          <Link className="sidebar-help" to="/docs">
            <HelpCircle size={16} /> Documentation <ArrowUpRight size={13} />
          </Link>
          <Credit compact />
          <Link
            className="muted"
            style={{
              fontSize: "var(--text-label)",
              display: "block",
              marginTop: "var(--s3)",
            }}
            to="/app/about"
          >
            About Gopura · v1.0
          </Link>
        </div>
      </aside>
      <header className="topbar">
        <div className="topbar-left">
          <button
            className="icon-button mobile-menu"
            aria-label="Open workspace navigation"
            aria-expanded={sidebar}
            onClick={() => setSidebar(!sidebar)}
          >
            <Menu size={19} />
          </button>
          <div className="workspace-switch">
            <span className="workspace-avatar">
              {workspace.name
                ?.split(" ")
                .map((w: string) => w[0])
                .join("")
                .slice(0, 2) || "GP"}
            </span>
            <select
              aria-label="Workspace"
              value={workspace.id || ""}
              onChange={async e => {
                try {
                  safeStorageSet("gopura-workspace", e.target.value);
                  await refresh();
                } catch {}
              }}
            >
              {(data.workspaces || []).map((w: any) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <span className="topbar-divider">/</span>
          <select
            className="environment-select"
            aria-label="Environment"
            onChange={e => toast.info(`Viewing ${e.target.value} environment`)}
          >
            <option>Live</option>
            <option>Test</option>
          </select>
        </div>
        <div className="topbar-right">
          <span id="theme-slot" />
          <button className="command-trigger" onClick={() => setCommand(true)}>
            <Search size={14} />
            <span>Search anything…</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            className="icon-button"
            aria-label="Notifications"
            onClick={() => setNotifications(true)}
          >
            <Bell size={17} />
          </button>
          <button
            className="user-avatar"
            aria-label="Your account"
            title={`${data.user.name} · ${role}`}
            onClick={() => {
              setTab("Account");
              nav("/app/settings");
            }}
          >
            {data.user.name
              ?.split(" ")
              .map((x: string) => x[0])
              .join("")
              .slice(0, 2)}
          </button>
          <button
            className="icon-button"
            aria-label="Sign out"
            data-header-logout="true"
            onClick={async () => {
              await api("/auth/logout", "POST");
              qc.clear();
              nav("/login");
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </header>
      {banner && (
        <div className="demo-banner">
          <FlaskConical size={14} />
          <span>
            <strong>Demo workspace</strong> — Fictional business data. Simulated
            connectors are labelled. No money moves.
          </span>
          <button
            className="icon-button"
            aria-label="Dismiss demo banner"
            onClick={() => setBanner(false)}
          >
            <X size={13} />
          </button>
        </div>
      )}
      <main className="console-content" id="main">
        {content}
      </main>
      <Modal
        open={command}
        onOpenChange={setCommand}
        title="Go anywhere"
        description="Search workspace pages. Press Escape to close."
      >
        <div className="search-field">
          <Search size={16} />
          <input
            autoFocus
            aria-label="Search commands"
            placeholder="Search pages, tools and settings…"
            value={searchCommand}
            onChange={e => setSearchCommand(e.target.value)}
          />
        </div>
        <div className="command-items">
          {navigation
            .filter(([label]) =>
              label.toLowerCase().includes(searchCommand.toLowerCase())
            )
            .map(([label, path, Icon]) => (
              <Link
                key={path}
                onClick={() => setCommand(false)}
                to={`/app${path ? "/" + path : ""}`}
              >
                <Icon size={17} />
                {label}
                <ChevronRight size={14} style={{ marginLeft: "auto" }} />
              </Link>
            ))}
        </div>
      </Modal>
      <Modal
        open={notifications}
        onOpenChange={setNotifications}
        title="Notifications"
        description="Updates and alerts for your workspace."
      >
        <div className="notification-list">
          {alerts.map((a: any) => (
            <article key={a.id}>
              <h3>{a.kind.replaceAll("_", " ")}</h3>
              <p>{a.message}</p>
              <Link
                className="text-link"
                onClick={() => setNotifications(false)}
                to="/app/alerts"
              >
                View alert <ArrowRight size={14} />
              </Link>
            </article>
          ))}
          {!alerts.length && (
            <Empty
              title="You're up to date"
              description="Workspace notifications will appear here."
            />
          )}
        </div>
      </Modal>
      <Modal
        open={!!modal}
        onOpenChange={v => {
          if (!v) {
            setModal("");
            setSecret("");
          }
        }}
        title={
          modal === "toolset"
            ? form.id
              ? "Edit toolset"
              : "Build a toolset"
            : modal === "key"
              ? "Create a gateway key"
              : modal === "connection"
                ? "Add encrypted connection"
                : modal === "rotate"
                  ? "Rotate credential"
                  : modal === "end-user"
                    ? "Add an end user"
                    : modal === "invite"
                      ? "Invite team member"
                      : "Create an alert"
        }
        description={
          modal === "key"
            ? "The secret appears once. Save it securely before closing."
            : modal === "connection" || modal === "rotate"
              ? "Your secret is encrypted and will never be readable again."
              : "Changes are scoped to your current workspace."
        }
      >
        {secret ? (
          <div className="secret-once" role="status">
            <strong>Save your gateway key now</strong>
            <code>{secret}</code>
            <p>This is the only time you can read this key.</p>
            <div className="modal-actions">
              <CopyButton value={secret} label="Copy key" />
              <Button
                onClick={() => {
                  setSecret("");
                  setModal("");
                }}
              >
                <Check size={15} /> I saved it
              </Button>
            </div>
          </div>
        ) : (
          <>
            <form
              onSubmit={e => {
                e.preventDefault();
                save();
              }}
            >
              {modal === "toolset" && (
                <>
                  <Field label="Toolset name">
                    <input
                      required
                      value={form.name || ""}
                      placeholder="Invoice checker"
                      onChange={e => setForm({ ...form, name: e.target.value })}
                    />
                  </Field>
                  <Field
                    label="Endpoint slug"
                    hint="Lowercase letters, numbers and hyphens."
                  >
                    <input
                      value={form.slug || ""}
                      placeholder="invoice-checker"
                      onChange={e => setForm({ ...form, slug: e.target.value })}
                    />
                  </Field>
                  <Field
                    label={`Choose tools · ${selectedNames.length} selected`}
                  >
                    <div className="tool-list">
                      {tools.map((t: any) => (
                        <div key={t.name} className="tool-option">
                          <label>
                            <input
                              type="checkbox"
                              checked={selectedNames.includes(t.name)}
                              onChange={e =>
                                setForm({
                                  ...form,
                                  toolNames: e.target.checked
                                    ? [...selectedNames, t.name]
                                    : selectedNames.filter(
                                        (n: string) => n !== t.name
                                      ),
                                })
                              }
                            />
                            <code>{t.name}</code>
                          </label>
                          <Badge mode={modeLabel(t.mode)} />
                        </div>
                      ))}
                    </div>
                  </Field>
                  {canSecure && (
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={!!form.writeEnabled}
                        onChange={e =>
                          setForm({ ...form, writeEnabled: e.target.checked })
                        }
                      />
                      Enable write tools (explicit authorization required)
                    </label>
                  )}
                </>
              )}
              {modal === "key" && (
                <>
                  <Field label="Toolset">
                    <select
                      value={form.toolsetId || toolsets[0]?.id || ""}
                      onChange={e =>
                        setForm({ ...form, toolsetId: Number(e.target.value) })
                      }
                    >
                      {toolsets.map((t: any) => (
                        <option value={t.id} key={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Environment">
                    <select
                      value={form.environment || "test"}
                      onChange={e =>
                        setForm({ ...form, environment: e.target.value })
                      }
                    >
                      <option value="test">Test</option>
                      {canSecure && <option value="live">Live</option>}
                    </select>
                  </Field>
                  <Field
                    label="Expires on"
                    hint="Optional. Expired keys fail immediately."
                  >
                    <input
                      type="date"
                      value={form.expiresAt || ""}
                      onChange={e =>
                        setForm({ ...form, expiresAt: e.target.value })
                      }
                    />
                  </Field>
                  {canSecure && (
                    <label className="check-row">
                      <input
                        type="checkbox"
                        checked={!!form.writeScope}
                        onChange={e =>
                          setForm({ ...form, writeScope: e.target.checked })
                        }
                      />
                      Grant tools:write (requires a write-enabled toolset)
                    </label>
                  )}
                  {(form.environment === "live" || form.writeScope) && (
                    <Field label="Confirm your password">
                      <input
                        type="password"
                        value={form.password || ""}
                        required
                        onChange={e =>
                          setForm({ ...form, password: e.target.value })
                        }
                      />
                    </Field>
                  )}
                </>
              )}
              {modal === "connection" && (
                <>
                  <Field label="Connector">
                    <select
                      value={form.connector || "IndiaMART"}
                      onChange={e =>
                        setForm({ ...form, connector: e.target.value })
                      }
                    >
                      {Array.from(
                        new Set(tools.map((tool: any) => tool.connector))
                      ).map((connector: any) => (
                        <option key={connector}>{connector}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Connection label">
                    <input
                      required
                      value={form.label || ""}
                      placeholder="Accounting assistant"
                      onChange={e =>
                        setForm({ ...form, label: e.target.value })
                      }
                    />
                  </Field>
                </>
              )}
              {["connection", "rotate"].includes(modal) && (
                <>
                  <Field label="Write-only secret">
                    <input
                      type="password"
                      required
                      autoComplete="off"
                      value={form.secret || ""}
                      onChange={e =>
                        setForm({ ...form, secret: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Confirm your password">
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={form.password || ""}
                      onChange={e =>
                        setForm({ ...form, password: e.target.value })
                      }
                    />
                  </Field>
                  <Badge mode="Simulated" />
                </>
              )}
              {modal === "end-user" && (
                <>
                  <Field label="Display name">
                    <input
                      required
                      value={form.displayName || ""}
                      onChange={e =>
                        setForm({ ...form, displayName: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="External ID">
                    <input
                      required
                      value={form.externalId || ""}
                      onChange={e =>
                        setForm({ ...form, externalId: e.target.value })
                      }
                    />
                  </Field>
                  <p className="muted">
                    Adding a person does not grant document access. Create a
                    consent link next.
                  </p>
                </>
              )}
              {modal === "alert" && (
                <>
                  <Field label="Alert type">
                    <select
                      value={form.kind || "quota"}
                      onChange={e => setForm({ ...form, kind: e.target.value })}
                    >
                      <option value="quota">Quota</option>
                      <option value="latency">Latency</option>
                      <option value="connection">Connection health</option>
                      <option value="key_expiry">Key expiry</option>
                    </select>
                  </Field>
                  <Field label="Alert message">
                    <input
                      required
                      value={form.message || ""}
                      onChange={e =>
                        setForm({ ...form, message: e.target.value })
                      }
                    />
                  </Field>
                </>
              )}
              {modal === "invite" && (
                <>
                  <Field label="Email address">
                    <input
                      type="email"
                      required
                      value={form.email || ""}
                      onChange={e =>
                        setForm({ ...form, email: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Role">
                    <select
                      value={form.role || "developer"}
                      onChange={e => setForm({ ...form, role: e.target.value })}
                    >
                      {["developer", "analyst", "admin"].map(r => (
                        <option value={r} key={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {form.demoLink && (
                    <p>
                      Demo mode: this link would be emailed.{" "}
                      <Link to={form.demoLink}>Open invitation</Link>
                    </p>
                  )}
                </>
              )}
              {formError && (
                <p role="alert" className="form-error">
                  {formError}
                </p>
              )}
              <div className="modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setModal("")}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={busy}>
                  {modal === "key"
                    ? "Create key"
                    : modal === "toolset"
                      ? form.id
                        ? "Save toolset changes"
                        : "Save toolset"
                      : modal === "rotate"
                        ? "Rotate secret"
                        : "Save"}
                </Button>
              </div>
            </form>
          </>
        )}
      </Modal>
      <Modal
        open={!!confirm}
        onOpenChange={v => {
          if (!v) setConfirm(null);
        }}
        title={confirm?.title || "Confirm action"}
        description={
          confirm?.description ||
          "This affects only your workspace. Revoked access stops on the next call."
        }
      >
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              if (!confirm) return;
              setBusy(true);
              try {
                await api(confirm.path, confirm.method || "POST", confirm.body);
                toast.success(confirm.success || "Workspace updated");
                setConfirm(null);
                await refresh();
                if (segment === "toolsets" && detailId) {
                  const [detail, versions] = await Promise.all([
                    api(`/toolsets/${detailId}`),
                    api(`/toolsets/${detailId}/versions`),
                  ]);
                  setDetailed({ ...detail, versions: list(versions) });
                }
              } catch (e: any) {
                toast.error(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Confirm
          </Button>
        </div>
      </Modal>
    </div>
  );
}
function KPI({
  title,
  value,
  suffix,
  icon: Icon,
  meta,
  progress,
}: {
  title: string;
  value: string;
  suffix?: string;
  icon: any;
  meta: string;
  progress?: number;
}) {
  return (
    <article className="kpi">
      <div className="kpi-label">
        <span>{title}</span>
        <Icon size={16} />
      </div>
      <div className="kpi-number">
        {value}
        {suffix && <small>{suffix}</small>}
      </div>
      <div className="kpi-meta">{meta}</div>
      {progress !== undefined && (
        <div className="quota-track">
          <span style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
      )}
    </article>
  );
}
function TeamTable() {
  const q = useApi("/team");
  if (q.isLoading) return <Loading />;
  return (
    <div
      className="table-wrap"
      tabIndex={0}
      role="region"
      aria-label="Scrollable workspace team table"
    >
      <table className="data-table">
        <caption className="sr-only">Workspace team members</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Role</th>
          </tr>
        </thead>
        <tbody>
          {list(q.data).map((u: any) => (
            <tr key={u.id}>
              <td>{u.name}</td>
              <td>{u.email}</td>
              <td>
                <span className="tag">{u.role}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
