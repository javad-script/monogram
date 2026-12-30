import { z } from "zod";

export const conversationIdSchema = z.object({
  conversationId: z.string().uuid("Invalid conversation ID"),
});

export const conversationListQuerySchema = z
  .object({
    cursor: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();
