import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import { User } from "./user.model.js";

const COST = env.NODE_ENV === "test" ? 4 : 12;
// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", COST);

export const SESSION_COOKIE = "mp_session";
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type PublicUser = { id: string; email: string; username: string; role: string; createdAt: Date };

export function toPublicUser(user: {
  id: string;
  email: string;
  username: string;
  role: string;
  createdAt: Date;
}): PublicUser {
  return { id: user.id, email: user.email, username: user.username, role: user.role, createdAt: user.createdAt };
}

export function signSessionToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ sub: userId, tv: tokenVersion }, env.JWT_SECRET, { expiresIn: "7d" });
}

export function verifySessionToken(token: string): { sub: string; tv: number } {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (typeof payload === "string" || typeof payload.sub !== "string" || typeof payload["tv"] !== "number") {
      throw new Error("bad payload");
    }
    return { sub: payload.sub, tv: payload["tv"] };
  } catch {
    throw new AppError(401, "UNAUTHENTICATED", "Your session is invalid or has expired.");
  }
}

export async function registerUser(input: { email: string; username: string; password: string }) {
  const passwordHash = await bcrypt.hash(input.password, COST);

  try {
    const user = await User.create({
      email: input.email,
      username: input.username,
      usernameLower: input.username.toLowerCase(),
      passwordHash,
    });
    return user;
  } catch (error) {
    if (typeof error === "object" && error !== null && (error as { code?: number }).code === 11000) {
      throw new AppError(409, "ACCOUNT_EXISTS", "That email or username is already taken.");
    }
    throw error;
  }
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !ok) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  return user;
}

export async function revokeSessions(userId: string) {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}
