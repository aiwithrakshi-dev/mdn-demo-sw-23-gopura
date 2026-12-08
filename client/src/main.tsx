/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15000, refetchOnWindowFocus: false },
  },
});
function Mounted() {
  useLayoutEffect(() => {
    document.documentElement.dataset.appState = "ready";
  }, []);
  return null;
}
async function start() {
  try {
    const { default: App } = await import("./App");
    const container = document.getElementById("root");
    if (!container) throw new Error("Application mount is unavailable");
    createRoot(container).render(
      <QueryClientProvider client={queryClient}>
        <App />
        <Mounted />
      </QueryClientProvider>
    );
  } catch {
    document.documentElement.dataset.appState = "failed";
    const status = document.getElementById("boot-status");
    if (status)
      status.textContent =
        "The interactive app could not load. Your connection may have interrupted a page download. Reload to retry; the public reference remains available below.";
  }
}
void start();
