import { drizzle } from "drizzle-orm/bun-sql";
import { env } from "../lib/env.config";
import { schemaRelations } from "./schema";

export const db = drizzle(env.DATABASE_URL, { relations: schemaRelations });
