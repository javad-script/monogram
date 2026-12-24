import { Hono } from "hono";
import { env } from "./lib/env.config";
import authRoute from "./modules/auth/auth.route";
import { cacheMiddleware } from "./modules/cache/cache.middleware";
import { healthRoute } from "./modules/health/health.route";

const app = new Hono()
	.use("*", cacheMiddleware)
	.basePath("/api")
	.route("/health", healthRoute)
	.route("/auth", authRoute);

app.onError((error, c) => {
	console.error(error);

	return c.json(
		{
			success: false,
			data: null,
			error: {
				code: "INTERNAL_SERVER_ERROR",
				message:
					env.NODE_ENV === "production"
						? "Internal server error"
						: error.message,
			},
		},
		500,
	);
});

export type AppType = typeof app;

export default {
	port: env.PORT,
	fetch: app.fetch,
};
