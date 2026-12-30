import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { AuthEnv } from "../auth/auth.middleware";
import { requireAuth } from "../auth/auth.middleware";
import {
  deleteMyConversation,
  getMyConversation,
  listMyConversations,
} from "./conversations.controller";
import {
  conversationIdSchema,
  conversationListQuerySchema,
} from "./conversations.validator";

const conversationsRoute = new Hono<AuthEnv>()
  .use("*", requireAuth)
  .get(
    "/",
    zValidator("query", conversationListQuerySchema),
    listMyConversations
  )
  .get(
    "/:conversationId",
    zValidator("param", conversationIdSchema),
    getMyConversation
  )
  .delete("/:conversationId", zValidator("param", conversationIdSchema), (c) =>
    deleteMyConversation(c, c.req.param("conversationId"))
  );

export default conversationsRoute;
