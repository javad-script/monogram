import { defineRelationsPart } from "drizzle-orm";

import { account, user } from "./auth.schema";
import { conversation, conversationParticipant } from "./conversation.schema";
import { message } from "./message.schema";

export * from "./auth.schema";
export * from "./conversation.schema";
export * from "./message.schema";

export const authRelations = defineRelationsPart(
	{
		user,
		account,
		conversation,
		conversationParticipant,
		message,
	},
	(r) => ({
		user: {
			accounts: r.many.account({
				from: r.user.id,
				to: r.account.userId,
			}),
			conversationParticipants: r.many.conversationParticipant({
				from: r.user.id,
				to: r.conversationParticipant.userId,
			}),
			messages: r.many.message({
				from: r.user.id,
				to: r.message.senderId,
			}),
		},
		account: {
			user: r.one.user({
				from: r.account.userId,
				to: r.user.id,
			}),
		},
		conversation: {
			participant1: r.one.user({
				from: r.conversation.participant1Id,
				to: r.user.id,
			}),
			participant2: r.one.user({
				from: r.conversation.participant2Id,
				to: r.user.id,
			}),
			conversationParticipants: r.many.conversationParticipant({
				from: r.conversation.id,
				to: r.conversationParticipant.conversationId,
			}),
			messages: r.many.message({
				from: r.conversation.id,
				to: r.message.conversationId,
			}),
		},
		conversationParticipant: {
			conversation: r.one.conversation({
				from: r.conversationParticipant.conversationId,
				to: r.conversation.id,
			}),
			user: r.one.user({
				from: r.conversationParticipant.userId,
				to: r.user.id,
			}),
		},
		message: {
			conversation: r.one.conversation({
				from: r.message.conversationId,
				to: r.conversation.id,
			}),
			sender: r.one.user({
				from: r.message.senderId,
				to: r.user.id,
			}),
		},
	}),
);
