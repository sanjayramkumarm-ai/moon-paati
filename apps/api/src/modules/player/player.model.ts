import { Schema, Types, model } from "mongoose";

const completedMissionSchema = new Schema(
  {
    missionId: { type: String, required: true },
    stars: { type: Number, required: true, min: 1, max: 3 },
    completedAt: { type: Date, required: true },
  },
  { _id: false }
);

const playerProfileSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, unique: true },
    xp: { type: Number, default: 0, min: 0 },
    completedMissions: { type: [completedMissionSchema], default: [] },
    unlockedRecipes: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const PlayerProfile = model("PlayerProfile", playerProfileSchema);
