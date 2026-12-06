import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

// Load the repo-root .env (the API runs from apps/api), then any local .env.
dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().url().default("http://localhost:3000"),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  LOG_LEVEL: z.string().default("info"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Print variable names only, never their values.
  const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
  console.error("Invalid environment configuration. Check these variables in .env: " + names);
  process.exit(1);
}

export const env = parsed.data;
