import { Hono } from "hono";
import { env } from "./lib/env";
import { healthRoute } from "./modules/health/health.route";

const app = new Hono().basePath("/api").route("/health", healthRoute);

export type AppType = typeof app;

export default {
	port: env.PORT,
	fetch: app.fetch,
};
