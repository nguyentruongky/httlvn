import { Hono } from "hono";
import { logger } from "hono/logger";
import { serveStatic } from "hono/bun";
import { hasDatabase } from "../db";
import { dashboardRoute } from "./routes/dashboard";
import { churchesRoute } from "./routes/churches";
import { departmentsRoute } from "./routes/departments";
import { pastorRoute } from "./routes/pastor";
import { lessonsRoute } from "./routes/lessons";
import { authRoute } from "./routes/auth";

const app = new Hono();

app.use("*", logger());

app.onError((err, c) => {
  console.error("[API Error]", err);
  return c.json({ error: err.message || "Internal Server Error" }, 500);
});

const routes = app
  .basePath("/api")
  .get("/health", (c) => {
    return c.json({
      ok: true,
      service: "Ban Đại diện Tin Lành TP. HCM Church Management API",
      runtime: typeof Bun !== "undefined" ? `bun-${Bun.version}` : "node",
      database: hasDatabase ? "postgres-live" : "memory-172-seeded",
      timestamp: new Date().toISOString(),
    });
  })
  .route("/auth", authRoute)
  .route("/dashboard", dashboardRoute)
  .route("/churches", churchesRoute)
  .route("/departments", departmentsRoute)
  .route("/giao-pham", pastorRoute)
  .route("/lessons", lessonsRoute);

// Serve static files in production
app.use("/*", serveStatic({ root: "./dist" }));
app.get("/*", serveStatic({ path: "./dist/index.html" }));

export type AppType = typeof routes;
export default app;
