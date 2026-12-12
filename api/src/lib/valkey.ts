import { env } from "./env";

/** Shared Bun Redis client connected to Valkey. */
export const valkey = new Bun.RedisClient(env.VALKEY_URL);
