import { InferSchemaType, Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    username: { type: String, required: true, trim: true, minlength: 3, maxlength: 20 },
    usernameLower: { type: String, required: true, unique: true },
    // Unique player number. Shown to the player as MP-000001.
    playerNumber: { type: Number, unique: true, sparse: true },
    passwordHash: { type: String, required: true, select: false },
    avatar: { type: String, default: "astronaut" },
    role: { type: String, enum: ["player", "admin"], default: "player" },
    // Incremented on logout so older tokens stop working.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
