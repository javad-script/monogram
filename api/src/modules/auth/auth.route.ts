import { Hono } from "hono";
import { wrapAuthResponse } from "../../lib/auth-response";
import { auth } from "../../lib/auth";

const authRoute = new Hono();

authRoute.on(["GET", "POST"], "/*", async (c) =>
	wrapAuthResponse(await auth.handler(c.req.raw)),
);

export default authRoute;
