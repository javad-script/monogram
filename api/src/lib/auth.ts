import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { customSession, phoneNumber } from "better-auth/plugins";
import { db } from "../db";
import { account, user, verification } from "../db/schema";
import { env } from "./env";
import { valkeySecondaryStorage } from "./valkey-secondary-storage";

const isDevelopment = env.NODE_ENV === "development";
const iranianPhoneNumber = /^09\d{9}$/;
const devOtpCodes = new Map<string, string>();

async function deliverOtp(phoneNumber: string, code: string): Promise<void> {
	// Local development: keep the code in memory and return it from the after hook.
	if (isDevelopment) {
		devOtpCodes.set(phoneNumber, code);
		return;
	}

	if (!env.SMS_WEBHOOK_URL) {
		throw new Error("SMS_WEBHOOK_URL is not configured");
	}

	const response = await fetch(env.SMS_WEBHOOK_URL, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			...(env.SMS_WEBHOOK_TOKEN
				? { authorization: `Bearer ${env.SMS_WEBHOOK_TOKEN}` }
				: {}),
		},
		body: JSON.stringify({ phoneNumber, code }),
	});

	if (!response.ok) {
		throw new Error(`SMS webhook failed with status ${response.status}`);
	}
}

export const auth = betterAuth({
	baseURL: env.BETTER_AUTH_URL,
	secret: env.BETTER_AUTH_SECRET,
	advanced: {
		disableOriginCheck: isDevelopment,
	},
	user: {
		deleteUser: { enabled: true },
		fields: {
			name: "firstname",
		},
		additionalFields: {
			username: { type: "string", required: false, unique: true },
			lastname: { type: "string", required: false },
			bio: { type: "string", required: false, defaultValue: "" },
			birthdate: { type: "date", required: false },
		},
	},
	database: drizzleAdapter(db, {
		provider: "pg",
		schema: { user, account, verification },
	}),
	// Sessions live only in Valkey; users and other permanent data stay in PostgreSQL.
	secondaryStorage: valkeySecondaryStorage,
	session: {
		expiresIn: 60 * 60 * 24 * 30,
		updateAge: 60 * 60 * 24,
		storeSessionInDatabase: false,
	},
	// Keep OTP verification records in PostgreSQL as before.
	verification: {
		storeInDatabase: true,
	},
	rateLimit: {
		enabled: true,
		window: 60,
		max: 10,
		customRules: {
			"/phone-number/send-otp": { window: 120, max: 1 },
		},
	},
	plugins: [
		phoneNumber({
			otpLength: 6,
			allowedAttempts: 3,
			requireVerification: true,
			sendOTP: async ({ phoneNumber, code }) => {
				await deliverOtp(phoneNumber, code);
			},
			phoneNumberValidator: (phoneNumber) =>
				iranianPhoneNumber.test(phoneNumber),
			signUpOnVerification: {
				// Emails are still unique/not null in the user table, so phone-only
				// users need a deterministic, unique placeholder email.
				getTempEmail: (phoneNumber) =>
					`${phoneNumber}@phone.monogram.local`,
				getTempName: (phoneNumber) => phoneNumber,
			},
		}),
		customSession(async ({ user, session }) => {
			const { name, ...rest } = user;
			return { user: { ...rest, firstname: name }, session };
		}),
	],
	hooks: {
		after: createAuthMiddleware(async (ctx) => {
			if (!isDevelopment || ctx.path !== "/phone-number/send-otp") return;
			if (ctx.context.returned instanceof Error) return;

			const body = ctx.body;
			const phoneNumber =
				body && typeof body.phoneNumber === "string"
					? body.phoneNumber
					: null;
			if (!phoneNumber) return;

			const code = devOtpCodes.get(phoneNumber);
			if (!code) return;

			devOtpCodes.delete(phoneNumber);
			return ctx.json({ code });
		}),
	},
});
