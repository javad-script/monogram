import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { type AuthEnv, requireAuth } from "../auth/auth.middleware";
import {
	deleteMyConversation,
	listMyConversations,
} from "./conversations.controller";
import {
	conversationIdParam,
	conversationListQuery,
} from "./conversations.validator";

const conversationsRoute = new Hono<AuthEnv>()
	.use("*", requireAuth)
	.get("/", zValidator("query", conversationListQuery), listMyConversations)
	.delete("/:conversationId", zValidator("param", conversationIdParam), (c) =>
		deleteMyConversation(c, c.req.param("conversationId")),
	);

export default conversationsRoute;
