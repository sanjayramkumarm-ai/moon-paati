import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../app.js";
import { Counter } from "../../database/counter.js";
import { PlayerProfile } from "./player.model.js";
import { User } from "../auth/user.model.js";

const app = createApp();
let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await User.init();
  await PlayerProfile.init();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

beforeEach(async () => {
  await User.deleteMany({});
  await PlayerProfile.deleteMany({});
  await Counter.deleteMany({});
});

describe("mission order", () => {
  it("unlocks missions one after another and pays the server-side XP", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: "m@example.com", username: "mission_one", password: "correct-horse-battery" });

    const complete = (missionId: string, stars: number) =>
      agent.post("/api/player/missions/complete").send({ missionId, stars });

    expect((await complete("kitchen-setup", 3)).status).toBe(403);
    expect((await complete("special-recipe", 3)).status).toBe(403);

    expect((await complete("vegetable-hunt", 2)).status).toBe(200);

    const kitchen = await complete("kitchen-setup", 3);
    expect(kitchen.status).toBe(200);
    expect(kitchen.body.xpGained).toBe(300);

    const special = await complete("special-recipe", 3);
    expect(special.status).toBe(200);
    expect(special.body.xpGained).toBe(800);
    expect(special.body.profile.unlockedRecipes).toEqual(
      expect.arrayContaining(["vegetable-curry", "lunar-dosa", "sambar"])
    );
  });
});
