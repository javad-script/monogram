function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Wrap Better Auth JSON responses in the API envelope; pass through redirects and non-JSON. */
export async function wrapAuthResponse(res: Response): Promise<Response> {
  const contentType = res.headers.get("content-type") ?? "";
  const isRedirect = res.status >= 300 && res.status < 400;

  if (isRedirect || !contentType.includes("application/json")) {
    return res;
  }

  const body: unknown = await res.json().catch(() => null);

  const payload = res.ok
    ? { success: true, data: body, error: null }
    : {
        success: false,
        data: null,
        error: {
          code:
            isRecord(body) && typeof body.code === "string"
              ? body.code
              : "UNKNOWN_ERROR",
          message:
            isRecord(body) && typeof body.message === "string"
              ? body.message
              : "Unknown error",
        },
      };

  const headers = new Headers(res.headers);
  headers.delete("content-length");

  return new Response(JSON.stringify(payload), {
    status: res.status,
    headers,
  });
}
