import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { failure } from "./lib/api-response";
import { env } from "./lib/env.config";
import authRoute from "./modules/auth/auth.route";
import { cacheMiddleware } from "./modules/cache/cache.middleware";
import conversationsRoute from "./modules/conversations/conversations.route";
import { healthRoute } from "./modules/health/health.route";
import messagesRoute from "./modules/messages/messages.route";
import usersRoute from "./modules/users/users.route";

const app = new Hono()
  .use("*", cacheMiddleware)
  .basePath("/api")
  .route("/health", healthRoute)
  .route("/auth", authRoute)
  .route("/users", usersRoute)
  .route("/conversations", conversationsRoute)
  .route("/conversations", messagesRoute);

app.onError((error, c) => {
  if (error instanceof HTTPException && error.status === 400) {
    return c.json(failure("VALIDATION_ERROR", error.message), 400);
  }

  console.error(error);

  return c.json(
    failure(
      "INTERNAL_SERVER_ERROR",
      env.NODE_ENV === "production" ? "Internal server error" : error.message
    ),
    500
  );
});

export type AppType = typeof app;

export default {
  port: env.PORT,
  fetch: app.fetch,
};
