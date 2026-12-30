import { defineMiddleware } from "hono/handler";
import { auth } from "../../lib/auth.config";

type Session = typeof auth.$Infer.Session;

export type AuthEnv = {
  Variables: {
    user: Session["user"];
    session: Session["session"];
  };
};

/** Requires a valid Better Auth session and exposes `user` and `session` to downstream handlers. */
export const requireAuth = defineMiddleware<AuthEnv>(async (c, next) => {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session) {
    return c.json(
      {
        success: false,
        data: null,
        error: { code: "UNAUTHORIZED", message: "Unauthorized" },
      },
      401
    );
  }

  c.set("user", session.user);
  c.set("session", session.session);

  await next();
});
