import { and, desc, eq, inArray, isNull, ne, or } from "drizzle-orm";
import { db } from "../../db/db.client";
import {
  conversationParticipantsTable,
  conversationsTable,
  usersTable,
} from "../../db/schema";

export type ConversationWithOtherUser = {
  id: string;
  participant1Id: string;
  participant2Id: string;
  createdAt: Date;
  updatedAt: Date;
  otherUser: {
    id: string;
    firstname: string;
    lastname: string | null;
    image: string | null;
  } | null;
};

/**
 * List the current user's conversations.
 * Only returns conversations where the user is a participant and has not
 * soft-deleted the conversation from their own list. Ordered by most recent.
 */
export async function listConversations(
  userId: string
): Promise<ConversationWithOtherUser[]> {
  // 1. Find conversations where the current user is a participant and hasn't soft-deleted.
  const myParticipations = await db
    .select({ conversationId: conversationParticipantsTable.conversationId })
    .from(conversationParticipantsTable)
    .where(
      and(
        eq(conversationParticipantsTable.userId, userId),
        isNull(conversationParticipantsTable.deletedAt)
      )
    );

  if (myParticipations.length === 0) {
    return [];
  }

  const conversationIds = myParticipations.map((p) => p.conversationId);

  // 2. Get conversation details.
  const conversations = await db
    .select({
      id: conversationsTable.id,
      participant1Id: conversationsTable.participant1Id,
      participant2Id: conversationsTable.participant2Id,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
    })
    .from(conversationsTable)
    .where(inArray(conversationsTable.id, conversationIds))
    .orderBy(desc(conversationsTable.updatedAt));

  // 3. Get other participants (the ones that aren't the current user).
  const otherParticipants = await db
    .select({
      conversationId: conversationParticipantsTable.conversationId,
      userId: conversationParticipantsTable.userId,
      firstname: usersTable.firstname,
      lastname: usersTable.lastname,
      image: usersTable.image,
    })
    .from(conversationParticipantsTable)
    .innerJoin(
      usersTable,
      eq(usersTable.id, conversationParticipantsTable.userId)
    )
    .where(
      and(
        inArray(conversationParticipantsTable.conversationId, conversationIds),
        ne(conversationParticipantsTable.userId, userId)
      )
    );

  // 4. Map other participants by conversation ID.
  const otherByConversation = new Map<
    string,
    (typeof otherParticipants)[number]
  >();
  for (const p of otherParticipants) {
    otherByConversation.set(p.conversationId, p);
  }

  return conversations.map((c) => {
    const other = otherByConversation.get(c.id);
    return {
      id: c.id,
      participant1Id: c.participant1Id,
      participant2Id: c.participant2Id,
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      otherUser: other
        ? {
            id: other.userId,
            firstname: other.firstname,
            lastname: other.lastname,
            image: other.image,
          }
        : null,
    };
  });
}

/**
 * Get a single conversation by ID. Only returns the conversation when the
 * given user is an active participant (not soft-deleted).
 */
export async function getConversation(
  conversationId: string,
  userId: string
): Promise<ConversationWithOtherUser | null> {
  const [conversation] = await db
    .select({
      id: conversationsTable.id,
      participant1Id: conversationsTable.participant1Id,
      participant2Id: conversationsTable.participant2Id,
      createdAt: conversationsTable.createdAt,
      updatedAt: conversationsTable.updatedAt,
    })
    .from(conversationsTable)
    .where(
      and(
        eq(conversationsTable.id, conversationId),
        or(
          eq(conversationsTable.participant1Id, userId),
          eq(conversationsTable.participant2Id, userId)
        )
      )
    )
    .limit(1);

  if (!conversation) {
    return null;
  }

  // Determine the other participant.
  const otherUserId =
    conversation.participant1Id === userId
      ? conversation.participant2Id
      : conversation.participant1Id;

  const [other] = await db
    .select({
      id: usersTable.id,
      firstname: usersTable.firstname,
      lastname: usersTable.lastname,
      image: usersTable.image,
    })
    .from(usersTable)
    .where(eq(usersTable.id, otherUserId))
    .limit(1);

  return {
    id: conversation.id,
    participant1Id: conversation.participant1Id,
    participant2Id: conversation.participant2Id,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    otherUser: other ?? null,
  };
}

/**
 * Soft-delete a conversation from the current user's list only.
 * Sets conversation_participant.deletedAt = now. Does not affect the other participant.
 */
export async function softDeleteConversation(
  conversationId: string,
  userId: string
): Promise<{ id: string } | null> {
  const [result] = await db
    .update(conversationParticipantsTable)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(conversationParticipantsTable.conversationId, conversationId),
        eq(conversationParticipantsTable.userId, userId),
        isNull(conversationParticipantsTable.deletedAt)
      )
    )
    .returning({ id: conversationParticipantsTable.id });

  return result ?? null;
}
