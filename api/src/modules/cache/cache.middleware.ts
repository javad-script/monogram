import type { MiddlewareHandler } from "hono";
import { serverCache } from "hono-server-cache";
import { valkey } from "../../lib/valkey.client";

const KEY_PREFIX = "monogram:cache:";
const TTL_SECONDS = 60;

/**
 * Cache GET responses by path and caller credential. Auth routes are excluded
 * because their bodies carry cookies and session data.
 */
const cache = serverCache({
  matcher: (c) => {
    const { path } = c.req;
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
 * hono-server-cache assigns to c.json to capture bodies, but Hono 5 defines it as
 * getter-only. Make it a writable own property; the rest of the context is compatible.
 */
export const cacheMiddleware: MiddlewareHandler = (c, next) => {
  Object.defineProperty(c, "json", {
    value: c.json.bind(c),
    writable: true,
    configurable: true,
  });

  return cache(c as never, next as never);
};
