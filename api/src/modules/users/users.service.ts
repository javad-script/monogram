import { eq } from "drizzle-orm";
import { db } from "../../db/db.client";
import { user } from "../../db/schema";
import type { Profile, UpdateProfileInput } from "./users.validator";

const profileFields = {
	id: user.id,
	firstname: user.firstname,
	lastname: user.lastname,
	bio: user.bio,
	image: user.image,
	birthdate: user.birthdate,
};

export async function getProfile(userId: string): Promise<Profile | null> {
	const [profile] = await db
		.select(profileFields)
		.from(user)
		.where(eq(user.id, userId))
		.limit(1);

	return profile ?? null;
}

export async function updateProfile(
	userId: string,
	update: UpdateProfileInput,
): Promise<Profile | null> {
	const [profile] = await db
		.update(user)
		.set(update)
		.where(eq(user.id, userId))
		.returning(profileFields);

	return profile ?? null;
}
