import { z } from "zod";
import { AVATAR_IDS } from "./avatars.js";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
// bcrypt only uses the first 72 bytes, so cap the length there.
const password = z.string().min(10, "Use at least 10 characters").max(72);
const username = z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, "3-20 letters, numbers or underscores");

export const registerSchema = z.object({ email, username, password });

export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(72),
});

export const updateProfileSchema = z
  .object({ username: username.optional(), avatar: z.enum(AVATAR_IDS).optional() })
  .refine((data) => data.username !== undefined || data.avatar !== undefined, { message: "Nothing to update." });
