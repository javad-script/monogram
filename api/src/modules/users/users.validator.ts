import { z } from "zod";

export type Profile = {
  id: string;
  firstname: string;
  lastname: string | null;
  bio: string;
  image: string | null;
  birthdate: Date | null;
};

export const updateProfileSchema = z
  .object({
    firstname: z.string().min(1).optional(),
    lastname: z.string().nullable().optional(),
    bio: z.string().optional(),
    image: z.string().nullable().optional(),
    birthdate: z.preprocess(
      (value) => (typeof value === "string" ? new Date(value) : value),
      z.date().nullable().optional()
    ),
  })
  .strict();

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
