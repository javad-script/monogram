import { env } from "./env";

export const valkey = new Bun.RedisClient(env.VALKEY_URL);
