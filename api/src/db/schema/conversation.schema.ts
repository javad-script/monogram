import {
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { usersTable } from "./auth.schema";

export const conversationsTable = pgTable(
  "conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    participant1Id: text("participant1_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    participant2Id: text("participant2_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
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
      table.participant2Id
    ),
    index("conversation_participant1_idx").on(table.participant1Id),
    index("conversation_participant2_idx").on(table.participant2Id),
  ]
);

export type Conversation = typeof conversationsTable.$inferSelect;
export type NewConversation = typeof conversationsTable.$inferInsert;

export const conversationParticipantsTable = pgTable(
  "conversation_participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversationsTable.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    // Per-user soft delete: removes the conversation from this user's list only.
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    unique("conversation_participant_user_unique").on(
      table.conversationId,
      table.userId
    ),
    index("conversation_participant_conversation_idx").on(table.conversationId),
    index("conversation_participant_user_idx").on(table.userId),
  ]
);

export type ConversationParticipant =
  typeof conversationParticipantsTable.$inferSelect;
export type NewConversationParticipant =
  typeof conversationParticipantsTable.$inferInsert;
