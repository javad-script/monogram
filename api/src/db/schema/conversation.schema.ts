import {
	index,
	pgTable,
	text,
	timestamp,
	unique,
	uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.schema";

export const conversation = pgTable(
	"conversation",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		participant1Id: text("participant1_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		participant2Id: text("participant2_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		// Prevent duplicate direct conversations between the same pair of users.
		// Service layer normalizes so participant1Id < participant2Id alphabetically.
		unique("conversation_participants_unique").on(
			table.participant1Id,
			table.participant2Id,
		),
		index("conversation_participant1_idx").on(table.participant1Id),
		index("conversation_participant2_idx").on(table.participant2Id),
	],
);

export const conversationParticipant = pgTable(
	"conversation_participant",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		conversationId: uuid("conversation_id")
			.notNull()
			.references(() => conversation.id, { onDelete: "cascade" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		// Per-user soft delete: removes the conversation from this user's list only.
		deletedAt: timestamp("deleted_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		unique("conversation_participant_user_unique").on(
			table.conversationId,
			table.userId,
		),
		index("conversation_participant_conversation_idx").on(
			table.conversationId,
		),
		index("conversation_participant_user_idx").on(table.userId),
	],
);
