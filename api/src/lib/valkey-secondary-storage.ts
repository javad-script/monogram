import type { SecondaryStorage } from "better-auth";
import { valkey } from "./valkey";

const KEY_PREFIX = "monogram:auth:";

/** INCR and set the TTL only on first creation, in one atomic operation. */
const INCREMENT_SCRIPT = `
local value = redis.call("INCR", KEYS[1])
if value == 1 then
  redis.call("EXPIRE", KEYS[1], ARGV[1])
end
return value
`;

const prefixed = (key: string) => `${KEY_PREFIX}${key}`;

/** Better Auth secondary storage backed by the shared Bun Valkey client. */
export const valkeySecondaryStorage: SecondaryStorage = {
	get: (key) => valkey.get(prefixed(key)),

	getAndDelete: (key) => valkey.getdel(prefixed(key)),

	async increment(key, ttl) {
		if (!Number.isInteger(ttl) || ttl <= 0) {
			throw new TypeError("Valkey increment TTL must be a positive integer");
		}

		return Number(await valkey.eval(INCREMENT_SCRIPT, 1, prefixed(key), ttl));
	},

	async set(key, value, ttl) {
		if (ttl !== undefined) {
			if (!Number.isInteger(ttl) || ttl <= 0) {
				throw new TypeError("Valkey set TTL must be a positive integer");
			}
			await valkey.set(prefixed(key), value, "EX", ttl);
			return;
		}

		await valkey.set(prefixed(key), value);
	},

	async delete(key) {
		await valkey.del(prefixed(key));
	},
};
