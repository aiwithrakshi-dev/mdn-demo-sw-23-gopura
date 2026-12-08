/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { Component, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { CREDIT, APP_NAME } from "@shared/credits";
interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
}
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(): State {
    return { hasError: true };
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <main id="main" className="wrap public-page" role="alert">
        <AlertTriangle size={32} aria-hidden="true" />
        <h1>{APP_NAME} needs a fresh page load</h1>
        <p>
          A page component could not finish loading. Your saved workspace data
          remains in the database. Reload to retry, or return to the public
          landing page.
        </p>
        <div className="tag-row">
          <button
            className="btn primary"
            onClick={() => window.location.reload()}
          >
            <RotateCcw size={16} /> Reload page
          </button>
          <a className="btn secondary" href="/">
            Return to Gopura
          </a>
        </div>
        <footer>
          <p>
            <a href={CREDIT.url} target="_blank" rel="noopener">
              {CREDIT.line}
            </a>
          </p>
          <p>
            <a href={CREDIT.contact.link}>
              {CREDIT.contact.label}: {CREDIT.contact.whatsapp}
            </a>
          </p>
        </footer>
      </main>
    );
  }
}
