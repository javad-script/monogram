import type { MiddlewareHandler } from "hono";
import { serverCache } from "hono-server-cache";
import { valkey } from "../../lib/valkey";

const KEY_PREFIX = "monogram:cache:";
const TTL_SECONDS = 60;

/**
 * Server-side response cache backed by Valkey.
 *
 * Auth endpoints are excluded: Better Auth responses carry cookies/session data
 * and must never be served from a path-only cache. The caller's credential is
 * hashed into the key so two users cannot share a cached response.
 */
const cache = serverCache({
	matcher: (c) => {
		const path = c.req.path;
		const cacheable =
			path.startsWith("/api/") && !path.startsWith("/api/auth/");
		const isGet = c.req.method === "GET";

		return {
			read: cacheable && isGet,
			write: cacheable && isGet,
			invalidate: cacheable && !isGet,
		};
	},
	keyFn: (c) => {
		const credential =
			c.req.header("authorization") ?? c.req.header("cookie") ?? "anonymous";
		const identity = new Bun.CryptoHasher("sha256")
			.update(credential)
			.digest("hex");

		return `${KEY_PREFIX}${c.req.path}:${identity}`;
	},
	readCacheFn: async (key) => {
		const data = await valkey.get(key);
		return data ? JSON.parse(data) : null;
	},
	writeCacheFn: async (key, value) => {
		await valkey.set(key, JSON.stringify(value), "EX", TTL_SECONDS);
	},
	invalidateCacheFn: async (key) => {
		await valkey.del(key);
	},
});

/**
 * hono-server-cache targets Hono 4. It assigns to `c.json` to capture the
 * response body, but Hono 5 defines `c.json` as a getter-only prototype
 * property. Make it an own, writable property before handing off the context;
 * the rest of the context API is runtime-compatible.
 */
export const cacheMiddleware: MiddlewareHandler = async (c, next) => {
	Object.defineProperty(c, "json", {
		value: c.json.bind(c),
		writable: true,
		configurable: true,
	});

	return cache(c as never, next as never);
};
