import { drizzle } from "drizzle-orm/bun-sql";
import { env } from "../lib/env";
import { authRelations } from "./schema";

export const db = drizzle(env.DATABASE_URL, { relations: authRelations });
