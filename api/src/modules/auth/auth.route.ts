import { Hono } from "hono";
import { auth } from "../../lib/auth.config";
import { wrapAuthResponse } from "../../lib/auth-response";

const authRoute = new Hono();

authRoute.on(["GET", "POST"], "/*", async (c) =>
  wrapAuthResponse(await auth.handler(c.req.raw))
);

export default authRoute;
