import type { Context } from "hono";
import { failure, success } from "../../lib/api-response";
import type { AuthEnv } from "../auth/auth.middleware";
import { getProfile, updateProfile } from "./users.service";
import type { Profile, UpdateProfileInput } from "./users.validator";

type UserContext = Context<AuthEnv>;

function profileResponse(c: UserContext, profile: Profile | null) {
  return profile
    ? c.json(success(profile))
    : c.json(failure("USER_NOT_FOUND", "User not found"), 404);
}

export async function getMyProfile(c: UserContext) {
  return profileResponse(c, await getProfile(c.get("user").id));
}

export async function updateMyProfile(
  c: UserContext,
  data: UpdateProfileInput
) {
  return profileResponse(c, await updateProfile(c.get("user").id, data));
}

export async function getUserById(c: UserContext, userId: string) {
  return profileResponse(c, await getProfile(userId));
}
