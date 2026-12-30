import { describe, expect, test } from "bun:test";
import { wrapAuthResponse } from "./auth-response";

describe("wrapAuthResponse", () => {
  test("wraps a successful JSON response", async () => {
    const res = Response.json(
      { id: 1 },
      {
        headers: { "content-type": "application/json" },
      }
    );

    const out = await wrapAuthResponse(res);

    expect(out.status).toBe(200);
    expect(await out.json()).toEqual({
      success: true,
      data: { id: 1 },
      error: null,
    });
  });

  test("wraps an error and preserves every cookie", async () => {
    const res = new Response(JSON.stringify({ error: "bad" }), {
      status: 400,
      headers: [
        ["content-type", "application/json"],
        ["set-cookie", "a=1; HttpOnly"],
        ["set-cookie", "b=2; Secure"],
      ],
    });

    const out = await wrapAuthResponse(res);

    expect(out.status).toBe(400);
    expect(out.headers.getSetCookie()).toEqual([
      "a=1; HttpOnly",
      "b=2; Secure",
    ]);
    expect(await out.json()).toEqual({
      success: false,
      data: null,
      error: { code: "UNKNOWN_ERROR", message: "Unknown error" },
    });
  });

  test("passes redirects and non-JSON through", async () => {
    const redirect = new Response(null, {
      status: 302,
      headers: { location: "/next" },
    });
    expect((await wrapAuthResponse(redirect)).status).toBe(302);

    const text = new Response("ok", {
      headers: { "content-type": "text/plain" },
    });
    expect(await (await wrapAuthResponse(text)).text()).toBe("ok");
  });
});
