import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { nextSequence } from "../../database/counter.js";
import { AppError } from "../../utils/appError.js";
import { User } from "./user.model.js";

const COST = env.NODE_ENV === "test" ? 4 : 12;
// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", COST);

export const SESSION_COOKIE = "mp_session";
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type PublicUser = {
  id: string;
  email: string;
  username: string;
  role: string;
  createdAt: Date;
  playerId: string;
  avatar: string;
};

// 1 -> MP-000001
export function formatPlayerId(playerNumber: number | null | undefined): string {
  return playerNumber ? "MP-" + String(playerNumber).padStart(6, "0") : "";
}

export function toPublicUser(user: {
  id: string;
  email: string;
  username: string;
  role: string;
  createdAt: Date;
  playerNumber?: number | null | undefined;
  avatar?: string | null | undefined;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
    playerId: formatPlayerId(user.playerNumber),
    avatar: user.avatar ?? "astronaut",
  };
}

// Gives the player their number once. Older accounts get one the first time they sign in.
export async function ensurePlayerNumber(user: { id: string; playerNumber?: number | null | undefined }) {
  if (user.playerNumber) return;

  const playerNumber = await nextSequence("playerNumber");
  const updated = await User.findOneAndUpdate(
    { _id: user.id, playerNumber: { $exists: false } },
    { $set: { playerNumber } },
    { returnDocument: "after" }
  );

  user.playerNumber = updated?.playerNumber ?? user.playerNumber;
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

function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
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
    // Numbered after the account exists, so failed sign-ups never skip a number.
    await ensurePlayerNumber(user);
    return user;
  } catch (error) {
    if (isDuplicateKey(error)) {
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

  await ensurePlayerNumber(user);
  return user;
}

export async function updateAccount(
  userId: string,
  changes: { username?: string | undefined; avatar?: string | undefined }
) {
  const update: Record<string, string> = {};
  if (changes.username !== undefined) {
    update["username"] = changes.username;
    update["usernameLower"] = changes.username.toLowerCase();
  }
  if (changes.avatar !== undefined) update["avatar"] = changes.avatar;

  try {
    return await User.findByIdAndUpdate(userId, update, { returnDocument: "after" }).orFail();
  } catch (error) {
    if (isDuplicateKey(error)) throw new AppError(409, "ACCOUNT_EXISTS", "That username is already taken.");
    throw error;
  }
}

export async function revokeSessions(userId: string) {
  await User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } });
}
