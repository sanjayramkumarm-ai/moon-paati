import { AppError } from "../../utils/appError.js";
import { PlayerProfile } from "./player.model.js";
import { MISSION_RULES, XP_PER_LEVEL } from "./player.rules.js";

type ProfileDoc = Awaited<ReturnType<typeof getOrCreateProfile>>;

export type PlayerSettings = {
  musicVolume: number;
  graphics: "low" | "medium" | "high";
  mouseSensitivity: number;
};

export async function getOrCreateProfile(userId: string) {
  return PlayerProfile.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId } },
    { upsert: true, returnDocument: "after" }
  ).orFail();
}

export function toPublicProfile(profile: ProfileDoc) {
  return {
    xp: profile.xp,
    level: Math.floor(profile.xp / XP_PER_LEVEL) + 1,
    completedMissions: profile.completedMissions.map((m) => ({
      missionId: m.missionId,
      stars: m.stars,
      completedAt: m.completedAt,
    })),
    unlockedRecipes: [...profile.unlockedRecipes],
    // Older profiles were created before settings existed, so fall back to the defaults.
    settings: {
      musicVolume: profile.settings?.musicVolume ?? 70,
      graphics: profile.settings?.graphics ?? "medium",
      mouseSensitivity: profile.settings?.mouseSensitivity ?? 5,
    },
  };
}

export async function updateSettings(userId: string, settings: PlayerSettings) {
  const profile = await getOrCreateProfile(userId);
  profile.set("settings", settings);
  await profile.save();
  return toPublicProfile(profile);
}

export async function completeMission(userId: string, missionId: string, stars: number) {
  const rule = MISSION_RULES[missionId];
  if (!rule) throw new AppError(404, "UNKNOWN_MISSION", "That mission does not exist.");

  const profile = await getOrCreateProfile(userId);
  if (rule.requires && !profile.completedMissions.some((m) => m.missionId === rule.requires)) {
    throw new AppError(403, "MISSION_LOCKED", "Finish the previous mission first.");
  }

  const existing = profile.completedMissions.find((m) => m.missionId === missionId);

  let xpGained = 0;

  if (!existing) {
    xpGained = rule.baseXp + stars * rule.starXp;
    profile.completedMissions.push({ missionId, stars, completedAt: new Date() });
  } else if (stars > existing.stars) {
    // Replaying only pays for the extra stars, so XP cannot be farmed.
    xpGained = (stars - existing.stars) * rule.starXp;
    existing.stars = stars;
  }

  profile.xp += xpGained;

  if (rule.unlocksRecipe && !profile.unlockedRecipes.includes(rule.unlocksRecipe)) {
    profile.unlockedRecipes.push(rule.unlocksRecipe);
  }

  await profile.save();
  return { profile: toPublicProfile(profile), xpGained };
}
