type ErrorBody = {
	code?: string;
	message?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

/**
 * Normalize Better Auth's JSON responses to the API envelope:
 * { success, data, error }. Redirects and non-JSON responses are passed through.
 */
export async function wrapAuthResponse(res: Response): Promise<Response> {
	const contentType = res.headers.get("content-type") ?? "";
	const isRedirect = res.status >= 300 && res.status < 400;

	if (isRedirect || !contentType.includes("application/json")) return res;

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

	// Keep every Set-Cookie header intact (session cookies must survive).
	const cookies = res.headers.getSetCookie();
	if (cookies.length > 0) {
		headers.delete("set-cookie");
		for (const cookie of cookies) headers.append("set-cookie", cookie);
	}

	return new Response(JSON.stringify(payload), {
		status: res.status,
		headers,
	});
}
