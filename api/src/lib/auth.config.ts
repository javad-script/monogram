import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { customSession, phoneNumber } from "better-auth/plugins";
import { db } from "../db/db.client";
import * as schema from "../db/schema";
import { env } from "./env.config";
import { valkeySecondaryStorage } from "./valkey-secondary-storage.client";

const isDevelopment = env.NODE_ENV === "development";
const iranianPhoneNumber = /^09\d{9}$/u;
const devOtpCodes = new Map<string, string>();

async function deliverOtp(phone: string, code: string): Promise<void> {
  if (isDevelopment) {
    devOtpCodes.set(phone, code);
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
    body: JSON.stringify({ phone, code }),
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
    // Better Auth resolves models by key ("user", "account"), while our
    // Drizzle exports follow the project's *Table naming convention.
    schema: {
      ...schema,
      user: schema.usersTable,
      account: schema.accountsTable,
    },
  }),
  // Sessions and verification codes live only in Valkey (Redis) with TTL;
  // users and other permanent data stay in PostgreSQL.
  secondaryStorage: valkeySecondaryStorage,
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    storeSessionInDatabase: false,
  },
  // OTP verification codes live in Valkey secondary storage (not PostgreSQL).
  verification: {
    storeInDatabase: false,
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
      sendOTP: async ({ phoneNumber: phone, code }) => {
        await deliverOtp(phone, code);
      },
      phoneNumberValidator: (phone) => iranianPhoneNumber.test(phone),
      signUpOnVerification: {
        // Phone-only users need a placeholder email because the column is unique and not null.
        getTempEmail: (phone) => `${phone}@phone.monogram.local`,
        getTempName: (phone) => phone,
      },
    }),
    customSession(({ user, session }) => {
      const { name, ...rest } = user;
      return Promise.resolve({ user: { ...rest, firstname: name }, session });
    }),
  ],
  hooks: {
    after: createAuthMiddleware((ctx) => {
      if (!isDevelopment || ctx.path !== "/phone-number/send-otp") {
        return Promise.resolve();
      }
      if (ctx.context.returned instanceof Error) {
        return Promise.resolve();
      }

      const { body } = ctx;
      const phone =
        body && typeof body.phoneNumber === "string" ? body.phoneNumber : null;
      if (!phone) {
        return Promise.resolve();
      }

      const code = devOtpCodes.get(phone);
      if (!code) {
        return Promise.resolve();
      }

      devOtpCodes.delete(phone);
      ctx.json({ code });
      return Promise.resolve();
    }),
  },
});
