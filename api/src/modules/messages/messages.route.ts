import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { AuthEnv } from "../auth/auth.middleware";
import { requireAuth } from "../auth/auth.middleware";
import { conversationIdSchema } from "../conversations/conversations.validator";
import { getMessages } from "./messages.controller";

const messagesRoute = new Hono<AuthEnv>()
  .use("*", requireAuth)
  .get(
    "/:conversationId/messages",
    zValidator("param", conversationIdSchema),
    (c) => getMessages(c, c.req.valid("param").conversationId)
  );

export default messagesRoute;
