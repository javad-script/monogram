import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

export const env = createEnv({
	server: {
		PORT: z.coerce.number().default(8000),
	},
	runtimeEnv: process.env,
});
