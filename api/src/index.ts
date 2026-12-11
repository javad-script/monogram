import { Hono } from "hono";
import { healthRoutes } from "./modules/health/health.route";

const app = new Hono().basePath("/api").route("/health", healthRoutes);

export type AppType = typeof app;

export default {
	port: process.env.PORT,
	fetch: app.fetch,
};
