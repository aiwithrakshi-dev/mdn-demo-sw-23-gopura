/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Check,
  ShieldCheck,
  LockKeyhole,
  Layers3,
  Terminal,
  ChevronDown,
  MapPin,
  Landmark,
  FileCheck2,
  BookOpen,
  KeyRound,
  Activity,
  Workflow,
  MessageCircle,
  Globe,
  Database,
  Menu,
  X,
} from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import {
  Logo,
  Credit,
  WhatsApp,
  Button,
  Badge,
  Code,
  Status,
} from "../components/GopuraUI";
import { api, useApi, list } from "../lib/api";
import { motion } from "../motion/tokens";
import { CREDIT } from "@shared/credits";
import { FilmPlayer } from "../components/FilmPlayer";
import { TutorialPlayer } from "../components/TutorialPlayer";
gsap.registerPlugin(useGSAP, SplitText);
const GatewayScene = lazy(() => import("../components/GatewayScene"));
export const HERO = "/images/gopura-gateway.webp";
export const connectorIcons: Record<string, any> = {
  gst: FileCheck2,
  pan: ShieldCheck,
  pincode: MapPin,
  ifsc: Landmark,
  hsn: BookOpen,
  "hsn-sac": BookOpen,
  upi: Workflow,
  "upi-links": Workflow,
  digilocker: LockKeyhole,
  tally: Database,
  indiamart: MessageCircle,
  ondc: Globe,
};
export function PublicNav() {
  const [menu, setMenu] = useState(false);
  return (
    <header className="public-nav">
      <div className="wrap nav-inner">
        <Logo />
        <nav
          className={menu ? "nav-links open" : "nav-links"}
          aria-label="Main navigation"
        >
          <Link to="/catalog">Connectors</Link>
          <Link to="/docs">Documentation</Link>
          <Link to="/status">
            Status <span className="dot" />
          </Link>
        </nav>
        <div className="nav-actions">
          <span id="theme-slot" />
          <Link to="/login" className="sign-in">
            Sign in <ArrowUpRight size={14} />
          </Link>
          <Link to="/login" className="btn primary">
            Try the demo <ArrowRight size={16} />
          </Link>
          <button
            className="icon-button mobile-menu"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function PublicFooter() {
  return (
    <footer className="public-footer">
      <div className="wrap">
        <div className="footer-top">
          <Logo />
          <span>One key. India's business rails.</span>
          <nav>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/guides">Guides</Link>
          </nav>
        </div>
        <Credit />
        <div className="footer-bottom">
          <span>Built for agents. Grounded in India.</span>
          <span>© {new Date().getFullYear()} Gopura</span>
        </div>
      </div>
    </footer>
  );
}
export function ConnectorGrid({
  connectors,
  compact = false,
}: {
  connectors: any[];
  compact?: boolean;
}) {
  return (
    <div className={`connector-grid ${compact ? "compact-grid" : ""}`}>
      {connectors.map((c: any) => {
        const Icon = connectorIcons[String(c.slug).toLowerCase()] || Workflow;
        const tools = c.tools || [];
        return (
          <Link
            key={c.slug || c.id}
            to={`/catalog?connector=${c.slug}`}
            className="connector-card"
          >
            <div className="connector-title">
              <span className="connector-icon">
                <Icon size={21} />
              </span>
              <ArrowUpRight size={15} />
            </div>
            <h3>{c.name}</h3>
            <p>
              {c.description ||
                tools[0]?.description ||
                `${c.name} business tools for your agents.`}
            </p>
            <div className="connector-meta">
              <Badge mode={c.mode || c.defaultMode || "Simulated"} />
              <span>{tools.length || c.toolCount || 0} tools</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
export function TryTool() {
  const [tool, setTool] = useState("pincode_lookup");
  const [input, setInput] = useState("560001");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = [
    {
      id: "gst_validate_gstin",
      name: "GSTIN",
      example: "29ABCDE1234F1Z5",
      field: "gstin",
    },
    {
      id: "pincode_lookup",
      name: "Pincode",
      example: "560001",
      field: "pincode",
    },
    { id: "ifsc_lookup", name: "IFSC", example: "SBIN0000001", field: "ifsc" },
  ];
  const o = options.find(x => x.id === tool)!;
  return (
    <div className="try-tool">
      <div className="try-form">
        <div className="tabs" role="group" aria-label="Lookup type">
          {options.map(x => (
            <button
              key={x.id}
              className={tool === x.id ? "active" : ""}
              aria-pressed={tool === x.id}
              onClick={() => {
                setTool(x.id);
                setInput(x.example);
                setResult(null);
                setError("");
              }}
            >
              {x.name}
            </button>
          ))}
        </div>
        <label htmlFor="try-input">
          {o.name === "Pincode"
            ? "Enter a six-digit pincode"
            : `Enter an ${o.name}`}
        </label>
        <div className="input-action">
          <input
            id="try-input"
            value={input}
            onChange={e => setInput(e.target.value)}
            spellCheck={false}
          />
          <Button
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                setResult(
                  await api("/try", "POST", {
                    tool,
                    input: { [o.field]: input },
                  })
                );
              } catch (e: any) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            Run lookup <ArrowRight size={16} />
          </Button>
        </div>
        <p>
          <ShieldCheck size={14} /> No key needed. Open data. Rate-limited.
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="try-response">
        <div className="response-heading">
          <span>Response</span>
          {result && <Status value={result.outcome || "ok"} />}
        </div>
        {result ? (
          <pre>
            {JSON.stringify(
              result.data || result.output || result.result || result,
              null,
              2
            )}
          </pre>
        ) : (
          <div className="response-idle">
            <Terminal size={24} />
            <span>Real rules. Real open data.</span>
            <small>Run a lookup to see the response.</small>
          </div>
        )}
      </div>
    </div>
  );
}
export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const catalog = useApi("/catalog");
  const toolList = list(catalog.data);
  const connectors = Array.from(
    new Set(toolList.map((t: any) => t.connector))
  ).map((name: any) => ({
    name,
    slug: String(name),
    mode:
      toolList.find((t: any) => t.connector === name)?.mode === "open_data"
        ? "Open data"
        : "Simulated",
    tools: toolList.filter((t: any) => t.connector === name),
  }));
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heading = root.current?.querySelector(".hero h1");
        if (!heading) return;
        gsap.fromTo(
          heading,
          { y: motion.offset },
          {
            y: 0,
            duration: motion.hero,
            ease: motion.enter,
            clearProps: "transform",
          }
        );
        gsap.fromTo(
          ".hero-sub, .hero-actions, .hero-trust",
          { y: motion.offset },
          {
            y: 0,
            duration: motion.lg,
            delay: 0.3,
            stagger: 0.1,
            ease: motion.enter,
            clearProps: "transform",
          }
        );
      });
      return () => mm.revert();
    },
    { scope: root }
  );
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ duration: 1.1 });
    let raf: number;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return (
    <div ref={root} className="landing">
      <PublicNav />
      <main id="main">
        <section className="hero wrap">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span className="tiny-gate">▰</span> THE MCP GATEWAY FOR INDIA
              <span className="beta-tag">Public demo</span>
            </div>
            <h1>
              India's business
              <br />
              tools for your
              <br />
              AI agents.
              <br />
              <span>One key.</span>
            </h1>
            <p className="hero-sub">
              Ten Indian business connectors. One secure MCP gateway.
              <br className="desktop-break" /> Give your agents the tools they
              need, not your secrets.
            </p>
            <div className="hero-actions">
              <Link to="/login" className="btn primary large">
                Try the demo <ArrowRight size={18} />
              </Link>
              <button
                className="btn secondary large"
                onClick={() => {
                  document.getElementById("film")?.scrollIntoView({
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                      .matches
                      ? "instant"
                      : "smooth",
                  });
                  setTimeout(
                    () => document.getElementById("film-play")?.focus(),
                    600
                  );
                }}
              >
                <Play size={16} /> Watch the tutorial
              </button>
            </div>
            <div className="hero-trust">
              <span>
                <Check size={14} /> No API keys required
              </span>
              <span>
                <Check size={14} /> No payments collected
              </span>
            </div>
          </div>
          <div className="hero-art">
            <Suspense
              fallback={
                <img
                  src={HERO}
                  width="800"
                  height="600"
                  alt="Five-tier granite gateway tower with a warm arched doorway for agents' calls"
                  fetchPriority="high"
                />
              }
            >
              <GatewayScene
                fallback={
                  <img
                    src={HERO}
                    width="800"
                    height="600"
                    alt="Five-tier granite gateway tower with a warm arched doorway for agents' calls"
                    fetchPriority="high"
                  />
                }
                style={{ height: "100%" }}
              />
            </Suspense>
            <div className="hero-art-label top">
              <span className="dot" /> Gateway online
            </div>
            <div className="hero-art-label bottom">
              <ShieldCheck size={15} />
              <span>Authenticated. Scoped. Logged.</span>
            </div>
            <div className="hero-art-code">
              <span className="mono">agent → gopura → India</span>
              <span className="dot" />
            </div>
          </div>
          <div className="hero-bottom">
            <span>
              <span className="mini-tier" /> ಗೋಪುರ{" "}
              <span className="muted">/</span> गोपुर{" "}
              <span className="muted">/ the gateway tower</span>
            </span>
            <a href="#film">
              Step through the gate <ArrowRight size={14} />
            </a>
          </div>
        </section>
        <section id="film" className="film-section">
          <div className="wrap">
            <div className="section-header">
              <div>
                <div className="eyebrow">
                  <span className="mini-tier" /> A QUICK WALKTHROUGH
                </div>
                <h2>See how Gopura works.</h2>
              </div>
              <p>
                From the first key to the last call.
                <br />
                See how it all fits together.
              </p>
            </div>
            <TutorialPlayer fallback={<FilmPlayer />} />
          </div>
        </section>
        <section className="problem-section wrap">
          <div className="eyebrow">
            <span className="mini-tier" /> LESS PLUMBING. MORE BUILDING.
          </div>
          <h2>
            Your agent speaks MCP.
            <br />
            <span className="muted">India's business tools don't. Yet.</span>
          </h2>
          <div className="problem-grid">
            <article>
              <span className="problem-icon">
                <Workflow />
              </span>
              <h3>Ten rails. Ten different integrations.</h3>
              <p>
                GST, Tally, DigiLocker and IndiaMART each bring their own
                formats, logins and limits.
              </p>
            </article>
            <article>
              <span className="problem-icon">
                <KeyRound />
              </span>
              <h3>Credentials scattered everywhere.</h3>
              <p>
                Keys in environment files. Tokens in scripts. One leak is one
                too many.
              </p>
            </article>
            <article>
              <span className="problem-icon">
                <Activity />
              </span>
              <h3>Calls without a paper trail.</h3>
              <p>
                When an agent fails, you need to know what happened, how long it
                took and what it used.
              </p>
            </article>
          </div>
        </section>
        <section className="story-section">
          <div className="wrap story-layout">
            <div>
              <div className="eyebrow">
                <span className="mini-tier" /> THROUGH THE GATE
              </div>
              <h2>
                One endpoint.
                <br />
                Every call accounted for.
              </h2>
              <p>
                Bundle the tools. Scope the key. Let your agent work.
                <br />
                Gopura takes care of the checks in between.
              </p>
              <Link className="text-link" to="/docs">
                Explore the call pipeline <ArrowRight size={16} />
              </Link>
            </div>
            <div className="pipeline-preview">
              {[
                ["Key authenticated", "SHA-256 · expiry checked"],
                ["Tool authorised", "Invoice checker · read only"],
                ["Input validated", "Zod schema · open data"],
                ["Limits checked", "Rate and workspace quota"],
                ["Connector answers", "pincode_lookup"],
                ["Redacted and logged", "1 unit · full call trace"],
              ].map(([title, meta], i) => (
                <div className="pipeline-stage" key={title}>
                  <span className="stage-marker">
                    <Check size={14} />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <span>{meta}</span>
                  </div>
                  <span className="stage-pass">Passed</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap try-section">
          <div className="section-header">
            <div>
              <div className="eyebrow">
                <span className="mini-tier" /> DON'T TAKE OUR WORD FOR IT
              </div>
              <h2>Try a tool. Right here.</h2>
            </div>
            <p>
              Validate a GSTIN, find a post office or look up a bank branch.
              <br />
              No sign-in. No upstream credentials.
            </p>
          </div>
          <TryTool />
        </section>
        <section className="wrap connectors-section">
          <div className="section-header">
            <div>
              <div className="eyebrow">
                <span className="mini-tier" /> BUILT FOR INDIAN BUSINESS
              </div>
              <h2>Ten connectors. One gateway.</h2>
            </div>
            <Link className="text-link" to="/catalog">
              Explore the catalogue <ArrowRight size={16} />
            </Link>
          </div>
          <p className="section-intro">
            Open data where it's available. Honest simulations where credentials
            are needed.
            <br />
            Always clearly labelled. Never a surprise.
          </p>
          <ConnectorGrid connectors={connectors} />
          <p className="dataset-note">
            <ShieldCheck size={14} /> Live adapters stay off until you add your
            own credentials. UPI links are simulated only. No money moves.
          </p>
        </section>
        <section className="developer-section">
          <div className="wrap developer-layout">
            <div>
              <div className="eyebrow">
                <span className="mini-tier" /> MADE FOR DEVELOPERS
              </div>
              <h2>
                Your agent is
                <br />
                one config away.
              </h2>
              <p>
                Connect your MCP client to a toolset endpoint.
                <br />
                Use the same tools over REST when you need to.
              </p>
              <Link className="btn secondary" to="/docs">
                Read the quickstart <ArrowUpRight size={16} />
              </Link>
            </div>
            <Code
              language="MCP CLIENT CONFIGURATION"
              value={JSON.stringify(
                {
                  mcpServers: {
                    gopura: {
                      url: "https://your-gateway/mcp/t/invoice-checker",
                      headers: { Authorization: "Bearer ${GOPURA_KEY}" },
                    },
                  },
                },
                null,
                2
              )}
            />
          </div>
        </section>
        <section className="wrap trust-section">
          <div className="eyebrow">
            <span className="mini-tier" /> CREDENTIAL SECURITY IS THE PRODUCT
          </div>
          <h2>
            The tools are useful.
            <br />
            The boundaries are essential.
          </h2>
          <div className="trust-grid">
            {[
              [
                LockKeyhole,
                "An encrypted, write-only vault",
                "Credentials are encrypted at rest. Add or rotate a secret; never read it back.",
              ],
              [
                Layers3,
                "Least privilege, by toolset",
                "Each key reaches only the tools and scopes you explicitly give it.",
              ],
              [
                ShieldCheck,
                "Redacted before storage",
                "Sensitive payloads are masked before they become logs. Every call is recorded.",
              ],
              [
                Activity,
                "Limits with a clear trail",
                "Quotas, per-call units and refusal outcomes are visible in your console.",
              ],
            ].map(([I, title, desc]: any) => (
              <article key={title}>
                <I size={22} />
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
          <Link className="text-link" to="/status">
            <span className="dot" /> View connector status{" "}
            <ArrowUpRight size={15} />
          </Link>
        </section>
        <section className="faq-section wrap">
          <div>
            <div className="eyebrow">
              <span className="mini-tier" /> GOOD QUESTIONS
            </div>
            <h2>Before you connect.</h2>
          </div>
          <div className="faqs">
            {[
              [
                "Do I need upstream API keys?",
                "No. The demo works with open-data rules, marked sample datasets and deterministic simulated connectors. Live integrations require your workspace’s own credentials.",
              ],
              [
                "What is a toolset?",
                "A named bundle of tools with its own MCP endpoint. An accounting agent can see only invoice tools, while a sales agent sees its own tools.",
              ],
              [
                "Are these real UPI payment links?",
                "No. The UPI connector is simulated only. It never touches a bank or UPI app, creates a real payment link or moves money.",
              ],
              [
                "How does usage work?",
                "Open-data lookups use 1 unit, simulated reads 3 and writes 5. Cache hits cost 0. Plans are admin-set quotas. No payment is collected.",
              ],
              [
                "Can I use Gopura without MCP?",
                "Yes. The same gateway tools are available through a REST endpoint. Use the playground to inspect inputs, responses and traces.",
              ],
            ].map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={17} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="final-cta wrap">
          <span className="mini-tier" />
          <h2>
            Build the agent.
            <br />
            <span>We'll be the gateway.</span>
          </h2>
          <Link className="btn primary large" to="/login">
            Step into the demo <ArrowRight size={18} />
          </Link>
          <p>No API keys. No payments. Just tools.</p>
        </section>
        <section id="contact" className="contact-section">
          <div className="wrap contact-inner">
            <div>
              <div className="eyebrow">LET'S TALK</div>
              <h2>Questions? We're one message away.</h2>
              <p>
                WhatsApp Contact:{" "}
                <a href="tel:+918861241984">{CREDIT.contact.whatsapp}</a>
              </p>
            </div>
            <WhatsApp />
          </div>
        </section>
      </main>
      <PublicFooter />
      <WhatsApp floating />
    </div>
  );
}
