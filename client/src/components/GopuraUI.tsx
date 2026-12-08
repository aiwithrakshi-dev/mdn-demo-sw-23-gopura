/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import React, { lazy, Suspense } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Loader2,
  MessageCircle,
  X,
  ArrowUpRight,
  ShieldCheck,
} from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
const JsonEditor = lazy(() => import("./JsonEditor"));
import { APP_NAME, CREDIT } from "@shared/credits";
export function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link
      className={`brand ${small ? "small" : ""}`}
      to="/"
      aria-label={`${APP_NAME} home`}
    >
      <svg
        width="34"
        height="38"
        viewBox="0 0 34 38"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M14 2h6v4h-6zM10 8h14v4H10zM7 14h20v4H7zM4 20h26v4H4zM1 26h32v11H21v-5a4 4 0 0 0-8 0v5H1z"
          fill="currentColor"
        />
      </svg>
      <span>
        {APP_NAME}
        <span className="brand-dot">.</span>
      </span>
    </Link>
  );
}
export function Credit({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`credit ${compact ? "compact" : ""}`}>
      <span>
        Design & developed by{" "}
        <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">
          {CREDIT.name}
          <ArrowUpRight size={12} />
        </a>
        {!compact && (
          <>
            {" "}
            —{" "}
            <a href={CREDIT.url} target="_blank" rel="noopener noreferrer">
              {CREDIT.url}
            </a>
          </>
        )}
      </span>
      <a
        href={CREDIT.contact.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with mydesignnexus on WhatsApp"
      >
        {CREDIT.contact.label}: {CREDIT.contact.whatsapp}
      </a>
    </div>
  );
}
export function WhatsApp({ floating = false }: { floating?: boolean }) {
  return (
    <a
      className={floating ? "whatsapp-floating" : "btn secondary"}
      href={CREDIT.contact.link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with mydesignnexus on WhatsApp"
    >
      <MessageCircle size={20} />
      {!floating && "Chat on WhatsApp"}
    </a>
  );
}
export function Button({
  children,
  variant = "primary",
  loading = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: string;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`btn ${variant} ${props.className || ""}`}
    >
      {loading && <Loader2 size={16} className="spin" />}
      {children}
    </button>
  );
}
export function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  return (
    <Button
      variant="ghost"
      aria-label={label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          toast.success("Copied to clipboard");
        } catch {
          toast.error("Clipboard unavailable. Select and copy the text.");
        }
      }}
    >
      <Copy size={15} />
      {label}
    </Button>
  );
}
export function Badge({ mode }: { mode: string }) {
  const open = /open/i.test(mode);
  return (
    <span
      className={`badge ${open ? "open" : String(mode).toLowerCase() === "live" ? "live" : "simulated"}`}
    >
      {open ? <ShieldCheck size={12} /> : null}
      {open ? "Open data" : /live/i.test(mode) ? "Live" : "Simulated"}
    </span>
  );
}
export function Status({ value = "ok" }: { value?: string }) {
  const success = [
    "ok",
    "healthy",
    "active",
    "connected",
    "online",
    "operational",
  ].includes(value.toLowerCase());
  return (
    <span
      className={`status ${success ? "ok" : /limit|quota|cache/.test(value) ? "limited" : "error"}`}
    >
      {success ? <CheckCircle2 size={13} /> : <CircleAlert size={13} />}{" "}
      {value.replaceAll("_", " ")}
    </span>
  );
}
export function PageHeader({
  title,
  description,
  action,
  eyebrow,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className="modal">
          <div className="modal-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close dialog">
              <X size={18} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="muted">
            {description || "Manage your workspace securely."}
          </Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function Code({
  value,
  language = "JSON",
  editable = false,
  onChange,
}: {
  value: string;
  language?: string;
  editable?: boolean;
  onChange?: (v: string) => void;
}) {
  return (
    <div className="code-block">
      <div className="code-heading">
        <span>{language}</span>
        <CopyButton value={value} />
      </div>
      {editable ? (
        <Suspense fallback={<pre className="panel-body">{value}</pre>}>
          <JsonEditor value={value} editable onChange={onChange} />
        </Suspense>
      ) : (
        <pre className="panel-body">{value}</pre>
      )}
    </div>
  );
}
export function Empty({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <ShieldCheck size={32} />
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Loading() {
  return (
    <main id="main" className="loading-state" role="status" aria-live="polite">
      <Loader2 className="spin" aria-hidden="true" size={24} />
      <span>Loading your workspace…</span>
    </main>
  );
}
export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  return (
    <div className="empty-state" role="alert" aria-live="assertive">
      <CircleAlert size={28} />
      <h3>We couldn't load this view</h3>
      <p>{message}</p>
      <Button onClick={retry}>Try again</Button>
    </div>
  );
}
export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  const labelId = React.useId();
  const hintId = `${labelId}-hint`;
  const controls = React.Children.map(children, child => {
    if (
      !React.isValidElement(child) ||
      typeof child.type !== "string" ||
      !["input", "select", "textarea"].includes(child.type)
    )
      return child;
    return React.cloneElement(
      child as React.ReactElement<Record<string, unknown>>,
      {
        "aria-labelledby": labelId,
        ...(hint ? { "aria-describedby": hintId } : {}),
      }
    );
  });
  return (
    <label className="field">
      <span id={labelId}>{label}</span>
      {controls}
      {hint && <small id={hintId}>{hint}</small>}
    </label>
  );
}
