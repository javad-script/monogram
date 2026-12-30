import type { Context } from "hono";
import { failure, success } from "../../lib/api-response";
import type { AuthEnv } from "../auth/auth.middleware";
import { getConversationMessages } from "./messages.service";

type UserContext = Context<AuthEnv>;

export async function getMessages(c: UserContext, conversationId: string) {
  const userId = c.get("user").id;
  const messages = await getConversationMessages(conversationId, userId);

  if (!messages) {
    return c.json(
      failure(
        "CONVERSATION_NOT_FOUND",
        "Conversation not found or not accessible"
      ),
      404
    );
  }

  return c.json(success(messages));
}
