import type { Context } from "hono";
import { failure, success } from "../../lib/api-response";
import { valkey } from "../../lib/valkey.client";
import type { AuthEnv } from "../auth/auth.middleware";
import {
  getConversation,
  listConversations,
  softDeleteConversation,
} from "./conversations.service";

type UserContext = Context<AuthEnv>;

/**
 * Cache key for GET /api/conversations, matching the format used by cache.middleware
 * so DELETE can invalidate the cached list for the current user.
 */
function conversationListCacheKey(credential: string | undefined): string {
  const identity = new Bun.CryptoHasher("sha256")
    .update(credential ?? "anonymous")
    .digest("hex");
  return `monogram:cache:/api/conversations:${identity}`;
}

export async function listMyConversations(c: UserContext) {
  const userId = c.get("user").id;
  const conversations = await listConversations(userId);
  return c.json(success(conversations));
}

export async function getMyConversation(c: UserContext) {
  const userId = c.get("user").id;
  const conversationId = c.req.param("conversationId");

  if (!conversationId) {
    return c.json(
      failure(
        "CONVERSATION_NOT_FOUND",
        "Conversation not found or not accessible"
      ),
      404
    );
  }

  const conversation = await getConversation(conversationId, userId);

  if (!conversation) {
    return c.json(
      failure(
        "CONVERSATION_NOT_FOUND",
        "Conversation not found or not accessible"
      ),
      404
    );
  }

  return c.json(success(conversation));
}

export async function deleteMyConversation(
  c: UserContext,
  conversationId: string
) {
  const userId = c.get("user").id;
  const result = await softDeleteConversation(conversationId, userId);

  if (!result) {
    return c.json(
      failure(
        "CONVERSATION_NOT_FOUND",
        "Conversation not found or already deleted from your list"
      ),
      404
    );
  }

  // Invalidate the cached conversation list for this user so the next GET
  // reflects the removal.
  const credential = c.req.header("authorization") ?? c.req.header("cookie");
  await valkey.del(conversationListCacheKey(credential));

  return c.json(success(null));
}
