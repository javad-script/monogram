import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "../../db/db.client";
import {
	conversationParticipant,
	message,
} from "../../db/schema";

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
	userId: string,
): Promise<ConversationMessage[] | null> {
	const [participation] = await db
		.select({ id: conversationParticipant.id })
		.from(conversationParticipant)
		.where(
			and(
				eq(conversationParticipant.conversationId, conversationId),
				eq(conversationParticipant.userId, userId),
				isNull(conversationParticipant.deletedAt),
			),
		)
		.limit(1);

	if (!participation) return null;

	return db
		.select({
			id: message.id,
			conversationId: message.conversationId,
			senderId: message.senderId,
			content: message.content,
			clientMessageId: message.clientMessageId,
			createdAt: message.createdAt,
		})
		.from(message)
		.where(eq(message.conversationId, conversationId))
		.orderBy(asc(message.createdAt), asc(message.id));
}
