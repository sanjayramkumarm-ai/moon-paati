import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/appError.js";
import { SESSION_COOKIE, ensurePlayerNumber, verifySessionToken } from "./auth.service.js";
import { User } from "./user.model.js";

export async function requireAuth(request: Request, response: Response, next: NextFunction) {
  const token: unknown = request.cookies?.[SESSION_COOKIE];
  if (typeof token !== "string") throw new AppError(401, "UNAUTHENTICATED", "Please log in.");

  const payload = verifySessionToken(token);
  const user = await User.findById(payload.sub);

  if (!user || user.tokenVersion !== payload.tv) {
    throw new AppError(401, "UNAUTHENTICATED", "Your session is invalid or has expired.");
  }

  await ensurePlayerNumber(user);

  response.locals["user"] = user;
  next();
}
