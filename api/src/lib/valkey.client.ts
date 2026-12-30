import { env } from "./env.config";

export const valkey = new Bun.RedisClient(env.VALKEY_URL);
