/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { lazy, Suspense, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { Sun, Moon } from "lucide-react";
import { safeStorageGet, safeStorageSet } from "./lib/storage";
import Landing from "./pages/Landing";
import { Loading } from "./components/GopuraUI";
import ErrorBoundary from "./components/ErrorBoundary";
const Console = lazy(() => import("./pages/Console"));
const Public = lazy(() => import("./pages/Public"));
const Auth = lazy(() => import("./pages/Auth"));
function AppRoutes() {
  const location = useLocation();
  const [light, setLight] = useState(
    () => safeStorageGet("gopura-theme") === "light"
  );
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    document.documentElement.classList.toggle("light", light);
    safeStorageSet("gopura-theme", light ? "light" : "dark");
  }, [light]);
  useEffect(() => {
    setSlot(null);
    const find = () => {
      const node = document.getElementById("theme-slot");
      if (node) {
        setSlot(node);
        observer.disconnect();
      }
    };
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    find();
    return () => observer.disconnect();
  }, [location.pathname]);
  const control = (
    <button
      className={`icon-button ${slot ? "theme-in-chrome" : "theme-toggle"}`}
      aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      title={light ? "Dark theme" : "Light theme"}
      onClick={() => setLight(!light)}
    >
      {light ? <Moon size={17} /> : <Sun size={17} />}
    </button>
  );
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app/*" element={<Console />} />
          <Route path="/admin/*" element={<Console admin />} />
          <Route path="/login" element={<Auth />} />
          <Route path="/signup" element={<Auth />} />
          <Route path="/forgot-password" element={<Auth />} />
          <Route path="/reset-password/:token" element={<Auth />} />
          <Route path="/*" element={<Public />} />
        </Routes>
      </Suspense>
      {slot
        ? createPortal(control, slot)
        : !location.pathname.startsWith("/app") &&
            !location.pathname.startsWith("/admin")
          ? control
          : null}
      <Toaster
        theme={light ? "light" : "dark"}
        position="bottom-right"
        richColors
      />
    </>
  );
}
export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
