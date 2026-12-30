import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../db/db.client";
import { conversationParticipantsTable, messagesTable } from "../../db/schema";

export type ConversationMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  clientMessageId: string;
  createdAt: Date;
};

/**
 * Get all messages of a conversation in chronological order.
 * Returns null when the user is not an active participant of the conversation.
 */
export async function getConversationMessages(
  conversationId: string,
  userId: string
): Promise<ConversationMessage[] | null> {
  const [participation] = await db
    .select({ id: conversationParticipantsTable.id })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, conversationId),
        eq(conversationParticipantsTable.userId, userId),
        isNull(conversationParticipantsTable.deletedAt)
      )
    )
    .limit(1);

  if (!participation) {
    return null;
  }

  return db
    .select({
      id: messagesTable.id,
      conversationId: messagesTable.conversationId,
      senderId: messagesTable.senderId,
      content: messagesTable.content,
      clientMessageId: messagesTable.clientMessageId,
      createdAt: messagesTable.createdAt,
    })
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conversationId))
    .orderBy(asc(messagesTable.createdAt), asc(messagesTable.id));
}
