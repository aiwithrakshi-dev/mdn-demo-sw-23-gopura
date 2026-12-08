/*! Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ */
import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";
import { initialPublicHtml } from "../gopura/publicHtml";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    // Keep the file-serving limits of vite.config.ts; only the options above differ here.
    server: { ...viteConfig.server, ...serverOptions },
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      const rendered = initialPublicHtml(page, req.originalUrl);
      res
        .status(rendered.status)
        .set({ "Content-Type": "text/html", "Cache-Control": "no-store" })
        .end(rendered.html);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath, { index: false }));

  // Public reference content is delivered without executing JavaScript. Private
  // application routes retain an unpopulated, noindex shell and no-store cache.
  app.use("*", async (req, res, next) => {
    try {
      if (
        /\.(?:js|css|json|png|webp|svg|woff2?|mp4|webm|vtt|xml|txt)$/.test(
          req.originalUrl.split("?")[0]
        ) ||
        req.originalUrl.startsWith("/api/")
      ) {
        res.status(404).end();
        return;
      }
      const template = await fs.promises.readFile(
        path.resolve(distPath, "index.html"),
        "utf8"
      );
      const rendered = initialPublicHtml(template, req.originalUrl);
      res
        .status(rendered.status)
        .set({ "Content-Type": "text/html", "Cache-Control": "no-store" })
        .end(rendered.html);
    } catch (error) {
      next(error);
    }
  });
}
