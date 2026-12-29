import { defineRelationsPart } from "drizzle-orm";

import { account, user } from "./auth.schema";
import { conversation, conversationParticipant } from "./conversation.schema";

export * from "./auth.schema";
export * from "./conversation.schema";

export const authRelations = defineRelationsPart(
	{
		user,
		account,
		conversation,
		conversationParticipant,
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
	}),
);
