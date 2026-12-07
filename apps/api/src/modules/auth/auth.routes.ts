import { Router } from "express";
import type { Response } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/appError.js";
import { loginSchema, registerSchema, updateProfileSchema } from "./auth.schemas.js";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_MS,
  changeUsername,
  loginUser,
  registerUser,
  revokeSessions,
  signSessionToken,
  toPublicUser,
  verifySessionToken,
} from "./auth.service.js";
import { requireAuth } from "./requireAuth.js";

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: env.NODE_ENV === "production",
  path: "/",
};

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.NODE_ENV === "test",
  message: { error: { code: "RATE_LIMITED", message: "Too many attempts. Try again later." } },
});

function setSession(response: Response, userId: string, tokenVersion: number) {
  response.cookie(SESSION_COOKIE, signSessionToken(userId, tokenVersion), {
    ...cookieOptions,
    maxAge: SESSION_MAX_AGE_MS,
  });
}

export const authRouter = Router();

authRouter.post("/register", authLimiter, async (request, response) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", parsed.error.issues.map((i) => i.message).join("; "));
  }

  const user = await registerUser(parsed.data);
  setSession(response, user.id, user.tokenVersion);
  response.status(201).json({ user: toPublicUser(user) });
});

authRouter.post("/login", authLimiter, async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Enter your email and password.");

  const user = await loginUser(parsed.data);
  setSession(response, user.id, user.tokenVersion);
  response.json({ user: toPublicUser(user) });
});

authRouter.post("/logout", async (request, response) => {
  const token: unknown = request.cookies?.[SESSION_COOKIE];

  if (typeof token === "string") {
    try {
      await revokeSessions(verifySessionToken(token).sub);
    } catch {
      // An invalid token is already unusable. Just clear the cookie.
    }
  }

  response.clearCookie(SESSION_COOKIE, cookieOptions);
  response.status(204).end();
});

authRouter.get("/me", requireAuth, (_request, response) => {
  response.json({ user: toPublicUser(response.locals["user"]) });
});

authRouter.patch("/me", requireAuth, async (request, response) => {
  const parsed = updateProfileSchema.safeParse(request.body);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", parsed.error.issues.map((i) => i.message).join("; "));
  }

  const user = await changeUsername(String(response.locals["user"].id), parsed.data.username);
  response.json({ user: toPublicUser(user) });
});
