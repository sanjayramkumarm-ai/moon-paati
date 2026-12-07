import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../utils/appError.js";
import { requireAuth } from "../auth/requireAuth.js";
import { completeMission, getOrCreateProfile, toPublicProfile, updateSettings } from "./player.service.js";

const completeSchema = z.object({
  missionId: z.string().min(1).max(50),
  stars: z.number().int().min(1).max(3),
});

const settingsSchema = z.object({
  musicVolume: z.number().int().min(0).max(100),
  graphics: z.enum(["low", "medium", "high"]),
  mouseSensitivity: z.number().int().min(1).max(10),
});

export const playerRouter = Router();

playerRouter.get("/", requireAuth, async (_request, response) => {
  const profile = await getOrCreateProfile(String(response.locals["user"].id));
  response.json({ profile: toPublicProfile(profile) });
});

playerRouter.put("/settings", requireAuth, async (request, response) => {
  const parsed = settingsSchema.safeParse(request.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Those settings are not valid.");

  const profile = await updateSettings(String(response.locals["user"].id), parsed.data);
  response.json({ profile });
});

playerRouter.post("/missions/complete", requireAuth, async (request, response) => {
  const parsed = completeSchema.safeParse(request.body);
  if (!parsed.success) throw new AppError(400, "VALIDATION_ERROR", "Send a missionId and stars from 1 to 3.");

  const result = await completeMission(String(response.locals["user"].id), parsed.data.missionId, parsed.data.stars);
  response.json(result);
});
