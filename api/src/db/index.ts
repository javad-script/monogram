import "dotenv/config";
import { drizzle } from "drizzle-orm/bun-sql";
import { env } from "../lib/env";
import { relations } from "./schema/relations";

export const db = drizzle(env.DATABASE_URL,{  relations });
