import { defineRelations } from "drizzle-orm";

import { accountsTable, usersTable } from "./auth.schema";
import {
  conversationParticipantsTable,
  conversationsTable,
} from "./conversation.schema";
import { messagesTable } from "./message.schema";

export * from "./auth.schema";
export * from "./conversation.schema";
export * from "./message.schema";

export const schemaRelations = defineRelations(
  {
    usersTable,
    accountsTable,
    conversationsTable,
    conversationParticipantsTable,
    messagesTable,
  },
  (r) => ({
    usersTable: {
      accounts: r.many.accountsTable({
        from: r.usersTable.id,
        to: r.accountsTable.userId,
      }),
      conversationParticipants: r.many.conversationParticipantsTable({
        from: r.usersTable.id,
        to: r.conversationParticipantsTable.userId,
      }),
      messages: r.many.messagesTable({
        from: r.usersTable.id,
        to: r.messagesTable.senderId,
      }),
    },
    accountsTable: {
      usersTable: r.one.usersTable({
        from: r.accountsTable.userId,
        to: r.usersTable.id,
      }),
    },
    conversationsTable: {
      participant1: r.one.usersTable({
        from: r.conversationsTable.participant1Id,
        to: r.usersTable.id,
      }),
      participant2: r.one.usersTable({
        from: r.conversationsTable.participant2Id,
        to: r.usersTable.id,
      }),
      conversationParticipants: r.many.conversationParticipantsTable({
        from: r.conversationsTable.id,
        to: r.conversationParticipantsTable.conversationId,
      }),
      messages: r.many.messagesTable({
        from: r.conversationsTable.id,
        to: r.messagesTable.conversationId,
      }),
    },
    conversationParticipantsTable: {
      conversationsTable: r.one.conversationsTable({
        from: r.conversationParticipantsTable.conversationId,
        to: r.conversationsTable.id,
      }),
      usersTable: r.one.usersTable({
        from: r.conversationParticipantsTable.userId,
        to: r.usersTable.id,
      }),
    },
    messagesTable: {
      conversationsTable: r.one.conversationsTable({
        from: r.messagesTable.conversationId,
        to: r.conversationsTable.id,
      }),
      sender: r.one.usersTable({
        from: r.messagesTable.senderId,
        to: r.usersTable.id,
      }),
    },
  })
);
