import {
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { usersTable } from "./auth.schema";
import { conversationsTable } from "./conversation.schema";

export const messagesTable = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => conversationsTable.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    // Client-generated id used for idempotent sends (prevents duplicate messages).
    clientMessageId: text("client_message_id").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    // Idempotency: the same client message cannot be stored twice in a conversation.
    unique("message_conversation_client_unique").on(
      table.conversationId,
      table.clientMessageId
    ),
    // Message history pagination ordered by creation time.
    index("message_conversation_created_idx").on(
      table.conversationId,
      table.createdAt
    ),
    index("message_sender_idx").on(table.senderId),
  ]
);

export type Message = typeof messagesTable.$inferSelect;
export type NewMessage = typeof messagesTable.$inferInsert;
