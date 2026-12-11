import { Hono } from "hono";
import { env } from "./lib/env";
import { healthRoutes } from "./modules/health/health.route";

const app = new Hono().basePath("/api").route("/health", healthRoutes);

export type AppType = typeof app;

export default {
	port: env.PORT,
	fetch: app.fetch,
};
