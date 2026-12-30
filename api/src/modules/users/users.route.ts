import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { failure } from "../../lib/api-response";
import type { AuthEnv } from "../auth/auth.middleware";
import { requireAuth } from "../auth/auth.middleware";
import { getMyProfile, getUserById, updateMyProfile } from "./users.controller";
import { updateProfileSchema } from "./users.validator";

const usersRoute = new Hono<AuthEnv>()
  .use("*", requireAuth)
  .get("/me", getMyProfile)
  .patch(
    "/me",
    zValidator("json", updateProfileSchema, (result, c) => {
      if (!result.success) {
        return c.json(failure("VALIDATION_ERROR", "Invalid profile data"), 400);
      }
    }),
    (c) => updateMyProfile(c, c.req.valid("json"))
  )
  .get("/:userId", (c) => getUserById(c, c.req.param("userId")));

export default usersRoute;
