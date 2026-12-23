import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { serveStatic } from "hono/bun";
import { searchRoute } from "./routes/search";
import { dashboardRoute } from "./routes/dashboard";
import { churchesRoute } from "./routes/churches";
import { departmentsRoute } from "./routes/departments";
import { pastorRoute } from "./routes/pastor";
import { lessonsRoute } from "./routes/lessons";
import { authRoute } from "./routes/auth";
import { ministryContactsRoute } from "./routes/ministry-contacts";

import { editRequestsRoute } from "./routes/edit-requests";

const app = new Hono();

app.use("*", logger());

app.onError((err, c) => {
  console.error("[API Error]", err);
  let cause: unknown = err;
  for (let depth = 0; depth < 5 && cause instanceof Error; depth++) {
    if (/EMAXCONNSESSION|max clients reached|too many clients/i.test(cause.message)) {
      c.header("Retry-After", "5");
      return c.json({ error: "Kết nối dữ liệu đang bận. Vui lòng thử lại sau vài giây." }, 503);
    }
    cause = (cause as Error & { cause?: unknown }).cause;
  }
  return c.json({ error: err instanceof HTTPException ? err.message : "Không thể xử lý yêu cầu. Vui lòng thử lại sau." }, err instanceof HTTPException ? err.status : 500);
});

const routes = app
  .basePath("/api")
  .get("/health", (c) => {
    return c.json({
      ok: true,
      service: "Ban Đại diện Tin Lành TP. HCM Church Management API",
      runtime: typeof Bun !== "undefined" ? `bun-${Bun.version}` : "node",
      database: "postgres-live",
      timestamp: new Date().toISOString(),
    });
  })
  .route("/edit-requests", editRequestsRoute)
  .route("/auth", authRoute)
  .route("/dashboard", dashboardRoute)
  .route("/search", searchRoute)
  .route("/churches", churchesRoute)
  .route("/departments", departmentsRoute)
  .route("/ministry-contacts", ministryContactsRoute)
  .route("/giao-pham", pastorRoute)
  .route("/lessons", lessonsRoute);

// Serve static files in production
app.use("/*", serveStatic({ root: "./dist" }));
app.get("/*", serveStatic({ path: "./dist/index.html" }));

export type AppType = typeof routes;
export default app;
