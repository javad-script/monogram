import { eq } from "drizzle-orm";
import { db } from "../../db/db.client";
import { usersTable } from "../../db/schema";
import type { Profile, UpdateProfileInput } from "./users.validator";

const profileFields = {
  id: usersTable.id,
  firstname: usersTable.firstname,
  lastname: usersTable.lastname,
  bio: usersTable.bio,
  image: usersTable.image,
  birthdate: usersTable.birthdate,
};

export async function getProfile(userId: string): Promise<Profile | null> {
  const [profile] = await db
    .select(profileFields)
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  return profile ?? null;
}

export async function updateProfile(
  userId: string,
  update: UpdateProfileInput
): Promise<Profile | null> {
  const [profile] = await db
    .update(usersTable)
    .set(update)
    .where(eq(usersTable.id, userId))
    .returning(profileFields);

  return profile ?? null;
}
