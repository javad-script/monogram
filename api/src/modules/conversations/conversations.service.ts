import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { db } from "../../db/db.client";
import { conversation, conversationParticipant, user } from "../../db/schema";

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
	userId: string,
): Promise<ConversationWithOtherUser[]> {
	// 1. Find conversations where the current user is a participant and hasn't soft-deleted.
	const myParticipations = await db
		.select({ conversationId: conversationParticipant.conversationId })
		.from(conversationParticipant)
		.where(
			and(
				eq(conversationParticipant.userId, userId),
				isNull(conversationParticipant.deletedAt),
			),
		);

	if (myParticipations.length === 0) return [];

	const conversationIds = myParticipations.map((p) => p.conversationId);

	// 2. Get conversation details.
	const conversations = await db
		.select({
			id: conversation.id,
			participant1Id: conversation.participant1Id,
			participant2Id: conversation.participant2Id,
			createdAt: conversation.createdAt,
			updatedAt: conversation.updatedAt,
		})
		.from(conversation)
		.where(inArray(conversation.id, conversationIds))
		.orderBy(desc(conversation.updatedAt));

	// 3. Get other participants (the ones that aren't the current user).
	const otherParticipants = await db
		.select({
			conversationId: conversationParticipant.conversationId,
			userId: conversationParticipant.userId,
			firstname: user.firstname,
			lastname: user.lastname,
			image: user.image,
		})
		.from(conversationParticipant)
		.innerJoin(user, eq(user.id, conversationParticipant.userId))
		.where(
			and(
				inArray(conversationParticipant.conversationId, conversationIds),
				ne(conversationParticipant.userId, userId),
			),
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
 * Soft-delete a conversation from the current user's list only.
 * Sets conversation_participant.deletedAt = now. Does not affect the other participant.
 */
export async function softDeleteConversation(
	conversationId: string,
	userId: string,
): Promise<{ id: string } | null> {
	const [result] = await db
		.update(conversationParticipant)
		.set({ deletedAt: new Date() })
		.where(
			and(
				eq(conversationParticipant.conversationId, conversationId),
				eq(conversationParticipant.userId, userId),
				isNull(conversationParticipant.deletedAt),
			),
		)
		.returning({ id: conversationParticipant.id });

	return result ?? null;
}
